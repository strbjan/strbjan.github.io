// Fit both originals without stretching, cropping or enlarging either one.
export function planNormalization(before,after) {
  const width=Math.min(before.width,after.width),height=Math.min(before.height,after.height);
  const fit=source=>{
    const scale=Math.min(1,width/source.width,height/source.height);
    const w=Math.min(width,Math.max(1,Math.round(source.width*scale)));
    const h=Math.min(height,Math.max(1,Math.round(source.height*scale)));
    return {x:Math.floor((width-w)/2),y:Math.floor((height-h)/2),width:w,height:h};
  };
  const rects=[fit(before),fit(after)];
  const x=Math.max(...rects.map(r=>r.x)),y=Math.max(...rects.map(r=>r.y));
  const overlap={x,y,width:Math.min(...rects.map(r=>r.x+r.width))-x,height:Math.min(...rects.map(r=>r.y+r.height))-y};
  const originals=[before,after].map(({width,height})=>({width,height}));
  return {method:"center-fit-v1",width,height,rects,overlap,originals,padded:overlap.width<width||overlap.height<height};
}

// Change regions are found on the overlap, then translated back into view coordinates.
export function projectRegions(regions,{width,height,overlap}) {
  return regions.map(r=>({
    x:(overlap.x+r.x*overlap.width)/width,y:(overlap.y+r.y*overlap.height)/height,
    w:r.w*overlap.width/width,h:r.h*overlap.height/height,share:r.share
  }));
}
