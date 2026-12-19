const main = $("main"),
  btn = (id, title, ic) =>
    `<button data-do="${id}" aria-label="${title}" title="${title}">${icon(ic)}</button>`;
const go = (cat, label = cat) => `<a href="#shop/${esc(cat)}">${label}</a>`;
let saved = JSON.parse(localStorage.getItem("saved") || "[]"),
  bag = JSON.parse(localStorage.getItem("bag") || "[]"),
  timer,
  index = 0;
const find = (id) => site.products.find((p) => p.id === id);
function bar() {
  $("header").innerHTML =
    `<div class="top">${btn("menu", "Menu", "bars")}${logo()}
 <form class="search"><input name="term" type="search" aria-label="Search products" placeholder="Search entire store"><button aria-label="Search">${icon("magnifying-glass")}</button></form>
 <div class="tools">${btn("search", "Search", "magnifying-glass")}${btn("contact", "Visit us", "location-dot")}${btn("saved", "Wishlist", "heart")}${btn("book", "Book a visit", "calendar-days")}${btn("bag", "Selection", "cart-shopping")}</div></div>
 <nav>${cats.map((c) => go(c)).join("")}${go("Sale")}<button data-do="book">Book a Visit</button></nav>`;
  $(".search").onsubmit = (e) => {
    e.preventDefault();
    shop("All", e.target.term.value.trim());
  };
  counts();
}
function counts() {
  for (let [k, list] of Object.entries({ saved, bag })) {
    localStorage.setItem(k, JSON.stringify(list));
    let el = $(".tools [data-do=" + k + "]");
    el.dataset.count = list.length || "";
  }
  document.querySelectorAll("[data-save]").forEach((b) => {
    b.classList.toggle("liked", saved.includes(b.dataset.save));
    b.setAttribute("aria-pressed", saved.includes(b.dataset.save));
  });
  document
    .querySelectorAll("[data-add]")
    .forEach(
      (b) =>
        (b.textContent = bag.includes(b.dataset.add)
          ? "View selection"
          : "Add to selection"),
    );
}
function contact() {
  return `<p>${esc(site.address)}</p>${site.phone ? '<p><a href="tel:' + esc(site.phone) + '">' + esc(site.phone) + "</a></p>" : ""}${site.email ? '<p><a href="mailto:' + esc(site.email) + '">' + esc(site.email) + "</a></p>" : ""}`;
}
function footer() {
  $("footer").innerHTML =
    `<div>${logo()}<p class="social">${["Instagram", "Facebook", "YouTube"].map((k) => (/^https?:\/\//.test(site[k]) ? `<a aria-label="${k}" target="_blank" rel="noopener" href="${esc(site[k])}"><i class="fa-brands fa-${k.toLowerCase()}"></i></a>` : "")).join("")}</p></div><div><b>Shop</b>${["All", "Tiles", "Stone", "Sale"].map((c) => go(c, c === "All" ? "All products" : c)).join("")}</div><div><b>Customer service</b><button data-do="book">Book a visit</button><button data-do="saved">Wishlist</button><button data-do="bag">My selection</button><a href="/admin">Staff admin</a></div><div><b>Contact us</b>${contact()}</div><small>© ${new Date().getFullYear()} ${esc(site.name)}</small>`;
}
const heart = (p) =>
  `<button data-save="${p.id}" aria-label="Save ${esc(p.name)}">${icon("heart")}</button>`;
function card(p) {
  return `<article>${heart(p)}<button class="product" data-id="${p.id}"><img loading="lazy" src="${esc(p.image)}" alt=""><small>${esc(p.brand)}</small><span>${esc(p.name)}</span><b>${money(p)}</b></button>${p.sale ? "<em>Sale</em>" : ""}${p.stock ? `<button class="add" data-add="${p.id}">Add to selection</button>` : '<span class="add">Out of stock</span>'}</article>`;
}
function rail(title, cat, list) {
  return `<section><div class="heading"><h2>${title}</h2>${go(cat, "View all")}${btn("left", "Previous products", "chevron-left")}${btn("right", "More products", "chevron-right")}</div><div class="rail">${list.map(card).join("")}</div></section>`;
}
function slide(n) {
  index = (n + site.slides.length) % site.slides.length;
  document.querySelectorAll(".slide").forEach((el, i) => {
    el.classList.toggle("on", index === i);
    el.inert = index !== i;
  });
  document
    .querySelectorAll("[data-slide]")
    .forEach((el, i) => el.classList.toggle("on", index === i));
}
function play() {
  clearInterval(timer);
  timer = setInterval(() => {
    if (!document.hidden && !dialog.open) slide(index + 1);
  }, 8500);
}
function home() {
  main.innerHTML = `<div class="hero">${site.slides.map((s) => `<div class="slide"><img src="${esc(s.image)}" alt=""><div><p>${esc(s.caption)}</p><h1>${esc(s.title)}</h1>${go(s.category, esc(s.label))}</div></div>`).join("")}
 ${btn("prev", "Previous slide", "chevron-left")}${btn("next", "Next slide", "chevron-right")}
 <div class="dots">${btn("pause", "Pause slideshow", "pause")}${site.slides.map((_, i) => `<button aria-label="Slide ${i + 1}" data-slide="${i}"></button>`).join("")}</div></div>
 <div class="promos">${site.promos.map((s, i) => go(s.category, `<img src="${esc(s.image)}" alt=""><div><small>${esc(s.caption)}</small><strong>${esc(s.title)}</strong><span>View range</span></div>`)).join("")}</div>
 ${rail("Latest Arrivals", "Latest", site.products.slice(0, 10))}
 <aside><div><small>In-store consultation</small><h2>Plan your showroom visit</h2></div><button class="white" data-do="book">Book a visit</button></aside>
 <div class="pair">${go("Baths", '<img src="assets/34.webp" alt=""><strong>Shop Baths</strong>')}${go("Kitchen", '<img src="assets/2.webp" alt=""><strong>Kitchen & Laundry</strong>')}</div>
 ${rail(
   "Tiles, Marble & Granite",
   "Surfaces",
   site.products.filter((p) =>
     ["Tiles", "Marble", "Granite"].includes(p.category),
   ),
 )}
 <section><h2>Shop by Category</h2><div class="ranges">${cats
   .map((c) => {
     let p = site.products.find((x) => x.category === c);
     return p ? go(c, `<img src="${esc(p.image)}" alt="">${c}`) : "";
   })
   .join("")}</div></section>
 <div class="about"><img src="assets/42.webp" alt="Bathroom with floor-to-ceiling tiles"><div><h2>${esc(site.name)}</h2><p>Explore tiles, natural stone and fittings for your bathroom and kitchen. Save your favourites, then share your selection with our team for a showroom visit.</p><details><summary>How can I request a quote?</summary>Add products to your selection and request an appointment. Our team can confirm quantities, prices and availability by phone.</details><details><summary>Where can I visit?</summary>${contact()}</details></div></div>`;
  counts();
  slide(0);
  play();
}
function shop(c, q = "") {
  const h = "#shop/" + c + "?" + encodeURIComponent(q);
  if (location.hash === h) route();
  else location.hash = h;
}
function catalog(c, q) {
  main.innerHTML = `<section class="catalog"><a href="./">Home</a> / Shop<h2>${c === "All" ? "All products" : esc(c)}</h2>
 <form class="filters"><input type="search" name="query" placeholder="Search products" aria-label="Search catalog"><select aria-label="Category" name="cat">${options(groups, c)}</select><select aria-label="Brand" name="brand">${options(["All brands", ...new Set(site.products.map((p) => p.brand))])}</select><input name="min" type="number" min="0" placeholder="Min ₹" aria-label="Minimum price"><input name="max" type="number" min="0" placeholder="Max ₹" aria-label="Maximum price"><select name="sort" aria-label="Sort">${options(["Latest", "Price low to high", "Price high to low", "Oldest"])}</select><label><input type="checkbox" name="stock"> In stock</label><label><input type="checkbox" name="sale"> Sale</label><button type="button" data-do="reset">Clear all</button></form><p id="total"></p><div class="grid"></div></section>`;
  let f = $(".filters");
  f.query.value = q;
  function update() {
    let x = Object.fromEntries(new FormData(f)),
      list = site.products.filter(
        (p) =>
          (["All", "Latest"].includes(x.cat) ||
            p.category === x.cat ||
            (x.cat === "Surfaces" &&
              ["Tiles", "Granite", "Marble"].includes(p.category)) ||
            (x.cat === "Stone" && ["Marble", "Granite"].includes(p.category)) ||
            (x.cat === "Sale" && p.sale)) &&
          (!x.stock || p.stock) &&
          (!x.sale || p.sale) &&
          (!x.min || p.price >= +x.min) &&
          (!x.max || p.price <= +x.max) &&
          (x.brand === "All brands" || x.brand === p.brand) &&
          [p.name, p.brand, p.category]
            .join(" ")
            .toLowerCase()
            .includes(x.query.trim().toLowerCase()),
      );
    if (x.sort === "Oldest") list.reverse();
    if (x.sort.startsWith("Price"))
      list.sort(
        (a, b) => (a.price - b.price) * (x.sort.includes("low to") ? 1 : -1),
      );
    $("#total").textContent = list.length
      ? list.length + " products"
      : "No matches. Try clearing a filter.";
    $(".grid").innerHTML = list.map(card).join("");
    counts();
  }
  f.oninput = update;
  f.onsubmit = (e) => e.preventDefault();
  update();
}
function route() {
  clearInterval(timer);
  dialog.close();
  scrollTo(0, 0);
  const [c, q] = location.hash.slice(6).split("?");
  if (location.hash.startsWith("#shop/"))
    catalog(groups.includes(c) ? c : "All", decodeURIComponent(q || ""));
  else home();
}
function drawer(k) {
  let list = k === "bag" ? bag : saved;
  modal(
    `<h2>${k === "bag" ? "My selection" : "Wishlist"}</h2>` +
      list
        .map(find)
        .map(
          (p) =>
            `<div class="line"><img src="${esc(p.image)}" alt=""><div>${esc(p.name)}<p>${money(p)}</p>${k === "saved" && p.stock ? `<button data-add="${p.id}">Add to selection</button>` : ""} <button data-remove="${p.id}" data-list="${k}">Remove</button></div></div>`,
        )
        .join("") +
      (list.length && k === "bag"
        ? '<button class="primary" data-do="book">Send to agent & book a visit</button>'
        : !list.length
          ? "<p>No products yet.</p>" + go("All", "Browse products →")
          : ""),
  );
  counts();
}
const booking = '<button class="primary" data-do="book">Book a visit</button>';
function book() {
  if (location.hostname.endsWith(".github.io")) {
    modal(
      "<h2>Visit the showroom</h2><p>Online booking is not connected yet. Show your selection to a member of staff.</p>" +
        contact(),
    );
    return;
  }
  modal(
    `<h2>Request a visit</h2><p>${bag.length ? "Your agent will receive this selection along with your request." : "Choose a preferred showroom time."}</p>${bag.map((id) => "<p>• " + esc(find(id).name) + "</p>").join("")}<form id="visit"><label>Your name<input name="name" required maxlength="100"></label><label>Phone number<input type="tel" name="phone" required pattern="[+0-9 ]{7,20}"></label><label>Preferred date and time (IST)<input type="datetime-local" name="time" required></label><button class="primary">Send request</button></form>`,
  );
  $("#visit").onsubmit = async (e) => {
    e.preventDefault();
    let form = e.target;
    form.querySelector("button").disabled = true;
    try {
      await api("request", {
        ...Object.fromEntries(new FormData(form)),
        items: bag,
      });
      modal(
        "<h2>Request received</h2><p>Your appointment is pending confirmation by phone.</p>",
      );
    } catch (err) {
      fail(err);
      form.querySelector("button").disabled = false;
    }
  };
}
document.addEventListener("click", (e) => {
  let b = e.target.closest("button,a");
  if (!b) return;
  if (b.tagName === "A") {
    dialog.close();
    if (b.hash && b.hash === location.hash) route();
    return;
  }
  let { id, add, save, remove, list, slide: n, do: k } = b.dataset;
  if (id) {
    let p = find(id);
    modal(
      `<h2>${esc(p.name)}</h2><img class="detail" src="${esc(p.image)}" alt=""><p>${esc(p.brand)} · ${esc(p.category)}</p><h3>${money(p)}</h3>${p.stock ? `<button class="primary" data-add="${id}">Add to selection</button>` : "Out of stock"} ${heart(p)}`,
    );
    counts();
  }
  if (save) {
    saved = saved.includes(save)
      ? saved.filter((i) => i !== save)
      : saved.concat(save);
    counts();
  }
  if (add) {
    if (!bag.includes(add)) bag.push(add);
    drawer("bag");
  }
  if (remove) {
    if (list === "bag") bag = bag.filter((i) => i !== remove);
    else saved = saved.filter((i) => i !== remove);
    drawer(list);
  }
  if (["saved", "bag"].includes(k)) drawer(k);
  if (k === "menu")
    modal(
      '<h2>Shop</h2><div class="menu">' +
        groups.map((c) => go(c)).join("") +
        '<button data-do="saved">Wishlist</button><button data-do="contact">Contact us</button>' +
        booking +
        "</div>",
    );
  if (k === "search") {
    modal(
      '<h2>Search</h2><form class="search"><input name="term" autofocus placeholder="Search entire store"><button aria-label="Search">' +
        icon("magnifying-glass") +
        "</button></form>",
    );
    $("dialog form").onsubmit = (e) => {
      e.preventDefault();
      shop("All", e.target.term.value);
    };
  }
  if (k === "book") book();
  if (k === "contact") modal("<h2>Visit us</h2>" + contact() + booking);
  if (k === "reset") {
    catalog("All", "");
    history.replaceState(null, "", "#shop/All");
  }
  if (k === "left" || k === "right") {
    let r = b.parentElement.nextElementSibling;
    r.scrollBy({
      left: r.clientWidth * 0.8 * (k === "left" ? -1 : 1),
      behavior: "smooth",
    });
  }
  if (n !== undefined || k === "prev" || k === "next") {
    slide(n !== undefined ? +n : index + (k === "prev" ? -1 : 1));
    if (timer) play();
  }
  if (k === "pause") {
    if (timer) {
      clearInterval(timer);
      timer = null;
    } else play();
    b.innerHTML = icon(timer ? "pause" : "play");
    b.title = timer ? "Pause slideshow" : "Play slideshow";
    b.setAttribute("aria-label", b.title);
  }
});
let start;
main.ontouchstart = (e) => {
  start = e.target.closest(".hero") ? e.touches[0].clientX : null;
};
main.ontouchend = (e) => {
  let dx = e.changedTouches[0].clientX - start;
  if (start !== null && Math.abs(dx) > 55) slide(index - Math.sign(dx));
};
startStore()
  .then(() => api("site"))
  .then((s) => {
    site = s;
    document.title = s.name;
    colors();
    bag = bag.filter((id) => find(id)?.stock);
    saved = saved.filter(find);
    bar();
    footer();
    mobileNav();
    route();
    window.onhashchange = () => {
      route();
      highlight();
    };
  })
  .catch((e) => {
    if (e.message !== "locked") fail(e);
  });
