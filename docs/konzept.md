# Konzept Mochipo

Stand: 2026-12-15. Änderungen nur nach Entscheidung von Philipp; neue Entscheidungen zusätzlich in `entscheidungen.md`.

## Überblick

Mochipo ist ein Tamagotchi-artiges Spiel als Web-App: Man zieht ein glibberiges Gelee-Mochi vom Ei bis ins hohe Alter groß. Wie man es pflegt, bestimmt, wozu es sich entwickelt. Version 1 läuft komplett lokal im Browser, ohne Server, ohne Anmeldung.

**Zielgruppe:** Philipp, Familie und Freunde, Kinder eingeschlossen. Dass es bekannter wird, ist möglich, aber kein Ziel.

**Version 1 umfasst:**

- ein Tier pro Gerät, vom Ei bis zum Tod, danach ein neues Ei
- Pflege-Aktionen, Pflegefehler, Krankheit, Schlaf und Tod
- Entwicklung über 6 Stufen mit insgesamt 14 Formen, je nach Pflege
- Ausdruck der Gefühle über Animationen (vorgerenderte Sprites aus Blender)
- Galerie „Bisherige Gefährten“ mit freigeschalteten Formen
- installierbar als PWA, offline-fähig
- alle Texte übersetzbar angelegt (Version 1 nur Deutsch)

**Nicht in Version 1:** Push-Nachrichten, Umzugs-Code oder Gerätewechsel, Besuche zwischen Tieren, Anmeldung oder Konten, Programmier-Features, Werbung, Tracking, SEO.

## Spielmechanik

Mochipo hat sechs Werte, die mit der Zeit sinken oder steigen. Der Spieler hält sie mit sieben Aktionen im grünen Bereich. Wer zu lange nicht reagiert, sammelt Pflegefehler. Die Fehler steuern die Entwicklung und am Ende die Lebensdauer.

### Werte

| Wert | Bereich | sichtbar? | Was ihn ändert |
| --- | --- | --- | --- |
| Sattheit | 0–4 Stück | ja, als Symbole | sinkt mit der Zeit, Mahlzeit +1 |
| Laune | 0–4 Stück | ja, als Symbole | sinkt mit der Zeit, Spielen +1, Snack +1 |
| Häufchen | 0–4 | ja, im Bild | entstehen nach dem Essen, Saubermachen entfernt alle |
| Gewicht | in Gramm | ja, im Status | Mahlzeit +1, Snack +2, Spielen −1 |
| Erziehung | 0–100 % | ja, im Status | richtig Schimpfen/Loben +25 %, falsch −10 % |
| Gesundheit | gesund / krank / kritisch | ja, über Animation | siehe Krankheit |

Verborgen und nur intern: **Pflegefehler** (Zähler pro Stufe und gesamt) und **Zuwendung** (wie oft gespielt, gelobt und gestreichelt wurde).

### Aktionen

1. **Füttern:** Mahlzeit oder Snack. Ist die Sattheit voll, verweigert Mochipo die Mahlzeit. Snacks nimmt es immer, das macht dick.
2. **Spielen:** ein kurzes Minispiel (Vorschlag: In welche Richtung hüpft Mochipo? Drei von fünf richtig ergeben +1 Laune). Endgültig in M0.7.
3. **Saubermachen:** entfernt alle Häufchen.
4. **Medizin:** heilt Krankheit, je nach Schwere 1–2 Dosen.
5. **Licht aus/an:** nur sinnvoll, wenn Mochipo schläft.
6. **Schimpfen / Loben:** Antwort auf grundloses Quengeln (Schimpfen richtig) oder auf gutes Verhalten (Loben richtig).
7. **Streicheln:** Antippen von Mochipo. Es wabbelt und reagiert, zählt zur Zuwendung. Laune +1 höchstens einmal pro Stunde.

### Pflegefehler

Ein Pflegefehler entsteht, wenn …

- Sattheit oder Laune länger als **3 Stunden** auf 0 stehen (jeder weitere 3-Stunden-Block zählt erneut),
- Häufchen länger als **4 Stunden** liegen bleiben,
- das Licht nach Schlafbeginn länger als **1 Stunde** an bleibt.

Grundloses Quengeln, das nicht mit Schimpfen beantwortet wird, ist kein Pflegefehler, senkt aber die Erziehung.

### Schlaf

Jede Form hat feste Schlafzeiten, wie im Original (Baby: mehrere Nickerchen am Tag; Erwachsene zum Beispiel 21–8 Uhr, eine Nachteulen-Form 1–10 Uhr). Keine Einstellung durch den Spieler. Im Schlaf sinken Sattheit und Laune nur mit 20 % der normalen Geschwindigkeit, und außer dem Licht gibt es keine Pflegefehler. Wecken ist nicht möglich.

### Krankheit

Mochipo kann krank werden durch: Häufchen, die zu lange liegen, mehr als 5 Snacks innerhalb von 24 Stunden, oder einen Pflegefehler bei Sattheit. Jeder Auslöser würfelt mit fester Wahrscheinlichkeit (deterministischer Zufall). Krank heißt: zittert, Spiralaugen, frisst und spielt nicht. Unbehandelt wird es nach **12 Stunden** kritisch.

### Tod

- **Kritisch** wird Mochipo, wenn es seit 12 Stunden unbehandelt krank ist oder seit 12 Stunden Sattheit 0 hat.
- **Stirbt**, wenn es danach weitere **18 Stunden** kritisch bleibt. Vom ersten Problem bis zum Tod vergehen mindestens 30 Stunden (bestätigt). Ein voller Arbeitstag gefährdet Mochipo nicht, ein vergessenes Wochenende schon.
- **Am Lebensende** stirbt es auch bei bester Pflege, als Senior und ganz friedlich.
- **Darstellung:** Mochipo schläft ein und wird zu einem kleinen Licht, das nach oben schwebt. Kein Grab, nichts Gruseliges. Danach eine Erinnerungsseite (Name, Alter, Endform, Ursache in freundlichen Worten) und ein neues Ei.

## Lebenszyklus und Entwicklungsbaum

Welche Form Mochipo als Nächstes annimmt, entscheidet sich am Ende jeder Stufe aus den Pflegefehlern dieser Stufe, ab der Jugend auch aus Erziehung und Gewicht. Die Schwellen sind Startwerte fürs Balancing.

```
Ei (10 Min) → Baby (1 Tag)
  ├─ ≤ 1 Fehler als Baby → Kind A (3 Tage)
  │    ├─ ≤ 2 Fehler als Kind → Jugend A (7 Tage)
  │    │    ├─ ganzes Leben 0 Fehler, Erziehung 100 % → Geheimform
  │    │    ├─ ≤ 1 Fehler, Erziehung ≥ 75 %         → Erwachsen 1
  │    │    └─ übrige                                 → Erwachsen 2
  │    └─ sonst → Jugend B
  └─ ≥ 2 Fehler als Baby → Kind B (3 Tage)
       ├─ ≤ 4 Fehler als Kind → Jugend B (7 Tage)
       │    ├─ Erziehung ≥ 50 % → Erwachsen 3
       │    └─ Erziehung < 50 % → Erwachsen 4
       └─ ≥ 5 Fehler als Kind → Jugend C (7 Tage)
            ├─ Gewicht normal → Erwachsen 5
            └─ Gewicht hoch   → Erwachsen 6
Jede Erwachsenenform → Senior-Variante (ca. 5 Tage) → friedliches Lebensende
```

- Pflegefehler werden pro Stufe gezählt und beim Stufenwechsel auf null gesetzt. Für die Lebensdauer zählt zusätzlich die Gesamtsumme.
- Gewicht „hoch“ heißt: mehr als 30 % über dem Normalgewicht der Jugendform.
- Die Geheimform ist die einzige Form, die man sich verdienen muss. Alle anderen sind gleichwertig, keine ist eine Strafe.
- Jede Form hat eigene Farbe, Merkmale und Schlafzeiten. Details in `formen.md` (entsteht in M0.6).

## Zeit-Simulation und Balancing

Die Simulation ist deterministisch: Aus Startwert, Pflege-Log und aktueller Uhrzeit ergibt sich immer derselbe Zustand, egal wie oft oder wann die App geöffnet wird.

- **Takt:** Schritte von 1 Minute Spielzeit. Beim Öffnen werden alle Schritte seit dem letzten Stand nachgeholt (8 Wochen ≈ 80.000 Schritte).
- **Zufall nach Minute, nicht nach Aufruf:** Jeder Wurf hängt nur von Startwert, Minutenindex und Kanal ab (zählerbasierter Zufall). Das Ergebnis ist unabhängig davon, wie oft die App geöffnet wurde.
- **Aktionen** werden mit Zeitstempel ins Pflege-Log geschrieben und in den Takt eingespielt.
- **Snapshots** speichern den zuletzt berechneten Zustand.
- **Uhr zurückgestellt:** kein Rückwärtsrechnen, die Simulation wartet. Vorstellen der Uhr wird nicht abgefangen.
- **Vorausschau:** Die Simulation kann ohne Aktionen in die Zukunft rechnen – Grundlage für spätere Push-Nachrichten.
- **Zeitraffer für Tests:** Entwickler-Schalter ×60 / ×3600.

### Lebensphasen

| Stufe | Dauer | Formen |
| --- | --- | --- |
| Ei | 10 Minuten | 1 |
| Baby | 1 Tag | 1 |
| Kind | 3 Tage | 2 |
| Jugend | 7 Tage | 3 |
| Erwachsen | 16–37 Tage, je nach Pflege | 6 + 1 Geheimform |
| Senior | ca. 5 Tage | Altersvariante der jeweiligen Erwachsenenform |

Gesamt: etwa 4,5 Wochen bei schlechter Pflege bis etwa 7,5 Wochen bei sehr guter.

### Startwerte

| Größe | Baby | ab Kind |
| --- | --- | --- |
| Sattheit −1 alle | 30 Min | 75 Min |
| Laune −1 alle | 40 Min | 90 Min |
| Häufchen nach Mahlzeit | nach 30 Min | nach 60 Min |

Eine volle Anzeige (4) ist nach etwa 5–6 Stunden leer, der erste Pflegefehler kommt nach rund 8–9 Stunden ohne Zuwendung. Drei bis vier Blicke am Tag reichen für gute Pflege.

### Dauer der Erwachsenenphase

```
D_erwachsen = 30 − min(1,5 · F, 14) + min(Z, 7)   [Tage]
```

F = Zahl der Pflegefehler im ganzen Leben, Z = Zuwendungs-Bonus in Tagen (aus Spielen, Loben, Streicheln, gedeckelt). Ergebnis: 16–37 Tage.

## Emotionen und Animationen

Mochipo zeigt jeden Zustand über Körper und Augen, nicht über Balken oder ein Symbol. Der Gelee-Körper darf stark stauchen, dehnen und zerfließen.

### Stimmungen (Schleife)

| Stimmung | Wann | Körper | Augen | Extras |
| --- | --- | --- | --- | --- |
| Fröhlich | Laune 4 | hüpft, federt nach | lachende Bögen ^ ^ | Glitzerfunken |
| Zufrieden | Standard | ruhiges Atmen, leichtes Wabbeln | offen, blinzelt | – |
| Hungrig | Sattheit ≤ 1 | sackt ein, schielt zum Napf | groß, nach unten | Blase steigt auf |
| Traurig | Laune ≤ 1 | zerfließt flach | groß, feucht, zittern | Träne |
| Müde | kurz vor Schlafzeit | breiter, flacher | halb zu, nickt weg | – |
| Krank | krank | blass, zittert | Spiralen | – |
| Kritisch | kritisch | sehr blass, kaum Bewegung | halb zu, trüb | Schweißtropfen |
| Quengelig | grundloses Quengeln | plustert sich auf, vibriert | zusammengekniffen | Dampfwölkchen |
| Schlafend | Schlafzeit | langsames Atmen | geschlossene Bögen | Zzz-Bläschen |

### Aktions-Animationen (einmalig)

Mahlzeit (Happen wandert sichtbar durchs Gelee), Snack, Mahlzeit verweigern, Minispiel (Hüpfen links/rechts, Jubeln, Enttäuschung), Saubermachen (Schaumbad), Medizin, Loben, Schimpfen, Streicheln (Wabbelwelle), Einschlafen, Aufwachen, Schlüpfen, Entwicklung, Lebensende (wird zum Licht).

### Rig

- Körper: Lattice + Shape Keys (Stauchen, Dehnen, Zerfließen, Aufplustern), Nachwabbeln über Animationskurven
- Augen: eigenes Element mit Shape Keys (offen, Bogen-Lachen, halb zu, zu, Spirale, groß-feucht, zusammengekniffen), Blickrichtung, Blinzeln
- Mund und Bäckchen: einfache Shape Keys
- Requisiten (Napf, Snack, Häufchen, Schaum, Medizin, Zzz) als eigene Sprites

### Sprites

12 Bilder pro Sekunde, 8–24 Bilder pro Animation, 512 × 512 px, WebP mit Transparenz, je Form und Animation ein Sprite-Sheet plus JSON (Bildfolge, Ankerpunkte). Das genaue JSON-Format wird in M2.3 festgelegt und hier ergänzt.

## Look und Blender-Pipeline

Alle Grafiken entstehen per Python-Skript in Blender 5.3 und lassen sich jederzeit neu rendern.

**Stand des Looks (Testrender 04, 2026-12-15):**

- Körper: Mochi-Kuppel, unten abgeflacht und leicht verbreitert, glatt unterteilt
- Material: halbtransparent (Alpha ca. 0,82, Render-Methode „Blended“), Klarlack für Glanz, geringe Rauheit, Grundfarbe Hellblau
- Augen: dunkle, glänzende Ellipsen mit zwei leuchtenden Glanzpunkten (Flausch-Stil), rosa Bäckchen, kleiner Bogen-Mund
- Kontur: Freestyle, nur Silhouette und Rand, 3 px bei 768 px, dunkles Blau, nicht an Bäckchen, Glanzpunkten, Blasen
- Licht: drei runde Flächenlichter (Haupt, Füll, Kante), Ansichtstransformation „Standard“ (AgX wäscht Farben aus)
- Kamera: orthografisch, frontal, leicht erhöht, transparenter Hintergrund
- Renderer: EEVEE

**Erkenntnisse:** Echte Refraktion macht das Innere milchig, deshalb Alpha-Blending. Eckige Lichter erzeugen eckige Glanzflecken, deshalb runde. Vor dunklem Hintergrund wirkt das Gelee trüb, darum lebt Mochipo immer in einer hellen Umgebung, die durchschimmern darf. Ein Herzkern wurde getestet und verworfen.

**Pipeline:** `blender/base.py` (Grundfigur, Rig, Material, Licht, Kamera) → `blender/forms.py` (Formen als Parameter) → `blender/anims.py` (Animationen am Rig) → `blender/render.py` (headless) → `tools/pack.ts` (Sprite-Sheets, WebP, JSON nach `public/sprites/`). Läuft lokal auf Philipps Rechner (CachyOS, Werkzeuge über paru).

**Hintergründe:** Zimmer (Standard), Wiese (Spielen), Nacht (Schlaf). Bodenschatten wird mitgerendert.

## Architektur

Statische Web-App ohne Backend. Vercel liefert nur Dateien aus.

```
Oberfläche (Preact) ──Aktionen──▶ Spielkern simulate() ──Zustand──▶ Szene (Canvas)
                                        ▲ │
                                laden   │ ▼ speichern
                                   Speicher (IndexedDB)
Service Worker: Offline-Cache für App und Sprites
Blender-Pipeline (lokal) → Build/Deploy → Vercel (statisch, Bots gesperrt)
```

| Bereich | Wahl |
| --- | --- |
| Laufzeit / Build | Node 26, Vite, TypeScript (strict) |
| Oberfläche | Preact mit `@preact/signals` |
| Szene | Canvas 2D mit eigenem Sprite-Player |
| Speicher | IndexedDB über `idb` |
| Offline / Installation | Service Worker + Web-App-Manifest |
| Tests | Vitest (Kern), Playwright (Ende-zu-Ende im Zeitraffer) |
| Werkzeuge | npm, Biome |
| Hosting | Vercel, Projekt `mochipo`, `mochipo.tavra.de` |

## Datenmodell

Alles in IndexedDB. Beim ersten Start `navigator.storage.persist()`. Jeder Datensatz trägt eine Schema-Version.

| Bereich | Inhalt | Lebensdauer |
| --- | --- | --- |
| `pet` | aktuelles Tier: Startwert, Schlüpfzeit, Name | bis zum Tod |
| `log` | alle Aktionen mit Zeitstempel | bis zum Tod |
| `snapshot` | zuletzt berechneter Zustand + Minutenindex | laufend überschrieben |
| `companions` | Erinnerungen an verstorbene Tiere | dauerhaft |
| `unlocks` | gesehene Formen für die Galerie | dauerhaft |
| `settings` | Ton an/aus, Sprache, Entwickler-Schalter | dauerhaft |

```typescript
type Stage = 'egg' | 'baby' | 'child' | 'teen' | 'adult' | 'senior';
type Health = 'healthy' | 'sick' | 'critical' | 'dead';

interface Pet {
  schema: 1;
  id: string;          // zufällige UUID
  seed: number;        // Startwert für den Zufall
  name: string;
  hatchedAt: number;   // Unix-Zeit in ms
}

interface CareAction {
  at: number;
  kind: 'meal' | 'snack' | 'play' | 'clean' | 'medicine'
      | 'lightOff' | 'lightOn' | 'praise' | 'scold' | 'pet';
  result?: 'won' | 'lost';
}

interface PetState {
  minute: number;
  stage: Stage;
  form: FormId;
  fullness: 0 | 1 | 2 | 3 | 4;
  mood: 0 | 1 | 2 | 3 | 4;
  poops: 0 | 1 | 2 | 3 | 4;
  weight: number;
  discipline: number;
  health: Health;
  asleep: boolean;
  lightOn: boolean;
  careMistakes: number;
  affection: number;
  whining: boolean;
}

interface Companion {
  name: string;
  form: FormId;
  ageDays: number;
  cause: 'oldAge' | 'hunger' | 'sickness';
  diedAt: number;
}
```

`simulate(pet, log, snapshot, now)` ist eine reine Funktion ohne Zugriff auf Browser, Speicher oder Uhr.

## UI und Screens

Hochformat fürs Handy, auf dem Desktop mittig. Rahmen dunkel (rgb(18,18,18)), Szene hell.

1. **Hauptbildschirm:** Szene, Aktionsleiste mit sieben Symbolen (Füttern, Spielen, Saubermachen, Medizin, Licht, Erziehen, Status). Antippen von Mochipo = Streicheln.
2. **„Während du weg warst …“:** kurze Karte nach längerer Pause.
3. **Status:** Sattheit und Laune als Symbole, Alter, Gewicht, Erziehung, Stufe.
4. **Minispiel:** Vollbild in der Wiesen-Umgebung, fünf Runden.
5. **Schlüpfen:** Ei wackelt, Mochipo schlüpft, Namen vergeben.
6. **Entwicklung:** Leuchten, neue Form, Name der Form.
7. **Abschied:** wird zum Licht, Erinnerungskarte, „Neues Ei“.
8. **Bisherige Gefährten:** Liste und Galerie, ungesehene Formen als Silhouette.
9. **Einstellungen:** Ton, Infos, Installationshinweis.

Regeln: Tippflächen ≥ 48 × 48 px, nicht mögliche Aktionen ausgegraut; ohne Lesen spielbar; Ton standardmäßig an mit Stummschalter; Vibration bei Rufen auf Android; Systemschriften; `prefers-reduced-motion` respektieren.

## Spätere Versionen

- Push-Nachrichten über einen kleinen Server mit anonymem Fahrplan (Gerät schickt nur Zeitpunkte, Server sendet zur rechten Zeit)
- Umzugs-Code per QR für Gerätewechsel und Backup
- Besuche: zwei Mochipos treffen sich per Link oder QR
- weitere Minispiele, Jahreszeiten, Wetter, Tag-Nacht-Wechsel nach echter Uhrzeit
- weitere Sprachen (Texte sind von Anfang an übersetzbar)
