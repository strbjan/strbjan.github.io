/* Home navigation: a stale fragment must never override the reading position. */
(() => {
  const key = "jnstbr-home-language-position";
  const navigation = performance.getEntriesByType("navigation")[0]?.type;
  const reloading = navigation === "reload" || (!navigation && performance.navigation?.type === 1);
  const sections = [".front", ".home-projects", ".proof-surface", "#kleine-tools", "#eigene-projekte"];
  let position = null;

  if (reloading) {
    // Clear the old Projects (or similar) target before WebKit can scroll to it.
    if (location.hash) history.replaceState(history.state, "", location.pathname + location.search);
    position = { y: 0 };
  } else if (navigation !== "back_forward") {
    try {
      const pending = JSON.parse(sessionStorage.getItem(key) || "null");
      if (pending?.url === location.href && Date.now() - pending.at < 20000) {
        position = pending;
        sessionStorage.removeItem(key);
      }
    } catch {}
  }
  if (position) {
    history.scrollRestoration = "manual";
    addEventListener("pageshow", () => {
      const block = position.section && document.querySelector(position.section);
      const top = block ? block.getBoundingClientRect().top + scrollY + position.offset : position.y;
      scrollTo({top: Math.max(0, top), left: 0, behavior: "instant"});
      history.scrollRestoration = "auto";
    }, {once: true});
  }

  document.addEventListener("click", event => {
    const link = event.target.closest?.("[data-language]");
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (link.lang === document.documentElement.lang) { event.preventDefault(); return; }
    const destination = new URL(link.href);
    destination.hash = "";
    const y = Math.max(0, scrollY);
    const section = y > 1 ? sections.findLast(selector => {
      const block = document.querySelector(selector);
      return block && block.getBoundingClientRect().top <= 12;
    }) : null;
    const block = section && document.querySelector(section);
    try {
      sessionStorage.setItem(key, JSON.stringify({
        url: destination.href, at: Date.now(), y, section,
        offset: block ? -block.getBoundingClientRect().top : 0
      }));
    } catch {}
    // Keep an ordinary navigation entry, preserving Back and opening in new tabs.
    link.href = destination.href;
  });
})();
