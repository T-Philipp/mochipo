# Stand des Projekts

> Diese Datei wird in **jeder** Arbeitssitzung aktualisiert (siehe `CLAUDE.md`). Wer neu einsteigt, liest sie direkt nach `CLAUDE.md`. Sie beschreibt, was heute gilt und was offen ist; der Verlauf steht in der Git-Historie.

## Aktueller Stand

- **Phase:** 4 · Testwoche. M4.1 „Geräusche“, M4.2 „Barrierearmut“ und M4.3 „Großes Aufräumen vor der Testwoche“ sind erledigt. Als Nächstes, wie mit Philipp abgestimmt: volle Bildrate und Leisten auf Android (Punkte „Vorher“ unter P4), dann M4.4 „Doku entdoppeln“, dann der Prüfpunkt P4, die Testwoche mit der Familie. Phase 0 bis 3 sind abgenommen.
- **Was fertig ist:** Ein ganzes Leben vom Ei bis zum Abschied ist spielbar, offline und installierbar, live unter https://mochipo.tavra.de: vier Orte (je hell und dunkel), vier Bedürfnis-Blasen, Füttern, Baden, ins Bett bringen, Ball, die Spiele „Blüten fangen“, „Verstecken“, „Seifenblasen“ und „Rezept“, Kunststücke, Wünsche, Einfälle, Ereignisse, Fundstücke. Erziehung, Gewicht und Vorlieben bestimmen die Form (23 Formen samt Ei aus Blender); große Momente mit Musik, Klang aus Web Audio, das Nötigste an Barrierearmut, einmaliger Hinweis aufs Installieren. Dazu Lebenslauf-Simulator, End-to-End-Test, Sicherheits-Header und Bot-Sperre.
- **Offen bei Philipp:**
  - bestätigen: Bricht ein Einfall ab (ein Spiel startet, eine Karte öffnet sich), hüpft Mochipo zurück in die Mitte – auch im Bad und in der Küche
  - vor P4 entscheiden: Dauer der Sperre beim Baden nach dem Nachgeben (offene Frage unten)
  - vor P4 ansehen: die Karten des Installationshinweises (im Zeitraffer unter „Moment zeigen“), ob „Teilen“ in Safari direkt zu sehen ist
  - vor P4 im Vercel-Dashboard nachsehen: ob die Firewall-Regel „Bypass“ auch `/fonts/` umfasst (Wissenswert, Vercel)
  - in M5.1: Sperrfrist der Pause; die übrigen offenen Fragen unten eilen nicht
- **Leitlinien von Philipp** (Einzelheiten und Gründe im Entscheidungslog):
  - **Liebe zum Detail ist Kern des Spiels:** nichts „billig reingeworfen“; auch Einstellungen und Bedienung dürfen schick aussehen.
  - **Unterhalten statt Ertrag:** Wer drin ist, hat immer etwas zu tun und bekommt Abwechslung. Sammeln bleibt leicht, ohne Währung und Tausch – „sonst wird das noch zu einem Rollenspiel“.
  - **Fortschritt erkennbar:** Mochipo wächst von Stufe zu Stufe sichtbar, die Formen einer Stufe unterscheiden sich auf einen Blick, die Reifeform hebt sich ab. Grund: Fortschritt ist „ein Motivationsfaktor“.
  - **Nahtlos im Spiel:** Spiele, Schlüpfen, Entwicklung und Abschied gehen aus der Szene hervor und wirken nicht wie eigene Seiten.
  - **Belohnen statt bestrafen:** Oft öffnen wird belohnt, wer drin ist, hat etwas zu tun; Abwesenheit wird nicht bestraft.
  - **Emotionen erklären das Spiel:** Mochipo zeigt die Folgen jeder Handlung, ein Wiki ist nicht nötig. Der Tod bleibt für die, die es bewusst ignorieren; der Weg dahin soll unterhaltsam sein (etwa „beleidigt“).
  - **Hinterfragen statt festnageln:** Zu Beginn jeder Aufgabe sagt Claude, was am Plan fragwürdig wirkt („Macht das so Sinn? Macht es Spaß?“), und nennt Alternativen. Philipp entscheidet Einzelheiten, wenn sie anstehen und er das Ergebnis sehen kann, weil sich Balancing und Details bis Version 1 noch oft ändern.
- **Code:** Jeder Ordner hat eine `README.md`, die seine Dateien beschreibt.
  - `src/core/` Spielkern, rein (Regelversion 15; alle Zahlen in `balance.ts`)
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
  - `npm run lifesim` – Simulator, schreibt `docs/balancing.md` (rund 40 s) · `npm run backdrops` – schreibt `src/scene/backdrops/`
  - `npm run e2e` – End-to-End-Test, zwei Leben, rund 15 bis 20 Minuten; anderer Startwert mit `MOCHIPO_SEED=7`. Nur, wenn Philipp ihn ansetzt (etwa beim Abschluss eines Meilensteins)
  - Einrichtung eines Klons: nur `npm install` (Git-Hook und Chromium für Playwright kommen automatisch)
- **Arbeitsort:** zwei Geräte.
  - Arbeits-Mac: `~/projects/mochipo`, Claude Code, Blender 5.3.1; Pushen geht.
  - CachyOS: `~/Projekte/mochipo`, Blender 5.3.1 (Arch-Paket); mit Claude Code direkt dort geht alles samt Pushen. `figuren.sh` braucht dort `cwebp` (Paket `libwebp-utils`, installiert Philipp selbst, weil sudo aus Claude Code nicht nach dem Passwort fragt).
  - Aus Claude Chat über einen verbundenen Ordner laufen Befehle in einer Linux-VM (Node 26 unter `~/.npm-global/bin`). **Pushen geht aus der VM nicht** – Claude committet, Philipp pusht. Dort und in Claudes Cloud-Umgebung lädt Playwright kein Chromium; `npm install` warnt nur.
- **Grafik:** Look festgelegt (Testrender 04). `blender/base.py` baut Grundfigur und Look nach; `sh blender/figuren.sh` rendert Figuren, Effekte und Gegenstände (`sh blender/figuren.sh baby egg` nur diese Figuren, `--nur-gegenstaende` keine Figur); Einzelheiten in `blender/README.md`. Bilder je Meilenstein in `docs/bilder/`.

## Nächste Schritte

1. **Vor P4 bauen** (Philipp, 2026-12-21): volle Bildrate statt 30 Bilder/s in Ruhe; `viewport-fit=cover` nur auf iPhone und iPad, damit auf Android die Leisten das Spiel nicht verdecken (Punkte „Vorher“ unter P4).
2. **M4.4 Doku entdoppeln:** jede Tatsache an einer Stelle, `docs/bilder/` entfällt, Technik neben den Code, `CLAUDE.md` anpassen (Okay von Philipp liegt vor).
3. **P4 vorbereiten:** zuerst der Abgleich, ob alles Offene nachgehalten ist (`CLAUDE.md`); dann die übrigen Punkte „Vorher“ unter P4 in `docs/roadmap.md` (Sperre beim Baden, Karten des Installationshinweises, Firewall-Regel und `/fonts/`, Service Worker nach einer Challenge live).
4. Regeln ausprobieren im Zeitraffer. Zahlen nur in `src/core/balance.ts` ändern, danach `npm run lifesim` und den Unterschied in `docs/balancing.md` ansehen.

## Hinweise für den Kern

Die Dateien beschreibt `src/core/README.md`. Was beim Arbeiten am Kern hilft:

1. **Parameter statt Modulwerte:** Katalog und Zahlen kommen als Parameter mit Vorgabewert herein (`catalog = CATALOG`, `balance = BALANCE`), damit der Simulator mit eigenen Zahlen rechnet (`catalogFrom(balance)`). Eingefroren sind sie nicht; nur der Typ verbietet das Ändern.
2. **Ganzzahlig rechnen:** Anteile in Prozent, nichts aufsummieren, was Kommazahlen braucht. Ganze Prozentwerte in `decayWhilePresentPercent` und `decayWhileAwayPercent` garantieren keine ganzzahligen Schritte; heute kein Problem.
3. **Zeit:** Uhrzeit und Ortstag kommen aus `time.ts` (`timeOf`, `dayOf`, `minuteOfDay`, `localDay`); „höchstens einmal je Ortstag“ zählen `countOn` und `countedOn`. Springt der Ortstag durch eine Zeitumstellung zurück, darf ein Deckel je Tag nicht neu zählen. Die Schlafzeit kommt aus `sleepOf(form, stage)`. Ein `utc-offset`-Eintrag wirkt ab dem nächsten Takt.
4. **Zufall:** gewürfelt wird nur über `rand` aus `random.ts`. Ein neuer Kanal ist ein neuer Eintrag in `CHANNELS`; Kanalnamen werden nie umbenannt. Fällt dieselbe Art von Wurf mehrmals in eine Minute (zwei Snacks), zählt `index` hoch; beim Snack ergibt sich die Nummer aus `recentSnacks`, der Wurf braucht `pet.seed`. Gerechnet wird mit 32 Bit: Etwa eines von 30.000 Paaren von Tieren hat zeitversetzt dieselbe Folge von Würfen – unerheblich.
5. **Reihenfolge im Takt:** Erst wirkt die vergangene Minute mit dem alten Schlaf-Zustand, dann wird der neue Moment bestimmt. Zähler für wache Minuten gehören in den ersten Teil. Der Stufenwechsel gehört zu den Folgen, nach der Prüfung auf den Tod und vor der Bestimmung des Schlafs – sonst ist ein nachts geschlüpftes Baby eine Minute wach. Nach jedem Takt und jeder Aktion bringt `settle()` aus `health.ts` die Zähler in Einklang: Fällt der Grund weg, beginnt die Frist neu.
6. **Regelversion:** Jede Änderung an Regeln oder Zahlen erhöht `RULES_VERSION` in `balance.ts`, weil es Spielstände gibt. Fehlende Felder eines älteren Zustands ergänzt `migrate()` in `simulate.ts` (das Temperament aus dem Startwert).
7. **Ereignisse** entstehen nur in Minuten, die getaktet werden: Nach dem Tod und in der Pause gibt es keine; das Ende der Pause selbst wird gemeldet. Das Ereignis `recovered` kommt auch nach „kritisch durch Hunger“ ohne Krankheit.
8. **Krankheit:** `neglect()` in `mistakes.ts` meldet, welche Fristen gerade voll wurden und vom Deckel gezählt sind (`counted`); daran hängen die Würfe. Krank macht nur ein gezählter Pflegefehler.
9. **Schlüpfen:** Die Hilfe ist eine Summe (`stageCredit`) ohne Obergrenze je Handgriff; heute hilft nur Antippen (`help: { stroke: 1 }`). Soll das Ei mehrere verschiedene Handgriffe je einmal verlangen, braucht der Kern Zähler je Handgriff.
10. **Stolperstellen, die bestehen:**
    - Ein abgelaufenes `proudUntil` bleibt bis zum nächsten Setzen stehen; `isProud()` in `state.ts` prüft es richtig. Immer über `isProud()` fragen.
    - Jeder Wechsel von schlafend zu wach schaltet das Licht an. Ein Stufenwechsel im Schlaf wartet deshalb, bis Mochipo wach ist. Bei einer Reise nach Westen ist das nicht gelöst: Mochipo wacht kurz auf, das Licht geht an, und es schläft mit Licht wieder ein.
    - In der Pause frieren `asleep` und `lightOn` ein; endet sie in der Schlafzeit, schläft Mochipo im Dunkeln weiter.
    - Zuwendung am Tag des Stufenwechsels zählt für die alte Stufe; `secret-heart` (sechs von sieben Tagen) hängt dadurch an der Uhrzeit des Schlüpfens.
    - Die Dauer der Erwachsenenzeit ändert sich laufend mit neuen Fehlern und Tagen mit Zuwendung (`lifespan.ts`).
    - Ein Log-Eintrag aus der Zukunft (verstellte Uhr) blockiert alle folgenden; als Platzhalter abgestimmt.
11. **Tests:** `mistakes.test.ts` prüft die Mechanik mit eigenen, festen Testzahlen, damit Balancing-Änderungen nicht Dutzende Tests brechen. Andere Kern-Tests rechnen mit den echten Zahlen und lesen Fristen aus `BALANCE`. Zusagen ans Balancing stehen in `balance.test.ts`.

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

Anlass: Auf einem Galaxy A16 (90 Hz) lief das Spiel flüssig, aber Android reagierte zäh, solange es offen war. Arbeits-Mac, fertiger Build, Chromium ohne Oberfläche, 360 × 730 CSS-Pixel mit dreifacher Pixeldichte, 60 Hz, je zehn Sekunden. Gezählt: Bilder der Bühne, ihre Pixel, Paint-Ereignisse des Browsers. Den Grafikchip prüft die Abnahme am A16 (P4).

| Fall | Bilder der Bühne/s | Zeichenfläche | Megapixel/s | Paint/s |
| --- | --- | --- | --- | --- |
| Ei in Ruhe | 43 | 720 × 1.460 | 45 | 0 |
| Mochipo in Ruhe, Zimmer hell | 30 | 720 × 1.460 | 32 | 0 |
| Mochipo in Ruhe, Zimmer dunkel (Sterne in Stufen) | 30 | 720 × 1.460 | 32 | 15 |
| Finger zieht an Mochipo | 61 | 720 × 1.460 | 64 | 0 |

Zum Vergleich ohne diese Maßnahmen: in jedem Fall 62 Bilder/s auf 1.080 × 2.190 (146 Megapixel/s) und 263 bis 519 Paint/s; mit fließend funkelnden Sternen im dunklen Zimmer 108 Paint/s.

Was die Last senkt und warum:

- **Pixeldichte der Bühne höchstens 2** (`MAX_PIXEL_RATIO` in `stage.ts`): auf dem A16 44 % der Pixel, im Bildvergleich kaum zu sehen; fällt es am Gerät auf, ist es eine Zahl.
- **In Ruhe höchstens 30 Bilder/s** (`lively` und Takt in `src/scene/pace.ts`, `isMoving` in `props.ts`): Die Schleife lässt Bilder aus, solange nur die Haltung der Stimmung läuft (Atmen, Blinzeln). Volle Rate bei Berührung, Reaktion, Animation, Weg, Moment, bewegten Gegenständen und wenn das Ei kippelt (alle paar Sekunden, deshalb liegt es über 30); sie hält 1,5 s, bis die Federn ausgeschwungen sind. Der Takt zählt gegen einen festen Plan, damit es auch bei 90 bis 165 Hz 30 Bilder/s bleiben (getestet bis 240 Hz). Ein ausgelassenes Bild rechnet das nächste nach (33 ms, unter der Grenze von 50 ms je Schritt).
- **Blasen schwappen nur kurz, wenn sich ihr Pegel ändert** (`.need-liquid` in `game.css`); endloses Schwappen kostete rund 250 Paint/s.
- **Verdeckte Hintergründe sind ganz ausgeblendet** (`visibility` in `scene.css`): Unsichtbar (`opacity: 0`) funkelten ihre Sterne weiter, und der Browser zeichnete in jedem Bild neu – rund 270 Paint/s, auch am hellen Tag.
- **Sterne funkeln in sechs Stufen** (`twinkle` in `tools/backdrops.ts`): Fließend zeichnet der Browser das Hintergrundbild die ganze Nacht in jedem Bild neu. Sichtbar ist es kaum; zurückzunehmen in einer Zeile.

### Simulation (Stand 2026-12-16)

CachyOS (Ryzen 7 7800X3D, Node 26.15.0, Vitest), Median aus sieben Läufen. **Zielwert: 8 Wochen am Stück unter 100 ms am Rechner**, gebraucht beim Öffnen nach langer Abwesenheit; auf einem Handy grob drei- bis fünfmal langsamer, dort nicht gemessen. Der Laufzeit-Test in `simulate.test.ts` prüft großzügig auf eine Sekunde.

| Fall | Einträge im Log | Dauer |
| --- | --- | --- |
| 8 Wochen fleißige Pflege in einem Rutsch (sieben Besuche am Tag, das Tier lebt bis zum Altersende) | 4.302 | 38 ms, mit Ereignissen 48 ms (ein Lauf) |

Abkürzungen: Nach dem Tod und in einer Pause springt die Uhr, statt jede Minute zu takten. Weitere Abkürzungen (etwa im Schlaf) erst, wenn ein echtes Handy zu langsam ist.

**Lebenslauf-Simulator:** 1.700 Leben (17 Profile × 100 Startwerte) in rund 40 Sekunden auf einem Kern (Arbeits-Mac). Unterschiede unter rund zehn Prozentpunkten sind bei 100 Startwerten Rauschen. „Berufstätig“ und „Wochenendpause“ kommen planmäßig um 6:30, genau zur Aufwachzeit; ihr Ergebnis steht auf der Kante. Der Bot kommt manchmal in der Minute, in der Mochipo einschläft; dann lehnt der Kern Spielen oder Loben ab – gewollt, der Bericht zeigt es unter „Prüfung der Bots“.

## Offene Fragen an Philipp

### Wie lange lässt sich Mochipo nach dem Nachgeben nicht waschen? (vor P4)

Heute 30 Minuten (`whining.holdoutMinutes.wash` in `balance.ts`). Gedanke dahinter: Nachgeben soll eine Folge haben, die man spürt („der Fleck bleibt“), aber der Weg zurück soll sichtbar sein. Ein Besuch dauert bei einem Kind meist wenige Minuten: 30 Minuten heißen „in diesem Besuch nicht mehr“, beim nächsten ist die Sperre ohnehin um. Wer dranbleibt, lernt bei 30 Minuten nichts, er gibt auf. Flecken haben sonst keine Folge im Kern.

- **(a) 5 Minuten – Empfehlung** (mit dem deutlichen Nein im Bad ginge auch 3): Lang genug für eine Folge (die Blase bleibt leer, Mochipo zeigt im Bad den Trotz), kurz genug, dass ein Kind es im selben Besuch nach etwas anderem noch einmal versuchen kann. Passt zu „Emotionen erklären das Spiel“: erst das Nein, dann geht es wieder.
- **(b) 10 Minuten:** deutlicher, aber im selben Besuch erleben es nur noch wenige.
- **(c) 30 Minuten lassen:** Die Sperre ist inzwischen zu sehen (✕ am Schwamm, trotziger Blick, Mochipo schiebt den Schwamm weg).
- Die Medizin (`holdoutMinutes.medicine`, 60 Minuten, „länger krank“) bleibt: Dort ist die lange Dauer die gewollte Folge. Jede Änderung ist eine neue Regelversion.

### Sperrfrist der Pause (in M5.1)

Zwischen zwei Pausen (Urlaubs-Modus) gibt es keine Sperrfrist. Wer einmal am Tag streichelt und sonst pausiert, sammelt Tage mit Zuwendung ohne gelebte Zeit und ohne Pflegefehler (gemessen: 20 Tage bei 0 gelebten Minuten). Seit Mochipo ohne Besuch ruhiger ist, wird die Pause seltener nötig. Umgekehrt läuft das Leben nach 14 Tagen Pause unbeaufsichtigt weiter, und einschalten muss man sie selbst.

- (a) Sperrfrist zwischen zwei Pausen
- (b) Zuwendung nur je gelebtem Tag zählen
- (c) zusätzlich eine Pause, die nach langer Abwesenheit von selbst greift (passt zu „Belohnen statt bestrafen“)
- Keine Empfehlung festgelegt; mit den Erfahrungen der Testwoche entscheiden.

### Fingerabdruck der Bewegung: am Charakter oder am Mochipo?

Konzept und Entscheidungslog: Aus dem Startwert bekommt jedes Mochipo einen Bewegungs-Fingerabdruck, damit sich zwei gleich erzogene nicht ganz gleichen. Im Code hängt er am Bewegungs-Charakter (`fingerprint(character.seed)` in `stage.ts`); zwei Mochipos mit demselben Charakter bewegen sich gleich und haben dieselbe Eigenheit der Stimme.

- (a) Startwert des Tiers einmischen; Bewegung und Stimme bestehender Mochipos ändern sich leicht. **Empfehlung**, weil der Grund der Entscheidung („man soll sich mit seinem Mochipo verbunden fühlen“) für das einzelne Mochipo gilt.
- (b) Konzept anpassen: Der Fingerabdruck gehört zum Charakter.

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
- **Können der Spiele speichern?** Die Stufe des Könnens (0 bis 2, `src/ui/game/rounds.ts`) geht beim Neuladen verloren; gespeichert ist nur der Rekord bei „Blüten fangen“. (a) speichern (Migration); (b) so lassen.
- **Klang-Kleinigkeiten beheben oder lassen?** Schnarchen über der Begrüßung, erster Laut des Babys fällt aus (Beobachtungen).

## Merkliste für das Balancing (M5.1)

Philipp: Nichts davon wird auf Vorrat entschieden; jeder Punkt wird wieder gestellt, wenn das Balancing nach der Testwoche dran ist. Die Roadmap (M5.1) verweist hierher.

- **Loben schlägt Schimpfen:** Wer oft lobt, erreicht schnell volle Erziehung; das Quengeln verliert an Gewicht. Seit Loben einmal je Stunde und dreimal am Tag zählt, neu zu bewerten.
- **Morgenbesuch weckt** (Konzept, „Schlafen“): Ein Besuch in der letzten Stunde vor der Aufwachzeit könnte Mochipo wecken. Hängt mit dem echten Wecken zusammen (Checkbox in M5.1).
- **Feste Schlafenszeiten überhaupt?** Philipp: „Ich weiß noch gar nicht, ob wir die wollen.“ Seine Idee: Mochipo ist ruhiger, sobald man aus dem Spiel ist, dann braucht es vielleicht keine festen Zeiten. Teilweise umgesetzt (ins Bett bringen, ohne Besuch ruhiger); Schlafzeiten sind Daten je Stufe, `sleep: null` hieße „schläft nie“.
- **Abendspieler:** Das Kind schläft ab 20 Uhr, der Erwachsene ab 22 Uhr. Wer erst spät Zeit hat, findet ein schlafendes Mochipo. Denkbar: Schlafzeiten, die sich dem Spieler anpassen, oder Wecken mit einem Preis.
- **Nickerchen:** Das Konzept erwähnt sie (Licht-Fehler: „Nickerchen zählen nicht“), beschreibt sie aber nicht; es gibt keine.
- **Der erste Tag ist der strengste:** Das Baby ist nach zwei Stunden leer. Philipp: Man beginnt ein neues Ei nicht kurz vor einem Schultag, am Anfang darf das Spiel Spielzeit am Stück erwarten; im Blick behalten, wie lange „am Anfang“ dauert. Einen geführten Anfang für das Baby gibt es nicht.
- **Schlüpfen ohne Besuch:** Das Baby schlüpft nach zehn Minuten auch, wenn niemand da ist, und wird dann hungrig. Gewollt?
- **Verdauung im Schlaf:** läuft weiter, Mochipo kann neben einem Häufchen aufwachen. Alternative: Sie ruht nachts.
- **Snack gegen Mahlzeit:** Der Snack bringt kein Häufchen und macht satt und froh; sein Preis sind Gewicht und Krankheit. Ob das reicht, zeigt die Testwoche.
- **Berufstätige:** Wer am Tag zehn Stunden nicht kann, sammelt leicht Fehler bei Hunger und Laune – das widerspräche „Belohnen statt bestrafen“. Stellschrauben: längere Fristen, Abbau in der Abwesenheit langsamer, Fehler erst über mehrere Tage. Aktuelle Zahlen in `docs/balancing.md`.

## Beobachtungen

_(Auffälligkeiten, die nicht zur aktuellen Aufgabe gehören – hier notieren statt nebenbei ändern. Erledigtes fliegt raus.)_

### Offen

- **Flecken nach dem Neuladen:** Gespeichert ist nur die Zahl der Flecken, nicht welche. Nach dem Neuladen füllt die Bühne die Plätze von vorn: Ein eben weggewaschenes Gras kann wiederkommen, dafür fehlt der Krümel. Beheben hieße, die Plätze im Spielstand zu speichern (neues Feld, neue Regelversion).
- **Fleck antippen während „Seifenblasen“:** `washSpot` (`src/ui/game/bath.ts`) prüft nicht, ob gerade ein Spiel läuft; ein Tipp auf einen Fleck wäscht ihn dann.
- **Sträuben beim Baden zeigt sich spät:** Sträubt sich Mochipo (der Kern würfelt erst mit dem Handgriff `wash`), erfährt man es erst am Ende des Schrubbens; der Fleck verblasst und kommt zurück.
- **Jede Spielrunde macht zu 33 % einen Fleck, auch „Seifenblasen“ im Bad** (Philipp): `balance.dirt.perGame` gilt für jedes Spiel. Dass ausgerechnet das Spiel im Bad schmutzig macht, wirkt unlogisch.
- **Andenken ähneln den Flecken** (Philipp): Andenken wie Keks und Kleeblatt sitzen wie die Flecken auf dem Körper und werden nirgends erklärt; ein Kind kann sie für Schmutz halten, der nicht abgeht.
- **Glühwürmchen der dunklen Wiese:** Sie wandern fließend (SMIL in `meadow-dark.svg`), der Browser zeichnet das Hintergrundbild in jedem Bild neu. In Stufen sähe es ruckelig aus; billiger ginge es nur als eigene kleine Elemente über dem Bild.
- **Takt der Bühne:** Nach dem Abschied zeichnet die leere Bühne weiter mit 30 Bildern/s.
- **Klang und Bedienung:** Schläft Mochipo, verdeckt das Schnarchen in rund einem Viertel der Fälle das Murmeln der Begrüßung. Der erste Laut des Babys nach dem Schlüpfen entfällt oft, weil im selben Augenblick ein Einfall „hm-hm“ spricht. Friert die Seite kurz nach der Ankunft ein, können zwei Begrüßungen nacheinander laufen (gelesen). Wer Enter gedrückt hält, streichelt mit jedem Wiederholen der Taste; `pet` der Bühne ist ohne Welle.
- **Musik und Bild auf zwei Uhren:** Der Aufbau eines großen Moments ist auf der Audio-Uhr vorgeplant, der Akkord kommt aus der Bildschleife; unter 20 Bildern je Sekunde oder im verdeckten Tab endet der Aufbau vor dem Höhepunkt. `audio.ts` selbst ist ungetestet (Verwerfen in `play`, `hush`, Lautstärke, Freigabe).
- **Installationshinweis:** Im Querformat und bei 320 px Breite verdeckt die Karte das Ei weitgehend. Antwortet ein Fenster, zeigt ein zweites, schon offenes sie weiter. Die Abläufe im Hook sind nur im Browser nachgestellt, nicht in Vitest; der End-to-End-Test sieht die Karte nie (Desktop-Kennung).
- **Karten auf dem Hauptbildschirm** (Erinnerungskarte, „Neu anfangen“; Klasse `farewell`) messen ihre Breite an der Spalte. In einem niedrigen Fenster (kleines iPhone mit den Leisten von Safari, 375 × 553) wird die Karte dadurch hoch. Der Installationshinweis misst sich am Fenster.
- **Querformat auf dem Handy:** Die Karten verdecken den Hauptbildschirm fast ganz.

### Wissenswert

- **Szene:** Die Bühne (`stage.ts`) hat selbst keine Tests; ihre reinen Teile sind herausgezogen und getestet. Je Bild entstehen einige kleine Arrays (Mund, Wellen); erst ansehen, wenn ein Handy ruckelt. Die Shader rechnen mit `highp`; mit geringerer Genauigkeit zeichnete Android falsch – nicht absenken.
- **CSS-Reihenfolge:** `app.css` wird nach `game.css` geladen; gleich spezifische Regeln in `game.css` verlieren gegen `.pill` und `.shell button`.
- **Klang:** Zwei Laute dürfen sich nie überlagern – das klingt wie zwei versetzte Tonspuren; geprüft wird die ganze Sprechspanne (`talksOver` in `sounds.ts`). Zittern immer über `detune` (im Verhältnis, nicht in Hertz), Filter für die Klangfarbe in Reihe (parallele löschen sich stellenweise aus), Hall nur sehr sparsam. Laute der Dinge nicht zu tief ansetzen: Ein Handy-Lautsprecher gibt rund 120 Hz kaum wieder. Claude kann Klänge nicht hören; ob es gut klingt, entscheidet Philipp lokal über `npm run dev`, vor dem Push. Ton gibt es im Browser erst nach der ersten Berührung; auf dem iPhone schaltet der Stummschalter vermutlich auch Web-Töne ab (nicht geprüft).
- **App-Shell:** Die Spalte der Bedienung lässt den Finger zur Szene durch; nur Knöpfe und Karten fangen ihn. Jede andere Bedienung braucht selbst `pointer-events: auto`. Vitest läuft ohne DOM; das Verhalten der Oberfläche ist nur im Browser und im End-to-End-Test geprüft.
- **Speicher:** Wartet ein Schritt einer Migration auf etwas anderes als die Datenbank, beendet der Browser die Transaktion ohne ihn, die Version ist aber angehoben; der Adapter meldet das nur (`failed`). Darum braucht jede Migration einen Test, der eine alte Datenbank anhebt. `loadGame` lädt immer das ganze Log, obwohl `simulate` nur die Einträge ab `appliedEntries` braucht; bei 501 Einträgen 2 bis 9 ms, erst ansehen, wenn ein Handy zu langsam ist. Tier, Log und Snapshot hängen an der ID des Tiers (mehrere Tiere gingen ohne Umbau der Daten) und werden beim Abschied gelöscht; es bleibt die Erinnerung. Wer später „Erbe über Generationen“ baut, muss das Log behalten oder die Erinnerung reicher machen.
- **iPhone und Installationshinweis:** Safari-Tab und installierte App haben getrennte Speicher; ohne Installation löscht Safari Website-Daten nach sieben Tagen ohne Besuch (gezählt werden Tage der Browser-Nutzung). Ob andere Browser auf dem iPhone ebenso löschen, ist nicht belegt (alle laufen auf Safaris Unterbau; die Karte sagt deshalb „kann“). In In-App-Browsern fehlt „Zum Home-Bildschirm“ oft, erkennen lässt sich das nicht. Firefox auf Android bietet keinen Dialog an, dort kommt keine Karte. Der iPhone-Tab zeigt die Karte auch, wenn die App schon installiert ist.
- **End-to-End-Test:** Schlüpfen und Abschied spielen erst, wenn ihre Bilder geladen sind; der Test wartet dort in echter Zeit (`until` in `e2e/spieler.ts`). Der Spieler sieht wie ein Handy erst weg und wartet, bis `seen` im Speicher steht (`leave`); sonst gilt jedes Öffnen als erstes, und es gibt keine Begrüßung. Ereignisse prüft der Test nicht ausdrücklich.
- **Grafik-Pipeline:** Blender rendert nicht bytegleich: Dieselbe Form neu gerendert ergibt neue Bytes und damit neue Dateinamen. Darum nur die Formen neu rendern, die sich geändert haben, und für Gegenstände allein `--nur-gegenstaende` nehmen. Weitere Stolperstellen (Knoten nach Typ suchen, `all_objects`, `cwebp` auf CachyOS) in `blender/README.md`.
- **Prüfen im Browser:** Hilfsskripte liegen nie im Repo, auch nicht kurz (eines geriet einmal über `git add -A` in einen Commit); ein Ordner außerhalb mit einem Verweis `node_modules` auf das Repo genügt. WebKit einmal mit `npx playwright install webkit` holen; auf CachyOS läuft es nur im Docker-Image `mcr.microsoft.com/playwright:v<Version>-noble`. Ein Bildschirmfoto mit Playwright fügt in WebKit selbst einen Inline-Stil ein; dieser CSP-Verstoß kommt nicht von der App.
- **Vercel:** Jeder Push auf `main` deployt nach https://mochipo.tavra.de, Vorschauen hinter Vercel Authentication. Hobby-Tarif: nur private, nicht kommerzielle Nutzung. Die Firewall lässt sich nur im Dashboard ändern (Claudes Anbindung bekommt 403). Eingestellt: AI Crawlers und AI Assistants → Deny, Bot Protection → Challenge, ganz oben die eigene Regel „Bypass assets“ für `/figuren/`, `/assets/`, `/icons/`, `/sw.js` und `/manifest.webmanifest` (sonst sperrt die Challenge nach dem Start aus dem Speicher alles Nachladen). **`/fonts/` fehlt vermutlich:** Die Schrift gehört zur Shell des Service Workers, und eine neue Version gilt erst als installiert, wenn jede Shell-Datei da ist. Jeder neue Ordner in der Shell gehört in die Regel. Die Sperre für Such- und Archiv-Crawler steht als Route mit `mitigate: deny` in `vercel.json`. Bot Protection fängt alle Clients ohne JavaScript ab (429), auch `curl` und vermutlich Link-Vorschauen; Header im Browser prüfen. Hängt ein Gerät an einem veralteten Worker: nie „Website-Daten löschen“ (löscht den Spielstand), sondern hart neu laden oder den Service Worker abmelden.
- **Push-Dienst** (für M5.2; Philipp: nichts kosten, sicher, möglichst kein zweiter Hoster): Vercel Hobby erlaubt Cron nur einmal täglich, Upstash QStash kostenlos 1.000 Nachrichten am Tag. Philipps Tendenz: Seite bei Vercel, kleiner Worker bei Cloudflare, weil 1.000 Nachrichten nicht reichen, sollte die ganze Schule spielen, und er Cloudflare kennt. Vor dem Bau klären: `tavra.de` liegt per Nameserver bei Vercel; Schutz geben Ratenbegrenzung und eine Obergrenze je Gerät, nicht die Herkunft. Mit Push gilt die DSGVO sicher (Auftragsverarbeitung, Einwilligung von Kindern).
- **Werkzeuge:** Biome formatiert auch Markdown; Markdown und Python sind in `biome.json` ausgenommen, damit die Doku von Hand editierbar bleibt. `tsconfig.json` erlaubt Importe mit `.ts`-Endung (`allowImportingTsExtensions`), damit Skripte in `tools/` direkt mit Node 26 laufen. Pushen von `.github/workflows/` braucht einen GitHub-Token mit `workflow`-Berechtigung (`gh auth refresh -h github.com -s workflow`, oder den Zugang im Git Credential Manager löschen und neu anmelden).

## Sitzungsprotokoll

Neueste Einträge oben. Format: Datum · Werkzeug/Gerät · Aufgabe · Ergebnis · offen. Ältere Einträge stehen in der Git-Historie.

- **2026-12-21 · Claude Code (Opus, Arbeits-Mac) · Rückmeldung zum Aufräumen** · Philipp: 30 Bilder/s in Ruhe sind beim Spielen störend ruckelig, auf dem A16 ist Android schon deutlich flüssiger, nur der App-Drawer hakt noch leicht. Bei einem Freund (installiert, drei Knöpfe) verdecken die Leisten das Spiel. Entschieden: volle Bildrate, `viewport-fit=cover` nur auf iPhone und iPad, neue Aufgabe M4.4 „Doku entdoppeln“ mit Änderungen an `CLAUDE.md` · offen: Umsetzung
- **2026-12-21 · Claude Code (Opus, Arbeits-Mac) · M4.3 abgeschlossen: Doku verdichtet, Prüfung des Aufräumens** · Zwei frische Subagenten haben die beiden großen Aufräum-Commits geprüft. Kern bis Blender: keine Verhaltensänderung (alter und neuer Kern nebeneinander über 460 Zufallsleben, rund 7,5 Millionen Vergleiche, null Abweichungen; alte Spielstände ebenso). Bühne und Oberfläche: ein Fehler – die Zeilen über Mochipo (neue Form, „Mochipo wird alt“, Fund, Begrüßung) blieben nach Ablauf unsichtbar für Vorlesehilfen stehen; jetzt entfernt sich jede Zeile nach ihrer Zeit selbst (`Callout` in `src/ui/game/Callouts.tsx`), im Build nachgeprüft. Dazu `migrate` reicht einen vollständigen Zustand unverändert durch, alte Weiterleitungen im Kern entfernt. Doku verdichtet: `stand.md` von 409 auf 36 KB, Entscheidungslog nach Themen mit allen gültigen Entscheidungen samt Gründen (116 auf 65 KB), Roadmap von 112 auf 21 KB, Konzept und Design ohne Verlauf und gegen den Code geprüft; 21 Bilder in `docs/bilder/`, die kein Dokument mehr nennt, entfernt. End-to-End-Test grün: 2 von 2 in 14,9 Minuten, gepflegtes Leben 42 Tage über Wirbelwind, Strubbelkopf und Tobekatze bis zum Senior, 215 Besuche, keine Pflege ohne Wirkung. Bekannt, nicht geändert: Scheitert die erste Figur beim Start, steht der Fehler zweimal in der Konsole · offen: P4
- **2026-12-20 · Claude Code (Opus, Arbeits-Mac) · M4.3, Schritt 3: Bühne und Oberfläche aufgeräumt** · Reine Teile der Bühne in eigene Module mit Tests, der ruhige Takt ist eine getestete reine Funktion (`lively` in `pace.ts`); `Home.tsx` halbiert, gemeinsames Gerüst der Spiele (`rounds.ts`), Zeitgeber räumen sich auf (`timers.ts`). Behoben: versteckte Figur ließ sich antippen, abgebrochener Einfall blieb an der Seite stehen, Freude über einen erfüllten Wunsch fiel aus. Bühne Pixel für Pixel gleich, 1192 Tests grün, Simulator unverändert. · offen: Doku verdichten, Prüfung durch frische Subagenten, End-to-End-Test
- **2026-12-20 · Claude Code (Fable, dann Opus, Arbeits-Mac) · M4.3, Schritt 2: Kern, Simulator, Klang, Speicher, Worker, Werkzeuge, E2E, Blender aufgeräumt** · Ohne Spielverhalten, Bilder, Klang oder Spielstände zu ändern (Simulator-Bericht gleich, Laute vorher und nachher gerendert). Neu im Kern: `catalog-check.ts`, `math.ts`, Auskünfte in `state.ts`, Ortstag-Helfer in `time.ts`; der Simulator nutzt den Kern statt Nachbauten. Die Pipeline heißt `blender/figuren.sh` und kennt `--nur-gegenstaende`. · offen: Entscheidungen unter „Offene Fragen“
- **2026-12-20 · Claude Code (Fable, Prüfung mit Opus, Arbeits-Mac) · Außer der Reihe (Philipp): Flecken gehen nicht weg** · Der Fortschritt beim Schrubben bleibt beim Absetzen erhalten, der Fleck verblasst sichtbar, gemeint ist immer der Fleck am Schwamm. Antippen eines Flecks im Bad wäscht ihn. In der Sperre nach dem Nachgeben schiebt Mochipo den Schwamm weg und schmollt; ohne Fleck glänzt es nur. Kernregeln unverändert, im Build mit Touch-Eingaben nachgestellt und von einem frischen Subagenten geprüft. · offen: Dauer der Sperre; Philipps Beobachtungen zu „Seifenblasen“ und Andenken
- **2026-12-20 · Claude Code (Fable, Prüfung mit Opus, Arbeits-Mac) · Außer der Reihe (Philipp): Spiel lastet schwache Handys aus** · In Ruhe 30 statt 62 Bilder/s und 0 statt 518 Paint/s (Messwerte „Last in Ruhe“). Gebaut: Pixeldichte höchstens 2, ruhiger Takt gegen einen festen Plan, Blasen schwappen nur beim Wechsel. Dazu gefunden: Die verdeckten dunklen Hintergründe funkelten unsichtbar weiter. Ein frischer Subagent hat nachgemessen. · offen: Abnahme auf dem A16, fröhliches Hüpfen; Glühwürmchen
- **2026-12-20 · Claude Code (Fable, Arbeits-Mac) · M4.3, Schritt 1: Werkbank entfernt** · `src/spike/`, `?durchstich` und ihre Texte sind weg, mit ihnen, was nur sie nutzte (Messwerte der Bühne, Klangbilder außer „Rein“, Musik Glocken und Harfe, zwei Vogelrufe).
