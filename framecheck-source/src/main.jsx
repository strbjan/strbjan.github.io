import React,{useEffect,useLayoutEffect,useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import {scan,locateChanges} from "./pixels.js";
import data from "./captures.json";
import digests from "./capture-digests.json";
import ReviewPanel from "./ReviewPanel.jsx";
import {fileFingerprint} from "./review.js";
import {planNormalization,projectRegions} from "./normalization.js";
import {inspectImage,decodeImage} from "./image-file.js";
import "./style.css";

const paths={
  dual:"M3 5h8v14H3z m10 0h8v14h-8z",expand:"M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5",play:"M8 5l11 7-11 7z",stop:"M8 8h8v8H8z",download:"M12 3v12m-4-4 4 4 4-4M4 17v4h16v-4",
  brand:"M4 8V4h5m11 4V4h-5M4 16v4h5m11-4v4h-5M12 3v18",desktop:"M3 4h18v13H3z m5 17h8m-4-4v4",phone:"M7 2h10v20H7z m4 17h2",
  sun:"M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11 1.5 1.5M19 5l-1.5 1.5m-11 11L5 19m11-7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z",moon:"M20 14A8 8 0 0 1 10 4 8 8 0 1 0 20 14z",
  split:"M3 5h18v14H3z m9-16v18",diff:"M4 4h16v16H4z M8 8h2m4 0h2M8 12h2m4 0h2m-8 4h2m4 0h2",flip:"M4 8h15l-4-4m5 12H5l4 4",external:"M13 5h6v6m0-6-9 9m7-1v6H5V7h6",import:"M12 16V4m-4 4 4-4 4 4M4 15v5h16v-5",close:"m6 6 12 12M6 18 18 6",copy:"M8 8h12v12H8z M5 16H4V4h12v1",reset:"M4 12a8 8 0 1 1 2 6m-2-2v-4h4",dot:"M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8z",focus:"M4 8V4h4m12 4V4h-4M4 16v4h4m12-4v4h-4m-4-9v2m-1-1h2",chev:"m9 6 6 6-6 6",help:"M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2m0 3h.01"
};
function Icon({name,size=17}) {return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>;}
function Segment({label,list,value,onChange}) {return <div className="segment" role="group" aria-label={label}>{list.map(([id,text,icon])=><button key={id} type="button" aria-pressed={value===id} onClick={()=>onChange(id)}>{icon&&<Icon name={icon}/>}<span>{text}</span></button>)}</div>;}
const demos=[
  {id:"overview",name:"Homepage refresh",route:"/",old:"346756d4562a51727e601c66dff543f93c137ad5",next:"8e4d47e5564d222954fe994765cc1f72db351330",desc:"ApplyDesk moves into the lead, with a redesigned project switcher.",focus:"Project showcase"},
  {id:"contrast",name:"Profile contrast",route:"/profil.html",old:"f729f1df528a0d5c34dae6816d99c4a7d5e9f25f",next:"346756d4562a51727e601c66dff543f93c137ad5",desc:"The introductory paragraph gets a readable foreground in Light. Dark stays unchanged.",focus:"Introduction"}
];
const asset=(url)=>import.meta.env.BASE_URL+url;
function startState(){
  const q=new URLSearchParams(location.hash.slice(1));
  return {id:demos.some(d=>d.id===q.get("release"))?q.get("release"):"overview",device:q.has("device")?(q.get("device")==="phone"?"phone":"desktop"):(matchMedia("(max-width: 600px)").matches?"phone":"desktop"),theme:q.get("theme")==="light"?"light":"dark",view:["diff","before","after","dual"].includes(q.get("view"))?q.get("view"):"split",split:q.has("split")&&Number.isFinite(+q.get("split"))?Math.min(100,Math.max(0,+q.get("split"))):50};
}
function ImportDialog({onClose,onAccept}) {
  const box=useRef(null);const [files,setFiles]=useState([]),[status,setStatus]=useState(""),[busy,setBusy]=useState(false),[over,setOver]=useState(null);
  const choose=(i,file)=>{if(!file||busy)return;setStatus("");setFiles(all=>{const next=[...all];next[i]=file;return next;});};
  useEffect(()=>{box.current.showModal();},[]);
  async function submit(e){
    e.preventDefault();if(busy||!files[0]||!files[1])return;setBusy(true);setStatus("");
    let a,b,urls=[];
    try {
      // Inspect both headers before allocating any decoded bitmaps.
      const firstSize=await inspectImage(files[0]),secondSize=await inspectImage(files[1]);
      const firstPhoto=await decodeImage(files[0],firstSize);a=firstPhoto.bitmap;
      const secondPhoto=await decodeImage(files[1],secondSize);b=secondPhoto.bitmap;
      const downsized=firstPhoto.reduced||secondPhoto.reduced;
      const normalization=downsized||a.width!==b.width||a.height!==b.height?planNormalization(a,b):null;
      if(downsized){
        normalization.processingSizes=normalization.originals;
        normalization.originals=[firstPhoto.original,secondPhoto.original];
        normalization.downsampledForSafety=true;
        normalization.method="center-fit-source-resize-v1";
      }
      const c=document.createElement("canvas");c.width=normalization?.width??a.width;c.height=normalization?.height??a.height;
      const ctx=c.getContext("2d",{willReadFrequently:true});
      const blob=async()=>{const image=await new Promise(resolve=>c.toBlob(resolve,"image/png"));if(!image)throw Error("Could not create the comparison image.");return image;};
      const roi=normalization?.overlap??{x:0,y:0,width:c.width,height:c.height};
      const draw=(bmp,i)=>{
        const rect=normalization?.rects[i]??roi;
        ctx.clearRect(0,0,c.width,c.height);
        ctx.imageSmoothingQuality="high";
        ctx.drawImage(bmp,rect.x,rect.y,rect.width,rect.height);
        return ctx.getImageData(roi.x,roi.y,roi.width,roi.height);
      };
      const first=draw(a,0),before=normalization?await blob():files[0];
      const second=draw(b,1),after=normalization?await blob():files[1];
      const out=ctx.createImageData(roi.width,roi.height);
      const changed=scan(first.data,second.data,out.data);
      let regions=locateChanges(out.data,roi.width,roi.height);
      if(normalization)regions=projectRegions(regions,normalization);
      ctx.clearRect(0,0,c.width,c.height);ctx.putImageData(out,roi.x,roi.y);
      const diff=await blob();
      let fingerprints=null;
      try{fingerprints=[await fileFingerprint(files[0]),await fileFingerprint(files[1])];}
      catch{/* Private notes remain available for this tab if hashing is unavailable. */}
      urls=[before,after,diff].map(f=>URL.createObjectURL(f));
      if(!box.current){urls.forEach(u=>URL.revokeObjectURL(u));return;}
      onAccept({before:urls[0],after:urls[1],diff:urls[2],urls,w:c.width,h:c.height,pct:100*changed/(roi.width*roi.height),regions,fingerprints,normalization,names:files.map(f=>f.name)});
    } catch(err){urls.forEach(u=>URL.revokeObjectURL(u));setStatus(err.message);}
    finally{a?.close();b?.close();setBusy(false);}
  }
  return <dialog ref={box} onCancel={e=>{e.preventDefault();onClose();}} aria-labelledby="import-title">
    <form onSubmit={submit}><div className="dialog-head"><div className="eyebrow">LOCAL WORKSPACE</div><button type="button" className="icon-btn" onClick={onClose} aria-label="Close import"><Icon name="close"/></button></div>
    <h2 id="import-title">Compare your screenshots</h2><p>No upload or account. Your screenshots stay in this tab.</p>
    <div className="import-pair">{["Before","After"].map((txt,i)=><div className="file-slot" key={txt}>
      <input className="sr-only" id={"import-file-"+i} type="file" aria-label={txt+" screenshot"} accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>choose(i,e.target.files[0])}/>
      <label className="file" data-over={over===i} data-ready={Boolean(files[i])} htmlFor={"import-file-"+i}
        onDragOver={e=>{e.preventDefault();e.dataTransfer.dropEffect=busy?"none":"copy";if(!busy)setOver(i);}}
        onDragLeave={e=>{if(!(e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget)))setOver(null);}}
        onDrop={e=>{e.preventDefault();setOver(null);choose(i,e.dataTransfer.files[0]);}}>
        <Icon name="import"/><strong>{txt}</strong><span>{files[i]?.name??"Choose or drop a file"}</span>
      </label>
    </div>)}</div>
    <p className="fine">PNG, JPEG or WebP, up to 20 MiB each. Larger images are automatically reduced for comparison.</p>
    <p className="error" role="alert">{status}</p>
    <button className="primary" disabled={busy||!files[0]||!files[1]}>{busy?"Comparing…":"Compare images"}</button></form>
  </dialog>;
}
function App(){
  const initial=useRef(startState()).current;
  const [id,setId]=useState(initial.id),[device,setDevice]=useState(initial.device),[theme,setTheme]=useState(initial.theme),[view,setView]=useState(initial.view),[split,setSplit]=useState(initial.split),[reveal,setReveal]=useState(100);
  const [zoom,setZoom]=useState(1),[temp,setTemp]=useState(null),[dialog,setDialog]=useState(false),[toast,setToast]=useState(""),[bounds,setBounds]=useState({w:800,h:600});
  const [focusMode,setFocusMode]=useState(false),[activeRegion,setActiveRegion]=useState(null),[playing,setPlaying]=useState(false),[exporting,setExporting]=useState(false);
  const surface=useRef(null), frame=useRef(null),importBtn=useRef(null), timer=useRef(null), latestLocal=useRef(null), focusBtn=useRef(null), motion=useRef(null);
  const release=demos.find(d=>d.id===id)??demos[0];
  const local=id==="local" && !!temp;
  const pair=local?temp:data[id][device][theme];
  const marks=pair.regions??[];
  const region=activeRegion===null?null:marks[activeRegion];
  const fingerprints=local?pair.fingerprints:[digests[pair.before],digests[pair.after],digests[pair.diff]];
  const normalization=local?pair.normalization:null;
  const comparisonProfile=local?"local":[id,device,theme].join(":");
  const overlapPercent=normalization?100*normalization.overlap.width*normalization.overlap.height/(pair.w*pair.h):100;
  const sizeLabel=({width,height})=>width+" × "+height;
  const reviewKey=fingerprints?.every(Boolean)?[comparisonProfile,...(normalization?[normalization.method]:[]),pair.w,pair.h,...fingerprints].join(":"):null;
  const reviewScope={
    comparison:local?"local":"release",title:local?"Local comparison":release.name,
    dimensions:{width:pair.w,height:pair.h},changedPixelsPercent:pair.pct,
    ...(normalization?{normalization}:{}),
    ...(local?{files:pair.names}:{device,theme,revisions:{before:release.old,after:release.next}}),
    ...(fingerprints?.every(Boolean)?{sha256:{before:fingerprints[0],after:fingerprints[1],...(local?{}:{diff:fingerprints[2]})}}:{})
  };
  const dual=view==="dual";
  const url=local?"Local images":"jnstbr.com"+release.route;
  const fitWidth=Math.max(1,Math.min(
    (bounds.w-(dual?12:0))/(dual?2:1),
    (bounds.h-(dual?29:0))*pair.w/pair.h,
    Math.max(pair.w,device==="phone"&&!local?390:1440)
  ));
  const width=Math.floor(fitWidth*zoom);
  const h=width*pair.h/pair.w;
  const fitHeight=Math.ceil(fitWidth*pair.h/pair.w)+(dual?29:0);
  const layoutW=dual?width*2+12:width;
  const file=key=>local?pair[key]:asset(pair[key]);
  useLayoutEffect(()=>{
    const el=surface.current;
    const measure=()=>{
      const style=getComputedStyle(el);
      const inline=parseFloat(style.paddingLeft)+parseFloat(style.paddingRight);
      const block=parseFloat(style.paddingTop)+parseFloat(style.paddingBottom);
      const w=el.offsetWidth-inline-2;
      const h=focusMode?el.offsetHeight-block-2:Math.min(1200,Math.max(200,window.innerHeight*.84)-block);
      setBounds(prev=>prev.w===w&&prev.h===h?prev:{w,h});
    };
    measure();
    const obs=new ResizeObserver(measure);obs.observe(el);
    window.addEventListener("resize",measure);
    return ()=>{obs.disconnect();window.removeEventListener("resize",measure);};
  },[focusMode]);
  useEffect(()=>{surface.current.scrollTo(0,0);setActiveRegion(null);stop();},[id,device,theme]);
  useEffect(()=>{if(!focusMode)return;const previous=document.body.style.overflow;document.body.style.overflow="hidden";return()=>{document.body.style.overflow=previous;};},[focusMode]);
  useEffect(()=>{if(!local&&!playing){const q=new URLSearchParams({release:id,device,theme,view,split:String(split)});try{history.replaceState(null,"","#"+q);}catch{/* Browser may throttle rapid history writes. */}}},[id,device,theme,view,split,local,playing]);
  useEffect(()=>()=>{latestLocal.current?.urls.forEach(u=>URL.revokeObjectURL(u));clearTimeout(timer.current);cancelAnimationFrame(motion.current);},[]);
  useEffect(()=>{const key=e=>{
    if(!dialog && e.key==="Escape" && focusMode) {e.preventDefault();setFocusMode(false);requestAnimationFrame(()=>focusBtn.current?.focus());return;}
    if(dialog||e.metaKey||e.ctrlKey||e.altKey||/^(INPUT|BUTTON|SELECT|TEXTAREA)$/.test(e.target.tagName)||e.target.isContentEditable)return;
    const k=e.key.toLowerCase(),m={s:"split",d:"diff",b:"before",a:"after",v:"dual"};
    if(k==="f"){e.preventDefault();setFocusMode(v=>!v);requestAnimationFrame(()=>focusBtn.current?.focus());}
    if(m[k])switchView(m[k]);
  };window.addEventListener("keydown",key);return ()=>window.removeEventListener("keydown",key);},[dialog,focusMode]);
  function msg(s){setToast(s);clearTimeout(timer.current);timer.current=setTimeout(()=>setToast(""),2500);}
  function choose(id){stop();setId(id);setView("split");setSplit(id==="overview"?62:50);setReveal(100);setZoom(1);if(id==="contrast")setTheme("light");}
  function changeZoom(n){const el=surface.current;const prev=frame.current.getBoundingClientRect();const box=el.getBoundingClientRect();const pos=[(el.scrollLeft+el.clientWidth/2)/Math.max(prev.width,el.clientWidth),(el.scrollTop+el.clientHeight/2)/Math.max(prev.height,el.clientHeight)];setZoom(n);requestAnimationFrame(()=>{const f=frame.current;if(!f)return;el.scrollTo(Math.max(0,pos[0]*Math.max(f.offsetWidth,el.clientWidth)-el.clientWidth/2),Math.max(0,pos[1]*Math.max(f.offsetHeight,box.height)-el.clientHeight/2));});}
  function stop(){if(motion.current!==null)cancelAnimationFrame(motion.current);motion.current=null;setPlaying(false);}
  function switchView(mode){stop();setActiveRegion(null);setView(mode);setZoom(1);surface.current?.scrollTo(0,0);}
  function toggleFocus(){setFocusMode(v=>!v);requestAnimationFrame(()=>focusBtn.current?.focus());}
  function sweep(){
    if(playing){stop();return;}
    switchView("split");
    if(matchMedia("(prefers-reduced-motion: reduce)").matches){setSplit(split>50?8:92);return;}
    const direction=split>50?-1:1,begin=direction>0?0:100;
    let start;
    setPlaying(true);setSplit(begin);
    const tick=now=>{
      start??=now;const t=Math.min(1,(now-start)/1050);
      setSplit(Math.round(begin+100*direction*(t*t*(3-2*t))));
      if(t<1)motion.current=requestAnimationFrame(tick);
      else {motion.current=null;setPlaying(false);}
    };
    motion.current=requestAnimationFrame(tick);
  }
  function selectRegion(i){
    const target=marks[i];if(!target)return;
    stop();setView("diff");setActiveRegion(i);setReveal(v=>Math.max(v,Math.min(100,Math.ceil(100*(target.x+target.w)))));setZoom(1);
    requestAnimationFrame(()=>{
      const el=surface.current,f=frame.current;if(!el||!f)return;
      el.scrollTo({top:Math.max(0,(target.y+target.h/2)*f.offsetHeight-el.clientHeight*.5),behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
    });
  }
  async function exportComparison(){
    if(exporting)return;setExporting(true);
    try {
      const images=await Promise.all(["before","after"].map(key=>new Promise((resolve,reject)=>{
        const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=file(key);
      })));
      const width=Math.max(1,Math.floor(pair.w*Math.min(1,950/pair.w,1820/pair.h))), height=Math.max(1,Math.round(width*pair.h/pair.w));
      const canvas=document.createElement("canvas");canvas.width=Math.max(400,2*width+72);canvas.height=height+(normalization?167:142);
      const ctx=canvas.getContext("2d");
      ctx.fillStyle="#15181a";ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.fillStyle="#eef496";ctx.font="bold 20px system-ui";ctx.fillText("FRAMECHECK / RELEASE REVIEW",24,36);
      ctx.fillStyle="#f1f0eb";ctx.font="bold 24px system-ui";ctx.fillText(local?"Local comparison":release.name,24,72,canvas.width-48);
      ctx.fillStyle="#afbab7";ctx.font="15px system-ui";ctx.fillText("BEFORE"+(local?"":"  "+release.old.slice(0,7)),24,108);
      const afterX=Math.max(width+48,200);
      ctx.fillText("AFTER"+(local?"":"  "+release.next.slice(0,7)),afterX,108);
      images.forEach((im,i)=>ctx.drawImage(im,i===0?24:afterX,118,width,height));
      if(normalization){
        ctx.fillStyle="#afbab7";ctx.font="14px system-ui";
        ctx.fillText(normalization.originals.map(sizeLabel).join(" / ")+" px → "+pair.w+" × "+pair.h+" px · Centered fit",24,height+140,canvas.width-48);
        ctx.fillText(normalization.padded?"Only overlapping image areas are compared.":"Both images cover the full comparison area.",24,height+158,canvas.width-48);
      }
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));if(!blob)throw Error();
      const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="framecheck-"+id+".png";a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
      msg("Comparison exported");
    }catch{msg("Could not export this comparison.");}finally{setExporting(false);}
  }
  function exportReview(review) {
    const blob=new Blob([JSON.stringify(review,null,2)+"\n"],{type:"application/json"});
    const url=URL.createObjectURL(blob),link=document.createElement("a");
    link.href=url;link.download="framecheck-"+comparisonProfile.replaceAll(":","-")+"-review.json";
    link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
    msg("Review exported");
  }
  async function copy(){try{await navigator.clipboard.writeText(location.href);msg("Review link copied");}catch{msg("Copy the current URL from your address bar.");}}
  function closeImport(){setDialog(false);requestAnimationFrame(()=>importBtn.current?.focus());}
  function accept(result){latestLocal.current?.urls.forEach(u=>URL.revokeObjectURL(u));latestLocal.current=result;setTemp(result);choose("local");closeImport();}
  return <>
    <header className="mast"><div className="mast-inner"><div className="brand"><img src={asset("mark.svg")} alt="" width="34" height="34"/><span>framecheck<span className="brand-dot">.</span></span></div><span className="studio-label">RELEASE STUDIO</span><div className="mast-actions"><a className="portfolio" href="https://jnstbr.com/">Portfolio</a></div></div></header>
    <main data-focus={focusMode?"on":"off"}>
      <section className="lead"><div><div className="eyebrow"><span className="signal"/> VISUAL RELEASE REVIEW</div><h1>{local?"Local comparison":release.name}<span>.</span></h1><p>{local?"Review two screenshots without sending them anywhere.":release.desc}</p></div><div className="lead-meta"><button type="button" className="primary import" ref={importBtn} onClick={()=>setDialog(true)}><Icon name="import"/>{local?"Compare another pair":"Compare your screenshots"}</button><span>Before &amp; after · on this device</span></div></section>
      <div className="workspace">
        <section className="viewer" aria-label="Screenshot comparison">
          <div className="view-toolbar">
            <Segment label="Comparison view" list={[[ "split","Split","split"],["dual","Dual","dual"],["diff","Diff","diff"],["before","Before"],["after","After"]]} value={view} onChange={switchView}/>
            <div className="viewer-tools">
              <div className="zoom"><button onClick={()=>changeZoom(Math.max(1,zoom-.25))} disabled={zoom<=1} aria-label="Zoom out">−</button><button className="amount" onClick={()=>changeZoom(1)} aria-label="Reset to fit" title="Fit entire image">{zoom===1?"Fit":Math.round(zoom*100)+"%"}</button><button onClick={()=>changeZoom(Math.min(2.5,zoom+.25))} disabled={zoom>=2.5} aria-label="Zoom in">+</button></div>
              <button type="button" className="icon-btn focus-toggle" ref={focusBtn} onClick={toggleFocus} aria-pressed={focusMode} aria-label={focusMode?"Exit focus mode":"Enter focus mode"} title={focusMode?"Exit focus mode (Esc)":"Focus mode (F)"}><Icon name={focusMode?"close":"expand"}/></button>
            </div>
          </div>
          <div className="surface" ref={surface} data-device={local?"local":device} data-padded={normalization?.padded||undefined} data-zoomed={zoom>1} style={{"--fit-height":fitHeight+"px"}} aria-label="Screenshot canvas" tabIndex={zoom>1?0:undefined}>
            {dual?<div className="dual-stage" ref={frame} style={{width:layoutW,height:h+29,"--width":width+"px","--height":h+"px"}}>
              {["before","after"].map(side=><div className="dual-pane" key={side}><div className="dual-label mono">{side}</div><img src={file(side)} alt={side+" screenshot"} width={pair.w} height={pair.h} draggable="false"/></div>)}
            </div>:<div className="frame" ref={frame} style={{width,height:h,"--split":split+"%","--reveal":reveal+"%"}}>
              <img src={file(view==="before"?"before":"after")} alt={view==="before"?"Before screenshot":"After screenshot"} draggable="false" width={pair.w} height={pair.h}/>
              {view==="split"&&<><img className="old-layer" src={file("before")} alt="Before screenshot" draggable="false" width={pair.w} height={pair.h}/><div className="divider" aria-hidden="true"><div className="handle"><Icon name="flip" size={20}/></div></div>
              <input className="scrubber" type="range" min="0" max="100" step="1" value={split} aria-label="Before and after divider" onChange={e=>{stop();setSplit(+e.target.value);}}/></>}
              {view==="diff"&&<>
                <div className="diff-reveal">
                  <img src={file("diff")} alt="Changed pixels highlighted in lime" draggable="false" width={pair.w} height={pair.h}/>
                  {region&&<div className="region-box" aria-hidden="true" style={{left:region.x*100+"%",top:region.y*100+"%",width:region.w*100+"%",height:region.h*100+"%"}}><span>{activeRegion+1}</span></div>}
                </div>
                <div className="divider diff-divider" aria-hidden="true"/>
                <div className="handle diff-handle" aria-hidden="true"><Icon name="flip" size={20}/></div>
                <input className="scrubber" type="range" min="0" max="100" step="1" value={reveal} aria-label="Reveal changes" aria-valuetext={reveal===100?"All changes shown":reveal===0?"After screenshot only":reveal+"% of the diff shown"} onChange={e=>setReveal(+e.target.value)}/>
              </>}
            </div>}
          </div>
          <div className="view-footer">{view!=="diff"&&<span><i className="legend-before"/> Before</span>}<span><i className="legend-after"/> After</span>{view==="diff"&&<span><i className="legend-diff"/> Reveal changes · {reveal}%</span>}<span className="surface-size mono">{pair.w} × {pair.h} px</span></div>
          {normalization&&<div className="normalization-note"><strong>Normalized to {pair.w} × {pair.h} px</strong><span>Before {sizeLabel(normalization.originals[0])} px · After {sizeLabel(normalization.originals[1])} px</span><span>{normalization.downsampledForSafety?"Large originals were reduced before comparison. ":""}Centered and downscaled as needed. No crop or stretch.{normalization.padded?" Padding is not scored. Images overlap across "+overlapPercent.toLocaleString("en",{maximumFractionDigits:2})+"% of the canvas.":""}</span></div>}
          <div className="viewer-bottom"><button className="mini-action" onClick={sweep}><Icon name={playing?"stop":"play"} size={14}/>{playing?"Stop sweep":"Play comparison"}</button><button className="mini-action" disabled={exporting} onClick={exportComparison}><Icon name="download" size={15}/>{exporting?"Exporting…":"Export PNG"}</button></div>
        </section>
        <aside>
          <section className="panel"><div className="panel-title"><span>Capture settings</span><Icon name="focus"/></div>
            {local?<p className="file-caption">{pair.names.join(" → ")}</p>:<><Segment label="Captured device" list={[["desktop","Desktop","desktop"],["phone","iPhone","phone"]]} value={device} onChange={d=>{setDevice(d);setZoom(1);}}/><Segment label="Captured theme" list={[["light","Light","sun"],["dark","Dark","moon"]]} value={theme} onChange={setTheme}/></>}
          </section>
          <section className="panel finding"><div className="eyebrow">PIXEL DIFF</div><div className="stat">{pair.pct===0?"0":pair.pct<.1?"<0.1":pair.pct.toFixed(1)}<small>%</small></div><div className="stat-caption">{pair.pct===0?(normalization?.padded?"No changed pixels in overlap":"No changed pixels detected"):(normalization?.padded?"of overlapping pixels changed":"of pixels changed")}</div><button className="text-button" onClick={()=>switchView(view==="diff"?"split":"diff")}><Icon name="diff"/>{view==="diff"?"Back to split":"Highlight changes"}</button>
          </section>
          <ReviewPanel key={reviewKey??pair.before} scope={reviewScope} storageKey={reviewKey} marks={marks}
            selectRegion={selectRegion} regionLabel={i=>marks.length===1&&!local?release.focus:"Region "+(i+1)}
            activeRegion={view==="diff"?activeRegion:null} onExport={exportReview}/>
          <section className="panel release-panel"><div className="panel-title"><span>Release library</span>{!local&&<button className="icon-btn" type="button" aria-label="Copy review link" title="Copy review link" onClick={copy}><Icon name="copy"/></button>}</div>
          {demos.map((d,i)=><button type="button" className="release" key={d.id} aria-pressed={d.id===id} onClick={()=>choose(d.id)}><span className="release-number mono">{String(i+1).padStart(2,"0")}</span><span>{d.name}</span><Icon name="chev" size={14}/></button>)}
          {temp&&<button type="button" className="release" aria-pressed={local} onClick={()=>choose("local")}><span className="release-number mono">03</span><span>Local comparison</span><Icon name="chev" size={14}/></button>}
          </section>
        </aside>
      </div>
      {!local&&<section className="provenance"><div><div className="eyebrow">CAPTURE SOURCE</div><p>{url} <span>·</span> Chromium screenshots of two Git revisions</p><p className="fine">{device==="phone"?"iPhone-size viewport, not a physical device. ":""}The diff highlights pixel changes over a small RGB tolerance.</p></div><div className="commits">{[["Before",release.old],["After",release.next]].map(([label,sha])=><a key={sha} href={"https://github.com/strbjan/strbjan.github.io/commit/"+sha} target="_blank" rel="noreferrer"><span>{label}</span><code>{sha.slice(0,7)}</code><Icon name="external" size={13}/></a>)}</div></section>}
    </main>
    <div role="status" className={toast?"toast":"sr-only"}>{toast}</div>
    {dialog&&<ImportDialog onClose={closeImport} onAccept={accept}/>}
  </>;
}
createRoot(document.getElementById("root")).render(<App/>);
