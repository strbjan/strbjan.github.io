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
  let active = initial, activeRule = null;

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
  function selectEvent(event) {
    active=event.id;
    for (const button of $("event-list").querySelectorAll(".event")) {
      if (button.dataset.eid===active) button.setAttribute("aria-current","true");
      else button.removeAttribute("aria-current");
    }
    showDetail(event);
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
    const lines=[
      "# TraceGuard | Incident-Bericht TG-014",
      "", "Übungsfall mit synthetischen Daten. Keine Bestätigung eines Sicherheitsvorfalls.",
      "Priorität: "+severity, "Zeitfenster: 09:02–09:27 UTC", "",
      "## Automatische Befunde",
      ...findings.flatMap(x=>["- "+x.id+" / "+x.level+": "+x.title+". "+x.note,
        "  Belege: "+x.evidence.map(e=>e.id+" ("+e.time+" UTC)").join(", ")]),
      "", "## Geprüfte Belege", ...events.filter(e=>related.has(e.id)).map(e=>"- "+e.id+" / "+e.time+" UTC / "+labels[e.source]+": "+e.title),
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
    active=initial;activeRule=null;source.value="all";only.checked=false;
    for (const c of checklist) c.checked=false;
    updateChecks();refresh();$("status").textContent="Demo-Fall zurückgesetzt.";
  });
  populateRules();refresh();updateChecks();
})();
