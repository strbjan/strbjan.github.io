import {cases,stages,create,submit,decide,deliver,evidence,limit} from './model.mjs';
const store=Object.fromEntries(cases.map(c=>[c.id,create(c)]));
let current=cases[0].id, announce='';
const root=document.querySelector('#case'),audit=document.querySelector('#audit'),menu=document.querySelector('#cases');
const money=new Intl.NumberFormat('de-AT',{style:'currency',currency:'EUR',maximumFractionDigits:0});
const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key=s=>s.c.id+'/intake/v1';
const btn=(a,t,cl='')=>'<button type="button" class="'+cl+'" data-action="'+a+'">'+t+'</button>';
function draw(){
 const s=store[current], c=s.c, next=s.route[s.step];
 menu.innerHTML=cases.map(x=>'<button type="button" aria-current="'+(x.id===current)+'" data-case="'+x.id+'"><small>'+x.id+'</small><strong>'+x.title+'</strong></button>').join('');
 const route=s.route.map((r,i)=>{
  const mode=i<s.step?'done':i===s.step&&s.status==='In Prüfung'?'active':'';
  const label=i<s.step?'Freigegeben':mode==='active'?'Aktuell':s.status==='Abgelehnt'?(i===s.step?'Abgelehnt':'Entfallen'):'Ausstehend';
  return '<li class="'+mode+'"><small>0'+(i+1)+' · '+label+'</small><b>'+stages[r]+'</b></li>';
 }).join('');
 const activity=s.status==='Entwurf'?btn('submit','Antrag einreichen','primary'):
  btn('duplicate','Einreichung wiederholen')+(s.status==='Genehmigt'&&s.delivery!=='zugestellt'?btn('fail','Temporären Fehler simulieren')+btn('send',s.delivery==='Fehler'?'Nur Zustellung erneut versuchen':'Zustellung simulieren','primary'):'')+btn('reset','Fall zurücksetzen');
 root.innerHTML='<div class="topline"><span class="small">'+c.id+'</span><span class="chip">'+s.status+'</span></div><h2>'+c.title+'</h2><p>'+c.detail+'</p><div class="chips"><span class="chip">'+money.format(c.cost)+'</span><span class="chip">'+(c.external?'Externer Dienst':'Intern')+'</span><span class="chip">'+(c.data?'Personenbezug':'Ohne Personenbezug')+'</span>'+(c.cost>=limit?'<span class="chip">Budgetausnahme</span>':'')+'</div><h3>'+ (s.status==='Entwurf'?'Voraussichtlicher Prüfpfad':'Prüfpfad')+'</h3><ol class="route">'+route+'</ol>'+
 (s.status==='In Prüfung'?'<label for="reason"><strong>Entscheidung als '+stages[next]+'</strong></label><textarea id="reason" maxlength="400" placeholder="Kurze Begründung eingeben"></textarea><div class="actions">'+btn('approve','Freigeben','primary')+btn('reject','Ablehnen','danger')+'</div>':'')+
 (s.delivery?'<p class="muted">Benachrichtigung: <strong>'+s.delivery+'</strong> · '+s.attempt+' Versuch(e)</p>':'')+'<div class="actions">'+activity+'</div><div role="status" id="note">'+safe(announce)+'</div>';
 audit.innerHTML='<div class="topline"><h2>Entscheidungsprotokoll</h2>'+(s.audit.length?btn('export','JSON exportieren'):'')+'</div><p class="muted">Demo-Protokoll dieser Browsersitzung. Kein revisionssicheres Archiv.</p>'+
 (s.audit.length?'<ol class="log">'+[...s.audit].reverse().map(e=>'<li><small>#'+String(e.n).padStart(2,'0')+'</small><div><strong>'+safe(e.label)+'</strong><p>'+safe(e.detail)+'</p><small>'+safe(e.role)+' · '+new Date(e.at).toLocaleTimeString('de-AT')+'</small></div></li>').join('')+'</ol>':'<p>Noch keine Ereignisse. Reiche den Antrag ein, um den Pfad durchzuspielen.</p>');
}
menu.addEventListener('click',e=>{const b=e.target.closest('button[data-case]');if(!b)return;current=b.dataset.case;announce='';draw();menu.querySelector('[aria-current=true]').focus();});
document.addEventListener('click',e=>{
 const action=e.target.closest('button[data-action]')?.dataset.action;if(!action)return;
 const s=store[current];announce='';
 if(action==='submit'||action==='duplicate'){const r=submit(s,key(s));if(r==='duplicate')announce='Doppelte Einreichung erkannt. Der bestehende Fall bleibt erhalten.';}
 if(action==='approve'||action==='reject'){
  const reason=document.querySelector('#reason');
  if(!decide(s,s.route[s.step],action==='approve'?'approved':'rejected',reason?.value)){
   document.querySelector('#note').textContent='Bitte eine Begründung eingeben.';reason?.focus();return;
  }
 }
 if(action==='fail')deliver(s,true);
 if(action==='send')deliver(s);
 if(action==='reset')store[current]=create(s.c);
 if(action==='export'){
  const url=URL.createObjectURL(new Blob([JSON.stringify(evidence(s),null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download=current+'-simulation.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);return;
 }
 draw();(root.querySelector('#reason')||root.querySelector('button'))?.focus();
});
draw();
