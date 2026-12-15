# Grunddesign (Entwurf)

Ergebnis von M0.6. Bewusst ein Entwurf: Die Richtung soll stehen, bevor der Kern entsteht; ausgearbeitet wird in Phase 3. Alles hier lässt sich in der Werkbank ansehen und anhören: `npm run dev`, dann http://localhost:5173/?durchstich (oder https://mochipo.tavra.de/?durchstich für den gepushten Stand).

## Stand der Bausteine

| Baustein | Stand | Wo |
| --- | --- | --- |
| Ausdrucks-Baukasten (Haltung, Augen, Mund, Effekte) | für gut befunden | `src/spike/clips.ts`, `face.ts`, `effects.ts`, `moods.ts` |
| Charakter im Verhalten | für gut befunden | `src/spike/character.ts` |
| Zwei Formen durch dieselbe Pipeline | gebaut, Urteil zum Aussehen des Babys offen | `blender/durchstich.py`, `public/durchstich/figuren/` |
| Klang | Web Audio und Klangbild „Rein“ entschieden; Feinschliff später (M4.1) | `src/spike/sounds.ts`, `audio.ts` |
| Hintergründe | drei Szenen als Entwurf, für gut befunden | `public/durchstich/hintergruende/` |
| UI und UX | Richtung entschieden (B, ergänzt um C); Hauptbildschirm als klickbarer Entwurf gebaut, Abläufe offen | – |
| Liste der Animationen | offen | – |

## Klang

Erzeugt im Browser, ohne Tondateien. Die Laute sind Daten; die Stimme ergibt sich aus Größe, Charakter und Startwert. Fünf Klangbilder standen in der Werkbank zum Vergleich (Reiter „Klang“), dazu drei Tonlagen. **Entschieden ist „Rein“** (Philipp, 2026-12-15): Nur dort war die doppelt klingende Tonspur ganz weg. Die übrigen bleiben bis M2.3 zum Vergleich in der Werkbank.

| Klangbild | Idee |
| --- | --- |
| Weich | gedämpftes Dreieck mit tiefer Oktave und Vokalfärbung |
| Rein | fast reiner Ton, wie eine Okarina |
| Gelee | jede Silbe schwappt von unten an und wabbelt in der Lautstärke |
| Gezupft | angeschlagen wie eine Kalimba, klingt aus statt zu singen |
| Stimme | obertonreicher, kräftige Vokalfärbung, näher an einer Stimme |

Was Philipp bisher gesagt hat: nicht piepsig, nicht grell, kein MIDI-Gepiepe, keine doppelt klingenden oder roboterhaften Töne. Technische Lehren stehen in `docs/stand.md`.

**Arbeitsweise:** Claude kann Klang nicht hören. Klang-Änderungen werden erst lokal angehört und dann gepusht; angeboten werden Varianten zum Vergleich.

## Hintergründe

Drei Szenen als Vektorbilder im Stil der Wiese aus Testrender 04: flach, pastellig, ohne Schrift. Jedes Bild ist 4,4 × 2,4 Szenen-Einheiten groß (eine Einheit = Breite eines Handys im Hochformat) und wird so gelegt, dass sein Boden auf dem Boden der Figur liegt. Auf dem Handy sieht man die mittlere Spalte, auf dem Desktop den ganzen Raum.

- **Zimmer** (Standard): cremefarbene Wand, Fenster, Regal, Bild, Hängelampe, Holzboden mit Teppich.
- **Wiese** (Spielen): Himmel, Sonne, Wolken, blasse Hügel, Blumen.
- **Nacht** (Schlaf): dasselbe Zimmer im Dunkeln, Mond und Sterne im Fenster, Nachtlicht im Regal.

Zwei Lehren aus dem Durchstich sind eingearbeitet:

- Das Gelee wirkt vor Dunklem trüb. In der Nacht fällt deshalb Mondlicht in Fensterform auf die Wand hinter Mochipo: Der Raum ist dunkel, die Fläche direkt hinter der Figur hell.
- Kräftige Farben hinter der Figur mischen sich mit ihrer Farbe (rosa vor sattem Grün wurde gräulich). Direkt hinter der Figur liegt deshalb immer eine helle, wenig gesättigte Fläche: Wand, Himmel oder blasse Hügel.

Offen: Im Hochformat ist vom Zimmer wenig zu sehen (Bild, Lampe, Teppich). Was in der mittleren Spalte steht, entscheidet der UI-Entwurf.

## Größe der Figur

Vorläufig nimmt das Bild der Figur 72 % der Szenenbreite ein; der Körper der großen Form misst damit etwa die halbe Breite. Bei voller Breite wäre von der Umgebung nichts zu sehen (Philipp, 2026-12-15). Endgültig mit UI und UX.

## Muster anderer Haustier-Spiele (Recherche vom 2026-12-15)

Kein Vorbild zum Kopieren, sondern Überblick über das Genre. Belegt aus Quellen, soweit nicht anders vermerkt; Layout-Details vor einer Übernahme an Bildern gegenprüfen.

- **Aktionen:** Das Original zeigt sieben Aktionssymbole und ein Aufmerksamkeitssymbol. Neuere Apps bündeln stärker: bei My Talking Tom 2 vier Bedürfnis-Symbole unten, die zugleich Anzeige und Weg zur Pflege sind; bei Pou eine Leiste unten für die Bereiche und Gegenstände am Rand, die man zur Figur zieht.
- **Status:** Herzen und Balken auf einem eigenen Bildschirm (Original), Symbole mit Füllstand (Tom), Bedürfnisse direkt über dem Kopf der Figur (Adopt Me). Wörter als Status setzen Lesen voraus (Nintendogs).
- **Räume:** mehrere Räume je Bedürfnis (Pou, Tom) oder eine einzige, umbaubare Szene (Neko Atsume).
- **Rufe:** Ton und leuchtendes Symbol. Kritik gibt es an klagenden Pieptönen und an zu vielen Benachrichtigungen. Bitzee pausiert, solange es zu ist.
- **Abschied:** je nach Markt Geist oder Engel, Rückkehr in die eigene Welt, Weglaufen mit Zurücklocken, neuerdings ein friedliches Ende mit leuchtendem Stern.
- **Stolperfallen:** Werbung, künstlicher Zeitdruck, unzuverlässige Gesten, überladene Bildschirme, Elemente, die tippbar aussehen und es nicht sind.
- **Kinder:** Tippflächen mindestens 2 × 2 cm, großzügige Ziehziele, Tippen und Ziehen beide anbieten (Nielsen Norman Group); keine reinen Textknöpfe, Navigation immer sichtbar, Rückmeldung mit Ton und Bild (Google, „Designing engaging apps“ für Kinder).
- **Querformat und Desktop:** kaum Vorbilder gefunden.

Quellen: en.wikipedia.org/wiki/Tamagotchi · tamatalk.com/threads/a-introduction-to-the-original-tamagotchi.177784 · talkandroid.com/4687-how-to-play-my-talking-tom-2-walkthrough-tips-hints · commonsensemedia.org/app-reviews/pou · playadopt.me/news/pet-needs-revamp · en.wikipedia.org/wiki/Neko_Atsume · elternguide.online/en/bitzee-a-digital-pet-for-my-child · engadget.com/tamagotchi-pix-hands-on-133027822.html · tamagotchi-official.com/us/news/01_1496 · nngroup.com/articles/children-ux-physical-development · developers.google.com/building-for-kids/designing-engaging-apps

## UI und UX: drei Vorschläge zum Vergleich

**Entschieden (Philipp, 2026-12-15): B, ergänzt um C.** Ausdrücklich vorläufig – zeigt sich, dass die vier Blasen unnötig sind oder anders besser wirken, wird das nachträglich geändert. Gebaut ist davon noch nichts.

| | A · Leiste unten | B · Bedürfnis-Blasen | C · Alles zum Anfassen |
| --- | --- | --- | --- |
| Prinzip | eine Szene, unten sechs bis sieben runde Symbole für die Aktionen | unten vier große Blasen (Hunger, Laune, Sauberkeit, Schlaf), die zugleich Füllstand zeigen und die passende Pflege öffnen | kaum Symbole: Napf, Schwamm, Lichtschalter, Ball und Arznei stehen in der Szene |
| Status | kleine Symbole oben, Einzelheiten auf eigenem Bildschirm | steckt in den Blasen | Mochipo zeigt es selbst, bei Bedarf eine Gedankenblase über dem Kopf |
| Stärke | vertraut, alles sofort erreichbar | wenig auf dem Bildschirm, ohne Lesen klar, Status immer sichtbar | am lebendigsten, nutzt das Anfassen des Gelees |
| Schwäche | viele kleine Symbole, Status getrennt von der Aktion | Erziehen und Medizin brauchen einen eigenen Platz | schwerer zu entdecken, Ziehen ist für kleine Kinder schwierig, mehr Grafik |

### Klickbarer Entwurf des Hauptbildschirms

In der Werkbank über den Knopf „Spiel“ (`src/spike/Game.tsx`). Dahinter läuft eine Attrappe mit schnellem Zeitablauf (`src/spike/mock.ts`, ein Takt alle vier Sekunden) – nicht der Spielkern.

- **Vier Blasen unten:** Hunger, Laune, Sauberkeit, Schlaf. Der Füllstand steht wie Flüssigkeit in einer Glaskugel; ist eine fast leer, hüpft sie. Hunger öffnet die Wahl zwischen Mahlzeit und Snack, Laune spielt (die Szene wechselt kurz auf die Wiese), Sauberkeit räumt die Häufchen weg, Schlaf schaltet das Licht.
- **Anfassen in der Szene:** Mochipo selbst (Streicheln, Ziehen), die Stehlampe (Licht an und aus, die Szene wird zur Nacht), die Häufchen (Antippen räumt auf).
- **Nur im passenden Moment:** Quengelt Mochipo, erscheinen über ihm Schimpfen und Loben. Ist es krank, erscheint die Medizin.
- **Status:** das Herz oben links öffnet eine kleine Karte mit den vier Füllständen als Punkte, Alter und Gewicht.
- **Grenze zwischen Zustand und Ausdruck:** Die Attrappe kennt keine Animationen. `moodFor()` übersetzt ihren Zustand in eine Stimmung, ein Katalog in der Szene wählt die Reaktion je Ergebnis einer Aktion.

Beobachtungen aus dem Bau: Die Blasen messen 84 px, auf einem großen Handy rund 1,6 cm – etwas unter den 2 cm, die für kleine Kinder empfohlen werden; vier Blasen mit 2 cm passen nicht nebeneinander. Ein Ball als Symbol für die Laune sah dem Schimpfen-Symbol zu ähnlich; jetzt steht dort ein lachendes Gesicht.

Claudes Empfehlung: B als Gerüst, ergänzt um das Anfassen aus C für das, was schon da ist (Streicheln, Ziehen) und für den Lichtschalter in der Szene. Erziehen erscheint nur im passenden Moment als Blase bei Mochipo, Medizin nur bei Krankheit.
