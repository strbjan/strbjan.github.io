import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cases,route,create,submit,decide,deliver,evidence} from './model.mjs';
function start(i){const s=create(cases[i]);assert.equal(submit(s,'req-01'),'accepted');return s;}
test('vier vorbereitete Pfade und kumulative Prüfungen',()=>{
 assert.deepEqual(cases.map(route),[['fach'],['fach','sec','privacy'],['fach','budget'],['fach','sec','privacy','budget']]);
});
test('Budgetgrenze ist inklusiv, Datenschutz unabhängig',()=>{
 assert.deepEqual(route({...cases[0],cost:9999,data:true}),['fach','privacy']);
 assert.deepEqual(route({...cases[0],cost:10000,external:true}),['fach','sec','budget']);
});
test('Freigabe erfordert richtige Station und Begründung',()=>{
 const s=start(3);assert.equal(decide(s,'budget','approved','ok'),false);
 assert.equal(decide(s,'fach','approved','   '),false);
 assert.equal(s.status,'In Prüfung');assert.equal(s.step,0);
});
test('Mehrfacher Replay legt keine zweite Freigabe an',()=>{
 const s=start(3);assert.equal(submit(s,'req-01'),'duplicate');assert.equal(submit(s,'req-01'),'duplicate');
 assert.equal(s.audit.filter(x=>x.label==='Eingereicht').length,1);assert.equal(s.step,0);
});
test('Gleiche Einreichungs-ID mit anderer Nutzlast meldet Konflikt',()=>{
 const s=start(0);assert.equal(submit(s,'req-01',{...s.c,cost:30000}),'conflict');assert.equal(s.c.cost,1600);
});
test('Ablehnung beendet kumulativen Pfad und verhindert Versand',()=>{
 const s=start(3);assert.equal(decide(s,'fach','approved','Nutzen nachvollziehbar'),true);
 assert.equal(decide(s,'sec','rejected','Anbieterfreigabe fehlt'),true);
 assert.equal(decide(s,'privacy','approved','irrelevant'),false);
 assert.equal(deliver(s),false);assert.equal(s.status,'Abgelehnt');
});
test('Fehler und Retry ändern nur Zustellung, keine doppelte Entscheidung',()=>{
 const s=start(0);assert.equal(decide(s,'fach','approved','Abgenommen'),true);
 assert.equal(deliver(s,true),true);assert.equal(s.delivery,'Fehler');assert.equal(s.status,'Genehmigt');
 assert.equal(deliver(s),true);assert.equal(deliver(s),false);
 assert.equal(s.attempt,2);assert.equal(s.audit.filter(x=>x.label==='Freigegeben').length,1);
});
test('End-to-end Modell: vollständiger Ausnahmefall, fiktiver JSON-Nachweis',()=>{
 const s=start(3);for(const r of s.route)assert.equal(decide(s,r,'approved','Fiktiver Nachweis'),true);
 assert.equal(deliver(s),true);const a=JSON.parse(JSON.stringify(evidence(s)));
 assert.equal(a.ruleVersion,'V1.0');assert.equal(a.status,'Genehmigt');assert.equal(a.simulation,true);
 assert.equal(a.audit.filter(e=>e.label==='Freigegeben').length,4);
 assert.deepEqual(a.audit.map(e=>e.n),a.audit.map((_,i)=>i+1));
});
