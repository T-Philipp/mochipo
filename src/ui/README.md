# src/ui – Oberfläche

Preact-Screens und Komponenten mit `@preact/signals`. Kein Text direkt im JSX – alles über `t()` aus `src/i18n`.

| Datei | Inhalt |
| --- | --- |
| `App.tsx` | App-Shell: Die Szene füllt die Fläche, darüber der Hauptbildschirm mit der Bedienung in einer mittleren Spalte. Ein Screen ersetzt ihn (`full`) oder legt sich als Karte darüber (`overlay`). Rechnet das Spiel regelmäßig bis jetzt und speichert beim Verlassen |
| `nav.ts` | Screens als Zustandsautomat: Liste der vier Screens mit ihrer Art (`root`, `place`) und Darstellung (`full`, `overlay`, `popover`), dazu `createNav()`. Hängt nicht am Browser-Verlauf |
| `screens/index.ts` | zu jedem Screen außer dem Hauptbildschirm die Ansicht; jede bekommt `nav` und das laufende Spiel (`game`) |
| `screens/titles.ts` | zu jedem Screen der Name (über `t()`) |
| `screens/ScreenFrame.tsx` | Rahmen aller Screens außer dem Hauptbildschirm: Überschrift, bei Orten der Weg zurück (Knopf, Escape, beim Overlay ein Tipp daneben, beim Popover ein Tipp ins Leere) |
| `screens/Status.tsx` | Status (M2.5) als `popover` unter dem Herz: Weg der Stufen als Blättchen, Alter, Gewicht mit Waage und Zeiger, Erziehung in vier Abschnitten; Stile in `screens/status.css`. Der Hauptbildschirm bleibt bedienbar |
| `game/status.ts` | reine Umrechnungen für den Status: `ageOf`, `stagePath`, `stageProgress`, `weightOf`, `disciplineParts` |
| `screens/Home.tsx` | Hauptbildschirm (M2.4): Bedürfnis-Blasen, Gegenstände des Orts, Häufchen, Ei, Wunsch beim Quengeln, Erinnerungskarte nach dem Abschied („Neues Ei“ nach ein paar Sekunden), nach der Begrüßung die kleine Zeile und der Fingerzeig einer Blase (M2.8), unter `/?zeitraffer` der Zeitraffer mit der Spieluhr |
| `game/game.ts` | das laufende Spiel: Sitzung, Regie, Bühne, Ort, Zeitraffer; entsteht einmal in `main.tsx` |
| `game/session.ts` | Spielsitzung: Ei anlegen oder Stand laden, jede Aktion ins Log, `simulate`, speichern in IndexedDB; zwei Fenster, neuere App, kaputte Daten, ohne Speicher. Seit M2.8 merkt `leave()` beim Wegsehen „zuletzt hingesehen“ (`Pet.seen`, mit Schlaf) |
| `game/director.ts` | Regie: Zustand des Kerns → Figur, Charakter, Stimmung; Reaktion auf jede Pflege; Streicheln im stolzen Moment ist Loben. Seit M2.7: vergleicht mit dem, was zuletzt zu sehen war (`Pet.shown`), und spielt den Moment dazwischen – das Schlüpfen (`hatch`: Ei mit allen Rissen, Aufspringen, erster Laut), Entwicklung, Erblühen und Altwerden (`change`, welcher Moment: `momentOf`), danach der Name der Form (`announced`); `demo` führt alle vier im Zeitraffer vor, ohne den Spielstand zu ändern. Seit M2.8: `greet` begrüßt nach einer Pause, sobald die Bühne frei ist (nicht, wenn ein Moment ansteht), `greeted` trägt die kleine Zeile; Antippen im Schlaf rüttelt wach (`ROUSED`) |
| `game/greeting.ts` | Begrüßung (M2.8), rein: Größe nach der Pause (`greetSize`, Schwellen in `GREET_AFTER`) und die kleine Zeile aus Schlafen und Aufwachen (`awayLine`). Die Reaktionen dazu stehen in `src/scene/expression.ts` (`GREETINGS`, `greetingFor`) |
| `game/gallery.ts` | Galerie „Bisherige Gefährten“ (M2.7 c): Formen in Katalog-Reihenfolge, Hinweise auf ungesehene (`hintFor`), Vorschaubilder aus `figur.json` (`previews`, lädt erst beim Öffnen der Galerie, seit M2.9). Der Screen dazu: `screens/Companions.tsx` |
| `game/places.ts` | Orte als Daten: Hintergrund, Gegenstände mit Handgriff, Blase; Füllstände (`levelOf`) und ob eine Blase ruft (`callsOf`; die Schlaf-Blase zeigt die Kraft und ruft nach dem Licht) |
| `game/SceneItem.tsx` | Gegenstand mit Handgriff: zum Mund ziehen, rubbeln, werfen, antippen; Antippen und Tastatur tun dasselbe wie die Geste. Die Bühne zeichnet und bewegt den Gegenstand (`src/scene/props.ts`), der Knopf liegt unsichtbar darüber und wandert mit; fehlt das Bild, zeigt er sein Ersatzbild aus `icons.tsx` |
| `game/Wish.tsx` | Wunsch beim Quengeln, wegwischen ist Schimpfen |
| `game/BlossomField.tsx` | Minispiel „Blüten fangen“ auf der Wiese (M2.6): Runde mit Zeitplan, Zähler oben, Spielfeld für Ziehen, Tippen und Pfeiltasten; Ergebnis ins Log über die Regie. Kein eigener Screen, der Blütenbaum startet es |
| `game/blossoms.ts` | reine Planung einer Runde: wann und wo die Blüten fallen (`planDrops`), Ergebnis (`resultOf`), ob eine Runde zählt (`counts`) und starten darf (`canPlay`) |
| `game/clock.ts` | Spieluhr mit Zeitraffer (auch für die Werkbank) |
| `game/game.css` | Layout des Hauptbildschirms, an `--unit` und `--ground` der Szene ausgerichtet |
| `offline.ts` | Seite der App zum Service Worker (M2.9, Worker in `src/sw/`): anmelden (nur im Build), neue Version beim Wegsehen aktivieren und still neu laden, beim Zurückkommen ab und zu nach einer neuen fragen, gebrauchte Figur melden (`keepFigures`) |
| `install.ts` | Installation (M2.9): merkt sich den Dialog des Systems (`beforeinstallprompt`), erkennt Safari auf iPhone und iPad und die installierte App; angeboten nur in den Einstellungen |
| `icons.tsx` | Symbole und Gegenstände als SVG, ohne Schrift (auch für die Werkbank) |
| `screens/*.tsx` | je Screen eine Datei; Status und Gefährten haben Inhalt, die Einstellungen folgen (M2.10, M2.13) |
| `app.css` | Layout der Shell. Die Szene dahinter kommt aus `src/scene/` |

Neuer Screen: Eintrag in `SCREENS` (`nav.ts`), Datei unter `screens/`, Eintrag in `screens/index.ts` und `screens/titles.ts`, Text in `src/i18n/de.ts`. Fehlt etwas davon, meldet es die Typprüfung.

Neuer Ort: Eintrag in `PLACES` (`game/places.ts`) mit Hintergrund aus `src/scene/layout.ts` (je eine Fassung mit und ohne Licht), Gegenständen und der Blase, die hinführt. Neuer Gegenstand: Modell in `blender/durchstich.py` (Abschnitt Gegenstände, `ITEM_NAMES`), Eintrag in `ITEMS` mit Handgriff, Pflege und `prop` (Bild, Ball oder Ding), Ersatzbild in `icons.tsx` und `ITEM_ICONS` (`Home.tsx`), Text unter `home.item` in `src/i18n/de.ts`.

`/?zeitraffer`: dieselbe App mit schneller Uhr (×1, ×60, ×600) und eigener Datenbank `mochipo-zeitraffer`, damit der echte Spielstand nie Zeiten aus der Zukunft bekommt.
