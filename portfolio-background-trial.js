(() => {
  const mode = new URLSearchParams(location.search).get('background');
  if (mode!=='studio' && mode!=='heat') return;
  const hero = document.querySelector('.front');
  if (!hero) return;
  const root = document.documentElement;
  const sheet = document.createElement('link');
  sheet.rel = 'stylesheet';sheet.href = 'portfolio-background-trial.css?v=1';
  sheet.addEventListener('load',()=>{
    const layer = document.createElement('div');
    layer.className = 'background-trial';
    layer.setAttribute('aria-hidden','true');
    hero.prepend(layer);
    root.dataset.backgroundTrial = mode;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const fine = matchMedia('(hover:hover) and (pointer:fine)');
    const update = (x,y) => {
      if(reduce.matches){x=0;y=0;}
      layer.style.setProperty('--wash-x',x+'px');
      layer.style.setProperty('--wash-y',y+'px');
    };
    let frame=0;
    function scroll(){
      if(frame) return;
      frame=requestAnimationFrame(()=>{
        frame=0;
        if(fine.matches) return;
        const surface=hero.getBoundingClientRect();
        update(0,Math.min(42,Math.max(0,-surface.top)*.15));
      });
    }
    hero.addEventListener('pointermove',ev=>{
      if(!fine.matches || reduce.matches) return;
      const bounds=hero.getBoundingClientRect();
      update(((ev.clientX-bounds.left)/bounds.width-.5)*68,((ev.clientY-bounds.top)/bounds.height-.5)*48);
    },{passive:true});
    hero.addEventListener('pointerleave',()=>update(0,0),{passive:true});
    window.addEventListener('scroll',scroll,{passive:true});
    reduce.addEventListener('change',()=>update(0,0));
    fine.addEventListener('change',()=>update(0,0));
  },{once:true});
  document.head.append(sheet);
})();
