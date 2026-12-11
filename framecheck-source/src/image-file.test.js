import test from "node:test";
import assert from "node:assert/strict";
import {FILE_LIMIT,inspectImage,processingSize,readImageHeader} from "./image-file.js";
import {localSafety} from "./pixels.js";

function png(w,h){
  const b=new ArrayBuffer(33),v=new DataView(b);
  [0x89504e47,0x0d0a1a0a,13,0x49484452,w,h].forEach((n,i)=>v.setUint32(4*i,n));
  return b;
}
test("checks source dimensions before trusting a compressed file",()=>{
  assert.deepEqual(readImageHeader(png(8000,6000),"image/png"),{width:8000,height:6000});
  assert.throws(()=>readImageHeader(png(9000,6000),"image/png"),/too large/);
  assert.throws(()=>readImageHeader(png(12001,4),"image/png"),/too large/);
  assert.throws(()=>readImageHeader(png(7,0),"image/png"),/valid/);
  assert.throws(()=>readImageHeader(png(960,720),"image/jpeg"),/valid/);
});
test("rejects over-size files without reading their content",async()=>{
  await assert.rejects(inspectImage({size:FILE_LIMIT+1,type:"image/png",arrayBuffer(){throw Error("unexpected read");}}),/20 MiB/);
});
test("processing buffers preserve small pixels and stay in the existing budget for huge photos",()=>{
  assert.deepEqual(processingSize(1920,1080),{width:1920,height:1080});
  assert.deepEqual(processingSize(4000,6000),{width:2309,height:3464});
  for(const [w,h] of [[12000,1],[1,12000],[8000,6000],[12000,4000],[3000,6000]]){
    const p=processingSize(w,h);
    assert.ok(localSafety(p.width,p.height));
    assert.ok(p.width<=w&&p.height<=h);
  }
});
