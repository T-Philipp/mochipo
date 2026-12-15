# Roadmap Mochipo Version 1

Fünf Phasen, jede endet mit einem Prüfpunkt, den Philipp abnimmt. Der Spielkern kommt vor der Grafik: Erst wenn ein ganzes Leben im Zeitraffer stimmt, lohnt sich die Arbeit an über hundert Animationen. Feste Termine gibt es bewusst nicht.

Jede Aufgabe ist so geschnitten, dass eine Claude-Sitzung sie abschließen kann. Die Phasen werden der Reihe nach abgearbeitet, auch wenn Phase 3 fachlich nur an Phase 0 hängt.

## Status-Regeln

- Status-Werte: `offen` · `in Arbeit · <Wer> · <Datum>` · `blockiert: <Grund>` · `erledigt · <Datum>`
- **Strikte Reihenfolge:** Aufgaben werden genau in der Reihenfolge der Übersicht abgearbeitet. Eine Aufgabe startet erst, wenn **alle** Aufgaben und Prüfpunkte davor erledigt sind – nicht nur die unter „Abhängig von“. Die Spalte „Abhängig von“ zeigt nur die fachlichen Abhängigkeiten.
- Zu Beginn den Status auf `in Arbeit` setzen (siehe `CLAUDE.md`). Es arbeitet immer nur eine Sitzung gleichzeitig.
- Akzeptanzkriterien als `- [x]` abhaken. Erst wenn alle abgehakt sind, ist die Aufgabe `erledigt`.
- Neue Aufgaben werden mit der nächsten freien Nummer in der passenden Phase ergänzt – nie umnummerieren.

## Übersicht

| ID | Aufgabe | Abhängig von | Status |
| --- | --- | --- | --- |
| M0.1 | Repository und Projekt-Dokumente | – | erledigt · 2026-12-15 |
| M0.2 | Projekt-Grundgerüst | M0.1 | erledigt · 2026-12-15 |
| M0.3 | i18n-Grundlage | M0.2 | erledigt · 2026-12-15 |
| M0.4 | Vercel, Domain, Bot-Sperre | M0.2 | erledigt · 2026-12-15 |
| M0.5 | CI und Doku-Wächter | M0.2 | erledigt · 2026-12-15 |
| M0.8 | Grafik-Durchstich: Ebenen im Browser verformen | M0.2 | in Arbeit · Claude Code (Fable, Arbeits-Mac) · 2026-12-15 · Prototyp fertig, wartet auf Philipps Urteil |
| M0.6 | Grunddesign als Entwurf | M0.8 | offen |
| M0.7 | Offene Konzeptpunkte entscheiden | M0.1 | offen |
| **P0** | **Prüfpunkt: Grunddesign und offene Punkte abgenommen** | M0.1–M0.8 | offen |
| M1.1 | Typen und Balancing-Konfiguration | P0 | offen |
| M1.2 | Deterministischer Zufall | M1.1 | offen |
| M1.3 | Minutentakt | M1.2 | offen |
| M1.4 | Aktionen einspielen | M1.3 | offen |
| M1.5 | Pflegefehler | M1.4 | offen |
| M1.6 | Krankheit, kritisch, Tod | M1.5 | offen |
| M1.7 | Quengeln und Erziehung | M1.4 | offen |
| M1.8 | Entwicklungsbaum und Lebensdauer | M1.5, M1.7 | offen |
| M1.13 | Urlaubs-Modus im Kern | M1.4 | offen |
| M1.9 | simulate() mit Snapshots | M1.6, M1.8, M1.13 | offen |
| M1.10 | Ereignisse und Vorausschau | M1.9 | offen |
| M1.11 | Lebenslauf-Simulator für das Balancing | M1.9 | offen |
| M1.12 | Debug-Ansicht mit Zeitraffer | M1.9 | offen |
| **P1** | **Prüfpunkt: ein komplettes Leben im Zeitraffer verläuft stimmig** | M1.1–M1.13 | offen |
| M2.1 | App-Shell und Screen-Navigation | P1 | offen |
| M2.2 | Speicher-Adapter | P1 | offen |
| M2.3 | Szene und Sprite-Player mit Platzhaltern | M2.1 | offen |
| M2.4 | Aktionsleiste | M2.2, M2.3 | offen |
| M2.5 | Status-Screen | M2.4 | offen |
| M2.6 | Minispiel | M2.4 | offen |
| M2.7 | Lebenszyklus-Screens | M2.4 | offen |
| M2.8 | „Während du weg warst …“ | M2.4, M1.10 | offen |
| M2.9 | PWA: offline und installierbar | M2.1 | offen |
| M2.10 | Einstellungen und Töne (Platzhalter) | M2.4 | offen |
| M2.13 | Export und Import | M2.2, M2.10 | offen |
| M2.11 | End-to-End-Test im Zeitraffer | M2.4–M2.10, M2.13 | offen |
| M2.14 | Content-Security-Policy und Sicherheits-Header | M2.9 | offen |
| M2.12 | Produktiv-Deploy | M2.11, M2.14, M0.4 | offen |
| **P2** | **Prüfpunkt: eine Testwoche mit der Familie** | M2.1–M2.14 | offen |
| M3.1 | Grundfigur als Skript | P0 | offen |
| M3.2 | Rig für Körper, Augen, Mund | M3.1 | offen |
| M3.9 | Alle Formen ausgestalten | M0.6, M0.7 | offen |
| M3.3 | Formen-Generator | M3.2, M3.9 | offen |
| M3.4 | Animationen | M3.2 | offen |
| M3.5 | Headless-Rendering | M3.3, M3.4 | offen |
| M3.6 | Sprite-Packer | M3.5, M2.3 | offen |
| M3.7 | Hintergründe und Requisiten | M3.1 | offen |
| M3.8 | Einbau und Performance | M3.6, M3.7, M2.12 | offen |
| **P3** | **Prüfpunkt: alle Sprites im Spiel, läuft flüssig auf Android und iPhone** | M3.1–M3.9 | offen |
| M4.1 | Geräusche | P3 | offen |
| M4.2 | Balancing aus der Testwoche | P2 | offen |
| M4.7 | Push-Nachrichten: Entscheidung nach der Testwoche | P2 | offen |
| M4.3 | Galerie „Bisherige Gefährten“ final | P3 | offen |
| M4.4 | Barrierearmut | P3 | offen |
| M4.5 | Abschlusstest | M4.1–M4.4, M4.7 | offen |
| M4.6 | Release Version 1.0 | M4.5 | offen |

---

## Phase 0 · Vorbereitung

### M0.1 Repository und Projekt-Dokumente

Repository `T-Philipp/mochipo` (öffentlich) mit `CLAUDE.md`, `README.md` und `docs/` anlegen. Damit hat jede Claude-Sitzung auf jedem Gerät nach `git pull` den vollen Kontext.

- [x] `CLAUDE.md` mit Pflichtablauf, Konventionen, Commit-Regeln
- [x] `docs/konzept.md`, `docs/roadmap.md`, `docs/entscheidungen.md`, `docs/stand.md`, `docs/i18n.md`
- [x] Repository auf GitHub angelegt (öffentlich), erster Commit als `Philipp <philipp@tavra.de>` gepusht

### M0.2 Projekt-Grundgerüst

Vite-Projekt mit TypeScript (`strict`, `noUncheckedIndexedAccess`), Preact und `@preact/signals` auf Node 26, Paketmanager npm. Ordnerstruktur laut `CLAUDE.md`. Biome als Linter und Formatter. Vitest und Playwright installieren.

- [x] `npm run dev` startet eine leere Seite mit dunklem Rahmen rgb(18,18,18)
- [x] `npm run check` führt Typprüfung, Linter und Tests aus und ist grün
- [x] `npm run build` erzeugt einen statischen Build in `dist/`
- [x] `engines.node` in `package.json` auf `>=26`, `.nvmrc` mit `26`
- [x] Alle Abhängigkeiten in der neuesten Version
- [x] Ordner `src/core`, `src/i18n`, `src/store`, `src/scene`, `src/ui`, `blender`, `tools` angelegt (mit kurzer README je Ordner)

### M0.3 i18n-Grundlage

Textsystem nach `docs/i18n.md` bauen, bevor der erste UI-Text entsteht.

- [x] `src/i18n/de.ts` als Referenz-Wörterbuch, typisiert
- [x] `t(key, params?)` mit Typprüfung der Schlüssel und Parameter
- [x] Mehrzahl über `Intl.PluralRules`, Zahlen und Daten über `Intl.NumberFormat` und `Intl.DateTimeFormat`
- [x] Sprache aus `navigator.languages`, Rückfall `de`
- [x] Prüfskript `npm run check:i18n`: findet Texte direkt in JSX (fehlende Schlüssel in anderen Sprachen prüfen Typ `Messages` und ein Vollständigkeitstest); Teil von `npm run check`
- [x] Unit-Tests für `t()`, Platzhalter und Mehrzahl

### M0.4 Vercel, Domain, Bot-Sperre

- [x] Vercel-Projekt `mochipo`, verbunden mit dem GitHub-Repository (Projekt-ID `prj_E1nDLn0FTN92HBCS98XZmFsEXAAt`, Node 26.x)
- [x] Domain `mochipo.tavra.de` mit HTTPS (tavra.de liegt per NS bei Vercel, kein DNS-Eintrag bei INWX nötig) – live geprüft 2026-12-15
- [x] `public/robots.txt` mit `Disallow: /` für alle
- [x] Header `X-Robots-Tag: noindex, nofollow, …` für alle Pfade (in `vercel.json`) – live geprüft für `/` und `/robots.txt`
- [x] KI-Bots und Crawler blockiert: Firewall „AI Crawlers“ und „AI Assistants“ → Deny, „Bot Protection“ → Challenge (im Dashboard gesetzt); Such- und Archiv-Crawler zusätzlich per Route in `vercel.json` → Deny. Geprüft: Clients ohne JavaScript (z. B. `curl`) bekommen 429 (Challenge)
- [x] Vorschau-Deployments geschützt (Vercel Authentication für alles außer der eigenen Domain)

### M0.5 CI und Doku-Wächter

Sorgt dafür, dass die Dokumentation automatisch mitgezogen wird, egal auf welchem Gerät gearbeitet wird.

- [x] GitHub Action: `npm run check` bei jedem Push und Pull Request (`.github/workflows/check.yml`) – erster Lauf am 2026-12-15 grün
- [x] Doku-Wächter (Skript `tools/doc-guard.ts`): Wenn ein Commit-Bereich Dateien unter `src/`, `blender/` oder `tools/` ändert, aber `docs/stand.md` nicht, schlägt die Prüfung fehl (Regel getestet in `tools/doc-guard-rule.test.ts`)
- [x] Lokaler Git-Hook, der dieselbe Prüfung vor dem Commit macht (in einer Testkopie geprüft: blockiert, bis `docs/stand.md` mit drin ist)
- [x] Automatische Einrichtung: `npm install` aktiviert den Git-Hook und lädt Playwright-Chromium (`tools/setup.ts` als `prepare`), übersprungen in CI und auf Vercel, Fehler brechen die Installation nicht ab; `.npmrc` mit `engine-strict` stoppt bei falscher Node-Version

### M0.8 Grafik-Durchstich: Ebenen im Browser verformen

Prüft den Grafikweg, bevor das Grunddesign entsteht (Entscheidung vom 2026-12-15). Blender liefert die Figur aus Testrender 04 als Standbild-Ebenen, der Browser verformt sie. Zum Vergleich läuft dieselbe Figur als vorgerenderte Bildfolge nach bisherigem Plan. Steht in der Übersicht vor M0.6.

- [x] Ebenen aus Blender per Skript (Körper, Gesicht, Augen) samt Ankerpunkten – `blender/durchstich.py`
- [x] Prototyp im Browser: mehrere Stimmungen und Aktionen als Animationsdaten, Reaktion auf Antippen und Ziehen – `src/spike/`, erreichbar über `/?durchstich`
- [x] Vergleich mit einer vorgerenderten Bildfolge derselben Figur (Hüpfen, 16 Bilder)
- [x] Messwerte in `docs/stand.md`: Datenmenge, Bilder pro Sekunde, Rechenzeit (bisher nur am Desktop gemessen)
- [ ] Von Philipp auf iPhone und Android angesehen
- [ ] Grafikweg von Philipp entschieden, Eintrag in `docs/entscheidungen.md`; Folgen nachgezogen: Phase 3 und M2.3 in dieser Roadmap, Abschnitte Sprites, Pipeline und Architektur in `docs/konzept.md`, Stack in `CLAUDE.md` (nach Absprache); `src/spike/`, `public/durchstich/`, die `spike`-Texte und die Weiche in `src/main.tsx` aufgelöst

### M0.6 Grunddesign als Entwurf

Legt die Richtung fest, bevor der Kern entsteht – bewusst als Entwurf, nicht ausgearbeitet (Entscheidung vom 2026-12-15). Ergebnis in `docs/design.md` und Bildern in `docs/bilder/`. Das Aussehen aller Formen folgt erst in M3.9.

- [ ] Mochipo in ein bis zwei Formen
- [ ] Hintergründe: Zimmer, Wiese, Nacht (auch im Dunkeln darf das Gelee nicht trüb wirken)
- [ ] UI und UX: Hauptbildschirm mit Aktionsleiste, Status, Abläufe für Schlüpfen, Entwicklung und Abschied
- [ ] Layout auf dem Desktop und im Querformat (Handy ist entschieden: vollflächig; Tendenz für den Desktop: Platz nutzen)
- [ ] Animationen: Liste und erster Entwurf der wichtigsten Stimmungen und Aktionen
- [ ] Von Philipp abgenommen

### M0.7 Offene Konzeptpunkte entscheiden

Philipp entscheidet, Claude bereitet Optionen vor. Ergebnisse in `docs/entscheidungen.md`.

- [ ] Minispiel (noch nicht besprochen; der frühere Vorschlag „Wohin hüpft Mochipo?“ ist nicht gesetzt)
- [ ] Stil-Baum als Daten: Formenliste mit IDs, Charakterzügen, Schwellen und Schlafzeiten; Bedingungen für Reifeform und Geheimformen
- [ ] Urlaubs-Modus: Dauer und Grenzen
- [ ] Herkunft der Geräusche: selbst erzeugt oder freie Sounds (CC0)
- [x] Gnadenfrist bis zum Tod: 30 wache Stunden bestätigt (2026-12-15), die Fristen ruhen im Schlaf
- [x] Licht-Regel, Abwesenheit, Loben, Heilen, Zuwendungs-Bonus, Startwerte für Krankheit und Gewicht (2026-12-15, siehe `docs/entscheidungen.md`)
- [x] Zeitzone über das Log, Snapshot als Wahrheit mit Regelversion (2026-12-15)

Der Grafikweg (früher „Sprite-Aufbau“) wird in M0.8 entschieden. Die abgehakten Punkte wurden am 2026-12-15 in der Überprüfung aller Entscheidungen vorgezogen; die Aufgabe selbst bleibt offen, bis die übrigen Punkte entschieden sind.

### Prüfpunkt P0

- [ ] Grafikweg entschieden (M0.8)
- [ ] Grunddesign als Entwurf abgenommen (M0.6)
- [ ] Offene Konzeptpunkte entschieden (M0.7)

---

## Phase 1 · Spielkern

Alles in `src/core/`, rein funktional, vollständig getestet. Grafik gibt es hier noch nicht.

### M1.1 Typen und Balancing-Konfiguration

- [ ] Typen `Pet`, `CareAction`, `PetState`, `Stage`, `Health`, `FormId`, `Companion` laut Konzept
- [ ] `PetState` vollständig: alle Timer, Pflegefehler je Stufe und gesamt, Charakterzüge, gelebte Minuten getrennt von der Uhrzeit
- [ ] Snapshot mit Regelversion; Log-Einträge für UTC-Versatz und Urlaubs-Modus
- [ ] `balance.ts` mit allen Zahlen aus dem Konzept (Abbauraten, Schwellen, Dauern, Wahrscheinlichkeiten)
- [ ] `forms.ts` mit dem Entwicklungsbaum als Daten (nicht als if-Kaskade)

### M1.2 Deterministischer Zufall

- [ ] Zählerbasierter Zufall `rand(seed, minute, channel) → [0,1)`, z. B. über einen schnellen Hash
- [ ] Getrennte Kanäle je Ereignisart (Krankheit, Quengeln, …), damit neue Ereignisarten alte Würfe nicht verschieben
- [ ] Tests: gleiche Eingabe gibt gleiche Ausgabe; Verteilung grob gleichmäßig

### M1.3 Minutentakt

- [ ] `tick(state, minute, pet) → state` für genau eine Minute
- [ ] Abbau von Sattheit und Laune nach Stufe; im Schlaf 20 %
- [ ] Häufchen nach Mahlzeiten mit Verzögerung
- [ ] Schlafen und Aufwachen nach den Schlafzeiten der aktuellen Form, in Ortszeit über den UTC-Versatz aus dem Log
- [ ] Tests für jede Regel

### M1.4 Aktionen einspielen

- [ ] `applyAction(state, action, pet) → state | Ablehnung`
- [ ] Regeln: Mahlzeit bei voller Sattheit abgelehnt, Medizin nur bei Krankheit, Licht aus ab „müde“ (morgens von selbst an), Streicheln-Bonus höchstens einmal pro Stunde
- [ ] Gewicht und Zuwendung werden mitgeführt
- [ ] Tests für jede Aktion

### M1.5 Pflegefehler

- [ ] Sattheit oder Laune 3 Stunden auf 0 → Fehler, jeder weitere 3-Stunden-Block erneut
- [ ] Häufchen 4 Stunden liegen → Fehler
- [ ] Licht nach Beginn des Nachtschlafs 1 Stunde an → Fehler (Nickerchen zählen nicht)
- [ ] Deckel je Abwesenheit: höchstens ein Fehler je Art und Tag (Startwert)
- [ ] Zähler pro Stufe und gesamt
- [ ] Tests

### M1.6 Krankheit, kritisch, Tod

- [ ] Auslöser würfeln über den Krankheitskanal
- [ ] 12 wache Stunden krank → kritisch; 12 wache Stunden Sattheit 0 → kritisch; die Fristen ruhen im Schlaf
- [ ] Heilen nach Ursache: Mahlzeit bei Hunger, Medizin bei Krankheit
- [ ] 18 wache Stunden kritisch → Tod mit Ursache
- [ ] Natürliches Lebensende als Senior
- [ ] Tests, inklusive „Arbeitstag ohne Pflege überlebt“ und „vom ersten Problem bis zum Tod gut zwei Tage“

### M1.7 Quengeln und Erziehung

- [ ] Grundloses Quengeln würfeln, nur im Wachzustand; es wartet bis zum nächsten Besuch
- [ ] Schimpfen während des Quengelns: +25 % Erziehung; sonst Schimpfen −10 %
- [ ] Loben im „stolzen Moment“ (nach gewonnenem Spiel, nach Medizin): +25 %; sonst wirkungslos ohne Abzug
- [ ] Tests

### M1.8 Entwicklungsbaum und Lebensdauer

- [ ] Stufenwechsel nach den Dauern im Konzept, Formwahl nach dem Stil-Baum in `forms.ts` (Charakterzüge, Daten aus M0.7)
- [ ] Reifeform im Erwachsenenalter und Geheimformen nach ihren Bedingungen
- [ ] Erwachsenendauer nach Formel `30 − min(1,5·F, 14) + min(Z, 7)` Tage (Z: ein Tag je fünf Tage mit Zuwendung), danach Senior ca. 5 Tage
- [ ] Tests: jede Form ist über einen definierten Spielverlauf erreichbar

### M1.13 Urlaubs-Modus im Kern

Steht in der Übersicht vor M1.9.

- [ ] Aktionen für Pause an und aus im Log; in der Pause stehen gelebte Minuten und alle Werte
- [ ] Grenzen laut Entscheidung aus M0.7
- [ ] Tests

### M1.9 simulate() mit Snapshots

- [ ] `simulate(pet, log, snapshot, now) → { state, snapshot, events }`
- [ ] Der Snapshot ist die Wahrheit: nie über ihn hinaus neu durchrechnen; Regelversion wird mitgeführt
- [ ] Nachholen ab Snapshot, Aktionen zeitlich korrekt eingemischt
- [ ] Uhr zurückgestellt → kein Rückwärtsrechnen
- [ ] Test: Ergebnis identisch, egal in wie vielen Teilschritten nachgeholt wird
- [ ] Test: 8 Wochen am Stück nachholen bleibt schnell genug (Zielwert in `docs/stand.md` notieren)

### M1.10 Ereignisse und Vorausschau

- [ ] `simulate` liefert eine Ereignisliste (Häufchen, Hunger, krank, Stufenwechsel, …) für „Während du weg warst“
- [ ] `predict(pet, log, snapshot, from, horizon)` liefert die nächsten Ereignisse ohne Aktionen (Grundlage für spätere Push-Nachrichten)
- [ ] Tests

### M1.11 Lebenslauf-Simulator für das Balancing

- [ ] `tools/lifesim.ts`: spielt Test-Bots mit festen Besuchszeiten (zum Beispiel Schulkind, berufstätig, dreimal am Tag, Snack-Fan) über ein ganzes Leben. Die Bots gibt es nur im Werkzeug, nicht im Spiel
- [ ] Ausgabe: Lebensdauer, erreichte Formen, Pflegefehler, Ursache des Todes, als Tabelle
- [ ] Viele Startwerte pro Profil, Verteilung der Endformen
- [ ] Ergebnis-Tabelle in `docs/balancing.md`

### M1.12 Debug-Ansicht mit Zeitraffer

- [ ] Einfache Textansicht aller Werte im Browser, Knöpfe für alle Aktionen
- [ ] Zeitraffer-Schalter (×1, ×60, ×3600) nur im Entwicklermodus
- [ ] Nicht im Produktiv-Build sichtbar

### Prüfpunkt P1

- [ ] Lebenslauf-Simulator: Wer dreimal am Tag schaut, gilt als gute Pflege; nachlässig ca. 4,5 Wochen, fürsorglich ca. 7,5 Wochen
- [ ] Jede Form wird von mindestens einem Test-Bot erreicht
- [ ] Philipp hat ein Leben im Zeitraffer durchgespielt und abgenommen

---

## Phase 2 · Spielbar (mit Platzhaltergrafik)

### M2.1 App-Shell und Screen-Navigation

- [ ] Auf dem Handy vollflächig, ohne Rahmen; Desktop laut Entscheidung aus M0.6
- [ ] Screens als Zustandsautomat (Hauptbildschirm, Status, Minispiel, Schlüpfen, Entwicklung, Abschied, Gefährten, Einstellungen)
- [ ] Systemschriften, keine fremden Server

### M2.2 Speicher-Adapter

- [ ] IndexedDB über `idb`, Bereiche laut Konzept; Snapshot mit Regelversion
- [ ] `navigator.storage.persist()` beim ersten Start
- [ ] Schema-Version mit Migrationsgerüst
- [ ] Tests mit `fake-indexeddb`

### M2.3 Szene und Sprite-Player mit Platzhaltern

- [ ] Canvas-Renderer mit Ebenen: Hintergrund, Requisiten, Mochipo, Effekte
- [ ] Sprite-Player liest Sprite-Sheet + JSON. **Hier wird das JSON-Format festgelegt** und in `docs/konzept.md` dokumentiert – die Grafik-Pipeline (M3.6) liefert genau dieses Format
- [ ] Platzhalter: farbige Blobs je Form und Stimmung, aus Code erzeugt
- [ ] Hochauflösend (devicePixelRatio), `prefers-reduced-motion` beachten

### M2.4 Aktionsleiste

- [ ] Sieben Aktionen als große Symbole (mindestens 48 × 48 px), nicht mögliche ausgegraut
- [ ] Antippen von Mochipo = Streicheln
- [ ] Jede Aktion landet im Log und läuft durch `simulate`

### M2.5 Status-Screen

- [ ] Sattheit und Laune als Symbole, Alter, Gewicht, Erziehung, Stufe – ohne Lesen verständlich

### M2.6 Minispiel

- [ ] Nach Entscheidung aus M0.7, fünf Runden, Ergebnis als Aktion im Log

### M2.7 Lebenszyklus-Screens

- [ ] Installationshinweis vor dem ersten Ei (iPhone: Safari und installierte App haben getrennte Speicher)
- [ ] Schlüpfen mit Namensvergabe
- [ ] Entwicklungsmoment mit Name der neuen Form
- [ ] Abschied: wird zum Licht, Erinnerungskarte, „Neues Ei“
- [ ] „Bisherige Gefährten“: Liste und Galerie, ungesehene Formen als Silhouette mit Hinweis

### M2.8 „Während du weg warst …“

- [ ] Karte beim Öffnen nach längerer Pause, gebaut aus den Ereignissen von `simulate`
- [ ] Texte über i18n mit Mehrzahl („einmal / zweimal / 3-mal“)

### M2.9 PWA: offline und installierbar

- [ ] Manifest, Icons (vorläufig aus Testrender 04), Service Worker
- [ ] Startet offline nach dem ersten Besuch
- [ ] Hinweis zur Installation, auf dem iPhone mit Anleitung „Zum Home-Bildschirm“
- [ ] Geprüft: „Bot Protection → Challenge“ stört weder Installation noch Offline-Start noch Aktualisierung; der Service Worker speichert keine Challenge-Antworten

### M2.10 Einstellungen und Töne (Platzhalter)

- [ ] Ton an/aus, Info-Seite, Urlaubs-Modus
- [ ] Kurze Vibration bei Rufen auf Android

### M2.13 Export und Import

Steht in der Übersicht vor M2.11.

- [ ] Eigene Daten (Tier, Gefährten, freigeschaltete Formen) als Datei sichern und wieder einlesen
- [ ] Import prüft Schema- und Regelversion
- [ ] Tests

### M2.11 End-to-End-Test im Zeitraffer

- [ ] Playwright spielt ein Leben im Zeitraffer vom Ei bis zum Abschied
- [ ] Läuft in CI

### M2.14 Content-Security-Policy und Sicherheits-Header

Steht in der Übersicht vor M2.12.

- [ ] CSP in `vercel.json`: nur eigene Quellen, nichts von fremden Servern
- [ ] `Referrer-Policy`, `X-Content-Type-Options`, `Permissions-Policy`
- [ ] Im Browser geprüft: keine CSP-Verstöße in App und Service Worker

### M2.12 Produktiv-Deploy

- [ ] `mochipo.tavra.de` zeigt die spielbare Version
- [ ] Mit Philipp entschieden, ob Produktion ab P2 nur noch von einem Tag oder Release-Branch deployt
- [ ] Getestet auf Android (Chrome) und iPhone (Safari), als installierte App

### Prüfpunkt P2

- [ ] Eine Woche Test in der Familie
- [ ] Rückmeldungen gesammelt in `docs/feedback.md`

---

## Phase 3 · Grafik (Blender-Pipeline)

Alles als Python-Skripte unter `blender/`, reproduzierbar ohne Handarbeit. Ausgangspunkt ist der Look von Testrender 04 (siehe `docs/konzept.md`). Die Aufgaben beschreiben den bisherigen Plan mit Vollbild-Sprites; nach der Entscheidung aus M0.8 werden sie angepasst.

### M3.1 Grundfigur als Skript

- [ ] `blender/base.py` baut Körper, Augen, Bäckchen, Mund, Material, Licht, Kamera, Freestyle-Kontur
- [ ] Render entspricht Testrender 04 (ohne Herz, Alpha ca. 0,82)

### M3.2 Rig für Körper, Augen, Mund

- [ ] Körper: Gitter (Lattice) und Shape Keys für Stauchen, Dehnen, Zerfließen, Aufplustern
- [ ] Augen: Shape Keys für offen, Bogen-Lachen, halb zu, zu, Spirale, groß-feucht, zusammengekniffen; Blickrichtung, Blinzeln
- [ ] Mund und Bäckchen: einfache Shape Keys

### M3.9 Alle Formen ausgestalten

Früher M0.6. Steht in der Übersicht vor M3.3. Ergebnis in `docs/formen.md` und Testrenders in `docs/bilder/`.

- [ ] Je Form: ID, Anzeigename (als i18n-Schlüssel), Stufe, Farbe, Proportion, Merkmale (Zipfel, Tropfrand, Muster, Accessoire), Augenstil
- [ ] Mindestens ein Testrender je Form aus Blender
- [ ] Baby und Kind in klarer Grundform, Erwachsene klar unterscheidbar, Reife- und Geheimformen besonders
- [ ] Von Philipp abgenommen

### M3.3 Formen-Generator

- [ ] `blender/forms.py` erzeugt alle Formen aus `docs/formen.md` (Parameter als Daten)
- [ ] Senior-Variante je Erwachsenenform

### M3.4 Animationen

- [ ] `blender/anims.py`: 9 Stimmungen, alle Aktions-Animationen, Lebenszyklus (siehe Konzept)
- [ ] Gleiche Animation funktioniert für alle Formen

### M3.5 Headless-Rendering

- [ ] `blender -b -P blender/render.py -- --form X --anim Y` und Komplettlauf
- [ ] 12 Bilder pro Sekunde, 512 × 512 px, transparent

### M3.6 Sprite-Packer

- [ ] `tools/pack.ts`: Einzelbilder → Sprite-Sheet (WebP) + JSON im Format aus M2.3
- [ ] Ausgabe nach `public/sprites/`

### M3.7 Hintergründe und Requisiten

- [ ] Zimmer, Wiese, Nacht im selben Stil
- [ ] Napf, Snack, Häufchen, Schaum, Medizin, Zzz als eigene Sprites
- [ ] Bodenschatten für Mochipo

### M3.8 Einbau und Performance

- [ ] Platzhalter ersetzt
- [ ] Sprites je Form erst bei Bedarf laden
- [ ] Flüssig auf einem Mittelklasse-Android und einem iPhone, Speicherbedarf und Ladezeit in `docs/stand.md` notiert

---

## Phase 4 · Feinschliff und Version 1

### M4.1 Geräusche

- [ ] Kurze Töne für Aktionen, Rufe, Entwicklung, Abschied – Herkunft nach Entscheidung aus M0.7

### M4.2 Balancing aus der Testwoche

- [ ] Rückmeldungen aus `docs/feedback.md` ausgewertet, Werte in `balance.ts` angepasst
- [ ] Lebenslauf-Simulator erneut laufen lassen, `docs/balancing.md` aktualisiert

### M4.7 Push-Nachrichten: Entscheidung nach der Testwoche

Steht in der Übersicht nach M4.2.

- [ ] Rückmeldungen aus der Testwoche zum Vergessen ausgewertet
- [ ] Philipp entscheidet: Push vor oder nach Version 1.0
- [ ] Falls davor: neue Aufgaben für den Fahrplan-Dienst (siehe `docs/konzept.md`, „Spätere Versionen“)

### M4.3 Galerie „Bisherige Gefährten“ final

- [ ] Echte Sprites, Silhouetten für ungesehene Formen

### M4.4 Barrierearmut

- [ ] `prefers-reduced-motion`: weniger Hüpfen, keine Funken
- [ ] Bedienelemente mit zugänglichen Namen (über i18n)
- [ ] Ausreichende Kontraste im Rahmen

### M4.5 Abschlusstest

- [ ] Android und iPhone als installierte App, offline, ein vollständiges Leben im Zeitraffer
- [ ] Ein echtes Leben läuft mindestens eine Woche ohne Fehler

### M4.6 Release Version 1.0

- [ ] Git-Tag `v1.0.0`, Abschnitt in `docs/stand.md`
- [ ] Link an Familie und Freunde
