/* Aggregate page views; sends only three bounded labels, never page contents. */
(() => {
  "use strict";
  if (location.origin !== "https://jnstbr.com") return;
  const routes = new Map(Object.entries({
  "/": "portfolio.home.de",
  "/index.html": "portfolio.home.de",
  "/en.html": "portfolio.home.en",
  "/profil.html": "portfolio.profile.de",
  "/about.html": "portfolio.profile.en",
  "/kontakt.html": "portfolio.contact.de",
  "/contact.html": "portfolio.contact.en",
  "/tools.html": "portfolio.tools.de",
  "/tools-en.html": "portfolio.tools.en",
  "/personal.html": "portfolio.personal.de",
  "/personal-en.html": "portfolio.personal.en",
  "/applydesk.html": "portfolio.applydesk.de",
  "/applydesk-en.html": "portfolio.applydesk.en",
  "/linienlage.html": "portfolio.linienlage.de",
  "/linienlage-en.html": "portfolio.linienlage.en",
  "/labrelay.html": "portfolio.labrelay.de",
  "/labrelay-en.html": "portfolio.labrelay.en",
  "/framecheck/": "portfolio.framecheck",
  "/framecheck/index.html": "portfolio.framecheck",
  "/traceguard/": "portfolio.traceguard",
  "/traceguard/index.html": "portfolio.traceguard",
  "/freigabeakte/": "portfolio.freigabeakte.de",
  "/freigabeakte/index.html": "portfolio.freigabeakte.de",
  "/freigabeakte/en.html": "portfolio.freigabeakte.en"
}));
  const view = routes.get(location.pathname);
  if (!view) return;
  const origin = "https://vinyl.jnstbr.com";
  const menuId = "jnstbr-owner-analytics";
  const privacyOptOut = () => navigator.globalPrivacyControl === true ||
    [navigator.doNotTrack, window.doNotTrack, navigator.msDoNotTrack]
      .some(value => ["1", "yes"].includes(String(value).toLowerCase()));
  const matchesDomain = (host, domain) => host === domain || host.endsWith("." + domain);
  function referrerGroup() {
    if (!document.referrer) return "direct";
    let host;
    try {
      const url = new URL(document.referrer);
      if (url.protocol !== "https:" && url.protocol !== "http:") return "external";
      host = url.hostname.toLowerCase();
    } catch { return "external"; }
    // Never use the actual referrer hostname as a reported value.
    if (matchesDomain(host, "jnstbr.com")) return "internal";
    const search = ["google.com","google.at","google.de","google.co.uk","bing.com","duckduckgo.com","search.yahoo.com","ecosia.org","search.brave.com","startpage.com"];
    const social = ["facebook.com","instagram.com","linkedin.com","reddit.com","tiktok.com","twitter.com","x.com","bsky.app","youtube.com"];
    if (search.some(domain => matchesDomain(host, domain))) return "search";
    if (social.some(domain => matchesDomain(host, domain))) return "social";
    return "external";
  }
  function deviceGroup() {
    // One deliberately coarse local classification; no UA, dimensions or device ID is transmitted.
    try {
      if (matchMedia("(pointer: coarse)").matches)
        return matchMedia("(max-width: 767px)").matches ? "mobile" : "tablet";
      return matchMedia("(pointer: fine)").matches ? "desktop" : "unknown";
    } catch { return "unknown"; }
  }
  let viewSent = false;
  function sendView() {
    if (viewSent || privacyOptOut()) return;
    if (document.prerendering || document.visibilityState === "hidden") return;
    viewSent = true;
    const body = JSON.stringify({view, referrer: referrerGroup(), device: deviceGroup()});
    // Best effort, never block the page; no retry or visit/session storage.
    void fetch(origin + "/api/analytics/view", {
      method: "POST", mode: "cors", redirect: "error", credentials: "omit", cache: "no-store",
      referrerPolicy: "no-referrer", headers: {"Content-Type": "text/plain;charset=UTF-8"}, body
    }).catch(() => {});
  }
  let requestGeneration = 0;
  function removeMenu() {
    document.getElementById(menuId)?.remove();
  }
  function showMenu() {
    if (!document.body || document.getElementById(menuId)) return;
    const menu = document.createElement("details");
    menu.id = menuId;
    menu.className = "jnstbr-owner-analytics";
    const summary = document.createElement("summary");
    summary.textContent = "Admin";
    const link = document.createElement("a");
    link.textContent = "Analytics ↗";
    link.href = origin + "/admin/analytics";
    link.rel = "noreferrer";
    link.referrerPolicy = "no-referrer";
    menu.append(summary, link);
    menu.addEventListener("keydown", event => {
      if (event.key === "Escape" && menu.open) {
        menu.open = false;
        summary.focus();
      }
    });
    document.body.append(menu);
  }
  async function checkOwner() {
    const generation = ++requestGeneration;
    removeMenu();
    try {
      const response = await fetch(origin + "/api/analytics/owner", {
        method: "GET", mode: "cors", redirect: "error", credentials: "include", cache: "no-store",
        referrerPolicy: "no-referrer"
      });
      if (!response.ok) return;
      const result = await response.json();
      if (generation === requestGeneration && result?.owner === true && !document.prerendering)
        showMenu();
    } catch { /* Missing/unavailable authorization never reveals an Admin link. */ }
  }
  let ownerChecked = false;
  function activate() {
    if (document.prerendering || document.visibilityState === "hidden") return;
    sendView();
    if (!ownerChecked) {
      ownerChecked = true;
      void checkOwner();
    }
  }
  document.addEventListener("visibilitychange", activate);
  if (document.prerendering) document.addEventListener("prerenderingchange", activate, {once: true});
  // Back/forward cache may restore a stale menu after the owner has logged out.
  window.addEventListener("pagehide", () => { ++requestGeneration; removeMenu(); });
  window.addEventListener("pageshow", event => {
    if (event.persisted) {
      ownerChecked = false;
      activate();
    }
  });
  // This script is deferred by the HTML entry point and has no access to app data.
  activate();
})();
