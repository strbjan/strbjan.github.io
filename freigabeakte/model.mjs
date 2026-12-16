export const stages = {fach:'Fachbereich',sec:'Informationssicherheit',privacy:'Datenschutz',budget:'Budgetfreigabe'};
export const cases = [
 {id:'FA-001',title:'Vorlagen für die Filialübergabe',detail:'Eine einheitliche Checkliste für die interne Übergabe zwischen Filialteams.',cost:1600,data:false,external:false},
 {id:'FA-002',title:'Digitaler Rückrufauftrag',detail:'Ein Testformular für Rückrufwünsche mit rein fiktiven Kontaktdaten.',cost:3200,data:true,external:true},
 {id:'FA-003',title:'Kapazitätsplanung für Filialen',detail:'Eine zusätzliche interne Softwarelizenz für eine anonymisierte Auslastungsplanung.',cost:12500,data:false,external:false},
 {id:'FA-004',title:'Externe Dokumentenfreigabe',detail:'Ein externer Dienst soll fiktive Aktenanhänge bereitstellen. Testet alle Entscheidungspfade.',cost:14750,data:true,external:true}
];
export const version='V1.0';
export const limit=10000;
export function route(c){return ['fach',...(c.external?['sec']:[]),...(c.data?['privacy']:[]),...(c.cost>=limit?['budget']:[])];}
export function create(c){
 const s={c:{...c},route:route(c),step:0,status:'Entwurf',audit:[],keys:new Map(),attempt:0,delivery:null};
 return s;
}
function log(s,label,detail,role='System'){s.audit.push({n:s.audit.length+1,at:new Date().toISOString(),role,label,detail});}
export function submit(s,key,c=s.c){
 const fingerprint=JSON.stringify([c.id,c.title,c.cost,c.data,c.external,version]);
 if(s.keys.has(key)){
  if(s.keys.get(key)!==fingerprint){log(s,'Schlüsselkonflikt','Gleiche Einreichungs-ID, abweichender Inhalt. Keine Änderung.');return 'conflict';}
  log(s,'Wiederholung ignoriert','Gleiche Einreichungs-ID. Kein zweiter Freigabeauftrag.');return 'duplicate';
 }
 if(s.status!=='Entwurf')return 'invalid';
 s.keys.set(key,fingerprint);s.status='In Prüfung';
 log(s,'Eingereicht',key+' · Regeln '+version,'Antragsteller');
 log(s,'Prüfpfad ermittelt',s.route.map(r=>stages[r]).join(' → '));
 return 'accepted';
}
export function decide(s,role,result,reason){
 if(s.status!=='In Prüfung'||s.route[s.step]!==role||!['approved','rejected'].includes(result)||!reason?.trim())return false;
 log(s,result==='approved'?'Freigegeben':'Abgelehnt',reason.trim(),stages[role]);
 if(result==='rejected'){s.status='Abgelehnt';return true;}
 if(++s.step===s.route.length){s.status='Genehmigt';s.delivery='offen';log(s,'Entscheidung abgeschlossen','Benachrichtigung als separater Auftrag vorgemerkt.');}
 return true;
}
export function deliver(s,fail=false){
 if(s.status!=='Genehmigt'||s.delivery==='zugestellt')return false;
 s.attempt++;
 s.delivery=fail?'Fehler':'zugestellt';
 log(s,fail?'Zustellung fehlgeschlagen':'Zustellung simuliert', 'Auftrag '+s.c.id+'/outcome/v1 · Versuch '+s.attempt+(fail?' · fiktiver temporärer Fehler; Freigabe unverändert.':' · keine echte Nachricht gesendet.'));
 return true;
}
export function evidence(s){return {simulation:true,ruleVersion:version,thresholdEUR:limit,case:{...s.c},route:s.route.map(r=>stages[r]),status:s.status,delivery:s.delivery,audit:s.audit.map(e=>({...e}))};}
