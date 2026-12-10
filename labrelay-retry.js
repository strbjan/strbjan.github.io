(() => {
  const panel = document.querySelector("[data-lab-replay]");
  if (!panel) return;
  const en = document.documentElement.lang === "en";
  const t = (de, english) => en ? english : de;
  const out = panel.querySelector("[data-observation]");
  const bar = panel.querySelector(".lab-stepper");
  const step = panel.querySelector("[data-step-label]");
  const next = panel.querySelector("[data-advance]");
  const make = (tag, cls, txt) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (txt !== undefined) node.textContent = txt;
    return node;
  };
  const labels = {
    control: t("Ohne Duplikatschutz", "Without duplicate protection"),
    safe: "LabRelay",
  };
  function render(fixture) {
    let index = 0;
    function observe() {
      const safe = fixture.protected[index], control = fixture.appendOnlyControl[index];
      const delivered = safe.state === "delivered";
      step.textContent = `${index + 1} / 2 · ${delivered ? t("Erneut gesendet","Sent again") : t("Bestätigung fehlt","Reply lost")}`;
      const count = t(`${safe.attempts} Sendeversuch${safe.attempts === 1 ? "" : "e"}`, `${safe.attempts} ${safe.attempts === 1 ? "attempt" : "attempts"}`);
      const status = delivered ? t("Labor: Zustellung bestätigt","Lab: delivery acknowledged")
        : t("Labor: keine Bestätigung, erneuter Versand steht an","Lab: no reply, waiting to resend");
      const id = make("p", "lab-id", t("Nachrichten-ID · ","Message ID · "));
      id.append(make("code", "", safe.messageId));
      const rows = make("div", "lab-readouts");
      for (const [kind, row] of [["control", control], ["safe", safe]]) {
        const card = make("section", "lab-readout");
        card.dataset.kind = kind;
        card.toggleAttribute("data-duplicate", row.saved > 1);
        const explanation = row.duplicateAcks ? t("Dieselbe ID erkannt. Kein neuer Eintrag.", "Same ID recognised. No new row.")
          : row.saved > 1 ? t("Der erneute Versand erzeugt eine zweite Zeile.", "The retry adds a second row.")
          : t("Befund gespeichert, noch keine Antwort beim Labor.", "Report saved, but the reply didn't reach the lab.");
        card.append(make("h3", "", labels[kind]), make("strong", "lab-number", row.saved),
          make("p", "meta", t(row.saved === 1 ? "Zeile in der Praxis" : "Zeilen in der Praxis",
                              row.saved === 1 ? "row in the practice" : "rows in the practice")),
          make("p", "", explanation));
        rows.append(card);
      }
      out.replaceChildren(make("p", "lab-status", `${status} · ${count}`), id, rows);
      next.textContent = delivered ? t("Erneut abspielen", "Replay") : t("Denselben Befund erneut senden", "Send the same report again");
    }
    next.addEventListener("click", () => { index = 1 - index; observe(); });
    bar.hidden = false;
    observe();
  }
  fetch("labrelay-retry.json", {credentials: "same-origin"})
    .then(res => { if (!res.ok) throw new Error("Missing test record"); return res.json(); })
    .then(render)
    .catch(() => {
      out.textContent = t("Die Testaufzeichnung ist gerade nicht verfügbar.", "The recorded test run is unavailable.");
    });
})();
