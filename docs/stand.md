# Stand des Projekts

> Diese Datei wird in **jeder** Arbeitssitzung aktualisiert (siehe `CLAUDE.md`). Wer neu einsteigt, liest sie direkt nach `CLAUDE.md`. Sie beschreibt, was heute gilt und was offen ist; der Verlauf steht in der Git-Historie.

## Aktueller Stand

- **Phase:** 4 · Testwoche, **sie läuft** (P4). M4.1 „Geräusche“, M4.2 „Barrierearmut“, M4.3 „Großes Aufräumen vor der Testwoche“ und M4.4 „Doku entdoppeln“ sind erledigt, alle Punkte „Vorher“ unter P4 auch. Die Familie spielt mit echten Spielständen, jeder Push geht sofort an sie. Phase 0 bis 3 sind abgenommen.
- **Was fertig ist:** Ein ganzes Leben vom Ei bis zum Abschied ist spielbar, offline und installierbar, live unter https://mochipo.tavra.de: vier Orte (je hell und dunkel, die Wiese mit Morgenrot und Abendrot), vier Bedürfnis-Blasen, Füttern, Baden, ins Bett bringen, Ball, die Spiele „Blüten fangen“, „Verstecken“, „Seifenblasen“, „Rezept“ und das Spiegelspiel, Kunststücke mit Kür des Tages, Wünsche, Einfälle, Ereignisse, Fundstücke. Erziehung, Gewicht und Vorlieben bestimmen die Form (23 Formen samt Ei aus Blender); große Momente mit Musik, Klang aus Web Audio, das Nötigste an Barrierearmut, einmaliger Hinweis aufs Installieren. Dazu Lebenslauf-Simulator, End-to-End-Test, Sicherheits-Header und Bot-Sperre.
- **Offen bei Philipp:**
  - unter P4: Ende von „Blüten fangen“ (Annahme: spätestens nach 45 Sekunden)
  - in M5.1: Sperrfrist der Pause; die übrigen offenen Fragen unten eilen nicht
- **Leitlinien von Philipp** (Einzelheiten und Gründe im Entscheidungslog):
  - **Liebe zum Detail ist Kern des Spiels:** nichts „billig reingeworfen“; auch Einstellungen und Bedienung dürfen schick aussehen.
  - **Unterhalten statt Ertrag:** Wer drin ist, hat immer etwas zu tun und bekommt Abwechslung. Sammeln bleibt leicht, ohne Währung und Tausch – „sonst wird das noch zu einem Rollenspiel“.
  - **Fortschritt erkennbar:** Mochipo wächst von Stufe zu Stufe sichtbar, die Formen einer Stufe unterscheiden sich auf einen Blick, die Reifeform hebt sich ab. Grund: Fortschritt ist „ein Motivationsfaktor“.
  - **Nahtlos im Spiel:** Spiele, Schlüpfen, Entwicklung und Abschied gehen aus der Szene hervor und wirken nicht wie eigene Seiten.
  - **Belohnen statt bestrafen:** Oft öffnen wird belohnt, wer drin ist, hat etwas zu tun; Abwesenheit wird nicht bestraft.
  - **Emotionen erklären das Spiel:** Mochipo zeigt die Folgen jeder Handlung, ein Wiki ist nicht nötig. Der Tod bleibt für die, die es bewusst ignorieren; der Weg dahin soll unterhaltsam sein (etwa „beleidigt“).
  - **Hinterfragen statt festnageln:** Zu Beginn jeder Aufgabe sagt Claude, was am Plan fragwürdig wirkt („Macht das so Sinn? Macht es Spaß?“), und nennt Alternativen. Philipp entscheidet Einzelheiten, wenn sie anstehen und er das Ergebnis sehen kann, weil sich Balancing und Details bis Version 1 noch oft ändern.
- **Code:** Jeder Ordner unter `src/` sowie `blender/` und `tools/` hat eine `README.md` mit seinen Dateien, der Technik und ihren Stolperstellen; Architektur und Betrieb stehen in `README.md`.
  - `src/core/` Spielkern, rein (Regelversion 19; alle Zahlen in `balance.ts`; Hinweise zum Arbeiten am Kern in `src/core/README.md`)
  - `src/scene/` Szene in WebGL 2: Bühne, Figuren, Ausdruck, Effekte, Klang und Musik; Hintergründe als SVG in `src/scene/backdrops/`
  - `src/ui/` App: Hauptbildschirm `screens/Home.tsx`; Status, Gefährten und Einstellungen als Karten (`nav.ts`); Sitzung, Regie, Spiele, Wünsche, Essen, Baden usw. in `src/ui/game/`
  - `src/store/` Speicher (IndexedDB über `idb`), `src/sw/` Service Worker (gebaut als `/sw.js`), `src/i18n/` Texte (`de.ts` ist die Referenz)
  - `public/` Manifest, Icons, Schrift mit Lizenz, `robots.txt`, `figuren/` (Ausgabe der Pipeline); ohne README, weil alles ausgeliefert wird (siehe „Ordner“ in `README.md`)
  - `blender/` Grafik-Pipeline, `tools/` Simulator (`tools/lifesim/`), Hintergründe, Doku-Wächter, i18n-Prüfung, Einrichtung; `e2e/` End-to-End-Test
  - Den Stand des Entwurfs (Look, Abläufe, Klang, Bedienung) beschreibt `docs/design.md`.
- **Versionen:** Node 26.15.0, TypeScript 7.0.2, Vite 8.4.4, Preact 11.3.0, @preact/signals 2.12.0, idb 8.0.4, Biome 2.6.11, Vitest 5.1.2, Playwright 1.66.0, fake-indexeddb 6.2.9 (nur Tests).
- **Befehle:**
  - `npm run dev` – Spiel unter http://localhost:5173, im Zeitraffer unter `/?zeitraffer` (schnelle Uhr, eigene Datenbank; „Moment zeigen“ führt die großen Momente vor, ohne den Spielstand zu ändern)
  - `npm run build` · `npm run preview` (Build mit denselben Headern wie live) · `npm run format` · `npm run check:docs` (Doku-Wächter für den letzten Commit)
  - `npm run check` – Typen, Biome, i18n, Tests; vor jedem Commit grün
  - `npm run lifesim` – Simulator, schreibt `docs/balancing.md` (rund 25 s) · `npm run backdrops` – schreibt `src/scene/backdrops/`
  - `npm run e2e` – End-to-End-Test, zwei Leben, rund 15 bis 20 Minuten; anderer Startwert mit `MOCHIPO_SEED=7`. Nur, wenn Philipp ihn ansetzt (etwa beim Abschluss eines Meilensteins)
  - Einrichtung eines Klons: nur `npm install` (Git-Hook und Chromium für Playwright kommen automatisch)
- **Arbeitsort:** zwei Geräte.
  - Arbeits-Mac: `~/projects/mochipo`, Claude Code, Blender 5.3.1; Pushen geht.
  - CachyOS: `~/Projekte/mochipo`, Blender 5.3.1 (Arch-Paket); mit Claude Code direkt dort geht alles samt Pushen. `figuren.sh` braucht dort `cwebp` (Paket `libwebp-utils`, installiert Philipp selbst, weil sudo aus Claude Code nicht nach dem Passwort fragt).
  - Aus Claude Chat über einen verbundenen Ordner laufen Befehle in einer Linux-VM (Node 26 unter `~/.npm-global/bin`). **Pushen geht aus der VM nicht** – Claude committet, Philipp pusht. Dort und in Claudes Cloud-Umgebung lädt Playwright kein Chromium; `npm install` warnt nur.
- **Grafik:** Look festgelegt (Testrender 04). `blender/base.py` baut Grundfigur und Look nach; `sh blender/figuren.sh` rendert Figuren, Effekte und Gegenstände (`sh blender/figuren.sh baby egg` nur diese Figuren, `--nur-gegenstaende` keine Figur); Einzelheiten in `blender/README.md`.

## Nächste Schritte

1. **P4, Testwoche (läuft):** Rückmeldungen von Familie und Freunden sammeln in `docs/feedback.md`, die Prüfungen der Testwoche stehen als Checkboxen unter P4 in `docs/roadmap.md`.
2. Regeln ausprobieren im Zeitraffer. Zahlen nur in `src/core/balance.ts` ändern, danach `npm run lifesim` und den Unterschied in `docs/balancing.md` ansehen.

## Messwerte

### Performance (Stand 2026-12-19)

Arbeits-Mac, fertiger Build (`vite preview`), Playwright ohne Oberfläche, Zeitraffer mit frischem Ei. „Moment“ ist die Vorführung „Entwicklung“ samt Laden zweier Figuren. Gedrosselt ist nur die Rechenleistung, nicht der Grafikchip. Texturen gerechnet (Breite × Höhe × 4 Byte, mit Mipmaps × 4/3), nicht vom Gerät gemeldet. Gemessen noch mit Pixeldichte 3.

| Fall | Laden bis Mochipo | Ruhe: Bilder/s | Moment: Bilder/s (95 % / schlimmstes Bild) | Texturen Ruhe / Moment / danach |
| --- | --- | --- | --- | --- |
| Chromium, Pixel 7, ungedrosselt | 0,14 s | 60 | 60 (17 / 50 ms) | 15,5 / 21,7 / 15,5 MB |
| Chromium, Pixel 7, vierfach gedrosselt | 0,27 s | 60 | 58 (17 / 83 ms) | 15,5 / 21,7 / 15,5 MB |
| Chromium, Pixel 7, sechsfach gedrosselt | nicht erfasst | 60 | 50 (33 / 150 ms) | 15,5 / 21,7 / 15,5 MB |
| WebKit (Safari-Engine), iPhone 15 | 0,29 s | 60 | 60 (18 / 22 ms) | 15,5 / 21,7 / 15,5 MB |

Sechsfach gedrosselt ruckelt der Moment kurz, vermutlich beim Hochladen der neuen Figur; ob das auf echten Geräten auffällt, zeigt die Testwoche. Größter Posten in Ruhe ist das Bild der Grundausstattung der Gegenstände (1.024 × 1.792 px, rund 9,8 MB); die übrigen Bilder der Gegenstände lädt die Bühne bei Bedarf.

### Last in Ruhe (Stand 2026-12-20)

Anlass: Auf einem Galaxy A16 (90 Hz) lief das Spiel flüssig, aber Android reagierte zäh, solange es offen war. Mit der Entlastung „deutlich besser“, beim App-Drawer noch „wenig Lagging“ (Philipp, 2026-12-21); nächster Hebel wäre Pixeldichte 1,5. Arbeits-Mac, fertiger Build, Chromium ohne Oberfläche, 360 × 730 CSS-Pixel mit dreifacher Pixeldichte, 60 Hz, je zehn Sekunden. Gezählt: Bilder der Bühne, ihre Pixel, Paint-Ereignisse des Browsers. Den Grafikchip prüft die Abnahme am A16 (P4).

| Fall | Bilder der Bühne/s | Zeichenfläche | Megapixel/s | Paint/s |
| --- | --- | --- | --- | --- |
| Ei in Ruhe | 43 | 720 × 1.460 | 45 | 0 |
| Mochipo in Ruhe, Zimmer hell | 30 | 720 × 1.460 | 32 | 0 |
| Mochipo in Ruhe, Zimmer dunkel (Sterne in Stufen) | 30 | 720 × 1.460 | 32 | 15 |
| Finger zieht an Mochipo | 61 | 720 × 1.460 | 64 | 0 |

Zum Vergleich ohne diese Maßnahmen: in jedem Fall 62 Bilder/s auf 1.080 × 2.190 (146 Megapixel/s) und 263 bis 519 Paint/s; mit fließend funkelnden Sternen im dunklen Zimmer 108 Paint/s.

Was die Last senkt und warum:

- **Pixeldichte der Bühne höchstens 2** (`MAX_PIXEL_RATIO` in `stage.ts`): auf dem A16 44 % der Pixel, im Bildvergleich kaum zu sehen; fällt es am Gerät auf, ist es eine Zahl.
- **Volle Bildrate auch in Ruhe** (Philipp, 2026-12-21): Bis dahin zeichnete die Bühne in Ruhe nur 30 Bilder/s; das war beim Spielen störend ruckelig und ist wieder entfernt. Nachgemessen im Build (Chromium, Pixel 7 und iPhone 15, Ei in Ruhe): 60 Bilder/s, 0 Paint/s. Die Spalten oben zeigen noch den Stand mit 30 Bildern/s; mit voller Rate entspricht jede Zeile dem Fall „Finger zieht an Mochipo“.
- **Blasen schwappen nur kurz, wenn sich ihr Pegel ändert** (`.need-liquid` in `game.css`); endloses Schwappen kostete rund 250 Paint/s.
- **Verdeckte Hintergründe sind ganz ausgeblendet** (`visibility` in `scene.css`): Unsichtbar (`opacity: 0`) funkelten ihre Sterne weiter, und der Browser zeichnete in jedem Bild neu – rund 270 Paint/s, auch am hellen Tag.
- **Sterne funkeln in sechs Stufen** (`twinkle` in `tools/backdrops.ts`): Fließend zeichnet der Browser das Hintergrundbild die ganze Nacht in jedem Bild neu. Sichtbar ist es kaum; zurückzunehmen in einer Zeile.

### Simulation (Stand 2026-12-16)

CachyOS (Ryzen 7 7800X3D, Node 26.15.0, Vitest), Median aus sieben Läufen. **Zielwert: 8 Wochen am Stück unter 100 ms am Rechner**, gebraucht beim Öffnen nach langer Abwesenheit; auf einem Handy grob drei- bis fünfmal langsamer, dort nicht gemessen. Der Laufzeit-Test in `simulate.test.ts` prüft großzügig auf eine Sekunde.

| Fall | Einträge im Log | Dauer |
| --- | --- | --- |
| 8 Wochen fleißige Pflege in einem Rutsch (sieben Besuche am Tag, das Tier lebt bis zum Altersende) | 4.302 | 38 ms, mit Ereignissen 48 ms (ein Lauf) |

Abkürzungen: Nach dem Tod und in einer Pause springt die Uhr, statt jede Minute zu takten. Weitere Abkürzungen (etwa im Schlaf) erst, wenn ein echtes Handy zu langsam ist.

**Lebenslauf-Simulator:** 1.800 Leben (18 Profile × 100 Startwerte) und 3.360 halbe für die Vielfalt (84 Kinder × 40 Eier) in rund 25 Sekunden auf acht Kernen (Arbeits-Mac). Unterschiede unter rund zehn Prozentpunkten sind bei 100 Startwerten Rauschen. „Berufstätig“ und „Wochenendpause“ kommen planmäßig um 6:30, genau zur Aufwachzeit; ihr Ergebnis steht auf der Kante. Der Bot kommt manchmal in der Minute, in der Mochipo einschläft; dann lehnt der Kern Spielen oder Loben ab – gewollt, der Bericht zeigt es unter „Prüfung der Bots“.

## Offene Fragen an Philipp

- **Wann kommt die Rettung des Spielstands live?** (2026-12-29) Gebaut und lokal committet, noch nicht gepusht. Der betroffene Spieler hat die installierte App entfernt; sein Mochipo gibt es vielleicht nur noch in einem offenen Safari-Tab mit der alten Version (normaler Tab, die Meldung steht dauerhaft da). Diese Version übernimmt darum nicht auf Zuruf alter Apps, sondern erst, wenn Mochipo überall geschlossen ist. Bleibt die Meldung bei ihm auch mit der neuen Version, gibt der Browser wohl grundsätzlich keinen Speicher her: Einstellungen von Safari und freien Speicher ansehen.

### Sperrfrist der Pause (in M5.1)

Zwischen zwei Pausen (Urlaubs-Modus) gibt es keine Sperrfrist. Wer einmal am Tag streichelt und sonst pausiert, sammelt Tage mit Zuwendung ohne gelebte Zeit und ohne Pflegefehler (gemessen: 20 Tage bei 0 gelebten Minuten). Seit Mochipo ohne Besuch ruhiger ist, wird die Pause seltener nötig. Umgekehrt läuft das Leben nach 14 Tagen Pause unbeaufsichtigt weiter, und einschalten muss man sie selbst.

- (a) Sperrfrist zwischen zwei Pausen
- (b) Zuwendung nur je gelebtem Tag zählen
- (c) zusätzlich eine Pause, die nach langer Abwesenheit von selbst greift (passt zu „Belohnen statt bestrafen“)
- Keine Empfehlung festgelegt; mit den Erfahrungen der Testwoche entscheiden.

### Fingerabdruck der Bewegung: am Charakter oder am Mochipo?

Entscheidungslog: Jedes Mochipo bekommt einen Bewegungs-Fingerabdruck, damit sich zwei gleich erzogene nicht ganz gleichen. Im Code hängt er am Bewegungs-Charakter (`fingerprint(character.seed)` in `stage.ts`); zwei Mochipos mit demselben Charakter bewegen sich gleich und haben dieselbe Eigenheit der Stimme.

- (a) Startwert des Tiers einmischen; Bewegung und Stimme bestehender Mochipos ändern sich leicht. **Empfehlung**, weil der Grund der Entscheidung („man soll sich mit seinem Mochipo verbunden fühlen“) für das einzelne Mochipo gilt.
- (b) Entscheidungslog anpassen: Der Fingerabdruck gehört zum Charakter (so beschreibt es heute `docs/design.md`, „Charakter“).

### Kleinere Fragen aus dem Aufräumen

Keine eilt. Wo keine Empfehlung steht, ist keine festgelegt.

- **Snack beim Nachgeben zählt nicht für „Genießer“:** Gibt man beim Quengeln um einen Snack nach, wird die Vorliebe nicht gebucht. (a) so lassen – Nachgeben soll nicht auch noch eine Vorliebe prägen; (b) buchen wie jeden Snack (Regeländerung, neue Regelversion).
- **`PetState.dishes` wird nur geschrieben:** Der Kern zählt die gewählten Gerichte (`likes.ts`), nichts liest sie; laut `src/ui/game/meals.ts` sollen daraus später Lieblingsgerichte werden. (a) behalten; (b) streichen, bis es gebraucht wird (Migration).
- **Texte im Bericht des Simulators:** Die festen Texte aus `tools/lifesim/report.ts` enthalten noch Kürzel und Geschichte; ändern heißt `docs/balancing.md` neu erzeugen. Empfehlung: beim nächsten Lauf in M5.1 mit erledigen.
- **Sichtbarer Hinweis bei einer gescheiterten Szene?** Nach einem verlorenen Grafik-Kontext bleibt die Figur leer, bis der Browser ihn zurückgibt; scheitert das Laden einer Figur, meldet die Szene es nur in der Konsole. Soll ein Hinweis erscheinen (etwa „neu laden“), wie die Karte bei unlesbarem Spielstand (`BrokenCard.tsx`)?
- **Textknöpfe halbfett?** `.pill` in `src/ui/app.css` setzt `font-weight: 600`, das wirkt nie, weil `.shell button` mit `font: inherit` spezifischer ist. (a) wirksam machen; (b) Angabe streichen, Look bleibt.
- **Welche „Platzhalter“-Marken gelten noch?** Unter `src/` stehen rund 90 davon in 45 Dateien, viele längst abgenommen. Empfehlung: in M5.1 mit dem Balancing durchgehen.
- **Weitere Zahlen nach `balance.ts`?** Außerhalb stehen etwa `TIDY_SHARE` und `TIRED_EVERY_MS` (`src/ui/game/director.ts`), `FOREWARN_MINUTES` (`src/ui/game/moments.ts`) und die Schwellen des Beleidigtseins. Balancing oder Takt der Darstellung? Mit der Checkbox „Größen und Takte außerhalb von `balance.ts`“ in M5.1 klären.
- **`Look.scale` und `Look.hue` streichen?** Im Spiel immer 1 und 0 (`src/scene/looks.ts`). (a) streichen; (b) behalten für spätere Abwandlungen.
- **Schalter `--ohne-gegenstaende` für die Pipeline?** `figuren.sh` rendert Effekte und Gegenstände bei jedem Lauf mit; das kostet Zeit und erzeugt neue Dateinamen.
- **Doku-Wächter auch für `e2e/` und `public/`?** Heute verlangt er `docs/stand.md` nur bei Änderungen in `src/`, `blender/` und `tools/` (`tools/doc-guard-rule.ts`); neue Figuren in `public/` gehen ohne Doku durch.
- **Klang-Kleinigkeit beheben oder lassen?** Schnarchen über der Begrüßung (Beobachtungen).

## Merkliste für das Balancing (M5.1)

Philipp: Nichts davon wird auf Vorrat entschieden; jeder Punkt wird wieder gestellt, wenn das Balancing nach der Testwoche dran ist. Die Roadmap (M5.1) verweist hierher.

- **Loben schlägt Schimpfen:** Wer oft lobt, erreicht schnell volle Erziehung; das Quengeln verliert an Gewicht. Seit Loben einmal je Stunde und dreimal am Tag zählt, neu zu bewerten.
- **Morgenbesuch weckt** (`docs/konzept.md`, „Schlaf“): Ein Besuch in der letzten Stunde vor der Aufwachzeit könnte Mochipo wecken. Hängt mit dem echten Wecken zusammen (Checkbox in M5.1).
- **Feste Schlafenszeiten überhaupt?** Philipp: „Ich weiß noch gar nicht, ob wir die wollen.“ Seine Idee: Mochipo ist ruhiger, sobald man aus dem Spiel ist, dann braucht es vielleicht keine festen Zeiten. Teilweise umgesetzt (ins Bett bringen, ohne Besuch ruhiger); Schlafzeiten sind Daten je Stufe, `sleep: null` hieße „schläft nie“.
- **Abendspieler:** Das Kind schläft ab 20 Uhr, der Erwachsene ab 22 Uhr. Wer erst spät Zeit hat, findet ein schlafendes Mochipo. Denkbar: Schlafzeiten, die sich dem Spieler anpassen, oder Wecken mit einem Preis.
- **Nickerchen:** Es gibt keine (`docs/konzept.md`, „Schlaf“); offen, ob es welche braucht.
- **Der erste Tag ist der strengste:** Das Baby ist nach zwei Stunden leer. Philipp: Man beginnt ein neues Ei nicht kurz vor einem Schultag, am Anfang darf das Spiel Spielzeit am Stück erwarten; im Blick behalten, wie lange „am Anfang“ dauert. Einen geführten Anfang für das Baby gibt es nicht.
- **Schlüpfen ohne Besuch:** Das Baby schlüpft nach zehn Minuten auch, wenn niemand da ist, und wird dann hungrig. Gewollt?
- **Verdauung im Schlaf:** läuft weiter, Mochipo kann neben einem Häufchen aufwachen. Alternative: Sie ruht nachts.
- **Snack gegen Mahlzeit:** Der Snack bringt kein Häufchen und macht satt und froh; sein Preis sind Gewicht und Krankheit. Ob das reicht, zeigt die Testwoche.
- **Berufstätige:** Wer am Tag zehn Stunden nicht kann, sammelt leicht Fehler bei Hunger und Laune – das widerspräche „Belohnen statt bestrafen“. Stellschrauben: längere Fristen, Abbau in der Abwesenheit langsamer, Fehler erst über mehrere Tage. Aktuelle Zahlen in `docs/balancing.md`.

## Beobachtungen

_(Auffälligkeiten, die nicht zur aktuellen Aufgabe gehören – hier notieren statt nebenbei ändern. Erledigtes fliegt raus.)_

### Offen

- **Bild „leaf“ ist ungenutzt:** Seit dem Hütchenspiel fallen beim Verstecken keine Blätter mehr. Beim nächsten Rendern der Gegenstände aus `blender/gegenstaende.py` streichen.
- **Flecken nach dem Neuladen:** Gespeichert ist nur die Zahl der Flecken, nicht welche. Nach dem Neuladen füllt die Bühne die Plätze von vorn: Ein eben weggewaschenes Gras kann wiederkommen, dafür fehlt der Krümel. Beheben hieße, die Plätze im Spielstand zu speichern (neues Feld, neue Regelversion).
- **Fleck antippen während „Seifenblasen“:** `washSpot` (`src/ui/game/bath.ts`) prüft nicht, ob gerade ein Spiel läuft; ein Tipp auf einen Fleck wäscht ihn dann.
- **Jede Spielrunde macht zu 33 % einen Fleck, auch „Seifenblasen“ im Bad** (Philipp): `balance.dirt.perGame` gilt für jedes Spiel. Dass ausgerechnet das Spiel im Bad schmutzig macht, wirkt unlogisch.
- **Andenken ähneln den Flecken** (Philipp): Andenken wie Keks und Kleeblatt sitzen wie die Flecken auf dem Körper und werden nirgends erklärt; ein Kind kann sie für Schmutz halten, der nicht abgeht.
- **Glühwürmchen der dunklen Wiese:** Sie wandern fließend (SMIL in `meadow-dark.svg`), der Browser zeichnet das Hintergrundbild in jedem Bild neu. In Stufen sähe es ruckelig aus; billiger ginge es nur als eigene kleine Elemente über dem Bild.
- **Klang und Bedienung:** Schläft Mochipo, verdeckt das Schnarchen in rund einem Viertel der Fälle das Murmeln der Begrüßung. Friert die Seite kurz nach der Ankunft ein, können zwei Begrüßungen nacheinander laufen (gelesen). Wer Enter gedrückt hält, streichelt mit jedem Wiederholen der Taste; `pet` der Bühne ist ohne Welle.
- **Musik und Bild auf zwei Uhren:** Der Aufbau eines großen Moments ist auf der Audio-Uhr vorgeplant, der Akkord kommt aus der Bildschleife; unter 20 Bildern je Sekunde oder im verdeckten Tab endet der Aufbau vor dem Höhepunkt. `audio.ts` selbst ist ungetestet (Verwerfen in `play`, `hush`, Lautstärke, Freigabe).
- **Installationshinweis:** Im Querformat und bei 320 px Breite verdeckt die Karte das Ei weitgehend (Philipp, 2026-12-21: passt so). Antwortet ein Fenster, zeigt ein zweites, schon offenes sie weiter. Die Abläufe im Hook sind nur im Browser nachgestellt, nicht in Vitest; der End-to-End-Test sieht die Karte nie (Desktop-Kennung).
- **Karten auf dem Hauptbildschirm** (Erinnerungskarte, „Neu anfangen“; Klasse `farewell`) messen ihre Breite an der Spalte. In einem niedrigen Fenster (kleines iPhone mit den Leisten von Safari, 375 × 553) wird die Karte dadurch hoch. Der Installationshinweis misst sich am Fenster.
- **Querformat auf dem Handy:** Die Karten verdecken den Hauptbildschirm fast ganz.
- **Challenge nur bei Bildern:** Bekämen nur Bilder eine Challenge und die Seite nicht, löscht der Worker den Merker nach dem nächsten echten Seitenaufruf, die Drosselung auf eine Meldung je Stunde beginnt neu, und die App lädt bei jedem Wegsehen neu (`noteChallenge`, `pageAfterChallenge` in `src/sw/worker.ts`). Heute ausgeschlossen, weil die Regel „Bypass assets“ `/figuren/` ausnimmt.

### Wissenswert

- **End-to-End-Test:** Schlüpfen und Abschied spielen erst, wenn ihre Bilder geladen sind; der Test wartet dort in echter Zeit (`until` in `e2e/spieler.ts`). Der Spieler sieht wie ein Handy erst weg und wartet, bis `seen` im Speicher steht (`leave`); sonst gilt jedes Öffnen als erstes, und es gibt keine Begrüßung. Ereignisse prüft der Test nicht ausdrücklich.
- **Prüfen im Browser:** Hilfsskripte liegen nie im Repo, auch nicht kurz (eines geriet einmal über `git add -A` in einen Commit); ein Ordner außerhalb mit einem Verweis `node_modules` auf das Repo genügt. WebKit einmal mit `npx playwright install webkit` holen; auf CachyOS läuft es nur im Docker-Image `mcr.microsoft.com/playwright:v<Version>-noble`. Ein Bildschirmfoto mit Playwright fügt in WebKit selbst einen Inline-Stil ein; dieser CSP-Verstoß kommt nicht von der App.

## Sitzungsprotokoll

Neueste Einträge oben. Format: Datum · Werkzeug/Gerät · Aufgabe · Ergebnis · offen. Ältere Einträge stehen in der Git-Historie.

- **2026-12-29 · Claude Code (Opus, Arbeits-Mac) · Außer der Reihe (Philipp): Ein Update lädt ungespeicherte Tabs der alten Version nicht neu** · Der Worker übernimmt nur noch, wenn die App verspricht, dass alles gespeichert ist (`saved`). Im Browser (Chromium) mit der Live-Version und dieser geprüft: Der ungespeicherte Tab bleibt stehen, ohne den Schutz lädt er neu; nach dem Schließen kommt die neue Version, spätere Updates kommen wieder beim Wegsehen. Nicht in Safari geprüft · offen: Push
- **2026-12-29 · Claude Code (Opus, Arbeits-Mac) · Außer der Reihe (Philipp): Spielstand übersteht einen Ausfall des Speichers** · Beim Start mehrere Versuche, danach eine Karte statt eines neuen Eis; nach gescheitertem Speichern neu verbinden, abgleichen und nachholen; ein ungespeichertes Spiel lädt für ein Update nicht mehr still neu. Von einem Subagent zweimal gegengeprüft, zehn Lücken behoben. Ausfall beim Start und mitten im Spiel im Test und im Browser (Chromium, 390 und 320 px) nachgestellt, nicht auf einem iPhone · offen: Push erst nach Philipps Zeichen; ob es das Problem beim Spieler war, zeigt sich erst dort
- **2026-12-29 · Claude Code (Opus, Arbeits-Mac) · Außer der Reihe (Philipp): Statuskarte zeigt, was Mochipo gerade besonders mag** · Neue Zeile mit der stärksten Vorliebe, bei Gleichstand zwei (`favouritesOf` in `status.ts`, Schwellen der Formwahl). Die Zeilen der Karte sind flacher, damit sie kaum wächst; im Browser auf 390 × 750 und 320 × 553 angesehen, nicht am Gerät. Dazu den Verlust eines Spielstands auf dem iPhone untersucht und im Test nachgestellt · noch nicht gepusht (Offene Fragen)

- **2026-12-28 · Claude Code (Opus, Arbeits-Mac) · Außer der Reihe (Philipp): Dasselbe Kind, neues Ei, anderes Mochipo** · Im Simulator bekam dasselbe Kind bei jedem zweiten Ei wieder denselben Erwachsenen, und Streicheln zählte nur einmal je Stunde. Regelversion 19: Jedes Ei hat eine Begabung (`temperament.gift`), deutliche Erziehung tritt beim Erwachsenen gegen die Vorlieben an (`upbringingWeight`), mehrfaches Streicheln macht verschmust (`strokeMore`), Kuchen prägt schwächer, das Herz verlangt einen Anteil am Kuscheln. War die Begabung der Grund für die Form, sagt es die Einblendung (`giftReason`, `PetState.formGift`). Der Simulator misst die Vielfalt (`tools/lifesim/variety.ts`), hat das Profil „Streichelt viel“ und läuft auf mehreren Kernen. Ergebnis: dasselbe Kind wieder gleich 21 bis 25 %, wer viel streichelt 47 %; strenge statt lascher Erziehung ändert 37 bis 52 % der Erwachsenen. Laufenden Mochipos wird das Streicheln aus dem Log angerechnet, und sie bekommen ihre Begabung, solange die Erwachsenenform offen ist. Ein frischer Subagent prüfte; behoben: Ohne Begabung wären laufende Mochipos meist brav geworden, mittlere Erziehung zählte schon als brav oder frech, Begründungen passten nicht zum Spielen. Geschwister vergleicht der Bericht jetzt mit je eigenem Ei. Nicht im Browser und nicht am Gerät angesehen, der End-to-End-Test lief nicht · offen: Hinweis im Spiel, was Mochipo prägt (Offene Fragen); ob es in der Familie bunter wird (P4)

- **2026-12-28 · Claude Code (Opus, Arbeits-Mac) · Außer der Reihe (Philipp): Jeder hat denselben Jugendlichen** · Der Ball zählte je vier Treffer wie ein ganzes Spiel auf „flink“, ohne Grenze; so wurde fast jedes Mochipo `teen-wild`. Jetzt prägt er nur schwach und höchstens einmal je Stunde (`likes.little`, `likes.toyEveryMinutes`, `PetState.lastToyLikeAt`, Regelversion 18). Die Bots wählten erst eine Vorliebe und verdeckten den Fehler; sie greifen jetzt zu dem, was daliegt, und tippen nebenbei den Ball an. Im Simulator liegt `teen-wild` in den Alltagsprofilen bei höchstens 31 %, jeder Liebling führt meist zu seiner Form. Ein frischer Subagent prüfte: Laufende Mochipos hätten die alten Ballpunkte noch tagelang mitgeschleppt. Beim Wechsel auf Version 18 rechnet der Kern sie jetzt aus dem Log heraus (`withFaintBall` in `simulate.ts`); nachgerechnet entwickeln sie sich danach wie von Anfang an nach den neuen Regeln. Wer schon jugendlich ist, behält seine Form bis zum Erwachsenwerden. Die Begründungen der flinken Formen nennen jetzt „Blüten fangen“ statt Toben und Ball. Der neue Test dazu rechnet nur bis zur Jugend (`days` in `live`), sonst war er der CI zu langsam. Der End-to-End-Test lief nicht · offen: ob es in der Familie wirklich bunter wird (P4); wer fast nur Ball spielt und streichelt, wird jetzt verschmust (M5.1)

- **2026-12-28 · Claude Code (Opus, Arbeits-Mac) · Außer der Reihe (Philipp): Kür des Tages und Spiegelspiel** · War auf der Turnmatte alles gelernt, zeigte sie nur noch ein Kunststück, ohne jede Wirkung. Jetzt gibt es dann jeden Tag eine andere Kür, die von Schritt zu Schritt schneller wird (`Pet.recitalDay`). Im Bad startet der gemalte Spiegel für Erwachsene ein neues Spiel: Gesichter an Augen und Mund nachstellen, nach einem Sieg ein eigenes erfinden. Regelversion 17 wegen des neuen Eintrags im Katalog; der Simulator weicht leicht ab, weil seine Bots als Erwachsene ein Spiel mehr zur Wahl haben. Ein frischer Subagent prüfte, alle Befunde behoben: Solange Mochipo im Spiegelspiel ein Gesicht hält, ruhen Stimmung und andere Reaktionen (`pose` in `director.ts`); feuchte Augen kullern Tränen (`weep`); die Kür zählt für den Tag, an dem sie begann. Beide Spiele im Browser mit einem Skript durchgespielt (390, 320 und 1.280 px breit), Zeiten der Kür nachgemessen; nicht am Gerät, der End-to-End-Test lief nicht · offen: Schwierigkeit beider Spiele (M5.1)

- **2026-12-22 · Claude Code (Opus, Arbeits-Mac) · Regeln für Stores und öffentliche Spiele nachgelesen** · Ergebnis in `docs/konzept.md` („Spätere Versionen“) und `docs/entscheidungen.md`; Text „Info und Datenschutz“ in den Einstellungen ergänzt, der Absatz zu den Rechten danach gekürzt, Wortlaut von Philipp freigegeben · offen: wann die Übersetzungen kommen; Vercels Vertrag zur Auftragsverarbeitung im Hobby-Tarif

- **2026-12-22 · Claude Code (Opus, Arbeits-Mac) · Außer der Reihe (Philipp): Spiele anspruchsvoller, mehr Leben im Zimmer, Himmel nach Uhrzeit** · „Blüten fangen“ wird immer schneller, mit Schüben, goldenen Blüten und drei Herzen; „Verstecken“ ist ein Hütchenspiel mit tauschenden Büschen; bei „Seifenblasen“ ergeben drei schnelle Treffer eine große Blase. Das Können ist je Mochipo gespeichert (`Pet.skills`, ohne neue Regelversion). Einfälle: weiter herumhüpfen, hinter der Lampe hervorlugen, auf der Turnmatte dösen; die Ruhe bis zum Dösen läuft jetzt über eigene Einfälle hinweg, vorher kam es fast nie dazu. Wiese mit Morgenrot und Abendrot. Schwierigkeit mit Spielermodellen gerechnet und im Browser durchgespielt, nicht am Gerät. Ein frischer Subagent prüfte, Befunde behoben: Eine Entwicklung bricht jetzt alle Spiele und Einfälle ab, Drehen des Handys das Verstecken; der Fokusrahmen verrät den Busch nicht mehr; Vorlesehilfen sagen nur verlorene Herzen und den Sieg an. Mit dem Screenreader allein bleibt „Verstecken“ Raten. End-to-End-Test auf dem fertigen Stand grün (beide Leben; die Spiele selbst spielt er nicht) · Von Philipp zum Pushen freigegeben · offen: Ende von „Blüten fangen“ nach 45 Sekunden

- **2026-12-22 · Claude Code (Opus, Arbeits-Mac) · Außer der Reihe (Philipp): Mochipo kleiner, Versteckspiel** · Alle Formen auf rund 78 % (`FIGURE_SCALE`), Gegenstände auf rund 90 %, Büsche rund ein Fünftel größer als vorher; im Versteck macht sich Mochipo klein (`setDucked`) und hat keine Einfälle, beim Finden verschwinden alle Büsche. Schwerkraft, Wurf und Fangradius angepasst, damit sich Bälle und Blüten wie vorher anfühlen. Im Bildvergleich auf Handybreite alle 47 Formen und Blättchen geprüft, im breiten Fenster die neun ausladendsten, auch rundlich: Von Mochipo ist hinter dem Busch nichts zu sehen. Ein frischer Subagent fand Verräter und mitzuziehende Maße, alles behoben: Funkeln und Schatten im Versteck, Tipps zählen für den nächsten Busch, eine Entwicklung bricht das Verstecken ab, Schale, Stups, Ballklang, Tipp-Schwelle und Wandbrett. Dazu drei Vorschläge gebaut: Mochipo sträubt sich beim Baden schon bei der ersten Berührung, das Wandbrett hängt unter dem Bild statt darüber, der erste Laut des Babys kommt immer. Verworfen: „Blüten fangen“ und das Baden leichter machen, Andenken antippbar, Hinweis beim Verstecken. `docs/feedback.md` angelegt · Von Philipp freigegeben · offen: Schwierigkeit der Spiele (M5.1)

- **2026-12-21 · Claude Code (Opus, Arbeits-Mac) · P4 vorbereiten: Abgleich und Service Worker** · Abgleich durch einen frischen Subagenten: Nachgetragen sind die Bestätigung zum abgebrochenen Einfall (P4), Prüfungen der Testwoche (Schärfe, große Momente, Ton am iPhone, Blasen), in M5.1 die Bewertung der Blasen und eine Sammel-Checkbox für die übrigen Beobachtungen, in M5.3 Ei-Übersicht und Öffnen nach langer Abwesenheit. Service Worker nach einer Challenge lokal mit einem Proxy nachgestellt: Er hilft sich selbst, auch wenn während der Challenge eine neue Version kommt · Danach bestätigt Philipp: Nach einem abgebrochenen Einfall hüpft Mochipo überall in die Mitte. Alle Punkte „Vorher“ unter P4 sind erledigt · offen: die Testwoche
- **2026-12-21 · Claude Code (Opus, Arbeits-Mac) · P4 vorbereiten: Sperre beim Baden, Firewall, Installationshinweis** · Philipp: Sperre nach dem Nachgeben beim Baden 5 statt 30 Minuten (Regelversion 16, Simulator neu gerechnet, Unterschiede im Rauschen). Die Firewall-Regel „Bypass assets“ nennt `/fonts/` nicht; Philipp trägt es ein. Karten des Installationshinweises als Bildschirmfotos gezeigt (iPhone, Android, 320 px) · Danach: Philipp hat `/fonts/` in der Firewall eingetragen; die Karten passen ihm, auch auf 320 px · offen: Abgleich vor P4, Service Worker nach einer Challenge live
- **2026-12-21 · Claude Code (Opus, Arbeits-Mac) · M4.4 Doku entdoppeln** · Jede Tatsache an einer Stelle: Konzept nur noch Regeln (38 statt 67 KB), Animationen, Screens und Begrüßung im Design, Technik in den READMEs (Architektur und Betrieb in `README.md`, Format der Ebenen in `src/scene/`, Datenmodell in `src/store/`, Texte in `src/i18n/`, Hinweise für den Kern in `src/core/`), `docs/i18n.md` und `docs/bilder/` entfallen, „Auf später gelegt“ entfällt zugunsten von Roadmap und „Spätere Versionen“, `CLAUDE.md` angepasst. Ein frischer Subagent hat alt gegen neu abgeglichen; eine verlorene Tatsache und zwei Verweise behoben · offen: P4; Ei-Übersicht beim nächsten Rendern ansehen
- **2026-12-21 · Claude Code (Opus, Arbeits-Mac) · Rückmeldung zum Aufräumen: volle Bildrate, Leisten auf Android** · Philipp: 30 Bilder/s in Ruhe sind beim Spielen störend ruckelig, auf dem A16 ist Android schon deutlich flüssiger, nur der App-Drawer hakt noch leicht. Bei einem Freund (installiert, drei Knöpfe) verdecken die Leisten das Spiel. Gebaut: Der ruhige Takt (`pace.ts`) ist samt allem, was nur ihm diente, entfernt, im Build 60 Bilder/s und 0 Paint/s in Ruhe. `viewport-fit=cover` setzt nur noch `src/ui/edges.ts` auf iPhone und iPad. Neue Aufgabe M4.4 „Doku entdoppeln“ mit Änderungen an `CLAUDE.md` · offen: M4.4; Leisten am Gerät des Freundes ungeprüft
- **2026-12-21 · Claude Code (Opus, Arbeits-Mac) · M4.3 abgeschlossen: Doku verdichtet, Prüfung des Aufräumens** · Zwei frische Subagenten haben die beiden großen Aufräum-Commits geprüft. Kern bis Blender: keine Verhaltensänderung (alter und neuer Kern nebeneinander über 460 Zufallsleben, rund 7,5 Millionen Vergleiche, null Abweichungen; alte Spielstände ebenso). Bühne und Oberfläche: ein Fehler – die Zeilen über Mochipo (neue Form, „Mochipo wird alt“, Fund, Begrüßung) blieben nach Ablauf unsichtbar für Vorlesehilfen stehen; jetzt entfernt sich jede Zeile nach ihrer Zeit selbst (`Callout` in `src/ui/game/Callouts.tsx`), im Build nachgeprüft. Dazu `migrate` reicht einen vollständigen Zustand unverändert durch, alte Weiterleitungen im Kern entfernt. Doku verdichtet: `stand.md` von 409 auf 36 KB, Entscheidungslog nach Themen mit allen gültigen Entscheidungen samt Gründen (116 auf 65 KB), Roadmap von 112 auf 21 KB, Konzept und Design ohne Verlauf und gegen den Code geprüft; 21 Bilder in `docs/bilder/`, die kein Dokument mehr nennt, entfernt. End-to-End-Test grün: 2 von 2 in 14,9 Minuten, gepflegtes Leben 42 Tage über Wirbelwind, Strubbelkopf und Tobekatze bis zum Senior, 215 Besuche, keine Pflege ohne Wirkung. Bekannt, nicht geändert: Scheitert die erste Figur beim Start, steht der Fehler zweimal in der Konsole · offen: P4
- **2026-12-20 · Claude Code (Opus, Arbeits-Mac) · M4.3, Schritt 3: Bühne und Oberfläche aufgeräumt** · Reine Teile der Bühne in eigene Module mit Tests, der ruhige Takt ist eine getestete reine Funktion (`lively` in `pace.ts`); `Home.tsx` halbiert, gemeinsames Gerüst der Spiele (`rounds.ts`), Zeitgeber räumen sich auf (`timers.ts`). Behoben: versteckte Figur ließ sich antippen, abgebrochener Einfall blieb an der Seite stehen, Freude über einen erfüllten Wunsch fiel aus. Bühne Pixel für Pixel gleich, 1192 Tests grün, Simulator unverändert. · offen: Doku verdichten, Prüfung durch frische Subagenten, End-to-End-Test
- **2026-12-20 · Claude Code (Fable, dann Opus, Arbeits-Mac) · M4.3, Schritt 2: Kern, Simulator, Klang, Speicher, Worker, Werkzeuge, E2E, Blender aufgeräumt** · Ohne Spielverhalten, Bilder, Klang oder Spielstände zu ändern (Simulator-Bericht gleich, Laute vorher und nachher gerendert). Neu im Kern: `catalog-check.ts`, `math.ts`, Auskünfte in `state.ts`, Ortstag-Helfer in `time.ts`; der Simulator nutzt den Kern statt Nachbauten. Die Pipeline heißt `blender/figuren.sh` und kennt `--nur-gegenstaende`. · offen: Entscheidungen unter „Offene Fragen“
- **2026-12-20 · Claude Code (Fable, Prüfung mit Opus, Arbeits-Mac) · Außer der Reihe (Philipp): Flecken gehen nicht weg** · Der Fortschritt beim Schrubben bleibt beim Absetzen erhalten, der Fleck verblasst sichtbar, gemeint ist immer der Fleck am Schwamm. Antippen eines Flecks im Bad wäscht ihn. In der Sperre nach dem Nachgeben schiebt Mochipo den Schwamm weg und schmollt; ohne Fleck glänzt es nur. Kernregeln unverändert, im Build mit Touch-Eingaben nachgestellt und von einem frischen Subagenten geprüft. · offen: Dauer der Sperre; Philipps Beobachtungen zu „Seifenblasen“ und Andenken
- **2026-12-20 · Claude Code (Fable, Prüfung mit Opus, Arbeits-Mac) · Außer der Reihe (Philipp): Spiel lastet schwache Handys aus** · In Ruhe 30 statt 62 Bilder/s und 0 statt 518 Paint/s (Messwerte „Last in Ruhe“). Gebaut: Pixeldichte höchstens 2, ruhiger Takt gegen einen festen Plan, Blasen schwappen nur beim Wechsel. Dazu gefunden: Die verdeckten dunklen Hintergründe funkelten unsichtbar weiter. Ein frischer Subagent hat nachgemessen. · offen: Abnahme auf dem A16, fröhliches Hüpfen; Glühwürmchen
- **2026-12-20 · Claude Code (Fable, Arbeits-Mac) · M4.3, Schritt 1: Werkbank entfernt** · `src/spike/`, `?durchstich` und ihre Texte sind weg, mit ihnen, was nur sie nutzte (Messwerte der Bühne, Klangbilder außer „Rein“, Musik Glocken und Harfe, zwei Vogelrufe).
