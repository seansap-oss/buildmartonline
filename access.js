const crypto = require("node:crypto");
const derive = require("node:util").promisify(crypto.scrypt);
const localSessions = new Map(),
  attempts = new Map();
const ttl = 7 * 86400000;
const native = (req) =>
  /BuildmartAndroid\//.test(req.headers["user-agent"] || "");
const token = (req) =>
  /(?:^|;\s*)mbsession=([a-f0-9]{64})/.exec(req.headers.cookie || "")?.[1];
function current(req, sessions = localSessions) {
  let session = sessions.get(token(req));
  if (session?.until > Date.now()) return session;
  sessions.delete(token(req));
}
function access(read, save, sessions = localSessions) {
  const users = () => read("accounts.json", []);
  const list = () => users().map(({ username, id }) => ({ username, id }));
  function cookie(res, t, age) {
    res.setHeader(
      "Set-Cookie",
      "mbsession=" +
        t +
        "; HttpOnly; SameSite=Strict; Path=/; Max-Age=" +
        age +
        (process.env.PUBLIC_ORIGIN ? "; Secure" : ""),
    );
  }
  return async function (req, res, path, body, reply) {
    if (path === "/api/session")
      return reply({ username: current(req, sessions)?.username || null });
    if (path === "/api/logout") {
      sessions.delete(token(req));
      cookie(res, "", 0);
      return reply(true);
    }
    if (path === "/api/accounts" && req.method === "GET") return reply(list());
    if (path === "/api/delete") {
      const rows = users().filter((x) => x.id !== body.id);
      save("accounts.json", rows);
      for (let [t, s] of sessions) if (s.id === body.id) sessions.delete(t);
      return reply(list());
    }
    const username = String(body.username || "")
        .trim()
        .toLowerCase(),
      password = body.password;
    if (
      !/^[a-z0-9._-]{3,40}$/.test(username) ||
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 128
    )
      return reply(
        "Use a 3–40 character username and an 8–128 character password.",
        400,
      );
    const user = users().find((x) => x.username === username);
    const create = path === "/api/accounts";
    if (!create) {
      const now = Date.now();
      for (const [k, v] of attempts) if (v.until < now) attempts.delete(k);
      for (const [k, s] of sessions) if (s.until < now) sessions.delete(k);
      const rate = attempts.get(username) || { n: 0, until: now + 60000 };
      attempts.set(username, rate);
      if (++rate.n > 8 || attempts.size > 500)
        return reply("Please wait a minute and try again.", 429);
    }
    const salt =
      create || !user ? crypto.randomBytes(16).toString("hex") : user.salt;
    const hash = await derive(password, salt, 64, {
      N: 32768,
      r: 8,
      p: 3,
      maxmem: 64 * 1024 * 1024,
    });
    if (create) {
      const all = users();
      if (all.some((x) => x.username === username))
        return reply("Username already exists", 409);
      all.push({
        id: crypto.randomUUID(),
        username,
        salt,
        hash: hash.toString("hex"),
      });
      save("accounts.json", all);
      return reply(list());
    }
    if (
      !user ||
      !crypto.timingSafeEqual(hash, Buffer.from(user.hash, "hex")) ||
      !users().some((x) => x.id === user.id)
    )
      return reply("Incorrect username or password", 401);
    attempts.delete(username);
    sessions.delete(token(req));
    const t = crypto.randomBytes(32).toString("hex");
    sessions.set(t, { username, id: user.id, until: Date.now() + ttl });
    cookie(res, t, ttl / 1000);
    return reply({ username });
  };
}
module.exports = { access, current, native };
