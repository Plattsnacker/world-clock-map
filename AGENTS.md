# AGENTS.md

Browser-Erweiterung „Weltzeit-Karte“ (Manifest V3, Chrome und Firefox): ersetzt den neuen Tab durch eine Weltkarte auf `<canvas>`. Reines HTML/CSS/JavaScript, keine Abhängigkeiten, kein Build-Schritt.

**Vor jeder Code-Änderung** in `README.md` die Abschnitte „Projektstruktur“ und „Technische Details“ lesen: Dort stehen Dateiaufteilung, Rendering, i18n-Mechanik, Speicher, Datenquellen und das Erweitern des Städtekatalogs.

## Code

- Die Skripte sind klassische `<script>`-Dateien ohne Module und teilen sich den globalen Namensraum. Die Ladereihenfolge steht in `newtab.html` und `options.html`; eine neue Datei bekommt dort ihr `<script>`-Tag in der Seite, die sie braucht.
- Browser-APIs immer über `chrome.*` ansprechen (Firefox stellt den Namensraum ebenfalls bereit). Jeder Speicherzugriff braucht den `localStorage`-Fallback für lokale Tests ohne Erweiterungskontext (siehe `cities.js`).
- Kommentare im Code auf Deutsch.
- **Texte**: Jeder neue i18n-Schlüssel kommt in alle zehn Sprachblöcke von `STRINGS` in `i18n.js` (de, en, fr, it, sv, es, da, hr, nl, nds), jeweils übersetzt. Ortsnamen werden nicht übersetzt.
- **Neue Datenquelle aus dem Netz**: Ohne CORS-Header des Dienstes kommt die Domain in `optional_host_permissions` und wird beim Einschalten über `chrome.permissions.request()` angefragt (Vorbild: Vulkane). Abfragen cachen, Quelle in `I18N_LINKS` verlinken und im README-Abschnitt zum Datenschutz beschreiben, welche Daten übertragen werden.

## Dokumentation

`README.md` (Deutsch) und `README_en.md` (Englisch) sind inhaltlich gleich und werden immer gemeinsam geändert. Jede sichtbare Änderung landet in „Funktionen“ und gegebenenfalls in „Einstellungsseite“, „Technische Details“, „Projektstruktur“ und im Datenschutz-Abschnitt.

## Git-Ablauf

1. Neuer Branch von aktuellem `main`.
2. Commits im Conventional-Commits-Stil auf Englisch (`feat: …`, `fix: …`).
3. Zum Abschluss eines Branches die Version erhöhen, als eigener Commit (`feat: bump version to X.Y.Z` bzw. `fix: …`): Fix → Patch, Feature → Minor. Die Version steht an drei Stellen: `manifest.json` (`"version"`) und der Abschnitt „## Version“ in beiden READMEs. Die neue Versionsnummer dem Nutzer nennen.
4. Push und Pull Request nur auf Anfrage.

## Testen

Nach Änderungen die Erweiterung auf `chrome://extensions` neu laden (den Nutzer nach Manifest-Änderungen daran erinnern). Ohne Erweiterungskontext: `python -m http.server 8000` im Projektordner, dann `http://localhost:8000/newtab.html`; `file://` funktioniert nicht.
