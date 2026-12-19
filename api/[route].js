const crypto = require("node:crypto");
const { get, put } = require("@vercel/blob");
const { access, native } = require("../access");
const seed = require("../seed.json");
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const origin = "https://buildmartonline1.vercel.app";
const ttl = 7 * 86400000;
async function load(name, initial) {
  const result = await get(name, { access: "private", useCache: false });
  if (!result) return { value: initial };
  if (result.statusCode !== 200) throw Error("Read failed");
  return {
    value: await new Response(result.stream).json(),
    etag: result.blob.etag,
  };
}
async function store(name, value, etag) {
  await put(name, JSON.stringify(value), {
    access: "private",
    contentType: "application/json",
    addRandomSuffix: false,
    ...(etag
      ? { allowOverwrite: true, ifMatch: etag }
      : { allowOverwrite: false }),
  });
}
async function accounts(req, res, path, body, reply) {
  const snapshot = await load("users.json", { accounts: [], sessions: [] });
  const { accounts, sessions } = snapshot.value;
  const active = sessions.filter(
    (x) => x.until > Date.now() && accounts.some((a) => a.id === x.id),
  );
  const token = /(?:^|;\s*)mbsession=([a-f0-9]{64})/.exec(
    req.headers.cookie || "",
  )?.[1];
  const found = token && active.find((s) => s.digest === sha(token));
  if (!path) return !!found;
  if (path === "/api/session")
    return reply({ username: found?.username || null });
  let updated = accounts,
    changed = false;
  const sessionMap = new Map();
  if (found) sessionMap.set(token, found);
  const handle = access(
    () => updated,
    (_, rows) => {
      updated = rows;
      changed = true;
    },
    sessionMap,
  );
  let cookie;
  const response = await handle(
    req,
    {
      setHeader: (name, value) => {
        cookie = value;
      },
    },
    path,
    body,
    (value, status = 200) => ({ value, status }),
  );
  if (response.status === 200 && (cookie || changed)) {
    let next = active.filter(
      (s) => updated.some((a) => a.id === s.id) && (!cookie || s !== found),
    );
    if (cookie && path === "/api/login") {
      const raw = cookie.split(";")[0].split("=")[1];
      const user = updated.find((a) => a.username === response.value.username);
      next.push({
        id: user.id,
        username: user.username,
        until: Date.now() + ttl,
        digest: sha(raw),
      });
    }
    await store(
      "users.json",
      { accounts: updated, sessions: next },
      snapshot.etag,
    );
    if (cookie) res.setHeader("Set-Cookie", cookie + "; Secure");
  }
  return reply(response.value, response.status);
}
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  const reply = (data, status = 200) => res.status(status).json(data);
  try {
    const path = req.url.split("?")[0];
    const post = req.method === "POST";
    if (!post && req.method !== "GET") return reply("Unsupported method", 405);
    if (
      post &&
      ((req.headers.origin && req.headers.origin !== origin) ||
        !req.headers["content-type"]?.startsWith("application/json"))
    )
      return reply("Invalid request", 403);
    const body = post ? req.body : null;
    if (post && (!body || typeof body !== "object"))
      return reply("Invalid form", 400);
    if (
      (path === "/api/session" && !post) ||
      (post && ["/api/login", "/api/logout"].includes(path))
    )
      return await accounts(req, res, path, body, reply);
    if (native(req) && !(await accounts(req, res, null)))
      return reply("Sign in required", 401);
    if (path === "/api/site" && !post) {
      const result = await load("catalog.json", seed);
      return reply(result.value);
    }
    if (path === "/api/request" && post) {
      const { name, phone, time, items } = body;
      if (
        typeof name !== "string" ||
        !name.trim() ||
        typeof phone !== "string" ||
        !/^\+?[\d -]{7,22}$/.test(phone) ||
        !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(time) ||
        !(Date.parse(time + "+05:30") > Date.now()) ||
        !Array.isArray(items) ||
        items.length > 500
      )
        return reply("Check your phone and choose a future time in India", 400);
      const { value: catalog } = await load("catalog.json", seed);
      const products = catalog.products
        .filter((p) => items.includes(p.id))
        .map((p) => p.brand + " " + p.name);
      const row = {
        id: crypto.randomUUID(),
        name: name.slice(0, 100),
        phone,
        time,
        products,
        done: false,
      };
      const { value, etag } = await load("visits.json", []);
      await store("visits.json", [row, ...value], etag);
      return reply(true);
    }
    const hash = process.env.ADMIN_KEY_HASH?.trim();
    if (
      !hash ||
      !req.headers["x-admin-key"] ||
      sha(req.headers["x-admin-key"]) !== hash
    )
      return reply("Invalid admin key", 401);
    if (path === "/api/accounts" || (path === "/api/delete" && post))
      return await accounts(req, res, path, body, reply);
    if (path === "/api/site" && post) {
      if (
        !body.name?.trim() ||
        !Array.isArray(body.products) ||
        !body.slides?.length ||
        !body.promos?.length
      )
        return reply("Check store settings", 400);
      const { etag } = await load("catalog.json", seed);
      await store("catalog.json", body, etag);
      return reply(true);
    }
    if (path === "/api/requests" && !post)
      return reply((await load("visits.json", [])).value);
    if (path === "/api/status" && post) {
      const { value, etag } = await load("visits.json", []);
      const row = value.find((x) => x.id === body.id);
      if (!row) return reply("Request missing", 404);
      row.done = !!body.done;
      await store("visits.json", value, etag);
      return reply(true);
    }
    return reply("Not found", 404);
  } catch (err) {
    console.error("Store API error", err.name, err.code);
    if (
      err.name === "BlobPreconditionFailedError" ||
      err.name === "BlobAlreadyExistsError"
    )
      return reply("The store changed. Please retry.", 409);
    return reply("Store temporarily unavailable. Please retry.", 503);
  }
};
