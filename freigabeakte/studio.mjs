import {create,submit,decide,deliver,route,limit} from './model.mjs';

const root=document.querySelector('[data-studio]');
const en=document.documentElement.lang==='en';
const c=(de,english)=>en?english:de;
const $=s=>root.querySelector(s);
const field=$('fieldset'),external=$('#studio-external'),personal=$('#studio-personal'),budget=$('#studio-cost');
const go=$('#studio-go'), reject=$('#studio-reject'), reset=$('#studio-reset'), list=$('.nodes'), events=$('.event-list');
const mainStatus=$('#studio-message'), stepStatus=$('.badge');
const cash=new Intl.NumberFormat(en?'en-IE':'de-AT',{style:'currency',currency:'EUR',maximumFractionDigits:0});
const roles={
 fach:[c('Fachbereich','Business team'),c('Jeder Antrag','Every request')],
 sec:[c('Informationssicherheit','Information security'),c('Externer Dienst','External supplier')],
 privacy:[c('Datenschutz','Privacy review'),c('Personenbezug','Personal data')],
 budget:[c('Budgetfreigabe','Budget approval'),c('Ab 10.000 €','From €10,000')]
};
let state=null, timeline=[];
const mk=(tag,txt)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n};
const values=()=>({id:'FA-STUDIO',title:c('Dokumentenportal','Document portal'),detail:'',cost:budget.valueAsNumber,external:external.checked,data:personal.checked});
const add=(title,detail)=>timeline.push({title,detail});
function draw(){
 const input=values(), paths=state?.route??route(input);
 const stage=state?.status, done=stage==='Genehmigt', stopped=stage==='Abgelehnt';
 const next=stage==='In Prüfung'?paths[state.step]:null;
 const delivery=state?.delivery;
 field.disabled=!!state;
 stepStatus.dataset.phase=done?'approved':stopped?'rejected':next?'running':'draft';
 stepStatus.textContent=done?c('Genehmigt','Approved'):stopped?c('Abgelehnt','Rejected'):next?c('In Prüfung','In review'):c('Entwurf','Draft');
 list.replaceChildren();
 function node(label,detail,status,count){
  const li=mk('li');li.className='node';li.dataset.state=status;
  const pin=mk('span',count);pin.className='pin';pin.setAttribute('aria-hidden','true');
  const box=mk('span');box.append(mk('b',label),mk('small',detail));li.append(pin,box);list.append(li);
 }
 node(c('Antrag','Request'),budget.validity.valid?cash.format(input.cost):c('Betrag fehlt','Enter a budget'),state?'done':'active','01');
 Object.entries(roles).forEach(([key,[label,why]],i)=>{
  const at=paths.indexOf(key), skip=at<0, pass=!!state&&at<state.step;
  const missed=stopped&&at>=state.step;
  node(label,why+' · '+(skip||missed&&at!==state.step?c('entfällt','skipped'):missed?c('abgelehnt','rejected'):pass?c('freigegeben','approved'):next===key?c('jetzt prüfen','review now'):c('vorgesehen','included')),
   skip||missed&&at!==state.step?'skip':missed?'error':pass?'done':next===key?'active':'wait', pass?'✓':String(i+2).padStart(2,'0'));
 });
 node(c('Zustellung','Delivery'),delivery==='Fehler'?c('Versuch 1 fehlgeschlagen','Attempt 1 failed'):delivery==='zugestellt'?c('Versuch 2 erfolgreich','Attempt 2 succeeded'):delivery==='offen'?c('Bereit für Fehlertest','Ready for failure test'):stopped?c('Nicht ausgelöst','Not triggered'):c('Separater Auftrag','Separate task'),delivery==='Fehler'?'error':delivery==='zugestellt'?'done':delivery==='offen'?'active':stopped?'skip':'wait',delivery==='zugestellt'?'✓':'06');
 go.textContent=!state?c('Antrag einreichen','Submit request'):next?roles[next][0]+c(': freigeben',': approve'):delivery==='offen'?c('Zustellfehler auslösen','Simulate delivery failure'):delivery==='Fehler'?c('Nur Zustellung wiederholen','Retry delivery only'):c('Fall abgeschlossen','Case complete');
 go.disabled=(!state&&!budget.validity.valid)||stopped||delivery==='zugestellt';
 reject.hidden=!next;reset.hidden=!state;
 const count=paths.length;
 $('.mobile-route').textContent=next?roles[next][0]+c(' prüft jetzt',' is reviewing'):delivery==='Fehler'?c('Zustellung fehlgeschlagen','Delivery failed'):delivery==='zugestellt'?c('Zustellung erfolgreich','Delivery recovered'):done?c('Freigabe erteilt','Approved'):stopped?c('Abgelehnt','Rejected'):c(count+' von 4 Prüfungen aktiv',count+' of 4 reviews included');
 const detail=!state?[c('So wird geroutet','How routing works'),c(count+' von 4 Prüfungen. Ändere einen Schalter oder teste 9.999 € gegen 10.000 €.',count+' of 4 reviews. Flip a switch or compare €9,999 with €10,000.')]:
  next?[roles[next][0],c('Entscheide aus Sicht dieser Rolle. Jede Entscheidung landet im Protokoll.','Act as this reviewer. Every decision is logged.')]:
  stopped?[c('Abgelehnt. Keine Zustellung.','Rejected. No delivery.'),c('Die offene Freigabekette wurde beendet.','The remaining approvals were cancelled.')]:
  delivery==='Fehler'?[c('Zustellung fehlgeschlagen. Freigabe bleibt gültig.','Delivery failed. Approval still stands.'),c('Beim nächsten Klick wird nur die Nachricht erneut simuliert.','The next click retries only the simulated notification.')]:
  delivery==='zugestellt'?[c('Zustellung erfolgreich. Keine doppelte Freigabe.','Delivery recovered. No duplicate approval.'),c(count+' Freigaben, zwei Zustellversuche. Es ging keine echte Nachricht raus.',count+' approvals, two delivery attempts. No real message was sent.')]:
  [c('Alle '+count+' Prüfungen abgeschlossen.','All '+count+' reviews completed.'),c('Was passiert, wenn der Versand jetzt scheitert?','What happens if delivery fails now?')];
 mainStatus.replaceChildren(mk('strong',detail[0]),mk('p',detail[1]));
 events.replaceChildren(...timeline.map(({title,detail})=>{const el=mk('li');el.append(mk('strong',title+' · '),document.createTextNode(detail));return el}));
 $('.event-count').textContent=String(timeline.length);
 $('.ledger').querySelector('.empty-log').hidden=!!timeline.length;
}
field.addEventListener('input',draw);
go.addEventListener('click',()=>{
 const oldStage=state?.delivery;
 if(!state){
  if(!budget.reportValidity())return;
  state=create(values());
  submit(state,'FA-STUDIO/intake/v1');
  add(c('Antrag erfasst','Request submitted'),cash.format(state.c.cost));
  add(c('Prüfpfad ermittelt','Review path selected'),state.route.map(r=>roles[r][0]).join(' → '));
 }else if(state.status==='In Prüfung'){
  const r=state.route[state.step];
  if(!decide(state,r,'approved','Fiktive Freigabe der Browserübung'))return;
  add(roles[r][0],c('Freigabe erteilt','Approved'));
  if(state.status==='Genehmigt')add(c('Freigabe abgeschlossen','Approval complete'),c('Zustellung getrennt vorgemerkt','Delivery queued separately'));
 }else if(oldStage==='offen'||oldStage==='Fehler'){
  if(!deliver(state,oldStage==='offen'))return;
  add(c('Zustellversuch '+state.attempt,'Delivery attempt '+state.attempt),oldStage==='offen'?c('Temporärer Fehler · Freigabe unverändert','Temporary error · approval unchanged'):c('Simuliert zugestellt · keine zweite Freigabe','Simulated delivery · no second approval'));
 }
 draw();if(go.disabled)reset.focus();
});
reject.addEventListener('click',()=>{
 const r=state?.route[state.step];
 if(!r||!decide(state,r,'rejected','Fiktive Ablehnung der Browserübung'))return;
 add(roles[r][0],c('Abgelehnt · kein Zustellauftrag','Rejected · no delivery task'));draw();reset.focus();
});
reset.addEventListener('click',()=>{state=null;timeline=[];draw();external.focus()});
draw();
