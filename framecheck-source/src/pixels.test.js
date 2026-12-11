import test from "node:test";
import assert from "node:assert/strict";
import {scan,localSafety} from "./pixels.js";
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
