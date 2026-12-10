"use strict";
const scenarios={
 normal:[["01 / SENDEN","Auftrag lokal gespeichert."],["02 / EMPFANG","Empfänger speichert den Auftrag."],["03 / BESTÄTIGEN","Antwort kommt an. Auftrag erledigt."]],
 outage:[["01 / SENDEN","Auftrag lokal gespeichert."],["02 / AUSFALL","Der Empfänger antwortet mit HTTP 503."],["03 / WIEDERHOLEN","Der Auftrag bleibt gespeichert und wird erneut versucht."]],
 lost:[["01 / SENDEN","Auftrag lokal gespeichert."],["02 / EMPFANG","Der Empfänger speichert. Die Antwort kommt nicht an."],["03 / WIEDERHOLEN","Dieselbe ID. Kein zweiter Datensatz."]]
};
const buttons=[...document.querySelectorAll("button[data-scenario]")];
const output=document.getElementById("scenario-output");
for(const button of buttons)button.addEventListener("click",()=>{
 const steps=scenarios[button.dataset.scenario];
 if(!steps)return;
 for(const other of buttons)other.setAttribute("aria-pressed",String(other===button));
 output.replaceChildren(...steps.map(([label,detail])=>{
  const li=document.createElement("li"), tag=document.createElement("span"), strong=document.createElement("strong");
  tag.textContent=label;strong.textContent=detail;li.append(tag,strong);return li;
 }));
});
