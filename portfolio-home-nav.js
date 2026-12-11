(() => {
  const nav = document.querySelector('.top .home-nav');
  if (!nav) return;
  const motion = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  const links = [...nav.querySelectorAll('a[href]')];
  let frame = 0, point = null, last = 0;
  function measureJoints() {
    const group = nav.getBoundingClientRect();
    if (!group.width) return;
    links.slice(1).forEach((link,index) => {
      const gapMid = (links[index].getBoundingClientRect().right + link.getBoundingClientRect().left) / 2;
      const offset = (gapMid - group.left) / group.width;
      nav.style.setProperty(`--nav-joint-${index + 1}`, `${(offset * 100).toFixed(3)}%`);
    });
    syncJoints(last);
  }
  function syncJoints(strength) {
    links.slice(1).forEach((_,index) => {
      nav.style.setProperty(`--nav-joint-alpha-${index + 1}`, (.50 + .18 * strength).toFixed(3));
    });
  }
  function measure() {
    frame = 0;
    let distance = Infinity;
    if (point) {
      for (const link of links) {
        const rect = link.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > innerHeight || !rect.width) continue;
        const dx = Math.max(rect.left - point.x, point.x - rect.right, 0);
        const dy = Math.max(rect.top - point.y, point.y - rect.bottom, 0);
        distance = Math.min(distance, Math.hypot(dx, dy));
      }
    }
    const t = Math.max(0, 1 - distance / 115);
    const strength = + (t * t * (3 - 2 * t)).toFixed(3);
    if (strength === last) return;
    last = strength;
    nav.style.setProperty('--nav-rule-opacity', (.45 + .17 * strength).toFixed(3));
    syncJoints(strength);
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
  measureJoints();
  if ('ResizeObserver' in window) {
    const sizes = new ResizeObserver(measureJoints);
    [nav, ...links].forEach(link => sizes.observe(link));
  } else {
    window.addEventListener('resize',measureJoints,{passive:true});
  }
})();
