import test from "node:test";
import assert from "node:assert/strict";
import {fileFingerprint,readReview,recordId,reviewReport,writeReview} from "./review.js";
const a={x:.1,y:.3,w:.5,h:.1,share:2.1};
const b={x:.2,y:.6,w:.3,h:.2,share:3.1};
function memory(){
  const m=new Map();
  return ()=>({getItem:key=>m.get(key)??null,setItem:(key,value)=>m.set(key,value),removeItem:key=>m.delete(key)});
}
test("review storage isolates exact comparison keys and rejects corrupted/inherited statuses",()=>{
  const io=memory(),id=recordId(a,0);
  assert.equal(writeReview(io,"desktop:light",{[id]:{state:"followup",note:"Check contrast"}}),true);
  assert.equal(readReview(io,"desktop:light")[id].note,"Check contrast");
  assert.deepEqual(readReview(io,"phone:light"),{});
  writeReview(io,"phone:dark",{[id]:{state:"constructor",note:"Invalid"}});
  assert.deepEqual(readReview(io,"phone:dark"),{});
  assert.equal(writeReview(()=>{throw Error();},"desktop:light",{}),false);
});
test("report round trips multiline notes, includes all regions and relative bounds",()=>{
  const scope={comparison:"local",dimensions:{width:100,height:100}};
  const report=reviewReport(scope,[a,b],{[recordId(a,0)]:{state:"approved",note:"Line 1\nLine 2"}});
  assert.deepEqual(report.counts,{open:1,approved:1,followup:0});
  assert.deepEqual(report.regions[0].bounds,{x:a.x,y:a.y,w:a.w,h:a.h});
  assert.equal(JSON.parse(JSON.stringify(report)).regions[0].note,"Line 1\nLine 2");
});
test("file identity follows bytes rather than supplied file name",async()=>{
  assert.equal(await fileFingerprint(new File(["one"],"a.png")),await fileFingerprint(new File(["one"],"b.png")));
  assert.notEqual(await fileFingerprint(new File(["one"],"a.png")),await fileFingerprint(new File(["two"],"a.png")));
});
