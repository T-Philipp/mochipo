# Roadmap Mochipo Version 1

Sechs Phasen (0 bis 5), jede endet mit einem Prüfpunkt, den Philipp abnimmt; Phase 2 hat keinen eigenen mehr, ihre Testwoche ist seit der Neuordnung P4. Der Spielkern kommt vor der Grafik: Erst wenn ein ganzes Leben im Zeitraffer stimmt, lohnt sich die Arbeit an über hundert Animationen. Feste Termine gibt es bewusst nicht.

Jede Aufgabe ist so geschnitten, dass eine Claude-Sitzung sie abschließen kann. Die Phasen werden der Reihe nach abgearbeitet, auch wenn Phase 3 fachlich nur an Phase 0 hängt.

**Seit 2026-12-17 kommt Phase 3 vor der Testwoche:** Die Familie testet nur ein fertiges Spiel; Alpha-Tests übernehmen die Bots des Lebenslauf-Simulators (Philipp, Entscheidungslog).

**Neuordnung am 2026-12-18 (Philipp):** Die offenen Aufgaben tragen die Nummer der Phase, in der sie jetzt stehen, fortlaufend in der Reihenfolge der Abarbeitung. Erledigte Aufgaben behalten ihre Nummer, damit Sitzungsprotokoll und Entscheidungslog stimmen. Alte Nummern in älteren Einträgen:

| bis 2026-12-18 | jetzt |
| --- | --- |
| M2.19 Erziehung | M3.15 |
| M3.4 Animationen und Ausdrücke | M3.16 Verhalten und Ausdruck |
| M3.2 Augenzustände | M3.17 |
| M3.9 Alle Formen, M3.3 Formen-Generator | M3.18 |
| M3.11 Ei ausgestalten | M3.19 |
| M3.7 Hintergründe, Requisiten | M3.20 |
| M3.8 Einbau, M4.3 Galerie | M3.21 |
| M3.5 Headless-Rendering, M3.6 Ebenen-Packer | entfallen (erledigt durch die Pipeline) |
| M4.1 Geräusche | M4.1 (jetzt vor der Testwoche) |
| M4.4 Barrierearmut | M4.2 |
| M2.16 Großes Aufräumen | M4.3 |
| P2 Testwoche | P4 |
| M4.2 Balancing, M4.7 Push, M4.5 Abschlusstest, M4.6 Release | M5.1, M5.2, M5.3, M5.4 |

## Status-Regeln

- Status-Werte: `offen` · `in Arbeit · <Wer> · <Datum>` · `blockiert: <Grund>` · `erledigt · <Datum>`
- **Strikte Reihenfolge:** Aufgaben werden genau in der Reihenfolge der Übersicht abgearbeitet. Eine Aufgabe startet erst, wenn **alle** Aufgaben und Prüfpunkte davor erledigt sind – nicht nur die unter „Abhängig von“. Die Spalte „Abhängig von“ zeigt nur die fachlichen Abhängigkeiten.
- Zu Beginn den Status auf `in Arbeit` setzen (siehe `CLAUDE.md`). Es arbeitet immer nur eine Sitzung gleichzeitig.
- Akzeptanzkriterien als `- [x]` abhaken. Erst wenn alle abgehakt sind, ist die Aufgabe `erledigt`.
- Neue Aufgaben werden mit der nächsten freien Nummer in der Phase ergänzt, in der sie abgearbeitet werden. Erledigte Aufgaben werden nie umnummeriert; offene nur nach Absprache mit Philipp (wie bei der Neuordnung am 2026-12-18), dann mit Tabelle „alt → neu“.

## Übersicht

| ID | Aufgabe | Abhängig von | Status |
| --- | --- | --- | --- |
| M0.1 | Repository und Projekt-Dokumente | – | erledigt · 2026-12-15 |
| M0.2 | Projekt-Grundgerüst | M0.1 | erledigt · 2026-12-15 |
| M0.3 | i18n-Grundlage | M0.2 | erledigt · 2026-12-15 |
| M0.4 | Vercel, Domain, Bot-Sperre | M0.2 | erledigt · 2026-12-15 |
| M0.5 | CI und Doku-Wächter | M0.2 | erledigt · 2026-12-15 |
| M0.8 | Grafik-Durchstich: Ebenen im Browser verformen | M0.2 | erledigt · 2026-12-15 |
| M0.6 | Grunddesign als Entwurf | M0.8 | erledigt · 2026-12-15 |
| M0.7 | Offene Konzeptpunkte entscheiden | M0.1 | erledigt · 2026-12-15 |
| **P0** | **Prüfpunkt: Grunddesign und offene Punkte abgenommen** | M0.1–M0.8 | erledigt · 2026-12-15 |
| M1.1 | Typen und Balancing-Konfiguration | P0 | erledigt · 2026-12-16 |
| M1.2 | Deterministischer Zufall | M1.1 | erledigt · 2026-12-16 |
| M1.3 | Minutentakt | M1.2 | erledigt · 2026-12-16 |
| M1.4 | Aktionen einspielen | M1.3 | erledigt · 2026-12-16 |
| M1.5 | Pflegefehler | M1.4 | erledigt · 2026-12-16 |
| M1.6 | Krankheit, kritisch, Tod | M1.5 | erledigt · 2026-12-16 |
| M1.7 | Quengeln und Erziehung | M1.4 | erledigt · 2026-12-16 |
| M1.8 | Entwicklungsbaum und Lebensdauer | M1.5, M1.7 | erledigt · 2026-12-16 |
| M1.13 | Urlaubs-Modus im Kern | M1.4 | erledigt · 2026-12-16 |
| M1.9 | simulate() mit Snapshots | M1.6, M1.8, M1.13 | erledigt · 2026-12-16 |
| M1.12 | Werkbank am echten Kern, mit Zeitraffer | M1.9 | erledigt · 2026-12-16 |
| M3.10 | Ei: Entwurf in Blender (vorgezogen) | P0 | erledigt · 2026-12-16 |
| M1.10 | Ereignisse und Vorausschau | M1.9 | erledigt · 2026-12-16 |
| M1.11 | Lebenslauf-Simulator für das Balancing | M1.9 | erledigt · 2026-12-16 |
| **P1** | **Prüfpunkt: ein komplettes Leben im Zeitraffer verläuft stimmig** | M1.1–M1.13 | erledigt · 2026-12-16 |
| M2.1 | App-Shell und Screen-Navigation | P1 | erledigt · 2026-12-16 |
| M2.2 | Speicher-Adapter | P1 | erledigt · 2026-12-16 |
| M2.3 | Szene mit verformten Ebenen | M2.1 | erledigt · 2026-12-16 |
| M3.12 | Formen: Blättchen und Merkmale, Entwurf in Blender (vorgezogen) | M2.3 | erledigt · 2026-12-16 |
| M2.4 | Bedürfnis-Blasen und Pflege am Ort | M2.2, M2.3 | erledigt · 2026-12-17 |
| M2.5 | Status-Screen | M2.4 | erledigt · 2026-12-17 |
| M2.6 | Minispiel | M2.4 | erledigt · 2026-12-17 |
| M2.7 | Lebenszyklus-Screens | M2.4 | erledigt · 2026-12-17 · von Philipp abgenommen |
| M2.8 | „Während du weg warst …“ | M2.4, M1.10 | erledigt · 2026-12-17 · Platzhalter bleiben (W7: „Wird schon passen“) |
| M2.9 | PWA: offline und installierbar | M2.1 | erledigt · 2026-12-17 · live auf Android getestet |
| M2.10 | Einstellungen und Töne (Platzhalter) | M2.4 | erledigt · 2026-12-17 |
| M2.13 | ~~Export und Import~~ Neu anfangen bei unlesbarem Spielstand | M2.2, M2.10 | erledigt · 2026-12-17 · von Philipp angesehen (2026-12-19) |
| M2.15 | Etwas zu tun | M2.6, M2.7, M1.11 | erledigt · 2026-12-17 · nach Claudes Empfehlungen abgeschlossen; Feinschliff laufend beim Spielen (Philipp, 2026-12-18) |
| M2.11 | End-to-End-Test ~~im Zeitraffer~~ mit vorgespulter Uhr | M2.4–M2.10, M2.13, M2.15 | erledigt · 2026-12-17 |
| M2.14 | Content-Security-Policy und Sicherheits-Header | M2.9 | erledigt · Claude Code · 2026-12-18 |
| M2.12 | Produktiv-Deploy | M2.11, M2.14, M0.4 | erledigt · Claude Code · 2026-12-18 |
| M2.17 | Etwas, das wächst, und Neues bei jedem Besuch | M2.15 | erledigt · Claude Code · 2026-12-18 · von Philipp angesehen, AO4 bleibt |
| M2.18 | Gewicht mit Folgen | M2.17 | erledigt · Claude Code · 2026-12-18 · von Philipp angesehen (2026-12-19) |
| M3.1 | Grundfigur als Skript | P0 | erledigt · Claude Code · 2026-12-18 |
| M3.13 | Eigenart: Vorlieben statt Mengen, Formen je nach Spielstil (seit 2026-12-18 vor M3.2, AW) | M2.18 | erledigt · Claude Code · 2026-12-18 · von Philipp angesehen (2026-12-19) |
| M3.14 | Ersatzform „ausgeglichen“ je Stufe (BB) | M3.13 | erledigt · Claude Code · 2026-12-18 · von Philipp angesehen (2026-12-19) |
| M3.15 | Erziehung spürbar und verständlich (bis 2026-12-18 M2.19) | M3.14 | erledigt · 2026-12-18 |
| M3.22 | Erziehung aus vielen Faktoren (neu am 2026-12-18, BG) | M3.15 | erledigt · Claude Code · 2026-12-18 · End-to-End-Test grün mit M3.16 |
| M3.16 | Verhalten und Ausdruck (bis 2026-12-18 M3.4) | M3.22 | erledigt · Claude Code · 2026-12-18 · von Philipp angesehen |
| M3.23 | Mehr für die Erwachsenenzeit und die Küche (neu am 2026-12-18, BN) | M3.16 | erledigt · Claude Code · 2026-12-18 · von Philipp angesehen (2026-12-19) |
| M3.17 | Augenzustände und Ankerpunkte (bis 2026-12-18 M3.2) | M3.1 | erledigt · Claude Code · 2026-12-18 · von Philipp angesehen |
| M3.18 | Alle Formen ausgestalten (bis 2026-12-18 M3.9 und M3.3) | M3.13, M3.14, M3.16, M3.17, M3.23 | erledigt · Claude Code · 2026-12-18 · von Philipp abgenommen, auch Namen und Grund (BZ) |
| M3.19 | Ei als Form ausgestalten (bis 2026-12-18 M3.11) | M3.18, M3.10 | erledigt · Claude Code · 2026-12-18 · Musik „Spieluhr“ (CF), von Philipp angesehen (2026-12-19) |
| M3.20 | Hintergründe, Requisiten und Effekt-Elemente (bis 2026-12-18 M3.7) | M3.1 | erledigt · Claude Code · 2026-12-19 · alle vier Schritte von Philipp abgenommen, End-to-End-Test grün |
| M3.21 | Einbau und Performance (bis 2026-12-18 M3.8 und M4.3) | M3.18–M3.20, M2.12 | erledigt · Claude Code · 2026-12-19 |
| **P3** | **Prüfpunkt: alle Formen im Spiel, läuft flüssig auf Android und iPhone** | M3.1–M3.21 | erledigt · 2026-12-19 · von Philipp abgenommen |
| M4.1 | Geräusche (bis 2026-12-18 in Phase „Feinschliff“) | P3 | erledigt · 2026-12-20 · End-to-End-Test grün |
| M4.2 | Barrierearmut (bis 2026-12-18 M4.4) | P3 | erledigt · 2026-12-20 · nur das Nötigste (Philipp) · End-to-End-Test grün |
| M4.3 | Großes Aufräumen vor der Testwoche (bis 2026-12-18 M2.16) | M4.1, M4.2 | in Arbeit · Claude Code · 2026-12-20 |
| **P4** | **Prüfpunkt: eine Testwoche mit der Familie** (bis 2026-12-18 P2) | M4.1–M4.3 | offen |
| M5.1 | Balancing aus der Testwoche (bis 2026-12-18 M4.2) | P4 | offen |
| M5.2 | Push-Nachrichten: Entscheidung nach der Testwoche (bis 2026-12-18 M4.7) | P4 | offen |
| M5.3 | Abschlusstest (bis 2026-12-18 M4.5) | M5.1, M5.2 | offen |
| M5.4 | Release Version 1.0 (bis 2026-12-18 M4.6) | M5.3 | offen |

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
- [x] `engines.node` in `package.json` auf `>=26`, `.nvmrc` mit `26` (seit 2026-12-15 `26.x`)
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

Prüft den Grafikweg, bevor das Grunddesign entsteht (Entscheidung vom 2026-12-15). Blender liefert die Figur aus Testrender 04 als Standbild-Ebenen, der Browser verformt sie. Zum Vergleich lief dieselbe Figur als vorgerenderte Bildfolge nach dem früheren Plan; sie ist nach der Entscheidung entfernt. Steht in der Übersicht vor M0.6.

- [x] Ebenen aus Blender per Skript (Körper, Gesicht, Augen) samt Ankerpunkten – `blender/durchstich.py`
- [x] Prototyp im Browser: mehrere Stimmungen und Aktionen als Animationsdaten, Reaktion auf Antippen und Ziehen – `src/spike/`, erreichbar über `/?durchstich`
- [x] Vergleich mit einer vorgerenderten Bildfolge derselben Figur (Hüpfen, 16 Bilder)
- [x] Messwerte in `docs/stand.md`: Datenmenge, Bilder pro Sekunde, Rechenzeit (bisher nur am Desktop gemessen)
- [x] Von Philipp angesehen: MacBook Pro und Android (S23 Ultra), 2026-12-15
- [x] iPhone: Prüfung nach M2.12 verschoben – Philipp hat kein iPhone (Entscheidung vom 2026-12-15). Mit der Safari-Engine am Mac läuft die Werkbank fehlerfrei
- [x] Grafikweg von Philipp entschieden: Ebenen, im Browser verformt (2026-12-15, siehe `docs/entscheidungen.md`)
- [x] Folgen nachgezogen: Phase 3 und M2.3 in dieser Roadmap, Abschnitte Emotionen, Ebenen, Pipeline und Architektur in `docs/konzept.md`
- [x] Stack und Ordnerstruktur in `CLAUDE.md` angepasst (mit Philipps Zustimmung, 2026-12-15)

Der Prototyp in `src/spike/` bleibt bis M2.3 bestehen und dient M0.6 als Werkbank; dort wird er in `src/scene/` überführt und aufgelöst. Seit der Entscheidung vom 2026-12-16 bleibt die Werkbank als Entwickler-Werkzeug auf `src/scene/` und entfällt spätestens vor M2.12.

### M0.6 Grunddesign als Entwurf

Legt die Richtung fest, bevor der Kern entsteht – bewusst als Entwurf, nicht ausgearbeitet (Entscheidung vom 2026-12-15). Ergebnis in `docs/design.md` und Bildern in `docs/bilder/`. Das Aussehen aller Formen folgt erst in M3.9.

- [x] Ausdrucks-Baukasten in der Werkbank (`/?durchstich`): gezeichneter Mund mit sieben Formen und fließenden Übergängen, vier Augenzustände aus Blender (offen, Lachen, zu, Spirale), fünf Effekt-Bilder für sechs Effekte, elf Stimmungen, Würfeln, drei Beispiel-Charaktere (2026-12-15, von Philipp für gut befunden)
- [x] Mochipo in zwei Formen durch dieselbe Pipeline (Erwachsen aus Testrender 04 und ein Baby mit anderen Proportionen, anderer Farbe und einem Blättchen als zusätzlicher Ebene), um das Format der Ebenen zu prüfen – beide laufen mit allen Stimmungen und Charakteren ohne Sonderfall im Code (2026-12-15; Philipps Urteil zum Aussehen steht aus)
- [x] Klang-Skizze in der Werkbank: im Browser erzeugte Stimme je Form und Charakter, 13 Laute für Antippen, Hüpfen, Wackeln, alle Stimmungen und Schlaf, Mund bewegt sich zum Ton, Ton an und aus (2026-12-15; von Philipp angehört und in der zweiten, tieferen und wärmeren Fassung für gut befunden – Feinschliff später in M4.1)
- [x] Hintergründe: Zimmer, Wiese, Nacht (auch im Dunkeln darf das Gelee nicht trüb wirken) – drei Szenen als Entwurf, umschaltbar in der Werkbank (2026-12-15, von Philipp für gut befunden)
- [x] UI und UX: Hauptbildschirm, Status, Abläufe für Schlüpfen, Entwicklung und Abschied – Richtung entschieden (2026-12-15): Bedürfnis-Blasen als Status und Wegweiser, Pflege am Ort mit der Hand. Hauptbildschirm und Status als klickbarer Entwurf in der Werkbank (Knopf „Spiel“), die Abläufe beschrieben in `docs/design.md`
- [x] Layout auf dem Desktop und im Querformat: als Vorschlag beschrieben in `docs/design.md` (Szene füllt die Fläche, Bedienung in einer mittleren Spalte); gilt mit der Abnahme von M0.6
- [x] Animationen: Liste für Version 1 in `docs/design.md`, erster Entwurf der wichtigsten Stimmungen und Aktionen in der Werkbank
- [x] Von Philipp abgenommen (2026-12-15)

### M0.7 Offene Konzeptpunkte entscheiden

Philipp entscheidet, Claude bereitet Optionen vor. Ergebnisse in `docs/entscheidungen.md`.

- [x] Minispiel: „Blüten fangen“ (2026-12-15)
- [x] Stil-Baum: Formenliste mit IDs, Charakterzügen und Schlafzeiten, Bedingungen für Reifeform und Geheimformen – in `docs/konzept.md`, Abschnitt Lebenszyklus (2026-12-15). Die genauen Schwellen legt M1.1 als Startwerte fest
- [x] Urlaubs-Modus: höchstens 14 Tage am Stück, nicht im kritischen Zustand (2026-12-15)
- [x] Herkunft der Geräusche: im Browser erzeugt mit Web Audio (2026-12-15, nach dem Anhören der Klang-Skizze)
- [x] Gnadenfrist bis zum Tod: 30 wache Stunden bestätigt (2026-12-15), die Fristen ruhen im Schlaf
- [x] Licht-Regel, Abwesenheit, Loben, Heilen, Zuwendungs-Bonus, Startwerte für Krankheit und Gewicht (2026-12-15, siehe `docs/entscheidungen.md`)
- [x] Zeitzone über das Log, Snapshot als Wahrheit mit Regelversion (2026-12-15)

Der Grafikweg (früher „Sprite-Aufbau“) wurde in M0.8 entschieden. Dazu kam am 2026-12-15 die Zielgruppe: ab etwa acht Jahren, alle können lesen, trotzdem ohne Lesen spielbar.

### Prüfpunkt P0

- [x] Grafikweg entschieden (M0.8, 2026-12-15)
- [x] Grunddesign als Entwurf abgenommen (M0.6, 2026-12-15)
- [x] Offene Konzeptpunkte entschieden (M0.7, 2026-12-15)
- [x] Von Philipp abgenommen (2026-12-15)

---

## Phase 1 · Spielkern

Alles in `src/core/`, rein funktional, vollständig getestet. Grafik gibt es hier noch nicht.

### M1.1 Typen und Balancing-Konfiguration

- [x] Typen `Pet`, `CareAction`, `PetState`, `Stage`, `Health`, `FormId`, `Companion` laut Konzept – in `src/core/types.ts`; `Stage` heißt dort `StageId`. Abweichungen vom ersten Entwurf im Konzept stehen in `docs/stand.md` unter „Offene Fragen“
- [x] `PetState` vollständig: alle Timer, Pflegefehler je Stufe und gesamt (`tallies`, Summe über `careMistakes()`), Charakterzüge (Rohdaten in `style`, berechnet in `traits.ts`), gelebte Minuten getrennt von der Uhrzeit. Bis zum Speicher-Adapter (M2.2) darf der Zustand noch wachsen
- [x] Snapshot mit Regelversion; Log-Einträge für UTC-Versatz und Urlaubs-Modus, dazu ein Eintrag „Besuch“
- [x] `balance.ts` mit allen Zahlen aus dem Konzept (Abbauraten, Schwellen, Dauern, Wahrscheinlichkeiten). Wo das Konzept keine Zahl nennt, steht ein als „Annahme“ markierter Startwert
- [x] `forms.ts` mit dem Entwicklungsbaum als Daten (nicht als if-Kaskade): ein Graph aus Formen mit Übergängen; kein Code verlässt sich auf eine feste Zahl von Stufen (`checkCatalog` prüft den Katalog, Tests ergänzen eine Form und eine Stufe nur über Daten)
- [x] Erweiterbarkeit (siehe Konzept): Der Kern kennt keine Animationen, Augenzustände oder Effekte (Wächter `purity.test.ts`); gespeichert werden stabile IDs, unbekannte IDs fallen auf einen Ersatz zurück (`stageOf`, `formOf`)

### M1.2 Deterministischer Zufall

- [x] Zählerbasierter Zufall `rand(seed, minute, channel) → [0,1)`, z. B. über einen schnellen Hash – `src/core/random.ts`; dazu ein vierter, freiwilliger Wert `index` für mehrere Würfe derselben Art in einer Minute
- [x] Getrennte Kanäle je Ereignisart (Krankheit, Quengeln, …), damit neue Ereignisarten alte Würfe nicht verschieben – Kanäle sind Namen (`CHANNELS`), bisher vier
- [x] Tests: gleiche Eingabe gibt gleiche Ausgabe; Verteilung grob gleichmäßig – dazu feste Werte, seltene Ereignisse und Unabhängigkeit von Minuten, Kanälen und Startwerten

### M1.3 Minutentakt

- [x] `tick(state, pet) → state` für genau eine Minute (`src/core/tick.ts`). Die Minute wird nicht übergeben: Sie steht im Zustand, ein zweiter Wert könnte nur widersprechen. Katalog und Zahlen kommen als weitere Parameter mit Vorgabewert
- [x] Abbau von Sattheit und Laune nach Stufe; im Schlaf 20 % – ganzzahlig gerechnet
- [x] Häufchen nach Mahlzeiten mit Verzögerung (die Mahlzeit selbst kommt in M1.4)
- [x] Schlafen und Aufwachen nach den Schlafzeiten der aktuellen Form, in Ortszeit über den UTC-Versatz aus dem Log (`src/core/time.ts`); morgens geht das Licht an
- [x] Tests für jede Regel

### M1.4 Aktionen einspielen

- [x] `applyAction(state, action, pet) → state | Ablehnung` (`src/core/actions.ts`); die Ablehnung nennt einen Grund als stabile ID
- [x] Regeln: Mahlzeit bei voller Sattheit abgelehnt, Medizin nur bei Krankheit, Licht aus ab „müde“ (morgens von selbst an; seit M2.15 f ab der Zubettgehzeit, drei Stunden vor der Schlafzeit), Streicheln-Bonus höchstens einmal pro Stunde
- [x] Gewicht und Zuwendung werden mitgeführt, dazu der Spielstil für die Charakterzüge
- [x] Tests für jede Aktion – auch für Loben und Schimpfen; M1.7 bringt das Quengeln selbst

### M1.5 Pflegefehler

- [x] Sattheit oder Laune 3 Stunden auf 0 → Fehler, jeder weitere 3-Stunden-Block erneut (`src/core/mistakes.ts`, gezählt in wachen Minuten) – seit 2026-12-16 5 Stunden
- [x] Häufchen 4 Stunden liegen → Fehler (wie Hunger in Blöcken)
- [x] Licht nach Beginn des Nachtschlafs 1 Stunde an → Fehler, einmal je Nacht (Nickerchen gibt es nicht)
- [x] Deckel: höchstens ein Fehler je Art und Kalendertag am Ort (Startwert) – als Platzhalter je Tag statt je Abwesenheit
- [x] Zähler pro Stufe und gesamt
- [x] Tests

Nach der Entscheidung „Belohnen statt bestrafen“ mit dem Simulator angepasst (2026-12-16): Frist 5 Stunden, Aufwachen 6:30.

### M1.6 Krankheit, kritisch, Tod

- [x] Auslöser würfeln über den Krankheitskanal – je Auslöser ein eigener Kanal, dazu einer für die Schwere (`src/core/health.ts`)
- [x] 12 wache Stunden krank → kritisch; 12 wache Stunden Sattheit 0 → kritisch; die Fristen ruhen im Schlaf
- [x] Heilen nach Ursache: Mahlzeit bei Hunger, Medizin bei Krankheit
- [x] 18 wache Stunden kritisch → Tod mit Ursache – seit 2026-12-16 30 Stunden
- [x] Natürliches Lebensende als Senior – allgemein: am Ende der letzten Stufe des Katalogs. Die Dauer einer Stufe samt Formel der Erwachsenenzeit steht dafür schon in `src/core/lifespan.ts`
- [x] Tests, inklusive „Arbeitstag ohne Pflege überlebt“ und „vom ersten Problem bis zum Tod gut zwei Tage“ (gemessen: 52 Stunden) – seit 2026-12-16 gut drei Tage

### M1.7 Quengeln und Erziehung

- [x] Grundloses Quengeln würfeln, nur im Wachzustand; es wartet bis zum nächsten Besuch (`src/core/whining.ts`). Gesehen ist es, sobald der Spieler etwas tut oder vorbeischaut; dann läuft eine Frist in wachen Minuten
- [x] Schimpfen während des Quengelns: +25 % Erziehung; sonst Schimpfen −10 %
- [x] Loben im „stolzen Moment“ (nach gewonnenem Spiel, nach Medizin): +25 %; sonst wirkungslos ohne Abzug
- [x] Tests

### M1.8 Entwicklungsbaum und Lebensdauer

- [x] Stufenwechsel nach den Dauern im Konzept, Formwahl nach dem Stil-Baum in `forms.ts` (Charakterzüge und Formen laut Konzept, Abschnitt Lebenszyklus) – `src/core/evolve.ts`; ein fälliger Wechsel wartet, bis Mochipo wach ist
- [x] Reifeform nach 14 Tagen als Erwachsener (höchstens drei Pflegefehler, mindestens zehn Tage mit Zuwendung, seit 2026-12-16 zusätzlich 50-mal gezähltes Streicheln) und die drei Geheimformen nach ihren Bedingungen – der Stern seit dem 2026-12-16 deutlich strenger
- [x] Erwachsenendauer nach Formel `30 − min(1,5·F, 14) + min(Z, 7)` Tage (Z: ein Tag je fünf Tage mit Zuwendung), danach Senior ca. 5 Tage
- [x] Tests: jede Form ist über einen definierten Spielverlauf erreichbar (über den Spielstil je Stufe; ganze Leben mit Bots spielt der Simulator in M1.11)
- [x] Test: Eine zusätzliche Form oder Stufe lässt sich allein durch einen Eintrag in den Daten ergänzen (auch eine zweite Reifung)
- [x] Dazu aus Philipps Entscheidungen vom 2026-12-16: Der Spieler hilft dem Ei beim Schlüpfen (Haken `help` je Stufe, Platzhalter: Antippen); angeborenes Temperament aus dem Startwert (`src/core/temperament.ts`)

### M1.13 Urlaubs-Modus im Kern

Steht in der Übersicht vor M1.9.

- [x] Aktionen für Pause an und aus (`startVacation`, `endVacation` in `src/core/vacation.ts`); in der Pause stehen gelebte Minuten und alle Werte. Die Log-Einträge `vacation-start` und `vacation-end` gibt es als Typ; eingespielt werden sie von `simulate` in M1.9
- [x] Grenzen: höchstens 14 Tage am Stück, endet dann von selbst; nicht einschaltbar im kritischen Zustand
- [x] Tests

### M1.9 simulate() mit Snapshots

- [x] `simulate(pet, log, snapshot, now) → { state, snapshot, events }` in `src/core/simulate.ts`; dazu `firstSnapshot` und `migrate`. Ist der Snapshot neuer als die Regeln, kommt `needs-update` statt eines Ergebnisses. `events` füllt M1.10
- [x] Der Snapshot ist die Wahrheit: nie über ihn hinaus neu durchrechnen; Regelversion wird mitgeführt
- [x] Nachholen ab Snapshot, Aktionen zeitlich korrekt eingemischt – auch `utc-offset`, `visit`, `vacation-start` und `vacation-end`
- [x] Uhr zurückgestellt → kein Rückwärtsrechnen; Einträge aus der Vergangenheit wirken „jetzt“
- [x] Test: Ergebnis identisch, egal in wie vielen Teilschritten nachgeholt wird
- [x] Test: 8 Wochen am Stück nachholen bleibt schnell genug (Zielwert unter 100 ms am Rechner, gemessen 38 ms – siehe `docs/stand.md`)

### M1.10 Ereignisse und Vorausschau

Abgestimmt mit Philipp am 2026-12-16: Der Kern liefert alle Ereignisse ungefiltert, jedes einmal beim Eintreten. Was die Szene davon zeigt und wie, entscheidet M2.8 – keine Liste der Versäumnisse.

- [x] `simulate` liefert eine Ereignisliste (`src/core/events.ts`): Häufchen, hungrig, traurig, krank, kritisch, wieder gesund, eingeschlafen, aufgewacht, Quengeln, Pflegefehler, Pause von selbst beendet; dazu die abgelehnten Einträge (`refused`, seit M1.12)
- [x] Besondere Momente (geschlüpft, neue Stufe mit Form, Reifung, Abschied mit Ursache) stehen als eigene Ereignisse in der Liste, damit die Szene sie beim nächsten Besuch spielen kann
- [x] `predict(pet, log, snapshot, from, horizon)` liefert Zustand und Ereignisse ohne weitere Einträge (Grundlage für spätere Push-Nachrichten); eine schmale Hülle um `simulate`
- [x] Tests: jede Art einzeln, Reihenfolge, ganzes Leben, Pause, Tod; in Teilschritten nachgeholt kommt jedes Ereignis genau einmal; Gegenprobe mit vier eingebauten Fehlern, alle gefunden
- [x] Werkbank: Liste der Ereignisse unter der Lupe; die Freude über Schlüpfen, neue Stufe und Reifung kommt aus den Ereignissen. Bekannter Mangel (Abschlussprüfung 2026-12-16): Beim Schlüpfen und bei Baby → Kind wechselt die Figur, die Freude läuft auf der alten Bühne und ist nicht zu sehen. Nicht behoben, die Szene entsteht in M2.3 neu

### M1.11 Lebenslauf-Simulator für das Balancing

Abgestimmt mit Philipp am 2026-12-16: zusätzlich messen, ob es etwas zu tun gibt (Handgriffe je Besuch, leere Besuche), und zwei Profile, die „Abwesenheit wird nicht bestraft“ prüfen (vergesslich, Wochenendpause).

- [x] `tools/lifesim.ts` (`npm run lifesim`): spielt sechs Bots mit festen, leicht verschobenen Besuchszeiten über ein ganzes Leben – Schulkind, berufstätig, dreimal am Tag, Snack-Fan, vergesslich, Wochenendpause. Rechnet mit dem echten `simulate` und wertet die Ereignisse aus. Bots und Profile nur im Werkzeug (`tools/lifesim/`)
- [x] Ausgabe: Lebensdauer (gelebt und Kalender), Todesursachen, Pflegefehler gesamt und nach Art, Krankheiten, Reifeform, Handgriffe und beschäftigte Minuten je Besuch und Stufe, leere Besuche, Ablehnungen des Kerns
- [x] 100 Startwerte je Profil (600 Leben in rund 15 Sekunden), Verteilung der Erwachsenenformen; reproduzierbar – seit 2026-12-16 zwölf Profile (sechs Alltag, sechs Spielstile), 1.200 Leben in rund 40 Sekunden, Abschnitt „Formen“
- [x] Ergebnis-Tabelle in `docs/balancing.md`, erzeugt, nicht von Hand gepflegt
- [x] Tests in `tools/lifesim/lifesim.test.ts`; Gegenprobe mit vier eingebauten Fehlern (einer rutschte zuerst durch, Test nachgeschärft)

### M1.12 Werkbank am echten Kern, mit Zeitraffer

Früher „Debug-Ansicht mit Zeitraffer“ als reine Textansicht. Entscheidung vom 2026-12-16: Stattdessen läuft der Spiel-Entwurf der Werkbank mit dem echten Kern, damit Philipp die Regeln antippen und beurteilen kann. Steht in der Übersicht direkt nach M1.9. Dass ein Teil davon in M2.3 wieder abgerissen wird, ist in Ordnung.

- [x] Der Spiel-Entwurf der Werkbank (`/?durchstich`, Knopf „Spiel“) läuft mit dem Kern statt mit der Attrappe `src/spike/mock.ts` (entfernt): Zeit über `simulate`, Aktionen über das Log, Figur und Ausdruck folgen dem echten Zustand (`src/spike/life.ts`, `expression.ts`)
- [x] Ein Leben lässt sich vom Ei an durchspielen: dem Ei beim Schlüpfen helfen, alle Aktionen, Entwicklung, Krankheit, Abschied, neues Ei. Abgelehnte Aktionen meldet `simulate` als Ereignis (aus M1.10 vorgezogen)
- [x] Zeitraffer-Schalter (×1, ×60, ×3600) und ein Sprung zur nächsten Stufe; unterwegs hält ein Pfleger Mochipo am Leben (`keeper.ts`)
- [x] Alle Werte auf einen Blick, auch die verborgenen (Pflegefehler, Charakterzüge, Fristen, Temperament): Lupe oben links (`Inspector.tsx`)
- [x] Erreichbar nur über die Werkbank, nicht im eigentlichen Spiel. Der Spielstand lebt nur in der geöffneten Seite; gespeichert wird erst ab M2.2

### Prüfpunkt P1

Von Philipp abgenommen am 2026-12-16: „funktioniert grundsätzlich … lass uns da mal einen Haken dran machen“. Das Balancing ist nicht Ziel von P1; die Zahlen bleiben Platzhalter bis M4.2 (seit der Neuordnung M5.1; Testwoche).

- [x] Lebenslauf-Simulator: Wer dreimal am Tag schaut, gilt als gute Pflege; nachlässig ca. 4,5 Wochen, fürsorglich ca. 7,5 Wochen (dreimal 51,5 Tage; „Vergesslich“ 37 Tage, also 5,3 Wochen – die Zielzahl ist nicht getroffen und bleibt Stoff für M4.2)
- [x] Jede Form wird von mindestens einem Test-Bot erreicht (Spielstile im Simulator, `docs/balancing.md` „Formen“)
- [x] Philipp hat ein Leben im Zeitraffer durchgespielt und abgenommen. Seine Anmerkungen: ×60 zu langsam, ×3600 zu schnell zum Mitklicken; ein Häufchen lässt sich nachts nicht wegmachen

---

## Phase 2 · Spielbar (mit Platzhaltergrafik)

### M2.1 App-Shell und Screen-Navigation

- [x] Auf dem Handy vollflächig, ohne Rahmen; Desktop laut Entscheidung aus M0.6: Die Szene füllt die Fläche, die Bedienung sitzt in einer mittleren Spalte, so breit wie ein Handy im Hochformat (`src/ui/App.tsx`, `app.css`). Beurteilen lässt sich das Layout erst mit Szene und Blasen
- [x] Screens als Zustandsautomat (Hauptbildschirm, Status, Minispiel, Schlüpfen, Entwicklung, Abschied, Gefährten, Einstellungen) – alle acht werden angelegt (Philipp, 2026-12-16): `src/ui/nav.ts`, je Screen eine Datei unter `src/ui/screens/`, noch ohne Inhalt. Bis die echten Einstiege da sind, führt eine vorläufige Liste auf dem Hauptbildschirm zu allen Screens. Darstellung je Screen als Daten (Philipp, 2026-12-16): Minispiel und Momente füllen die ganze Fläche, Status, Gefährten und Einstellungen sind ein Overlay über dem Hauptbildschirm
- [x] Die Screens hängen **nicht** am Browser-Verlauf, die Zurück-Geste hat im Spiel keine Aufgabe (Philipp, 2026-12-16, ersetzt die frühere Fassung vom selben Tag: „hängen am Browser-Verlauf“). Im Browser geprüft: Der Verlauf wächst beim Wechseln nicht. Alle Screens liegen im ersten Paket, ein Wechsel lädt nichts nach
- [x] `npm run check:i18n` liest JSX mit einem echten Parser statt per Textsuche (Philipp, 2026-12-16: jetzt umstellen). Parser aus Vite (`parseSync`), keine neue Abhängigkeit; die drei bekannten Fehlalarme sind als Tests festgehalten
- [x] Systemschriften, keine fremden Server

### M2.2 Speicher-Adapter

- [x] IndexedDB über `idb`, Bereiche laut Konzept; Snapshot mit Regelversion – `src/store/` (Übersicht in `src/store/README.md`). Jedes Schreiben ist alles oder nichts, Log und Snapshot kommen zusammen; zwei offene Fenster überschreiben sich nicht (`stale`)
- [x] `navigator.storage.persist()` beim ersten Start – bei jedem Start, solange die Zusage fehlt (`src/store/persist.ts`). Seit W6 (2026-12-17) fragt `src/ui/App.tsx` erst, wenn das erste Ei geschlüpft ist
- [x] Schema-Version mit Migrationsgerüst: Liste `MIGRATIONS` in `src/store/schema.ts`, dazu `schema` je Datensatz. Daten einer neueren App werden nicht angefasst (`newer`); ein gescheiterter Schritt lässt die Datenbank, wie sie war
- [x] Test: Ein Spielstand mit unbekannter Form- oder Accessoire-ID wird geladen und fällt auf einen Ersatz zurück – der Kern wählt den Ersatz für die Form, die fremden IDs bleiben beim Speichern erhalten. Accessoires kennt der Kern noch nicht: Das fremde Feld reist unverändert mit
- [x] Tests mit `fake-indexeddb` (`src/store/store.test.ts`); zusätzlich am echten IndexedDB in Chromium und der Safari-Engine geprüft

### M2.3 Szene mit verformten Ebenen

- [x] WebGL-2-Renderer mit Ebenen: Schatten, Mochipo (Körper, Gesicht, Augen, gezeichneter Mund), Effekt-Elemente (`src/scene/stage.ts`, `gl.ts`). Die Hintergründe bleiben Bilder im Dokument, Gegenstände zum Anfassen sind Elemente im Dokument (Philipp, 2026-12-16; seit M2.4 liegen die Gegenstände auf der Bühne, seit M2.6 auch die Lampe)
- [x] Ein Wechsel von Screen oder Ort lädt nichts nach: Hintergründe und Bilder sind vorher geladen, sonst fühlt sich der Wechsel nicht flüssig an (Philipp, 2026-12-16). In der Werkbank lädt die Wiese erst beim ersten Spielen. Gemessen in Chromium: null Anfragen beim Wechsel von Screen, Hintergrund, Figur und über ein ganzes Leben im Spiel-Entwurf
- [x] Verformung, Animationen, Ausdrücke und Charakter aus der Werkbank `src/spike/` nach `src/scene/` überführt; `public/durchstich/` aufgelöst. Die Werkbank selbst bleibt als Entwickler-Werkzeug unter `/?durchstich` und läuft auf der neuen Szene, ohne eigenen Zeichen-Code (Philipp, 2026-12-16); sie entfällt spätestens vor M2.12
- [x] Der Kern liefert nur Zustand und Charakterzüge; die Szene wählt daraus den Ausdruck (Katalog als Daten): `viewOf` und `MOOD_RULES` in `src/scene/expression.ts`
- [x] Das Format beschreibt je Form eine Liste von Ebenen samt Art, benannte Ankerpunkte und eine Versionsnummer; Skins und Accessoires sind damit ohne Umbau möglich, unbekannte Arten werden übersprungen. Der Entwurf aus der Werkbank (`src/spike/figure.ts`) ist der Ausgangspunkt
- [x] Offene Punkte des Format-Entwurfs entschieden (aus der Prüfung vom 2026-12-15): Augen und Mund als Einträge in der Ebenen-Reihenfolge, damit etwas davor liegen kann (Brille, Hutkrempe); Augenzustände mit Eigenschaften statt nur Namen (blinzelt oder nicht); Augen und Mund optional (Ei); Ausschnitt je Ebene statt Vollbild; starre Ebenen an Ankerpunkten; Gitter über dem Körperumriss statt über dem ganzen Bild; Dateinamen mit Prüfsumme, damit Bild und Beschreibung nach einem Update zusammenpassen
- [x] **Hier wird das Format der Ebenen festgelegt** (Bilder plus JSON mit Ankerpunkten) und in `docs/konzept.md` dokumentiert – die Grafik-Pipeline (M3.6) liefert genau dieses Format
- [x] Platzhalter: die Figur aus dem Durchstich, je Form eingefärbt, bis die echten Formen da sind (`src/scene/looks.ts`; Senioren verblassen, das Ei hat noch keine Figur)
- [x] Hochauflösend (devicePixelRatio), `prefers-reduced-motion` beachten, verlorener Grafik-Kontext wird wiederhergestellt (in Chromium erzwungen und geprüft). Ruhige Bewegung: kein Springen, kein Funkeln, kein Nachwabbeln (`src/scene/motion.ts`); Feinschliff in M4.4
- [x] In der Safari-Engine geprüft und unabhängig gegengelesen (2026-12-16, Opus auf CachyOS): App, Werkbank und ein ganzes Leben im Spiel-Entwurf ohne Fehler, null Anfragen bei Wechseln, Kontextverlust und ruhige Bewegung gehen. Zwei Fehler gefunden und behoben: Ein Wechsel der Figur während des Ladens kam nie an (`Scene.tsx`); scheiterten die Effekt-Bilder einmal, blieb die Szene leer (`prepare` in `stage.ts`)
- [x] Philipps Blick auf App und Werkbank (2026-12-16), Fragen H1 bis H5 entschieden
- [x] Fortschritt erkennbar (Philipp, 2026-12-16): Mochipo wächst von Stufe zu Stufe und wird kräftiger in der Farbe, die Formen einer Stufe liegen weit auseinander, die Reifeform hebt sich ab (`src/scene/looks.ts`, Platzhalter bis M3.9)

### M2.4 Bedürfnis-Blasen und Pflege am Ort

Früher „Aktionsleiste“. Richtung laut `docs/design.md` (Entscheidung vom 2026-12-15).

- [x] Vier Bedürfnis-Blasen (Hunger, Laune, Sauberkeit, Schlaf) zeigen den Füllstand und führen an den passenden Ort; Tippflächen mindestens 48 × 48 px, für Vorlesehilfen benannt
- [x] Pflege am Ort mit einem Handgriff: Futter zum Mund, Schwamm, Lampe; Antippen bewirkt dasselbe wie Ziehen
- [x] Erziehen ohne Knöpfe (Philipp, 2026-12-17): Wunsch beim Quengeln wegwischen ist Schimpfen, Streicheln im stolzen Moment ist Loben; Medizin erscheint bei Krankheit an jedem Ort
- [x] Antippen von Mochipo = Streicheln (Kopf, Bauch und Seite reagieren verschieden)
- [x] Orte als Daten: Hintergrund, Gegenstände, Handgriff (`src/ui/game/places.ts`); Zimmer, Küche, Bad und Wiese, jeder Ort mit und ohne Licht (Philipp, 2026-12-17)
- [x] Jede Aktion landet im Log und läuft durch `simulate`; der Spielstand wird gespeichert (`src/ui/game/session.ts`)
- [x] Was nach der Pflege bleibt (Philipp, 2026-12-17): Antippen an verschiedenen Stellen, mehr Einfälle, solange sich jemand beschäftigt, ein Ball im Zimmer. Größeres nach der Testwoche (ersetzt am 2026-12-17 durch M2.15 „Etwas zu tun“)
- [x] Zum Ausprobieren: `/?zeitraffer` mit ×1, ×60, ×600 und eigener Datenbank (Philipp, 2026-12-17)
- [x] Gegenstände auf der Bühne (WebGL) mit echter Bewegung: Schwerkraft, Werfen mit dem Schwung des Fingers, Aufprallen, Rollen mit Drehung, Kontaktschatten; der Ball stößt Mochipo an (Philipp, 2026-12-17: „fühlt sich eher so an, als würde man nur nen div rumschieben“)
- [x] Gegenstände in Blender gerendert, im Look von Mochipo: Schale, Snack, Medizin, Schwamm, Ball, Ball im Zimmer, Häufchen (aus M3.7 vorgezogen, Philipp, 2026-12-17)
- [x] Von Philipp abgenommen (2026-12-17): Gegenstände „sehr gut, gefällt mir“; keine Rückkehr ins Zimmer von selbst; im Schlaf führt nur die Schlaf-Blase weiter; Gegenstände dunkeln nachts mit dem Raum ab; alle übrigen Platzhalter (J) bestätigt

### M2.5 Status-Screen

- [x] ~~Sattheit und Laune als Symbole~~, Alter, Gewicht, Erziehung, Stufe – ohne Lesen verständlich. Entschieden am 2026-12-17 (K1 bis K7): Sattheit und Laune stehen schon in den Blasen und kommen nicht doppelt; die Stufe ist ein Weg aus Blättchen mit Füllstrich bei fester Dauer, das Alter in Tagen (am ersten Tag in Stunden), das Gewicht mit Waage und Zeiger leicht / gut / rundlich, die Erziehung in vier Abschnitten
- [x] Die Karte klappt schmal unter dem Herz auf, Mochipo bleibt sichtbar und anfassbar; auf breiten Bildschirmen steht sie neben der Figur
- [x] Philipp hat es angesehen (2026-12-17): passt, beim Senior kein Füllstrich

### M2.6 Minispiel

- [x] „Blüten fangen“ laut Konzept: acht Blüten in rund 15 Sekunden, Ziehen oder Tippen links und rechts, ab fünf gefangenen gewonnen; Ergebnis als Aktion im Log (2026-12-17: `src/ui/game/BlossomField.tsx`, Planung `blossoms.ts`, Zahlen in `balance.ts`; Ziehen, Tippen neben Mochipo und Pfeiltasten. Nach Philipps Entscheidungen O1 bis O7: gewonnen Laune +2, verloren +1; Runden bei voller Laune ohne Eintrag; Abbruch ohne Eintrag; krank startet der Baum nicht)
- [x] Nahtlos ins Spiel integriert (Philipp, 2026-12-16): kein harter Wechsel auf eine eigene Seite, die Szene geht ins Spiel über und wieder zurück. Der Rahmen aus M2.1 mit Überschrift ist nur Gerüst (2026-12-17: Der Blütenbaum auf der Wiese startet die Runde, der Screen `minigame` ist entfallen)
- [x] Ball auf der Wiese als kleine Belohnung (Philipp, 2026-12-17, O1): Aktion `toy` im Kern, Laune +1 höchstens alle 30 Minuten; ins Log höchstens einmal je Minute, Freude bei jedem Treffer (seit M2.15: je Treffer ein Viertel Laune, auch im Zimmer, AH)
- [x] Mochipo hüpft seitlich über die Bühne (`moveTo` in `src/scene/stage.ts`), vorerst nur im Minispiel (seit M2.15 d auch von sich aus); Spielfeld ist die ganze Breite, auch auf dem Desktop (Philipp, O3)
- [x] Blüten und Blütenbaum als Gegenstände aus Blender (`blender/durchstich.py`), Blüten trudeln (`petal` in `src/scene/props.ts`)

### M2.7 Lebenszyklus-Screens

Gebaut in drei Schritten, jeder wird Philipp gezeigt (Philipp, 2026-12-17, Q1): (a) Schlüpfen, (b) Entwicklung und Reifeform, (c) Abschied und Galerie.

- [x] ~~Installationshinweis vor dem ersten Ei~~ – verschoben nach M2.9 (Philipp, 2026-12-17, Q1): Er ergibt erst Sinn, wenn die App installierbar ist
- [x] (a) Ei aus Blender in Ebenen, aus M3.11 vorgezogen (Philipp, 2026-12-17, Q3: „gleich richtig“): Gelee-Ei mit Tupfen und Baby darin, Risse in Stufen nach dem Fortschritt (Zeit und Antippen), Schalenhälften zum Aufplatzen – `public/figuren/egg/` (Ebenen `inside`, `shell`, Auswahl `cracks` 1 bis 3), Hälften `shell-top` und `shell-bottom` im Gegenstandsbild
- [x] (a) Schlüpfen in der Szene: Risse wachsen, heller Schein, die Schale springt auf, das Baby blinzelt und gibt seinen ersten Laut; danach hüpft die Hunger-Blase einmal. **Kein Name** (Philipp, 2026-12-17, Q4): Mochipo heißt Mochipo. Das Ei steht auf der Bühne und wird dort angetippt; das gezeichnete Ei im Dokument ist weg
- [x] (b) Entwicklungsmoment: Leuchten, helle Silhouette, Funken, neue Form, Freudenhüpfer, Name der Form (vorerst Platzhalter-Namen); Reifeform als kurze Fassung – dazu das Altwerden in der kurzen Fassung, ohne Hüpfer. Bühne `transform`, Regie `change`. Bild: `docs/bilder/entwicklung-m2.7.png`
- [x] Momente warten auf den Besuch: Die App merkt sich im Speicher, welche Form zuletzt gezeigt wurde, und spielt beim Öffnen genau einen Übergang von dort zur jetzigen Form (Q2) – Feld `shown` am Tier (Form, Stufe, Reifungen), `momentOf` in `src/ui/game/director.ts`. Seit (c) auch der Abschied: Ist er gesehen (`shown.gone`), zeigt das Öffnen gleich die Erinnerungskarte
- [x] Im Zeitraffer statt „Weitere Bildschirme“: „Moment zeigen“ führt Schlüpfen, Entwicklung, Erblühen, Altwerden und Abschied vor, ohne den Spielstand zu ändern (Q8)
- [x] ~~Besondere Momente warten auf den Besuch: Was in der Abwesenheit fällig wurde, wird beim Öffnen der Reihe nach gespielt~~ – ersetzt durch Q2: genau ein Übergang vom Gesehenen zum Jetzt
- [x] Schlüpfen und Entwicklung sind nahtlos ins Spiel integriert (Philipp, 2026-12-16): Sie spielen in der Szene mit Mochipo, ohne harten Wechsel auf eine eigene Seite. Der Rahmen aus M2.1 mit Überschrift und „Weiter“ ist nur Gerüst
- [x] (c) Abschied: Mochipo schläft ein, wird hell und steigt als kleines Licht auf (Bühne `fadeAway`); dann die Erinnerungskarte ohne Namen mit Form, Tagen, freundlichem Satz und sanft gesagter Ursache; „Neues Ei“ erst nach 3 s. Spielt auch beim Öffnen, wenn Mochipo in der Abwesenheit gestorben ist
- [x] Keine eigenen Screens für Schlüpfen, Entwicklung und Abschied (Philipp, 2026-12-17): `hatch`, `evolve` und `farewell` sind weg, `src/ui/nav.ts` kennt nur noch Status, Gefährten und Einstellungen; die Art `moment` und „Weiter“ entfallen
- [x] (c) „Bisherige Gefährten“: Erinnerungskarten und Galerie aller 15 Formen; Vorschaubild je Form aus Blender (`vorschau.webp`, `preview` in `figur.json`), ungesehene Formen als Silhouette aus demselben Bild (CSS) mit Hinweis: Stufe, bei Geheimformen der Hinweis aus `docs/konzept.md` (Q7)
- [x] Unlesbarer Spielstand: weiter nur ein Hinweis, nichts Zerstörerisches bis zum Export in M2.13 (Q9) – nichts zu bauen. Seit M2.13 gibt es stattdessen „Neu anfangen“

### M2.8 „Während du weg warst …“

- [x] ~~Karte beim Öffnen nach längerer Pause~~ – ersetzt (Philipp, 2026-12-17, R1 b): **Begrüßung in der Szene** beim Laden und bei der Rückkehr aus dem Hintergrund; je länger die Pause, desto größer die Freude; danach hüpft die Blase dessen, was Mochipo braucht. Keine Liste der Versäumnisse (2026-12-16). Gemessen ab „zuletzt hingesehen“ (`Pet.seen`); Größe in `src/ui/game/greeting.ts`, Reaktionen in `src/scene/expression.ts`
- [x] Dazu eine kleine Zeile, die nur Schönes sagt (etwa „Mochipo hat 8 Stunden geschlafen“), gebaut aus den Ereignissen von `simulate` (`src/core/events.ts`); vorerst nur der Schlaf („hat 6 Stunden geschlafen“, „schläft seit 4 Stunden“)
- [x] Kein Schmollen wegen Abwesenheit (R3): Ist Mochipo hungrig, traurig oder krank, ist die Freude kürzer und matter, dann zeigt es den Grund
- [x] Steht ein Moment an, ist er die Begrüßung (R4)
- [x] Schläft Mochipo beim Öffnen, schläft es weiter, höchstens ein Murmeln; Antippen im Schlaf rüttelt es kurz wach (blinzeln, grummeln, ein Auge auf), ohne Folgen im Kern (R2 a)
- [x] Texte über i18n mit Mehrzahl (`away` in `src/i18n/de.ts`). Mehrere Nächte nennen nur die Stunden zusammen, ohne „2-mal“: So bleibt es eine Mehrzahl über eine Zahl

### M2.9 PWA: offline und installierbar

- [x] Manifest, Icons (vorläufig aus Testrender 04), Service Worker – `public/manifest.webmanifest`, `public/icons/`, eigener Worker in `src/sw/` (T1), gebaut von einem Plugin in `vite.config.ts`
- [x] Startet offline nach dem ersten Besuch (Playwright mit `vite preview`)
- [x] Aktualisierung: Neue Versionen von App und Bildern kommen bei laufendem Spielstand sauber an, ohne Frage (T2: aktiv beim nächsten Wegsehen); Bilder werden erst bei Bedarf geladen und nur die gebrauchten gespeichert (T3)
- [x] Offline ohne das Bild der neuen Form: Mochipo bleibt sichtbar in der alten, der Moment spielt, sobald das Bild da ist (T3 a)
- [x] Vorschaubilder der Galerie erst beim Öffnen der Galerie (T3)
- [x] Offline ohne Spoiler: Status zeigt die gesehene Form, die Galerie schaltet erst nach dem Moment frei (V2)
- [x] Installation freiwillig, nur in den Einstellungen, fast ohne Text; auf dem iPhone als Bildfolge „Teilen → Zum Home-Bildschirm“ (T4)
- [x] Geprüft: „Bot Protection → Challenge“ stört weder Installation noch Offline-Start noch Aktualisierung; der Service Worker speichert keine Challenge-Antworten (im Code: nur Status 200 mit passendem Inhaltstyp, `storable` in `src/sw/rules.ts`). Live auf Philipps Android-Handy am 2026-12-17: kein Checkpoint, auch über VPN; echte App in Chrome; offline starten; Anzeige wartet offline (Zeitraffer, WLAN aus); nach mehr als einer Stunde frische Bilder aus dem Netz. iPhone ungeprüft (keins vorhanden). Aktualisierung live: kommt mit dem nächsten Push

### M2.10 Einstellungen und Töne (Platzhalter)

- [x] Ton an/aus, Info-Seite, Urlaubs-Modus – `src/ui/screens/Settings.tsx`: drei Symbole (Ton und Vibration, Koffer, Info), später als Zeilen gestaltet (unten); Ton anfangs an, gemerkt im Speicher; in der Pause schläft Mochipo, die Blasen ruhen, oben ein Koffer mit den restlichen Tagen
- [x] Ton von Philipp lokal angehört (Y2), erst dann gepusht („Text und Ton passt“)
- [x] Einstellungen mit Text und Lautstärkeregler, mit Liebe zum Detail gestaltet (Philipp, 2026-12-17): Zeilen mit farbigen Kacheln, eigene Schalter, Regler mit Hörprobe, Vibration als eigener Schalter
- [x] Kurze Datenschutzerklärung auf der Info-Seite (Entscheidung vom 2026-12-16) – Entwurf in `src/i18n/de.ts` (`settings.about`), keine Rechtsberatung, Philipp prüft; Kontakt als „philipp [at] tavra [punkt] de“
- [x] Kurze Vibration bei Rufen auf Android – zweimal 40 ms, wenn eine Blase neu ruft, nur bei offener App; seit der Gestaltung mit eigenem Schalter statt an den Ton gekoppelt

### M2.13 ~~Export und Import~~ Neu anfangen bei unlesbarem Spielstand

Steht in der Übersicht vor M2.11. **Export und Import entfallen** (Philipp, 2026-12-17, AA): Mit einer Datei ließe sich das Mochipo eines Klassenkameraden kopieren, und kein Hash verhindert das ohne Server und Konten. Mochipo lebt in seinem Gerät, wie beim Tamagotchi; ein Umzugs-Code bleibt für spätere Versionen.

- [x] ~~Eigene Daten (Tier, Gefährten, freigeschaltete Formen) als Datei sichern und wieder einlesen~~ – entfällt
- [x] ~~Import prüft Schema- und Regelversion~~ – entfällt
- [x] Unlesbarer Spielstand: „Neu anfangen“ mit Sicherheitsabfrage; verworfen wird nur das kaputte Spiel, Erinnerungen, entdeckte Formen und Einstellungen bleiben (ersetzt den Ausweg über den Export aus Q9) – `BrokenCard` in `Home.tsx`, `session.startOver`, `store.discardGame`
- [x] Tests

### M2.15 Etwas zu tun

Steht in der Übersicht vor M2.11. Anlass: „nach ein paar Aktionen für lange Zeit nichts zu tun“ (Philipp, 2026-12-17, X); der Simulator misst 2,5 Minuten Beschäftigung je Besuch. Leitlinie: Wer drin ist, hat immer etwas zu tun. Geplant in fünf Schritten, mit (f) „Pflege als Spiel“ wurden es sechs (a bis f); zu Beginn jedes Schritts Bedenken und die dann anstehenden Einzelheiten. Alle mit Tests, (c) und (f) zusätzlich mit dem Lebenslauf-Simulator ((e) ändert den Kern nicht). Ab (b) auf Philipps Wunsch nach Claudes Empfehlungen ohne Rückfragen gebaut (Entscheidungslog).

Ziel (Philipp, 2026-12-17): den Spieler unterhalten – immer etwas zu tun und Abwechslung, nicht Ertrag oder Fortschritt („Niemand wird stundenlang den selben Ball werfen“).

- [x] (a) Spielen geht immer, mit Abwechslung (a1 und a2 abgenommen am 2026-12-17; a3 Seifenblasen im Bad gebaut am 2026-12-17), belohnt mit Freude statt Laune: (a1) bei voller Laune freut sich Mochipo jedes Mal etwas anders, je Charakter, und schubst den Ball manchmal zurück; (a2) neues Spiel „Verstecken“ auf der Wiese; (a3) neues Spiel „Seifenblasen“ im Bad; in jedem Spiel wird es etwas schwerer, wer gut ist (gebaut für Verstecken und Seifenblasen; „Blüten fangen“ nachgeholt am 2026-12-17: mehr und schnellere Blüten mit der Stufe des Könnens, Rekord je Mochipo, gefeiert, wenn er fällt, AB2). Jeder Baustein wird Philipp gezeigt. Entfallen: Spielen zählt für den Charakter (AB1), Blüten sammeln (AB3)
- [x] (b) Kleine Wünsche wie bei den Sims (2026-12-17: Kraulen überall, Ball im Zimmer und auf der Wiese, Verstecken und Blüten fangen auf der Wiese, Seifenblasen im Bad, Snack in der Küche; `wishes.ts`, `FriendlyWish.tsx`): Mochipo teilt ab und zu einen Wunsch in einer Gedankenblase mit (gekrault werden, Ball zugeworfen bekommen, eine Blüte sehen) – freundlich wie ein Gegenstück zum Quengeln; erfüllt gibt es Freude und Zuwendung
- [x] (c) Ohne Besuch ruhiger (2026-12-17: da dreimal, weg halb so schnell; Simulator mit neuem Profil „Spielkind“): Bedürfnisse sinken schneller, solange man hinsieht, und langsamer, wenn man weg ist (Kern, neue Regelversion, mit dem Simulator eingestellt)
- [x] (d) Mochipo lebt sichtbar (2026-12-17: zur Seite hüpfen und zurück, allein mit dem Ball, nach 45 s Ruhe dösen; `life.ts`): herumlaufen, allein spielen, dösen (aus M3.4 vorgezogen)
- [x] (f) Pflege als Spiel (Philipp, 2026-12-17, AE), alles gebaut am 2026-12-17: ins Bett bringen (Licht aus ab der Zubettgehzeit, Mochipo schläft bald ein, kleines Ritual), müde nur noch eine Stunde und dabei lebendig (AE1); Ballspielen je Treffer ein Viertel Laune (AH); Häufchen verteilt und wartend auf den Besuch (AE3 a); Baden mit Flecken, eine Sauberkeits-Blase mit zwei Ursachen (AE2, AI, Bild `docs/bilder/baden-m2.15.png`); Füttern mit Abwechslung und Lieblingsessen ohne Wirkung im Kern (`meals.ts`). Reihenfolge war: (f) zuerst, dann (c), dann der Rest
- [x] (e) Sammeln, bewusst leicht (2026-12-17, ohne Währung und Tausch wegen „sonst wird das noch zu einem Rollenspiel“): nach einer gewonnenen Runde zu 40 % ein neues Fundstück (Muschel, Stein, Feder, Kleeblatt, Murmel, Sternchen aus Blender), es liegt danach im Zimmer vorn am Boden; gehört zum jeweiligen Mochipo (`finds.ts`). Ursprünglich geplant: gefangene Blüten werden gesammelt, dafür Kleinigkeiten (Hut, Schleife, Deko im Zimmer); erst das Konzept mit Philipp, dann Bilder aus Blender

### M2.11 End-to-End-Test ~~im Zeitraffer~~ mit vorgespulter Uhr

Richtung entschieden am 2026-12-17 (AK, Entscheidungslog): Playwright spult die Browser-Uhr im echten Spiel vor; ein gepflegtes und ein vernachlässigtes Leben; nicht bei jedem Push, sondern auf Knopfdruck, etwa beim Abschluss eines Meilensteins.

- [x] Playwright spielt ein Leben ~~im Zeitraffer~~ mit vorgespulter Browser-Uhr vom Ei bis zum Abschied (`e2e/`): ein gepflegtes bis zum Abschied aus Altersgründen, dazu ein vernachlässigtes bis zum Tod. Geprüft: alle Stufen im Status, angekündigte Formen, Altwerden, Neuladen ohne Verlust, Erinnerungskarte, neues Ei, Galerie, keine Konsolenfehler
- [x] ~~Läuft in CI~~ Läuft lokal mit `npm run e2e` und in GitHub auf Knopfdruck (`.github/workflows/e2e.yml`), nicht bei jedem Push (AK4)

### M2.14 Content-Security-Policy und Sicherheits-Header

Steht in der Übersicht vor M2.12.

- [x] CSP in `vercel.json`: nur eigene Quellen, nichts von fremden Servern
- [x] `Referrer-Policy`, `X-Content-Type-Options`, `Permissions-Policy`; dazu HSTS, COOP, CORP und `X-Frame-Options` (AL4)
- [x] Im Browser geprüft: keine CSP-Verstöße in App und Service Worker (Chromium und WebKit, auch offline und in der Werkbank; End-to-End-Test unter der CSP)
- [x] Live nach dem Deploy: Header kommen an, die Challenge der Firewall geht noch durch (2026-12-18 in Philipps Chrome)

### M2.12 Produktiv-Deploy

Richtung entschieden am 2026-12-18 (AM, Entscheidungslog).

- [x] `mochipo.tavra.de` zeigt die spielbare Version: Jeder Push auf `main` geht live, seit M2.14 mit Sicherheits-Headern
- [x] ~~Die Werkbank ist entfernt~~ Die Werkbank bleibt für Phase 3 und entfällt in M2.16 „Großes Aufräumen vor der Testwoche“ (AM1; seit der Neuordnung M4.3)
- [x] ~~Mit Philipp entschieden, ob Produktion ab P2 nur noch von einem Tag oder Release-Branch deployt~~ Später entschieden, auch nach Version 1 wird weiter gebastelt (AM2)
- [x] Getestet auf Android als installierte App: läuft seit Wochen auf Philipps Handy, die Leistung passt (AM3). ~~iPhone~~ wandert nach M3.8 (seit der Neuordnung M3.21) und P3, die ohnehin „flüssig auf dem iPhone“ verlangen; dafür muss ein Gerät geliehen werden

### M2.17 Etwas, das wächst, und Neues bei jedem Besuch

Neu am 2026-12-18 (Philipp, AN, Entscheidungslog), Richtung entschieden am selben Tag (AO): neue Bilder gleich richtig in Blender, drei Schritte, jeder wird gezeigt. Steht in der Übersicht vor M3.1, damit die neuen Dinge in Phase 3 gleich ihre endgültigen Bilder bekommen. Anlass: Nach rund einer Minute ist nichts mehr zu tun, auch nach der Nacht. Philipp: „vielleicht ist es mein ‚ok die Blasen sind voll, dann kann ich ja wieder die App zu machen‘“. Einzelheiten werden zu Beginn der Aufgabe abgestimmt, mit Bedenken und Alternativen.

- [x] (a) Etwas, das über Tage wächst, mit Deckel je Tag: etwa Kunststücke, die Mochipo durch tägliches Üben lernt und danach von sich aus zeigt. Belohnt wird das Wiederkommen, nicht das Durchspielen, ohne Währung. **Schritt 1 gebaut am 2026-12-18** (Turnmatte aus Blender, Üben im richtigen Moment, Purzelbaum, Pfannkuchen, Sternsprung; Bild `docs/bilder/kunststuecke-m2.17.png`); Kunststücke nach der Begrüßung gebaut in Schritt 3
- [x] (b) Jeder Besuch bringt etwas Unvorhersehbares: kleine Ereignisse wie ein Vogel auf der Wiese, Regen, ein Fund vor der Tür, ein Traum am Morgen. **Schritt 2 gebaut am 2026-12-18** (AQ): Vogel auf der Lampe, Schmetterling, Traum am Morgen, Schnee auf der Wiese im Winter, alles aus Blender; Bild `docs/bilder/ereignisse-m2.17.png`; Vogelruf „Tschilp“, von Philipp am 2026-12-18 bestätigt
- [x] Volle Blasen sagen nicht mehr „fertig“: Wer alles erledigt hat, sieht, dass es noch etwas zu entdecken gibt (aus Philipps Satz oben). Gebaut am 2026-12-18 nach Claudes Empfehlung zum Ansehen: Funkeln an der Matte, Wunsch „üben?“ einmal am Tag, Kunststück nach der Begrüßung (AO4, AR); von Philipp am 2026-12-18 angesehen: bleibt so
- [x] Tests (der Kern ist unverändert, kein Simulator nötig); End-to-End-Test zum Abschluss

### M2.18 Gewicht mit Folgen

Neu am 2026-12-18 (Philipp, AS, Entscheidungslog). Steht vor M3.1. Anlass: Mit den bisherigen Regeln wird jedes Mochipo „rundlich“, auch bei guter Pflege (nachgemessen mit dem Simulator); die Idee „wer viel nascht und wenig spielt, bekommt ein rundliches, träges Mochipo“ steht seit 2026-12-16 im Konzept, war aber nie eingeplant. Philipp: „Wenn ich ihn bewusst überfüttere und er isst und isst und isst, soll man das schon merken.“ Zahlen sind Platzhalter und werden mit dem Simulator eingestellt. Folgen freundlich, ohne Spott (Kinder spielen mit), der Weg zurück ist sichtbar.

- [x] Stoffwechsel im Kern (AS1): wach langsam bis zum Normalgewicht der Stufe, lange Hunger senkt darunter; Gewicht in Prozent vom Normalgewicht statt in festen Gramm (AT); neue Regelversion, beim Wechsel einmalig das Normalgewicht (AT2); Tests. **Gebaut am 2026-12-18:** `src/core/weight.ts`, Regelversion 9; Spielen baut nur Übergewicht ab, leicht macht allein der Hunger
- [x] Simulator misst das Gewicht je Stufe: wer nur bei Hunger füttert, bleibt „gut“, viel Kuchen und wenig Spiel ergibt „rundlich“, Vernachlässigung „leicht“; `docs/balancing.md` zeigt es (Abschnitt „Gewicht“)
- [x] Aussehen stufenlos mit dem Gewicht (AS2): rundlich breiter, tiefer, schwerer im Wackeln; leicht schmaler und höher. **Gebaut am 2026-12-18 zum Ansehen** (`src/scene/heft.ts`, `girth` in `deform.ts`), Bild `docs/bilder/gewicht-m2.18.png`, Werkbank „Ausdruck“ → „Gewicht“
- [x] Trägheit (AS3, AT1): rundlich langsamer, niedriger, schnauft nach dem Spielen, Kunststücke mit längerem Schwungholen; statt seltener Einfälle öfter solche, die zurückführen (Wunsch nach Ballspielen oder einem Spiel). **Gebaut am 2026-12-18 zum Ansehen:** Tempo, Hüpfer und Laufen langsamer, Schwungholen und Zeitfenster der Kunststücke im selben Maß länger, Schnaufen nach einem Spiel (Laut „sigh“ als Platzhalter), rundlich keine Kuchen-Wünsche, Bewegungs-Wünsche dreifach gewichtet und doppelt so oft
- [x] Folgen in den Regeln (AS4 a, b): Kuchen machen ein rundliches Mochipo eher krank (Limit sieben statt acht am Tag); das Gewicht wirkt bei der Entwicklung auf die Form (Zug „rundlich“ bei `teen-round` und `adult-gourmand`), eine rundliche Form ist nicht schlechter. (c) steht als eigene Checkbox in M4.2
- [x] Anzeige auf der Karte passt zu den neuen Werten; die falsche Angabe in `balance.ts` („meist zwischen 40 und 160 %“) ist ersetzt
- [x] Nach der Prüfung (AU, 2026-12-18): Ball je Treffer und eine Übung nehmen ab (AU1); Schnaufen auch nach Üben und einer Serie von Balltreffern (AU2); rundlich nach einem Kuchen schneller wieder hungrig (AU3); dazu die Befunde der Prüfung behoben (Laute im Takt der Trägheit, Schnaufen so lang wie seine Bewegung, neues Ei ohne Schrumpfen, Hunger nimmt nie langsamer ab als Sattheit, Tippfläche und Körperrahmen mit der Breite, Wunschzahlen in `balance.ts`, Gewicht unter 10 g mit Nachkommastelle). **Gebaut am 2026-12-18:** neue Aktion `exercise` im Kern, Ball −1 % je Treffer, Kuchen-Hunger 15 % (mit 50 % wurde der Nascher 61-mal je Leben krank)
- [x] Tests, Simulator, End-to-End-Test zum Abschluss (984 Tests; End-to-End-Test mit dem fertigen Stand grün, 15,4 Minuten)

---

## Phase 3 · Grafik und Verhalten

Alles als Python-Skripte unter `blender/`, reproduzierbar ohne Handarbeit. Ausgangspunkt ist der Look von Testrender 04 (siehe `docs/konzept.md`). Seit der Entscheidung vom 2026-12-15 liefert Blender je Form nur Standbild-Ebenen; verformt und animiert wird im Browser.

Seit der Neuordnung am 2026-12-18 (Philipp) gehören auch die Aufgaben zum Verhalten in diese Phase; sie kommen vor dem endgültigen Ausgestalten der Formen, weil sie bestimmen, was die Figuren zeigen müssen.

### M3.10 Ei: Entwurf in Blender (vorgezogen)

Entscheidung vom 2026-12-16: Das Ei bekommt eine eigene Form im Look von Testrender 04, statt ein gezeichnetes Bild zu bleiben. Der Entwurf wird vorgezogen (steht in der Übersicht vor M1.10), damit Phase 3 keine Mammut-Aufgabe wird; den Feinschliff macht Philipp in Phase 3 (M3.11).

- [x] Skript `blender/entwurf_ei.py`: baut das Ei reproduzierbar, über Stellgrößen abwandelbar wie `entwurf_testrender04.py`
- [x] Varianten als Testrender in `docs/bilder/entwurf-ei-varianten.png`: Tupfen, Zickzack-Band, Risse in zwei Stufen, durchscheinendes Ei mit Baby darin (mit und ohne Tupfen); daneben das Baby im selben Maßstab
- [x] Vorschlag, in welche Ebenen das Ei für den Browser zerfällt (Schale, Muster, Risse als Zustände, Inhalt, Hälften), notiert in `blender/README.md`
- [x] Philipp hat eine Richtung gewählt (2026-12-16): das durchscheinende Gelee-Ei mit Tupfen, in dem das Baby sitzt, mit Rissen – `CHOSEN` in `blender/entwurf_ei.py`, Bild `docs/bilder/entwurf-ei-gewaehlt.png`

### M3.12 Formen: Blättchen und Merkmale, Entwurf in Blender (vorgezogen)

Entscheidung vom 2026-12-16: Merkmale sind wichtig, Fortschritt soll man sehen; weitere Modelle in Blender sind kein Hinderungsgrund (Philipp). Farbe allein unterscheidet die Formen zu wenig. Steht in der Übersicht vor M2.4. Wie beim Ei (M3.10) zuerst ein Entwurf zum Ansehen, dann der Einbau.

- [x] Skript `blender/entwurf_formen.py`: alle 15 Formen im Look von Testrender 04, je Form eigene Silhouette, Farbe und Merkmale; Größe je Stufe wie im Spiel
- [x] Das Blättchen aus dem Konzept als Leitmotiv des Fortschritts: Keim (Baby), zwei Blätter (Kind), Knospe (Jugend), Knospe je Form anders (Erwachsen), Blüte (Reifeform), Pusteblume (Senior)
- [x] Übersicht in `docs/bilder/`: `entwurf-formen-lebenslauf.png` und `entwurf-formen-alle.png`
- [x] Philipp hat die Richtung gewählt (2026-12-16: „passt erstmal, lass den Meilenstein abschließen“)
- [x] Einbau ins Spiel: je Form eine eigene Figur unter `public/figuren/<form>/` statt Umfärben; Daten und Aufbau der Formen in `blender/formen.py`, gemeinsam für Entwurf (`entwurf_formen.py`) und Ebenen (`durchstich.py`)
- [x] Blättchen-Zustände im Ebenen-Format: neue Ebenen-Art `choice` mit Fassungen (Erwachsene: Knospe, Blüte, Pusteblume), gewählt über `Look.choices`; Senior zeigt die Pusteblume und blasst im Browser ab, die Reifeform blüht
- [x] Figuren laden erst, wenn sie gezeigt werden; in der Werkbank sind alle Formen und die drei Fassungen des Blättchens wählbar
- [x] Im Browser geprüft (Chromium und WebKit): alle Formen, Reifeform, Senior, ein Lebenslauf vom Ei bis Erwachsen, keine Konsolenfehler; Übersicht `docs/bilder/formen-im-spiel-m3.12.png`

### M3.1 Grundfigur als Skript

Entschieden am 2026-12-18 (AV): aufräumen statt neu. Die Kriterien unten erfüllt die Vorarbeit (`durchstich.py`, `entwurf_testrender04.py`, `formen.py`); geprüft wird beim Aufteilen.

- [x] `durchstich.py` aufgeteilt: `base.py` (Look: Szene, Materialien, Licht, Kamera, Kontur, Rendern), Formen-Ebenen und Gegenstände je in eigener Datei; das Baby steht nur noch in `formen.py`; alle Bilder pixelgleich wie vorher. **Erledigt am 2026-12-18:** `base.py` (umbenannt aus `entwurf_testrender04.py`), `ebenen.py`, `gegenstaende.py`; „pixelgleich“ heißt im Rahmen des Rauschens, das Blender schon zwischen zwei Läufen zeigt, JSON-Dateien gleich

- [x] `blender/base.py` baut Körper, Augen, Bäckchen, Material, Licht, Kamera, Freestyle-Kontur und rendert die Ebenen (Körper, Gesicht, Augen) – Bau in `base.py`, Ebenen über `durchstich.py` und `ebenen.py`
- [x] Render entspricht Testrender 04 (ohne Herz, Alpha ca. 0,82); der Mund wird nicht gerendert, sondern im Browser gezeichnet – nachgerendert am 2026-12-18: gleich bis auf Rauschen
- [x] Knoten werden nach Typ gesucht, nie nach Name (Blender übersetzt Namen) – `node_of_type` in `base.py`

### M3.13 Eigenart: Vorlieben statt Mengen, Formen je nach Spielstil

Neu am 2026-12-18 (nachgetragen am 2026-12-18, Abgleich mit der Doku). Philipp am 2026-12-16: „Es sollen weitere Formen für mehr Eigenart je nach Erziehung und Pflege kommen.“ Steht vor M3.9, damit die neuen Formen dort gleich mit ausgestaltet werden. Einzelheiten zu Beginn der Aufgabe mit Bedenken und Alternativen.

**Erweitert und vor M3.2 gezogen am 2026-12-18 (AW).** Anlass: Normale Spieler nehmen fast alle denselben Weg (Kind zu 84–100 % „sanft“, Schulkind zu 89 % Stern, Snack-Fan und Kuschler zu 100 % Herz); zwei Geschwister mit normaler Pflege bekämen dieselben Formen. Vieles aus M2.15 und M2.17 (welches Spiel, Ball, Kunststücke, Essen, Ort) zählt für den Charakter nicht. Philipp: „Soll aber nachhaltig sein. Kommt ein neues Spiel, Essen, Ort dazu, soll sich das genauso ins Spiel integrieren und Auswirkungen haben wie die bisherigen.“

- [x] Vorschlag zum Ansehen zu Beginn: welche Vorlieben gezählt werden, wie, und Zielwerte für die Verteilung; von Philipp entschieden (AX, 2026-12-18: alles wie vorgeschlagen)
- [x] Nachhaltig: Spiele, Essen, Orte und andere Beschäftigungen stehen als Daten in einem Katalog und sagen dort, auf welche Vorlieben sie einzahlen; ein neuer Eintrag wirkt ohne Änderung an den Regeln. Ein Test stellt sicher, dass alles, was die Oberfläche anbietet, im Katalog steht. **2026-12-18:** `activities` in `src/core/forms.ts`, Wächter `src/ui/game/activities.test.ts` (Spiele, Kunststücke, Spielzeug je Ort, Gerichte)
- [x] Jede Stufe eine echte Wahl für normale Spieler; Geheimformen selten (auch „Stern zu häufig“ aus der Merkliste). **2026-12-18:** Kind drei, Jugend fünf, Erwachsen neun Formen plus drei geheime; sticht keine Vorliebe heraus, entscheidet die Erziehung; Stern verlangt Vielseitigkeit, Herz viel gezähltes Streicheln; sechs Platzhalter-Figuren aus Blender (`docs/bilder/formen-m3.13.png`)
- [x] Simulator: Bots spielen, was es im Spiel gibt (M2.15, M2.17), und Geschwister-Profile, die sich nur im Geschmack unterscheiden, enden meist in verschiedenen Formen. **2026-12-18:** Bots wählen aus dem Katalog (erst Vorliebe, dann Beschäftigung), Alltagsprofile würfeln je Leben einen Liebling; Geschwister verschieden in 99–100 %, Geheimformen bei Alltagsprofilen höchstens 2 %, häufigste Form höchstens 54 % (außer Snack-Fan; Stand nach AZ)
- [x] In der Küche zwei Gerichte zur Wahl; das gewählte zählt (AX3). **2026-12-18:** zweiter Teller links (`meal-2`), Gerichte wechseln reihum, gezählt in `dishes`
- [x] Alte Spielstände: bisherige Zähler übernommen (AX8), Regelversion 10
- [x] Kleine persönliche Spuren an Mochipo, unabhängig von der Form: ein Andenken je Stufe aus der stärksten Vorliebe (AX6); Regeln hier (`keepsakes`), Bilder in Phase 3 (Checkbox in M3.18)

- [x] Welche Formen dazukommen und woran sie hängen (Erziehung, Pflege, Gewicht aus M2.18), mit Philipp abgestimmt – gebaut als Platzhalter, Philipp sieht es an (AY: Ersatzform der Jugend, Namen, Zahlen)
- [x] Zusammen damit entschieden: „Vorlieben statt Mengen messen“ (laut Konzept gemeinsam zu entscheiden) – AX, 2026-12-18
- [x] Regeln der Formwahl im Kern, Tests, Simulator zeigt die Verteilung (`docs/balancing.md`, Abschnitt „Eigenart“)

### M3.14 Ersatzform „ausgeglichen“ je Stufe

Neu am 2026-12-18 (Philipp, BB, aus AY). Steht nach M3.13 und vor M3.15.

- [x] Neue Ersatzformen `child-balanced` und `teen-balanced` mit Platzhalter-Figuren und Namen; `child-lively` und `teen-round` keine Ersatzformen mehr
- [x] Das Kind wählt mit derselben Schwelle wie Jugend und Erwachsen
- [x] Schwelle mit dem Simulator so eingestellt, dass leichte Vorlieben schon reichen; „ausgeglichen“ häufig, aber nicht beherrschend (Stärke 0,3 statt 0,4, Vorsprung 0,05 statt 0,1; ausgeglichen bei Alltagsprofilen 11–20 %)
- [x] Tests, Simulator, Doku; End-to-End-Test grün (2026-12-18)

### M3.15 Erziehung spürbar und verständlich

Bis 2026-12-18 M2.19 (Neuordnung).

Neu am 2026-12-18 (Philipp, AZ3). Steht nach M3.14 und vor M3.16. Anlass: Erziehung wirkt nur auf die Form, ist bei pflegenden Spielern nach vier Treffern voll, und die Bedienung ist nicht zu erkennen (Loben nur im stolzen Moment durch Antippen, Tadeln durch Wegwischen des Quengel-Wunschs – „das weiß niemand, woher auch?“). Keine Knöpfe. Einzelheiten zu Beginn mit Bedenken und Alternativen; Ideen vom 2026-12-18: Nachgeben statt Schimpfen, Kopf hinhalten zum Loben.

- [x] Bedienung von Loben und Tadeln, mit Philipp entschieden (BA, 2026-12-18): Nachgeben statt Schimpfen, Loben im stolzen Moment, ✕ ohne Text neben jeder Wunschblase
- [x] Richtung von (a) mit Philipp entschieden (BD, 2026-12-18): Erziehung hat Folgen, die man spürt und versteht, und lässt sich jederzeit wieder drehen; frech ist die Folge von Nachgeben, nicht ein liebenswerter Stil
- [x] Quengeln in vier Lagen, in denen Mochipo etwas will, das gerade nicht gut ist: satt und will naschen; Schlafenszeit und will weiterspielen (Licht an); schmutzig und will nicht baden; krank und will keine Medizin. Nachgeben hat die natürliche Folge (Snack mit Gewicht; später eingeschlafen, morgens müde und schlechter gelaunt; Fleck bleibt; länger krank). Quengelblase zackig, klar anders als ein freundlicher Wunsch; Nachgeben bringt kein Herz, Mochipo schnappt sich, was es wollte
- [x] ✕ neben jeder Wunschblase (rund, weich, in der Farbe der Blase, gezeichnet, mindestens 44 px, beschriftet für Vorlesehilfen); Quengeln: ✕ ist Nein, Tipp auf die Blase ist Nachgeben. Regeln im Kern (Platzhalter): Nein +10 %, Nachgeben −10 %, Übergehen −5 % nur, solange jemand da ist
- [x] Folgen niedriger Erziehung (Platzhalter): K1 frech quengelt öfter (bei 0 % etwa alle sechs wachen Stunden, bei 100 % etwa alle 20); K2 Kunststücke lernt ein freches Mochipo langsamer, ein braves schneller; K3 Pflege wird mühsamer, nie unmöglich (Medizin oder Licht aus erst beim zweiten Versuch – das ist die Quengel-Lage, das ✕ ist der zweite Versuch); K4 die Reifeform verlangt mindestens 50 % Erziehung
- [x] Stolzer Moment sichtbar (c): Nach einem Nein schmollt Mochipo kurz, beruhigt sich und hält den Kopf hin – Antippen lobt sichtbar (Sterne, eigener Laut; drei Varianten, Philipp hört sie vor dem Push an). Die übrigen stolzen Momente bleiben. Loben +5 %, höchstens einmal je Stunde – Laut C gewählt (BF)
- [x] Brav sieht man: Es macht mit, schläft gleich ein, nimmt die Medizin; ein freches, das wieder brav wird, zeigt den Weg. Ohne Spott: Mochipo lacht den Spieler nie aus (BF)
- [x] Kern mit Tests, Regelversion erhöht, Simulator (Bots sagen je Profil Nein oder geben nach), Status und Konzept nachgezogen
- [x] Nachgehalten: (b) Erziehung sinkt ohne Zuwendung langsam zurück – nach (a) im Simulator prüfen, dann mit Philipp entscheiden (Philipp, 2026-12-18) – geprüft (BE3 in `docs/stand.md`), entschieden: wird nicht gebaut (BF)

### M3.22 Erziehung aus vielen Faktoren

Neu am 2026-12-18 (Philipp, BG). Steht vor M3.16. Anlass: Nach M3.15 ist die Erziehung bei Pflegenden nach etwa zehn Tagen voll, fast nur durch Loben nach gewonnenen Spielen. Erziehung soll aus vielen Faktoren entstehen, jeder zählt weniger.

- [x] Nur was Mochipo etwas beibringt zählt (Grenzen, Routinen, Ermutigung), nicht die reine Versorgung – sonst zählt Füttern doppelt
- [x] Faktoren im Kern (Platzhalter, Zahlen in `balance.ts`): Nein beim Quengeln +4 %, Loben im stolzen Moment +2 % (höchstens einmal je Stunde), rechtzeitig ins Bett bringen (Zubettgehzeit vor der Schlafzeit) +2 %, Kunststück üben +2 %, nach einem verlorenen Spiel streicheln +2 %, erst Mahlzeit, dann Snack +1 % (je höchstens einmal am Tag); Nachgeben −4 %, Übergehen −2 %. Tests, Regelversion
- [x] Einzelheiten (BI, 2026-12-18): „erst Mahlzeit, dann Snack“ zählt bei der ersten Mahlzeit des Tages, wenn es vorher keinen Snack gab; nach einem verlorenen Spiel hält Mochipo zehn Minuten den Kopf hin, Streicheln tröstet; der Stern verlangt 95 % statt 100 %
- [x] Zählt ein Faktor, zeigt Mochipo kurz ein kleines Sternchen – so merkt ein Kind, was zählt. Beim Nein erst, wenn es sich beruhigt hat und den Kopf hinhält; die großen Sterne bleiben dem Loben (BI)
- [x] Nach der Messung: Bleibt die freche Form für Pflegende, die nachgeben, unerreichbar, Nachgeben −6 %; dominiert das Loben, zählt es seltener (etwa höchstens dreimal am Tag) (BI) – beides gebaut, reicht aber nicht (BJ in `docs/stand.md`)
- [x] Nach BJ entschieden (BK, 2026-12-18): Naschen-Quengeln auch beim Ankommen (bei 0 % jeder zweite Besuch, bei 100 % jeder siebte, Platzhalter); Routinen je +1 %; neu messen
- [x] Simulator: Wer pflegt, erreicht 100 % frühestens gegen Ende der Jugend; frech wird man vor allem durch Nachgeben, nicht durch Abwesenheit; die freche und die brave Form bleiben erreichbar – Abschnitt „Erziehung (M3.22)“ in `docs/balancing.md`; nach BK erreicht bis auf Vielbesucher (Schulkind voll an Tag 7,7); so gelassen, nachgestellt wird nach der Testwoche (BM)
- [x] Konzept (Tabelle der Werte, Aktion 6) nachgezogen

### M3.16 Verhalten und Ausdruck

Bis 2026-12-18 M3.4 „Animationen und Ausdrücke als Daten“ (Neuordnung).

- [x] End-to-End-Test (`npm run e2e`) nach M3.16 laufen lassen – grün, zwei von zwei Leben, 15,8 Minuten (2026-12-18); er deckt auch M3.22 ab (Philipp, 2026-12-18: nicht nach M3.22). Seit M3.22 quengelt ein sattes Mochipo beim Öffnen öfter (BK) – darüber könnte der Test stolpern

Im Browser, nicht in Blender. Animationen und Ausdrücke sind seit M0.6 und M2.x Daten (`src/scene/clips.ts`, `expression.ts`); offen ist, was das Verhalten zeigt.

- [x] Alle Stimmungen, Aktions-Animationen und Lebenszyklus-Momente als Daten (siehe Konzept), gebaut aus Haltung, Augen, Mund und Effekt-Elementen – zu Beginn abgleichen, was davon seit M2.x schon steht
- [x] Abgleich (BN, 2026-12-18): seit M2.x stehen 15 Stimmungen, rund 30 Reaktionen, drei Bewegungs-Charaktere, Schlüpfen, Entwicklung, Altwerden und Abschied. Neu: Stimmung „kritisch“ (sehr blass, kaum Bewegung, Schweißtropfen). „Happen wandert durchs Gelee“ und Schaumbad gehen nach M3.20
- [x] Charakterzüge verändern Verhalten, Bewegung und Reaktionen – seit M3.13 mit sechs Vorlieben: Der Charakter der Szene kennt bisher nur ruhig, verspielt, verschmust (`characterFor`); neugierig, Wasserratte, fleißig, Genießer zeigen sich noch nicht. Entschieden (BN): keine starren Charaktere; jede Vorliebe bringt eigene Einfälle und kleine optische Merkmale (etwa Wasserratte glänzt nasser, Genießer rosigere Bäckchen, neugierig wacherer Blick), je stärker, desto deutlicher; Züge mischen sich
- [x] Brav zeigt sich sichtbar, nicht nur als Fehlen von frech (Philipp, 2026-12-18, BH): Ein braves Mochipo zeigt von sich aus kleine gute Gewohnheiten (Beispiele: nach dem Essen mit einer Verbeugung bedanken, den Ball in die Ecke räumen, vor dem Schlafen „gute Nacht“ winken, geduldig warten statt drängeln), je höher die Erziehung, desto öfter. Brav und frech sind Charakterzüge wie die Vorlieben. Entschieden (BN): Verbeugung nach dem Essen, „gute Nacht“-Wiegen mit dem Blättchen beim Licht aus, Ball nach dem Spielen zur Seite stupsen; ab 50 % Erziehung, mit steigender öfter
- [x] Gleiche Animation funktioniert für alle Formen (in der Werkbank an Baby, Jugend und Stern geprüft, `docs/bilder/verhalten-formen-m3.16.png`)
- [x] Stufen auf dem Weg zu „kritisch“, etwa „beleidigt“, aus den Zählern des Kerns; Aufpäppeln macht Freude (Philipp, 2026-12-16) (nachgetragen am 2026-12-18, Abgleich mit der Doku). Entschieden (BN): beleidigt nur, wenn jemand da ist und ein Bedürfnis übergeht, nie wegen Abwesenheit; ein eigener Moment der Erholung nach krank oder kritisch
- [x] Der Senior wird über Tage ruhiger (Ablauf „Abschied“ in `docs/design.md`, mit M0.6 abgenommen) (nachgetragen am 2026-12-18, Abgleich mit der Doku)
- [x] Mit Philipp geklärt, ob es mehr Kunststücke (in AO waren rund sechs je Leben genannt) und mehr Ereignisse (Regen, Marienkäfer, Tag-Geburtstage, Jahreszeiten) geben soll (nachgetragen am 2026-12-18, Abgleich mit der Doku) – ja, als eigene Aufgabe M3.23 (BN)

### M3.23 Mehr für die Erwachsenenzeit und die Küche

Neu am 2026-12-18 (Philipp, BN). Steht nach M3.16 und vor M3.17. Anlass: Die Erwachsenenzeit ist die längste (rund 60 bis 70 % der Besuche), bietet aber nichts Neues mehr – die drei Kunststücke sitzen spätestens in der Jugend, die sechs Fundstücke sind nach einigen Tagen gefunden. „Genießer“ wird man nur durch Kuchen, was BD widerspricht, und die Küche hat als einziger Ort kein Spiel.

Plan entschieden am 2026-12-18 (BO). Leitgedanke: nicht mehr Inhalt, sondern verteilt – jede Stufe bringt etwas Neues, die Erwachsenenzeit wird kürzer.

- [x] Drei Kunststücke, die erst Erwachsene lernen, gestaffelt: je Woche der Erwachsenenzeit wird eins neu, Mochipo will es von sich aus üben – Turm, Wackeltanz, Doppelsalto (Animationen als Daten, Laute aus dem Bestand); verfügbar je Stufe steht im Katalog des Kerns (`from`)
- [x] Vier Fundstücke nur für Erwachsene, höchstens einer alle fünf Tage, auf einem kleinen Wandbrett im Zimmer (Platzhalter-Bilder aus Blender) – Eichel, Knopf, Schlüssel, Meerglas; das Brett hängt ab der Erwachsenenzeit, auch leer
- [x] Küchenspiel „Rezept“ ab der Jugend (BP; in BO „ab erwachsen“): Mochipo denkt an zwei bis vier Zutaten nacheinander, man wirft sie in derselben Reihenfolge in den Topf; gelungen kostet Mochipo; wer gewinnt, bekommt längere Rezepte. Laune wie die anderen Spiele, zählt voll auf „Genießer“, nicht satt, kein Gewicht. Kuchen zählt für „Genießer“ nur noch halb – gebaut: Wunsch „kochen“, Topf links, Möhre, Pilz, Tomate, Brokkoli vorn, Gedankenblase mit gezeichneter Zutat; im echten Spiel durchgespielt (Playwright)
- [x] ~~Baby schlanker: nur Grundpflege, Streicheln, Ball und „Blüten fangen“; Verstecken und Seifenblasen ab dem Kind~~ – entfallen (BP): Die Kind-Form hängt am Baby-Tag
- [x] Erwachsenenzeit 21 statt 30 Grundtage (Platzhalter, Regelversion 14); im Simulator geprüft, dass Reifeform und Geheimformen erreichbar bleiben (Leben rund 44 statt 53 Tage, alle Formen erreicht)
- [x] Mehr Ereignisse, zuletzt (geringerer Vorrang): Regen als kurzer Schauer auf der Wiese, nur wenn kein Spiel läuft, danach eine Pfütze zum Hüpfen (die Wasserratte lieber); Herbstblätter September bis November auf der Wiese; Marienkäfer im Zimmer oder auf der Wiese; kleiner Jubel bei der Begrüßung an Lebenstag 10, 20, 30, 40, 50 – gebaut; Regen kommt beim Betreten der Wiese mit 20 % (Platzhalter), einmal je Besuch wie der Schnee
- [x] Zu Beginn den Plan hinterfragen (BO, 2026-12-18)
- [x] Außer der Reihe (BR, 2026-12-18): „zuletzt gesehen“ laufend speichern, solange die App sichtbar ist; geprüft mit einem harten Schließen ohne Wegsehen – höchstens alle 15 s im Speicher vermerkt, mit dem nächsten Speichern (spätestens nach einer Minute) festgehalten; Sitzungstests mit Gegenprobe; End-to-End-Test schließt im gepflegten Leben immer hart und verlangt Begrüßung und Ereignis
- [x] Simulator (Bots spielen das Küchenspiel über den Katalog, Verfügbarkeit je Stufe), Tests, Regelversion, Konzept
- [x] Neue Laute vorerst aus dem Bestand; ein neuer Laut wird Philipp vorgespielt – kein neuer Laut nötig

### M3.17 Augenzustände und Ankerpunkte

Bis 2026-12-18 M3.2 (Neuordnung).

Plan hinterfragt und entschieden am 2026-12-18 (BS → BT): alle Empfehlungen.

- [x] Augen als eigene Bilder je Zustand: offen, Bogen-Lachen, zu, Spirale, neu groß-feucht (`wet`) und zusammengekniffen (`squint`, > <); „halb zu“ nach BT kein Bild, sondern ein Lid im Browser über offenen und feuchten Augen (stufenlos, mit Lidstrich, auch beim Blinzeln; je Auge eigene Öffnung, „ein Auge auf“ im Schlaf)
- [x] Ankerpunkte im JSON: Augen (Mitten), Mund (Kasten), Kopf (`top`, neu `crown` über dem Blättchen, `brow` Stirn), Wangen (`cheek-left`, `cheek-right`), Augenwinkel (`tear`, neu `tear-right`); Herzen, Sterne, Wölkchen und Schlaf-Bläschen am `crown`, Schweiß an der Stirn, Tränen abwechselnd an beiden Augen
- [x] Glanzlichter als eigene Ebene (`glints`): starr, verschwinden unter dem Lid, zittern bei feuchten Augen (nicht bei „Bewegung reduzieren“)
- [x] Eingesetzt (BT): traurig, gerührt, geknickt und neu „bettelnd“ (Quengeln um Naschen und Aufbleiben) mit feuchten Augen; quengelig (Baden, Medizin), Verweigern, Anstrengung beim Turm und Seife beim Rubbeln mit > <
- [x] Alle 23 Formen neu gerendert, Übersicht `docs/bilder/augen-m3.17.png`; von einem frischen Subagenten geprüft, Befunde behoben

### M3.18 Alle Formen ausgestalten

Bis 2026-12-18 M3.9, dazu der Rest von M3.3 „Formen-Generator“ (Neuordnung).

Früher M0.6. Ergebnis in `blender/formen.py` (Formen als Daten, die einzige Quelle; ein eigenes `docs/formen.md` nur, wenn es mehr sagt als die Daten) und Testrenders in `docs/bilder/`.

Plan hinterfragt und entschieden am 2026-12-18 (BU → BV): Leitfarbe und Leitmerkmal je Vorliebe, Verwechsler beheben, Andenken als Anhängsel, alles auf einmal mit einer großen Abnahme.

- [x] Je Form: ID, Anzeigename (als i18n-Schlüssel), Stufe, Farbe, Proportion, Merkmale (Zipfel, Tropfrand, Muster, Accessoire), Augenstil – in `blender/formen.py` und `src/i18n/de.ts`; Leitfarben `LEAD` je Vorliebe (BV)
- [x] Mindestens ein Testrender je Form aus Blender – das Vorschaubild jeder Figur; Übersicht `docs/bilder/formen-m3.18.png`
- [x] Baby und Kind in klarer Grundform, Erwachsene klar unterscheidbar, Reife- und Geheimformen besonders – Verwechsler behoben: „Kind lebhaft“ mit Wirbel statt kaum sichtbarer Sommersprossen, „Kind sanft“ Pfirsich statt Mint (Rosé war dem Baby zu nah), „Neugierig“ mit Fühlern statt ohrenartiger Spitzen, „Fleißig“ mit Stirnband statt Pflaster
- [x] Roter Faden (BV): Formen einer Vorliebe tragen über die Stufen dieselbe Leitfarbe, ihr Leitmerkmal wächst (Test in `src/scene/figure.test.ts`); Kinderformen und die neugierige Jugend bündeln mehrere Vorlieben (Mischfarbe; die neugierige Jugend trägt Fühler und schmales Stirnband, so beginnt die fleißige Linie dort)
- [x] Fortschritt erkennbar (Philipp, 2026-12-16): Mochipo wächst sichtbar von Stufe zu Stufe, aufeinanderfolgende Stufen unterscheiden sich auf einen Blick. Ausgangspunkt ist der Stand aus M3.12: Formen in `blender/formen.py` (Größe, Silhouette, Merkmale, Blättchen je Stufe), Test „wachsen von Stufe zu Stufe sichtbar“ in `src/scene/figure.test.ts`
- [x] Formen mit Zipfeln, Tropfrand oder Accessoires im Browser verformt geprüft – Fühler, Flossen, Stirnband und Glasur beim Ziehen in der Werkbank (Playwright)
- [x] Die Formen aus M3.13 und M3.14 (`child-balanced`, `teen-balanced`, `child-splashy`, `teen-explorer`, `teen-splashy`, `adult-explorer`, `adult-swimmer`, `adult-acrobat`) ausgestaltet statt Platzhalter; „Neugierig“ ähnelt mit seinen Fühlern den Katzenöhrchen von „Verspielt“, die beiden planschigen Formen sind sich farblich nah (nachgetragen am 2026-12-18)
- [x] Andenken je Stufe (M3.13, AX6) als kleine Merkmale an Mochipo, je Vorliebe eins, sichtbar in der Szene (nachgetragen am 2026-12-18) – Anhängsel aus Blender (`keep-*`), `setKeepsakes` in der Bühne, Werkbank-Zeile „Andenken“, Bild `docs/bilder/andenken-m3.18.png`
- [x] Namen der Formen (AY2) mit Philipp, wenn er die neuen Formen sieht (BV) – entschieden als BZ: Spitznamen mit dem Grund klein darunter (Entwicklung und Galerie); KI-Übersetzung vorbereitet (`docs/i18n.md`)
- [x] Außer der Reihe (BX, 2026-12-18): Favicon und App-Icons neu aus `blender/icon.py` – Mochipo groß, weißer Saum, auf hellem und dunklem Grund lesbar; Apple und „maskable“ auf dem Hintergrund der Szene
- [x] Von Philipp abgenommen (2026-12-18: „sehr gut, gefällt mir“)

### M3.19 Ei als Form ausgestalten

Bis 2026-12-18 M3.11 (Neuordnung).

Baut auf dem Entwurf aus M3.10 auf, nach M3.18.

Plan hinterfragt und entschieden am 2026-12-18 (CA → CB): CA1 bis CA3 und CA6 wie empfohlen, CA4 ohne Finger; CA5 und Philipps Wunsch nach großen Momenten (CC) entschieden als CD: alles wie empfohlen.

- [x] Feinschliff des Looks mit Philipp, ausgehend von der Wahl aus M3.10 (Gelee-Ei mit Tupfen, Baby darin, Risse) – gebaut nach CB und CD, Philipp sieht es an. Aus der Abschlussprüfung vom 2026-12-16: ~~Ein rosa Tupfen sitzt auf der linken Wange des Babys und wirkt wie ein einseitiges Bäckchen~~ (in M2.7 nach oben verschoben); ~~`docs/bilder/entwurf-ei-gewaehlt.png` ist oben angeschnitten; wie aus den Einzelbildern die beiden Übersichtsbilder entstehen, steht nirgends; ohne Argumente baut `entwurf_ei.py` keine Szene~~ (erledigt mit CA5)
- [x] Ebenen und Zustände nach dem Format aus M2.3 (Augen und Mund optional), gerendert wie die übrigen Formen – vorgezogen in M2.7 (Philipp, 2026-12-17), erledigt dort
- [x] Wackeln, Stupsen und Risse im Browser geprüft (M3.19: Kippeln, Antippen, Risse mit Splittern im Spiel mit Playwright aufgenommen) (in M2.7: Risse und Stupsen über die Bühne); das gezeichnete Ei der Werkbank (`Egg` in `src/spike/icons.tsx`) entfällt – entfallen am 2026-12-17 mit dem Spiel der Werkbank
- [x] Baby im Ei schläft, blinzelt beim Antippen heraus, ab dem zweiten Riss wach und drückt gegen die Schale; neu gerendert aus der heutigen Babyfigur (CA1)
- [x] Ei kippelt statt zu atmen, mit den Rissen öfter und kräftiger; Antippen lässt es weg von der Hand kippeln (CA2)
- [x] Neuer Riss mit Ruck, Splittern und Knack-Laut (CA3)
- [x] Reste aus der Abschlussprüfung (CA5, CD): eine neue Übersicht `docs/bilder/ei-m3.19.png` aller Zustände, entsteht mit `sh blender/durchstich.sh egg` (beschrieben in `blender/ei.py` und `blender/README.md`); `entwurf_ei.py` heißt `ei.py` und hat keine Varianten mehr, die beiden alten Entwurfsbilder sind entfernt
- [x] Große Momente (Philipp, 2026-12-18, CC → CD): Vorboten in den letzten Stunden vor einer Entwicklung (Blättchen schimmert, Funkeln, zappelig) (CC1)
- [x] Entwicklung rund 12 bis 15 Sekunden: Licht dimmt, Musik, Lichtpünktchen ziehen heran; Silhouette wabbelt immer schneller; Höhepunkt mit Schein, Funkenregen und Akkord; Enthüllung mit Freudenhüpfer, größerem Namen und Jubelmelodie; läuft von selbst (CC1, CC2)
- [x] Schlüpfen rund acht bis zehn Sekunden ab dem letzten Riss: Rütteln, Licht durch die Risse, Stille, Schale springt mit Schein und Funken auf, Baby blinzelt, schaut sich um, erster Laut, Herzchen, Willkommensmelodie (CC3)
- [x] Klang mit Web Audio im Klangbild „Rein“ (Klangteppich, Akkord mit Glöckchen, Melodien), drei Fassungen (Glocken, Spieluhr, Harfe) in der Werkbank und im Zeitraffer (`?klang=…`) (CC4)
- [x] Philipp hört die drei Fassungen lokal an und wählt eine (CC4): Spieluhr (CF, 2026-12-18)
- [x] Kind, Jugend, Erwachsen und Reifeform voll (Reifeform mit Blüten statt Funken), Altwerden kurz und ruhig (CC5); bei „Bewegung reduzieren“ weniger Wabbeln, kein Flackern, kein Blitz öfter als dreimal je Sekunde; End-to-End-Test wartet länger

### M3.20 Hintergründe, Requisiten und Effekt-Elemente

Bis 2026-12-18 M3.7 (Neuordnung).

Plan hinterfragt am 2026-12-19 (CG in `docs/stand.md`), entschieden als CH: alles wie empfohlen, in drei Schritten mit Ansehen dazwischen (CG9). Die Status-Karte bekommt nach Philipps Rückfrage einen neuen Vorschlag (CI), als Richtung angenommen (CJ).

- [x] Hintergründe der vier Orte (Zimmer, Küche, Bad, Wiese, je mit und ohne Licht, seit M2.4 als Zeichnungen in `src/scene/backdrops/`) im selben Stil (auch im Dunkeln darf das Gelee nicht trüb wirken) – als Vektor überarbeitet (CG1), je Ort ein Erkennungszeichen in der mittleren Spalte, Bad-Matte und Böden geglättet (CG2), jeder dunkle Ort mit eigenem sanftem Licht hinter Mochipo (CG3). Gebaut in Schritt 1 (2026-12-19): `npm run backdrops` (`tools/backdrops.ts`), Bild `docs/bilder/hintergruende-m3.20.png`; von Philipp abgenommen (2026-12-19: „gefällt mir“)
- [x] Napf, Snack, Häufchen, Schaum, Medizin als eigene Bilder (Napf, Snack, Medizin, Häufchen, Schwamm und Bälle seit M2.4 aus Blender, vorgezogen am 2026-12-17, dazu seit M2.6 bis M2.15 Lampe, Blütenbaum, Blüte, Busch, Blatt, Seifenblase, Flecken, Suppe, Obst und Fundstücke; seit M3.20 der Schaum als Effekt-Bild aus Blender)
- [x] Effekt-Elemente im Mochipo-Look: Schlaf-Bläschen, Schweißtropfen, Träne, Herz, Funkeln, Dampfwölkchen und weitere nach Bedarf – neu: Lobestern, eigener Schweißtropfen, Schaum (CG7), dazu der Bissen; gebaut in Schritt 2 (2026-12-19), von Philipp abgenommen
- [x] Bodenschatten für Mochipo – in der Farbe des Bodens, mit leichtem Schimmer in Mochipos Farbe (CG4); auch die Schatten der Gegenstände in der Farbe des Bodens (`GROUND_SHADE` in `src/scene/layout.ts`)
- [x] Decke für den Urlaubs-Modus: in der Pause schläft Mochipo zugedeckt (Y3, 2026-12-17) (nachgetragen am 2026-12-18, Abgleich mit der Doku) – Patchwork-Decke aus Blender (`blanket`), als Gitter über die untere Körperhälfte gelegt, atmet mit; in der Werkbank unter „Ausdruck“ → „Decke“
- [x] Status-Karte unter dem Herz (bis 2026-12-19 hier „Erinnerungskarte“ genannt, CG8) mit sprechenden Symbolen, die ohne Text verständlich sind (Philipp, 2026-12-18, Variante c): Stufe mit Weg zur nächsten, Gewicht etwa als Mochipos eigene Silhouette, Erziehung mit einem eigenen Zeichen statt der Schleife; dabei den oben abgeschnittenen Ring der aktuellen Stufe beheben. Philipp (CH): Die Silhouette nicht doppelt, das ganze Fenster soll verständlicher und ansprechender werden – Richtung CI angenommen (CJ): Silhouette nur als Zeiger der Gewichtsskala, Blättchen im ganzen Kreis mit Ring, Sternchen für die Erziehung, Fotoalbum für „Bisherige Gefährten“, Karte deckend mit Symbolen im Mochipo-Look; gebaut in Schritt 3 (2026-12-19) samt Album, Gelee-Knöpfen und Kartensprache (CK1, CK4, CK5), von Philipp abgenommen
- [x] Eigenes Bild für die Sterne beim Loben; M3.15 nutzt vorerst das Funkeln (Beobachtung aus M3.15, 2026-12-18) – Lobestern seit Schritt 2, auch für das Sternchen eines gezählten Erziehungsfaktors
- [x] Aus M3.19 (CH, 2026-12-19): Gegenstände im Bild (Lampe, Wandbrett, Funde) dimmen im großen Moment mit – Bühne `setDimmed`; Splitter und Schale beim Schlüpfen bleiben hell
- [x] Aus M3.16 (BN): „Happen wandert durchs Gelee“ bei der Mahlzeit und das Schaumbad beim Waschen – Bissen sinkt vom Mund nach unten und löst sich auf (gefärbt je Essen); Schaumhäufchen wachsen beim Rubbeln auf Mochipo und zerplatzen beim Abspülen (statt der Bläschen im Dokument)
- [x] UI und Design abschließend überarbeiten (Philipp, 2026-12-19: „das hier ist wohl der letzte Meilenstein, der wirklich an der UI und dem Design arbeitet – danach soll all das wirklich passen“; auch bestehende Elemente) – Vorschläge als CK (Knöpfe oben, Schrift, Blasen, Album, Kartensprache, Desktop, Texte über Mochipo), entschieden als CL: alles wie empfohlen, Schrift als eigene Datei. Schritt 3: Status-Karte, Album, Knöpfe oben, Kartensprache (CK1, CK4, CK5), von Philipp abgenommen (2026-12-19: „gefällt mir sehr gut“); Schritt 4: Schrift, Blasen, Desktop, Texte (CK2, CK3, CK6, CK7), gebaut am 2026-12-19, von Philipp abgenommen („gefällt mir sehr gut“); dazu ohne Antipp-Markierung des Browsers (Philipp, 2026-12-19)
- [x] Abschluss (2026-12-19): Abgleich, ob alles Offene nachgehalten ist (iPhone-Prüfung und volles Bild der Gegenstände nach M3.21, Reifeform bei Wochenend-Pausen nach M5.1); End-to-End-Test grün (2 von 2, 15,2 Minuten)
- [x] Außer der Reihe (Philipp, 2026-12-19): Häufchen kamen nach einer Abwesenheit alle auf einmal (Regel: Während niemand da ist, läuft nur die Zeit bis zum ersten, Regelversion 15); die Turnmatte im Zimmer lag über den Häufchen und fing ihre Tipps ab (Häufchen jetzt vorn links und rechts von Mochipo, weg von Matte, Lampe und Ball; ihre Knöpfe stehen im Dokument nach denen der Gegenstände und gehen deshalb vor)

### M3.21 Einbau und Performance

Bis 2026-12-18 M3.8, dazu M4.3 „Galerie final“ (Neuordnung).

- [x] Platzhalter ersetzt: Gedankenblasen, Wünsche, Rezept-Spiel und „Blüten fangen“ zeigen die Bilder aus Blender statt der SVG-Zeichnungen aus M2.4; Zahlen für Zeit, Größe und Gefühl bleiben bis zur Testwoche vorläufig (CM1)
- [x] Ebenen je Form erst bei Bedarf laden (seit M3.12 lädt die Bühne eine Figur erst, wenn sie gezeigt wird) und wieder freigeben: im Grafikspeicher nur die aktuelle Figur und die eines laufenden Moments, das Ei nicht (CM2)
- [x] Flüssig auf einem modernen iPhone, samt den Neuerungen aus M3.20 (Ring der Status-Karte, welliger Pegel der Blasen, Schrift): von Philipp geprüft (2026-12-19, CM3)
- [x] Gedrosselt gemessen statt auf alten Geräten (Chrome mit vier- bis sechsfach gedrosselter Rechenleistung, dazu die Safari-Engine ohne Oberfläche); Grafikspeicher, Ladezeit und Bilder pro Sekunde in `docs/stand.md` notiert (CM3). Alte und mittlere Geräte prüft die Testwoche (P4)
- [x] Bild der Gegenstände nach Anlass in vier Bilder geteilt (CM4; Andenken zur Grundausstattung, weil Mochipo sie ab dem Kind ständig trägt): Grundausstattung (immer, samt Andenken), Ereignisse, Sammlung (Fundstücke, Wandbrett), Momente und Küche (Eierschale, Splitter, Topf, Zutaten). In den Grafikspeicher kommt ein Bild erst, wenn es gebraucht wird; die Dateien lädt die App nach dem Start im Hintergrund. Bisher ein Bild mit 1.024 × 4.096 px und 64 von 64 Feldern, rund 22 MB im Grafikspeicher
- [x] Galerie „Bisherige Gefährten“ mit den echten Formen geprüft (2026-12-19, alle 23 Formen samt Silhouetten, Bild `docs/bilder/galerie-m3.21.png`); Silhouetten mit Hinweis für ungesehene gibt es seit M2.7 (bis 2026-12-18 eigene Aufgabe M4.3)

### Prüfpunkt P3

- [x] Vorher: Abgleich, ob alles Offene in Roadmap oder „Spätere Versionen“ nachgehalten ist (CLAUDE.md) – 2026-12-19, 18 Checkboxen nachgetragen
- [x] Alle Formen im Spiel (Galerie mit allen 23 Formen geprüft, M3.21)
- [x] Läuft flüssig auf Android und iPhone (Philipp auf Android und modernem iPhone; gedrosselt gemessen in M3.21; ältere Geräte in P4)
- [x] Von Philipp abgenommen (2026-12-19; End-to-End-Test vorher grün)

### Entfallen bei der Neuordnung (2026-12-18)

Diese Aufgaben stammen aus der Planung vom 2026-12-15 und sind durch spätere Arbeit erledigt oder überholt.

- **M3.3 Formen-Generator:** `blender/formen.py` erzeugt seit M3.12 alle Formen aus Daten; die Senior-Variante (Pusteblume, Verblassen im Browser) steht seit M3.12. Der Rest (Formen an einer Stelle) ist Teil von M3.18.
- **M3.5 Headless-Rendering der Ebenen:** `blender/durchstich.py` rendert seit M0.8 ohne Oberfläche alle Formen in Ebenen mit 1.024 px, transparent; seit M3.1 aufgeteilt (`base.py`, `ebenen.py`, `gegenstaende.py`).
- **M3.6 Ebenen-Packer:** `blender/durchstich.sh` schneidet zu, wandelt nach WebP, schreibt die Beschreibung und legt alles nach `public/figuren/`. Ein eigenes `tools/pack.ts` bringt nichts; ob der Name „durchstich“ bleibt, klärt M4.3.
- **Galerie final (bis 2026-12-18 M4.3, nicht das heutige M4.3):** Silhouetten mit Hinweis gibt es seit M2.7; die echten Formen kommen mit M3.18 von selbst; geprüft wird in M3.21.

## Phase 4 · Testwoche

Neu bei der Neuordnung am 2026-12-18 (Philipp): was vor der Testwoche fertig sein muss, dann die Testwoche selbst.

### M4.1 Geräusche

Bis 2026-12-18 M4.1 in Phase „Feinschliff“; vor die Testwoche gezogen: Die Familie testet ein fertiges Spiel (Neuordnung).

Neu gefasst am 2026-12-20 (CQ, aus CP in `docs/stand.md`): Die ersten Punkte stammten aus der Roadmap vom 2026-12-15, seither klingt fast alles. Es geht darum, den Klang fertig zu machen. Hörproben laufen lokal in der Werkbank und im Zeitraffer; gepusht wird erst, wenn Philipp gehört hat.

- [x] ~~Kurze Töne für Aktionen, Rufe, Entwicklung, Abschied – erzeugt mit Web Audio, Klangbild „Rein“ (Entscheidungen vom 2026-12-15); Feinschliff der Laute aus der Werkbank~~ – ersetzt am 2026-12-20 durch die Punkte unten (CQ): Aktionen und Entwicklung klingen seit Phase 2 und 3
- [x] Fehler behoben (CP2): kein Schnarchen nach dem Abschied, auch nach dem Neuladen (gemessen: null neue Klangquellen in zwölf Sekunden, vorher acht; wer fort ist, bleibt unsichtbar und stumm, bis das neue Ei erscheint: `departed` in `src/scene/stage.ts`); ein Ei hat keine Stimme mehr, auch das neue Ei nach dem Abschied nicht; ein verdeckter Tab bleibt ganz still (`audible` in `src/scene/audio.ts`)
- [x] Rückkehr (CP2 b): Die Begrüßung ist zu hören – sie geht vor, die Stimmung wechselt leise (Philipp wählte das aus zwei Fassungen, CR). Die Regie plant die Begrüßung jetzt, bevor die Stimmung wechselt (`update` in `src/ui/App.tsx`, `sync` und `greet` in `director.ts`). Ersetzt „Laute bei der Rückkehr überlagern sich nicht“ (Abgleich P3): Die Vermutung traf nicht zu, der zweite Laut entfiel ganz
- [x] Rufe (CP3): Mochipo ruft selbst, wenn eine Blase neu ruft (`call` in `director.ts`) – Hunger „hm-hm“, Müdigkeit Gähnen, Laune `ask`, Schmutz `ugh`; die beiden neuen in je zwei Fassungen im Wechsel (CR). Kein Ton der Bedienung, die Vibration bleibt
- [x] Abschied (CP4): Das Wiegenlied vom Schlüpfen kehrt leise und langsam wieder (`farewell` in `src/scene/music.ts`; Philipp wählte es aus drei Fassungen, CR)
- [x] Abwechslung (CP5): je zwei weitere Fassungen für Kichern, „hm-hm“, „mh“ und Gurren, zufällig gewählt, nie zweimal dieselbe hintereinander (`CUE_VARIANTS`, `pickVariant`); von Philipp angehört
- [x] Dinge der Welt (CP6): Klick des Lichtschalters (nur, wenn das Licht wirklich wechselt), Gummiball am Boden (je härter, desto lauter; nur ein echter Aufprall klingt, `thuds` in `src/scene/props.ts`), Wischen beim Rubbeln (Philipp wählte je eine aus zwei Fassungen, CR). Kein Regen
- [x] Bedienung ohne Tastentöne (CP7, 2026-12-20): Es klingen Mochipo und seine Welt, nicht die Knöpfe
- [x] ~~Am iPhone geprüft (Philipp, CP8): Stummschalter aus und an, Musik im Hintergrund, Ton nach Anruf oder App-Wechsel~~ – entfällt (Philipp, 2026-12-20): kein iPhone zur Hand, „wir können doch davon ausgehen, dass es funktioniert“. Keine Prüfung am Gerät oder im Simulator, kein Code dafür; fällt in der Testwoche auf, falls etwas nicht stimmt (P4)

### M4.2 Barrierearmut

Bis 2026-12-18 M4.4; vor die Testwoche gezogen, Kinder spielen mit (Neuordnung).

Zuschnitt am 2026-12-20 (Philipp): „nicht viel Arbeit und Zeit, nur das Nötigste“. Erst kurz geprüft, dann nur die Lücken geschlossen; was aufwendiger wäre, steht unter „Spätere Versionen“ in `docs/konzept.md`.

- [x] `prefers-reduced-motion`: weniger Hüpfen, keine Funken – geprüft am 2026-12-20: Die Bühne dämpft über `src/scene/motion.ts`, und in der Bedienung läuft bei „Bewegung reduzieren“ keine Endlos-Animation (im Browser gemessen: Ei, Zimmer, Küche, Bad, Wiese, Status, Album, Einstellungen). Nicht gebaut: ruhige Fassungen der dunklen Hintergründe; Sterne funkeln und Glühwürmchen wandern dort weiter, klein und langsam („Spätere Versionen“)
- [x] Bedienelemente mit zugänglichen Namen – geprüft am 2026-12-20: An allen Orten und in allen Karten hat jedes Bedienelement einen Namen. Nicht gebaut: Die Gerichte in der Küche heißen weiter „Mahlzeit“ und „Andere Mahlzeit“; je Gericht ein Name wäre ein neuer Satz Texte („Spätere Versionen“)
- [x] Ausreichende Kontraste im Rahmen – nachgerechnet am 2026-12-20: Tinte auf Karte und Weiß auf Tinte je rund 10 zu 1, Tinte auf den Farben der Bereiche mindestens 4,9 zu 1. Zwei blasse Texte (Hinweis unter ungesehenen Formen im Album, Zähler bei „Blüten fangen“) von 3,4 auf 5 zu 1 angehoben. Blass bleibt nur, was gerade nicht bedienbar ist
- [x] Mochipo streicheln und loben auch mit Tastatur und Vorlesehilfe: unsichtbarer Knopf „Mochipo streicheln“, wirkt wie ein Tipp auf den Kopf – Tropfen, Reaktion, im stolzen Moment Loben (`pet` in `src/scene/stage.ts`; Beobachtung aus M3.15). Der Ton wird auch mit dem ersten Tastendruck freigegeben, nicht nur mit einer Berührung
- [x] Ei mit der Tastatur: Der unsichtbare Knopf „Ei“ wirkt jetzt wie ein Tipp – das Ei kippelt und klopft, das Baby schaut heraus (aus M3.19) (Abgleich P3, 2026-12-19)
- [x] Nach dem Schließen einer Karte landet der Fokus wieder auf dem Knopf, der sie geöffnet hat, nicht auf der unsichtbaren Überschrift (aus der Prüfung von M2.1) (Abgleich P3, 2026-12-19) – `src/ui/App.tsx` merkt sich den zuletzt benutzten Knopf; für Status, Album und Einstellungen im Browser per Tastatur geprüft
- [x] Die Hintergründe haben eine Beschreibung für Vorlesehilfen (aus M2.3) (Abgleich P3, 2026-12-19) – die Szene nennt den Ort („Mochipos Küche“) und ob es dunkel ist

### M4.3 Großes Aufräumen vor der Testwoche

Bis 2026-12-18 M2.16 (Neuordnung).

Neu am 2026-12-18 (Philipp, AM1). Steht nach M4.1 und M4.2 und vor der Testwoche P4. Ab der Testwoche zählt nur noch die aktuelle Faktenlage: Claude soll alle Fakten und ihre Gründe kennen, aber keinen Kontext mehr mitziehen, der nur für die Umsetzung nötig war. Umfang und Reihenfolge werden zu Beginn der Aufgabe abgestimmt.

- [x] Vorher: Philipp hat sich angesehen, was noch aussteht (nachgetragen am 2026-12-18, Abgleich mit der Doku): M2.13 „Neu anfangen“, Feinschliff von M2.15, AO4 aus M2.17, die Platzhalter fürs Altwerden, Knopf „auf jetzt“ im Zeitraffer (N), Antwort zur ausgebliebenen Entwicklung im Zeitraffer (Beobachtungen in `docs/stand.md`). **Erledigt am 2026-12-18:** alles passt; AO4 bleibt so; nach einem getroffenen Kunststück schaut Mochipo nicht mehr verwirrt; „Neu beginnen“ im Zeitraffer gebaut, die Spielzeit dort läuft sichtbar mit; Feinschliff von M2.15 geht in den laufenden Feinschliff über
- [x] Die Werkbank ist entfernt: `src/spike/`, die Weiche in `src/main.tsx`, die Texte `spike`. Was das Spiel davon braucht, ist vorher umgezogen – erledigt am 2026-12-20; mit ihr entfielen Messwerte, Würfeln und Hörprobe der Bühne, die Klangbilder außer „Rein“, die Musikfassungen Glocken und Harfe (CF) und zwei Vogelrufe
- [ ] Alte Assets, toter Code und Überbleibsel der Umsetzung sind weg (mit der Werkbank auch die Klangfassungen Glocken und Harfe aus `src/scene/music.ts`, CF); dabei geklärt, ob `blender/durchstich.*` einen sprechenden Namen bekommt (der Durchstich ist längst die Pipeline)
- [ ] Doku auf den aktuellen Stand verdichtet: Entscheidungslog nur mit gültigen Entscheidungen samt Gründen, Roadmap, Stand und Konzept ohne Geschichte (was davon bleibt, wird zu Beginn abgestimmt)
- [ ] Wo es sich lohnt, ein Refactoring, ohne Spielverhalten und Spielstände zu ändern
- [ ] Kleinigkeiten aus dem Aufräumen vom 2026-12-17: Büsche beim Verstecken aus `BALANCE.hideAndSeek.spots` statt fest in `HideField.tsx`; ein abgebrochener Einfall bleibt nicht an der Seite stehen (`cancel` in `life.ts`); Timer in `Home.tsx` und `Wish.tsx` beim Unmount aufräumen; der Service Worker liefert für `/robots.txt` im Tab nicht die App (Abgleich P3, 2026-12-19)
- [ ] `public/README.md` wird nicht mit ausgeliefert (Abgleich P3, 2026-12-19)
- [ ] Override für `node-html-parser` in `package.json` entfernt, sobald `@preact/preset-vite` selbst eine sichere Version zieht (Abgleich P3, 2026-12-19)
- [ ] `migrate` reicht den Zustand unverändert durch, wenn nichts fehlt, statt immer zu kopieren (Abgleich P3, 2026-12-19)
- [ ] Schalter „nur Gegenstände“ in `blender/durchstich.sh`, damit nicht jedes Mal eine Form mitgerendert und zurückgesetzt werden muss (Abgleich P3, 2026-12-19)
- [ ] Die Regie (`director.ts`) hat einen Test mit nachgebauter Sitzung und Bühne, oder es ist begründet, warum nicht (Abgleich P3, 2026-12-19)

### Prüfpunkt P4: Testwoche mit der Familie

Bis 2026-12-18 P2 (Neuordnung). Seit 2026-12-17 nach Phase 3 (Philipp: „Ich will kein unfertiges Spiel testen lassen. Für Alpha-Tests haben wir die Bots“).

- [ ] Vorher: Abgleich, ob alles Offene nachgehalten ist (CLAUDE.md)
- [x] Vorher entschieden: Deploy ab P4 per Tag, Release-Branch oder weiter mit jedem Push, mit Blick auf Regelversion und Spielstände der Familie (AM2) (nachgetragen am 2026-12-18, Abgleich mit der Doku) – 2026-12-20: weiter mit jedem Push auf `main`; Pull Requests mit CI-Kette stehen unter „Spätere Versionen“ in `docs/konzept.md`
- [x] Vorher von Philipp selbst geklärt: Impressum und Datenschutzerklärung, bevor ein größerer Kreis den Link bekommt (E) (nachgetragen am 2026-12-18, Abgleich mit der Doku) – 2026-12-20: Der Text unter „Info und Datenschutz“ genügt, kein Impressum
- [x] Vorher von Philipp im Vercel-Dashboard geprüft: Nutzung der Inhalte zum Trainieren von KI-Modellen abgewählt (Hobby-Tarif erlaubt sie, passt nicht zu „nur für Menschen“) (Abgleich P3, 2026-12-19). Wo: Team Settings (nicht Account Settings) → Data Preferences, von Opt-In auf Opt-Out; je Projekt auch unter Project Settings (Changelog von Vercel vom März 2026, nachgelesen am 2026-12-20; wirkt nur ab dem Zeitpunkt der Wahl) – 2026-12-20 von Philipp geprüft: Der Schalter „Improve models with my data“ war schon aus
- [ ] Vorher geprüft: Der Service Worker hilft sich nach einer Challenge der Firewall live selbst, und was bei Bedarf nachlädt (Bilder der Gegenstände, Figuren), bricht bei einem veralteten Worker nicht still ab (aus der Prüfung von M2.17) (Abgleich P3, 2026-12-19)
- [x] Vorher am Gerät geprüft: Speicher auf dem iPhone (Safari löscht nach sieben Tagen ohne Besuch, getrennte Speicher für Tab und installierte App, Zusage von `persist()`) und in Firefox (Abgleich P3, 2026-12-19) – 2026-12-20: Die Prüfung am Gerät entfällt (Regel von Safari, kein Fehler; Firefox löscht nicht von selbst). Freunde, die am iPhone testen, hat Philipp gebeten, Mochipo zum Home-Bildschirm hinzuzufügen
- [x] Vorher entschieden (CO in `docs/stand.md`): Weist das Spiel auf iPhone und iPad im Safari-Tab einmalig selbst aufs Installieren hin? Wer nur den Link weitergereicht bekommt, erfährt sonst nicht, dass Safari den Spielstand nach sieben Tagen ohne Besuch löscht (2026-12-20) – entschieden am 2026-12-20: ja, als einmalige Karte vor dem ersten Ei, auch auf Android (Entscheidungslog)
- [x] Vorher gebaut: einmalige Karte vor dem ersten Ei auf iPhone und iPad (in jedem Browser dort) und auf Android, daneben „im Browser spielen“ (CO) – erledigt · 2026-12-20: Regeln `hintFor` und `fateOf` in `src/ui/install.ts`, Karte in `src/ui/game/InstallHint.tsx`, Merker `installHinted` in den Einstellungen; im Browser für iPhone, kleines iPhone, Android und Desktop nachgestellt; ein frischer Subagent hat geprüft, seine Befunde sind eingearbeitet; Bild `docs/bilder/installationshinweis-p4.png`
- [ ] Vorher von Philipp angesehen: die beiden Karten des Installationshinweises (im Zeitraffer unter „Moment zeigen“) und ihre Texte; dazu am iPhone nachgesehen, ob „Teilen“ in Safari direkt zu sehen ist oder hinter „···“ liegt (Hinweis des Prüfers, nicht geprüft) (CO, 2026-12-20)
- [ ] Vorher von Philipp entschieden: wie lange sich Mochipo nach dem Nachgeben nicht waschen lässt (heute 30 Minuten, Empfehlung 5; Frage CS in `docs/stand.md`). Seit 2026-12-20 ist die Sperre zu sehen und Flecken gehen mit kurzen Strichen und durch Antippen ab
- [ ] Vorher von Philipp abgenommen: auf dem Galaxy A16 mit 90 Hz öffnet der App-Drawer normal, während das Spiel offen ist; dabei angesehen, ob das fröhliche Hüpfen (Stimmung „fröhlich“) mit 30 Bildern/s ruckelig wirkt – sonst bekommt es die volle Rate (Last in Ruhe gesenkt am 2026-12-20: Pixeldichte 2, in Ruhe 30 Bilder/s, Blasen und verdeckte Hintergründe zeichnen nicht mehr dauernd neu; Messwerte in `docs/stand.md`)
- [ ] Eine Woche Test in der Familie
- [ ] Läuft flüssig auf den Geräten der Familie, auch auf älteren und mittleren Handys; was ruckelt, mit Gerät notieren (CM3, 2026-12-19); dabei darauf achten, ob der Ton auf den iPhones kommt, auch nach einem Anruf oder App-Wechsel – ungeprüft seit M4.1 (2026-12-20)
- [ ] Rückmeldungen gesammelt in `docs/feedback.md`

---

## Phase 5 · Version 1

Bis 2026-12-18 Phase 4 „Feinschliff und Version 1“ (Neuordnung).

### M5.1 Balancing aus der Testwoche

Bis 2026-12-18 M4.2 (Neuordnung).

- [ ] Rückmeldungen aus `docs/feedback.md` ausgewertet, Werte in `balance.ts` angepasst
- [ ] Lebenslauf-Simulator erneut laufen lassen, `docs/balancing.md` aktualisiert
- [ ] Sperrfrist der Pause entschieden (Y3, nach M2.15 c; die Pause lässt sich als Alltagswerkzeug nutzen, Beobachtungen) (nachgetragen am 2026-12-18, Abgleich mit der Doku)
- [ ] In der Testwoche gefragt, ob jemand das echte Wecken vermisst (R2, „frühestens nach der Testwoche“) (nachgetragen am 2026-12-18, Abgleich mit der Doku)
- [ ] Gewicht (AS4 c, M2.18): nach dem Ausprobieren entscheiden, ob Minispiele für ein rundliches Mochipo etwas schwerer werden und dafür doppelt fürs Abnehmen zählen
- [ ] Merkliste aus `docs/stand.md` durchgegangen (nachgetragen am 2026-12-18, Abgleich mit der Doku): ~~Stern zu häufig~~ (erledigt in M3.13: Vielseitigkeit, Schulkind 2 %), „Loben schlägt Schimpfen“ (Feinschliff, seit M3.15 neu zu bewerten), ~~Bots im Simulator spielen M2.15 nicht~~ (erledigt in M3.13: Bots wählen aus dem Katalog), „Offen aus Phase 1, ohne Zielaufgabe“
- [ ] Länge des Lebens entschieden (BO): Die Erwachsenenzeit hat seit M3.23 21 Grundtage als Platzhalter; die Familie spielt nach der Testwoche weiter, damit es Erfahrung mit der Erwachsenenzeit gibt
- [ ] Platzhalter aus M3.13 und M3.14 mit den Rückmeldungen eingestellt: Zahlen der Vorlieben und der Formwahl, Zuordnung der Gerichte, Namen der neuen Formen
- [ ] Reifeform bei Wochenend-Pausen: Seit Regelversion 15 (Häufchen verteilt) erreicht das Profil „Wochenendpause“ sie im Simulator in 59 statt 70 % der Leben, ohne Pflegefehler; mit den Daten der Testwoche ansehen (Abgleich M3.20, 2026-12-19)
- [ ] Erziehung (M3.22, BM): Faktoren und Quengeln beim Ankommen mit den Rückmeldungen eingestellt; dabei geprüft, ob Vielbesucher zu früh volle Erziehung haben (Simulator: Schulkind an Tag 7,7, Ziel war Tag 11) und ob das Quengeln beim Ankommen nervt
- [ ] Schlüpfen am Abend entschieden: Schlüpft das Ei in der Schlafzeit, schläft das Baby gleich nach seiner Freude ein. Soll es erst eine Weile wach bleiben? (aus M3.19) (Abgleich P3, 2026-12-19)
- [ ] Krankheitsrate nach einem Hunger-Fehler im Simulator nachgemessen (eine Prüfung ergab 30 statt 25 %, die Messung zu M1.6 25,2 %) (Abgleich P3, 2026-12-19)
- [ ] Platzhalter von Szene und Oberfläche mit den Rückmeldungen eingestellt: Dauer der Momente, Begrüßung, Größen und Takte außerhalb von `balance.ts` (CM1) (Abgleich P3, 2026-12-19)

### M5.2 Push-Nachrichten: Entscheidung nach der Testwoche

Bis 2026-12-18 M4.7 (Neuordnung).

Steht nach M5.1.

- [ ] Rückmeldungen aus der Testwoche zum Vergessen ausgewertet
- [ ] Philipp entscheidet: Push vor oder nach Version 1.0
- [ ] Falls davor: neue Aufgaben für den Fahrplan-Dienst (siehe `docs/konzept.md`, „Spätere Versionen“); dazu den Text unter „Info und Datenschutz“ ergänzen, weil dann erstmals etwas auf einem Server liegt (E, 2026-12-20)

### M5.3 Abschlusstest

Bis 2026-12-18 M4.5 (Neuordnung).

- [ ] Android und iPhone als installierte App, offline, ein vollständiges Leben im Zeitraffer
- [ ] Ein echtes Leben läuft mindestens eine Woche ohne Fehler

### M5.4 Release Version 1.0

Bis 2026-12-18 M4.6 (Neuordnung).

- [ ] Vorher von Philipp entschieden, ob der Name „Mochipo“ gegen Markenregister geprüft wird (Abgleich P3, 2026-12-19)
- [ ] Git-Tag `v1.0.0`, Abschnitt in `docs/stand.md`
- [ ] Link an Familie und Freunde
