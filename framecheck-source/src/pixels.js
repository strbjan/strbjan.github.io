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

// Group neighboring changed tiles so an isolated pixel is not mistaken for an issue.
// Report normalized pixel regions; these are observations, not visual bug diagnoses.
export function locateChanges(mask,w,h) {
  if(!localSafety(w,h)||mask.length!==w*h*4)return [];
  const tile=Math.max(16,Math.ceil(Math.max(w,h)/32));
  const cols=Math.ceil(w/tile),rows=Math.ceil(h/tile),bins=new Uint32Array(cols*rows);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=4*(y*w+x);
    // Lime swatch from scan(), with tolerance for the demo's compressed WebP.
    if(mask[i]>160&&mask[i+1]>175&&mask[i+2]+45<mask[i+1])bins[Math.floor(y/tile)*cols+Math.floor(x/tile)]++;
  }
  const floor=Math.max(4,Math.min(50,Math.round(tile*tile*.023)));
  const areas=[];
  for(let i=0;i<bins.length;i++){
    if(bins[i]<floor)continue;
    const queue=[i];let hit=bins[i],left=i%cols,right=left,top=Math.floor(i/cols),bottom=top;bins[i]=0;
    for(let n=0;n<queue.length;n++){
      const p=queue[n],x=p%cols,y=Math.floor(p/cols);
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
      for(const [a,b] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
        if(a<0||a>=cols||b<0||b>=rows)continue;
        const q=b*cols+a;if(bins[q]<floor)continue;
        hit+=bins[q];bins[q]=0;queue.push(q);
      }
    }
    const l=left*tile,t=top*tile,r=Math.min(w,(right+1)*tile),b=Math.min(h,(bottom+1)*tile);
    areas.push({x:l/w,y:t/h,w:(r-l)/w,h:(b-t)/h,share:100*hit/(w*h)});
  }
  return areas.sort((a,b)=>b.share-a.share).slice(0,8).sort((a,b)=>a.y-b.y||a.x-b.x);
}
