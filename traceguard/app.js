/* A self-contained, defensive incident exercise. No network calls, storage or real identifiers. */
(() => {
  "use strict";

  const labels = Object.freeze({identity: "Identität", device: "Gerät", audit: "Datei-Audit"});
  const events = Object.freeze([
    {id:"E01",time:"09:02",minute:2,source:"device",kind:"device-check",account:"demo-k01",device:"demo-ws01",title:"Bekanntes Gerät geprüft",note:"Das Gerät ist im Inventar erfasst. Der Eintrag liefert einen Ausgangspunkt zum Vergleich."},
    {id:"E02",time:"09:05",minute:5,source:"identity",kind:"sign-in",account:"demo-k01",device:"demo-ws01",session:"demo-session-11",title:"Anmeldung am bekannten Gerät",note:"Die reguläre Anmeldung wurde bestätigt. Sie gehört zu einer anderen Sitzung als der spätere Export."},
    {id:"E03",time:"09:07",minute:7,source:"audit",kind:"view",account:"demo-k01",device:"demo-ws01",session:"demo-session-11",title:"Datei gelesen",note:"Eine Leseaktion in der bestehenden Sitzung. Sie wird nicht mit dem späteren Export zusammengeworfen."},
    {id:"E04",time:"09:09",minute:9,source:"identity",kind:"denied",account:"demo-k02",device:"demo-ws03",title:"Anmeldung abgelehnt",note:"Ein anderes Konto. Dieses Ereignis darf nicht zur Einstufung des untersuchten Kontos beitragen."},
    {id:"E05",time:"09:11",minute:11,source:"device",kind:"unrecognized",account:"demo-k01",device:"demo-ws07",title:"Gerät fehlt im Inventar",note:"Das Gerät hat keinen bekannten Inventareintrag. Das ist prüfenswert, aber für sich kein Nachweis eines Missbrauchs."},
    {id:"E06",time:"09:12",minute:12,source:"identity",kind:"sign-in",account:"demo-k01",device:"demo-ws07",session:"demo-session-12",title:"Anmeldung erfolgreich",note:"Das gleiche Konto wie zuvor, aber ein anderes Gerät und eine neue Sitzung. Mit Geräteprüfung und Folgeereignissen abgleichen."},
    {id:"E07",time:"09:14",minute:14,source:"audit",kind:"export",account:"demo-k01",device:"demo-ws07",session:"demo-session-12",files:28,title:"28 Dateien exportiert",note:"Der Export gehört zur neu angelegten Sitzung. Die Zahl der Dateien ist belegt; Zweck und Berechtigung bleiben offen."},
    {id:"E08",time:"09:17",minute:17,source:"audit",kind:"export",account:"demo-k03",device:"demo-ws04",session:"demo-session-20",files:31,title:"31 Dateien in anderer Sitzung exportiert",note:"Der größere Export betrifft ein anderes Konto und eine andere Sitzung. Die zeitliche Nähe allein reicht nicht."},
    {id:"E09",time:"09:27",minute:27,source:"identity",kind:"sign-out",account:"demo-k01",device:"demo-ws07",session:"demo-session-12",title:"Sitzung beendet",note:"Das Sitzungsende markiert den Abschluss des sichtbaren Verlaufs. Die Regeln bewerten frühere Anmelde- und Exportereignisse."}
  ]);

  function correlate(input) {
    const matches = [];
    for (const login of input) {
      if (login.kind !== "sign-in" || !login.session) continue;
      const device = input.find(e =>
        e.kind === "unrecognized" && e.account === login.account && e.device === login.device &&
        e.minute <= login.minute && login.minute - e.minute <= 5
      );
      if (!device) continue;
      matches.push({id:"R01",level:"MITTEL",title:"Anmeldung an unbekanntem Gerät",note:"Geräteprüfung und erfolgreiche Anmeldung desselben Kontos auf demselben Gerät, innerhalb von 5 Minuten.",evidence:[device,login],start:device});
      const exports = input.filter(e => e.kind === "export" && e.account === login.account &&
        e.device === login.device && e.session === login.session && e.minute >= login.minute && e.minute - login.minute <= 10);
      const n = exports.reduce((total,e) => total + e.files, 0);
      if (n >= 20) {
        matches.push({id:"R02",level:"HOCH",title:"Dateiexport in derselben Sitzung",note:n + " Dateien in 10 Minuten nach der auffälligen Anmeldung. Die Regel verlangt dieselbe Identität, dasselbe Gerät und dieselbe Sitzung; Schwellwert: 20 Dateien.",evidence:[device,login,...exports],start:exports[0]});
      }
    }
    return matches;
  }

  const findings = correlate(events);
  const related = new Set(findings.flatMap(rule => rule.evidence.map(e => e.id)));
  const severity = findings.some(x=>x.level==="HOCH") ? "Hoch" : findings.length ? "Mittel" : "Offen";
  const steps = ["Anmeldung abgleichen", "Umfang eingrenzen und Belege sichern", "Maßnahmen abstimmen"];
  const $ = id => document.getElementById(id);
  const source = $("source"), only = $("related"), checklist = [...document.querySelectorAll("[data-task]")];
  const initial = events.find(x => x.kind==="sign-in" && related.has(x.id))?.id ?? events[0].id;
  let active = initial, activeRule = null, decision = null;

  function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  function showDetail(event) {
    const detail=$("detail");
    detail.replaceChildren();
    if (!event) {detail.append(el("p","Kein Ereignis im aktuellen Filter. Wähle eine andere Quelle."));return;}
    detail.append(el("h4",event.title),el("p",event.note));
    const facts = [["Quelle",labels[event.source]],["Zeit (UTC)",event.time],["Beleg", event.id]];
    if (event.account) facts.push(["Demokonto",event.account]);
    if (event.device) facts.push(["Demogerät",event.device]);
    if (event.session) facts.push(["Demositzung",event.session]);
    const used = findings.filter(x => x.evidence.includes(event)).map(x=>x.id);
    facts.push(["Regelbezug",used.length ? used.join(", ") : "Kein Treffer"]);
    const fields = el("dl");
    for (const [label,value] of facts) {
      const row = el("div");
      row.append(el("dt",label),el("dd",value));
      fields.append(row);
    }
    detail.append(fields);
  }
  const scope = $("scope-map"), scopeTime = $("scope-time"), scopePlay = $("scope-play");
  const sources = ["identity", "device", "audit"];
  const coords = events.map((e,i) => ({x: i===8 ? 94 : 19 + i*9.15, y: 22 + sources.indexOf(e.source)*30}));
  const pins = [], connections = [];
  let ticker = null, position = events.length-1;

  const signIn = events.find(e => e.id === initial);
  const proofFields = [["Konto","account"],["Gerät","device"],["Sitzung","session"]];
  function same(event,key) { return Boolean(signIn?.[key] && event[key] === signIn[key]); }

  function renderProof(event) {
    const proof = $("scope-proof");
    proof.replaceChildren();
    proof.hidden = event.kind !== "export";
    if (proof.hidden) return;
    proof.append(el("p","ABGLEICH MIT E06","eyebrow"));
    const facts = el("ul");
    for (const [label,key] of proofFields) {
      const match = same(event,key);
      const li = el("li");
      li.dataset.match = String(match);
      li.append(el("span",label),el("strong",match ? "Gleich" : "Anders"));
      facts.append(li);
    }
    proof.append(facts);
  }

  function renderComparison() {
    const target = $("compare-table");
    const exports = events.filter(e => e.kind === "export");
    const table = el("table",undefined,"compare-table");
    const caption = el("caption","Vergleich mit Anmeldung "+signIn.id+" · "+signIn.time+" UTC");
    const head = el("thead"), headings=el("tr");
    for (const [label, event] of [["Merkmal",null],["Anmeldung",signIn],...exports.map(e=>["Export",e])]) {
      const cell=el("th",label);cell.scope="col";
      if(event) cell.append(el("small",event.id+" · "+event.time+" UTC"));
      headings.append(cell);
    }
    head.append(headings);
    const body=el("tbody");
    for(const [label,key] of proofFields){
      const row=el("tr"), name=el("th",label);name.scope="row";row.append(name);
      row.append(el("td",signIn[key]));
      for(const event of exports) {
        const match=same(event,key), cell=el("td",event[key]??"Nicht belegt");
        cell.dataset.match=event[key] ? String(match):"unknown";
        cell.append(el("small",event[key] ? match?"Gleich":"Anders":"Unbekannt"));
        row.append(cell);
      }
      body.append(row);
    }
    const filesRow=el("tr"), filesLabel=el("th","Dateien");
    filesLabel.scope="row";filesRow.append(filesLabel,el("td","–"));
    for(const event of exports) filesRow.append(el("td",String(event.files)));
    body.append(filesRow);
    table.append(caption,head,body);target.replaceChildren(table);
  }

  function chooseDecision(event) {
    const proved = proofFields.every(([,key]) => same(event,key));
    const result = $("decision-result");
    for (const button of document.querySelectorAll("[data-decision]")) {
      button.setAttribute("aria-pressed",String(button.dataset.decision === event.id));
    }
    decision = {event, matched: proved};
    renderHandoff();
    result.dataset.result = proved ? "confirmed" : "different";
    result.textContent = proved
      ? "Richtig zugeordnet. Konto, Gerät und Sitzung stimmen überein. Ob der Export erlaubt war, bleibt offen."
      : "Zeitlich nah, aber nicht dieselbe Spur: Konto, Gerät und Sitzung weichen ab. Prüfe den anderen Export.";
  }

  function handoff() {
    if (!decision) return {
      choice:"Noch keine Auswahl getroffen.",
      fact:"Die automatische Regel liefert Hinweise; eine Zuordnung wurde noch nicht bewertet.",
      open:"Welcher Export gehört zur auffälligen Sitzung?",
      next:"E07 und E08 nach Konto, Gerät und Sitzung vergleichen."
    };
    const {event, matched}=decision;
    return {
      choice:event.id+" · "+event.files+" Dateien",
      fact:matched ? "Konto, Gerät und Sitzung stimmen mit E06 überein." : "Der gewählte Export gehört nicht zu E06: Konto, Gerät und Sitzung weichen ab.",
      open:matched ? "Zweck und Berechtigung des Exports sind nicht belegt." : "Der Export aus der auffälligen Sitzung ist noch nicht bestätigt.",
      next:matched ? "Anmeldung und Exportfreigabe über einen bekannten Kanal abgleichen." : "Den anderen Export prüfen und die Zuordnung erneut bewerten."
    };
  }
  function renderHandoff() {
    const summary=handoff();
    for(const [key,value] of Object.entries(summary)) $("handoff-"+key).textContent=value;
    $("handoff").dataset.state=decision ? decision.matched ? "matched" : "different" : "open";
  }

  function scopeDetail(event) {
    if (!event) return;
    const matches=findings.filter(r=>r.evidence.includes(event));
    $("scope-meta").textContent=event.id+" / "+event.time+" UTC / "+labels[event.source].toUpperCase();
    $("scope-title").textContent=event.title;
    $("scope-note").textContent=event.note;
    $("scope-match").dataset.linked=String(Boolean(matches.length));
    $("scope-match").textContent=matches.length
      ? "Gehört zu "+matches.map(r=>r.id).join(" und ")+"."
      : "Kein Regelbezug. Zeitliche Nähe allein ist kein Beleg.";
    renderProof(event);
    for (const pin of pins) pin.setAttribute("aria-pressed",String(pin.dataset.eid===event.id));
  }
  function stopScope() {
    if(ticker!==null) clearInterval(ticker);
    ticker=null;
    scopePlay.setAttribute("aria-pressed","false");
    scopePlay.textContent="Ablauf abspielen";
  }
  function revealThrough(index,choose=true) {
    position=Math.max(0,Math.min(events.length-1,index));
    scopeTime.value=position;
    scopeTime.setAttribute("aria-valuetext",events[position].time+" UTC");
    $("scope-clock").textContent=events[position].time;
    for (let i=0;i<pins.length;i++) pins[i].disabled=i>position;
    for (const [edge,end] of connections) edge.toggleAttribute("hidden",end>position);
    if(choose) {
      source.value="all";only.checked=false;activeRule=null;active=events[position].id;refresh();scopeDetail(events[position]);
    }
  }
  function buildScope() {
    sources.forEach((source,index)=>{
      const lane=el("div",undefined,"scope-lane");
      lane.style.top=(22+index*30)+"%";lane.append(el("span",labels[source]));scope.append(lane);
    });
    const joined=new Set();
    for(const result of findings) {
      for(let i=1;i<result.evidence.length;i++) {
        const a=events.indexOf(result.evidence[i-1]), b=events.indexOf(result.evidence[i]);
        if(joined.has(a+":"+b)) continue;
        joined.add(a+":"+b);
        const first=coords[a],last=coords[b],x1=first.x*10,x2=last.x*10,y1=first.y*3,y2=last.y*3, mid=(x1+x2)/2;
        const path=document.createElementNS("http://www.w3.org/2000/svg","path");
        path.setAttribute("class","scope-edge");
        path.setAttribute("d","M"+x1+","+y1+" C"+mid+","+y1+" "+mid+","+y2+" "+x2+","+y2);
        $("scope-links").append(path);connections.push([path,b]);
      }
    }
    events.forEach((event,index)=>{
      const button=el("button",undefined,"scope-node"+(related.has(event.id)?" live":""));
      button.type="button";button.dataset.eid=event.id;
      button.style.left=coords[index].x+"%";button.style.top=coords[index].y+"%";
      button.setAttribute("aria-label",event.id+" · "+event.time+" · "+event.title);
      button.append(el("span",event.id),el("small",event.time));scope.append(button);pins.push(button);
      button.addEventListener("click",()=>{
        stopScope(); source.value="all";only.checked=false;activeRule=null;active=event.id;refresh();scopeDetail(event);
      });
    });
    scopeTime.addEventListener("input",()=>{stopScope();revealThrough(Number(scopeTime.value));});
    scopePlay.addEventListener("click",()=>{
      if(ticker!==null){stopScope();return;}
      if(position>=events.length-1) revealThrough(0);
      scopePlay.setAttribute("aria-pressed","true");scopePlay.textContent="Pause";
      ticker=setInterval(()=>{
        revealThrough(position+1);
        if(position===events.length-1)stopScope();
      },760);
    });
    for (const jump of document.querySelectorAll("[data-guide-pick]")) jump.addEventListener("click",()=>{
      const index=events.findIndex(e=>e.id===jump.dataset.guidePick);
      if(index<0)return;
      stopScope();revealThrough(Math.max(position,index),false);pins[index].click();pins[index].focus();
    });
    for (const button of document.querySelectorAll("[data-decision]")) button.addEventListener("click",()=>{
      const event = events.find(e => e.id === button.dataset.decision);
      if (!event) return;
      chooseDecision(event);
      stopScope();revealThrough(Math.max(position,events.indexOf(event)),false);pins[events.indexOf(event)].click();
    });
    revealThrough(events.length-1,false);
  }
  function selectEvent(event) {
    active=event.id;
    for (const button of $("event-list").querySelectorAll(".event")) {
      if (button.dataset.eid===active) button.setAttribute("aria-current","true");
      else button.removeAttribute("aria-current");
    }
    showDetail(event);scopeDetail(event);
  }
  function refresh() {
    const list=$("event-list");
    const visible=events.filter(e=>(source.value==="all"||e.source===source.value)&&(!only.checked||(activeRule ? activeRule.evidence.includes(e) : related.has(e.id))));
    if (!visible.some(e=>e.id===active)) active=visible[0]?.id ?? "";
    list.replaceChildren();
    $("count").textContent=visible.length + " von " + events.length + (activeRule ? " · "+activeRule.id : "");
    for (const event of visible) {
      const li=el("li"), button=el("button",undefined,"event");
      button.type="button";button.dataset.eid=event.id;button.setAttribute("aria-controls","detail");
      if (event.id===active) button.setAttribute("aria-current","true");
      const time=el("time",event.time);time.dateTime=event.time+":00Z";time.title="UTC";
      const title=el("span",event.title,"event-name");title.append(el("span",labels[event.source]+" · "+event.id,"source"));
      button.append(time,title);
      if (related.has(event.id)) button.append(el("span","Beleg","pill"));
      button.addEventListener("click",e=>{
        selectEvent(event);
        if(e.detail && matchMedia("(max-width:660px)").matches) $("detail-title").focus();
      });
      li.append(button);list.append(li);
    }
    if (!visible.length) list.append(el("li","Für diese Filterkombination gibt es keine Ereignisse.","empty"));
    showDetail(visible.find(e=>e.id===active));
    if(pins.length) scopeDetail(visible.find(e=>e.id===active));
  }
  function populateRules() {
    const box=$("rules");
    for (const rule of findings) {
      const card=el("article",undefined,"rule"), header=el("h4",undefined,"rule-title");
      header.append(el("span",rule.id+" · "+rule.title),el("span",rule.level,"pill"));
      const link=el("button","Belege filtern und ansehen ("+rule.evidence.length+")","rule-link");
      link.type="button";
      link.addEventListener("click",()=>{
        source.value="all";only.checked=true;activeRule=rule;active=rule.start.id;refresh();
        $("event-list").querySelector('[aria-current="true"]')?.focus();
      });
      card.append(header,el("p",rule.note),link);box.append(card);
    }
  }
  function updateChecks() {
    const n=checklist.filter(x=>x.checked).length;
    $("checked").textContent=n+" / "+steps.length;
  }
  function save() {
    const summary=handoff();
    const lines=[
      "# TraceGuard | Incident-Bericht TG-014",
      "", "Übungsfall mit synthetischen Daten. Keine Bestätigung eines Sicherheitsvorfalls.",
      "Priorität: "+severity, "Zeitfenster: 09:02–09:27 UTC", "",
      "## Automatische Befunde",
      ...findings.flatMap(x=>["- "+x.id+" / "+x.level+": "+x.title+". "+x.note,
        "  Belege: "+x.evidence.map(e=>e.id+" ("+e.time+" UTC)").join(", ")]),
      "", "## Analysten-Übergabe",
      "- Auswahl: "+summary.choice,
      "- Belegt: "+summary.fact,
      "- Offen: "+summary.open,
      "- Nächster Schritt: "+summary.next,
      "", "## Korrelierte Belege", ...events.filter(e=>related.has(e.id)).map(e=>"- "+e.id+" / "+e.time+" UTC / "+labels[e.source]+": "+e.title),
      "", "## Reaktion", ...steps.map((s,i)=>"- ["+(checklist[i].checked?"x":" ")+"] "+s),
      "", "Konten, Geräte- und Sitzungskennungen wurden nicht exportiert.",
      "Die Checklistenhäkchen dokumentieren nur den Demo-Zustand; es wurden keine Maßnahmen ausgeführt.", ""
    ];
    const url=URL.createObjectURL(new Blob([lines.join("\n")],{type:"text/markdown;charset=utf-8"}));
    const link=el("a");
    link.href=url;link.download="TraceGuard-TG-014-redigiert.md";link.hidden=true;
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
    $("status").textContent="Redigierter Bericht wurde zum Download erstellt.";
  }

  $("metric-events").textContent=String(events.length).padStart(2,"0");
  $("metric-signals").textContent=String(findings.length).padStart(2,"0");
  $("metric-risk").textContent=severity;
  source.addEventListener("change",refresh);only.addEventListener("change",()=>{activeRule=null;refresh();});
  $("detail-return").addEventListener("click",()=>$("event-list").querySelector('[aria-current="true"]')?.focus());
  for (const c of checklist) c.addEventListener("change",updateChecks);
  $("export").addEventListener("click",save);
  $("reset").addEventListener("click",()=>{
    stopScope();revealThrough(events.length-1,false);active=initial;activeRule=null;source.value="all";only.checked=false;
    for (const c of checklist) c.checked=false;
    for (const button of document.querySelectorAll("[data-decision]")) button.setAttribute("aria-pressed","false");
    $("decision-result").textContent="";
    delete $("decision-result").dataset.result;
    decision=null;renderHandoff();$("compare-evidence").open=false;
    updateChecks();refresh();$("status").textContent="Demo-Fall zurückgesetzt.";
  });
  buildScope();populateRules();refresh();updateChecks();renderHandoff();renderComparison();
})();

