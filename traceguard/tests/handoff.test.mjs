// Run with: node --test traceguard/tests/handoff.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const script=readFileSync(new URL('../app.js',import.meta.url),'utf8');

function fixture(){
  class Element {
    constructor(){this.dataset={};this.children=[];this.handlers={};this.attrs={};this.style={};}
    append(...items){this.children.push(...items);}
    replaceChildren(...items){this.children=items;}
    addEventListener(key,fn){this.handlers[key]=fn;}
    setAttribute(key,value){this.attrs[key]=value;}
    removeAttribute(key){delete this.attrs[key];}
    toggleAttribute(key,on){if(on)this.setAttribute(key,'');else this.removeAttribute(key);}
    querySelectorAll(selector){return this.children.flatMap(n=>[(selector==='.event'&&n.className==='event')?n:null,...n.querySelectorAll(selector)].filter(Boolean));}
    querySelector(){return null;}
    click(){this.handlers.click?.({detail:0});}
    focus(){}
    remove(){}
  }
  const doc={
    body:new Element(),
    createElement:()=>new Element(),
    createElementNS:()=>new Element(),
    getElementById:id=>ids.get(id)??null,
    querySelectorAll:selector=>({ '[data-decision]':decisions, '[data-guide-pick]':guides, '[data-task]':tasks }[selector]??[])
  };
  const ids=new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(([,id])=>[id,new Element()]));
  const elementData=(attr,key)=>[...html.matchAll(new RegExp(attr+'="([^"]+)"','g'))].map(([,value])=>Object.assign(new Element(),{dataset:{[key]:value}}));
  const decisions=elementData('data-decision','decision');
  const guides=elementData('data-guide-pick','guidePick');
  const tasks=elementData('data-task','task');
  ids.get('source').value='all';
  const exports=[];
  runInNewContext(script,{document:doc,matchMedia:()=>({matches:false}),Blob,URL:{createObjectURL:blob=>{exports.push(blob);return 'blob:test';},revokeObjectURL(){}},setTimeout(){},setInterval(){},clearInterval(){}});
  return {ids,decisions,guides,tasks,async report(){ids.get('export').click();return exports.at(-1).text();}};
}
test('previewing a clue is not an analyst decision',async()=>{
  const f=fixture();
  f.guides[0].click();
  assert.equal(f.ids.get('handoff').dataset.state,'open');
  const report=await f.report();
  assert.match(report,/Noch keine Auswahl getroffen/);
  assert.match(report,/Korrelierte Belege/);
  assert.doesNotMatch(report,/Geprüfte Belege|demo-(?:k|ws|session)/i);
});
test('wrong and correct exports are reported as distinct states, with no confirmation of abuse',async()=>{
  const f=fixture();
  f.decisions[1].click();
  assert.equal(f.ids.get('handoff').dataset.state,'different');
  assert.match(await f.report(),/E08 · 31 Dateien[\s\S]*nicht zu E06/);
  f.decisions[0].click();
  assert.equal(f.ids.get('handoff').dataset.state,'matched');
  f.tasks[0].checked=true;
  const report=await f.report();
  assert.match(report,/E07 · 28 Dateien[\s\S]*Berechtigung des Exports sind nicht belegt/);
  assert.match(report,/- \[x\] Anmeldung abgleichen/);
  assert.doesNotMatch(report,/demo-(?:k|ws|session)/i);
});
test('reset clears the verdict and the response checklist',async()=>{
  const f=fixture();
  f.decisions[0].click();f.tasks[2].checked=true;
  f.ids.get('reset').click();
  assert.equal(f.ids.get('handoff').dataset.state,'open');
  assert.equal(f.decisions[0].attrs['aria-pressed'],'false');
  assert.equal(f.tasks[2].checked,false);
  assert.match(await f.report(),/Noch keine Auswahl getroffen/);
});
