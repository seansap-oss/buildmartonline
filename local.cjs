const http = require("node:http"),
  fs = require("node:fs"),
  crypto = require("node:crypto");
process.chdir(__dirname);
fs.mkdirSync("data", { recursive: true });
const keyFile = "data/admin-key.txt";
if (!fs.existsSync(keyFile))
  fs.writeFileSync(keyFile, crypto.randomBytes(18).toString("base64url"), {
    mode: 0o600,
  });
const key = process.env.ADMIN_KEY || fs.readFileSync(keyFile, "utf8").trim();
function read(name, def) {
  return fs.existsSync("data/" + name)
    ? JSON.parse(fs.readFileSync("data/" + name, "utf8"))
    : def;
}
function save(name, value) {
  fs.writeFileSync("data/" + name + ".tmp", JSON.stringify(value));
  fs.renameSync("data/" + name + ".tmp", "data/" + name);
}
const { access, current, native } = require("./access");
const accounts = access(read, save);
const origin = process.env.PUBLIC_ORIGIN;
if (origin && (!/^https:\/\/[a-z0-9.-]+$/.test(origin) || !key))
  throw Error("Set a valid HTTPS origin and admin key");
const site = () => read("site.json", require("./seed.json"));
const orders = () => read("requests.json", []);
const port = Number(process.env.PORT || 4189);
http
  .createServer(async (req, res) => {
    const path = req.url.split("?")[0];
    const reply = (value, status = 200) => {
      res.writeHead(status, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(value));
    };
    try {
      const host = req.headers.host;
      if (
        !(origin && host === new URL(origin).host) &&
        !/^(localhost|127\.0\.0\.1|10\.0\.2\.2)(:\d+)?$/.test(host)
      )
        return reply("Unknown host", 403);
      if (
        req.method === "POST" &&
        req.headers.origin &&
        req.headers.origin !== (origin || "http://" + host)
      )
        return reply("Wrong origin", 403);
      if (
        path === "/downloads/ManipurBuildmart.apk" &&
        fs.existsSync("." + path)
      ) {
        res.writeHead(200, {
          "Content-Type": "application/vnd.android.package-archive",
          "Content-Disposition": 'attachment; filename="ManipurBuildmart.apk"',
        });
        return fs.createReadStream("." + path).pipe(res);
      }
      if (path === "/api/session" && req.method === "GET")
        return await accounts(req, res, path, null, reply);
      if (
        native(req) &&
        !current(req) &&
        !["/api/login", "/api/logout"].includes(path) &&
        path.startsWith("/api/")
      )
        return reply("Sign in required", 401);

      if (path.startsWith("/api/")) {
        if (path === "/api/site" && req.method === "GET") return reply(site());
        if (
          !["/api/request", "/api/login", "/api/logout"].includes(path) &&
          req.headers["x-admin-key"] !== key
        )
          return reply("Invalid admin key", 401);
        if (path === "/api/accounts" && req.method === "GET")
          return await accounts(req, res, path, null, reply);
        if (path === "/api/requests" && req.method === "GET")
          return reply(orders());
        if (
          req.method !== "POST" ||
          req.headers["content-type"] !== "application/json"
        )
          return reply("Invalid request", 400);
        let s = "";
        req.setEncoding("utf8");
        for await (const chunk of req) {
          s += chunk;
          if (s.length > (path === "/api/site" ? 16000000 : 12000))
            return reply("Upload too large", 413);
        }
        const obj = JSON.parse(s);
        if (
          [
            "/api/login",
            "/api/logout",
            "/api/accounts",
            "/api/delete",
          ].includes(path)
        )
          return await accounts(req, res, path, obj, reply);
        if (path === "/api/site") {
          if (
            !obj.name?.trim() ||
            !Array.isArray(obj.products) ||
            !obj.slides?.length ||
            !obj.promos?.length
          )
            return reply("Check store settings", 400);
          save("site.json", obj);
          return reply(true);
        }
        if (path === "/api/request") {
          const { name, phone, time, items } = obj;
          if (
            typeof name !== "string" ||
            !name.trim() ||
            !/^\+?[\d -]{7,22}$/.test(phone) ||
            !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(time) ||
            !(Date.parse(time + "+05:30") > Date.now())
          )
            return reply(
              "Check your phone and choose a future time in India",
              400,
            );
          const products = site()
            .products.filter((p) => items.includes(p.id))
            .map((p) => p.brand + " " + p.name);
          const list = orders();
          list.unshift({
            id: crypto.randomUUID(),
            name: name.slice(0, 100),
            phone,
            time,
            products,
            done: false,
          });
          save("requests.json", list);
          return reply(true);
        }
        if (path === "/api/status") {
          const list = orders(),
            row = list.find((x) => x.id === obj.id);
          if (!row) return reply("Request missing", 404);
          row.done = !!obj.done;
          save("requests.json", list);
          return reply(true);
        }
        return reply("Missing route", 404);
      }
      const file =
        path === "/" || path === "/app"
          ? "index.html"
          : path === "/admin"
            ? "admin.html"
            : path.slice(1);
      if (
        !/^(manifest\.webmanifest|sw\.js|mobile\.js|assets\/qr.js|index.html|admin.html|style.css|storefront.js|admin.js|common.js|assets\/[\w.-]+\.(png|webp|css|woff2|svg))$/.test(
          file,
        ) ||
        !fs.existsSync(file)
      )
        return reply("Page not found", 404);
      res.writeHead(200, {
        "Cache-Control": "no-cache",
        "Content-Type": {
          html: "text/html; charset=utf-8",
          css: "text/css",
          js: "text/javascript; charset=utf-8",
          webp: "image/webp",
          png: "image/png",
          webmanifest: "application/manifest+json",
          woff2: "font/woff2",
          svg: "image/svg+xml",
        }[file.split(".").pop()],
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy":
          "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
      });
      fs.createReadStream(file).pipe(res);
    } catch (e) {
      reply("Could not process or save the request", 400);
    }
  })
  .listen(port, "127.0.0.1", () =>
    console.log("Manipur Buildmart http://localhost:" + port),
  );
