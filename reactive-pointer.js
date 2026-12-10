/* Enable the native image cursor only on public pages. The separate trail never handles input. */
(() => {
  const root=document.documentElement;
  root.dataset.customPointer="";
  const eligible=matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  const layer=document.createElement("div");
  layer.className="pointer-trail";
  layer.hidden=true;
  layer.setAttribute("aria-hidden","true");
  const surface=document.createElement("canvas");
  const size=128, half=size/2, scale=Math.min(2,Math.max(1,window.devicePixelRatio || 1));
  surface.width=surface.height=Math.ceil(size*scale);
  const brush=surface.getContext("2d");
  if(!brush) return;
  brush.scale(scale,scale);
  layer.append(surface);
  document.body.append(layer);

  const noTrail="input,textarea,select,iframe,[contenteditable]:not([contenteditable='false']),[role='textbox'],[role='slider']";
  const palette={dark:["#dbe38e","#87cda4","#81bcd4","#e1a97b"],light:["#887044","#4d8170","#487293","#ad6847"]};
  const life=150, maxLength=52, maxJump=44;
  let points=[], frame=0, distance=0;
  function reset() {
    cancelAnimationFrame(frame);
    frame=0;points=[];distance=0;
    layer.hidden=true;
    brush.clearRect(0,0,size,size);
  }
  function draw(now) {
    frame=0;
    points=points.filter(p=>now-p.at<life);
    if(points.length<2 || !eligible.matches || document.hidden) { if(points.length===0 || !eligible.matches || document.hidden) reset();else layer.hidden=true;return; }
    const last=points.at(-1), originX=last.x-half, originY=last.y-half;
    brush.clearRect(0,0,size,size);
    brush.lineWidth=1.45;brush.lineCap="round";
    const colors=palette[root.dataset.theme==="light" ? "light" : "dark"];
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];
      brush.globalAlpha=Math.min(1,Math.max(0,1-(now-b.at)/life))*.65;
      brush.strokeStyle=colors[Math.floor((b.distance%64)/16)];
      brush.beginPath();brush.moveTo(a.x-originX,a.y-originY);brush.lineTo(b.x-originX,b.y-originY);brush.stroke();
    }
    brush.globalAlpha=1;
    surface.style.transform=`translate3d(${originX}px,${originY}px,0)`;
    layer.hidden=false;
    frame=requestAnimationFrame(draw);
  }
  function move(e) {
    if(!eligible.matches || document.hidden || e.pointerType!=="mouse" || e.buttons!==0 ||
       !(e.target instanceof Element) || e.target.closest(noTrail) || document.activeElement?.matches(noTrail) || document.getSelection()?.isCollapsed===false) { reset();return; }
    const x=e.clientX,y=e.clientY,at=performance.now(),previous=points.at(-1);
    if(previous && (at-previous.at>=life || Math.hypot(x-previous.x,y-previous.y)>maxJump)) reset();
    const last=points.at(-1);
    if(last){
      const step=Math.hypot(x-last.x,y-last.y);
      if(step<2) return;
      distance+=step;
    }
    points.push({x,y,at,distance});
    points=points.filter(p=>at-p.at<life && distance-p.distance<=maxLength).slice(-20);
    if(points.length>1 && !frame) frame=requestAnimationFrame(draw);
  }
  window.addEventListener("pointermove",move,{passive:true});
  for(const event of ["pointerdown","pointercancel","blur","keydown","scroll"]) window.addEventListener(event,reset,{passive:true});
  document.documentElement.addEventListener("pointerleave",reset);
  document.addEventListener("visibilitychange",reset);
  document.addEventListener("selectionchange",()=>{if(document.getSelection()?.isCollapsed===false) reset();});
  eligible.addEventListener("change",reset);
})();
