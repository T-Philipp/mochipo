# Stand des Projekts

> Diese Datei wird in **jeder** Arbeitssitzung aktualisiert (siehe `CLAUDE.md`). Wer neu einsteigt, liest sie direkt nach `CLAUDE.md`.

## Aktueller Stand

- **Phase:** 0 · Vorbereitung
- **In Arbeit:** M0.6 Grunddesign als Entwurf. Erster Baustein fertig und live: Ausdrucks-Baukasten in der Werkbank https://mochipo.tavra.de/?durchstich (elf Stimmungen, Würfeln, drei Beispiel-Charaktere), von Philipp für gut befunden. Dazu eine zweite Form (Baby) durch dieselbe Pipeline, umschaltbar in der Werkbank. Offen: Hintergründe, UI und UX
- **Zuletzt erledigt:** M0.8 Grafik-Durchstich (2026-12-15). Die Prüfung auf einem iPhone ist nach M2.12 verschoben, weil keins vorhanden ist
- **Grafikweg entschieden (2026-12-15):** Ebenen aus Blender, im Browser mit WebGL 2 verformt; Mund im Browser gezeichnet; Ausdrucks-Baukasten; Charakter im Verhalten. Vorgerenderte Vollbild-Sprites entfallen
- **Zuletzt entschieden (2026-12-15):** Überprüfung aller bisherigen Entscheidungen mit Philipp – Stil-Baum statt Fehlerleiter, Urlaubs-Modus, „ohne Besuch passiert wenig“, Snapshot als Wahrheit, Zeitzone über das Log, Export und Import, CSP, M0.6 als Grunddesign-Entwurf, Handy vollflächig. Einzeln in `docs/entscheidungen.md`
- **Zuletzt erledigt:** M0.5 – GitHub Action (`npm run check` + Doku-Wächter, erster Lauf grün), Git-Hook und automatische Einrichtung per `npm install`; davor M0.4: live unter https://mochipo.tavra.de
- **Code:** Grundgerüst. App-Shell: auf dem Handy vollflächig, auf dem Desktop vorläufig helle Szene im Format 9:16 mit dunklem Rahmen, i18n-System in `src/i18n/`, Werkbank für Grafik und Ausdruck in `src/spike/` (100 Tests insgesamt). Der Stand des Entwurfs steht gesammelt in `docs/design.md`. Noch kein Spielcode.
- **Versionen (2026-12-15):** Node 26.15.0, TypeScript 7.0.2, Vite 8.4.4, Preact 11.3.0, @preact/signals 2.12.0, Biome 2.6.11, Vitest 5.1.2, Playwright 1.66.0
- **Befehle:** `npm run dev` (Durchstich: http://localhost:5173/?durchstich) · `npm run build` · `npm run check` (Typen, Biome, i18n, Tests) · `npm run format` · `npm run check:docs` (Doku-Wächter für den letzten Commit) · Einrichtung eines Klons: nur `npm install` (Hook und Playwright-Chromium kommen automatisch)
- **Arbeitsort:** zwei Geräte. Arbeits-Mac: Klon unter `~/projects/mochipo`, Claude Code, Blender 5.3.1 und Node 26 vorhanden, Pushen geht direkt. CachyOS: Philipps Klon unter `~/Projekte/mochipo`. Wird aus Claude Chat über einen verbundenen Ordner bearbeitet: dort laufen Befehle in einer Linux-VM, in der Node 26 unter `~/.npm-global/bin` nachinstalliert ist. **Pushen geht aus der VM nicht** – Claude committet, Philipp pusht.
- **Grafik:** Look festgelegt (Testrender 04, Bilder in `docs/bilder/`). `blender/entwurf_testrender04.py` baut den Look reproduzierbar nach (in Blender 5.3.1 geprüft) – Ausgangspunkt für M3.1

## Nächste Schritte

1. M0.6: UI und UX als klickbarer Entwurf in der Werkbank bauen (vier Bedürfnis-Blasen unten plus Anfassen in der Szene, siehe `docs/design.md`), dazu die Abläufe für Schlüpfen, Entwicklung und Abschied und die Liste der Animationen; Urteil zum Aussehen des Babys steht noch aus. Am besten in einer neuen Sitzung
2. M0.7 offene Punkte: Minispiel, Stil-Baum als Daten, Urlaubs-Modus, Geräusche

## Messwerte Grafik-Durchstich (M0.8, 2026-12-15)

Gemessen am Arbeits-Mac (M2 Pro, Chromium, vollflächige Szene mit 1.170 × 2.532 px wie auf einem Handy mit dreifacher Pixeldichte). **Auf einem Handy ist noch nichts gemessen.**

| Größe | Ebenen, im Browser verformt | Bildfolge, vorgerendert (bisheriger Plan) |
| --- | --- | --- |
| Bilddaten | 36 KB für die ganze Figur (drei Bilder mit 1.024 px), gilt für alle Animationen | 163 KB für eine Animation (16 Bilder mit 512 px), also rund 10 KB je Bild |
| Hochrechnung auf rund 20 Erscheinungen × 25 Animationen | unter 1 MB Bilder, Animationen sind Daten | rund 80 bis 140 MB bei rund 8.000 Bildern: 80 MB mit 10 KB je Bild (Figur klein im Bild, wie in dieser Bildfolge), 140 MB mit 17 KB je Bild (Figur bildfüllend, gemessen an Testrender 04 in 512 px) |
| Grafikspeicher, gerechnet (mit Mipmaps, wie im Durchstich) | rund 17 MB je Form, egal wie viele Animationen; durch Zuschneiden von Augen und Gesicht geschätzt rund 6 MB | rund 22 MB je geladener Animation |
| Bilder pro Sekunde | 60 (Anzeigetakt) | 60 gezeichnet, aber nur 12 verschiedene Bilder pro Sekunde |
| Rechenzeit im Skript je Bild | 0,3 ms | 0,1 ms |
| Schärfe bei dreifacher Pixeldichte | scharf (1.024 px Vorlage) | sichtbar weicher: Das Bild mit 512 px wird fast dreifach vergrößert, weil der Sprung Platz im Bild braucht und die Figur darin kleiner ist |
| Reaktion auf den Finger | Delle folgt dem Finger, wabbelt nach | keine |
| Aufwand je neuer Animation | ein Eintrag in `src/spike/clips.ts`, gilt für jede Form | neu rendern für jede Form (rund 1,5 s je Bild in Blender) |

Zur Rechenzeit: Eine sechsfach gedrosselte CPU im Browser zeigte denselben Wert. Für so kurze Rechenschritte sagt diese Drosselung nichts aus; verlässlich ist erst die Anzeige auf einem echten Handy. Safari misst dabei nur auf 1 ms genau.

Stand der Werkbank nach dem Ausdrucks-Baukasten (M0.6, 2026-12-15): Die Bildfolge ist entfernt. Die ganze Figur mit vier Augenzuständen und fünf Effekt-Bildern wiegt 71 KB (Körper 22, Gesicht 5, Augen 20, Effekte 24). Die Rechenzeit im Skript liegt bei 0,6 bis 0,7 ms je Bild, weil Mund und Effekte dazukommen. Mit der Safari-Engine (WebKit über Playwright, am Mac) läuft die Werkbank fehlerfrei; das ersetzt den Test auf einem echten iPhone nicht.

Zweite Form (M0.6, 2026-12-15): Ein Baby mit 62 % der Größe, kugeligerer Kuppel, eigener Farbe und Kontur, größeren und tieferen Augen und einem Blättchen als dritter Ebene läuft durch dieselbe Pipeline und dieselbe Bühne – mit allen Stimmungen, Charakteren und der Reaktion auf den Finger, ohne Sonderfall im Code. Die Bühne liest nur noch `figur.json` (Entwurf des Ebenen-Formats, Version 1, `src/spike/figure.ts`): Liste der Ebenen, Augenbild mit Zuständen, Ankerpunkte, Konturfarbe. Bilddaten je Form samt Effekten: Groß 71 KB, Baby 61 KB. Zwanzigmal Umschalten zwischen den Formen läuft in Chromium und WebKit fehlerfrei; jede Form bekommt eine eigene Zeichenfläche, der alte Grafik-Kontext wird freigegeben.

Klang-Skizze (M0.6, 2026-12-15): 13 Laute als Daten (`src/spike/sounds.ts`), erzeugt mit Web Audio ohne Tondateien (`src/spike/audio.ts`): gesungene Silben aus zwei weichen Schwingungen mit Vokalfärbung über Filter, dazu Tropfen, federnder Gelee-Ton und Atemrauschen, etwas Raumklang und ein Begrenzer. Die Stimme ergibt sich aus Größe (Baby rund 1,3-mal höher), Charakter (Tonhöhe, Zittern, Tempo) und Startwert; jeder Laut wird leicht verstimmt. Der Mund öffnet sich im Takt der Silben. **Claude kann die Klänge nicht hören.** Gemessen ist nur: keine Übersteuerung (Spitze höchstens 0,55 von 1), im Spektrum sichtbare Gleittöne, Zittern und Rauschen; fehlerfrei in Chromium und WebKit. Ob es gut klingt, entscheidet Philipp.

Zweite Fassung nach Philipps Urteil „gut, aber noch zu piepsig und grell“: Grundton von 540 auf 400 Hz gesenkt, Baby nur noch rund 1,3-mal höher, Kichern und Tropfen weniger hoch, kein Grundton über 1,2 kHz (per Test abgesichert), eine tiefe Oktave für Wärme, weniger Obertöne, tiefere Vokal-Resonanzen, Höhen der ganzen Kette um 9 dB abgesenkt, dunklerer Raumklang. Im Spektrum liegt die Energie jetzt unter etwa 1,5 kHz; der Anteil über 2 kHz ist rund 25 dB leiser als der Gesamtpegel.

Dritte Fassung nach Philipps Hinweis „klingt wie zwei leicht verzögerte Tonspuren, roboterartig und leicht verzerrt“. Drei Ursachen behoben: Das Zittern verstimmte die drei Teiltöne einer Silbe gegeneinander (es wirkte in Hertz statt im Verhältnis; jetzt in Cent). Die kurze Hallfahne klang wie eine zweite Spur (entfernt). Die Vokalfärbung lief über parallele Filter, die sich stellenweise auslöschen (jetzt in Reihe). Der Begrenzer griff dauernd ein und färbte den Klang; er wirkt jetzt nur noch kurz vor der Übersteuerung. Merksatz für später: Zittern immer über `detune`, Filter für Klangfarbe in Reihe, Hall nur sehr sparsam.

Grenzen des Ebenen-Wegs, die der Durchstich **nicht** beantwortet:

- Glanzlichter sind im Körperbild eingebrannt und verzerren sich mit, statt über die Oberfläche zu gleiten.
- Augenzustände brauchen eigene Bilder. Vier gibt es (offen, Lachen, zu, Spirale); halb zu entsteht durch Stauchen, feucht und zusammengekniffen fehlen.
- Ein Accessoire als mitverformte Ebene ist erprobt (Blättchen). Starre Accessoires (etwa ein Hut, der sich nicht dehnen soll), Formen mit Tropfrand und der „Happen, der durchs Gelee wandert“ sind es nicht.
- Geprüft sind zwei Formen. WebGL 2 ist Voraussetzung.

## Offene Fragen an Philipp

- Minispiel, Stil-Baum (Formenliste, Charakterzüge, Bedingungen für Reife- und Geheimformen), Grenzen des Urlaubs-Modus, Herkunft der Geräusche (M0.7)

## Beobachtungen

_(Auffälligkeiten, die nicht zur aktuellen Aufgabe gehören – hier notieren statt nebenbei ändern.)_

- Blender: Wer beim Durchlaufen von `scene.collection.all_objects` Eigenschaften setzt (etwa `hide_render`), bricht den Durchlauf nach wenigen Objekten ab – ohne Fehlermeldung. Immer erst eine Liste bilden. In `blender/durchstich.py` so gelöst.
- Die Kanten des gezeichneten Mundes sind nur durch die Kantenglättung des Grafik-Kontexts weich (`antialias`), und die ist auf manchen Geräten nur ein Wunsch. Am S23 Ultra sah es gut aus; in M2.3 braucht der Mund eine eigene Kantenglättung im Shader.
- Die Bühne der Werkbank (`src/spike/stage.ts`) hat keine Tests und legt je Bild viele kleine Arrays an. Für den Prototyp unkritisch; in M2.3 Augenwechsel und Bildzuordnung als reine Funktionen herausziehen.
- Klang: Im Browser gibt es Ton erst nach der ersten Berührung. Auf dem iPhone schaltet der Stummschalter vermutlich auch Web-Töne ab (aus Claudes Wissen, nicht geprüft). Solange die App geschlossen ist, kann Mochipo nicht rufen.
- Farbe und Hintergrund: Das rosa Baby wirkt vor der grünen Wiese im unteren Teil gräulich, weil das Gelee den Hintergrund durchscheinen lässt. Farben der Formen und Hintergründe müssen in M0.6 und M3.7 zusammen entworfen werden.
- `blender/entwurf_testrender04.py` nimmt jetzt Stellgrößen über die Variable `FORM` an (Größe, Höhe, Farbe, Kontur, Augen, Bäckchen, Mund). Ohne Angaben entsteht weiter Testrender 04.
- Die Wiese in der Werkbank ist ein Platzhalter aus CSS; im Querformat auf dem Handy überdeckt die Bedienleiste die Figur.
- `blender/entwurf_testrender04.py` lief nur mit englischer Blender-Oberfläche: Blender übersetzt die Namen neuer Knoten („Hintergrund“ statt „Background“). Am 2026-12-15 behoben, das Skript sucht Knoten jetzt nach Typ. Für alle künftigen Blender-Skripte gilt: nie nach Knotennamen suchen.
- `npm run check:i18n` meldet Fehlalarme, sobald in einer `.tsx`-Datei zwei Typangaben in spitzen Klammern ohne geschweifte Klammer dazwischen stehen (zum Beispiel zwei `signal<…>(…)` hintereinander) oder ein Pfeil direkt vor JSX steht (`=> render(<App />`). Im Durchstich umgangen (`src/spike/state.ts`). Die Textsuche sollte vor M2.1 einem echten Parser weichen.
- In `docs/roadmap.md` haben die Prüfpunkte P1 und P2 einen eigenen Abschnitt mit Kriterien, P3 nicht.
- `public/README.md` wird mit ausgeliefert (liegt in `dist/`). Harmlos, aber unnötig.
- `blender/durchstich.py` schreibt `ebenen.json` anders formatiert als Biome es will; nach dem Kopieren nach `public/durchstich/` einmal `npm run format`.
- `package-lock.json` war seit M0.4 nicht synchron mit `package.json` (`engines.node`: `>=26` statt `26.x`). Am 2026-12-15 nachgezogen.
- Nicht entschieden, nur notiert: Das Gewicht wirkt bisher nur in einem Ast des alten Baums; der Name „Mochipo“ ist nicht gegen Markenregister geprüft; die Aufgaben in Phase 3 sind gröber geschnitten als „eine Sitzung“.
- iPhone, aus Claudes Wissen und noch nicht am Gerät geprüft: Safari und die installierte App haben getrennte Speicher; ohne Installation löscht Safari Website-Daten nach sieben Tagen ohne Besuch. Vor M2.9 am Gerät prüfen.
- Biome 2.6 formatiert auch Markdown. Markdown und Python sind in `biome.json` ausgenommen, damit die Doku von Hand editierbar bleibt.
- `@preact/preset-vite` zieht über `vite-prerender-plugin` eine verwundbare `node-html-parser`-Version. Behoben per `overrides` in `package.json` (`node-html-parser ^9.0.22`); `npm audit` meldet 0 Lücken. Override entfernen, sobald das Plugin selbst aktualisiert ist.
- In der Linux-VM des verbundenen Ordners und in Claudes Cloud-Umgebung darf Playwright kein Chromium herunterladen. `npm install` meldet das als Warnung und läuft trotzdem durch. Auf Philipps Rechnern kommt Chromium automatisch.
- **Pushen von Workflow-Dateien** (`.github/workflows/`) braucht einen GitHub-Token mit `workflow`-Berechtigung. Mit GitHub CLI: `gh auth refresh -h github.com -s workflow`; mit Git Credential Manager: gespeicherten Zugang löschen (`printf "protocol=https\nhost=github.com\n\n" \| git credential reject`) und neu anmelden.
- **Vercel:** Projekt `mochipo` (ID `prj_E1nDLn0FTN92HBCS98XZmFsEXAAt`), jeder Push auf `main` deployt nach https://mochipo.tavra.de. Vorschauen hinter Vercel Authentication.
- **Vercel-Firewall nur im Dashboard änderbar:** Claudes Vercel-Anbindung darf die Firewall nicht ändern (403). Eingestellt: AI Crawlers und AI Assistants → Deny, Bot Protection → Challenge. Eigene Firewall-Regeln gibt es im Dashboard erst ab Pro – die Sperre für Such- und Archiv-Crawler steht deshalb als Route mit `mitigate: deny` in `vercel.json`.
- **Bot Protection fängt alle Clients ohne JavaScript ab** (Antwort 429), auch `curl` und vermutlich Link-Vorschauen von Messengern. Zum Prüfen von Headern daher den Browser nehmen (DevTools → Netzwerk).
- `tsconfig.json` erlaubt Importe mit `.ts`-Endung (`allowImportingTsExtensions`), damit Skripte in `tools/` direkt mit Node 26 laufen (`node tools/…ts`).

## Sitzungsprotokoll

Neueste Einträge oben. Format: Datum · Werkzeug/Gerät · Aufgabe · Ergebnis · offen.

- **2026-12-15 · Claude Code (Fable, Arbeits-Mac) · M0.6 Urteile** · Philipp nach lokalem Ansehen und Anhören: Klangbild „Rein“ (doppelte Tonspur ganz weg), Hintergründe gefallen, UI-Richtung B ergänzt um C, ausdrücklich vorläufig. „Rein“ ist jetzt Vorgabe; Stand gepusht · offen: UI und UX als klickbarer Entwurf
- **2026-12-15 · Claude Code (Fable, Arbeits-Mac) · M0.6 Hintergründe und Klang-Varianten** · Drei Szenen als Vektor-Entwurf (Zimmer, Wiese, Nacht mit Mondlicht hinter der Figur); Figur vorläufig auf 72 % der Szenenbreite; Bedienleiste der Werkbank in drei Reiter gegliedert und ausblendbar; fünf Klangbilder und drei Tonlagen zum Vergleich; Recherche zu anderen Haustier-Spielen und drei UI-Vorschläge in `docs/design.md`. Philipps Ansage: Klang erst anhören lassen, dann pushen – dieser Stand wurde zuerst nur lokal committet · offen: Philipps Urteil, dann Push
- **2026-12-15 · Claude Code (Fable, Arbeits-Mac) · M0.6 Klang, dritte Fassung** · Philipps Hinweis auf doppelt und roboterhaft klingende Töne: Zittern über Verstimmung in Cent, Hall entfernt, Filter in Reihe, Begrenzer nur noch als Notbremse · offen: Philipps Urteil; Hintergründe
- **2026-12-15 · Claude Code (Fable, Arbeits-Mac) · M0.6 Klang abgehakt** · Philipp: Die zweite Fassung gefällt besser, Feinschliff später · offen: Hintergründe, UI und UX
- **2026-12-15 · Claude Code (Fable, Arbeits-Mac) · Sprache der IDs** · Philipp: englische IDs überall. Form `erwachsen` in der Werkbank heißt jetzt `adult` (Ordner, `figur.json`, Blender-Skript, Texte); Regel im Konzept ergänzt · offen: Philipps Urteil zur zweiten Fassung der Klänge
- **2026-12-15 · Claude Code (Fable, Arbeits-Mac) · M0.6 Klang, zweite Fassung** · Philipp: Web Audio ist das Richtige, die Töne sind gut, aber noch zu piepsig und grell. Entschieden: Klänge im Browser erzeugt. Töne tiefer und wärmer abgestimmt (Einzelheiten oben bei den Messwerten) · offen: Philipps Urteil zur zweiten Fassung
- **2026-12-15 · Claude Code (Fable, Arbeits-Mac) · M0.6 Nachbesserung nach Prüfung der zweiten Form** · `figur.json` wird streng geprüft (Flächen, doppelte Namen, Augen im Augenbereich), Ebenen tragen stabile IDs, benannte Ankerpunkte (`top`, `tear`) – die Träne sitzt damit bei jeder Form am Auge; Welle und Anlehnen wachsen mit der Figur; Mundinneres wieder im früheren Dunkelblau; `blender/durchstich.sh` bricht bei Fehlern in Blender ab und ersetzt dann nichts; offene Punkte des Formats als Kriterium in M2.3 · offen: Philipps Urteil, Sprache der IDs
- **2026-12-15 · Claude Code (Fable, Arbeits-Mac) · M0.6 Klang-Skizze** · Laute als Daten und Klangerzeugung mit Web Audio; eigene Stimme je Form, Charakter und Startwert; Laute bei Antippen, Hüpfen, Wackeln, Stimmungswechsel und im Schlaf; Mund bewegt sich zum Ton; Knopf „Ton“; Pegel und Spektrum gemessen, nicht gehört; 96 Tests · offen: Philipps Urteil nach dem Anhören, Befunde der Prüfung zur zweiten Form
- **2026-12-15 · Claude Code (Fable, Arbeits-Mac) · M0.6 zweite Form** · Blender-Entwurf über Stellgrößen abwandelbar; `blender/durchstich.py` rendert alle Formen aus einer Liste, `blender/durchstich.sh` erledigt Rendern und Umwandeln in einem Schritt; Baby mit Blättchen als zusätzlicher Ebene; Entwurf des Ebenen-Formats mit Versionsnummer (`figur.json`, `src/spike/figure.ts`); Bühne liest nur noch die Beschreibung der Figur; Form-Umschalter in der Werkbank; 83 Tests; in Chromium und WebKit geprüft · offen: Philipps Urteil, unabhängige Prüfung, danach Hintergründe und UI
- **2026-12-15 · Claude Code (Fable, Arbeits-Mac) · Erweiterbarkeit festgehalten** · Philipps Leitlinie „nichts festnageln, auch wenn schon jemand spielt“ als sechs Regeln im Konzept und als Kriterien in M1.1, M1.8, M2.2, M2.3 und M2.9; Play Store als Möglichkeit notiert (Trusted Web Activity) · offen: zweite Form
- **2026-12-15 · Claude Code (Fable, Arbeits-Mac) · M0.6 Nachbesserung nach unabhängiger Prüfung** · Ein Hüpfer richtet ein zerflossenes oder aufgeplustertes Mochipo nicht mehr auf und bricht bei erneutem Antippen nicht mehr mitten im Sprung ab; der Mund atmet im Takt der Haltung und blendet weich ein; Anzeige und Doku nennen dieselbe Größe (71 KB); Wächter gegen unsinnige Effekt-Daten; Tests geschärft, darunter ein Abgleich der Bildreihenfolge mit `ebenen.json`; veraltete Ordner-Beschreibungen angepasst · offen: nächster Baustein von M0.6
- **2026-12-15 · Claude Code (Fable, Arbeits-Mac) · M0.6 Rückmeldung** · Philipp ist mit dem Ausdrucks-Baukasten sehr zufrieden; Schlaf-Symbol bleibt Bläschen; Leitlinie: jetzt nichts verbauen, Details später · offen: nächster Baustein von M0.6, Ergebnis der unabhängigen Prüfung
- **2026-12-15 · Claude Code (Fable, Arbeits-Mac) · M0.8 erledigt** · Philipp: `CLAUDE.md` darf angepasst werden (WebGL 2, `public/figuren/`, Ebenen-Packer, `src/spike/`), die iPhone-Prüfung wird nach M2.12 verschoben · offen: M0.6
- **2026-12-15 · Claude Code (Fable, Arbeits-Mac) · M0.6 Ausdrucks-Baukasten** · Werkbank erweitert: Mund als gezeichnete Kurve (sieben Formen, fließend, mit Zunge), vier Augenzustände und fünf Effekt-Bilder neu aus Blender, sechs Effekte als zeitgesteuerte Teilchen, elf Stimmungen als Kombinationen, Würfeln, drei Beispiel-Charaktere mit eigenem Tempo, eigener Wabbeligkeit, eigenen Einfällen und eigener Reaktion auf Antippen; Bildfolge entfernt; 71 Tests; in Chromium und WebKit geprüft · offen: Philipps Urteil, unabhängige Prüfung, danach Hintergründe und UI
- **2026-12-15 · Claude Code (Fable, Arbeits-Mac) · M0.8 Grafikweg entschieden** · Philipp hat den Durchstich auf MacBook Pro und S23 Ultra angesehen: Ebenen laufen flüssig und gefallen, die Bildfolge ruckelt. Entschieden: Ebenen im Browser verformt, gezeichneter Mund, Ausdrucks-Baukasten, Charakter im Verhalten. Roadmap (M2.3, Phase 3) und Konzept angepasst · offen: iPhone-Test, `CLAUDE.md`; weiter mit M0.6
- **2026-12-15 · Claude Code (Fable, Arbeits-Mac) · M0.8 Nachbesserung nach unabhängiger Prüfung** · Nur noch ein Finger greift, Bedienleiste und Bühne bleiben gleich (auch nach dem Hüpfer und bei Klicks während des Ladens), Shader mit hoher Genauigkeit für Android, Messwerte im neuen Layout neu erhoben und genauer beschrieben, überholte Einträge im Entscheidungslog markiert · offen: Philipps Urteil
- **2026-12-15 · Claude Code (Fable, Arbeits-Mac) · M0.8 Grafik-Durchstich** · `blender/durchstich.py` rendert Ebenen und eine Vergleichs-Bildfolge; Prototyp in `src/spike/` (Verformung und Animationen als reine Funktionen mit 19 Tests, WebGL-Darstellung, Bedienleiste) unter `/?durchstich`, vollflächig auf Handy und Desktop; App-Shell auf dem Handy ebenfalls vollflächig (Philipps Vorgabe); im Browser automatisch durchgeklickt, Messwerte siehe oben; `entwurf_testrender04.py` sprachunabhängig gemacht · offen: Philipp prüft auf iPhone und Android und entscheidet den Grafikweg
- **2026-12-15 · Claude Code (Fable, Arbeits-Mac) · Überprüfung der Entscheidungen** · Alle bisherigen Entscheidungen hinterfragt und mit Philipp neu abgestimmt; 13 Einträge in `docs/entscheidungen.md`, Konzept und Roadmap angepasst (neu: M0.8, M1.13, M2.13, M2.14, M3.9, M4.7; M0.6 neu geschnitten); `package-lock.json` nachgezogen · offen: M0.8 Grafik-Durchstich
- **2026-12-15 · Claude Chat (verbundener Ordner auf cachy) · M0.5 erledigt** · Push mit Workflow-Berechtigung durch (GitHub CLI, Token-Scope `workflow`), erster Lauf der Action „Prüfung“ grün · weiter mit M0.6
- **2026-12-15 · Claude Chat (verbundener Ordner auf cachy) · M0.5 Einrichtung** · `npm install` richtet Git-Hook und Playwright-Chromium automatisch ein (`tools/setup.ts`, `prepare`), `.npmrc` mit `engine-strict`, README mit Einrichtungsschritten · offen: Push mit Workflow-Berechtigung, erster CI-Lauf
- **2026-12-15 · Claude Chat (verbundener Ordner auf cachy) · M0.5** · Doku-Wächter (`tools/doc-guard.ts`, Regel mit 7 Tests), Git-Hook unter `.githooks/` (`npm run hooks:install`), GitHub Action `.github/workflows/check.yml` mit `actions/checkout@v7` und `actions/setup-node@v7` (Node aus `.nvmrc`); 26 Tests grün · offen: erster CI-Lauf auf GitHub
- **2026-12-15 · Claude Chat (verbundener Ordner auf cachy) · M0.4 erledigt** · Live geprüft: HTTPS, Seite lädt, `X-Robots-Tag` auf `/` und `/robots.txt`, `robots.txt` sperrt alles, 404 für unbekannte Pfade; Firewall von Philipp gesetzt; `curl` bekommt 429 (Challenge) · offen: M0.5
- **2026-12-15 · Claude Chat (verbundener Ordner auf cachy) · M0.4 begonnen** · `robots.txt`, `X-Robots-Tag` in `vercel.json`, `engines.node` auf `26.x` (Vercel-Vorgabe); Vercel-Projekt `mochipo` angelegt und mit GitHub verbunden, Domain `mochipo.tavra.de` verifiziert, Vorschauen geschützt · offen: Firewall (Philipp, Dashboard), erstes Deployment und Live-Prüfung
- **2026-12-15 · Claude Chat (verbundener Ordner auf cachy) · M0.3 erledigt** · i18n-System mit Typprüfung von Schlüsseln und Parametern, Mehrzahl, `fmt`, Sprach-Signal; `check:i18n` in `npm run check`; App nutzt `t()` für Titel und Szenen-Label; 19 Tests grün, Build grün · offen: Push durch Philipp, dann M0.4
- **2026-12-15 · Claude Chat (claude.ai) · M0.2 erledigt** · Grundgerüst angelegt, `npm run check` und `npm run build` grün, Darstellung mobil und Desktop per Screenshot geprüft (Szene 9:16) · offen: M0.3
- **2026-12-15 · Claude Chat (claude.ai) · Entscheidungen zum Stack** · Preact + Signals, npm, Biome entschieden; nur Claude arbeitet am Projekt, nie parallel → `CLAUDE.md` ist die einzige Regeldatei, `AGENTS.md` entfernt · offen: M0.6, M0.7
- **2026-12-15 · Claude Chat (claude.ai) · M0.1 abgeschlossen** · Repository öffentlich angelegt (Philipp), erster Commit gepusht · offen: Framework-, Paketmanager- und Linter-Entscheidung für M0.2
- **2026-12-15 · Claude Chat (claude.ai) · Planung + M0.1** · Idee, Design-Runden 1–2, Blender-Testrender 01–04, Name Mochipo, Konzept, Entscheidungen und ausführliche Roadmap erarbeitet; `CLAUDE.md`, `README.md` und `docs/` geschrieben · offen: Repository anlegen und pushen
