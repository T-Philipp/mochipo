# src/ui – Oberfläche

Preact-Screens und Komponenten mit `@preact/signals`. Kein Text direkt im JSX – alles über `t()` aus `src/i18n`.

## Shell und Screens

| Datei | Inhalt |
| --- | --- |
| `App.tsx` | App-Shell: Die Szene füllt die Fläche, darüber immer der Hauptbildschirm mit der Bedienung in einer mittleren Spalte. Jeder andere Screen legt sich als Karte darüber (`overlay`, macht ihn unbedienbar) oder klappt als schmale Karte auf (`popover`, lässt ihn bedienbar). Rechnet das Spiel regelmäßig bis jetzt, speichert beim Verlassen, setzt nach jedem Wechsel den Fokus |
| `nav.ts` | Screens als Zustandsautomat: der Hauptbildschirm (`ROOT`) und die drei anderen mit ihrer Darstellung (`SCREENS`), dazu `createNav()` und `ScreenProps` (Navigation und Spiel). Hängt nicht am Browser-Verlauf |
| `screens/index.ts` | zu jedem Screen außer dem Hauptbildschirm die Ansicht |
| `screens/titles.ts` | zu jedem Screen der Name (über `t()`) |
| `screens/ScreenFrame.tsx` | Rahmen aller Screens außer dem Hauptbildschirm: Überschrift und der Weg zurück (Knopf, Escape, beim Overlay ein Tipp daneben, beim Popover ein Tipp ins Leere) |
| `screens/Home.tsx` | Hauptbildschirm: verschaltet die Spiele, Wünsche, Ereignisse, Einfälle und die Pflege mit der Hand; liest alle Signale selbst und reicht nur Werte an seine Teile in `game/` |
| `screens/Status.tsx` | Status als `popover` unter dem Herz: Weg der Stufen als Blättchen mit Ring um die aktuelle, Alter, Gewicht mit Mochipo als Zeiger auf der Skala, Erziehung als vier Sternchen; Stile in `screens/status.css`. Der Hauptbildschirm bleibt bedienbar |
| `screens/Companions.tsx` | „Bisherige Gefährten“ als Fotoalbum: Reiter je Seite (Erinnerungen, Stufen, Geheim) mit Fortschritt, Fotos der Formen; Stile in `screens/companions.css` |
| `screens/Settings.tsx` | Einstellungen als `overlay`: Lautstärke, Vibration, Urlaubs-Modus, Installation, Info und Datenschutz |
| `offline.ts` | Seite der App zum Service Worker (Worker in `src/sw/`, Nachrichten als Typen aus `src/sw/rules.ts`): anmelden (nur im Build), neue Version beim Wegsehen aktivieren und still neu laden, beim Zurückkommen ab und zu nach einer neuen fragen, gebrauchte Figur melden (`keepFigures`) |
| `edges.ts` | Ränder des Bildschirms: bis unter Status- und Navigationsleiste (`viewport-fit=cover`) nur auf iPhone und iPad, auf Android hält der Browser die Leisten frei |
| `install.ts` | Installation: merkt sich den Dialog des Systems (`beforeinstallprompt`), erkennt Safari auf iPhone und iPad, Android und die installierte App; dauerhaft angeboten nur in den Einstellungen. Wer den einmaligen Hinweis bekommt, regelt `hintFor` |
| `icons.tsx` | Symbole der Bedienung als SVG, ohne Schrift; dazu kleine Zeichnungen für den Status |
| `app.css` | Layout der Shell, die Kartensprache (Tinte, Karte, Mulde, Glanz), die Farben der Bereiche (`data-tone` setzt `--tone`), Gelee-Knopf `.round`, Kachel `.tile` und alle Stile der Einstellungen; beschrieben in `docs/design.md`. Die Szene dahinter kommt aus `src/scene/` |

## Hauptbildschirm (`game/`)

| Datei | Inhalt |
| --- | --- |
| `game/game.ts` | das laufende Spiel: Sitzung, Regie, Bühne, Ort, Einstellungen, Ton, Zeitraffer; entsteht einmal in `main.tsx` |
| `game/session.ts` | Spielsitzung: Ei anlegen oder Stand laden, jede Aktion ins Log, `simulate`, speichern in IndexedDB; zwei Fenster, neuere App, kaputte Daten. Fällt der Speicher aus: beim Start mehrere Versuche, dann `UnreachableCard`; beim Speichern neu verbinden, mit dem gespeicherten Log abgleichen, weiter versuchen (`mayReload()` sperrt so lange das stille Neuladen). `leave()` merkt beim Wegsehen „zuletzt hingesehen“ (`Pet.seen`, mit Schlaf) |
| `game/director.ts` | Regie: Zustand des Kerns → Figur, Charakter, Stimmung; Reaktion auf jede Pflege; Streicheln im stolzen Moment ist Loben. Vergleicht mit dem, was zuletzt zu sehen war (`Pet.shown`), und spielt den Moment dazwischen: Schlüpfen, Entwicklung, Erblühen, Altwerden (bei gedimmtem Raum), danach der Name der Form (`announced`). Begrüßt nach einer Pause (`greet`, `greeted`), rüttelt im Schlaf wach; `demo` führt die Momente im Zeitraffer vor, ohne den Spielstand zu ändern |
| `game/moments.ts` | große Momente, rein: was zwischen dem zuletzt Gesehenen (`Pet.shown`) und dem Jetzt liegt, dazu die Vorboten einer Entwicklung |
| `game/sulk.ts` | beleidigt: Ist Hunger oder Traurigkeit eine Weile zu sehen und der Spieler tut anderes, dreht Mochipo sich weg; nur zu sehen, ohne Folgen im Kern |
| `game/greeting.ts` | Begrüßung, rein: Größe nach der Pause (`greetSize`) und die kleine Zeile aus Schlafen und Aufwachen (`awayLine`) |
| `game/places.ts` | Orte als Daten: Hintergrund, Gegenstände mit Handgriff, Blase; Füllstände (`levelOf`) und ob eine Blase ruft (`callsOf`) |
| `game/onStage.ts` | was auf der Bühne liegt, rein: Gegenstände des Orts (`itemProps`, Teller mit `dishOn`), Häufchen (`poopProps`, `POOP_SPOTS`), Fundstücke und Wandbrett (`findProps`) |
| `game/HomeTop.tsx` | Leiste oben: zurück ins Zimmer, Herz für den Status, Koffer im Urlaubs-Modus, Album, Einstellungen |
| `game/NeedBubble.tsx` | die vier Bedürfnis-Blasen (`Needs`): Füllstand, Ruf, Fingerzeig, führen an ihren Ort |
| `game/calls.ts` | `useCalls`: Ruft eine Blase neu, meldet sich Mochipo, und das Handy vibriert (`CALL_VIBRATION`) |
| `game/Callouts.tsx` | die Zeilen über Mochipo: Name einer neuen Form mit Grund, ein Fund, die kleine Zeile der Begrüßung |
| `game/SceneItem.tsx` | Gegenstand mit Handgriff: zum Mund ziehen, rubbeln, werfen, antippen; Antippen und Tastatur tun dasselbe wie die Geste. Die Bühne zeichnet und bewegt den Gegenstand (`src/scene/props.ts`), der Knopf liegt unsichtbar darüber und wandert mit; ohne Bild bleibt er unsichtbar (`data-drawn`). Dazu `PropButton` für Dinge der Spiele und Ereignisse |
| `game/PoopButton.tsx` | ein Häufchen; antippen macht sauber |
| `game/bath.ts` | Baden: wie weit ein Fleck abgeschrubbt ist, was der Schwamm bewirkt, der Tipp auf einen Fleck (`washSpot`); ob Mochipo sich waschen lässt (`bathingOf`) |
| `game/meals.ts` | Füttern mit Abwechslung und Lieblingsessen |
| `game/Wish.tsx` | Quengelblase, zackig, je Lage ein Bild: Tipp ist Nachgeben, das ✕ daneben Nein |
| `game/NoButton.tsx` | das ✕ neben jeder Wunschblase: beim Quengeln Nein, beim freundlichen Wunsch „nicht jetzt“ |
| `game/FriendlyWish.tsx`, `game/wishes.ts` | Mochipos kleine Wünsche: Gedankenblase und reine Regeln |
| `game/practice.ts` | an welchem Tag Mochipo zuletzt von sich aus „üben?“ gefragt hat |
| `game/life.ts` | Mochipo lebt sichtbar: hüpft herum, spielt allein mit dem Ball, döst, zeigt gelernte Kunststücke |
| `game/EventField.tsx`, `game/events.ts`, `game/weather.ts` | Kleine Ereignisse: Vogel auf der Lampe, Schmetterling, Marienkäfer, Traum am Morgen, Jubel an runden Lebenstagen; auf der Wiese Wetter (Schnee, Blätter, Regen). Das erste eines Besuchs im Zimmer nach der Begrüßung, selten ein zweites, nie zweimal hintereinander dasselbe. Regeln rein in `events.ts` |
| `game/finds.ts`, `game/found.ts` | Fundstücke nach gewonnenen Runden, rein in `finds.ts`; `useFinds` lässt Mochipo nach dem Sieg finden. Sie liegen danach im Zimmer, die späten auf dem Wandbrett |
| `game/rounds.ts` | was alle Spiele teilen: Stufe des Könnens (gespeichert am Mochipo), ob gespielt werden darf (`canPlay`), ob eine Runde zählt, das Gerüst einer Runde |
| `game/BlossomField.tsx`, `game/blossoms.ts` | Minispiel „Blüten fangen“ auf der Wiese, der Blütenbaum startet es; Planung rein in `blossoms.ts` (die ganze Runde steht beim Start fest, geplant nach der Landung) |
| `game/HideField.tsx`, `game/hide.ts` | Spiel „Verstecken“ auf der Wiese, ein Hütchenspiel: Ablauf und Bühne, Regeln rein in `hide.ts`. Ein Busch behält beim Tauschen seinen Namen, `order` sagt, wo er steht |
| `game/BubbleField.tsx`, `game/bubbles.ts` | Spiel „Seifenblasen“ im Bad: Ablauf und Bühne, Planung, Ketten und die große Blase rein in `bubbles.ts` |
| `game/RecipeField.tsx`, `game/recipe.ts` | Küchenspiel „Rezept“ ab der Jugend: Mochipo denkt an Zutaten, man wirft sie in derselben Reihenfolge in den Topf; Planung rein in `recipe.ts` |
| `game/TrickField.tsx`, `game/tricks.ts` | Kunststücke auf der Turnmatte im Zimmer: Schwung holen, Ring, Tipp im richtigen Moment, drei Versuche, und die Kür des Tages, wenn alles gelernt ist; Regeln rein in `tricks.ts` (welches dran ist, eine Übung je Tag, wie gut es sitzt, Folge und Tempo der Kür) |
| `game/MirrorField.tsx`, `game/mirror.ts` | Spiegelspiel im Bad für Erwachsene: Gesichter nachstellen, Zugabe mit eigenem Gesicht; der Knopf liegt auf dem gemalten Spiegel (Lage in `game.css` und `tools/backdrops.ts`); Regeln rein in `mirror.ts` |
| `game/ItemSymbol.tsx` | Gegenstand klein in Gedankenblasen, Wünschen und Zählern: ein Feld aus dem Symbolbild aus Blender (`symbols` in `gegenstaende.json`) |
| `game/InstallHint.tsx` | Einmaliger Hinweis aufs Installieren: Karte unten auf dem Hauptbildschirm mit „Im Browser spielen“, auf dem iPhone beim Ei, auf Android mit dem Dialog des Systems; kommt nur in einem ruhigen Augenblick, gemerkt in den Einstellungen (`installHinted`). Im Zeitraffer zum Ansehen unter „Moment zeigen“ |
| `game/MemoryCard.tsx`, `game/TrickLine.tsx` | Erinnerungskarte nach dem Abschied („Neues Ei“ nach ein paar Sekunden); die Zeile der gelernten Kunststücke, auch im Album |
| `game/BrokenCard.tsx` | unlesbarer Spielstand: „Neu anfangen“ nach einer Rückfrage |
| `game/Timelapse.tsx` | Leiste des Zeitraffers: Spieluhr, Geschwindigkeit, Neubeginn, Momente und Hinweise zum Vorführen |
| `game/status.ts` | reine Umrechnungen für den Status: `seenState` (offline ohne Spoiler), `ageOf`, `livedDays`, `stageProgress`, `weightOf`, `disciplineParts`; dazu `vacationDaysLeft` für den Koffer |
| `game/gallery.ts` | Galerie „Bisherige Gefährten“: Formen in Katalog-Reihenfolge, Hinweise auf ungesehene (`hintFor`), Vorschaubilder aus `figur.json` (`previews`, lädt erst beim Öffnen; `previewOf` für eine einzige Form, etwa im Status) |
| `game/timers.ts` | Zeitgeber, die sich aufräumen (`createTimers`, `useTimers`) |
| `game/device.ts` | Merker auf diesem Gerät neben dem Spielstand (`deviceNote`), im Zeitraffer mit eigenem Schlüssel |
| `game/pick.ts` | eins aus einer Liste nach einer Zufallszahl |
| `game/clock.ts` | Spieluhr mit Zeitraffer |
| `game/game.css` | Layout des Hauptbildschirms, an `--unit` und `--ground` der Szene ausgerichtet |

## Wissenswert

- **App-Shell:** Die Spalte der Bedienung lässt den Finger zur Szene durch; nur Knöpfe und Karten fangen ihn. Jede andere Bedienung braucht selbst `pointer-events: auto`. Vitest läuft ohne DOM; das Verhalten der Oberfläche ist nur im Browser und im End-to-End-Test geprüft.
- **CSS-Reihenfolge:** `app.css` wird nach `game.css` geladen; gleich spezifische Regeln in `game.css` verlieren gegen `.pill` und `.shell button`.
- **Installationshinweis auf iPhone und Android:** Safari-Tab und installierte App haben getrennte Speicher; ohne Installation löscht Safari Website-Daten nach sieben Tagen ohne Besuch (gezählt werden Tage der Browser-Nutzung). Ob andere Browser auf dem iPhone ebenso löschen, ist nicht belegt (alle laufen auf Safaris Unterbau; die Karte sagt deshalb „kann“). In In-App-Browsern fehlt „Zum Home-Bildschirm“ oft, erkennen lässt sich das nicht. Firefox auf Android bietet keinen Dialog an, dort kommt keine Karte. Der iPhone-Tab zeigt die Karte auch, wenn die App schon installiert ist.

## Erweitern

Neuer Screen: Eintrag in `SCREENS` (`nav.ts`), Datei unter `screens/`, Eintrag in `screens/index.ts` und `screens/titles.ts`, Text in `src/i18n/de.ts`. Fehlt etwas davon, meldet es die Typprüfung.

Neuer Ort: Eintrag in `PLACES` (`game/places.ts`) mit Hintergrund aus `src/scene/layout.ts` (je eine Fassung mit und ohne Licht), Gegenständen und der Blase, die hinführt, dazu der Name unter `scene.place` in `src/i18n/de.ts`. Neuer Gegenstand: Modell in `blender/gegenstaende.py` (`ITEM_NAMES`), Eintrag in `ITEMS` mit Handgriff, Pflege und `prop` (Bild, Ball oder Ding), Text unter `home.item` in `src/i18n/de.ts`.

`/?zeitraffer`: dieselbe App mit schneller Uhr (×1, ×60, ×600) und eigener Datenbank `mochipo-zeitraffer`, damit der echte Spielstand nie Zeiten aus der Zukunft bekommt.
