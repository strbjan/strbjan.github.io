import test from "node:test";
import assert from "node:assert/strict";
import {scan,localSafety,locateChanges} from "./pixels.js";
test("mask ignores small changes and highlights exact changed pixels",()=>{
  const a=new Uint8ClampedArray([10,10,10,255,1,1,1,255,2,2,2,0]);
  const b=new Uint8ClampedArray([32,10,10,255,25,1,1,255,2,2,2,30]);
  const out=new Uint8ClampedArray(12);
  assert.equal(scan(a,b,out),2);
  assert.deepEqual([...out.slice(4)],[235,243,116,255,235,243,116,255]);
});
test("dimension limits reject excessive allocations",()=>{
  assert.equal(localSafety(390,844),true);
  assert.equal(localSafety(8000,200),false);
  assert.equal(localSafety(4000,4000),false);
  assert.equal(localSafety(0,200),false);
  assert.throws(()=>scan([1],[1],[1]));
});

test("change navigator groups connected tiles and ignores isolated noise",()=>{
  const w=256,h=128,mask=new Uint8ClampedArray(w*h*4);
  function paint(x0,y0,width,height){
    for(let y=y0;y<y0+height;y++)for(let x=x0;x<x0+width;x++){
      const i=4*(y*w+x);mask.set([235,243,116,255],i);
    }
  }
  paint(12,12,35,20);paint(192,91,20,20);paint(100,50,1,1);
  const a=locateChanges(mask,w,h);assert.equal(a.length,2);
  assert.ok(a[0].x<.3&&a[1].x>.6);
  assert.deepEqual(locateChanges(new Uint8ClampedArray(w*h*4),w,h),[]);
});
