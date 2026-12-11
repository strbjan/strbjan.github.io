(() => {
  const console = document.querySelector("[data-skill-console]");
  if (!console) return;
  const board = console.querySelector(".skill-board");
  const nodes = [...board.querySelectorAll("[data-skill]")];
  const cards = [...console.querySelectorAll("[data-card]")];
  const rails = new Map([...board.querySelectorAll("[data-rail]")].map(rail => [rail.dataset.rail, rail]));
  const wide = matchMedia("(min-width: 861px)");
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  let selected = nodes[0].dataset.skill, transient = null, displayed = null;
  let frame = 0, packetFrame = 0;

  function display(key) {
    if (!wide.matches || displayed === key) return;
    displayed = key;
    console.dataset.active = key;
    for (const card of cards) {
      const active = card.dataset.card === key;
      card.hidden = !active;
      card.open = active;
    }
    for (const node of nodes) node.toggleAttribute("data-preview", node.dataset.skill === key);
    cancelAnimationFrame(packetFrame);
    for (const rail of rails.values()) rail.removeAttribute("data-pulse");
    if (motion.matches)
      packetFrame = requestAnimationFrame(() => { rails.get(key)?.setAttribute("data-pulse", ""); });
  }
  function markSelected() {
    for (const node of nodes) node.setAttribute("aria-pressed", String(node.dataset.skill === selected));
  }
  function updateLayout() {
    displayed = transient = null;
    const active = document.activeElement;
    if (wide.matches) {
      const opened = cards.find(card => card.open);
      if (opened) selected = opened.dataset.card;
      const focusWasSummary = active?.tagName === "SUMMARY" && console.contains(active);
      console.dataset.layout = "map";
      board.hidden = false;
      markSelected();
      display(selected);
      if (focusWasSummary) nodes.find(n => n.dataset.skill === selected)?.focus({preventScroll: true});
    } else {
      delete console.dataset.layout;
      delete console.dataset.active;
      board.hidden = true;
      for (const card of cards) card.hidden = false;
      if (board.contains(active)) cards.find(c => c.dataset.card === selected)?.querySelector("summary")?.focus({preventScroll:true});
    }
  }
  for (const node of nodes) {
    const key = node.dataset.skill;
    node.addEventListener("pointerenter", event => {
      if (event.pointerType === "touch") return;
      transient = key;
      display(key);
    });
    node.addEventListener("pointerleave", () => {
      transient = null;
      const focused = document.activeElement;
      display(focused.matches(".skill-node:focus-visible") ? focused.dataset.skill : selected);
    });
    node.addEventListener("focus", () => display(key));
    node.addEventListener("blur", () => display(transient ?? selected));
    node.addEventListener("click", () => {
      selected = key;
      markSelected();
      display(key);
    });
  }
  board.addEventListener("pointermove", e => {
    if (e.pointerType === "touch" || !motion.matches) return;
    const x = e.clientX, y = e.clientY;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const rect = board.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      board.style.setProperty("--skill-x", Math.round((x - rect.left) / rect.width * 100) + "%");
      board.style.setProperty("--skill-y", Math.round((y - rect.top) / rect.height * 100) + "%");
    });
  }, {passive: true});
  board.addEventListener("pointerleave", () => {
    cancelAnimationFrame(frame);
    board.style.removeProperty("--skill-x");
    board.style.removeProperty("--skill-y");
  });
  wide.addEventListener("change", updateLayout);
  updateLayout();
})();
