
"use strict";
(() => {
 const hero=document.querySelector(".hero"), atmosphere=document.querySelector(".hero-atmosphere"), pulse=document.querySelector(".ambient-pulse"), line=document.querySelector(".reading-line");
 if(!line)return;
 const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
 const hover=window.matchMedia("(hover: hover) and (pointer: fine)");
 let frame=0, pointer=null;
 const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
 const draw=()=>{
   frame=0;
   if(reduced.matches)return;
   const scroller=document.scrollingElement, y=scroller.scrollTop, end=Math.max(1,scroller.scrollHeight-scroller.clientHeight);
   line.style.transform="scaleX("+clamp(y/end,0,1).toFixed(4)+")";
   if(pulse) pulse.style.strokeDashoffset=String(-26-clamp(y/15,0,47));
   if(pointer&&hover.matches&&hero&&atmosphere){
     const box=hero.getBoundingClientRect();
     const x=clamp(100*(pointer.x-box.left)/Math.max(1,box.width),0,100);
     const py=clamp(100*(pointer.y-box.top)/Math.max(1,box.height),0,100);
     atmosphere.style.setProperty("--pointer-x",x.toFixed(1)+"%");
     atmosphere.style.setProperty("--pointer-y",py.toFixed(1)+"%");
   }
 };
 const request=()=>{if(!frame&&!reduced.matches)frame=requestAnimationFrame(draw);};
 hero?.addEventListener("pointermove",e=>{
   if(reduced.matches||!hover.matches||e.pointerType==="touch")return;
   pointer={x:e.clientX,y:e.clientY};hero.classList.add("motion-pointer");request();
 },{passive:true});
 hero?.addEventListener("pointerleave",()=>{
   pointer=null;hero.classList.remove("motion-pointer");atmosphere.style.removeProperty("--pointer-x");atmosphere.style.removeProperty("--pointer-y");
 },{passive:true});
 addEventListener("scroll",request,{passive:true});addEventListener("resize",request,{passive:true});
 reduced.addEventListener("change",()=>{document.body.classList.toggle("motion-ready",!reduced.matches);request();});
 document.body.classList.toggle("motion-ready",!reduced.matches);request();
 if("IntersectionObserver" in window){
   const observer=new IntersectionObserver(entries=>{
     for(const entry of entries){
       if(!entry.isIntersecting)continue;
       observer.unobserve(entry.target);
       if(!reduced.matches)entry.target.classList.add("is-entering");
     }
   },{rootMargin:"0px 0px -14% 0px",threshold:0});
   document.querySelectorAll(".case-title").forEach(title=>observer.observe(title));
   document.querySelectorAll(".case-title").forEach(title=>title.addEventListener("animationend",e=>{if(e.animationName==="project-lift")title.classList.remove("is-entering");}));
 }
})();

(()=>{const btn=document.querySelector(".theme-switch");const root=document.documentElement;const sync=()=>btn.setAttribute("aria-pressed",String((root.dataset.theme||"dark")==="dark"));sync();btn.addEventListener("click",()=>{const t=root.dataset.theme==="light"?"dark":"light";root.dataset.theme=t;sync();try{localStorage.setItem("jnstbr-theme",t);}catch{}});for(const a of document.querySelectorAll("[data-language]")){a.addEventListener("click",()=>{try{localStorage.setItem("jnstbr-lang",a.dataset.language);}catch{} if(location.hash)a.href=a.getAttribute("href").split("#")[0]+location.hash;});}})();
"use strict";
(() => {
 const shelf=document.querySelector(".project-shelf");
 if(!shelf)return;
 const slides=[...shelf.querySelectorAll(".project-preview")];
 const prev=document.querySelector("[data-shelf-prev]"),next=document.querySelector("[data-shelf-next]"),counter=document.querySelector(".shelf-position");
 if(!slides.length||!prev||!next||!counter)return;
 const reduced=matchMedia("(prefers-reduced-motion: reduce)");
 const leftFor=(i)=>{
   const limit=shelf.scrollWidth-shelf.clientWidth;
   if(i===slides.length-1)return limit;
   return Math.min(limit,Math.round(slides[i].getBoundingClientRect().left-shelf.getBoundingClientRect().left+shelf.scrollLeft));
 };
 const active=()=>{
   if(shelf.scrollWidth-shelf.clientWidth<5||shelf.scrollLeft<5)return 0;
   if(shelf.scrollWidth-shelf.clientWidth-shelf.scrollLeft<5)return slides.length-1;
   let j=0;
   for(let i=1;i<slides.length;i++) if(Math.abs(leftFor(i)-shelf.scrollLeft)<Math.abs(leftFor(j)-shelf.scrollLeft))j=i;
   return j;
 };
 const update=()=>{
   const i=active();
   prev.disabled=i<=0;
   next.disabled=i>=slides.length-1||shelf.scrollWidth-shelf.clientWidth<5;
   const val=String(i+1).padStart(2,"0")+" / "+String(slides.length).padStart(2,"0");
   if(counter.textContent!==val)counter.textContent=val;
 };
 const go=(i)=>{
   i=Math.max(0,Math.min(slides.length-1,i));
   shelf.scrollTo({left:leftFor(i),behavior:reduced.matches?"auto":"smooth"});
 };
 prev.addEventListener("click",()=>go(active()-1));next.addEventListener("click",()=>go(active()+1));
 shelf.addEventListener("scroll",update,{passive:true});addEventListener("resize",update,{passive:true});
 shelf.addEventListener("keydown",event=>{
   if(event.target!==shelf)return;
   const keys={ArrowLeft:active()-1,ArrowRight:active()+1,Home:0,End:slides.length-1};
   if(!Object.hasOwn(keys,event.key))return;
   event.preventDefault();go(keys[event.key]);
 });
 update();
})();