# Freigabeakte
**Interaktive Prozesssimulation.** Die zuständige Rolle, der Zustellfehler und der Nachweis sind fiktiv. Die Browser-Demo ist selbst geschriebener JavaScript-Code, **kein ausgeführter Power-Automate-Flow**. Keine Bankdaten, keine Konten, keine Nachrichten, keine Anbindung an einen Hersteller. Der Zustand lebt im Arbeitsspeicher der Seite und ist nach Neuladen weg. Demo-Schwelle und Prüfregeln sind frei gewählt und keine Aussage über Raiffeisen.

## Drei klar getrennte Nachweise

- **Low-Code-Implementierung:** Der separat vorliegende lokale Node-RED-Flow setzt die Prüfpfade mit visuellen Switch- und Change-Knoten um; getestet wurden neun echte HTTP-Fälle in Node-RED 5.0.10. Dieser Flow weist Routing nach, nicht Durchführung von Genehmigungen.
- **Browser-Simulation in diesem Paket:** Rollenspiel für Entscheidungen, Duplikaterkennung, Zustellfehler, Retry und Nachweis. Die Browser-Demo enthält keine Verbindung zum Node-RED-Flow.
- **Power Automate:** Der Plan weiter unten beschreibt die mögliche Übertragung. In einer Microsoft-Umgebung wurde nichts ausgeführt.

## In 90 Sekunden zeigen
1. „Externe Dokumentenfreigabe“ wählen. Vor dem Einreichen zeigt die Vorschau, warum alle vier Stationen nötig sind.
2. Einreichen und Wiederholung anklicken. Die Einreichungs-ID bleibt dieselbe, keine zweite Freigabekette entsteht.
3. Erst Fachbereich, dann Informationssicherheit, Datenschutz und Budget als fiktive Rollen freigeben. Alternativ Informationssicherheit begründet ablehnen: Die restlichen Stationen entfallen.
4. Bei genehmigtem Fall temporären Zustellfehler auslösen und nur die Zustellung neu versuchen. Die Entscheidung bleibt genehmigt. Protokoll als JSON exportieren.

## Lokal starten

Für einen schnellen Einstieg: **Freigabeakte-Demo.html** direkt öffnen. Keine Installation oder Verbindung nötig.

Für die Entwickler-Version mit separaten Dateien:
`python3 -m http.server 8765 --bind 127.0.0.1` in diesem Ordner starten, dann http://127.0.0.1:8765 öffnen. `node --test model.test.mjs` testet die Regeln separat.

## Power Automate Sandbox: Umsetzungsplan, noch nicht ausgeführt
- **Eingang:** SharePoint-Liste für synthetische Anträge. Separates Feld `RequestId` für Wiederholungen, nicht der automatisch erzeugte SharePoint-Item-Key. Entscheidungsparameter (Betrag, extern, Personenbezug) bei Eingang als unveränderliche Kopie plus Regelversion festhalten.
- **Orchestrator:** Automatisierter Flow beim Erstellen, nicht bei Änderungen durch den Flow. Korrelation über `RequestId`; Verarbeitung zuerst mit eindeutigem Schlüssel in separater Registrierung beanspruchen. Gleiche ID und anderer Inhalt: Konflikt statt stiller Änderung. Der Eindeutigkeitsmechanismus muss mit parallelen Läufen nachgewiesen werden; ein bloßes „suchen, dann anlegen“ hat ein Rennen.
- **Routing:** Fachfreigabe immer; unabhängige Bedingungen für Informationssicherheit, Datenschutz und Budget einschließlich Grenzwert. Freigabeschritte der Reihe nach mit Testsandbox-Konten. Für jede Station Rolle, Ergebnis, Grund, UTC-Zeit und Approval-ID protokollieren. Ablehnung beendet den Pfad, ausbleibende Entscheidung ist ein eigener Status und keine automatische Zustimmung.
- **Zustellung:** Nach endgültiger Genehmigung einen Zustellauftrag mit separatem Schlüssel `RequestId/outcome/v1` erzeugen. Zweiter Flow verarbeitet diesen Auftrag und protokolliert jeden Versuch. Bei eindeutig temporärem Fehler nur Zustellung neu versuchen. Bei Timeout mit unklarer Übermittlung: prüfen bzw. manuell abgleichen; kein „Exactly once“ für einen externen Anbieter ohne dessen Idempotenznachweis versprechen.
- **Nachweis und Zugriff:** Fallliste, Ereignisliste und Zustellqueue trennen. Testrollen dürfen nur die vorgesehenen Daten sehen. Ereignisse mit Korrelations-ID, Quell- und Zielstatus, Regelversion und Herkunft. Produktion erfordert eigene Freigabe für Berechtigungen, Aufbewahrung, Zugriff und Datenschutz; die Browser-Demo ist kein revisionssicheres Archiv.
- **Portfoliotext bis dahin:** „Prozesssimulation mit Entscheidungslogik, Audit-Protokoll und Retry-Konzept; Power-Automate-Umsetzung entworfen.“ Nach tatsächlich im Testtenant ausgeführtem Flow: separat angeben, welche Testfälle im Flow erfolgreich liefen und eigene Entscheidungen erklären können.

## Abnahme
| Fall | Erwartung | In Browsermodell getestet | Im Power-Automate-Tenant |
|---|---|---|---|
| Standard und unabhängige Regeln | Fachfreigabe; Sicherheit/Datenschutz jeweils abhängig vom Merkmal | Ja | Offen |
| Budget €9.999 / €10.000 | Erst ab €10.000 Budgetstation | Ja | Offen |
| Kombination aller Bedingungen | Reihenfolge Fach → Sicherheit → Datenschutz → Budget | Ja | Offen |
| Falsche Rolle / leerer Grund | Entscheidung blockiert | Ja | Offen |
| Ablehnung in Station 2 | Keine nachfolgenden Prüfungen oder Zustellung | Ja | Offen |
| Wiederholung / abweichende Nutzlast | Kein zweiter Lauf; Konflikt bei anderer Nutzlast | Ja, sequenziell | Paralleltest offen |
| Temporärer Zustellfehler | Fall bleibt genehmigt, neuer Zustellversuch, keine neue Freigabe | Ja | Offen |
| Timeout, unklarer Versand / fehlende Berechtigung | Eskalation/Abgleich, keine stille Genehmigung | Nicht in Demo | Offen |

Microsoft: [Approvals in Power Automate](https://learn.microsoft.com/en-us/power-automate/modern-approvals).
