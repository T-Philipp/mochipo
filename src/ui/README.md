# src/ui – Oberfläche

Preact-Screens und Komponenten mit `@preact/signals`. Kein Text direkt im JSX – alles über `t()` aus `src/i18n`.

| Datei | Inhalt |
| --- | --- |
| `App.tsx` | App-Shell: Die Szene füllt die Fläche, darüber der Hauptbildschirm mit der Bedienung in einer mittleren Spalte. Ein Screen ersetzt ihn (`full`) oder legt sich als Karte darüber (`overlay`). Rechnet das Spiel regelmäßig bis jetzt und speichert beim Verlassen |
| `nav.ts` | Screens als Zustandsautomat: Liste der vier Screens mit ihrer Art (`root`, `place`) und Darstellung (`full`, `overlay`, `popover`), dazu `createNav()`. Hängt nicht am Browser-Verlauf |
| `screens/index.ts` | zu jedem Screen außer dem Hauptbildschirm die Ansicht; jede bekommt `nav` und das laufende Spiel (`game`) |
| `screens/titles.ts` | zu jedem Screen der Name (über `t()`) |
| `screens/ScreenFrame.tsx` | Rahmen aller Screens außer dem Hauptbildschirm: Überschrift, bei Orten der Weg zurück (Knopf, Escape, beim Overlay ein Tipp daneben, beim Popover ein Tipp ins Leere) |
| `screens/Status.tsx` | Status (M2.5, seit M3.20 nach CI) als `popover` unter dem Herz: Weg der Stufen als Blättchen mit Ring um die aktuelle, Alter, Gewicht mit Mochipo als Zeiger auf der Skala, Erziehung als vier Sternchen; Stile in `screens/status.css`. Der Hauptbildschirm bleibt bedienbar |
| `screens/Companions.tsx` | „Bisherige Gefährten“ als Fotoalbum (M2.7 c, seit M3.20 nach CK4): Reiter je Seite (Erinnerungen, Stufen, Geheim) mit Fortschritt, Fotos der Formen; Stile in `screens/companions.css` |
| `game/status.ts` | reine Umrechnungen für den Status: `seenState` (offline ohne Spoiler), `ageOf`, `stagePath`, `stageProgress`, `weightOf`, `disciplineParts`; dazu `vacationDaysLeft` für den Koffer |
| `screens/Home.tsx` | Hauptbildschirm (M2.4): Bedürfnis-Blasen, Gegenstände des Orts, Häufchen, Ei, Wunsch beim Quengeln, Erinnerungskarte nach dem Abschied („Neues Ei“ nach ein paar Sekunden), nach der Begrüßung die kleine Zeile und der Fingerzeig einer Blase (M2.8), „Neu anfangen“ bei unlesbarem Spielstand (M2.13), die Spiele und Wünsche, Fundstücke und Mochipos eigene Einfälle (M2.15), unter `/?zeitraffer` der Zeitraffer mit Spieluhr und Momenten zum Vorführen |
| `game/game.ts` | das laufende Spiel: Sitzung, Regie, Bühne, Ort, Einstellungen, Ton, Zeitraffer; entsteht einmal in `main.tsx` |
| `game/session.ts` | Spielsitzung: Ei anlegen oder Stand laden, jede Aktion ins Log, `simulate`, speichern in IndexedDB; zwei Fenster, neuere App, kaputte Daten, ohne Speicher. Seit M2.8 merkt `leave()` beim Wegsehen „zuletzt hingesehen“ (`Pet.seen`, mit Schlaf) |
| `game/director.ts` | Regie: Zustand des Kerns → Figur, Charakter, Stimmung; Reaktion auf jede Pflege; Streicheln im stolzen Moment ist Loben. Seit M2.7: vergleicht mit dem, was zuletzt zu sehen war (`Pet.shown`), und spielt den Moment dazwischen – das Schlüpfen (`hatch`, seit M3.19 groß: Rütteln, Licht, Aufspringen, Blinzeln, Umschauen, erster Laut), Entwicklung, Erblühen und Altwerden (`change`, welcher Moment: `momentOf`; seit M3.19 mit gedimmtem Raum `dimmed`, das Licht bleibt bis zum Ende an `staged`), Vorboten einer Entwicklung (`evolvesSoon`), danach der Name der Form (`announced`); `demo` führt alle vier im Zeitraffer vor, ohne den Spielstand zu ändern. Seit M2.8: `greet` begrüßt nach einer Pause, sobald die Bühne frei ist (nicht, wenn ein Moment ansteht), `greeted` trägt die kleine Zeile; Antippen im Schlaf rüttelt wach (`ROUSED`) |
| `game/greeting.ts` | Begrüßung (M2.8), rein: Größe nach der Pause (`greetSize`, Schwellen in `GREET_AFTER`) und die kleine Zeile aus Schlafen und Aufwachen (`awayLine`). Die Reaktionen dazu stehen in `src/scene/expression.ts` (`GREETINGS`, `greetingFor`) |
| `game/gallery.ts` | Galerie „Bisherige Gefährten“ (M2.7 c): Formen in Katalog-Reihenfolge, Hinweise auf ungesehene (`hintFor`), Vorschaubilder aus `figur.json` (`previews`, lädt erst beim Öffnen der Galerie, seit M2.9; `previewOf` für eine einzige Form, etwa im Status). Der Screen dazu: `screens/Companions.tsx` |
| `game/places.ts` | Orte als Daten: Hintergrund, Gegenstände mit Handgriff, Blase; Füllstände (`levelOf`) und ob eine Blase ruft (`callsOf`; die Schlaf-Blase zeigt die Kraft und ruft nach dem Licht) |
| `game/SceneItem.tsx` | Gegenstand mit Handgriff: zum Mund ziehen, rubbeln, werfen, antippen; Antippen und Tastatur tun dasselbe wie die Geste. Die Bühne zeichnet und bewegt den Gegenstand (`src/scene/props.ts`), der Knopf liegt unsichtbar darüber und wandert mit; ohne Bild bleibt er unsichtbar (`data-drawn`, W2 a) |
| `game/Wish.tsx` | Quengelblase (seit M3.15 zackig, je Lage ein Bild): Tipp ist Nachgeben, das ✕ daneben Nein |
| `game/NoButton.tsx` | das ✕ neben jeder Wunschblase (M3.15, BA): beim Quengeln Nein, beim freundlichen Wunsch „nicht jetzt“ |
| `game/BlossomField.tsx` | Minispiel „Blüten fangen“ auf der Wiese (M2.6): Runde mit Zeitplan, Zähler oben, Spielfeld für Ziehen, Tippen und Pfeiltasten; Ergebnis ins Log über die Regie. Kein eigener Screen, der Blütenbaum startet es. Mehr und schnellere Blüten mit der Stufe des Könnens, Rekord je Mochipo (AB2); Planung rein in `blossoms.ts` |
| `game/blossoms.ts` | reine Planung einer Runde: wann und wo die Blüten fallen (`planDrops`), Ergebnis (`resultOf`), ob eine Runde zählt (`counts`) und starten darf (`canPlay`) |
| `game/HideField.tsx`, `game/hide.ts` | Spiel „Verstecken“ auf der Wiese (M2.15 a2): Ablauf und Bühne, Regeln rein in `hide.ts` |
| `game/BubbleField.tsx`, `game/bubbles.ts` | Spiel „Seifenblasen“ im Bad (M2.15 a3): Ablauf und Bühne, Planung rein in `bubbles.ts` |
| `game/FriendlyWish.tsx`, `game/wishes.ts` | Mochipos kleine Wünsche (M2.15 b): Gedankenblase und reine Regeln |
| `game/life.ts` | Mochipo lebt sichtbar (M2.15 d): hüpft herum, spielt allein mit dem Ball, döst |
| `game/meals.ts` | Füttern mit Abwechslung und Lieblingsessen (M2.15 f) |
| `game/finds.ts` | Fundstücke nach gewonnenen Runden (M2.15 e), liegen danach im Zimmer |
| `game/TrickField.tsx`, `game/tricks.ts` | Kunststücke (M2.17): Üben auf der Turnmatte im Zimmer – Schwung holen, Ring, Tipp im richtigen Moment, drei Versuche; Regeln rein in `tricks.ts` (welches dran ist, eine Übung je Tag, Stufe wackelig/fast/sitzt). Gelernte zeigt Mochipo in `life.ts` von sich aus |
| `game/EventField.tsx`, `game/events.ts` | Kleine Ereignisse (M2.17 Schritt 2): Vogel auf der Lampe, Schmetterling, Traum am Morgen, Schnee auf der Wiese im Winter; das erste eines Besuchs im Zimmer nach der Begrüßung, selten ein zweites, nie zweimal dasselbe (letztes in `localStorage`). Regeln rein in `events.ts` |
| `game/clock.ts` | Spieluhr mit Zeitraffer |
| `game/game.css` | Layout des Hauptbildschirms, an `--unit` und `--ground` der Szene ausgerichtet |
| `offline.ts` | Seite der App zum Service Worker (M2.9, Worker in `src/sw/`): anmelden (nur im Build), neue Version beim Wegsehen aktivieren und still neu laden, beim Zurückkommen ab und zu nach einer neuen fragen, gebrauchte Figur melden (`keepFigures`) |
| `install.ts` | Installation (M2.9): merkt sich den Dialog des Systems (`beforeinstallprompt`), erkennt Safari auf iPhone und iPad, Android und die installierte App; dauerhaft angeboten nur in den Einstellungen. Wer den einmaligen Hinweis bekommt, regelt `hintFor` (CO, 2026-12-20) |
| `game/InstallHint.tsx` | Einmaliger Hinweis aufs Installieren (CO): Karte unten auf dem Hauptbildschirm mit „Im Browser spielen“, auf dem iPhone beim Ei, auf Android mit dem Dialog des Systems; kommt nur in einem ruhigen Augenblick, gemerkt in den Einstellungen (`installHinted`). Im Zeitraffer nur zum Ansehen unter „Moment zeigen“ |
| `icons.tsx` | Symbole der Bedienung als SVG, ohne Schrift; dazu kleine Zeichnungen für den Status |
| `game/ItemSymbol.tsx` | Gegenstand klein in Gedankenblasen, Wünschen und Zählern (M3.21): ein Feld aus dem Symbolbild aus Blender (`symbols` in `gegenstaende.json`) |
| `screens/Settings.tsx` | Einstellungen (M2.10) als `overlay`: Lautstärke, Vibration, Urlaubs-Modus, Installation (M2.9), Info und Datenschutz |
| `app.css` | Layout der Shell und die Kartensprache (M3.20): Tinte, Karte, Mulde, Glanz, Farben der Bereiche, Gelee-Knopf `.round`, Kachel `.tile`; beschrieben in `docs/design.md`. Die Szene dahinter kommt aus `src/scene/` |

Neuer Screen: Eintrag in `SCREENS` (`nav.ts`), Datei unter `screens/`, Eintrag in `screens/index.ts` und `screens/titles.ts`, Text in `src/i18n/de.ts`. Fehlt etwas davon, meldet es die Typprüfung.

Neuer Ort: Eintrag in `PLACES` (`game/places.ts`) mit Hintergrund aus `src/scene/layout.ts` (je eine Fassung mit und ohne Licht), Gegenständen und der Blase, die hinführt. Neuer Gegenstand: Modell in `blender/gegenstaende.py` (`ITEM_NAMES`), Eintrag in `ITEMS` mit Handgriff, Pflege und `prop` (Bild, Ball oder Ding), Text unter `home.item` in `src/i18n/de.ts`.

`/?zeitraffer`: dieselbe App mit schneller Uhr (×1, ×60, ×600) und eigener Datenbank `mochipo-zeitraffer`, damit der echte Spielstand nie Zeiten aus der Zukunft bekommt.
