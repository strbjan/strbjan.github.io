# Freigabeakte: ausführbarer Node-RED-Workflow
Die öffentliche Fallstudie und die Simulation benötigen den Workflow nicht. Der **separate reale Testlauf** verwendet nur fiktive Daten, Node-RED 5.0.10 und den lokalen Rechner. Node-RED führt die Regeln, Entscheidungen und Zustandsübergänge aus. Rollen sind simuliert, keine Anmeldung, keine Bankanbindung. Zustellung ist ein Testzustand, kein tatsächlicher Versand.

## Fünf Minuten zur Reproduktion
In einem leeren Testordner mit einer unterstützten Node.js-Version:
```sh
npm install --ignore-scripts --save-exact node-red@5.0.10
./node_modules/.bin/node-red --settings ./settings.cjs --userDir ./runtime ./freigabeakte-workflow.flow.json
```
Die Laufzeit lauscht nur auf 127.0.0.1:18897; Editor und Admin-API sind deaktiviert. Aus einem zweiten Terminal:
```sh
python3 test-routing.py
python3 test-workflow.py
```
Für einen erneuten vollständigen Lauf den Dienst neu starten; der Zustandspeicher ist bewusst flüchtig. Die Zustands-Tests legen ein neues lokales JSON-Protokoll ab.

## Entscheidungen im Entwurf
- **Prüfpfad sichtbar:** Unabhängige Switch- und Change-Knoten bauen die kumulative Route. Eingabeprüfung und Regelversion liegen im Flow.
- **Zustand begrenzt:** Drei kleine Zustandsknoten handeln Einreichung, Entscheidung und Zustellversuch ab. Laufende Fälle haben genau eine nächste Rolle. Wiederholungen mit identischem Schlüssel und Inhalt greifen auf die existierende Akte zurück; widersprüchliche Wiederholungen scheitern.
- **Zustellung vom Ergebnis getrennt:** Probeweise scheitert die Zustellung nach der letzten Freigabe. Die nächste Zustellbuchung nutzt denselben Auftrag, ohne eine Freigabe zu wiederholen.
- **Ergebnis sichtbar:** Protokoll enthält Reihenfolge, Zeit, simulierte Rolle, konkrete Entscheidung, Regelversion und Zustellversuche. Tests decken unter anderem den Budget-Grenzwert, acht parallele Einreichungen, falsche Rolle, Pflichtbegründung, Ablehnung und Replay bei erfolgreicher Zustellung ab.

Keine Datenaufbewahrung, Authentifizierung oder revisionssichere Speicherung behauptet. Für Produktion bräuchte es einen transaktionalen Speicher mit Eindeutigkeitsregeln, echte Rollenprüfung und abgesicherte Zustellung. Ein Microsoft-Power-Automate-Port ist separat entworfen, nicht ausgeführt.
