/* A public-site cursor accent; the browser pointer and hit targets remain native. */
(() => {
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const layer = document.createElement("div");
  layer.className = "reactive-pointer";
  layer.setAttribute("aria-hidden", "true");
  layer.hidden = true;
  const position = document.createElement("span");
  layer.append(position);
  document.body.append(layer);

  const actionable = 'a[href],button:not(:disabled),[role="button"],summary';
  const suppressed = 'input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"],[role="slider"],iframe';
  const eligible = () => fine.matches && !reduce.matches && !document.hidden;
  let raf = 0, x = 0, y = 0, action = false, pressed = false, suppress = true, seenMouse = false;
  function hide() {
    layer.hidden = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }
  function draw() {
    raf = 0;
    if (!eligible() || !seenMouse || suppress || document.getSelection()?.isCollapsed === false) { hide(); return; }
    layer.dataset.state = action ? pressed ? "press" : "action" : "rest";
    position.style.transform = `translate3d(${x}px,${y}px,0)`;
    layer.hidden = false;
  }
  function schedule() {
    if (!raf) raf = requestAnimationFrame(draw);
  }
  function update(event) {
    if (event.pointerType !== "mouse" || !eligible()) { seenMouse = false; hide(); return; }
    seenMouse = true;
    x = event.clientX; y = event.clientY;
    const target = event.target instanceof Element ? event.target : null;
    const control = target?.closest(actionable);
    action = !!control && !control.closest('[aria-disabled="true"]');
    pressed = (event.buttons & 1) !== 0;
    // Unadorned native caret, drag-selection, and embedded control interactions.
    suppress = !target || !!target.closest(suppressed) || (event.buttons !== 0 && !action);
    schedule();
  }
  function reset() { seenMouse = false; hide(); }
  for (const type of ["pointermove", "pointerdown", "pointerup"]) window.addEventListener(type, update, {passive:true});
  document.documentElement.addEventListener("pointerleave", reset);
  window.addEventListener("pointercancel", reset);
  window.addEventListener("blur", reset);
  window.addEventListener("keydown", reset, {passive:true});
  document.addEventListener("visibilitychange", reset);
  document.addEventListener("selectionchange", () => { if (seenMouse) schedule(); });
  fine.addEventListener("change", reset);
  reduce.addEventListener("change", reset);
})();
