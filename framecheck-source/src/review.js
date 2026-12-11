export const STATES={open:"Open",approved:"Approved",followup:"Needs follow-up"};
export const NOTE_LIMIT=1200;
const PREFIX="framecheck.review.v1:";
export const recordId=(r,i)=>[i,r.x,r.y,r.w,r.h].join(":");
const valid=(value)=>typeof value==="string"&&Object.hasOwn(STATES,value);
export async function fileFingerprint(file) {
  const digest=await globalThis.crypto.subtle.digest("SHA-256",await file.arrayBuffer());
  return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,"0")).join("");
}
export function readReview(storage,key) {
  try {
    const saved=JSON.parse(storage().getItem(PREFIX+key)??"{}");
    const result={};
    for(const [id,value] of Object.entries(saved??{})){
      if(!/^\d+:[\de.+:-]+$/.test(id) || !value || !valid(value.state))continue;
      result[id]={state:value.state,note:typeof value.note==="string"?value.note.slice(0,NOTE_LIMIT):""};
    }
    return result;
  }catch{return {};}
}
export function writeReview(storage,key,rows) {
  try {
    if(Object.keys(rows).length) storage().setItem(PREFIX+key,JSON.stringify(rows));
    else storage().removeItem(PREFIX+key);
    return true;
  } catch{return false;}
}
export function reviewReport(scope,regions,rows) {
  const results=regions.map((region,i)=>{
    const row=rows[recordId(region,i)]??{};
    return {number:i+1,state:row.state??"open",note:row.note??"",bounds:{x:region.x,y:region.y,w:region.w,h:region.h},changedPixelsPercent:region.share};
  });
  const counts={open:0,approved:0,followup:0};
  for(const row of results) counts[row.state]++;
  return {format:"framecheck-review",schemaVersion:1,...scope,counts,regions:results};
}
