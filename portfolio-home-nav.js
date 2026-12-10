(() => {
  const nav = document.querySelector('.top .home-nav');
  if (!nav) return;
  const motion = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  let frame = 0, point = null, last = '0.000';
  function measure() {
    frame = 0;
    const rect = nav.getBoundingClientRect();
    const distance = point && rect.bottom >= 0
      ? Math.hypot(point.x - (rect.left + rect.width / 2), point.y - (rect.bottom + 4))
      : Infinity;
    const t = Math.max(0, 1 - distance / 175);
    const strength = (t * t * (3 - 2 * t)).toFixed(3);
    if (strength === last) return;
    last = strength;
    nav.style.setProperty('--nav-proximity', (.30 + .70 * strength).toFixed(3));
    nav.style.setProperty('--nav-rule-opacity', (.32 + .26 * strength).toFixed(3));
  }
  function queue() { if (!frame) frame = requestAnimationFrame(measure); }
  function move(event) {
    if (event.pointerType !== 'mouse') return;
    point = {x:event.clientX,y:event.clientY};
    queue();
  }
  function reset() { point = null; queue(); }
  function configure() {
    const method = motion.matches ? 'addEventListener' : 'removeEventListener';
    window[method]('pointermove', move, {passive:true});
    window[method]('scroll', queue, {passive:true});
    window[method]('resize', reset);
    window[method]('blur', reset);
    document.documentElement[method]('pointerleave', reset);
    if (!motion.matches) reset();
  }
  motion.addEventListener('change', configure);
  configure();
})();
