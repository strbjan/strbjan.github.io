export function scan(before, after, out, tolerance=22) {
  if (before.length!==after.length || before.length!==out.length || before.length%4) throw Error("Image buffers must match.");
  let changed=0;
  for(let i=0;i<before.length;i+=4) {
    const delta=Math.max(Math.abs(before[i]-after[i]),Math.abs(before[i+1]-after[i+1]),Math.abs(before[i+2]-after[i+2]),Math.abs(before[i+3]-after[i+3]));
    const hit=delta>tolerance;
    if(hit) changed++;
    const v=Math.floor((after[i]*.21+after[i+1]*.72+after[i+2]*.07)*.27)+15;
    out[i]=hit?235:v;out[i+1]=hit?243:v;out[i+2]=hit?116:v;out[i+3]=255;
  }
  return changed;
}
export function localSafety(w,h) {return Number.isInteger(w) && Number.isInteger(h) && w>0 && h>0 && w<=5000 && h<=5000 && w*h<=8000000;}
