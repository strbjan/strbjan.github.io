const de=document.documentElement.lang==="de";
const local=(a,b)=>de?a:b;
const button=document.querySelector("#show-run");
const report=document.querySelector("#recorded-run");
const result=document.querySelector("#run-status");
if(button&&report&&result)button.addEventListener("click",async()=>{
 if(!report.hidden){report.hidden=true;button.setAttribute("aria-expanded","false");return;}
 if(!report.querySelector("li")){
  button.disabled=true;
  try {
   const response=await fetch("./NACHWEIS-AKTE-FA-FULL.json",{credentials:"omit"});
   if(!response.ok)throw Error("trace");
   const data=await response.json();
   if(!Array.isArray(data.audit)||data.id!=="FA-FULL")throw Error("trace");
   const stages={fach:local("Fachbereich","Business owner"),sec:local("Informationssicherheit","Information security"),privacy:local("Datenschutz","Data protection"),budget:local("Budgetfreigabe","Budget owner")};
   const names={submitted:local("Antrag erfasst","Request accepted"),routed:local("Prüfpfad ermittelt","Route computed"),decision:local("Freigabe erfasst","Decision recorded"),receipt_queued:local("Zustellauftrag angelegt","Delivery queued"),receipt_temporary_error:local("Temporärer Testfehler","Transient test failure"),receipt_delivered:local("Retry abgeschlossen","Retry completed")};
   for(const event of data.audit){
    const row=document.createElement("li"),label=document.createElement("strong"),detail=document.createElement("small");
    label.textContent=names[event.action]||event.action;
    detail.textContent=stages[event.actor]||local("Workflow","Workflow");
    row.append(label,detail);
    report.append(row);
   }
  } catch {
   result.textContent=local("Der Lauf ist über den JSON-Download verfügbar.","The run is available as a JSON download.");
   return;
  } finally {button.disabled=false;}
 }
 report.hidden=false;button.setAttribute("aria-expanded","true");
});
