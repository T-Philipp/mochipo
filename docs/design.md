# Grunddesign (Entwurf)

Ergebnis von M0.6. Bewusst ein Entwurf: Die Richtung soll stehen, bevor der Kern entsteht; ausgearbeitet wird in Phase 3. Ausdruck, Charaktere, Hintergründe und Klang lassen sich in der Werkbank ansehen und anhören: `npm run dev`, dann http://localhost:5173/?durchstich (oder https://mochipo.tavra.de/?durchstich für den gepushten Stand). Das Spiel selbst läuft seit M2.4 in der App, zum Ausprobieren unter http://localhost:5173/?zeitraffer; was davon gebaut ist, steht jeweils unter „Gebaut in …“.

## Stand der Bausteine

| Baustein | Stand | Wo |
| --- | --- | --- |
| Ausdrucks-Baukasten (Haltung, Augen, Mund, Effekte) | für gut befunden | `src/scene/clips.ts`, `face.ts`, `effects.ts`, `moods.ts` |
| Charakter im Verhalten | für gut befunden | `src/scene/character.ts` |
| Zwei Formen durch dieselbe Pipeline | gebaut; seit M3.12 haben alle 15 Formen ihre eigene Figur | `blender/durchstich.py`, `blender/formen.py`, `public/figuren/` |
| Klang | Web Audio und Klangbild „Rein“ entschieden; Feinschliff später (M4.1) | `src/scene/sounds.ts`, `audio.ts` |
| Hintergründe | drei Szenen als Entwurf, für gut befunden; seit M2.4 vier Orte, je mit und ohne Licht; seit M3.20 aus einem Generator mit einer Farbwelt, Erkennungszeichen in der Mitte und Licht im Dunkeln (Philipp sieht es an) | `tools/backdrops.ts` schreibt `src/scene/backdrops/` |
| UI und UX | Richtung entschieden: Bedürfnis-Blasen als Status und Wegweiser, Pflege am Ort; Hauptbildschirm als klickbarer Entwurf, Abläufe und Desktop-Layout beschrieben; seit M3.20 eine Kartensprache (CL), siehe „Gestaltung der Bedienung“ | `src/ui/app.css`, `src/ui/screens/` |
| Liste der Animationen | beschrieben, siehe unten | – |
| Kunststücke (M2.17) | Schritt 1 gebaut am 2026-12-18: Turnmatte, Üben im richtigen Moment, drei Kunststücke | `src/ui/game/tricks.ts`, `TrickField.tsx`, `src/scene/clips.ts` |
| Mehr für die Erwachsenenzeit (M3.23) | Gebaut am 2026-12-18: Kunststücke Turm, Wackeltanz, Doppelsalto (je Woche der Erwachsenenzeit eins); Wandbrett im Zimmer mit vier späten Funden; Küchenspiel „Rezept“ ab der Jugend mit Topf, vier Zutaten und Gedankenblase. Dazu Ereignisse: Marienkäfer, Herbstblätter, Regen mit Pfütze, Jubel an runden Lebenstagen. Bilder aus Blender (Platzhalter), Laute aus dem Bestand | `src/ui/game/tricks.ts`, `finds.ts`, `recipe.ts`, `RecipeField.tsx`, `blender/gegenstaende.py` |
| Kleine Ereignisse (M2.17) | Schritt 2 gebaut am 2026-12-18: Vogel, Schmetterling, Traum, Schnee | `src/ui/game/events.ts`, `EventField.tsx`, `src/scene/props.ts` |
| Kein „fertig“ (M2.17, AO4) | Schritt 3 gebaut am 2026-12-18 zum Ansehen: Funkeln an der Matte, Wunsch „üben?“, Kunststück nach der Begrüßung | `src/ui/screens/Home.tsx`, `src/ui/game/wishes.ts` |
| Gewicht (M2.18) | Gebaut am 2026-12-18 zum Ansehen: stufenlose Gestalt (rundlich breiter, vor allem unten, Kuppe tiefer; leicht schmaler und höher), rundlich langsamer, niedrigere Hüpfer, schwereres Wackeln, längeres Schwungholen, Schnaufen nach dem Spielen, Wünsche nach Bewegung statt Kuchen. Bild `docs/bilder/gewicht-m2.18.png`; in der Werkbank unter „Ausdruck“ → „Gewicht“ | `src/scene/heft.ts`, `src/scene/deform.ts` (`girth`), `src/scene/stage.ts` (`setHeft`), `src/ui/game/wishes.ts` |

## Klang

Erzeugt im Browser, ohne Tondateien. Die Laute sind Daten; die Stimme ergibt sich aus Größe, Charakter und Startwert. Fünf Klangbilder standen in der Werkbank zum Vergleich (Reiter „Klang“), dazu drei Tonlagen. **Entschieden ist „Rein“** (Philipp, 2026-12-15): Nur dort war die doppelt klingende Tonspur ganz weg. Die übrigen bleiben zum Vergleich in der Werkbank.

| Klangbild | Idee |
| --- | --- |
| Weich | gedämpftes Dreieck mit tiefer Oktave und Vokalfärbung |
| Rein | fast reiner Ton, wie eine Okarina |
| Gelee | jede Silbe schwappt von unten an und wabbelt in der Lautstärke |
| Gezupft | angeschlagen wie eine Kalimba, klingt aus statt zu singen |
| Stimme | obertonreicher, kräftige Vokalfärbung, näher an einer Stimme |

Was Philipp bisher gesagt hat: nicht piepsig, nicht grell, kein MIDI-Gepiepe, keine doppelt klingenden oder roboterhaften Töne. Technische Lehren stehen in `docs/stand.md`.

**Arbeitsweise:** Claude kann Klang nicht hören. Klang-Änderungen werden erst lokal angehört und dann gepusht; angeboten werden Varianten zum Vergleich. Vorher misst Claude: Jeder neue Klang wird ohne Lautsprecher gerendert (`OfflineAudioContext` mit `createChain`) und mit abgenommenen Lauten verglichen – Pegel, Schwerpunkt des Spektrums, Anteil über 1,5 kHz. Richtwerte der abgenommenen Stimme: Schwerpunkt 470 bis 700 Hz, nichts über 1,5 kHz; Geräusche wie Klopfen und Tropfen: Spitze um −11 dB, Schwerpunkt 200 bis 450 Hz.

**Fertig gemacht in M4.1 (2026-12-20, CQ und CR):**

- **Wer eine Stimme hat:** nur ein Mochipo, das zu sehen ist. Das Ei klopft und knackt; nach dem Abschied und im Versteck schweigt die Stimmung. Ein verdeckter Tab bleibt ganz still: Dort beginnt kein Laut und keine Musik.
- **Nie zwei Laute zugleich:** Der zweite entfällt ganz. Bei der Rückkehr geht deshalb die Begrüßung vor, die Stimmung wechselt dann leise. Im Schlaf kann das Schnarchen das Murmeln der Begrüßung noch verdecken.
- **Rufe:** Ruft eine Blase neu, meldet sich Mochipo selbst – Hunger „hm-hm“, Müdigkeit Gähnen, Laune ein fragendes „mh-hm?“ (`ask`), Schmutz ein fallendes „eh-ööh“ (`ugh`), die beiden neuen in je zwei Fassungen im Wechsel. Die Bedienung selbst bleibt stumm, es gibt keine Tastentöne.
- **Abwechslung:** Kichern, „hm-hm“, „mh“ und Gurren haben je drei Fassungen; nie erklingt zweimal hintereinander dieselbe.
- **Abschied:** Das Wiegenlied vom Schlüpfen kehrt leise und halb so schnell wieder und kommt auf seinem ersten Ton an (`farewell` in `music.ts`).
- **Dinge der Welt:** der Klick des Lichtschalters (nur, wenn das Licht wirklich wechselt), der Gummiball am Boden (je härter, desto lauter) und ein Wischen beim Rubbeln. Kein Regen: Rauschen wird leicht grell.

## Hintergründe

Drei Szenen als Vektorbilder im Stil der Wiese aus Testrender 04: flach, pastellig, ohne Schrift. Jedes Bild ist 4,4 × 2,4 Szenen-Einheiten groß (eine Einheit = Breite eines Handys im Hochformat) und wird so gelegt, dass Mochipo auf dem Boden steht: 0,16 Einheiten vor der Kante zwischen Wand und Boden, also auf dem Teppich oder der Lichtung, nicht auf der Fußleiste. Auf dem Handy sieht man die mittlere Spalte, auf dem Desktop einen breiteren Ausschnitt (bei 16:9 rund 70 % der Bildbreite; Pflanze und Spielzeug am Rand liegen dann außerhalb).

- **Zimmer** (Standard): cremefarbene Wand, Fenster, Regal, Bild, Hängelampe, Holzboden mit Teppich.
- **Wiese** (Spielen): Himmel, Sonne, Wolken, blasse Hügel, Blumen.
- **Nacht** (Schlaf): dasselbe Zimmer im Dunkeln, Mond und Sterne im Fenster, Nachtlicht im Regal.

**Gebaut in M2.4 (2026-12-17):** vier Orte statt drei Szenen, Zimmer, Küche, Bad und Wiese, je mit und ohne Licht (`room`, `kitchen`, `bath`, `meadow` und ihre Fassungen `-dark`); die Nacht ist das dunkle Zimmer. Ersetzt werden die Zeichnungen in M3.7.

**Überarbeitet in M3.20 (2026-12-19, CH):** Die Bilder schreibt jetzt `npm run backdrops` (`tools/backdrops.ts`), nicht mehr die Hand. Bild `docs/bilder/hintergruende-m3.20.png`.

- **Eine Farbwelt:** Die Fassung ohne Licht leitet sich aus der hellen ab (dunkel und bläulich). Nur was selbst leuchtet, behält seine Farbe: Mond, Sterne, Nachtlicht, Lämpchen.
- **Kontur wie bei Mochipo:** Dinge im Bild haben eine runde Kontur in Mochipos Blau, gemischt mit ihrer eigenen Farbe, damit sie hinter der Figur zurücktreten. Wand mit leichtem Verlauf und hellem Fleck hinter Mochipo, weicher Schatten an der Bodenkante.
- **Erkennungszeichen in der Mitte (CG2):** Auf dem Handy sieht man nur die mittlere Spalte (x 170–270 von 440). Dort steht über Mochipos Kopf, was den Ort ausmacht: im Zimmer das Bild, in der Küche ein Wandregal mit Gläsern und Teekanne, im Bad ein runder Spiegel mit Handtuch, auf der Wiese Sonne oder Mond. Der Rest (Fenster, Herd, Kühlschrank, Waschbecken, Wanne) liegt seitlich für den Desktop. Auf dem Desktop beginnt das Bild oben erst bei y 56, deshalb liegt nichts Wichtiges darüber.
- **Licht im Dunkeln (CG3):** Jeder dunkle Ort hat ein sanftes Licht hinter Mochipo, als weichen Schein: im Zimmer Mondlicht vom Fenster, in der Küche das Lämpchen unter dem Regal, im Bad ein Nachtlicht in der Steckdose, auf der Wiese der Mond. Das harte Viereck aus Mondschein ist weg.
- **Ruhiger:** Bad-Matte rund und flauschig statt einer lila Bank, Bad-Boden ohne Fluchtlinien, Küchenboden als großes Schachbrett in zwei nahen Tönen.
- **Großer Moment:** Die Gegenstände auf der Bühne dimmen mit dem Raum (Bühne `setDimmed`), Mochipo, Splitter und Schale bleiben hell.

Zwei Lehren aus dem Durchstich sind eingearbeitet:

- Das Gelee wirkt vor Dunklem trüb. In der Nacht fällt deshalb Mondlicht in Fensterform auf die Wand hinter Mochipo: Der Raum ist dunkel, die Fläche direkt hinter der Figur hell.
- Kräftige Farben hinter der Figur mischen sich mit ihrer Farbe (rosa vor sattem Grün wurde gräulich). Direkt hinter der Figur liegt deshalb immer eine helle, wenig gesättigte Fläche: Wand, Himmel oder blasse Hügel.

~~Offen: Im Hochformat ist vom Zimmer wenig zu sehen.~~ Gelöst mit CG2 (M3.20): Jeder Ort hat sein Erkennungszeichen in der mittleren Spalte.

## Gestaltung der Bedienung (M3.20, CL)

Seit 2026-12-19 eine Sprache für alles, was über der Szene liegt. Die Werte stehen als Variablen in `.shell` in `src/ui/app.css`; neue Bedienung nimmt sie, statt eigene Farben und Radien zu erfinden.

- **Tinte** `--ink` (dunkles Blau wie Mochipos Umriss) für Schrift, Symbole und Konturen. **Papier** `--paper` für halb durchsichtige Flächen über der Szene.
- **Gelee-Knopf** `.round`: rund, Kontur 3 px in Tinte, Glanz oben links (`--gloss`), Farbe je Bereich über `data-tone` (`pink` Status, `yellow` Album, `lilac` Einstellungen, `mint` zurück ins Zimmer, `cyan` Urlaub; ohne Angabe ein helles Blau). So sehen die Knöpfe aus wie die Bedürfnis-Blasen.
- **Karte** (Status, Album, Einstellungen, Erinnerungskarte): deckend warm (`--card`), Kontur `--card-line`, Radius `--card-radius`, weicher Schatten `--card-shadow`.
- **Mulde** `--well`: eine ruhige, leicht getönte Fläche je Zeile in der Karte, Radius `--well-radius`.
- **Kachel** `.tile` (und `.setting-tile`): ein Symbol auf einem kleinen Stück Gelee in der Farbe des Bereichs (`--tile`), mit Glanz und weicher Kontur.
- **Schalter, Regler und Knopf mit Text** in den Einstellungen (2026-12-19, Philipp): ebenfalls Gelee in der Farbe der Zeile. Der Schalter ist aus eine leere Rinne mit Schatten innen und an mit Gelee samt Schein gefüllt; sein Knopf ist ein heller Tropfen mit Lichtpunkt, der beim Drücken nachgibt. Der Lautstärke-Regler hat dieselbe Rinne, nur der gefüllte Teil glänzt. „Installieren“ ist eine Gelee-Pille (`.setting-action`) mit Schrift in Tinte und dem Lichtpunkt fest in der linken Rundung.
- **Farben der Bereiche** `--tone-pink`, `--tone-yellow`, `--tone-orange`, `--tone-cyan`, `--tone-lilac`, `--tone-mint`, `--tone-plain`: dieselben wie die Bedürfnis-Blasen.
- **Status** (CI): Weg der Blättchen, die aktuelle Stufe groß mit einem Ring, der sich bis zur nächsten füllt; Alter, Gewicht und Erziehung als Kachel und Wert in einer Mulde. Beim Gewicht steht Mochipo selbst (sein Vorschaubild) auf der Skala mit dem grünen Bereich „gut“ in der Mitte, schmaler oder breiter je nach Gewicht. Erziehung als vier Sternchen, ab der Schwelle der Geheimform Stern leuchten sie.
- **Fotoalbum** „Bisherige Gefährten“ (CK4): Reiter mit Symbol und Fortschritt (Erinnerungen, Baby, Kind, Jugend, Erwachsen, Geheim), darunter eine Seite mit kleinen, leicht schief eingeklebten Fotos; ungesehene als Silhouette in einem gestrichelten Rahmen.
- **Schrift** (Schritt 4, CL): Nunito, rund und gut lesbar, als eigene Datei `public/fonts/nunito-latin.woff2` (38 KB, nur lateinische Zeichen samt Umlauten, eine Datei für alle Stärken), Lizenz OFL 1.1 daneben (`nunito-OFL.txt`). Grundstärke 520, weil die normale Stärke zart ist. Nicht vorgeladen (Safari lud sie sonst doppelt), im Service Worker Teil der App; die Content-Security-Policy erlaubt dafür `font-src 'self'`.
- **Bedürfnis-Blasen** (CK3): Der Pegel (`--level`) hat eine wellige Oberfläche, die leicht schwappt (bei „Bewegung reduzieren“ still); gerechnet in Container-Einheiten, weil Prozente in `mask-position` sich auf den Restplatz beziehen. Die Laune zeigt ein kleines Mochipo mit Blättchen und Lächeln.
- **Desktop** (CK6): Ab 900 px Breite im Querformat stehen die Knöpfe oben in den Ecken des Fensters, 64 statt 52 px groß.
- **Texte über Mochipo** (CK7): Der Name einer neuen Form und die Zeile nach der Begrüßung stehen in einer Sprechblase mit Spitze nach unten; Zähler und Hinweise der Spiele sind Schildchen in derselben Kartensprache.
- **Einmaliger Hinweis aufs Installieren** (CO, 2026-12-20; Bild `docs/bilder/installationshinweis-p4.png`): eine Karte unten wie die Erinnerungskarte, kommt sanft von unten und nur in einem ruhigen Augenblick (im Zimmer, kein Screen darüber, kein Spiel, kein großer Moment, Mochipo reagiert gerade nicht; drei Sekunden lang, also nach der Begrüßung). Fehlt die Ruhe später, tritt sie zurück und kommt danach wieder. Überschrift „Mochipo als App“, ein Satz zum Grund (auf dem iPhone ohne „Safari“ und ohne Versprechen: „Im Browser kann dein Spielstand nach einer Woche ohne Besuch verloren gehen“), darunter die Antwort. Auf iPhone und iPad der Weg in einer Zeile mit den Zeichen aus Safari („Teilen“ → „Zum Home-Bildschirm“) und nur „Im Browser spielen“; wer schon ein Album hat, liest dazu, dass es im Browser bleibt. Auf Android „Installieren“ als dunkle Pille neben „Im Browser spielen“. So knapp, dass das Ei darüber zu sehen bleibt; in niedrigen Fenstern noch knapper. Im Zeitraffer lassen sich beide Karten unter „Moment zeigen“ ansehen.

## Größe der Figur

Vorläufig nimmt das Bild der Figur 72 % der Szenenbreite ein; der Körper der großen Form misst damit etwa die halbe Breite. Bei voller Breite wäre von der Umgebung nichts zu sehen (Philipp, 2026-12-15). Endgültig mit UI und UX.

## Muster anderer Haustier-Spiele (Recherche vom 2026-12-15)

Kein Vorbild zum Kopieren, sondern Überblick über das Genre. Hinter jeder Aussage steht in Klammern die Quelle; „Suchauszug“ heißt, dass nur der Auszug der Suchmaschine gelesen wurde, nicht die Seite. Die Recherche lief über eine Websuche; Claude hat die Quellen nicht einzeln nachgeprüft. Layout-Details vor einer Übernahme an Bildern gegenprüfen.

- **Aktionen:** Das Original zeigt sieben Aktionssymbole und ein Aufmerksamkeitssymbol (tamatalk.com). My Talking Tom 2 hat unten vier Bedürfnis-Symbole, die zugleich Anzeige und Weg zur Pflege sind (talkandroid.com, Stand 2018). Pou hat eine Leiste unten für die Bereiche und Gegenstände am Rand, die man zur Figur zieht (commonsensemedia.org, appamped.com).
- **Status:** Herzen und Erziehungsbalken auf einem eigenen Bildschirm im Original (tamatalk.com), Symbole mit Füllstand bei Tom (talkandroid.com), Bedürfnisse direkt über dem Kopf der Figur bei Adopt Me (playadopt.me). Nintendogs zeigt Wörter wie „Famished“, das setzt Lesen voraus (en.wikipedia.org/wiki/Nintendogs).
- **Räume:** mehrere Räume je Bedürfnis bei Pou (appamped.com) und Tom (talkandroid.com), eine einzige, umbaubare Szene bei Neko Atsume (en.wikipedia.org/wiki/Neko_Atsume).
- **Rufe:** Ton und leuchtendes Symbol im Original (en.wikipedia.org/wiki/Tamagotchi). Kritik an klagenden Pieptönen beim Tamagotchi Pix (engadget.com) und an sehr vielen Benachrichtigungen bei My Tamagotchi Forever (digitaltrends.com). Bitzee pausiert ohne Nachteil, solange es zu ist (elternguide.online).
- **Abschied:** in Japan Geist und Grabstein, in englischen Fassungen ein Engel (en.wikipedia.org/wiki/Tamagotchi); Digimon kehren in ihre Welt zurück (en.wikipedia.org/wiki/Digital_Monster_(virtual_pet)); Bitzee läuft weg und lässt sich zurücklocken (elternguide.online); Tamagotchi Paradise kennt ein friedliches Ende mit leuchtendem Stern (tamagotchi-official.com).
- **Stolperfallen:** Werbung (commonsensemedia.org zu My Talking Tom 2, Suchauszug), künstlicher Zeitdruck durch Kontrollen alle 20 bis 30 Minuten (screenwiseapp.com, aus zweiter Hand), unzuverlässige Gesten beim Pix (engadget.com), überladene Bildschirme und Elemente, die tippbar aussehen und es nicht sind (Design-Kritiken auf ixd.prattsi.org zu Neko Atsume und Finch).
- **Kinder:** Tippflächen mindestens 2 × 2 cm, großzügige Ziehziele, Tippen und Ziehen beide anbieten (nngroup.com); keine reinen Textknöpfe, Navigation immer sichtbar, Rückmeldung mit Ton und Bild (developers.google.com).
- **Querformat und Desktop:** kein belegtes Beispiel eines Pflegespiels im Querformat gefunden.
- **Größe der Figur:** keine belegten Zahlen gefunden. Die Annahme „ein Drittel bis die Hälfte der Breite“ ist eine Einschätzung, keine Quelle.

Quellen: en.wikipedia.org/wiki/Tamagotchi · tamatalk.com/threads/a-introduction-to-the-original-tamagotchi.177784 · talkandroid.com/4687-how-to-play-my-talking-tom-2-walkthrough-tips-hints · commonsensemedia.org/app-reviews/pou · appamped.com/pou-game-cheats-tips-tricks-and-strategy-guide · playadopt.me/news/pet-needs-revamp · en.wikipedia.org/wiki/Nintendogs · en.wikipedia.org/wiki/Neko_Atsume · en.wikipedia.org/wiki/Digital_Monster_(virtual_pet) · elternguide.online/en/bitzee-a-digital-pet-for-my-child · engadget.com/tamagotchi-pix-hands-on-133027822.html · digitaltrends.com/mobile/app-attack-my-tamagotchi-forever · tamagotchi-official.com/us/news/01_1496 · screenwiseapp.com/media/my-tamagotchi-forever-game · ixd.prattsi.org/2025/09/design-critique-kitty-collector · ixd.prattsi.org/2026/02/design-critique-finch-self-care-pet-ios-app · nngroup.com/articles/children-ux-physical-development · developers.google.com/building-for-kids/designing-engaging-apps

## UI und UX: drei Vorschläge zum Vergleich

**Entschieden (Philipp, 2026-12-15): B, ergänzt um C.** Ausdrücklich vorläufig – zeigt sich, dass die vier Blasen unnötig sind oder anders besser wirken, wird das nachträglich geändert. Gebaut waren Hauptbildschirm und Status als klickbarer Entwurf (siehe unten); die Abläufe für Schlüpfen, Entwicklung und Abschied sind seit M2.7 in der Szene gebaut.

| | A · Leiste unten | B · Bedürfnis-Blasen | C · Alles zum Anfassen |
| --- | --- | --- | --- |
| Prinzip | eine Szene, unten sechs bis sieben runde Symbole für die Aktionen | unten vier große Blasen (Hunger, Laune, Sauberkeit, Schlaf), die zugleich Füllstand zeigen und die passende Pflege öffnen | kaum Symbole: Napf, Schwamm, Lichtschalter, Ball und Arznei stehen in der Szene |
| Status | kleine Symbole oben, Einzelheiten auf eigenem Bildschirm | steckt in den Blasen | Mochipo zeigt es selbst, bei Bedarf eine Gedankenblase über dem Kopf |
| Stärke | vertraut, alles sofort erreichbar | wenig auf dem Bildschirm, ohne Lesen klar, Status immer sichtbar | am lebendigsten, nutzt das Anfassen des Gelees |
| Schwäche | viele kleine Symbole, Status getrennt von der Aktion | Erziehen und Medizin brauchen einen eigenen Platz | schwerer zu entdecken, Ziehen ist für kleine Kinder schwierig, mehr Grafik |

### Klickbarer Entwurf des Hauptbildschirms

War in der Werkbank über den Knopf „Spiel“ zu sehen, seit M1.12 (2026-12-16) mit dem echten Spielkern. **Am 2026-12-17 entfernt:** Das echte Spiel unter `/?zeitraffer` ersetzt ihn. Die Punkte unten beschreiben den Entwurf, nicht das heutige Spiel.

- **Vier Blasen unten:** Hunger, Laune, Sauberkeit, Schlaf. Der Füllstand steht wie Flüssigkeit in einer Glaskugel; ist eine fast leer, hüpft sie. Hunger öffnet die Wahl zwischen Mahlzeit und Snack, Laune spielt (die Szene wechselt kurz auf die Wiese), Sauberkeit räumt die Häufchen weg, Schlaf schaltet das Licht.
- **Anfassen in der Szene:** Mochipo selbst (Streicheln, Ziehen), die Stehlampe (Licht an und aus, die Szene wird zur Nacht), die Häufchen (Antippen räumt auf).
- **Nur im passenden Moment:** Quengelt Mochipo, erscheinen über ihm Schimpfen und Loben. Ist es krank, erscheint die Medizin. **Seit M3.15 (BA, BD):** Quengelt Mochipo, steht über ihm eine zackige, zitternde Gedankenblase mit dem, was es lieber möchte (Kuchen, sonst Ball), daneben ein rundes ✕. Tipp auf die Blase ist Nachgeben, das ✕ ist Nein. Nach einem Nein schmollt Mochipo kurz (Dampfwölkchen) und hält dann den Kopf schräg hin; Antippen lobt mit Sternen und eigenem Laut. Auch neben jedem freundlichen Wunsch steht das ✕ („nicht jetzt“, ohne Folgen).
- **Status:** das Herz oben links öffnet eine kleine Karte mit den vier Füllständen als Punkte, Alter und Gewicht. **Gebaut in M2.5 (2026-12-17) anders:** ohne die Füllstände (die stehen in den Blasen), dafür die Stufe als Weg aus Blättchen, Alter, Gewicht mit Waage und Erziehung; die Karte klappt unter dem Herz auf und dunkelt nichts ab. Bild: `docs/bilder/status-m2.5.png`.
- **Grenze zwischen Zustand und Ausdruck:** Der Kern kennt keine Animationen, Stimmungen oder Laute. `src/scene/expression.ts` übersetzt den Zustand des Kerns in eine Stimmung (`moodFor()`, Regeln in `MOOD_RULES`) und das Ergebnis einer Aktion in eine Reaktion.

Zur Zielgruppe (Philipp, 2026-12-15): Gedacht ist das Spiel für Spieler ab etwa acht Jahren, die lesen können; es soll trotzdem ohne Lesen funktionieren. Die Empfehlung von 2 × 2 cm je Tippfläche gilt für Kleinkinder und ist damit kein Muss.

Beobachtungen aus dem Bau: Die Blasen messen höchstens 84 px (bei 384 px Bildschirmbreite rund 82 px, bei 320 px rund 66 px), auf einem großen Handy also rund 1,6 cm – etwas unter den 2 cm, die für kleine Kinder empfohlen werden; vier Blasen mit 2 cm passen nicht nebeneinander. Ändert eine Aktion die Stimmung, erklingt nur der Laut der Reaktion, nicht zusätzlich der Laut der Stimmung; ein Stimmungswechsel wartet, bis eine laufende Reaktion vorbei ist. Ein Ball als Symbol für die Laune sah dem Schimpfen-Symbol zu ähnlich; jetzt steht dort ein lachendes Gesicht.

Claudes Empfehlung war: B als Gerüst, ergänzt um das Anfassen aus C. Daraus ist die folgende Verfeinerung geworden.

### Pflege am Ort (entschieden am 2026-12-15)

Philipps Einwand zum klickbaren Entwurf: Viermal eine Blase antippen, damit Mochipo zufrieden ist, ist langweilig. Deshalb:

- **Die Blasen zeigen und führen.** Jede Blase zeigt ihren Füllstand und wechselt beim Antippen an den passenden Ort. Sie löst die Pflege nicht selbst aus.
- **Gehandelt wird am Ort, mit der Hand:**

| Blase | Ort | Handgriff |
| --- | --- | --- |
| Hunger | Küche | Mahlzeit oder Snack zum Mund ziehen; der Mund geht auf, wenn das Futter nah kommt |
| Laune | Wiese | Blütenbaum antippen: „Blüten fangen“, Mochipo ziehen oder links und rechts tippen; wer gewinnt, bekommt mehr und schnellere Blüten, der Rekord je Mochipo steht unter dem Zähler. Daneben der Ball zum Werfen (kleine Belohnung); seit M2.15 auch „Verstecken“ |
| Sauberkeit | Bad | mit dem Schwamm über Mochipo rubbeln, Schaum entsteht; Häufchen antippen. Gebaut: Häufchen liegen im Zimmer, im Bad wäscht man seit M2.15 Flecken ab; die Blase führt zuerst zu den Häufchen |
| Schlaf | Schlafplatz (gebaut: das Zimmer) | das Licht an der Lampe ausmachen |

- **Kurz bleiben:** ein Handgriff je Pflege, rund zehn Sekunden. Wer dreimal am Tag schaut, soll nicht jedes Mal Minuten brauchen.
- **Für kleine Kinder:** Antippen bewirkt dasselbe wie Ziehen – das Futter fliegt dann von selbst zum Mund.
- **Überall möglich:** Streicheln und Ziehen an Mochipo. Schimpfen und Loben erscheinen im passenden Moment bei Mochipo, Medizin bei Krankheit.
- **Erweiterbar:** Jeder Ort ist ein Eintrag aus Hintergrund, Gegenständen und Handgriff.

Der klickbare Entwurf oben zeigt noch den Stand davor (Blase antippen löst die Pflege aus). Er bleibt als Skizze von Blasen, Status und Momenten gültig; die Pflege am Ort wird mit dem echten Kern in Phase 2 gebaut (M2.4).

**Gebaut in M2.4 (2026-12-17):** Zimmer, Küche, Bad und Wiese, jeder Ort mit und ohne Licht (Philipp: „Wir brauchen jedes Zimmer dann halt auch in der Variante mit Licht und ohne Licht“). Erziehen ohne Knöpfe: Quengelt Mochipo, zeigt eine Gedankenblase einen Wunsch – wegwischen heißt Nein und ist Schimpfen; im stolzen Moment strahlt Mochipo, Streicheln ist dann Loben. Medizin erscheint bei Krankheit an jedem Ort und wird wie Futter zum Mund gezogen. Mochipo reagiert am Kopf, am Bauch und an der Seite verschieden. Die Gegenstände liegen auf der Bühne und kommen aus Blender: Sie fallen, prallen auf, rollen und werfen einen Schatten; ein geworfener Ball prallt von Mochipo ab (Philipp: „fühlt sich eher so an, als würde man nur nen div rumschieben“ – deshalb Physik statt verschobener Bilder). Einzelheiten und Platzhalter: `src/ui/README.md`, `docs/stand.md` (J).

## Abläufe (Entwurf, beschrieben statt gebaut)

Gemeinsamer Grundsatz (entschieden am 2026-12-15): **Besondere Momente warten auf den Besuch.** Schlüpfen, Entwicklung, Reifeform und Abschied laufen erst ab, wenn die App offen ist – niemand verpasst sie, passend zu „ohne Besuch passiert wenig“. Der Kern rechnet den Zeitpunkt aus, die Szene spielt den Moment beim nächsten Öffnen.

**Schlüpfen**

1. ~~Davor, vor allem auf dem iPhone: der Hinweis, die App zuerst auf den Home-Bildschirm zu legen~~ – entfällt (Philipp, 2026-12-17, M2.9): Die Installation ist freiwillig und steht nur in den Einstellungen, als Bildfolge fast ohne Text. **Seit 2026-12-20 (CO) doch, einmalig:** eine knappe Karte unten auf dem Hauptbildschirm, das Ei bleibt darüber zu sehen (siehe „Gestaltung der Bedienung“).
2. Das Ei liegt auf dem Teppich. **Seit M3.19 (CA, CB):** Es atmet nicht, es kippelt ab und zu auf seiner Standfläche, mit jedem Riss öfter und kräftiger. Das Baby darin schläft (Augen zu). Antippen lässt das Ei weg von der Hand kippeln, es klopft leise, und das Baby schaut kurz heraus. Nach einigen Tipps oder nach der Schlüpfzeit zeigen sich Risse; jeder neue kommt mit einem Ruck, zwei, drei Splittern, die am Ei herabrieseln, und einem Knacken. Ab dem zweiten Riss ist das Baby wach und drückt ab und zu gegen die Schale (gestreckt, `> <`), das Ei kippelt dabei. Einen Hinweis-Finger gibt es nicht (Philipp: „Da kommt man auch ohne Hilfe von selbst drauf“). Übersicht: `docs/bilder/ei-m3.19.png`.
3. **Seit M3.19 groß (CC3, rund acht bis zehn Sekunden):** Der Raum dimmt. Das Ei rüttelt immer heftiger, Splitter rieseln, Licht dringt durch die Risse (es pulsiert langsam, es flackert nicht), ein Klangteppich steigt. Einen Moment ist es still, das Ei leuchtet hell. Dann springt die Schale mit großem Schein und goldenen Funken auf, die Hälften fliegen auseinander, ein voller Akkord, das Licht im Raum kommt zurück. Das Baby hält die Augen noch zu, blinzelt, schaut nach links und rechts, freut sich mit seinem ersten Laut und Herzchen, dazu eine kleine Willkommensmelodie. Will das Baby gleich schlafen (abends), bleibt das Licht bis zum Ende der Freude an.
4. ~~Namen vergeben~~ – entfällt (Philipp, 2026-12-17): Mochipo heißt Mochipo, wie Tamagotchi; so prägt sich auch der Name der App ein.
5. Danach kurz zeigen, wofür die Blasen da sind: Die Hunger-Blase hüpft, ein Tipp führt in die Küche.

**Entwicklung**

Seit M3.19 groß (CC, rund 12 bis 15 Sekunden samt Freude), ein besonderer Moment, auf den man viele Tage hingearbeitet hat. Er läuft von selbst ab, ohne Knopf zum Überspringen.

0. **Vorboten (CC1):** In den letzten sechs Stunden vor einer neuen Form schimmert das Blättchen im Takt, ab und zu funkelt es, oder Mochipo zappelt. Wer es sieht, weiß: Bald passiert etwas. Nicht vor der Reifeform (sie ist an Bedingungen geknüpft) und nicht vor dem Altwerden.
1. **Ankündigung (3 s):** Der Raum dimmt, eine leise Musik setzt ein. Mochipo hält inne, leuchtet von innen und schaut hinauf, goldene Lichtpünktchen ziehen nacheinander zu ihm heran.
2. **Aufbau (5 s):** Mochipo wird zur hellen Silhouette und wabbelt immer schneller, die Pünktchen kreisen immer enger und schneller um es herum (auch hinter ihm vorbei), die Musik steigt von C über F nach G und wird dichter.
3. **Höhepunkt:** großer Schein, die Pünktchen stieben als Funkenregen auseinander, ein voller Akkord mit Glöckchen. Die Figur wechselt, das Licht im Raum kommt zurück.
4. **Enthüllung:** Die Farbe kehrt zurück, die neue Form macht einen Freudenhüpfer mit Herzchen, ihr Name erscheint größer als andere Hinweise (Grund klein darunter), eine kurze Jubelmelodie. In der Galerie wird die Silhouette aufgedeckt.

Die Reifeform (Erblühen) läuft genauso, mit rosa Pünktchen und Blüten statt Funken. Das Altwerden bleibt kurz und ruhig: kurz hell, eine leise, fallende Melodie, kein Jubel (CC5). Bei „Bewegung reduzieren“ kreisen halb so viele Pünktchen langsam, das Wabbeln ist schwächer, Blitze gibt es nie öfter als einmal.

**Musik (CC4):** erzeugt mit Web Audio im Klangbild „Rein“, eigene schlichte Tonfolgen in C-Dur (`src/scene/music.ts`). Drei Fassungen derselben Töne zum Anhören: Glocken (Glockenspiel über einem warmen Klangteppich), Spieluhr, Harfe. In der Werkbank unter „Klang“ (der erste Knopf je Fassung spielt einen ganzen Moment) und im Zeitraffer mit `?zeitraffer&klang=spieluhr` (oder `glocken`, `harfe`) unter „Moment zeigen“. Gewählt hat Philipp die **Spieluhr** (CF, 2026-12-18); die anderen bleiben zum Vergleich in der Werkbank.

Technisch ist das ein Wechsel zwischen zwei Figuren-Beschreibungen; der Ablauf steht als Daten in `src/scene/moments.ts`, die Bühne zeichnet ihn, die Regie dimmt den Raum.

**Abschied**

1. Der Senior wird über Tage ruhiger; am Ende schläft Mochipo friedlich ein.
2. Es wird zu einem kleinen Licht, das langsam nach oben schwebt. Kein Grab, nichts Gruseliges.
3. Eine Erinnerungskarte: Alter, Form, ein freundlicher Satz zur gemeinsamen Zeit.
4. „Neues Ei“ – erst nach einem Moment, nicht sofort als Knopf unter dem Abschied.

Stirbt Mochipo vorzeitig (Hunger, Krankheit), läuft derselbe Ablauf; die Karte nennt die Ursache in freundlichen Worten.

**Kunststücke üben (M2.17, gebaut am 2026-12-18)**

1. Ab der Kind-Stufe liegt im Zimmer hinten links eine Turnmatte (Faltmatte aus drei himmelblauen Polstern, aus Blender, `mat`). Ein Tipp darauf startet die Übung; Mochipo hüpft hin.
2. Drei Versuche. Jedes Mal holt Mochipo Schwung und sinkt langsam tief ein (`charge`). Ein Ring um Mochipo zieht sich zusammen und leuchtet gelb, wenn der richtige Moment da ist (0,9 bis 1,6 s, `BALANCE.tricks.moment`). Tippen irgendwo oder die Leertaste hilft.
3. Getroffen: Das Kunststück gelingt so gut, wie Mochipo es schon kann – am ersten Tag wackelig, am zweiten fast, am dritten sitzt es. Mochipo freut sich auf jeder Stufe; wie wackelig es war, zeigen nur Bewegung und Laut (Philipp, 2026-12-18: Spiralaugen nach einem Treffer sähen aus wie ein Fehler). Verpasst: Mochipo plumpst kichernd zur Seite (`flop`). Oben zählen drei Punkte mit (grün getroffen, grau verpasst).
4. Ab zwei Treffern zählt die Übung für heute: eine Zeile „Purzelbaum: 1 von 3 Tagen geübt“, nach dem dritten Tag „Purzelbaum gelernt!“ mit Herzen. Sonst „Fast geschafft! Gleich noch mal?“. Danach geht Üben weiter, nur zum Spaß.
5. Gelernte Kunststücke zeigt Mochipo manchmal von sich aus, wenn man es in Ruhe lässt, und sie stehen auf der Erinnerungskarte („Es konnte Purzelbaum und Pfannkuchen.“).

Erste drei Kunststücke, passend zum Gelee-Körper: Purzelbaum (dreht sich einmal um sich selbst, neuer Kanal `spin` der Verformung), Pfannkuchen (ganz platt, dann ploppt es hoch), Sternsprung (hoch hinaus, aufgeplustert, mit Funkeln; ab der Jugend).

**Kleine Ereignisse (M2.17 Schritt 2, gebaut am 2026-12-18)**

Je Besuch nach einer Pause (ab 30 Minuten, wenn Mochipo begrüßt) kommt im Zimmer kurz nach der Begrüßung ein kleines Ereignis; wer gleich weiterläuft, bekommt es, sobald er wieder im Zimmer ist. Selten (25 %) kommt nach zwei Minuten ein zweites, dann auch an anderen Orten. Nie zweimal hintereinander dasselbe, auch nicht über einen Neustart der App. Ohne Antippen geht jedes nach 25 s von selbst. Alles aus Blender, Bild `docs/bilder/ereignisse-m2.17.png`.

- **Vogel (Zimmer):** fliegt von rechts herein und setzt sich auf den Lampenschirm (blau, gelb oder rosa), Mochipo guckt. Antippen: Er zwitschert, Mochipo winkt mit einem Hüpfer, der Vogel fliegt nach links davon.
- **Schmetterling (überall):** flattert um Mochipos Kopf (zitronengelb oder flieder). Antippen: Er setzt sich auf Mochipos Blättchen, Herzen, dann fliegt er weiter. Er darf mit an einen anderen Ort.
- **Traum (Zimmer, nach der Nacht):** Nach der Zeile zum Schlaf schwebt eine fliederfarbene Traumblase mit einem Bild (Ball, Blüte, Cupcake, Herz) über Mochipo. Antippen: Sie platzt, Mochipo kichert verschlafen.
- **Schnee (Wiese, Dezember bis Februar):** Beim ersten Gang auf die Wiese je Besuch rieseln 20 s lang Flocken; landet eine auf Mochipo, staunt es mit Funkeln.

Technisch: Vogel und Schmetterling sind eine neue Art von Gegenständen der Bühne (`flyer` in `src/scene/props.ts`), die ohne Schwerkraft schweben und im Bogen fliegen (`stage.flyProp`), mit eigenem Bild im Flug und Flügelschlag. Flocken sind Blüten mit anderem Bild.

**Kein „fertig“ bei vollen Blasen (M2.17 Schritt 3, AO4, gebaut am 2026-12-18 zum Ansehen)**

- Solange heute für das Kunststück, das gerade dran ist, noch eine Übung zählt, funkeln zwei kleine gelbe Sterne über der Turnmatte. Nach der Übung hören sie auf.
- Einmal am Tag fragt Mochipo von sich aus mit einem Wunsch „üben?“ (Gedankenblase mit der Matte); antippen startet die Übung.
- Nach der Begrüßung zeigt Mochipo jedes zweite Mal ein gelerntes Kunststück (`greetChance`), bevor das Ereignis kommt.
- Keine fünfte Blase. Philipp entscheidet, wenn er es gesehen hat.

## Layout auf dem Desktop und im Querformat (Vorschlag)

- Die Szene füllt die ganze Fläche; auf breiten Bildschirmen sieht man mehr vom Raum (Fenster, Regal) statt eines Rahmens.
- Figur und Bedienung behalten ihre Größe relativ zur Szenen-Einheit (so breit wie ein Handy im Hochformat). Die Blasen stehen unten in einer mittleren Spalte dieser Breite.
- Karten (Status, Erinnerung) öffnen sich neben der Figur statt über ihr, wenn Platz ist.
- Kein Kasten im Hochformat auf dem Desktop (Philipp, 2026-12-16): Spiele und Momente (Schlüpfen, Entwicklung, Abschied) haben seit M2.6 und M2.7 keinen eigenen Screen, sie laufen in der Szene über die ganze Fläche. „Bisherige Gefährten“ und Einstellungen sind ein Overlay: eine Karte über dem Hauptbildschirm, der dahinter sichtbar bleibt. Der Status klappt seit M2.5 schmal unter dem Herz auf und steht auf breiten Bildschirmen neben der Figur.
- Im Querformat auf dem Handy ist die Fläche niedrig: Die Blasen wandern an den rechten Rand, senkrecht untereinander.

Die Werkbank verhält sich in den ersten beiden Punkten schon so. Das passt zu Philipps Tendenz, den gegebenen Platz zu nutzen; entschieden wird mit der Abnahme von M0.6.

## Liste der Animationen und Ausdrücke für Version 1

Alles sind Kombinationen aus dem Baukasten (Haltung, Augen, Mund, Effekte, Laut). „Entwurf“ heißt: in der Werkbank vorhanden. „fehlt“ heißt: noch zu gestalten (M3.16). „gebaut“ heißt: im Spiel, oft als Platzhalter.

| Gruppe | Ausdruck | Stand |
| --- | --- | --- |
| Stimmung | zufrieden, fröhlich, verliebt, verlegen, erleichtert, gerührt, traurig, hungrig, müde, schläft, quengelig, krank | Entwurf |
| Stimmung | bettelnd beim Quengeln um Naschen und Aufbleiben (große, feuchte Augen), quengelig trotzig bei Baden und Medizin (> <) | gebaut (M3.17) |
| Stimmung | kritisch (sehr blass, kaum Bewegung) | gebaut (M3.16, BN); Schweißtropfen seit M3.20 |
| Stimmung | stolz (der Moment, in dem Loben zählt): hält den Kopf hin (`offer`), seit M3.15 | Entwurf |
| Pflege | kauen, Mahlzeit verweigern | Entwurf |
| Pflege | Mund öffnet sich zum Futter, Happen wandert durchs Gelee | gebaut (M3.20): Der Bissen sinkt vom Mund nach unten und löst sich auf, gefärbt je Essen (`BITE` in `src/scene/stage.ts`) |
| Pflege | Schaumbad beim Rubbeln | gebaut (M2.15 f): Fleck für Fleck abwaschen, zum Schluss Seifenblasen und Freude (`FRESH`); seit M3.20 wachsen beim Rubbeln Schaumhäufchen auf Mochipo, sie wandern mit und zerplatzen beim Abspülen (`FOAM`) |
| Pflege | Medizin nehmen, gesund werden | fehlt (als Skizze: erleichtert mit Funkeln) |
| Erziehung | geschimpft, gelobt | Entwurf |
| Berührung | Antippen je Charakter (genießen, hüpfen, Herzen), Ziehen und Nachwabbeln, in die Hand lehnen | Entwurf |
| Spiel | hüpfen, jubeln | Entwurf |
| Spiel | enttäuscht nach verlorenem Spiel | gebaut (M2.6, Reaktion `lost`) |
| Schlaf | einschlafen, aufwachen, gähnen | gebaut (M2.15 f): müde gähnen, Augen reiben, einnicken (`TIRED_ACTS`), ins Bett kuscheln (`TUCKED_IN`); aufwachen ohne eigene Reaktion: Die Stimmung wechselt, wenn das Licht angeht |
| Einfälle | spontan hüpfen, wackeln, zur Seite schauen | Entwurf |
| Begrüßung | beim Öffnen, je nach Abwesenheit und Charakter: freuen (drei Größen), matt freuen bei Hunger, Traurigkeit oder Krankheit, im Schlaf murmeln; kein Schmollen (2026-12-17) | gebaut aus dem Baukasten (M2.8), Platzhalter |
| Schlaf | im Schlaf angetippt: ein Auge halb auf, grummeln, weiterschlafen | gebaut (M2.8), „ein Auge auf“ seit M3.17 |
| Lebenszyklus | Ei wackelt, schlüpfen, Entwicklung, Reifeform, Abschied | Schlüpfen, Entwicklung, Reifeform, Altwerden und Abschied gebaut in der Szene (M2.7); Ei und große Momente seit M3.19 |
| Urlaub | Mochipo ruht im Urlaubs-Modus | gebaut (M2.10): Mochipo schläft; seit M3.20 unter einer Decke (CG6) |
| Etwas zu tun | Freude je Charakter mit Zurückschubsen, Wünsche, von sich aus hüpfen, allein mit dem Ball spielen, dösen, Lieblingsessen genießen, Fund | gebaut (M2.15), Platzhalter |

Augenzustände seit M3.17 (BT): offen, Lachen, zu, Spirale, groß-feucht (traurig, gerührt, geknickt, bettelnd) und zusammengekniffen (quengelig, verweigert, Anstrengung beim Turm, Seife beim Rubbeln). „Halb zu“ ist das Lid über offenen und feuchten Augen: Es deckt das Auge von oben ab, mit einem Strich in der Konturfarbe, stufenlos (müde, kritisch, Blinzeln, „ein Auge auf“). Die Glanzpunkte sind eine eigene Ebene und zittern bei feuchten Augen. Effekt-Elemente, die noch fehlen: Schaum, Schweißperle für „kritisch“, Fragezeichen, Note.
