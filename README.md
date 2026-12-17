# Weltzeit-Karte

*English version: [README_en.md](README_en.md)*

Browser-Erweiterung (Manifest V3) für Chrome und Firefox, die die Seite „Neuer Tab“ durch eine Weltkarte ersetzt. Die Karte zeigt die Tag-/Nacht-Grenze, den Sonnen- und Mondstand und die aktuellen Uhrzeiten ausgewählter Städte und aller UTC-Zeitzonen.

![Neuer Tab mit Weltkarte, Tag/Nacht-Grenze und Städte-Uhrzeiten](docs/screenshot_1.png)

## Funktionen

- **Weltkarte im neuen Tab**: Länderumrisse auf einer Karte von 84° N bis 60° S. Die Antarktis ist abgeschnitten.
- **Kartenstil**: Wahlweise flach (Standard), als **Relief** mit Gebirgen, Hochebenen und Meerestiefen als Schummerung, **ohne Wasser** (die ganze Erdoberfläche samt Meeresboden als ein zusammenhängendes Relief, als wären die Meere ausgetrocknet: Schelfe werden zu Tiefland, Tiefseebecken zu dunklen Senken, Mittelozeanische Rücken und Tiefseegräben treten hervor; ohne Küstenlinien und Ländergrenzen), **politisch** (jedes Land in einer eigenen Abstufung der Landfarbe, Nachbarländer immer verschieden), als **Punktraster** (Land aus gleichmäßig verteilten Punkten) mit **Wasserlinien** (Konturlinien entlang der Küsten wie auf alten Atlanten), als **Buntstift** (jedes Land mit Buntstift-Schraffur in einem eigenen Farbton, schraffierter Küstensaum im Meer, Papierkorn und leicht unruhig nachgezogene Umrisse), als **Aquarell** (weiche Farbflächen mit dunklerem Farbrand, wolkige Lasur im Meer, ungleichmäßiger Farbauftrag und feine Körnung), als **ASCII-Kunst** (Land und Meer aus Zeichen in Festbreitenschrift: „#“ für Land, zur Küste hin über „+ : .“ auslaufend, Wellen „~“ im Meer) oder als **Satellit** (Satellitenbild „Blue Marble“ der NASA). Das Relief stammt aus dem Graurelief von [Natural Earth](https://www.naturalearthdata.com/), „Ohne Wasser“ aus dem Höhenmodell [ETOPO1](https://www.ncei.noaa.gov/products/etopo-global-relief-model) der NOAA. Alle Stile außer „Satellit“ werden in den Farben des aktiven Themes gezeichnet; beim Satellitenbild bestimmt das Theme nur noch Nachtschatten, Markierungen und Oberfläche.
- **Kartenprojektion**: Wahlweise **Plattkarte** (Standard, Längen- und Breitengrade gleichmäßig verteilt), **Mercator** (winkeltreu, Gebiete zu den Polen hin stark vergrößert, Grönland erscheint so groß wie Afrika), **Miller** (Kompromiss aus beiden) oder **Gall-Peters** (flächentreu, alle Länder im richtigen Größenverhältnis). Alle vier sind Zylinderprojektionen: Meridiane bleiben senkrecht, die Karte läuft am Rand nahtlos weiter, und Kartenausschnitt, „Mittag in der Mitte“, Kartenstile und alle Ebenen funktionieren in jeder Projektion. Je nach Projektion ändert sich das Seitenverhältnis der Karte.
- **Tag/Nacht-Grenze**: Die Nachtseite wird abgedunkelt, mit weicher Dämmerung bis 12° unter dem Horizont. Wie stark, lässt sich in den Einstellungen per Schieberegler wählen.
- **Dämmerungszonen (optional)**: Gestrichelte Linien in Sonnenfarbe markieren, wo die Sonne 6°, 12° und 18° unter dem Horizont steht, also die Grenzen von bürgerlicher, nautischer und astronomischer Dämmerung. Die Linien sind auf der Abendseite mit −6°, −12° und −18° beschriftet. Der Tooltip einer Stadt nennt die aktuelle Phase (Tag, bürgerliche, nautische oder astronomische Dämmerung, Nacht) und die Sonnenhöhe.
- **Goldene und Blaue Stunde (optional)**: Der Streifen entlang der Tag/Nacht-Grenze, in dem gerade Goldene Stunde ist (Sonne zwischen 6° über und 4° unter dem Horizont), wird warm getönt, der anschließende Streifen der Blauen Stunde (4° bis 6° darunter) blau. Beide Farben sind fest und in jedem Theme gleich. Auch der Tooltip einer Stadt nennt Goldene oder Blaue Stunde samt Sonnenhöhe.
- **Mittag in der Mitte (optional)**: Statt die Tag/Nacht-Grenze über die Karte wandern zu lassen, verschiebt sich die Karte selbst. Der Ort, an dem gerade 12 Uhr mittags ist (Sonnenhöchststand), steht dann immer in der Mitte. Städte, Sonne, Mond, Raumstationen, Erdbeben, Vulkane, Polarlichter und die Zeitzonenleiste wandern mit, am Rand läuft die Karte nahtlos weiter.
- **Kartenausschnitt (optional)**: Statt der ganzen Erde lässt sich ein Ausschnitt anzeigen, z. B. Europa, Nordamerika, Atlantik oder Pazifik, oder ein frei auf einer Mini-Weltkarte aufgezogener Rahmen (auch über die Datumsgrenze hinweg). Nur die Karte wird gezoomt; Städte, Sonne, Mond, Symbole, Beschriftungen und Linien behalten ihre Größe. Der Ausschnitt wird an das Fensterformat angepasst und dabei bei Bedarf erweitert, damit der neue Tab ausgefüllt ist.
- **Sonne im Zenit (optional)**: Markiert den Punkt, an dem die Sonne gerade senkrecht steht (inklusive Zeitgleichung). Beim Überfahren mit der Maus erscheint ein Tooltip.
- **Mond mit Mondphase (optional)**: Markiert den Punkt, an dem der Mond gerade im Zenit steht. Die Scheibe zeigt die aktuelle Phase, so wie sie von der Nordhalbkugel aus zu sehen ist (zunehmend = rechts hell). Beim Überfahren mit der Maus zeigt ein Tooltip den Namen der Phase (z. B. „Zunehmender Mond“) und den beleuchteten Anteil in Prozent.
- **Planeten (optional)**: Markiert für Merkur, Venus, Mars, Jupiter, Saturn, Uranus, Neptun und Pluto den Punkt, an dem der Planet gerade im Zenit steht – jeder Planet als kleine Scheibe in seiner typischen Farbe, Saturn mit Ring. Die Positionen werden lokal aus den Bahnelementen der JPL berechnet, ohne Netzwerkzugriff. Beim Überfahren mit der Maus zeigt ein Tooltip den Namen, die Koordinaten des Zenitpunkts und die aktuelle Entfernung zur Erde (in Mio. km und AE).
- **Raumstationen und Teleskope (optional)**: Zeigt die aktuelle Position der Internationalen Raumstation (ISS), der chinesischen Raumstation Tiangong und des Hubble-Weltraumteleskops, jeweils einzeln zuschaltbar. Jedes Objekt hat ein eigenes kleines Symbol und eine eigene Farbe (ISS in Theme-Farben, Tiangong rosé, Hubble violett), dazu seine Bahnspur: einen halben Umlauf zurück (blass) und einen Umlauf voraus (gestrichelt). Die Bahnspur lässt sich je Objekt ausblenden. Die Position wird alle 10 Sekunden aktualisiert. Beim Überfahren mit der Maus zeigt ein Tooltip Name, Koordinaten und Bahnhöhe.
- **Erdbeben (optional)**: Markiert die Erdbeben der letzten 24 Stunden als rote Kreise, deren Größe mit der Stärke wächst. Die Kreise „atmen“ langsam, und von jedem läuft in Abständen von knapp 4 Sekunden eine blasse Welle nach außen, bei Beben der letzten Stunde zwei. Ältere Beben werden blasser. Bei der Systemeinstellung „Bewegung reduzieren“ bleiben die Markierungen statisch. Die Mindeststärke ist einstellbar (ab 2,5 bis ab 6,0, Standard ab 4,5). Beim Überfahren mit der Maus zeigt ein Tooltip Stärke, Region, Zeitpunkt, Koordinaten und Herdtiefe. Daten vom USGS, alle 10 Minuten aktualisiert.
- **Vulkanausbrüche (optional)**: Markiert die derzeit andauernden Vulkanausbrüche mit einem dunklen Vulkankegel, aus dessen Krater ein sanft pulsierender Glutschein leuchtet (bei „Bewegung reduzieren“ steht er still). Je höher der Vulkanexplosivitätsindex (VEI) des Ausbruchs, desto größer das Symbol. Die Mindeststärke ist einstellbar (alle oder ab VEI 1 bis ab VEI 4, Standard alle). Beim Überfahren mit der Maus zeigt ein Tooltip Name, Beginn des Ausbruchs, den bisher höchsten VEI und die Koordinaten. Erdbeben und Vulkane stehen auf der Einstellungsseite in einem gemeinsamen Block, lassen sich aber getrennt schalten. Daten vom [Global Volcanism Program](https://volcano.si.edu/) der Smithsonian Institution, alle 6 Stunden aktualisiert.
- **Polarlichter (optional)**: Zeigt die Kurzfrist-Vorhersage (30–90 Minuten) des NOAA Space Weather Prediction Center (OVATION-Modell), wo Polarlicht zu sehen sein könnte, als weich gezeichnete Fläche: grün bei geringer, über gelb bis rot bei hoher Wahrscheinlichkeit. Beim Überfahren mit der Maus zeigt ein Tooltip die Wahrscheinlichkeit an dieser Stelle und den Vorhersagezeitpunkt; der Tooltip einer Stadt nennt sie ebenfalls, sofern sie über 0 % liegt. Alle 10 Minuten aktualisiert.
- **Bewölkung (optional)**: Legt die aktuelle Bewölkung aus Infrarotbildern der Wettersatelliten über die Karte, je deckender, desto dichter und höher die Wolken. Auf dunklen Themes sind die Wolken fast weiß, auf hellen grau, auf dem Satellitenbild weiß; auf der Nachtseite werden sie mit abgedunkelt. Das Bild stammt aus [Live Cloud Maps](https://github.com/matteason/live-cloud-maps) und wird dort alle 3 Stunden neu erzeugt; in Polnähe ist es ungenau.
- **Tropische Wirbelstürme (optional)**: Zeigt aktive Hurrikane, Taifune und Zyklone weltweit mit einem Wirbel-Symbol an ihrer aktuellen Position, dazu die bisherige Zugbahn (durchgezogen), die Vorhersage (gestrichelt) und den Unsicherheitskegel. Die Farbe richtet sich nach der Stärke: blau Tropisches Tiefdruckgebiet, gelb Tropischer Sturm, orange Hurrikan/Taifun. Beim Überfahren mit der Maus zeigt ein Tooltip Name, Stärke, höchste Windgeschwindigkeit, Position und Stand der Daten. Ist gerade kein Sturm aktiv, steht das in der Legende. Daten vom [GDACS](https://www.gdacs.org/), alle 30 Minuten aktualisiert.
- **Gradnetz und Linien (optional)**: Blendet ein dezentes Gradnetz im Abstand von 30° ein, dazu beschriftete Linien für Äquator, Wendekreise, nördlichen Polarkreis und Datumsgrenze. Die Datumsgrenze folgt einem vereinfachten Verlauf (Beringstraße, Aleuten, Kiribati, Samoa/Tonga). Der südliche Polarkreis liegt außerhalb des Kartenausschnitts.
- **Städte mit Uhrzeit**: Jede ausgewählte Stadt bekommt ein Label mit Name und Ortszeit. Liegt die Stadt bereits an einem anderen Tag als du, steht zusätzlich der Wochentag dabei. Labels werden automatisch so platziert, dass sie sich möglichst nicht überlappen, bei Bedarf mit Hilfslinie.
- **Stadt-Infos im Tooltip**: Beim Überfahren einer Stadt (Punkt oder Label) mit der Maus zeigt ein Tooltip Breiten- und Längengrad sowie Sonnenaufgang, Sonnenuntergang und Tageslänge für den heutigen Tag, jeweils in Ortszeit. Nördlich bzw. südlich der Polarkreise steht dort gegebenenfalls „Polartag“ oder „Polarnacht“. Mit eingeschalteten Dämmerungszonen bzw. Goldener und Blauer Stunde kommen Dämmerungsphase und Sonnenhöhe hinzu.
- **Landesflaggen (optional)**: Links neben dem Ortsnamen steht die Flagge des zugehörigen Landes. Für eigene Städte lässt sich das Land beim Anlegen auswählen.
- **Arbeitszeit (optional)**: Städte, in denen gerade übliche Bürozeit ist (werktags 9–17 Uhr Ortszeit), bekommen eine grüne Aktentasche neben der Uhrzeit; der Tooltip der Stadt sagt, ob dort gerade Arbeitszeit ist. In Ländern mit Wochenende am Freitag und Samstag (z. B. Saudi-Arabien, Israel, Ägypten) zählen Sonntag bis Donnerstag als Werktage, in Iran und Afghanistan Samstag bis Mittwoch. Feiertage werden nicht berücksichtigt.
- **Aktuelles Wetter (optional)**: Neben der Uhrzeit jeder Stadt stehen die aktuelle Temperatur (wahlweise in °C oder °F) und ein kleines Wettersymbol (klar, teils bewölkt, bewölkt, Nebel, Regen, Schnee, Gewitter; nachts mit Mond). Die Symbole übernehmen die Farben des aktiven Themes.
- **Luftqualität (optional)**: Hinter Uhrzeit und Temperatur jeder Stadt zeigt ein rundes Symbol mit Windlinien die aktuelle Luftqualität nach dem Europäischen Luftqualitätsindex (EAQI) in sechs Stufen: türkis gut, grün ziemlich gut, gelb mäßig, rot schlecht, dunkelrot sehr schlecht, violett extrem schlecht. Der Tooltip der Stadt nennt Stufe, Indexwert und Feinstaub (PM2,5 in µg/m³). Die Werte stammen aus den Modellen des Copernicus-Atmosphärendienstes (CAMS), bereitgestellt über [Open-Meteo](https://open-meteo.com/), alle 30 Minuten aktualisiert.
- **Eigene Zeitzone hervorgehoben**: Städte in deiner Zeitzone und der passende Zeitzonen-Streifen sind orange markiert.
- **Anderes Datum markieren (optional)**: Zeitzonen-Streifen, in denen schon ein anderer Tag ist als bei dir (schon morgen oder noch gestern), sind auf Karte und Zeitzonenleiste fein schraffiert. In der Zeitzonenleiste steht dort zusätzlich der Wochentag, die Legende erklärt die Schraffur.
- **Zeitzonenleiste**: Unter der Karte steht für jede Zone von UTC−12 bis UTC+12 die aktuelle Uhrzeit.
- **Kopfzeile**: Lokale Uhrzeit mit Sekunden, Datum mit Kalenderwoche (nach ISO 8601) und Tag des Jahres, Zeitzonenname und UTC-Versatz.
- **Kleine Überraschungen**: Ab und zu passiert auf der Karte etwas Unerwartetes. Lässt sich am Ende der Einstellungsseite abschalten.
- **Einstellungsseite**:
  - Zwölf Farb-Themes (Nacht, Hell, Atlas, Ozean, Abendrot, Terminal, Herbst, Hochkontrast, Rosé, Neon, Golden, Wiese) mit Vorschau
  - Eigenes Theme: alle Karten- und Oberflächenfarben sowie die Nachtintensität frei einstellbar
  - Kartenstil: flach (Standard), Relief, ohne Wasser, politisch, Punktraster, Wasserlinien, Buntstift, Aquarell, ASCII-Kunst oder Satellit
  - Kartenprojektion: Plattkarte (Standard), Mercator, Miller oder Gall-Peters; der Rahmen für den Kartenausschnitt wird auf der Mini-Weltkarte in Grad gewählt und in der Projektion übernommen
  - Abdunklung der Nacht: Schieberegler von 0 % (keine Abdunklung) bis 200 % der Nachtintensität des Themes, mit Mini-Vorschau im aktuellen Theme; 100 % (Standard) entspricht der bisherigen Darstellung, Doppelklick setzt den Regler zurück
  - Kartenausschnitt: Vorgaben (ganze Welt, Kontinente, Naher Osten, Atlantik, Pazifik) oder eigener Rahmen auf einer Mini-Weltkarte – aufziehen, verschieben, mit dem Mausrad bzw. Plus/Minus zoomen, mit Pfeiltasten verschieben; „Mittag in der Mitte“ wirkt nur bei voller Kartenbreite
  - Auswahl aus 110 Städten, gruppiert nach Regionen (Nordamerika, Mittel- & Südamerika, Europa, Afrika, Asien, Ozeanien)
  - Sonne, Mond, Planeten, ISS, Tiangong, Hubble, Erdbeben und Vulkanausbrüche (jeweils mit Mindeststärke), Polarlichter, Bewölkung, Wirbelstürme, „Mittag in der Mitte“, Gradnetz, „Anderes Datum markieren“, Dämmerungszonen, Goldene und Blaue Stunde, Landesflaggen, Arbeitszeit, Wetteranzeige und Luftqualität einzeln ein- und ausschalten (Sonne und Mond sind standardmäßig an)
  - Uhrzeitformat: 24 Stunden (Standard) oder 12 Stunden mit AM/PM; gilt für Kopfzeile, Städte, Zeitzonenleiste und Sonnenzeiten
  - Temperatureinheit: °C (Standard) oder °F
  - Sprache: Deutsch (Standard), Dänisch, Englisch, Französisch, Italienisch, Kroatisch, Niederländisch, Plattdeutsch, Schwedisch oder Spanisch; gilt für alle Texte auf Karte und Einstellungsseite, offene Tabs wechseln sofort. Ortsnamen stehen unabhängig davon in der jeweiligen Landessprache (z. B. „Lisboa“, „København“, „Ciudad de México“), bei nicht-lateinischer Schrift auf Englisch (z. B. „Tokyo“, „Moscow“, „Cairo“). Ländernamen, Datum und Wochentage folgen der gewählten Sprache (bei Plattdeutsch stehen Ländernamen auf Hochdeutsch).
  - Suche nach Stadt, Land oder Zeitzone
  - „Alle auswählen“, „Keine“ und „Standard“, auch einzeln pro Region
  - Eigene Städte mit Name, IANA-Zeitzone (z. B. `Europe/Berlin`), Land (optional, für die Flagge) und Koordinaten anlegen
  - Kleine Überraschungen (standardmäßig an): unauffälliger Schalter ganz am Seitenende
  - Änderungen werden sofort gespeichert und in offenen Tabs übernommen.

## Installation

Die Erweiterung ist nicht im Chrome Web Store veröffentlicht und wird als entpackte Erweiterung geladen:

1. In Chrome `chrome://extensions` öffnen.
2. Oben rechts den **Entwicklermodus** einschalten.
3. Auf **Entpackte Erweiterung laden** klicken und diesen Ordner (`weltkarte`) auswählen.
4. Einen neuen Tab öffnen. Chrome fragt eventuell, ob die geänderte Seite „Neuer Tab“ beibehalten werden soll. Bestätige mit **Änderungen beibehalten**.

Nach Änderungen am Code auf `chrome://extensions` beim Eintrag „Weltzeit-Karte“ auf das Neu-laden-Symbol klicken.

Funktioniert auch in anderen Chromium-Browsern wie Microsoft Edge (`edge://extensions`) oder Brave.

Chrome zeigt beim Laden eventuell die Warnung „Unrecognized manifest key 'browser_specific_settings'“. Der Eintrag ist nur für Firefox gedacht, die Warnung kann ignoriert werden.

### Firefox

Benötigt Firefox 128 oder neuer. Ohne Signierung durch Mozilla lässt sich die Erweiterung in normalen Firefox-Versionen nur vorübergehend laden:

1. In Firefox `about:debugging#/runtime/this-firefox` öffnen.
2. Auf **Temporäres Add-on laden…** klicken und die Datei `manifest.json` in diesem Ordner auswählen.
3. Einen neuen Tab öffnen. Firefox fragt eventuell, ob die geänderte Seite „Neuer Tab“ beibehalten werden soll. Bestätige mit **Änderungen behalten**.

Das temporäre Add-on bleibt nur bis zum Beenden von Firefox installiert. Nach Änderungen am Code auf `about:debugging` beim Eintrag „Weltzeit-Karte“ auf **Neu laden** klicken.

Für eine dauerhafte Installation gibt es zwei Wege:

- **Signieren lassen**: Den Ordnerinhalt als ZIP packen (die Dateien direkt im ZIP, nicht in einem Unterordner) und auf [addons.mozilla.org](https://addons.mozilla.org/developers/) hochladen, entweder öffentlich oder als „selbst verteilt“ (unlisted). Die signierte `.xpi`-Datei lässt sich dann normal installieren.
- **Ohne Signatur**: In Firefox Developer Edition, Nightly oder ESR unter `about:config` den Wert `xpinstall.signatures.required` auf `false` setzen und die ZIP-Datei (umbenannt in `.xpi`) über `about:addons` → Zahnrad → **Add-on aus Datei installieren…** laden.

Die Add-on-ID `weltzeit-karte@plattsnacker` ist im Manifest fest eingetragen. Ohne feste ID würde Firefox bei jedem Laden eine neue vergeben, und die gespeicherten Einstellungen gingen verloren.

## Bedienung

- **Städte auswählen**: Auf das Zahnrad oben rechts im neuen Tab klicken, oder auf `chrome://extensions` → Weltzeit-Karte → **Details** → **Erweiterungsoptionen**.
- **Eigene Stadt hinzufügen**: Auf der Einstellungsseite unter „Eigene Städte“ Name, Zeitzone, Breiten- und Längengrad eintragen. Für die Zeitzone gibt es Vorschläge zum Auswählen. Koordinaten findest du z. B. per Rechtsklick in Google Maps.
- **Farbschema wählen**: Auf der Einstellungsseite unter „Farbschema“ ein Theme anklicken. Mit „Eigenes Theme“ öffnet sich ein Editor. Er startet mit den Farben des zuletzt gewählten Themes. Über „Farben übernehmen von“ kannst du jederzeit ein fertiges Theme als Ausgangspunkt laden.
- **Sonne, Mond und Planeten ein- oder ausblenden**: Auf der Einstellungsseite unter „Anzeige“ die Häkchen bei „Sonne anzeigen“, „Mond anzeigen“ bzw. „Planeten anzeigen“ setzen oder entfernen (die Planeten werden gemeinsam ein- und ausgeblendet). Die Tag/Nacht-Grenze bleibt immer sichtbar.
- **ISS, Tiangong und Hubble anzeigen**: Auf der Einstellungsseite unter „Anzeige“ im Block „Raumstationen und Teleskope“ die Häkchen bei „ISS anzeigen“, „Tiangong anzeigen“ bzw. „Hubble anzeigen“ setzen. Mit dem Häkchen „Umlaufbahn anzeigen“ rechts daneben lässt sich die Bahnspur des jeweiligen Objekts ausblenden; nur das Symbol bleibt dann stehen. Die Bahndaten werden beim Öffnen eines Tabs geladen und alle 6 Stunden erneuert. Ohne Internetverbindung werden zwischengespeicherte Bahndaten bis zu einer Woche weiterverwendet, danach wird das Objekt ausgeblendet.
- **Landesflaggen anzeigen**: Auf der Einstellungsseite unter „Anzeige“ das Häkchen bei „Landesflaggen anzeigen“ setzen. Die Flaggen sind lokal in der Erweiterung enthalten, es wird nichts nachgeladen.
- **Wetter anzeigen**: Auf der Einstellungsseite unter „Anzeige“ das Häkchen bei „Aktuelles Wetter anzeigen“ setzen. Die Wetterdaten werden beim Öffnen eines Tabs geladen und alle 15 Minuten aktualisiert. Ohne Internetverbindung erscheinen die Labels einfach ohne Wetter.
- **Zurücksetzen**: „Standard“ stellt die 31 vorausgewählten Städte wieder her. Eigene Städte bleiben erhalten, werden aber abgewählt.

## Berechtigungen und Datenschutz

| Berechtigung | Zweck |
| --- | --- |
| `storage` | Speichert die Städteauswahl, eigene Städte und Einstellungen in `chrome.storage.sync`. Mit aktivierter Chrome- bzw. Firefox-Synchronisierung sind sie auf allen deinen Geräten verfügbar. Wetter- und Luftqualitätsdaten, Bahndaten (ISS, Tiangong, Hubble), Erdbeben- und Vulkandaten, die Polarlicht-Vorhersage, das Wolkenbild und die Wirbelsturmdaten werden in `chrome.storage.local` zwischengespeichert. |
| `https://webservices.volcano.si.edu/*` (optional) | Wird erst beim Einschalten der Vulkananzeige angefragt. Der Datendienst des Global Volcanism Program erlaubt keine Anfragen von fremder Herkunft (CORS), deshalb braucht die Erweiterung dafür eine Host-Berechtigung. Wird sie abgelehnt, bleibt die Anzeige aus. |

Kartendaten, Städtekatalog und Berechnungen sind vollständig lokal. Solange Wetter, Luftqualität, Raumstationen und Teleskope, Erdbeben, Vulkane, Polarlichter, Bewölkung und Wirbelstürme ausgeschaltet sind (Standard), lädt die Erweiterung nichts aus dem Internet und sendet keine Daten.

Mit eingeschalteter Wetteranzeige werden die Koordinaten der ausgewählten Städte (auf zwei Nachkommastellen gerundet) an die freie Wetter-API von [Open-Meteo](https://open-meteo.com/) gesendet. Es werden weder dein eigener Standort noch andere persönliche Daten übertragen, und es ist kein API-Schlüssel nötig. Die Ergebnisse werden 15 Minuten lang zwischengespeichert, damit nicht jeder neue Tab eine Anfrage auslöst. Die kostenlose Nutzung von Open-Meteo ist auf nicht-kommerzielle Zwecke beschränkt.

Mit eingeschalteter Luftqualitätsanzeige werden ebenso die Koordinaten der ausgewählten Städte (auf zwei Nachkommastellen gerundet) an die freie Luftqualitäts-API von [Open-Meteo](https://open-meteo.com/) gesendet, ohne eigenen Standort, persönliche Daten oder API-Schlüssel. Die Ergebnisse werden 30 Minuten lang zwischengespeichert.

Für jedes eingeschaltete Objekt (ISS, Tiangong, Hubble) lädt die Erweiterung höchstens alle 6 Stunden dessen aktuelle Bahnelemente (TLE) von [CelesTrak](https://celestrak.org/). Die Anfragen sind für alle Nutzer gleich und enthalten keine Daten über dich oder deine Städte. Die Positionen werden daraus lokal berechnet.

Mit eingeschalteter Erdbebenanzeige lädt die Erweiterung höchstens alle 10 Minuten die Liste der Erdbeben der letzten 24 Stunden vom [USGS](https://earthquake.usgs.gov/earthquakes/feed/). Je nach gewählter Mindeststärke wird einer der öffentlichen Feeds abgefragt. Die Anfrage ist für alle Nutzer gleich und enthält keine Daten über dich oder deine Städte.

Mit eingeschalteter Vulkananzeige lädt die Erweiterung höchstens alle 6 Stunden die Liste der andauernden Vulkanausbrüche vom [Global Volcanism Program](https://volcano.si.edu/) der Smithsonian Institution. Auch diese Anfrage ist für alle Nutzer gleich und enthält keine Daten über dich oder deine Städte.

Mit eingeschalteter Polarlicht-Anzeige lädt die Erweiterung höchstens alle 10 Minuten die aktuelle Vorhersage vom [NOAA Space Weather Prediction Center](https://www.swpc.noaa.gov/products/aurora-30-minute-forecast). Auch diese Anfrage ist für alle Nutzer gleich und enthält keine Daten über dich oder deine Städte.

Mit eingeschalteter Bewölkung lädt die Erweiterung das aktuelle Wolkenbild (Graustufen-JPEG, 2048 × 1024 Pixel, etwa 400 KB) von `clouds.matteason.co.uk` ([Live Cloud Maps](https://github.com/matteason/live-cloud-maps)). Sie fragt höchstens alle 30 Minuten nach, ob es ein neues Bild gibt; ein unverändertes wird dank ETag nicht erneut übertragen. Die Anfrage ist für alle Nutzer gleich und enthält keine Daten über dich oder deine Städte.

Mit eingeschalteter Wirbelsturm-Anzeige lädt die Erweiterung höchstens alle 30 Minuten die Liste der tropischen Wirbelstürme vom [Global Disaster Alert and Coordination System (GDACS)](https://www.gdacs.org/) der Vereinten Nationen und der EU-Kommission, für jeden aktiven Sturm zusätzlich dessen Zugbahn und Vorhersage. Auch diese Anfragen sind für alle Nutzer gleich und enthalten keine Daten über dich oder deine Städte.

## Projektstruktur

```
weltkarte/
├── LICENSE                    MIT-Lizenz
├── manifest.json              Manifest V3: ersetzt den neuen Tab, Einstellungsseite, Icons
├── newtab.html                Seite „Neuer Tab“
├── app.js                     Karte zeichnen (Canvas), Sonnen- und Mondstand, Raumstationen und Teleskope, Nachtschatten, Labels, Zeitzonenleiste
├── style.css                  Styles für den neuen Tab
├── options.html               Einstellungsseite
├── options.js                 Städteauswahl, Suche, eigene Städte
├── options.css                Styles für die Einstellungsseite
├── i18n.js                    Übersetzungen (da, de, en, es, fr, hr, it, nds, nl, sv) und Hilfsfunktionen für die Sprachumschaltung
├── cities.js                  Gemeinsam genutzt: Städtekatalog, Standardauswahl, Speicherzugriff, Flaggen-Hilfen
├── weather.js                 Wetterdaten von Open-Meteo laden und cachen, Wettersymbole zeichnen
├── airquality.js              Luftqualität (EAQI, PM2,5) von Open-Meteo laden und cachen, Luftqualitäts-Symbol zeichnen
├── planets.js                 Planetenpositionen (Merkur bis Pluto) aus JPL-Bahnelementen berechnen
├── satellites.js              Bahnelemente von ISS, Tiangong und Hubble von CelesTrak laden und cachen, Position und Bahnspur berechnen
├── storms.js                  Tropische Wirbelstürme von GDACS laden, auf Zugbahn, Vorhersage und Unsicherheitskegel reduzieren und cachen
├── volcanoes.js               Andauernde Vulkanausbrüche vom Global Volcanism Program laden und cachen
├── clouds.js                  Aktuelles Wolkenbild von Live Cloud Maps laden und cachen, auf den Kartenausschnitt zuschneiden
├── surprises.js              Kleine Überraschungen: Zeitpunkt auswählen, Animation über der Karte abspielen
├── data/countries-110m.json   Länderumrisse als TopoJSON (Maßstab 1:110 Mio.)
├── data/relief.jpg            Graurelief für den Kartenstil „Relief“ (Natural Earth, 4000 × 1600 px, auf 84° N … 60° S zugeschnitten)
├── tools/PrepRelief.java      Erzeugt data/relief.jpg aus dem Natural-Earth-Raster GRAY_50M_SR_OB (nicht Teil der Laufzeit)
├── data/drained-height.jpg    Höhenbild für den Kartenstil „Ohne Wasser“ (ETOPO1 mit Meeresboden, 4000 × 1600 px, auf 84° N … 60° S zugeschnitten)
├── data/drained-shade.jpg     Schummerung für den Kartenstil „Ohne Wasser“ (aus denselben Höhendaten berechnet)
├── tools/PrepDrained.java     Erzeugt beide Bilder aus einem ETOPO1-Raster im ESRI-ASCII-Format (nicht Teil der Laufzeit)
├── data/satellite.jpg         Satellitenbild für den Kartenstil „Satellit“ (NASA Blue Marble Next Generation, Juli 2004, 4000 × 1600 px, auf 84° N … 60° S zugeschnitten)
├── tools/PrepSatellite.java   Erzeugt data/satellite.jpg aus world.topo.bathy.200407.3x5400x2700.jpg der NASA (nicht Teil der Laufzeit)
├── flags/                     Landesflaggen als SVG (4:3) aus flag-icons, mit eigener MIT-Lizenz
├── docs/                      Screenshots für die README
└── icons/                     Icons in 16, 48 und 128 px
```

## Technische Details

- **Keine Abhängigkeiten, kein Build-Schritt**: Reines HTML, CSS und JavaScript.
- **Chrome und Firefox aus einer Codebasis**: Der Code nutzt den Namensraum `chrome.*`. Firefox stellt ihn in Manifest V3 ebenfalls bereit, auch mit Promises. Firefox-spezifisch ist nur der Block `browser_specific_settings` im Manifest (Add-on-ID, Mindestversion, Angabe zur Datenerhebung). Chrome ignoriert ihn.
- **Rendering**: Die Karte wird auf ein `<canvas>` in der gewählten Projektion gezeichnet und an die Pixeldichte des Bildschirms angepasst. Land, Grenzen und Zeitzonen-Streifen liegen in einer gecachten Basisebene. Nur Nachtschatten, Sonne, Mond, Raumstationen und Städte werden neu gezeichnet.
- **Projektionen**: Alle wählbaren Projektionen sind zylindrisch, die Länge geht also linear in x ein. Je Projektion gibt es in `app.js` (`PROJECTIONS`) nur eine Funktion für die Nord-Süd-Achse in „Äquatorgrad“ samt Umkehrung; `projY` und `unprojY` (Tooltips) laufen darüber. Der Kartenausschnitt bleibt in Grad gespeichert und wird beim Layout in die Projektion umgerechnet. Der Nachtschatten wird zeilenweise in der Projektion berechnet. Rasterbilder in Breitengraden (Relief, Satellit, Polarlicht, Bewölkung) werden in der Plattkarte nur gestreckt, sonst in waagerechten Streifen weniger Gerätepixel so verteilt, dass jede Bildzeile auf ihrer Breite liegt. Mercator ist bei ±89° begrenzt, damit Linien bis zum Pol (Datumsgrenze) endlich bleiben.
- **Abdunklung der Nacht**: Die Einstellung `nightShade` (Prozent, in 5er-Schritten) skaliert die Nachtintensität (`nightAlpha`) des aktiven Themes; die resultierende Deckkraft ist wie im Theme-Editor auf 95 % gedeckelt. So bleibt der Regler für alle Themes gleich bedeutend, und 100 % entspricht genau dem Theme-Wert.
- **Relief**: `data/relief.jpg` ist das Natural-Earth-Raster `GRAY_50M_SR_OB`, auf den Kartenausschnitt zugeschnitten. Land und Meer sind getrennt so normalisiert, dass Grau 128 „neutral“ bedeutet. Die Basisebene legt das Bild per `hard-light` (60 % Deckkraft) über die Theme-Farben: hellere Werte (Gebirge, Schelf) hellen auf, dunklere (Tiefland, Tiefsee) dunkeln ab. Das Bild wird erst geladen, wenn der Stil gewählt ist. Neu erzeugen mit JDK 11+: `java tools/PrepRelief.java GRAY_50M_SR_OB.tif data/relief.jpg 4000 0.85`.
- **Ohne Wasser**: `data/drained-height.jpg` enthält die Höhe aus ETOPO1 (Ice Surface, 1/15°) als Grauwert: 0 bis 128 linear von −11 000 m bis zum Meeresspiegel, darüber nach der Wurzel bis 8 800 m, damit Tiefland und Mittelgebirge unterscheidbar bleiben. `data/drained-shade.jpg` ist eine daraus berechnete Schummerung (Licht aus Nordwest, 45° hoch, zehnfach überhöht, ebene Flächen = Grau 128), für die die Höhen leicht geglättet werden, damit die Streifen der Bathymetrie-Messfahrten nicht als Rauschen erscheinen. Zur Laufzeit wird das Höhenbild über `getImageData` mit einer Farbtabelle aus dem Theme eingefärbt (`drainedRamp()` in `app.js`): Der Meeresboden bekommt keine Wasserfarbe, sondern die Landfarbe, mit der Tiefe zur Nachtfarbe abgedunkelt und nur leicht zum Meer getönt; nach oben geht es über die Grenzfarbe zur Textfarbe. Die Schummerung kommt wie beim Relief per `hard-light` (60 %) darüber. Das Ergebnis in Bildauflösung wird je Theme einmal berechnet und gecacht. Küsten und Grenzen werden nicht gezeichnet; nur solange die Bilder laden, steht die flache Karte mit Umrissen da. Beide Bilder werden erst geladen, wenn der Stil gewählt ist. Neu erzeugen mit JDK 11+: das Raster über ERDDAP laden (`https://coastwatch.pfeg.noaa.gov/erddap/griddap/etopo180.esriAscii?altitude%5B(-60):4:(84)%5D%5B(-180):4:(180)%5D`, etwa 60 MB), dann `java tools/PrepDrained.java etopo.asc data/drained-height.jpg data/drained-shade.jpg 4000 0.8`.
- **Satellit**: `data/satellite.jpg` ist das NASA-Bild „Blue Marble Next Generation“ (Juli 2004, mit Relief und Meerestiefen), auf den Kartenausschnitt zugeschnitten. Es ersetzt Meer- und Landfarben des Themes vollständig, die Grenzen werden neutral hell darübergezeichnet. Wie das Relief wird es erst geladen, wenn der Stil gewählt ist. Neu erzeugen mit JDK 11+: `java tools/PrepSatellite.java world.topo.bathy.200407.3x5400x2700.jpg data/satellite.jpg 4000 0.85`.
- **Politisch**: Länder, die im TopoJSON eine Grenzlinie (Arc) teilen, gelten als Nachbarn. Beim Laden bekommt jedes Land per gieriger Färbung (Länder mit vielen Nachbarn zuerst) eine von fünf Abstufungen, die aus der Landfarbe schrittweise zur Grenzfarbe gemischt werden. Bei hellem Land sind die Schritte größer, damit die Unterschiede sichtbar bleiben.
- **Punktraster und Wasserlinien**: Beide Stile kommen ohne zusätzliche Daten aus und werden beim Aufbau der Basisebene aus den Länderumrissen berechnet. Für das Punktraster wird die Landmaske offscreen gerendert und an einem Raster mit ganzzahliger Spaltenzahl abgetastet, damit es bei „Mittag in der Mitte“ nahtlos umbricht. Die Punktfarbe ist die Landfarbe, schrittweise (ab 30 %) zur Grenzfarbe gemischt, bis sie zum Meer ein Kontrastverhältnis von mindestens 1,8 hat; sonst wären die Punkte bei hellem Land (z. B. „Hell“, „Atlas“, „Rosé“) kaum zu sehen. Jede Wasserlinie ist ein breiter Strich um die Küste, dessen Inneres per `destination-out` wieder ausgestanzt wird; die Ebene wird um ±Kartenbreite versetzt wiederholt, damit Linien über den Kartenrand weiterlaufen.
- **Buntstift und Aquarell**: Beide Stile kommen ohne zusätzliche Daten aus. Jedes Land bekommt einen der fünf Töne aus „Politisch“ (Nachbarländer verschieden), gemischt aus der Landfarbe und Grenz-, Akzent-, Ortszeit- und Sonnenfarbe des Themes. Buntstift: Ein offscreen gerendertes Ton-Raster bestimmt die Farbe jedes Schraffurstrichs (kurze Striche in zwei Richtungen, auf das Land beschnitten); der Küstensaum ist eine Schraffur, die über einen weichgezeichneten Küstenstrich (`ctx.filter`) maskiert wird. Aquarell: Länder werden scharf, aber mit unruhigem Umriss gefüllt; der Farbrand (eine dünne kräftige Linie an der Kante, nach innen weich auslaufend) wird per `source-atop` aufgetragen und endet so genau an der Kante; die wolkige Ungleichmäßigkeit ist ein horizontal periodisches Value Noise, per `soft-light` überlagert. Alle Zufallswerte sind deterministisch (fester Seed, Umrissversatz aus der Koordinate), Striche am Rand werden um ±Kartenbreite wiederholt; so sieht die Karte bei jedem Neuaufbau gleich aus und bricht bei „Mittag in der Mitte“ nahtlos um.
- **ASCII-Kunst**: Kommt ohne zusätzliche Daten aus. Die Karte wird in Zeichenzellen (etwa 1 : 1,75, ganzzahlige Spaltenzahl wie beim Punktraster) eingeteilt; die offscreen gerenderte Landmaske wird je Zelle an 4 × 4 Punkten abgetastet. Ab 80 % Landanteil steht „#“, darunter je nach Anteil „+“, „:“ oder „.“. Meereszellen bekommen je nach Abstand zur nächsten Landzelle eine Welle „~“ (direkt an der Küste durchgehend, eine Zelle weiter nur jede zweite, blasser), auf offener See vereinzelt „~“ oder „-“ aus einem Hash der Zellnummer; bei voller Kartenbreite wird der Abstand über den Rand hinweg gerechnet, damit das Raster bei „Mittag in der Mitte“ nahtlos umbricht. Die Schriftgröße wird über `measureText` an die Zellbreite angepasst. Die Zeichenfarbe ist die Grenzfarbe, schrittweise zur Textfarbe gemischt, bis sie zum Meer ein Kontrastverhältnis von mindestens 4 hat, weil dünne Zeichen sonst kaum zu sehen wären.
- **Aktualisierung**: Die Uhr in der Kopfzeile läuft sekündlich, die Karte wird einmal pro Minute neu gezeichnet (mit eingeschalteter ISS, Tiangong oder Hubble alle 10 Sekunden) und zusätzlich, sobald der Tab wieder sichtbar wird.
- **TopoJSON**: Wird ohne Bibliothek direkt in `app.js` dekodiert. Polygone, die die Datumsgrenze überqueren (z. B. Russland, Fidschi), werden „abgewickelt“ und versetzt doppelt gezeichnet.
- **Wetter**: Alle Städte werden in einer einzigen Sammelanfrage an Open-Meteo abgefragt (`current=temperature_2m,weather_code,is_day`). Die WMO-Wettercodes werden auf sieben Symboltypen abgebildet, die direkt auf das Canvas gezeichnet werden. Open-Meteo erlaubt Anfragen von jeder Herkunft (CORS), deshalb braucht die Erweiterung keine zusätzliche Host-Berechtigung.
- **Luftqualität**: Wie das Wetter in Sammelanfragen (je 50 Städte) an die Luftqualitäts-API von Open-Meteo (`air-quality-api.open-meteo.com`, `current=european_aqi,pm2_5`), die die Modelldaten von CAMS liefert und ebenfalls CORS erlaubt. Der Europäische Luftqualitätsindex wird auf sechs Stufen abgebildet (bis 20, 40, 60, 80, 100, darüber); die Symbolfarben sind fest und an die Farbskala der Europäischen Umweltagentur angelehnt, bei dunklen Themes aufgehellt.
- **Mond**: Position und Phase werden mit den Hauptstörungstermen der Mondbahn (nach Meeus) berechnet, genau auf etwa ein Grad. Die Phase ergibt sich aus der Elongation zwischen Mond und Sonne.
- **ISS, Tiangong, Hubble**: Aus den Bahnelementen (Two-Line Elements) wird die Position lokal berechnet (NORAD-Nummern 25544, 48274 für das Tiangong-Kernmodul Tianhe, 20580): Kepler-Bahn mit den säkularen Störungen durch die Erdabplattung (J2) und dem Bahnabfall durch die Restatmosphäre, Umrechnung in geografische Koordinaten über die Sternzeit und das WGS84-Ellipsoid. Mit frischen Bahnelementen liegt die Abweichung zu einer vollständigen SGP4-Rechnung bei wenigen bis einigen zehn Kilometern, auf der Karte weniger als ein Pixel bis wenige Pixel. CelesTrak erlaubt Anfragen von jeder Herkunft (CORS), eine Host-Berechtigung ist nicht nötig.
- **Vulkane**: Abgefragt wird der WFS-Dienst des Global Volcanism Program (Ebene `GVP-VOTW:E3WebApp_Eruptions1960`, Filter `ContinuingEruption='True'`), der je Ausbruch Position, Beginn und den höchsten bisher erreichten VEI liefert. Der Dienst sendet keine CORS-Header; die optionale Host-Berechtigung fragt die Einstellungsseite beim Einschalten über `chrome.permissions.request()` an.
- **Bewölkung**: `clouds.js` lädt `clouds.jpg` (2048 × 1024) von „Live Cloud Maps“, eine Weltkarte in Plattkarten-Projektion aus Infrarotbildern der geostationären Satelliten von EUMETSAT (hell = kalte, also hohe oder dichte Wolken). Der Dienst sendet CORS-Header, eine Host-Berechtigung ist nicht nötig. Das Bild wird als Data-URL in `chrome.storage.local` gecacht, nach 30 Minuten mit `cache: 'no-cache'` per ETag neu angefragt und offline bis zu 12 Stunden weiterverwendet. Beim Laden wird es auf den Kartenausschnitt zugeschnitten und der Grauwert in eine Dichte umgerechnet: unter 70 wolkenfrei (blendet kalten Erdboden aus, den das Infrarotbild grau zeigt), ab 220 volle Deckkraft. `app.js` färbt daraus eine Ebene in der Wolkenfarbe des Themes (`COLORS.cloud`, `COLORS.cloudAlpha`; beim Stil „Satellit“ weiß) und zeichnet sie vor dem Nachtschatten.
- **Kleine Überraschungen**: `surprises.js` enthält die Liste `SURPRISES`, je Eintrag mit Zeitraum, Wahrscheinlichkeit beim Öffnen eines Tabs und Startfunktion. In länger offenen Tabs folgt alle 10 bis 20 Minuten ein weiterer Versuch (Wahrscheinlichkeit `again`). Feste Startzeitpunkte liefert optional `next`. Die Animationen laufen als SVG oder kleines eigenes Canvas in einer Ebene über der Karte, ohne dass die Karte neu gezeichnet wird, nehmen keine Mausereignisse an und rufen nichts aus dem Netz ab. In verborgenen Tabs und bei reduzierter Bewegung (`prefers-reduced-motion`) entfallen sie. Zum Testen lässt sich eine Überraschung mit `newtab.html?surprise=<id>` kurz nach dem Laden starten, auch außerhalb ihres Zeitraums; `?surprise=all` startet alle zugleich, mehrere IDs werden mit Komma getrennt. Stehen in `SURPRISE_PREVIEW` IDs oder `all`, geschieht das beim Öffnen jedes Tabs.
- **Sprachen**: Alle Texte stehen in `i18n.js` (Objekt `STRINGS`, je Sprache ein Block mit denselben Schlüsseln). Statische Texte in den HTML-Seiten tragen `data-i18n`-Attribute, dynamische Texte holt der Code über `tr(key, params)`. Fehlt ein Schlüssel, wird Deutsch verwendet. Datum, Wochentage, Dezimaltrennzeichen und Ländernamen kommen über `Intl` passend zur Sprache. Ausnahme Plattdeutsch (`nds`): Browser kennen es nicht und würden auf ihre eigene Sprache zurückfallen. Dafür gilt `de-DE` als Locale, Wochentage und Monate stehen in `STRINGS.nds` (`date.weekdays`, `date.weekdaysShort`, `date.months`).
- **Zeitzonen**: Alle Uhrzeiten kommen über `Intl.DateTimeFormat` aus der Zeitzonendatenbank des Browsers. Sommerzeit wird dadurch automatisch berücksichtigt.
- **Dämmerungszonen**: Jede Linie ist ein Kleinkreis im Winkelabstand 90° + Tiefe um den Sonnenzenit. Er wird in 2°-Schritten über den Richtungswinkel abgetastet, die Längen werden stetig fortgeführt und mit `forEachWrap` an beiden Kartenrändern gezeichnet. So stimmen die Linien auch, wenn sie einen Pol umschließen und einmal um die Erde laufen. Die Phase im Tooltip ergibt sich aus der Sonnenhöhe am Ort, berechnet aus demselben Sonnenzenit wie der Nachtschatten.
- **Goldene und Blaue Stunde**: Wird in derselben Schleife wie der Nachtschatten in eine eigene Ebene gleicher Auflösung gerechnet und darübergelegt. Die Übergänge sind weich: oben über 1,5°, von Gold zu Blau bei −4° und zum Ende bei −6° jeweils über 1°.
- **Anderes Datum**: Für jeden nominellen Zeitzonen-Streifen (UTC−12 bis UTC+12) wird die Tagesnummer seit 1970 in UTC+n mit der eigenen Ortszeit verglichen. Weicht sie ab, legt der Code nach dem Nachtschatten eine kachelbare Schraffur (8 × 8 Pixel, Textfarbe des Themes) über den Streifen. So bleibt sie auch auf der Nachtseite sichtbar. Halbstündige Zeitzonen wie Indien zählen dabei mit ihrer genauen Ortszeit.
- **Lokales Testen**: `newtab.html` und `options.html` lassen sich auch über einen einfachen lokalen Webserver ohne Erweiterungskontext öffnen. Die Einstellungen landen dann im `localStorage`. Ein direkter Aufruf über `file://` funktioniert nicht, weil der Browser dann `fetch()` für die Kartendaten blockiert.

  ```sh
  python -m http.server 8000
  # dann http://localhost:8000/newtab.html öffnen
  ```

### Städtekatalog erweitern

Neue Städte für alle Nutzer werden in `cities.js` im Array `CATALOG_RAW` ergänzt:

```js
// [Name, IANA-Zeitzone, Breite, Länge, Region-Index, Ländercode]
['Bremen', 'Europe/Berlin', 53.08, 8.80, 2, 'de'],
```

Den Namen in der Landessprache eintragen, bei nicht-lateinischer Schrift auf Englisch; Ortsnamen werden nicht übersetzt. Der Region-Index verweist auf das Array `REGIONS`, der Ländercode (ISO 3166-1 alpha-2, klein geschrieben) auf die Flagge in `flags/`. Die ID wird automatisch aus dem Namen erzeugt (z. B. `bremen`); ein optionales siebtes Feld legt sie ausdrücklich fest. Das ist bei umbenannten Städten nötig, damit gespeicherte Auswahlen erhalten bleiben (z. B. `Lisboa` mit der ID `lissabon`). Soll die Stadt standardmäßig ausgewählt sein, die ID zusätzlich in `DEFAULT_IDS` eintragen.

## Version

1.36.0

## Lizenz

Veröffentlicht unter der [MIT-Lizenz](LICENSE).

Die Flaggen in `flags/` stammen aus [flag-icons](https://github.com/lipis/flag-icons) (MIT-Lizenz, siehe `flags/LICENSE`).

Das Relief in `data/relief.jpg` basiert auf [Natural Earth](https://www.naturalearthdata.com/) (gemeinfrei).

Die Bilder `data/drained-height.jpg` und `data/drained-shade.jpg` basieren auf [ETOPO1](https://www.ncei.noaa.gov/products/etopo-global-relief-model) (Amante, C. und B. W. Eakins, 2009, NOAA National Centers for Environmental Information; gemeinfrei).

Das Satellitenbild in `data/satellite.jpg` stammt aus „Blue Marble Next Generation“ von [NASA Earth Observatory](https://science.nasa.gov/earth/earth-observatory/) (Reto Stöckli, NASA Goddard Space Flight Center; gemeinfrei).

Das Wolkenbild der Option „Bewölkung“ stammt aus [Live Cloud Maps](https://github.com/matteason/live-cloud-maps) (Matt Eason, CC0). Contains modified EUMETSAT data.
