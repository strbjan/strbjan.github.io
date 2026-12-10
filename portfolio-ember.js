(() => {
  const trialBackground=new URLSearchParams(location.search).get('background');
  if(trialBackground==='studio'||trialBackground==='heat') return;
  const root=document.documentElement;
  const hero=document.querySelector('.front');
  if(!hero) return;
  const canvas=document.createElement('canvas');
  canvas.className='ember-field';
  canvas.setAttribute('aria-hidden','true');
  const paint=canvas.getContext('2d',{alpha:true});
  if(!paint) return;
  hero.prepend(canvas);
  root.dataset.ember='ready';

  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const pointer=matchMedia('(hover:hover) and (pointer:fine)');
  const lifetime=590, maxTouches=7;
  let width=0,height=0,frame=0,visible=true;
  let shift=0,desiredShift=0;
  let touches=[],lastTouch=null;

  function queue() {if(!frame) frame=requestAnimationFrame(draw);}
  function restart() {touches=[];lastTouch=null;shift=desiredShift=0;queue();}
  function size() {
    width=hero.clientWidth;height=hero.clientHeight;
    const dpr=Math.max(1,Math.min(devicePixelRatio||1,1.5));
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    paint.setTransform(dpr,0,0,dpr,0,0);
    queue();
  }
  function line(x1,y1,x2,y2,alpha,color,weight) {
    paint.globalAlpha=alpha;paint.strokeStyle=color;paint.lineWidth=weight;
    paint.beginPath();paint.moveTo(x1,y1);paint.lineTo(x2,y2);paint.stroke();
  }
  function draw(now) {
    frame=0;if(!width||!height)return;
    const isReduced=reduce.matches;
    if(isReduced) shift=0;else shift+=(desiredShift-shift)*.17;
    touches=touches.filter(t=>visible&&!isReduced&&now-t.at<lifetime);
    paint.clearRect(0,0,width,height);

    const style=getComputedStyle(root);
    const grid=style.getPropertyValue('--carbon-grid').trim();
    const hot=style.getPropertyValue('--carbon-hot').trim();
    const peak=style.getPropertyValue('--carbon-peak').trim();
    const spacing=width<690 ? 39 : 54;
    const vx=(col,row)=>col*spacing+(row*spacing-height*.5)*.11;
    const vy=(row)=>row*spacing+shift;
    const cols=Math.ceil(width/spacing)+2, rows=Math.ceil(height/spacing)+2;

    for(let col=-2;col<cols;col++){
      const major=col%5===0;
      line(vx(col,-2),vy(-2),vx(col,rows),vy(rows),major?.21:.12,grid,major?1:.7);
    }
    for(let row=-2;row<=rows;row++){
      const y=vy(row);const major=row%4===0;
      line(-16,y,width+16,y,major?.18:.10,grid,major?.9:.7);
    }
    for(let col=0;col<cols;col++){
      for(let row=-2;row<rows;row++){
        const px=vx(col,row),py=vy(row);
        const marker=(col*5+row*3)%11===0;
        if(marker) {
          line(px-3.5,py,px+3.5,py,.35,grid,.85);
          line(px,py-3.5,px,py+3.5,.35,grid,.85);
        }
        let heat=0;
        for(const t of touches){
          const age=Math.max(0,now-t.at);
          const distance=Math.hypot(t.x-px,t.y-py);
          if(distance>170)continue;
          const fade=1-age/lifetime;
          const ring=Math.max(0,1-Math.abs(distance-age*.21)/24)*fade*.64;
          const core=Math.max(0,1-distance/51)*fade*.84;
          heat=Math.max(heat,ring,core);
        }
        if(heat<.06)continue;
        const radius=5+heat*19, color=heat>.61?peak:hot;
        if(heat>.28){
          line(px-radius,py,px+radius,py,heat*.25,hot,3.8);
          line(px-.11*radius,py-radius,px+.11*radius,py+radius,heat*.25,hot,3.8);
        }
        line(px-radius,py,px+radius,py,heat*.89,color,1+heat*.65);
        line(px-.11*radius,py-radius,px+.11*radius,py+radius,heat*.87,color,1+heat*.65);
        paint.globalAlpha=Math.min(.95,heat*1.1);paint.fillStyle=color;
        paint.fillRect(px-1.45,py-1.45,2.9,2.9);
      }
    }
    paint.globalAlpha=1;
    if(visible&&!isReduced&&(touches.length||Math.abs(shift-desiredShift)>.3)) queue();
  }
  new ResizeObserver(size).observe(hero);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible)queue();else{touches=[];lastTouch=null;}
  }).observe(hero);
  hero.addEventListener('pointermove',event=>{
    if(!visible||reduce.matches||!pointer.matches||event.pointerType!=='mouse')return;
    const area=hero.getBoundingClientRect();
    const x=event.clientX-area.left,y=event.clientY-area.top,at=performance.now();
    // Drop dense events before they reach the animation buffer.
    if(lastTouch&&Math.hypot(x-lastTouch.x,y-lastTouch.y)<24)return;
    lastTouch={x,y,at};
    touches.push(lastTouch);
    if(touches.length>maxTouches)touches.shift();
    queue();
  },{passive:true});
  hero.addEventListener('pointerleave',()=>{lastTouch=null;});
  addEventListener('scroll',()=>{
    if(!visible||reduce.matches)return;
    const top=hero.getBoundingClientRect().top;
    desiredShift=Math.min(Math.max(0,-top)*.075,41);queue();
  },{passive:true});
  new MutationObserver(queue).observe(root,{attributes:true,attributeFilter:['data-theme']});
  reduce.addEventListener('change',restart);
  pointer.addEventListener('change',restart);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&frame) {cancelAnimationFrame(frame);frame=0;touches=[];lastTouch=null;}
    else if(!document.hidden)queue();
  });
  size();
})();
