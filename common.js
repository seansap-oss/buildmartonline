if (location.hostname === "seansap-oss.github.io")
  location.replace("https://buildmartonline1.vercel.app/" + location.hash);
const $ = (q) => document.querySelector(q),
  esc = (v) =>
    String(v ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
const cats = [
  "Tiles",
  "Marble",
  "Granite",
  "Vanities",
  "Baths",
  "Showers",
  "Basins",
  "Toilets",
  "Tapware",
  "Accessories",
  "Mirrors",
  "Kitchen",
];
const groups = ["All", ...cats, "Surfaces", "Stone", "Sale", "Latest"];
const icon = (n) => '<i aria-hidden="true" class="fa-solid fa-' + n + '"></i>';
const options = (a, v) =>
  a
    .map((x) => `<option ${x === v ? "selected" : ""}>${esc(x)}</option>`)
    .join("");
const money = (p) =>
  "₹" +
  p.price.toLocaleString("en-IN") +
  (["Tiles", "Marble", "Granite"].includes(p.category) ? " / sq ft" : "");
let site;
async function api(route, data, key = "") {
  const r = await fetch("./api/" + route, {
    headers: { "Content-Type": "application/json", "X-Admin-Key": key },
    ...(data ? { method: "POST", body: JSON.stringify(data) } : {}),
  });
  if (r.status === 413)
    throw Error("Upload is too large. Use smaller photos and try again.");
  const v = await r.json();
  if (!r.ok) throw Error(v);
  return v;
}
function colors() {
  for (let k of ["header", "footer"]) {
    let c = site[k],
      rgb = c
        .slice(1)
        .match(/../g)
        .map((x) => parseInt(x, 16));
    document.body.style.setProperty("--" + k, c);
    document.body.style.setProperty(
      "--" + k + "Ink",
      rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 > 155
        ? "#101927"
        : "white",
    );
  }
}
function logo() {
  let [a, ...b] = site.name.trim().split(/\s+/);
  return `<a class="logo" href="./" aria-label="${esc(site.name)}">${site.logo ? '<img alt="" src="' + esc(site.logo) + '">' : "<strong>" + esc((a[0] + (b[0]?.[0] || a[1] || "")).toLowerCase()) + "</strong>"}<span><b>${esc(a)}</b>${esc(b.join(" "))}</span></a>`;
}
const dialog = $("dialog");
function modal(html) {
  dialog.innerHTML =
    '<button class="close" aria-label="Close">' +
    icon("xmark") +
    "</button>" +
    html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  $(".close").onclick = () => dialog.close();
}
dialog.onclick = (e) => {
  if (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left)
    dialog.close();
};
function fail(e) {
  alert(e.message);
}
