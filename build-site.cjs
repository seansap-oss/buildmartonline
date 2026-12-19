const fs = require("node:fs");
fs.mkdirSync("dist", { recursive: true });
for (const file of [
  "assets",
  "downloads",
  "index.html",
  "admin.html",
  "showroom.html",
  "store-qr.svg",
  "storefront.js",
  "admin.js",
  "common.js",
  "mobile.js",
  "style.css",
  "sw.js",
  "manifest.webmanifest",
]) {
  fs.cpSync(file, "dist/" + file, { recursive: true });
}
