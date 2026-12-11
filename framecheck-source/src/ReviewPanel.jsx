import React,{useState,useRef,useEffect} from "react";
import {NOTE_LIMIT,STATES,readReview,recordId,reviewReport,writeReview} from "./review.js";
const getStorage=()=>window.localStorage;
const filters={all:"All regions",...STATES};
export default function ReviewPanel({scope,storageKey,marks,selectRegion,regionLabel,activeRegion,onExport}) {
  const [rows,setRows]=useState(()=>storageKey?readReview(getStorage,storageKey):{});
  const latest=useRef(rows),filterRef=useRef(null);
  const [filter,setFilter]=useState("all"),[editing,setEditing]=useState(null),[saveStatus,setSaveStatus]=useState("");
  const report=reviewReport(scope,marks,rows);
  const {counts}=report;
  const reviewed=counts.approved+counts.followup;
  function edit(index,patch) {
    const id=recordId(marks[index],index);
    const next={...latest.current,[id]:{state:"open",note:"",...latest.current[id],...patch}};
    if(next[id].state==="open"&&!next[id].note)delete next[id];
    latest.current=next;setRows(next);
    if(storageKey) {
      const ok=writeReview(getStorage,storageKey,next);
      setSaveStatus(ok?"Saved in this browser":"Storage unavailable. Export to keep this review.");
    }
  }
  useEffect(()=>{
    // Pick up changes made in another open copy, without mixing capture keys.
    function sync(event) {
      if(!storageKey || event.key!==null&&event.key!=="framecheck.review.v1:"+storageKey)return;
      const next=readReview(getStorage,storageKey);latest.current=next;setRows(next);
    }
    window.addEventListener("storage",sync);return()=>window.removeEventListener("storage",sync);
  },[storageKey]);
  const shown=report.regions.filter(r=>filter==="all"||filter===r.state||editing===r.number-1);
  return <section className="panel review-panel" aria-label="Region review">
    <div className="eyebrow review-kicker">RELEASE CHECKLIST</div>
    <div className="review-title"><h2>Review regions</h2><span className="mono">{reviewed} / {marks.length}</span></div>
    {marks.length===0?<p className="review-muted">No detected regions to review for this capture.</p>:<>
      <progress className="review-progress" value={reviewed} max={marks.length} aria-label="Regions reviewed"/>
      <div className="review-overview" aria-label="Status counts">
        {Object.keys(STATES).map(state=><span key={state} data-state={state}><i/>{counts[state]} {STATES[state]}</span>)}
      </div>
      <label className="review-filter">Filter by status<select aria-label="Filter by status" ref={filterRef} value={filter} onChange={event=>{setEditing(null);setFilter(event.target.value);}}>
        {Object.entries(filters).map(([v,label])=><option key={v} value={v}>{label}</option>)}
      </select></label>
      <ul className="review-regions">
        {shown.map(row=>{
          const i=row.number-1,label=regionLabel(i),open=editing===i;
          const control="review-region-"+i;
          return <li key={i} className={open?"review-region is-open":"review-region"}>
            <button type="button" className="review-toggle" aria-expanded={open} aria-controls={control}
              onClick={()=>{setEditing(open?null:i);if(!open)selectRegion(i);if(open&&filter!=="all"&&filter!==row.state)filterRef.current?.focus();}}>
              <span className="region-id mono">{String(row.number).padStart(2,"0")}</span>
              <span className="review-label">{label}</span>
              <span className="review-state" data-state={row.state}>{STATES[row.state]}</span>
              <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5"/></svg>
            </button>
            <div className="review-edit" id={control} hidden={!open}>
              <label>Status<select value={row.state} aria-label={label+" status"} onChange={event=>edit(i,{state:event.target.value})}>
                {Object.entries(STATES).map(([v,text])=><option key={v} value={v}>{text}</option>)}
              </select></label>
              <label>Review note<textarea aria-label={label+" review note"} rows="3" maxLength={NOTE_LIMIT} value={row.note}
                placeholder="What changed? What should happen next?" onChange={event=>edit(i,{note:event.target.value})}/></label>
              <button type="button" className="mini-action review-locate" onClick={()=>selectRegion(i)}>{activeRegion===i?"Refocus on screenshot":"Locate on screenshot"}</button>
            </div>
          </li>;
        })}
      </ul>
      {shown.length===0&&<p className="review-muted">No regions match this filter.</p>}
    </>}
    <div className="review-footer">
      <small role="status">{saveStatus||(storageKey?"Notes stay in this browser.":"Notes stay in this tab. Export to keep them.")}</small>
      <button type="button" className="mini-action review-export" onClick={()=>onExport(report)}>Export review <span className="mono">JSON</span></button>
    </div>
  </section>;
}
