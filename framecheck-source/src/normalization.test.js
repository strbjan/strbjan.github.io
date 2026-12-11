import test from "node:test";
import assert from "node:assert/strict";
import {planNormalization,projectRegions} from "./normalization.js";

test("equal dimensions produce an unscaled complete overlap",()=>{
  const size={width:1920,height:1080};
  const p=planNormalization(size,size);
  assert.deepEqual(p.rects,[{x:0,y:0,...size},{x:0,y:0,...size}]);
  assert.deepEqual(p.overlap,{x:0,y:0,...size});
  assert.equal(p.padded,false);
});
test("different sizes with the same aspect ratio compare the entire smaller frame",()=>{
  const p=planNormalization({width:1920,height:1080},{width:960,height:540});
  assert.deepEqual(p.rects,[{x:0,y:0,width:960,height:540},{x:0,y:0,width:960,height:540}]);
  assert.equal(p.padded,false);
});
test("different aspect ratios preserve the whole image and only score overlap",()=>{
  const p=planNormalization({width:1200,height:600},{width:600,height:1200});
  assert.deepEqual(p.rects,[{x:0,y:150,width:600,height:300},{x:150,y:0,width:300,height:600}]);
  assert.deepEqual(p.overlap,{x:150,y:150,width:300,height:300});
  assert.deepEqual(projectRegions([{x:0,y:0,w:1,h:1,share:100}],p),[{x:.25,y:.25,w:.5,h:.5,share:100}]);
  assert.equal(p.padded,true);
});
test("extreme legal dimensions never create empty comparison",()=>{
  const p=planNormalization({width:5000,height:1},{width:1,height:5000});
  assert.deepEqual(p.overlap,{x:0,y:0,width:1,height:1});
});
