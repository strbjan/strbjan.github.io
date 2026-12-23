const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "..", "site-analytics.js"), "utf8");

function events() {
  const handlers = new Map();
  return {
    addEventListener(name, fn) { if (!handlers.has(name)) handlers.set(name, []); handlers.get(name).push(fn); },
    emit(name, event = {}) { for (const fn of handlers.get(name) || []) fn(event); }
  };
}
function fixture(options = {}) {
  const requests = [];
  const nodes = new Map();
  let focusTarget;
  const window = events();
  const document = Object.assign(events(), {
    referrer: options.referrer || "",
    prerendering: !!options.prerendering,
    visibilityState: options.hidden ? "hidden" : "visible",
    getElementById(id) { return nodes.get(id) || null; },
    body: { append(node) { nodes.set(node.id, node); } },
    createElement(tag) {
      return Object.assign(events(), {
        tag, children: [],
        append(...nodes) { this.children.push(...nodes); },
        remove() { nodes.delete(this.id); },
        focus() { focusTarget = this; }
      });
    }
  });
  const ownerUrl = "https://vinyl.jnstbr.com/api/analytics/owner";
  let ownerAnswer = options.owner ?? false;
  const context = {
    URL, document, window,
    location: { origin: options.origin || "https://jnstbr.com", pathname: options.pathname || "/",
      search: "?personal=email@example.test", hash: "#secret-filename.png" },
    navigator: { doNotTrack: options.dnt, globalPrivacyControl: options.gpc },
    matchMedia(query) { return {matches: options.queries?.includes(query) || false}; },
    fetch(url, settings) {
      requests.push({url, settings});
      if (url === ownerUrl) {
        if (options.deferred) return options.deferred();
        if (options.error) return Promise.reject(new Error("offline"));
        return Promise.resolve({ok: options.ok !== false, json: async () => ({owner: ownerAnswer})});
      }
      return Promise.resolve({ok: true});
    }
  };
  vm.runInNewContext(source, context);
  return {requests, document, window, focus() { return focusTarget; },
    setOwner(value) { ownerAnswer = value; }, menu() { return nodes.get("jnstbr-owner-analytics"); },
    get report() {return requests.filter(request => request.settings.method === "POST");},
    get auth() {return requests.filter(request => request.settings.method === "GET");}};
}
const settle = () => new Promise(resolve => setImmediate(resolve));

test("public page counts fixed route and only categories; no identifiers or URLs", async () => {
  const f = fixture({pathname:"/framecheck/", referrer:"https://www.google.at/search?q=private+phrase", queries:["(pointer: coarse)", "(max-width: 767px)"]});
  await settle();
  assert.equal(f.report.length,1);
  const event = f.report[0];
  assert.equal(event.url,"https://vinyl.jnstbr.com/api/analytics/view");
  assert.equal(event.settings.credentials,"omit");
  assert.equal(event.settings.referrerPolicy,"no-referrer");
  assert.equal(event.settings.redirect,"error");
  assert.equal(event.settings.headers["Content-Type"],"text/plain;charset=UTF-8");
  assert.deepEqual(JSON.parse(event.settings.body), {view:"portfolio.framecheck",referrer:"search",device:"mobile"});
  assert.equal(f.menu(),undefined);
  assert.equal(f.auth.length,1);
  assert.equal(f.auth[0].settings.credentials,"include");
  assert.equal(f.auth[0].settings.referrerPolicy,"no-referrer");
  f.document.emit("visibilitychange");
  f.window.emit("pageshow", {persisted:false});
  assert.equal(f.report.length,1);
});

test("unknown paths and local origins are entirely inert", async () => {
  for (const options of [{origin:"http://localhost:8000"},{origin:"https://www.jnstbr.com"},{pathname:"/framecheck-source/"},{pathname:"/admin/private"},{pathname:"/contact.html/private"}]) {
    const f=fixture(options); await settle(); assert.equal(f.requests.length,0);
  }
});

test("opt out suppresses all telemetry independently of owner-only link check", async () => {
  for (const options of [{dnt:"1"},{dnt:1},{dnt:"yes"},{gpc:true}]) {
    const f=fixture({...options,owner:true});await settle();
    assert.equal(f.report.length,0); assert.equal(f.auth.length,1);
    assert.ok(f.menu());
  }
});

test("owner menu uses a native expander and links only to protected central destination", async () => {
  const f=fixture({owner:true});await settle();
  const menu=f.menu();assert.equal(menu.tag,"details");
  assert.equal(menu.children[0].tag,"summary");
  assert.equal(menu.children[0].textContent,"Admin");
  assert.equal(menu.children[1].href,"https://vinyl.jnstbr.com/admin/analytics");
  assert.equal(menu.children[1].referrerPolicy,"no-referrer");
  menu.open=true; menu.emit("keydown",{key:"Escape"});
  assert.equal(menu.open,false);assert.equal(f.focus(),menu.children[0]);
});

test("owner checks fail closed and pagehide rejects stale asynchronous response", async () => {
  for (const options of [{owner:"true"},{error:true},{owner:true,ok:false}]) {
    const f=fixture(options);await settle();assert.equal(f.menu(),undefined);
  }
  let resolve;
  const f=fixture({deferred:()=>new Promise(r=>{resolve=r;})});
  f.window.emit("pagehide");resolve({ok:true,json:async()=>({owner:true})});await settle();
  assert.equal(f.menu(),undefined);
});

test("hidden/pre-rendered documents count only when opened; restored page does not count twice", async () => {
  const f=fixture({hidden:true,prerendering:true,owner:true});await settle();
  assert.equal(f.requests.length,0);
  f.document.visibilityState="visible"; f.document.prerendering=false;
  f.document.emit("prerenderingchange"); f.document.emit("visibilitychange"); await settle();
  assert.equal(f.report.length,1); assert.ok(f.menu());
  f.window.emit("pagehide"); assert.equal(f.menu(),undefined);
  f.setOwner(false); f.window.emit("pageshow",{persisted:true}); await settle();
  assert.equal(f.report.length,1); assert.equal(f.auth.length,2); assert.equal(f.menu(),undefined);
});

test("all known route labels and referrer groups are bounded", async () => {
  const routes = {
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
};
  for (const [pathname,view] of Object.entries(routes)) {
    const f=fixture({pathname,referrer:"https://external.example/alice@example.test",queries:["(pointer: fine)"]});
    await settle(); assert.equal(f.report.length,1);
    assert.deepEqual(JSON.parse(f.report[0].settings.body), {view,referrer:"external",device:"desktop"});
  }
  for(const [referrer,expected] of [["","direct"],["https://jnstbr.com/private","internal"],["https://deepcut.jnstbr.com/anything","internal"],["https://reddit.com/u/private","social"],["https://google.com.evil.example/q","external"],["https://notjnstbr.com/","external"],["not-a-url","external"]]) {
    const f=fixture({referrer,queries:["(pointer: coarse)"]}); await settle();
    const event=JSON.parse(f.report[0].settings.body);
    assert.equal(event.referrer,expected); assert.equal(event.device,"tablet");
  }
});
