const androidApp = /BuildmartAndroid\//.test(navigator.userAgent);
const pages = location.hostname.endsWith(".github.io");
const standalone =
  matchMedia("(display-mode: standalone)").matches || navigator.standalone;
let account,
  installEvent,
  checking = false;
if (!androidApp && "serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js").catch(console.warn);
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installEvent = event;
});
const download =
  '<a class="primary" href="./downloads/ManipurBuildmart.apk" download>Download Android APK</a>';
function installHelp() {
  modal(
    "<h2>Get the app</h2><h3>Android</h3><p>The Android preview requires a store account. Online sign-in is not connected yet. You can browse the complete catalog here without signing in.</p>" +
      download +
      "<h3>iPhone</h3><p>In Safari or Chrome, tap Share, then Add to Home Screen. If shown, enable Open as Web App and tap Add.</p>" +
      (installEvent
        ? '<button class="primary" id="install">Install web app</button>'
        : ""),
  );
  if ($("#install"))
    $("#install").onclick = async () => {
      await installEvent.prompt();
      installEvent = null;
      dialog.close();
    };
}
function lock(message = "") {
  document.body.className = "locked";
  document.body.innerHTML =
    '<main class="sign"><img alt="" src="./assets/icon192.png"><h1>Manipur Buildmart</h1><p>Sign in with your showroom account.</p><form><label>Username<input name="username" autocapitalize="none" autocomplete="username" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><button class="primary">Sign in</button><p role="alert">' +
    esc(message) +
    "</p></form></main>";
  $("form").onsubmit = async (e) => {
    e.preventDefault();
    let form = e.target;
    form.querySelector("button").disabled = true;
    try {
      await api("login", Object.fromEntries(new FormData(form)));
      location.replace("./app");
    } catch (err) {
      $("[role=alert]").textContent = err.message;
      form.querySelector("button").disabled = false;
    }
  };
}
async function startStore() {
  if (!androidApp) return;
  try {
    account = (await api("session")).username;
  } catch {}
  if (!account) {
    lock();
    throw Error("locked");
  }
  if (localStorage.account !== account) {
    localStorage.removeItem("bag");
    localStorage.removeItem("saved");
    saved = [];
    bag = [];
    localStorage.account = account;
  }
  setInterval(checkAccess, 15000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) checkAccess();
  });
}
async function checkAccess() {
  if (!account || checking) return;
  checking = true;
  try {
    if ((await api("session")).username !== account) location.replace("./app");
  } catch {
    location.replace("./app");
  } finally {
    checking = false;
  }
}
window.buildmartBack = () => {
  if (dialog.open) {
    dialog.close();
    return true;
  }
  if (location.hash) {
    location.hash = "";
    return true;
  }
  if (scrollY > 200) {
    scrollTo(0, 0);
    return true;
  }
  return false;
};
function highlight() {
  document
    .querySelectorAll(".dock button")
    .forEach((b) =>
      b.classList.toggle(
        "current",
        b.dataset.do === (location.hash.startsWith("#shop/") ? "shop" : "home"),
      ),
    );
}
function mobileNav() {
  if (pages || androidApp) $('footer a[href="/admin"]')?.remove();
  const action = androidApp
    ? '<button data-do="logout">Sign out</button>'
    : '<button data-do="install">Get the app</button>';
  $("footer button[data-do=bag]").insertAdjacentHTML("afterend", action);
  const items = [
    ["home", "house", "Home"],
    ["shop", "layer-group", "Shop"],
    ["saved", "heart", "Saved"],
    ["bag", "cart-shopping", "Selection"],
    androidApp
      ? ["logout", "right-from-bracket", "Sign out"]
      : ["install", "mobile-screen-button", "Get app"],
  ];
  document.body.insertAdjacentHTML(
    "beforeend",
    '<div role="navigation" aria-label="Quick links" class="dock">' +
      items
        .map(
          ([k, i, label]) =>
            '<button data-do="' + k + '">' + icon(i) + label + "</button>",
        )
        .join("") +
      "</div>",
  );
  highlight();
  if (androidApp || standalone) document.body.classList.add("installed");
  if (!androidApp && matchMedia("(max-width:900px)").matches) {
    if (!history.state?.guard) {
      history.replaceState({ base: true }, "");
      history.pushState({ guard: true }, "");
    }
    addEventListener("popstate", (e) => {
      if (!e.state?.base) return;
      if (dialog.open) {
        dialog.close();
        history.pushState({ guard: true }, "");
        return;
      }
      if (confirm("Leave Manipur Buildmart?")) history.back();
      else history.pushState({ guard: true }, "");
    });
  }
}
document.addEventListener("click", async (e) => {
  const k = e.target.closest("[data-do]")?.dataset.do;
  if (k === "home") {
    dialog.close();
    location.hash = "";
    scrollTo(0, 0);
  }
  if (k === "shop") shop("All");
  if (k === "install") installHelp();
  if (k === "logout" && confirm("Sign out of this device?")) {
    try {
      await api("logout", {});
      location.replace("./app");
    } catch (e) {
      fail(e);
    }
  }
});

