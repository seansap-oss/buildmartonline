let key = "",
  tab = "Store",
  requests = [],
  busy = false;
const main = $("main"),
  tabs = [
    "Store",
    "Slideshow",
    "Promotions",
    "Products",
    "Visit requests",
    "App access",
  ];
const field = (k, v = "", type = "text", label = k, required = true) =>
  `<label>${esc(label[0].toUpperCase() + label.slice(1))}<input name="${k}" type="${type}" value="${esc(v)}" ${required ? "required" : ""} ${type === "number" ? 'min="0" step="0.01"' : ""}></label>`;
const upload = (url, logo = false) =>
  `<label>${logo ? "Logo" : "Photo"}<input name="file" type="file" accept="image/png,image/jpeg,image/webp" ${url || logo ? "" : "required"}></label>${url ? '<img src="' + esc(url) + '" alt="Current image">' : ""}${logo && url ? '<p><input type="checkbox" name="clear"> Restore initials</p>' : ""}`;
async function pic(file, current, logo = false) {
  if (!file.size) return current;
  if (file.size > 12000000) throw Error("Choose an image under 12 MB");
  const img = await createImageBitmap(file),
    canvas = document.createElement("canvas"),
    r = Math.min(1, (logo ? 360 : 2000) / Math.max(img.width, img.height));
  canvas.width = Math.max(1, img.width * r);
  canvas.height = Math.max(1, img.height * r);
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  return canvas.toDataURL("image/webp", 0.86);
}
async function commit(next) {
  await api("site", next, key);
  site = next;
  colors();
  dialog.close();
  render();
  $("#notice").textContent = "Saved to storefront";
}
function auth() {
  key = "";
  requests = [];
  sessionStorage.removeItem("mbKey");
  $("header").innerHTML = '<a href="/">← Storefront</a>';
  main.innerHTML =
    '<form class="auth"><h2>Staff sign in</h2><p>Use the local key in data/admin-key.txt.</p>' +
    field("key", "", "password", "Admin key") +
    '<button class="primary">Sign in</button><p id="error"></p></form>';
  $(".auth").onsubmit = (e) => {
    e.preventDefault();
    login(e.target.key.value.trim());
  };
}
async function login(value) {
  try {
    requests = await api("requests", null, value);
    key = value;
    sessionStorage.setItem("mbKey", value);
    render();
  } catch (e) {
    auth();
    $("#error").textContent = e.message;
  }
}
function render() {
  $("header").innerHTML =
    '<a href="/">← Storefront</a><b>Store admin</b><button id="exit">Sign out</button>';
  $("#exit").onclick = auth;
  main.innerHTML =
    '<div class="tabs">' +
    tabs
      .map((t) => `<button class="${tab === t ? "active" : ""}">${t}</button>`)
      .join("") +
    "</div><h2>" +
    tab +
    '</h2><div id="notice" role="status"></div><div id="editor"></div>';
  for (const b of document.querySelectorAll(".tabs button"))
    b.onclick = async () => {
      if (busy) return;
      try {
        if (b.textContent === tabs[4])
          requests = await api("requests", null, key);
        site = await api("site");
        tab = b.textContent;
        render();
      } catch (e) {
        fail(e);
      }
    };
  const area = $("#editor");
  if (tab === "App access") {
    appAccess(area);
    return;
  }
  if (tab === "Store") {
    area.innerHTML = `<form><div class="panel"><div>${field("name", site.name)}${upload(site.logo, true)}</div><div>${field("header", site.header, "color", "Header colour")}${field("footer", site.footer, "color", "Footer colour")}</div>${["address", "phone", "email", "Instagram", "Facebook", "YouTube"].map((k, i) => field(k, site[k], ["text", "tel", "email"][i] || "url", k, false)).join("")}</div><button class="primary">Save store</button></form>`;
    $("#editor form").onsubmit = (e) =>
      submit(e, async ({ file, clear, ...fields }) =>
        commit({
          ...site,
          ...fields,
          slides: site.slides.map((s) =>
            s.title === site.name ? { ...s, title: fields.name } : s,
          ),
          logo: await pic(file, clear ? "" : site.logo, true),
        }),
      );
    return;
  }
  if (tab === tabs[4]) {
    area.innerHTML =
      '<button id="refresh" class="primary">Refresh requests</button>' +
      (!requests.length
        ? "<p>No visit requests yet.</p>"
        : requests
            .map(
              (o, i) =>
                `<div class="row"><span><b>${esc(o.name)}</b> · ${esc(o.phone)}<p>${esc(o.time.replace("T", " "))} IST</p>${esc(o.products.join(", ") || "Showroom visit")}</span><button data-status="${i}">${o.done ? "Handled · Reopen" : "Mark handled"}</button></div>`,
            )
            .join(""));
    $("#refresh").onclick = () => $(".tabs .active").click();
    area.querySelectorAll("[data-status]").forEach(
      (b) =>
        (b.onclick = async () => {
          let row = requests[b.dataset.status];
          try {
            await api("status", { id: row.id, done: !row.done }, key);
            row.done = !row.done;
            render();
          } catch (e) {
            fail(e);
          }
        }),
    );
    return;
  }
  const type = ["", "slides", "promos", "products"][tabs.indexOf(tab)],
    items = site[type],
    product = type === "products";
  area.innerHTML =
    (product
      ? '<button class="primary" id="new">Add product</button><p>Newest products appear first. Stone and tile prices are per square foot.</p>'
      : "") +
    items
      .map(
        (p, i) =>
          `<div class="row"><img src="${esc(p.image)}" alt=""><span><b>${esc(p.name || p.title)}</b><p>${esc(p.category)} ${product ? " · " + money(p) + (p.stock ? "" : " · Out of stock") + (p.sale ? " · Sale" : "") : ""}</p></span><button data-edit="${i}">Edit</button>${product ? '<button data-delete="' + i + '">Delete</button>' : ""}</div>`,
      )
      .join("");
  if (product) $("#new").onclick = () => edit(-1);
  area
    .querySelectorAll("[data-edit]")
    .forEach((b) => (b.onclick = () => edit(+b.dataset.edit)));
  area.querySelectorAll("[data-delete]").forEach(
    (b) =>
      (b.onclick = async () => {
        if (confirm("Delete this product?"))
          try {
            await commit({
              ...site,
              products: items.filter((p, i) => i !== +b.dataset.delete),
            });
          } catch (e) {
            fail(e);
          }
      }),
  );
  function edit(i) {
    let p = items[i] || { stock: true };
    modal(
      "<h2>" +
        (i < 0 ? "Add product" : "Edit " + tab.toLowerCase()) +
        "</h2><form>" +
        upload(p.image) +
        (product
          ? field("name", p.name) +
            field("brand", p.brand) +
            field("price", p.price, "number", "Price in rupees") +
            `<p><label style="display:inline"><input type="checkbox" name="stock" ${p.stock ? "checked" : ""}> In stock</label> <label style="display:inline"><input name="sale" type="checkbox" ${p.sale ? "checked" : ""}> Sale</label></p>`
          : field("title", p.title) +
            field("caption", p.caption) +
            (type === "slides"
              ? field("label", p.label, "text", "Button text")
              : "")) +
        '<label>Category<select name="category">' +
        options(product ? cats : groups, p.category) +
        '</select></label><button class="primary">Save changes</button></form>',
    );
    $("dialog form").onsubmit = (e) =>
      submit(e, async ({ file, ...fields }) => {
        let updated = { ...p, ...fields, image: await pic(file, p.image) };
        if (product)
          Object.assign(updated, {
            id: p.id || crypto.randomUUID(),
            price: +fields.price,
            stock: !!fields.stock,
            sale: !!fields.sale,
          });
        const list = items.slice();
        if (i < 0) list.unshift(updated);
        else list[i] = updated;
        await commit({ ...site, [type]: list });
      });
  }
}
async function submit(e, fn) {
  e.preventDefault();
  if (busy) return;
  const btn = e.target.querySelector("button");
  btn.disabled = busy = true;
  try {
    await fn(Object.fromEntries(new FormData(e.target)));
  } catch (err) {
    fail(err);
  } finally {
    busy = btn.disabled = false;
  }
}
api("site")
  .then((s) => {
    site = s;
    colors();
    document.title = "Store admin";
    sessionStorage.mbKey ? login(sessionStorage.mbKey) : auth();
  })
  .catch(fail);
async function appAccess(area) {
  const url =
    location.protocol === "https:"
      ? location.origin + "/"
      : "https://seansap-oss.github.io/buildmartonline/";
  const qr = qrcode(0, "M");
  qr.addData(url);
  qr.make();
  area.innerHTML = `<div class="panel"><div><h3>Android accounts</h3><p>Web visitors can browse without an account.</p><form id="adduser">${field("username")} ${field("password", "", "password", "Password (8 or more characters)")}<button class="primary">Create account</button></form><div id="accounts"></div></div>
 <div class="poster"><h3>Scan to browse</h3>${qr.createSvgTag({ scalable: true })}<a href="${url}">${url}</a><p><button class="primary" id="print">Print QR code</button></p><a download href="./downloads/ManipurBuildmart.apk">Download Android APK</a><p>iPhone users can choose Share → Add to Home Screen.</p>${location.protocol === "http:" ? "<p>Local accounts apply to this server only. The release APK needs an HTTPS server in store.json.</p>" : ""}</div></div>`;
  $("#print").onclick = () => print();
  function show(users) {
    if (!$("#accounts")) return;
    $("#accounts").innerHTML =
      users
        .map(
          (u) =>
            '<div class="row"><span>' +
            esc(u.username) +
            '</span><button type="button" data-user="' +
            u.id +
            '">Delete</button></div>',
        )
        .join("") || "<p>No Android accounts yet.</p>";
    document.querySelectorAll("[data-user]").forEach(
      (b) =>
        (b.onclick = async () => {
          if (!confirm("Delete this account and sign out its devices?")) return;
          try {
            show(await api("delete", { id: b.dataset.user }, key));
          } catch (e) {
            fail(e);
          }
        }),
    );
  }
  $("#adduser").onsubmit = (e) =>
    submit(e, async (fields) => {
      show(await api("accounts", fields, key));
      $("#adduser").reset();
    });
  try {
    show(await api("accounts", null, key));
  } catch (e) {
    fail(e);
  }
}
