# Jan Strubreiter · Developer Portfolio

[Portfolio (Deutsch)](https://jnstbr.com/) · [Portfolio (English)](https://jnstbr.com/en.html) · [Kontakt / Contact](https://jnstbr.com/kontakt.html)

Ich entwickle Webanwendungen vom Interface bis zur Datenbank, mit Schwerpunkt **C#/.NET und QA**. Das Portfolio zeigt die Anwendungen selbst und Beispiele dafür, wie ich Schnittstellen teste, Fehler eingrenze und Ergebnisse nachvollziehbar dokumentiere.

## Projekte zum Ausprobieren

| Projekt | Was du ausprobieren kannst |
| --- | --- |
| [Vinylify](https://jnstbr.com/personal.html#vinylledger) | In Discover nach Genre, Land und Jahrzehnt stöbern; Sammlung, Pressungen und Preisvergleich im Projektporträt ansehen. |
| [Framecheck](https://jnstbr.com/framecheck/) | Zwei Website-Stände oder eigene Screenshots vergleichen, Unterschiede anzeigen und einzelne Regionen prüfen. Eigene Bilder bleiben im Browser. |
| [ApplyDesk](https://jnstbr.com/applydesk.html) | Aufbau eines Bewerbungsboards mit Stellenimport, Karte und Profilanalyse ansehen. Die öffentliche Projektseite verwendet Beispieldaten; das persönliche Board ist nicht öffentlich. |
| [Linienlage Wien](https://jnstbr.com/linienlage.html) | Wiener Öffis auf der Karte erkunden und sehen, wie die App Live- und Fahrplandaten unterscheidet. |
| [LabRelay](https://jnstbr.com/labrelay.html) | Einen verlorenen HTTP-Response nachspielen und vergleichen, wie sich eine erneute Zustellung mit und ohne Dublettenschutz auswirkt. |
| [TraceGuard](https://jnstbr.com/traceguard/) | Einen simulierten Sicherheitsvorfall anhand von Ereignissen und Belegen untersuchen. Die Demo arbeitet ausschließlich mit synthetischen Daten. |

Weitere Projekte: [Eigene Projekte](https://jnstbr.com/personal.html), [DEEP CUT](https://deepcut.jnstbr.com/) und [Tools](https://jnstbr.com/tools.html).

## Reichweitenmessung

Auf dem veröffentlichten Portfolio werden Seitenaufrufe und nur grobe Kategorien für Geräteklasse und Herkunft zentral gezählt. Der Messaufruf enthält keine Tracking-Cookies, Kennungen, URLs, Aktivitäten, Formulareingaben, Dateien oder Screenshots. DNT/GPC wird respektiert. Er ist nicht für eindeutige Besucherzahlen geeignet; jeder neu geöffnete Seitenaufruf ist ein Zählereignis, soweit die Anfrage ankommt. Ein getrennt abgefragter, bereits bestehender Vinylify-Login blendet den privaten Admin-Link ausschließlich für den bestätigten Owner ein. Lokale Builds und unbekannte URLs erfassen keine Messwerte.

## Lokal starten

Die Portfolio-Seiten bestehen aus statischem HTML, CSS und JavaScript. Starte im Repo-Ordner einen lokalen Webserver:

```sh
python3 -m http.server 8000
```

Öffne danach [http://localhost:8000](http://localhost:8000). Ein Build ist zum Ansehen nicht nötig. Dieses Repository enthält die öffentlichen Portfolio-Seiten, nicht die privaten Anwendungsdaten oder den Editor.

- [Framecheck-Quellcode und Build-Anleitung](framecheck-source/README.md)
- [Weitere .NET-Quellprojekte](https://github.com/strbjan/dotnet-portfolio)
- Änderungen am React-Konsolendemo in `DeliveryConsole.jsx`: Mit `npm ci` und `npm run build` lässt sich `portfolio-console.js` neu bauen.
