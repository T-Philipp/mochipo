# CLAUDE.md – Arbeitsanweisung für Mochipo

Diese Datei gilt für jede Claude-Sitzung an Mochipo: Chat (claude.ai), Claude Code CLI, Desktop, Fable auf dem Arbeits-Mac. An Mochipo arbeitet immer nur eine Sitzung zur selben Zeit, nie parallel.

## Was ist Mochipo?

Ein Tamagotchi-artiges Spiel als Web-App (PWA). Man zieht ein glibberiges Gelee-Mochi vom Ei bis ins hohe Alter groß; die Pflege bestimmt, wozu es sich entwickelt. Version 1 läuft komplett lokal im Browser – kein Server, keine Anmeldung. Zielgruppe: Philipp, Familie und Freunde, Kinder eingeschlossen.

Projektinhaber und einzige Entscheidungsinstanz: **Philipp Tavra**.

## Quelle der Wahrheit

Das Repository ist die einzige verbindliche Quelle. Was nicht hier steht, gilt nicht.

| Datei | Inhalt | Wer pflegt |
| --- | --- | --- |
| `CLAUDE.md` | diese Regeln | nur nach Absprache mit Philipp ändern |
| `docs/stand.md` | aktueller Stand, nächste Schritte, Sitzungsprotokoll | **jede** Arbeitssitzung |
| `docs/roadmap.md` | alle Meilensteine und Aufgaben mit Status | **jede** Arbeitssitzung, die eine Aufgabe berührt |
| `docs/entscheidungen.md` | Entscheidungslog | bei jeder neuen Entscheidung |
| `docs/konzept.md` | Regeln des Spiels, Mechanik, Balancing, spätere Versionen | wenn sich das Konzept ändert (nur nach Entscheidung) |
| `docs/design.md` | Look, Bedienung, Orte, Abläufe, Klang, Animationen | wenn sich der Entwurf ändert |
| `README.md` oben und in den Ordnern (außer `public/` und `e2e/`) | Architektur und Betrieb; Technik, Dateien und Stolperstellen neben dem Code (etwa Format der Ebenen in `src/scene/`, Texte und Übersetzung in `src/i18n/`) | wenn sich der Code ändert |
| `docs/balancing.md` | Bericht des Lebenslauf-Simulators | nie von Hand: `npm run lifesim` schreibt ihn |

Jede Tatsache steht an genau einer Stelle, anderswo höchstens ein Verweis. Bilder einzelner Meilensteine kommen nicht ins Repo.

## Pflichtablauf jeder Arbeitssitzung

### Beim Start

1. `git pull` – immer zuerst den neuesten Stand holen. Die letzte Sitzung kann auf einem anderen Gerät gelaufen sein. In einem frischen Klon reicht `npm install`: Es richtet automatisch den Git-Hook (Doku-Wächter) ein und lädt Chromium für Playwright (`tools/setup.ts` über das npm-Skript `prepare`). Läuft Node nicht in Version 26, bricht `npm install` mit einer klaren Meldung ab (`.npmrc`: `engine-strict`).
2. Lies `docs/stand.md` und `docs/roadmap.md`, bei Bedarf `docs/konzept.md`, `docs/design.md`, `docs/entscheidungen.md` und die README des Ordners, in dem du arbeitest.
3. Arbeite an der nächsten offenen Aufgabe in der Reihenfolge von `docs/roadmap.md`. Strikte Reihenfolge: Nichts beginnen, solange eine Aufgabe oder ein Prüfpunkt davor nicht erledigt ist. Prüfpunkte nimmt nur Philipp ab.
4. Setze ihren Status in `docs/roadmap.md` auf `in Arbeit · <Werkzeug> · <Datum>`.

### Während der Arbeit

- Arbeite nur an der gewählten Aufgabe. Fällt dir etwas anderes auf, notiere es in `docs/stand.md` unter „Beobachtungen“, statt es nebenbei zu ändern.
- Gearbeitet wird direkt auf `main`, in kleinen, in sich lauffähigen Commits.

### Am Ende – auch bei Abbruch oder Teilergebnis

1. `docs/roadmap.md`: Status setzen (`erledigt`, `in Arbeit` mit Notiz, oder `blockiert` mit Grund), Akzeptanzkriterien abhaken.
2. `docs/stand.md`: „Aktueller Stand“ und „Nächste Schritte“ aktualisieren und **oben** im Sitzungsprotokoll einen Eintrag ergänzen (Datum, Werkzeug/Gerät, Aufgabe, Ergebnis, offene Punkte).
3. Neue Entscheidungen in `docs/entscheidungen.md` eintragen.
4. Dokumentation **im selben Commit** wie der Code. Dann pushen.

Ein Stand, der nicht committet und gepusht ist, existiert für die nächste Sitzung nicht.

## Zusammenarbeit mit Philipp

- **Fragen sind Fragen, keine Entscheidungen.** Erst antworten, dann Philipps Entscheidung abwarten. Nicht vorab umsetzen.
- Nichts bauen, was nicht in Roadmap, Konzept oder Entscheidungslog steht oder ausdrücklich abgestimmt ist.
- **Nichts Zugesagtes geht verloren.** Was Philipp gutheißt, verschiebt oder auf „später“ legt, bekommt im selben Commit eine offene Checkbox in `docs/roadmap.md` (Aufgabe für Version 1) oder einen Eintrag unter „Spätere Versionen“ in `docs/konzept.md`. Ein Satz in Konzept, Stand oder Entscheidungslog allein reicht nicht. Jeder Prüfpunkt und jeder Meilenstein-Abschluss beginnt mit dem Abgleich, ob alles Offene so nachgehalten ist (Philipp, 2026-12-18).
- **Hinterfragen statt festnageln.** Balancing und Details sind bis Version 1 vorläufig. Zu Beginn jeder Aufgabe sagen, was am Plan fragwürdig wirkt („Macht das so Sinn? Macht es Spaß?“), und Alternativen nennen – auch gegen frühere Festlegungen. Die Reihenfolge der Aufgaben bleibt, ihr Inhalt darf sich ändern. Einzelheiten nicht auf Vorrat entscheiden lassen: Annahmen als Platzhalter setzen, änderbar halten und erst fragen, wenn der Punkt ansteht und Philipp das Ergebnis sehen kann. Nichts so bauen, dass ein späterer Umbau wehtut.
- Klartext, Duzen, Deutsch. Keine erfundenen Fakten – bei Unsicherheit nachfragen oder als offen markieren.

## Technische Konventionen

- **Immer die neuesten Versionen:** Node 26, aktuelles TypeScript im `strict`-Modus, aktuelle Abhängigkeiten. Keine veralteten Pakete einführen.
- Stack: Vite, TypeScript, Preact mit `@preact/signals`, WebGL 2 (Ebenen aus Blender, im Browser verformt), IndexedDB über `idb`, Service Worker/Manifest, Vitest, Playwright. Paketmanager **npm**, Linter und Formatter **Biome**. Hosting: Vercel, Domain `mochipo.tavra.de`.
- **Der Spielkern (`src/core/`) ist rein:** keine Zugriffe auf DOM, Speicher, Uhr, `Math.random` oder Netzwerk. Alles kommt als Parameter herein. Jede Logikänderung im Kern braucht Tests.
- **Alle Balancing-Zahlen** stehen zentral in `src/core/balance.ts`, nirgends sonst.
- **Keine hart codierten UI-Texte.** Alles läuft über `src/i18n/` – siehe `src/i18n/README.md`.
- **Nur für Menschen:** `robots.txt` sperrt alles, Header `X-Robots-Tag: noindex, nofollow`, KI-Bots in der Vercel-Firewall blockiert, kein Tracking, keine Analyse, keine Ressourcen von fremden Servern (auch keine Webfonts von dort). Schriften nur als eigene Datei auf `mochipo.tavra.de`, frei nutzbar (etwa OFL), Lizenz liegt daneben (Philipp, 2026-12-19, CL).
- Vor jedem Commit: `npm run check` (Typprüfung, Biome, i18n, Tests) muss grün sein. Der Doku-Wächter (`tools/doc-guard.ts`) lässt Commits mit Änderungen in `src/`, `blender/` oder `tools/` nur zu, wenn `docs/stand.md` mitgeändert ist – lokal per Git-Hook, auf GitHub in der CI.
- **End-to-End-Test** (`npm run e2e`, rund 20 Minuten, `e2e/`): nicht vor jedem Commit und nicht bei jedem Push, sondern wenn es Sinn ergibt – etwa beim Abschluss eines Meilensteins (Philipp, 2026-12-17). Auf GitHub nur auf Knopfdruck (Actions → End-to-End-Test).

## Commits

- Autor **und** Committer: `Philipp <philipp@tavra.de>` – nie „Claude“. Philipp erlaubt dauerhaft, unter seinem Namen zu committen und zu pushen.
  ```bash
  git -c user.name="Philipp" -c user.email="philipp@tavra.de" commit -m "…"
  ```
- Commit-Nachrichten auf Deutsch, mit Aufgaben-ID vorne: `M1.3: Minutentakt für Sattheit und Laune`.
- **Keine `Co-Authored-By`-Zeile** und kein anderer Hinweis auf Claude in Commit-Nachrichten. `.claude/settings.json` schaltet die Zeile in Claude Code ab; die Regel gilt auch in jedem anderen Werkzeug.

## Ordnerstruktur (Ziel)

```
CLAUDE.md  README.md
docs/        Stand, Roadmap, Konzept, Design, Entscheidungen, Balancing
src/core/    Spielkern: reine Funktionen + Tests
src/i18n/    Texte je Sprache (de.ts ist die Referenz)
src/store/   IndexedDB-Adapter
src/sw/      Service Worker (offline, Aktualisierung), gebaut als /sw.js
src/scene/   Szene in WebGL 2: verformte Ebenen, Animationen und Ausdrücke als Daten
src/ui/      Preact-Screens und Komponenten
public/      Manifest, Icons, robots.txt, figuren/
blender/     Python-Skripte der Grafik-Pipeline
tools/       Hilfsskripte (Lebenslauf-Simulator, Doku-Wächter, Einrichtung)
e2e/         End-to-End-Test mit Playwright (zwei Leben, vorgespulte Uhr)
```
