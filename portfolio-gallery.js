(() => {
  if (!('HTMLDialogElement' in window) || typeof HTMLDialogElement.prototype.showModal !== 'function') return;
  const en = document.documentElement.lang === 'en';
  const labels = en ? ['Close','Previous','Next','Open image'] : ['Schließen','Zurück','Weiter','Bild öffnen'];
  const dialog = document.createElement('dialog');
  dialog.className = 'shot-dialog';
  dialog.setAttribute('aria-labelledby','shot-dialog-title');
  dialog.innerHTML = '<header><strong id="shot-dialog-title"></strong><button type="button" data-close>×</button></header><img alt=""><footer><button type="button" data-prev>‹</button><a></a><button type="button" data-next>›</button></footer>';
  const [close,prev,next] = dialog.querySelectorAll('button');
  [close,prev,next].forEach((b,i) => {b.setAttribute('aria-label',labels[i]);b.title=labels[i]});
  const direct = dialog.querySelector('footer a');
  direct.textContent = labels[3];
  const photo = dialog.querySelector('img');
  let group=[], index=0, origin, finger;
  function show(n){
    index = (n+group.length)%group.length;
    const link=group[index], image=link.querySelector('img');
    photo.src=direct.href=link.href;
    photo.alt=image.alt;
    dialog.querySelector('strong').textContent=image.alt+' · '+(index+1)+' / '+group.length;
  }
  close.addEventListener('click',()=>dialog.close());
  prev.addEventListener('click',()=>show(index-1));
  next.addEventListener('click',()=>show(index+1));
  dialog.addEventListener('close',()=>origin?.focus());
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
  dialog.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(index+(e.key==='ArrowRight'?1:-1));}});
  photo.addEventListener('touchstart',e=>{finger=e.changedTouches[0].clientX;},{passive:true});
  photo.addEventListener('touchend',e=>{const delta=e.changedTouches[0].clientX-finger;if(Math.abs(delta)>45)show(index+(delta<0?1:-1));},{passive:true});
  document.body.append(dialog);
  for(const gallery of document.querySelectorAll('[data-gallery]')) gallery.addEventListener('click',e=>{
    const clicked=e.target.closest('[data-shot]');
    if(!clicked||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0) return;
    e.preventDefault();
    group=[...gallery.querySelectorAll('[data-shot]')];origin=clicked;
    show(group.indexOf(clicked));dialog.showModal();close.focus();
  });
})();
