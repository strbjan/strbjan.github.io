/* Small, decorative pixel bird. It never replaces or intercepts the pointer. */
(() => {
  const pointerReady = matchMedia("(hover: hover) and (pointer: fine)");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.createElement("canvas");
  canvas.className = "cursor-bird";
  canvas.width = 28;
  canvas.height = 24;
  canvas.hidden = true;
  canvas.setAttribute("aria-hidden", "true");
  const preference = "jnstbr-cursor-bird";
  let optedIn=true;
  try { optedIn=localStorage.getItem(preference)!=="off"; } catch {}
  const themeSwitch=document.querySelector(".theme-switch");
  if(!themeSwitch) return;
  const toggle=document.createElement("button");
  const isEnglish=document.documentElement.lang.toLowerCase().startsWith("en");
  toggle.className="cursor-bird-toggle";
  toggle.type="button";
  toggle.setAttribute("aria-label",isEnglish ? "Cursor bird" : "Cursor-Vogel");
  toggle.title=isEnglish ? "Toggle the cursor bird" : "Cursor-Vogel ein- oder ausblenden";
  toggle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" shape-rendering="crispEdges"><path fill="#202820" d="M7 1h11v2h3v3h1v5h2v5h-3v3h-2v3H8v-2H5v-2H3v-2H1V8h2V5h2V3h2Z"/><path fill="#9ccbb0" d="M7 2h11v2h2v4h-2V5H8v1H6v3H4V6h2V4h1Z"/><path fill="#e1a468" d="M10 6h7v2h2v4h2v1h2v2h-4v3h-2v2H9v-2H7V9h3Z"/><path fill="#f3cb93" d="M15 12h4v4h-2v3h-5v-2h3z"/><path fill="#1e2822" d="M16 9h2v3h-2z"/><path fill="#f4e3b8" d="M16 9h1v1h-1z"/><path fill="#394951" d="M4 8h6v1h2v8h-2v2H4v-2H2v-7h2z"/><path fill="#83b79b" d="M4 10h6v6H4z"/><path fill="#d9ed86" d="M5 11h3v4H5z"/></svg>';
  themeSwitch.insertAdjacentElement("afterend",toggle);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  document.body.append(canvas);

  const edge="#222a23", shadow="#635138", feather="#da9e5e", breast="#f7cb94";
  const wing="#896b49", pale="#f5e6bf", headband="#304551", pads="#7fb698", lime="#d9ed86";
  const wings=[
    [[8,13],[9,9],[7,5],[2,4],[1,6],[4,9],[5,14],[7,17],[12,17]],
    [[8,12],[4,12],[1,14],[1,17],[5,17],[6,19],[10,18],[13,16]],
    [[8,12],[5,15],[3,18],[3,22],[6,22],[7,20],[10,21],[14,15]],
    [[8,12],[4,11],[1,13],[2,16],[7,18],[12,16]],
  ];
  const frames = { dark:[], light:[] };
  function paint(c,frame,glasses) {
    const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    // Tail, body, head and the beak, stepped by integer pixels.
    rect(edge,1,13,9,3);rect(edge,2,16,6,2);rect(shadow,2,14,7,2);
    rect(edge,5,11,15,8);rect(edge,7,19,10,2);rect(wing,6,13,12,5);
    rect(feather,8,12,12,6);rect(breast,14,15,6,3);rect(feather,9,18,8,1);
    rect(edge,13,6,9,10);rect(edge,15,5,6,12);rect(edge,22,8,2,6);
    rect(feather,14,7,8,8);rect(feather,16,6,5,9);rect(breast,19,9,4,5);
    rect(edge,23,10,4,3);rect(feather,24,11,2,1);
    if(glasses) {
      // A single visible lens in profile, with a temple arm tucked behind the ear cup.
      const frameColor="#181c1d", lens="#32434b", glint="#718d95";
      rect(frameColor,16,8,7,1);rect(frameColor,19,9,5,2);rect(frameColor,20,11,3,1);
      rect(lens,20,9,3,1);rect(lens,21,10,2,1);rect(glint,20,9,1,1);
    } else {
      rect(edge,21,9,1,2);rect(pale,21,9,1,1);
    }
    // Hand-drawn pixel step outlines for four wing poses.
    const poly=(path,color)=>{
      c.fillStyle=color;c.beginPath();c.moveTo(...path[0]);
      path.slice(1).forEach(p=>c.lineTo(...p));c.closePath();c.fill();
    };
    poly(wings[frame],edge);
    const inner=[
      [[3,5],[7,6],[8,11],[10,14],[10,16],[7,16],[6,12],[5,9]],
      [[2,15],[6,13],[10,13],[11,15],[8,17],[6,18],[5,16],[2,16]],
      [[4,19],[7,16],[11,14],[12,15],[9,19],[7,19],[6,21],[4,21]],
      [[2,13],[5,12],[9,13],[11,15],[7,17],[4,15],[2,15]],
    ];
    poly(inner[frame],wing);
    if(frame===0) rect(breast,4,6,2,1);
    else if(frame===2) rect(breast,5,19,2,1);
    else rect(breast,4,14,3,1);
    // Over-ear headphones: thick headband, deep cup, bright outside pad.
    rect(edge,14,4,3,3);rect(edge,16,3,6,3);rect(edge,22,4,2,3);rect(edge,23,6,2,4);
    rect(headband,15,5,2,4);rect(headband,17,4,5,2);rect(headband,22,5,1,3);
    rect(pads,17,4,4,1);
    rect(edge,11,8,6,1);rect(edge,10,9,8,5);rect(edge,11,14,6,1);
    rect(headband,11,9,5,5);rect(pads,12,10,4,3);rect(lime,13,10,2,3);
  }
  for(const [theme,sprites] of Object.entries(frames)) for(let i=0;i<4;i++) {
    const surface=document.createElement("canvas");
    surface.width=28;surface.height=24;
    const brush=surface.getContext("2d",{willReadFrequently:true});
    paint(brush,i,theme==="light");
    // Snap partially covered diagonal pixels to the sprite grid.
    const image=brush.getImageData(0,0,28,24);
    for(let j=3;j<image.data.length;j+=4) image.data[j]=image.data[j]>=127?255:0;
    brush.putImageData(image,0,0);
    sprites.push(surface);
  }
  let raf=0,last=0,moved=0,x=0,y=0,px=0,py=0,heading=1,face=1,visible=false,index=-1;
  const clamp=(n,lo,hi)=>Math.min(Math.max(n,lo),Math.max(lo,hi));
  const supported=()=>pointerReady.matches && !motion.matches;
  const enabled=()=>optedIn && supported() && !document.hidden;
  function hide() {
    visible=false;canvas.hidden=true;last=0;
    cancelAnimationFrame(raf);raf=0;index=-1;
  }
  function frame(t) {
    raf=0;
    if(!visible || !enabled()) {hide();return;}
    const dt=last ? Math.min(42,t-last) : 16;
    last=t;
    const wave=t/300;
    const idle=Math.min(1,Math.max(0,(t-moved-300)/500));
    let offset=-heading*34+idle*Math.cos(wave)*13;
    if (px+offset<24 || px+offset>innerWidth-24) offset=-offset;
    const dx=clamp(px+offset,18,innerWidth-18)-x;
    const dy=clamp(py+19+Math.sin(wave)*3+idle*Math.sin(wave*1.25)*5,16,innerHeight-16)-y;
    x+=dx*(1-Math.exp(-dt/115));
    y+=dy*(1-Math.exp(-dt/135));
    if(Math.abs(dx)>11 && idle<.5) face=Math.sign(dx);
    const pose=Math.floor(t/(idle>.5?105:78))%4;
    const theme=document.documentElement.dataset.theme==="light" ? "light" : "dark";
    const sprite=pose+(theme==="light" ? 4 : 0);
    if(index!==sprite) {
      ctx.clearRect(0,0,28,24);ctx.drawImage(frames[theme][pose],0,0);index=sprite;
    }
    canvas.style.transform=`translate3d(${Math.round(x)-16}px,${Math.round(y)-14}px,0) scaleX(${face})`;
    raf=requestAnimationFrame(frame);
  }
  function syncToggle() {
    toggle.hidden=!supported();
    toggle.setAttribute("aria-pressed",String(optedIn));
    if(!enabled()) hide();
  }
  toggle.addEventListener("click",()=>{
    optedIn=!optedIn;
    try { localStorage.setItem(preference,optedIn ? "on" : "off"); } catch {}
    syncToggle();
  });
  window.addEventListener("storage",e=>{
    if(e.key!==preference && e.key!==null) return;
    try { optedIn=localStorage.getItem(preference)!=="off"; } catch {}
    syncToggle();
  });
  syncToggle();
  window.addEventListener("pointermove",e=>{
    if(e.pointerType!=="mouse" || !enabled()) return;
    if(visible && Math.abs(e.clientX-px)>2) heading=Math.sign(e.clientX-px);
    px=e.clientX;py=e.clientY;moved=performance.now();
    if(!visible) {
      x=clamp(px-34,18,innerWidth-18);y=clamp(py+19,16,innerHeight-16);
      face=heading;visible=true;canvas.hidden=false;
    }
    if(!raf) raf=requestAnimationFrame(frame);
  },{passive:true});
  document.documentElement.addEventListener("pointerleave",hide);
  window.addEventListener("blur",hide);
  document.addEventListener("visibilitychange",()=>{if(document.hidden) hide();});
  pointerReady.addEventListener("change",syncToggle);
  motion.addEventListener("change",syncToggle);
})();
