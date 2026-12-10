import React, { useState } from "react";
import { createRoot } from "react-dom/client";

export const scenarios = [
  { id: "normal", label: "Normal", status: "Bestätigt", tone: "ok", title: "Eine Nachricht, ein Eintrag.",
    steps: [["01","Outbox","Der Laborauftrag wird lokal gespeichert."],["02","Empfang","Die Praxis speichert den Befund und antwortet."],["03","Abschluss","Das Labor schließt den Auftrag ab."]],
    sender: "1 Versuch · Bestätigt", receiver: "1 gespeicherte Anwendung",
    lesson: "Im Normalfall bestätigt die Praxis denselben Auftrag, den sie gespeichert hat." },
  { id: "outage", label: "Dienst nicht erreichbar", status: "Wartet", tone: "warn", title: "Der Auftrag bleibt erhalten.",
    steps: [["01","Outbox","Der Laborauftrag wird lokal gespeichert."],["02","Ausfall","Die Praxis antwortet mit HTTP 503."],["03","Wiederholung geplant","Der Worker versucht es später mit derselben ID erneut."]],
    sender: "Offen · Retry geplant", receiver: "Noch nicht gespeichert",
    lesson: "Der Auftrag übersteht einen Ausfall, weil er vor dem HTTP-Aufruf in der Outbox steht." },
  { id: "lost", label: "Antwort verloren", status: "Bestätigt nach Retry", tone: "ok", title: "Zweimal gesendet. Einmal gespeichert.",
    steps: [["01","Outbox","Der Laborauftrag wird lokal gespeichert."],["02","Commit ohne Antwort","Die Praxis speichert den Befund. Ihre Bestätigung kommt nicht an."],["03","Sicher wiederholen","Die Praxis erkennt die ID und bestätigt, ohne erneut zu speichern."]],
    sender: "2 Versuche · Bestätigt", receiver: "1 gespeicherte Anwendung",
    lesson: "Der Sender wiederholt den HTTP-Aufruf, der Empfänger aber nicht die Änderung in der Datenbank." },
  { id: "reject", label: "Anfrage abgelehnt", status: "Prüfung nötig", tone: "warn", title: "Nicht jeder Fehler ist wiederholbar.",
    steps: [["01","Outbox","Der Laborauftrag wird lokal gespeichert."],["02","Ablehnung","Die Praxis lehnt die Anfrage mit HTTP 422 ab."],["03","Manuelle Prüfung","Der Auftrag landet in der Prüfliste statt in einer Retry-Schleife."]],
    sender: "Abgelehnt · Prüfung nötig", receiver: "Nicht gespeichert",
    lesson: "Temporäre Ausfälle und endgültige Ablehnungen landen bewusst in unterschiedlichen Zuständen." }
];

export const englishScenarios = [
 {id:"normal",label:"Normal",status:"Acknowledged",tone:"ok",title:"One message, one record.",
  steps:[["01","Outbox","The lab saves the delivery job locally."],["02","Receive","The practice stores the report and responds."],["03","Finish","The lab closes the delivery job."]],
  sender:"1 attempt · Acknowledged",receiver:"1 saved record",lesson:"The practice acknowledges the same job that it stored."},
 {id:"outage",label:"Service unavailable",status:"Waiting",tone:"warn",title:"The job is not lost.",
  steps:[["01","Outbox","The lab saves the delivery job locally."],["02","Outage","The practice responds with HTTP 503."],["03","Retry scheduled","The worker will try again with the same ID."]],
  sender:"Open · Retry scheduled",receiver:"Not saved yet",lesson:"The job survives the outage because it enters the outbox before the HTTP request."},
 {id:"lost",label:"Acknowledgement lost",status:"Acknowledged after retry",tone:"ok",title:"Sent twice. Saved once.",
  steps:[["01","Outbox","The lab saves the delivery job locally."],["02","Commit without response","The practice stores the report, but its acknowledgement never arrives."],["03","Safe retry","The practice recognises the ID and acknowledges it without saving it again."]],
  sender:"2 attempts · Acknowledged",receiver:"1 saved record",lesson:"The sender repeats the HTTP request. The receiver does not repeat the database change."},
 {id:"reject",label:"Request rejected",status:"Needs review",tone:"warn",title:"Not every failure should be retried.",
  steps:[["01","Outbox","The lab saves the delivery job locally."],["02","Rejection","The practice rejects the request with HTTP 422."],["03","Manual review","The job moves to review instead of looping through retries."]],
  sender:"Rejected · Needs review",receiver:"Not saved",lesson:"Temporary outages and permanent rejections lead to deliberately different states."}
];

export function DeliveryConsole({language="de"}){
 const [active,setActive]=useState(2);
 const en=language==="en";
 const records=en?englishScenarios:scenarios;
 const current=records[active];
 return <div className="console">
   <div className="console-picker">
      <p className="meta">{en?"CHOOSE A SCENARIO":"SZENARIO WÄHLEN"}</p>
      <div role="group" aria-label={en?"Choose a delivery scenario":"Zustellszenario wählen"}>
        {records.map((scenario,index)=><button type="button" key={scenario.id} aria-pressed={index===active} onClick={()=>setActive(index)}>
          <span aria-hidden="true">{String(index+1).padStart(2,"0")}</span>{scenario.label}<b aria-hidden="true">→</b>
        </button>)}
      </div>
   </div>
   <div className="console-state" aria-live="polite" aria-atomic="true">
     <header><span className={"console-status "+current.tone}>{current.status}</span><p>{current.title}</p></header>
     <ol>{current.steps.map(([nr,step,description])=><li key={nr}><span aria-hidden="true">{nr}</span><div><strong>{step}</strong><p>{description}</p></div></li>)}</ol>
     <dl><div><dt>{en?"LAB / DELIVERY":"LABOR / SENDEN"}</dt><dd>{current.sender}</dd></div><div><dt>{en?"PRACTICE / DATABASE":"PRAXIS / DATENBANK"}</dt><dd>{current.receiver}</dd></div></dl>
     <p className="console-lesson">{current.lesson}</p>
   </div>
 </div>;
}
const mount=typeof document==="undefined" ? null : document.querySelector("#delivery-console");
if(mount)createRoot(mount).render(<DeliveryConsole language={document.documentElement.lang}/>);
