# Roadmap Mochipo Version 1

Sechs Phasen (0 bis 5). Jede endet mit einem Prüfpunkt, den Philipp abnimmt; Phase 2 hat keinen eigenen, ihre Testwoche ist P4. Der Spielkern kam vor der Grafik: Erst wenn ein ganzes Leben im Zeitraffer stimmt, lohnt sich die Arbeit an den Animationen. Feste Termine gibt es bewusst nicht.

Jede Aufgabe ist so geschnitten, dass eine Claude-Sitzung sie abschließen kann. Die Phasen werden der Reihe nach abgearbeitet.

Die Grafik (Phase 3) kam vor der Testwoche: Die Familie testet nur ein fertiges Spiel. Philipp: „Ich will kein unfertiges Spiel testen lassen. Für Alpha-Tests haben wir die Bots“ (die Bots des Lebenslauf-Simulators).

## Status-Regeln

- Status-Werte: `offen` · `in Arbeit · <Wer> · <Datum>` · `blockiert: <Grund>` · `erledigt`
- **Strikte Reihenfolge:** Aufgaben werden genau in der Reihenfolge der Übersicht abgearbeitet. Eine Aufgabe startet erst, wenn **alle** Aufgaben und Prüfpunkte davor erledigt sind – nicht nur die unter „Abhängig von“. Die Spalte „Abhängig von“ zeigt nur die fachlichen Abhängigkeiten.
- Zu Beginn den Status auf `in Arbeit` setzen (siehe `CLAUDE.md`). Es arbeitet immer nur eine Sitzung gleichzeitig.
- Akzeptanzkriterien als `- [x]` abhaken. Erst wenn alle abgehakt sind, ist die Aufgabe `erledigt`.
- Neue Aufgaben werden mit der nächsten freien Nummer in der Phase ergänzt, in der sie abgearbeitet werden. Erledigte Aufgaben werden nie umnummeriert; offene nur nach Absprache mit Philipp, dann mit einer Tabelle „alt → neu“.
- Ist eine Aufgabe erledigt, bleibt von ihr die Zeile in der Übersicht und ein kurzer Absatz zu ihrer Phase. Was dabei offen blieb oder verschoben wurde, steht als Checkbox in einer offenen Aufgabe oder unter „Spätere Versionen“ in `docs/konzept.md` (`CLAUDE.md`: „Nichts Zugesagtes geht verloren“).

## Übersicht

Die Übersicht steht in der Reihenfolge der Abarbeitung. Die Nummern erledigter Aufgaben folgen ihr nicht überall, weil erledigte Aufgaben ihre Nummer behalten.

| ID | Aufgabe | Abhängig von | Status |
| --- | --- | --- | --- |
| M0.1 | Repository und Projekt-Dokumente | – | erledigt |
| M0.2 | Projekt-Grundgerüst | M0.1 | erledigt |
| M0.3 | i18n-Grundlage | M0.2 | erledigt |
| M0.4 | Vercel, Domain, Bot-Sperre | M0.2 | erledigt |
| M0.5 | CI und Doku-Wächter | M0.2 | erledigt |
| M0.8 | Grafik-Durchstich: Ebenen im Browser verformen | M0.2 | erledigt |
| M0.6 | Grunddesign als Entwurf | M0.8 | erledigt |
| M0.7 | Offene Konzeptpunkte entscheiden | M0.1 | erledigt |
| **P0** | **Prüfpunkt: Grunddesign und offene Punkte abgenommen** | M0.1–M0.8 | erledigt |
| M1.1 | Typen und Balancing-Konfiguration | P0 | erledigt |
| M1.2 | Deterministischer Zufall | M1.1 | erledigt |
| M1.3 | Minutentakt | M1.2 | erledigt |
| M1.4 | Aktionen einspielen | M1.3 | erledigt |
| M1.5 | Pflegefehler | M1.4 | erledigt |
| M1.6 | Krankheit, kritisch, Tod | M1.5 | erledigt |
| M1.7 | Quengeln und Erziehung | M1.4 | erledigt |
| M1.8 | Entwicklungsbaum und Lebensdauer | M1.5, M1.7 | erledigt |
| M1.13 | Urlaubs-Modus im Kern | M1.4 | erledigt |
| M1.9 | simulate() mit Snapshots | M1.6, M1.8, M1.13 | erledigt |
| M1.12 | Werkbank am echten Kern, mit Zeitraffer | M1.9 | erledigt |
| M3.10 | Ei: Entwurf in Blender | P0 | erledigt |
| M1.10 | Ereignisse und Vorausschau | M1.9 | erledigt |
| M1.11 | Lebenslauf-Simulator für das Balancing | M1.9 | erledigt |
| **P1** | **Prüfpunkt: ein komplettes Leben im Zeitraffer verläuft stimmig** | M1.1–M1.13 | erledigt |
| M2.1 | App-Shell und Screen-Navigation | P1 | erledigt |
| M2.2 | Speicher-Adapter | P1 | erledigt |
| M2.3 | Szene mit verformten Ebenen | M2.1 | erledigt |
| M3.12 | Formen: Blättchen und Merkmale, Entwurf in Blender | M2.3 | erledigt |
| M2.4 | Bedürfnis-Blasen und Pflege am Ort | M2.2, M2.3 | erledigt |
| M2.5 | Status-Screen | M2.4 | erledigt |
| M2.6 | Minispiel | M2.4 | erledigt |
| M2.7 | Lebenszyklus-Screens | M2.4 | erledigt |
| M2.8 | „Während du weg warst …“ | M2.4, M1.10 | erledigt |
| M2.9 | PWA: offline und installierbar | M2.1 | erledigt |
| M2.10 | Einstellungen und Töne | M2.4 | erledigt |
| M2.13 | Neu anfangen bei unlesbarem Spielstand | M2.2, M2.10 | erledigt |
| M2.15 | Etwas zu tun | M2.6, M2.7, M1.11 | erledigt |
| M2.11 | End-to-End-Test mit vorgespulter Uhr | M2.4–M2.10, M2.13, M2.15 | erledigt |
| M2.14 | Content-Security-Policy und Sicherheits-Header | M2.9 | erledigt |
| M2.12 | Produktiv-Deploy | M2.11, M2.14, M0.4 | erledigt |
| M2.17 | Etwas, das wächst, und Neues bei jedem Besuch | M2.15 | erledigt |
| M2.18 | Gewicht mit Folgen | M2.17 | erledigt |
| M3.1 | Grundfigur als Skript | P0 | erledigt |
| M3.13 | Eigenart: Vorlieben statt Mengen, Formen je nach Spielstil | M2.18 | erledigt |
| M3.14 | Ersatzform „ausgeglichen“ je Stufe | M3.13 | erledigt |
| M3.15 | Erziehung spürbar und verständlich | M3.14 | erledigt |
| M3.22 | Erziehung aus vielen Faktoren | M3.15 | erledigt |
| M3.16 | Verhalten und Ausdruck | M3.22 | erledigt |
| M3.23 | Mehr für die Erwachsenenzeit und die Küche | M3.16 | erledigt |
| M3.17 | Augenzustände und Ankerpunkte | M3.1 | erledigt |
| M3.18 | Alle Formen ausgestalten | M3.13, M3.14, M3.16, M3.17, M3.23 | erledigt |
| M3.19 | Ei als Form ausgestalten | M3.18, M3.10 | erledigt |
| M3.20 | Hintergründe, Requisiten und Effekt-Elemente | M3.1 | erledigt |
| M3.21 | Einbau und Performance | M3.18–M3.20, M2.12 | erledigt |
| **P3** | **Prüfpunkt: alle Formen im Spiel, läuft flüssig auf Android und iPhone** | M3.1–M3.21 | erledigt |
| M4.1 | Geräusche | P3 | erledigt |
| M4.2 | Barrierearmut | P3 | erledigt |
| M4.3 | Großes Aufräumen vor der Testwoche | M4.1, M4.2 | erledigt |
| M4.4 | Doku entdoppeln | M4.3 | erledigt |
| **P4** | **Prüfpunkt: eine Testwoche mit der Familie** | M4.1–M4.4 | offen |
| M5.1 | Balancing aus der Testwoche | P4 | offen |
| M5.2 | Push-Nachrichten: Entscheidung nach der Testwoche | P4 | offen |
| M5.3 | Abschlusstest | M5.1, M5.2 | offen |
| M5.4 | Release Version 1.0 | M5.3 | offen |

---

## Phase 0 · Vorbereitung

Erledigt, abgenommen mit P0. Repository, Grundgerüst (Vite, TypeScript, Preact), Textsystem, Hosting auf Vercel mit Bot-Sperre, CI und Doku-Wächter stehen. Der Grafik-Durchstich hat den Grafikweg entschieden: Blender liefert je Form Standbild-Ebenen, der Browser verformt und animiert sie. Grunddesign und offene Konzeptpunkte sind entschieden.

## Phase 1 · Spielkern

Erledigt, abgenommen mit P1. Der Kern in `src/core/` rechnet ein ganzes Leben deterministisch, ist rein und getestet: Minutentakt, Aktionen, Pflegefehler, Krankheit und Tod, Quengeln, Entwicklungsbaum, Urlaubs-Modus, `simulate()` mit Snapshots, Ereignisse und Vorausschau. Der Lebenslauf-Simulator (`npm run lifesim`) spielt Bots über ganze Leben und schreibt `docs/balancing.md`. Das Balancing war nicht Ziel von P1; die Zahlen bleiben bis M5.1 vorläufig.

## Phase 2 · Spielbar

Erledigt. Das Spiel läuft als installierbare, offline-fähige PWA unter `mochipo.tavra.de`: Szene in WebGL 2, Bedürfnis-Blasen und Pflege am Ort, Status, Spiele, die Momente des Lebenszyklus, Begrüßung, Einstellungen, Speicher in IndexedDB, Sicherheits-Header. Dazu kam, was das Spielen trägt: immer etwas zu tun (Spiele, Wünsche, eigene Einfälle, Fundstücke), Kunststücke und kleine Ereignisse, Gewicht mit Folgen. Ein End-to-End-Test spielt zwei Leben mit vorgespulter Uhr (`npm run e2e`).

## Phase 3 · Grafik und Verhalten

Erledigt, abgenommen mit P3. Alle 23 Formen und das Ei sind in Blender ausgestaltet und im Spiel; die Skripte unter `blender/` erzeugen sie reproduzierbar. Die Form folgt den Vorlieben des Spielers, Erziehung entsteht aus vielen Faktoren und hat spürbare Folgen, Charakterzüge zeigen sich im Verhalten, die Erwachsenenzeit bringt eigene Kunststücke, Funde und ein Küchenspiel. Hintergründe, Gegenstände, Effekte, die großen Momente mit Musik und die Gestaltung der Bedienung sind fertig; das Spiel läuft flüssig auf Android und einem modernen iPhone.

## Phase 4 · Testwoche

Was vor der Testwoche fertig sein muss, dann die Testwoche selbst. Erledigt sind M4.1 und M4.2: Der Klang ist fertig (Mochipo ruft selbst, wenn eine Blase ruft, Laute wechseln sich ab, Wiegenlied zum Abschied, Dinge der Welt klingen, keine Tastentöne). Die Barrierearmut deckt das Nötigste ab (Bewegung reduzieren, Namen für Vorlesehilfen, Kontraste, Streicheln und Ei mit der Tastatur, Fokus nach dem Schließen einer Karte); was aufwendiger wäre, steht unter „Spätere Versionen“ in `docs/konzept.md`.

### M4.3 Großes Aufräumen vor der Testwoche

Steht nach M4.1 und M4.2 und vor der Testwoche P4. Ab der Testwoche zählt nur noch die aktuelle Faktenlage: Claude soll alle Fakten und ihre Gründe kennen, aber keinen Kontext mehr mitziehen, der nur für die Umsetzung nötig war. Umfang und Reihenfolge werden zu Beginn der Aufgabe abgestimmt.

- [x] Vorher: Philipp hat sich angesehen, was noch ausstand: „Neu anfangen“ bei unlesbarem Spielstand (M2.13), den Feinschliff von M2.15, die Hinweise bei vollen Blasen aus M2.17 (Funkeln an der Matte, Wunsch „üben?“, Kunststück nach der Begrüßung), die Platzhalter fürs Altwerden und den Zeitraffer. Ergebnis: alles passt; die Hinweise bei vollen Blasen bleiben so; nach einem getroffenen Kunststück schaut Mochipo nicht mehr verwirrt; „Neu beginnen“ im Zeitraffer ist gebaut, die Spielzeit dort läuft sichtbar mit; der Feinschliff von M2.15 geht in den laufenden Feinschliff über
- [x] Die Werkbank ist entfernt: `src/spike/`, die Weiche in `src/main.tsx`, die Texte `spike`. Was das Spiel davon braucht, ist vorher umgezogen. Mit ihr entfielen Messwerte, Würfeln und Hörprobe der Bühne, die Klangbilder außer „Rein“, die Musikfassungen Glocken und Harfe und zwei Vogelrufe
- [x] Alte Assets, toter Code und Überbleibsel der Umsetzung sind weg: Die Pipeline heißt jetzt `blender/figuren.py` und `blender/figuren.sh` (der Durchstich ist längst die Pipeline), `blender/entwurf_formen.py` ist entfernt, ebenso die Musikfassungen Glocken und Harfe aus `src/scene/music.ts` und 21 Bilder in `docs/bilder/`, die kein Dokument mehr nennt
- [x] Doku auf den aktuellen Stand verdichtet: Entscheidungslog nur mit gültigen Entscheidungen samt Gründen, nach Themen; Roadmap, Stand, Konzept und Design ohne Geschichte; der Verlauf steht in der Git-Historie
- [x] Wo es sich lohnt, ein Refactoring, ohne Spielverhalten und Spielstände zu ändern: aufgeräumt sind Kern, Simulator, Szene, Oberfläche, Speicher, Service Worker, Werkzeuge und Blender-Skripte
- [x] Kleinigkeiten: Die Büsche beim Verstecken kommen aus `BALANCE.hideAndSeek.spots`; ein abgebrochener Einfall kehrt in die Mitte zurück; Zeitgeber räumen sich beim Verlassen auf (`src/ui/game/timers.ts`); der Service Worker liefert `/robots.txt` im Tab als Datei, nicht die App
- [x] `public/README.md` ist entfernt und wird damit nicht mehr ausgeliefert
- [x] `migrate` reicht den Zustand unverändert durch, wenn nichts fehlt, statt immer zu kopieren (`isComplete` in `src/core/simulate.ts`, mit Test)
- [x] Schalter `--nur-gegenstaende` im Skript der Grafik-Pipeline (`sh blender/figuren.sh --nur-gegenstaende`): rendert nur Effekte, Gegenstände und Symbole, ohne eine Form mitzurendern und zurückzusetzen
- [x] Die Regie ist getestet, soweit sie rein ist: Die großen Momente (`src/ui/game/moments.ts`) und das Beleidigtsein (`src/ui/game/sulk.ts`) sind aus `director.ts` herausgelöst und haben eigene Tests. Die Regie selbst bleibt ohne Test, weil sie Bühne und Sitzung im Browser braucht; sie läuft im End-to-End-Test mit

### M4.4 Doku entdoppeln

Philipp, 2026-12-21: Nach dem großen Aufräumen ist das Spiel eine Beta vor dem Release; die Doku soll Claude sofort den Überblick geben, ohne doppelt zu führen, was anderswo steht. Jede Tatsache steht an genau einer Stelle.

- [x] `docs/bilder/` entfällt: Testrender 04 liegt als `blender/testrender-04.png` neben `blender/base.py`, die Ei-Übersicht schreibt `blender/figuren.sh` nach `$TMPDIR/mochipo-ei-uebersicht.png` statt ins Repo (ungerendert, nur die Syntax geprüft), die übrigen Bilder sind gelöscht; alle Verweise angepasst
- [x] Konzept, Design und Entscheidungslog überschneiden sich nicht mehr in ganzen Abschnitten: Regeln im Konzept; Animationen, Stimmungen, Screens, Begrüßung und Darstellung im Design; der Entscheidungslog verweist für Zahlen aufs Konzept, die Vorbilder aus dem Genre stehen dort. Kurze Zusammenfassungen mit Grund bleiben im Entscheidungslog
- [x] Technik steht neben dem Code: Architektur und Betrieb in `README.md`, Format der Ebenen in `src/scene/README.md`, Look in `blender/README.md`, Datenmodell in `src/store/README.md`, Regeln der Texte in `src/i18n/README.md` (`docs/i18n.md` entfällt), Hinweise für den Kern in `src/core/README.md`, Wissenswertes zur Oberfläche in `src/ui/README.md`; die Erweiterbarkeit mit ihren sechs Regeln im Entscheidungslog
- [x] Aufgeschobenes steht an einer Stelle: „Auf später gelegt“ im Entscheidungslog entfällt, jeder Punkt steht in `docs/roadmap.md` (M5.1, M5.2) oder unter „Spätere Versionen“ in `docs/konzept.md`
- [x] `CLAUDE.md` angepasst (mit Philipps Okay): Tabelle der Dateien samt READMEs, Grundsatz „jede Tatsache an einer Stelle“, Verweis auf `src/i18n/README.md`, Zeile zu `src/spike/` gestrichen
- [x] Ein frischer Subagent hat alte gegen neue Fassungen abgeglichen; verloren war eine Tatsache (Üben zählt als Zuwendung), dazu zwei kaputte Verweise; beides behoben

### Prüfpunkt P4: Testwoche mit der Familie

- [x] Vorher: Abgleich, ob alles Offene nachgehalten ist (`CLAUDE.md`). Ergebnis 2026-12-21 (frischer Subagent über alle Dokumente und READMEs): Es fehlten die Bestätigung zum abgebrochenen Einfall, die Bewertung der Blasen, die Ei-Übersicht und einzelne Prüfungen der Testwoche; alles unten und in M5 nachgetragen
- [x] Vorher von Philipp bestätigt: Bricht ein Einfall ab (ein Spiel startet, eine Karte öffnet sich), hüpft Mochipo zurück in die Mitte – auch im Bad und in der Küche. Ergebnis 2026-12-21: ja
- [x] Vorher entschieden: Deploy ab P4 per Tag, Release-Branch oder weiter mit jedem Push, mit Blick auf Regelversion und Spielstände der Familie. Entschieden: weiter mit jedem Push auf `main`; Pull Requests mit CI-Kette stehen unter „Spätere Versionen“ in `docs/konzept.md`
- [x] Vorher von Philipp selbst geklärt: Impressum und Datenschutzerklärung, bevor ein größerer Kreis den Link bekommt. Ergebnis: Der Text unter „Info und Datenschutz“ genügt, kein Impressum
- [x] Vorher von Philipp im Vercel-Dashboard geprüft: Nutzung der Inhalte zum Trainieren von KI-Modellen abgewählt (der Hobby-Tarif erlaubt sie, das passt nicht zu „nur für Menschen“). Wo: Team Settings (nicht Account Settings) → Data Preferences, von Opt-In auf Opt-Out; je Projekt auch unter Project Settings; wirkt nur ab dem Zeitpunkt der Wahl. Ergebnis: Der Schalter „Improve models with my data“ war schon aus
- [x] Vorher geprüft: Der Service Worker hilft sich nach einer Challenge der Firewall live selbst, und was bei Bedarf nachlädt (Bilder der Gegenstände, Figuren), bricht bei einem veralteten Worker nicht still ab. Ergebnis 2026-12-21: lokal nachgestellt mit einem Proxy, der wie Vercel antwortet (429, `x-vercel-mitigated: challenge`, Bypass wie im Dashboard): Kommt während einer Challenge eine neue Version, scheitert ihre Installation an der Seite, der Worker merkt es sich; beim Wegsehen lädt die App die Seite übers Netz, die Challenge wird gelöst, danach installiert sich die neue Version und wird beim nächsten Wegsehen aktiv, die Bilder laden. Ein veralteter Worker holt jede Beschreibung (`figur.json`, `gegenstaende.json`, `effekte.json`) frisch übers Netz, Bildnamen und Bilder passen also zusammen; nur offline greift er auf gespeicherte zurück (gewollt). Dynamische Bausteine, die nach einem Deploy fehlen könnten, gibt es nicht
- [x] Vorher von Philipp im Vercel-Dashboard geprüft: Die Firewall-Regel „Bypass assets“ nimmt auch `/fonts/` aus. Die Schrift gehört zur Shell des Service Workers; bekommt sie eine Challenge, scheitert die Installation jeder neuen Version still, und der alte Worker bleibt aktiv (`PUBLIC_SHELL` in `vite.config.ts`, `src/sw/worker.ts`). Geprüft 2026-12-21: `/fonts/` fehlt, Philipp hat „Request Path starts with `/fonts/`“ ergänzt
- [x] Vorher am Gerät geprüft: Speicher auf dem iPhone (Safari löscht nach sieben Tagen ohne Besuch, getrennte Speicher für Tab und installierte App, Zusage von `persist()`) und in Firefox. Ergebnis: Die Prüfung am Gerät entfällt (Regel von Safari, kein Fehler; Firefox löscht nicht von selbst). Freunde, die am iPhone testen, hat Philipp gebeten, Mochipo zum Home-Bildschirm hinzuzufügen
- [x] Vorher entschieden: Weist das Spiel auf iPhone und iPad im Safari-Tab einmalig selbst aufs Installieren hin? Wer nur den Link weitergereicht bekommt, erfährt sonst nicht, dass Safari den Spielstand nach sieben Tagen ohne Besuch löscht. Entschieden: ja, als einmalige Karte vor dem ersten Ei, auch auf Android
- [x] Vorher gebaut: einmalige Karte vor dem ersten Ei auf iPhone und iPad (in jedem Browser dort) und auf Android, daneben „Im Browser spielen“. Regeln `hintFor` und `fateOf` in `src/ui/install.ts`, Karte in `src/ui/game/InstallHint.tsx`, Merker `installHinted` in den Einstellungen
- [x] Vorher von Philipp angesehen: die beiden Karten des Installationshinweises und ihre Texte, auch auf 320 px Breite (Bildschirmfotos aus dem Build). Ergebnis: „passt für mich“, auch dass die Karte auf sehr schmalen Handys das Ei fast verdeckt. Ob „Teilen“ in Safari direkt zu sehen ist, zeigt die Testwoche
- [x] Vorher von Philipp entschieden: wie lange sich Mochipo nach dem Nachgeben nicht waschen lässt. Ergebnis: 5 statt 30 Minuten (Regelversion 16)
- [x] Vorher von Philipp abgenommen: Auf dem Galaxy A16 mit 90 Hz bleibt Android bedienbar, während das Spiel offen ist. Ergebnis: „fühlt sich jetzt schon deutlich besser an, nur noch wenig Lagging beim App-Drawer“. Die 30 Bilder/s in Ruhe sind beim Spielen störend ruckelig und entfallen
- [x] Vorher gebaut: Mochipo bekommt wieder jedes Bild des Bildschirms (`src/scene/pace.ts` und was nur ihm diente, sind entfernt); die übrige Entlastung bleibt (Pixeldichte höchstens 2, kein dauerndes Neuzeichnen von Blasen und verdeckten Hintergründen). Im Build nachgemessen: 60 Bilder/s, 0 Paint/s in Ruhe. Nicht gebaut: Die leere Bühne nach dem Abschied zeichnet weiter; Licht, Boden und Gegenstände blenden dort noch über, eine Erkennung „nichts ändert sich“ brächte den entfernten Aufwand zurück und spart nur bis zum neuen Ei
- [x] Vorher gebaut: Auf Android verdecken Status- und Navigationsleiste das Spiel nicht mehr. Bei einem Freund (installiert, Navigation mit drei Knöpfen) lagen Herz-Knopf und Blasen unter den Leisten. Annahme: Der Browser meldet mit `viewport-fit=cover` keine Ränder. `viewport-fit=cover` setzt nur noch `src/ui/edges.ts` auf iPhone und iPad; ungeprüft am Gerät, die Testwoche zeigt es
- [ ] Eine Woche Test in der Familie
- [ ] Läuft flüssig auf den Geräten der Familie, auch auf älteren und mittleren Handys und auch bei Schlüpfen und Entwicklung (sechsfach gedrosselt ruckelte der Moment am Mac kurz); was ruckelt, mit Gerät notieren
- [ ] Mochipo wirkt scharf, auch auf Handys mit dreifacher Pixeldichte (die Bühne zeichnet höchstens mit Pixeldichte 2)
- [ ] Auf Android verdeckt keine Leiste des Systems das Spiel, auch mit drei Knöpfen (beim Freund nachsehen)
- [ ] Ton auf den iPhones: kommt er, auch nach einem Anruf oder App-Wechsel; dämpft der Stummschalter; wird fremde Musik unterbrochen (am Gerät ungeprüft, `docs/entscheidungen.md`, „Ton auf dem iPhone ohne Prüfung“)
- [ ] Auf dem iPhone finden alle „Teilen“ in Safari, wie es die Karte zeigt (direkt oder hinter „···“, bisher nicht gesehen)
- [ ] Darauf geachtet, ob die Bedürfnis-Blasen gebraucht werden oder stören (laut Entscheidungslog ausdrücklich vorläufig)
- [ ] Rückmeldungen gesammelt in `docs/feedback.md`
- [x] Außer der Reihe (Philipp, 2026-12-22): Alle Formen auf rund 78 % verkleinert, Büsche größer, Mochipo macht sich im Versteck klein; dazu Sträuben beim Baden sofort, Wandbrett unter dem Bild, erster Laut des Babys. Von Philipp freigegeben
- [x] Außer der Reihe (Philipp, 2026-12-22): Spiele anspruchsvoller und mehr Leben im Zimmer – „Blüten fangen“ wird immer schneller, „Verstecken“ als Hütchenspiel, Ketten bei „Seifenblasen“, Können gespeichert, neue Einfälle im Zimmer, Himmel der Wiese nach der Uhrzeit. Von Philipp freigegeben
- [x] Außer der Reihe (Philipp, 2026-12-28): Kür des Tages auf der Turnmatte, sobald alles gelernt ist, was gerade dran ist
- [x] Außer der Reihe (Philipp, 2026-12-28): Spiegelspiel im Bad für Erwachsene (Regelversion 17)
- [x] Außer der Reihe (Philipp, 2026-12-28): Nicht mehr jedes Mochipo wird als Jugendlicher `teen-wild` – der Ball prägt nur noch schwach, die Bots spielen wie echte Kinder (Regelversion 18)
- [x] Außer der Reihe (Philipp, 2026-12-28): Dasselbe Kind bekommt beim nächsten Ei meist ein anderes Mochipo – Begabung, Erziehung entscheidet beim Erwachsenen mit, viel Streicheln macht verschmust, Kuchen prägt schwächer; der Simulator misst die Vielfalt (Regelversion 19)
- [x] Außer der Reihe (Philipp, 2026-12-29): Die Statuskarte zeigt, was Mochipo gerade besonders mag
- [x] Außer der Reihe (Philipp, 2026-12-29): Der Spielstand übersteht einen Ausfall des Speichers (iPhone)
- [ ] Rettung des Spielstands live, beim betroffenen Spieler ist das alte Mochipo wieder da oder die Ursache geklärt (`docs/stand.md`, „Offene Fragen“)
- [ ] Beobachtet, ob in der Familie jetzt verschiedene Jugendliche und Erwachsene entstehen
- [ ] Ende von „Blüten fangen“ entschieden: spätestens nach 45 Sekunden Schluss (Annahme), oder nur nach drei verpassten

---

## Phase 5 · Version 1

### M5.1 Balancing aus der Testwoche

- [ ] Rückmeldungen aus `docs/feedback.md` ausgewertet, Werte in `balance.ts` angepasst
- [ ] Lebenslauf-Simulator erneut laufen lassen, `docs/balancing.md` aktualisiert
- [ ] Sperrfrist der Pause entschieden (offene Frage in `docs/stand.md`): Zwischen zwei Pausen gibt es keine Sperrfrist. Wer einmal am Tag streichelt und sonst pausiert, sammelt Tage mit Zuwendung ohne gelebte Zeit und ohne Pflegefehler (gemessen: 20 Tage bei 0 gelebten Minuten). Stellschrauben: eine Sperrfrist, oder Zuwendung je gelebtem Tag zählen. Dabei mitentschieden, ob eine Pause nach langer Abwesenheit von selbst greift (heute läuft das Leben nach 14 Tagen Pause unbeaufsichtigt weiter)
- [ ] In der Testwoche gefragt, ob jemand das echte Wecken vermisst: Antippen im Schlaf rüttelt Mochipo nur kurz wach, ohne Folgen (Entscheidung „frühestens nach der Testwoche“)
- [ ] Gewicht: nach dem Ausprobieren entscheiden, ob Minispiele für ein rundliches Mochipo etwas schwerer werden und dafür doppelt fürs Abnehmen zählen
- [ ] „Merkliste für das Balancing“ in `docs/stand.md` durchgegangen, jeder Punkt mit Philipp entschieden oder verworfen: „Loben schlägt Schimpfen“ (seit der Erziehung aus vielen Faktoren neu zu bewerten), „Morgenbesuch weckt“ (`docs/konzept.md`, „Schlaf“), feste Schlafenszeiten überhaupt, Abendspieler, Nickerchen, der erste Tag und ein geführter Anfang fürs Baby, Schlüpfen ohne Besuch, Verdauung im Schlaf, Snack gegen Mahlzeit, Berufstätige
- [ ] Klang-Kleinigkeit entschieden (beheben oder bewusst lassen): Im Schlaf verdeckt das Schnarchen manchmal das Murmeln der Begrüßung
- [ ] Flecken und Baden nach der Testwoche angesehen (Beobachtungen in `docs/stand.md`): Plätze der Flecken nach dem Neuladen (nur die Zahl ist gespeichert), ein Tipp auf einen Fleck während „Seifenblasen“ wäscht ihn, auch „Seifenblasen“ macht zu 33 % einen Fleck, Andenken sehen aus wie Flecken
- [ ] Kleinere Fragen aus dem Aufräumen von Philipp entschieden (`docs/stand.md`, „Offene Fragen“): Bewegungs-Fingerabdruck am Mochipo statt am Charakter, Snack beim Nachgeben und „Genießer“, `PetState.dishes`, Texte im Simulator-Bericht, Hinweis bei gescheiterter Szene, halbfette Textknöpfe, Platzhalter-Marken, Zahlen außerhalb von `balance.ts`, `Look.scale` und `Look.hue`, `--ohne-gegenstaende`, Doku-Wächter für `e2e/` und `public/`
- [ ] Länge des Lebens entschieden: Die Erwachsenenzeit hat 21 Grundtage als Platzhalter; die Familie spielt nach der Testwoche weiter, damit es Erfahrung mit der Erwachsenenzeit gibt
- [ ] Entschieden, was aus einem Mochipo wird, mit dem man fast nur Ball spielt und das man streichelt: Seit Regelversion 19 wird es im Simulator (60 Leben, keine Spiele, fünf Besuche am Tag) bei beiläufigem Streicheln zu 62 % `adult-cuddly` und nie mehr `secret-heart`; wer dabei viel streichelt, bekommt zu 95 % das Herz
- [ ] Platzhalter von Vorlieben und Formwahl mit den Rückmeldungen eingestellt: Zahlen der Vorlieben und der Formwahl, Zuordnung der Gerichte, Namen der Formen
- [ ] Deckel der Pflegefehler entschieden: heute höchstens einer je Art und Kalendertag am Ort (Platzhalter); gedacht war „je Abwesenheit“. Ändert sich der Deckel, stellt der Simulator die Formel der Erwachsenenzeit neu ein
- [ ] Reifeform bei Wochenend-Pausen: Mit Regelversion 15 (Häufchen kommen verteilt) erreicht das Profil „Wochenendpause“ sie im Simulator in 59 statt vorher 70 % der Leben, ohne Pflegefehler; mit den Daten der Testwoche ansehen
- [ ] Erziehung: Faktoren und Quengeln beim Ankommen mit den Rückmeldungen eingestellt; dabei geprüft, ob Vielbesucher zu früh volle Erziehung haben (Simulator: Schulkind an Tag 7,7, Ziel war Tag 11) und ob das Quengeln beim Ankommen nervt
- [ ] Schlüpfen am Abend entschieden: Schlüpft das Ei in der Schlafzeit, schläft das Baby gleich nach seiner Freude ein. Soll es erst eine Weile wach bleiben?
- [ ] Krankheitsrate nach einem Hunger-Fehler im Simulator nachgemessen (eine Prüfung ergab 30 statt 25 %, eine frühere Messung 25,2 %)
- [ ] Platzhalter von Szene und Oberfläche mit den Rückmeldungen eingestellt: Dauer der Momente, Begrüßung, Größen und Takte außerhalb von `balance.ts`
- [ ] Bedürfnis-Blasen nach der Testwoche bewertet: nötig, ändern oder weglassen (`docs/entscheidungen.md`, „Vier Bedürfnis-Blasen“)
- [ ] Übrige Beobachtungen in `docs/stand.md` durchgegangen, je beheben oder streichen (Glühwürmchen, Klang und Bedienung, zwei Uhren, Installationshinweis in zwei Fenstern, Karten im niedrigen Fenster und im Querformat, Challenge nur bei Bildern)
- [ ] Schwierigkeit der Spiele mit den Rückmeldungen eingestellt (`minigame`, `hideAndSeek`, `bubbles`, `mirror`, `tricks.recital` in `balance.ts`): Philipp will keine Änderungen, die Spiele leichter machen (`docs/feedback.md`)

### M5.2 Push-Nachrichten: Entscheidung nach der Testwoche

Steht nach M5.1.

- [ ] Rückmeldungen aus der Testwoche zum Vergessen ausgewertet
- [ ] Philipp entscheidet: Push vor oder nach Version 1.0
- [ ] Falls davor: neue Aufgaben für den Fahrplan-Dienst (siehe `docs/konzept.md`, „Spätere Versionen“); dazu den Text unter „Info und Datenschutz“ ergänzen, weil dann erstmals etwas auf einem Server liegt

### M5.3 Abschlusstest

- [ ] Android und iPhone als installierte App, offline, ein vollständiges Leben im Zeitraffer
- [ ] Ein echtes Leben läuft mindestens eine Woche ohne Fehler
- [ ] Ei-Übersicht aus `sh blender/figuren.sh egg` nach dem nächsten Rendern angesehen (der neue Ausgabepfad `$TMPDIR/mochipo-ei-uebersicht.png` ist ungerendert)
- [ ] Öffnen nach langer Abwesenheit auf einem mittleren Handy angesehen: Zielwert 8 Wochen am Stück unter 100 ms ist nur am Rechner gemessen

### M5.4 Release Version 1.0

- [ ] Vorher von Philipp entschieden, ob der Name „Mochipo“ gegen Markenregister geprüft wird
- [ ] Vorher geprüft, ob `@preact/preset-vite` eine sichere Version von `node-html-parser` zieht; dann ist der Override in `package.json` entfernt, sonst bleibt er und die Prüfung wandert in die nächste Aufgabe
- [ ] Git-Tag `v1.0.0`, Abschnitt in `docs/stand.md`
- [ ] Link an Familie und Freunde
