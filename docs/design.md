# Gestaltung

Wie Mochipo aussieht, sich bedient, klingt und seine großen Momente spielt – so, wie es gebaut ist, und warum. Ausprobieren: `npm run dev`, dann http://localhost:5173/?zeitraffer (eigene Datenbank, schnelle Uhr, „Moment zeigen“ führt die großen Momente vor). Regeln und Zahlen des Spiels stehen in `docs/konzept.md`.

## Grundsätze

- **Für Kinder ab etwa acht, ohne Lesen spielbar.** Alle können lesen, trotzdem erklärt sich das Spiel über Bilder, Bewegung und Laute. Texte sind kurz und stehen über Mochipo, nicht in Listen.
- **Anfassen statt Knöpfe.** Mochipo ist ein Gelee zum Antippen und Ziehen; Gegenstände haben Physik (fallen, prallen auf, rollen, werfen Schatten, ein geworfener Ball prallt von Mochipo ab). Philipp: „fühlt sich eher so an, als würde man nur nen div rumschieben“ – darum liegen die Gegenstände auf der Bühne in WebGL, nicht als verschobene Bilder im Dokument.
- **Nahtlos in der Szene.** Spiele und große Momente laufen in der Szene, ohne harten Wechsel auf eine eigene Seite. Status, Album und Einstellungen sind Karten über dem Hauptbildschirm.
- **Ruhig und freundlich.** Keine Pflichtlisten, keine Versäumnisse, kein Spott. Mochipo zeigt selbst, was es braucht.
- **Ohne Browser-Verlauf.** Die Screens hängen nicht am Verlauf: Die Adresse bleibt immer dieselbe, die Zurück-Geste des Geräts hat im Spiel keine Aufgabe, und wer neu lädt, beginnt auf dem Hauptbildschirm. Ein Wechsel zwischen Screens oder Orten lädt nichts nach, sonst fühlt er sich nicht flüssig an.
- **Bedienregeln:** Tippflächen mindestens 48 × 48 px, nicht mögliche Aktionen ausgegraut; Ton anfangs an, mit Stummschalter; Vibration bei Rufen auf Android (zweimal 40 ms, wenn eine Blase neu ruft, nur bei offener App, eigener Schalter); `prefers-reduced-motion` wird respektiert.

## Bedienung: Bedürfnis-Blasen und Pflege am Ort

Aus drei Entwürfen (A: Leiste mit sechs bis sieben Aktionssymbolen, B: vier Bedürfnis-Blasen, C: alles zum Anfassen in der Szene) hat Philipp **B, ergänzt um C** gewählt: wenig auf dem Bildschirm, ohne Lesen klar, Status immer sichtbar, dazu das Anfassen des Gelees. Erziehen und Medizin, die Schwäche von B, erscheinen nur im passenden Moment bei Mochipo. Philipps Einwand gegen die erste Fassung (viermal eine Blase antippen, damit Mochipo zufrieden ist, ist langweilig) führte zur **Pflege am Ort**:

- **Die Blasen zeigen und führen.** Unten vier Blasen (Hunger, Laune, Sauberkeit, Schlaf). Der Füllstand steht wie Flüssigkeit in einer Glaskugel; ist eine fast leer, hüpft sie und Mochipo ruft. Ein Tipp wechselt an den passenden Ort; die Pflege selbst löst die Blase nicht aus. Im Schlaf führt nur die Schlaf-Blase weiter.
- **Gehandelt wird am Ort, mit der Hand:**

| Blase | Ort | Handgriff |
| --- | --- | --- |
| Hunger | Küche | Mahlzeit (zwei Teller zur Wahl) oder Cupcake zum Mund ziehen; der Mund geht auf, wenn das Futter nah kommt. Ab der Jugend Küchenspiel „Rezept“ |
| Laune | Wiese | Blütenbaum antippen: „Blüten fangen“; Ball werfen; „Verstecken“ als Wunsch von Mochipo |
| Sauberkeit | Zimmer, sonst Bad | Häufchen im Zimmer antippen; im Bad Flecken mit dem Schwamm abschrubben, „Seifenblasen“ als Wunsch. Die Blase führt zuerst zu den Häufchen |
| Schlaf | Zimmer | das Licht an der Stehlampe ausmachen |

- **Kurz bleiben:** ein Handgriff je Pflege, rund zehn Sekunden. Wer dreimal am Tag schaut, soll nicht jedes Mal Minuten brauchen.
- **Für kleine Kinder:** Antippen bewirkt dasselbe wie Ziehen – das Futter fliegt dann von selbst zum Mund. Tastatur und Vorlesehilfe tun dasselbe über unsichtbare Knöpfe über den Gegenständen.
- **Überall möglich:** Streicheln und Ziehen an Mochipo; Kopf, Bauch und Seite reagieren verschieden. Medizin erscheint bei Krankheit an jedem Ort und wird wie Futter zum Mund gezogen. Mochipo geht nicht von selbst ins Zimmer zurück.
- **Erziehen ohne Knöpfe:** Quengelt Mochipo, steht über ihm eine zackige, zitternde Wunschblase mit dem, was es will (Kuchen, Aufbleiben, nicht baden, keine Medizin), daneben ein rundes ✕ in der Farbe der Blase (mindestens 44 px, für Vorlesehilfen beschriftet). Tipp auf die Blase ist Nachgeben, das ✕ ist Nein. Nach einem Nein schmollt Mochipo kurz (Dampfwölkchen) und hält dann den Kopf schräg hin; Antippen lobt mit Sternen und eigenem Laut. Freundliche Wünsche sind runde Gedankenblasen mit demselben ✕ („nicht jetzt“, ohne Folgen) – so unterscheidet ein Kind sofort, ob Mochipo etwas Gutes oder etwas Freches will.
- **Erweiterbar:** Jeder Ort ist ein Eintrag aus Hintergrund, Gegenständen und Blase (`PLACES` in `src/ui/game/places.ts`), jeder Gegenstand einer aus Bild und Handgriff (`ITEMS`). Im Zimmer liegen Lampe, Ball und ab dem Kind die Turnmatte, in der Küche zwei Teller und der Cupcake, auf der Wiese Blütenbaum und Ball, im Bad der Schwamm. Häufchen liegen vorn links und rechts von Mochipo, weg von Matte, Lampe und Ball; ihre Knöpfe gehen vor.

Die Blasen messen höchstens 84 px (bei 384 px Bildschirmbreite rund 82 px, bei 320 px rund 66 px), auf einem großen Handy rund 1,6 cm. Die für Kleinkinder empfohlenen 2 cm passen bei vier Blasen nicht nebeneinander und sind für Spieler ab acht kein Muss. Die Laune zeigt ein kleines Mochipo mit Blättchen und Lächeln; ein Ball sah dem Symbol fürs Schimpfen zu ähnlich.

## Orte und Hintergründe

Vier Orte, Zimmer, Küche, Bad und Wiese, je mit und ohne Licht (Philipp: „Wir brauchen jedes Zimmer dann halt auch in der Variante mit Licht und ohne Licht“); die Nacht ist das dunkle Zimmer. Die Bilder schreibt `npm run backdrops` (`tools/backdrops.ts`) als Vektorbilder nach `src/scene/backdrops/`, nie die Hand. Die Wiese gibt es zusätzlich im Morgenrot und im Abendrot.

- **Maße:** Jedes Bild ist 4,4 × 2,4 Szenen-Einheiten groß (eine Einheit = Breite eines Handys im Hochformat) und so gelegt, dass Mochipo 0,16 Einheiten vor der Kante zwischen Wand und Boden steht, auf dem Teppich oder der Lichtung. Auf dem Handy sieht man die mittlere Spalte (x 170–270 von 440), auf dem Desktop einen breiteren Ausschnitt, der oben erst bei y 56 beginnt.
- **Erkennungszeichen in der Mitte:** Über Mochipos Kopf steht, was den Ort ausmacht: im Zimmer das Bild, in der Küche ein Wandregal mit Gläsern und Teekanne, im Bad ein runder Spiegel mit Handtuch, auf der Wiese Sonne oder Mond. Der Rest (Fenster, Herd, Kühlschrank, Waschbecken, Wanne) liegt seitlich für den Desktop. So ist auch im Hochformat klar, wo man ist.
- **Eine Farbwelt:** flach, pastellig, ohne Schrift. Die Fassung ohne Licht leitet sich aus der hellen ab (dunkel und bläulich); nur was selbst leuchtet, behält seine Farbe (Mond, Sterne, Nachtlicht, Lämpchen). Dinge im Bild haben eine runde Kontur in Mochipos Blau, gemischt mit ihrer eigenen Farbe, damit sie hinter der Figur zurücktreten. Wand mit leichtem Verlauf und hellem Fleck hinter Mochipo, weicher Schatten an der Bodenkante. Ruhige Flächen: Bad-Matte rund und flauschig, Bad-Boden ohne Fluchtlinien, Küchenboden als großes Schachbrett in zwei nahen Tönen.
- **Licht im Dunkeln:** Das Gelee wirkt vor Dunklem trüb. Jeder dunkle Ort hat deshalb ein sanftes Licht hinter Mochipo, als weichen Schein: im Zimmer Mondlicht vom Fenster, in der Küche das Lämpchen unter dem Regal, im Bad ein Nachtlicht in der Steckdose, auf der Wiese der Mond. Gegenstände dunkeln nachts mit dem Raum ab.
- **Helle Fläche hinter der Figur:** Kräftige Farben hinter Mochipo mischen sich mit seiner Farbe (rosa vor sattem Grün wurde gräulich). Direkt hinter der Figur liegt deshalb immer eine helle, wenig gesättigte Fläche: Wand, Himmel oder blasse Hügel.
- **Schatten:** Mochipos Bodenschatten hat die Farbe des Bodens mit leichtem Schimmer in Mochipos Farbe; auch die Schatten der Gegenstände haben die Farbe des Bodens (`GROUND_SHADE` in `src/scene/layout.ts`).
- **Großer Moment:** Der Raum dimmt; die Gegenstände auf der Bühne dimmen mit, Mochipo, Splitter und Schale bleiben hell.
- Für Vorlesehilfen nennt die Szene den Ort („Mochipos Küche“) und ob es dunkel ist.

## Gestaltung der Bedienung

Eine Sprache für alles, was über der Szene liegt. Die Werte stehen als Variablen in `.shell` in `src/ui/app.css`; neue Bedienung nimmt sie, statt eigene Farben und Radien zu erfinden.

- **Tinte** `--ink` (dunkles Blau wie Mochipos Umriss) für Schrift, Symbole und Konturen. **Papier** `--paper` für halb durchsichtige Flächen über der Szene.
- **Gelee-Knopf** `.round`: rund, Kontur 3 px in Tinte, Glanz oben links (`--gloss`), Farbe je Bereich über `data-tone` (`pink` Status, `yellow` Album, `lilac` Einstellungen, `mint` zurück ins Zimmer, `cyan` Urlaub; ohne Angabe ein helles Blau). So sehen die Knöpfe aus wie die Bedürfnis-Blasen.
- **Karte** (Status, Album, Einstellungen, Erinnerungskarte, Installationshinweis): deckend warm (`--card`), Kontur `--card-line`, Radius `--card-radius`, weicher Schatten `--card-shadow`.
- **Mulde** `--well`: eine ruhige, leicht getönte Fläche je Zeile in der Karte, Radius `--well-radius`.
- **Kachel** `.tile` (und `.setting-tile`): ein Symbol auf einem kleinen Stück Gelee in der Farbe des Bereichs, mit Glanz und weicher Kontur.
- **Schalter, Regler und Knopf mit Text** in den Einstellungen: ebenfalls Gelee in der Farbe der Zeile. Der Schalter ist aus eine leere Rinne mit Schatten innen und an mit Gelee samt Schein gefüllt; sein Knopf ist ein heller Tropfen mit Lichtpunkt, der beim Drücken nachgibt. Der Lautstärke-Regler hat dieselbe Rinne, nur der gefüllte Teil glänzt, und spielt eine Hörprobe. „Installieren“ ist eine Gelee-Pille (`.setting-action`) mit Schrift in Tinte und dem Lichtpunkt fest in der linken Rundung.
- **Farben der Bereiche** `--tone-pink`, `--tone-yellow`, `--tone-orange`, `--tone-cyan`, `--tone-lilac`, `--tone-mint`, `--tone-plain`: dieselben wie die Bedürfnis-Blasen.
- **Status:** Weg der Blättchen, die aktuelle Stufe groß mit einem Ring, der sich bis zur nächsten füllt (beim Senior keiner); Alter, Gewicht und Erziehung als Kachel und Wert in einer Mulde. Beim Gewicht steht Mochipo selbst (sein Vorschaubild) auf der Skala mit dem grünen Bereich „gut“ in der Mitte, schmaler oder breiter je nach Gewicht. Erziehung als vier Sternchen; ab der Schwelle der Geheimform Stern leuchten sie. Darunter in Worten, was Mochipo gerade besonders mag, ohne Zahlen, damit man ahnt, wohin es sich entwickelt. Die Karte klappt schmal unter dem Herz auf, dunkelt nichts ab, Mochipo bleibt anfassbar; auf breiten Bildschirmen steht sie neben der Figur.
- **Fotoalbum** „Bisherige Gefährten“: Reiter mit Symbol und Fortschritt (Erinnerungen, Baby, Kind, Jugend, Erwachsen, Geheim), darunter eine Seite mit kleinen, leicht schief eingeklebten Fotos; ungesehene als Silhouette aus demselben Bild in einem gestrichelten Rahmen, mit Hinweis. Vorschaubilder laden erst beim Öffnen.
- **Einstellungen:** Lautstärke, Vibration, Urlaubs-Modus, Installation, Info und Datenschutz (kurzer Text in `src/i18n/de.ts`, Kontakt als „philipp [at] tavra [punkt] de“).
- **Schrift:** Nunito, rund und gut lesbar, als eigene Datei `public/fonts/nunito-latin.woff2` (38 KB, nur lateinische Zeichen samt Umlauten, eine Datei für alle Stärken), Lizenz OFL 1.1 daneben (`nunito-OFL.txt`). Grundstärke 520, weil die normale Stärke zart ist. Nicht vorgeladen (Safari lud sie sonst doppelt), im Service Worker Teil der App; die Content-Security-Policy erlaubt dafür `font-src 'self'`.
- **Bedürfnis-Blasen:** Der Pegel (`--level`) hat eine wellige Oberfläche, die leicht schwappt (bei „Bewegung reduzieren“ still); gerechnet in Container-Einheiten, weil Prozente in `mask-position` sich auf den Restplatz beziehen. Während einer Runde treten die Blasen zurück, bleiben aber bedienbar.
- **Texte über Mochipo:** Der Name einer neuen Form (mit dem Grund klein darunter), ein Fund und die Zeile nach der Begrüßung stehen in einer Sprechblase mit Spitze nach unten; Zähler und Hinweise der Spiele sind Schildchen in derselben Kartensprache. Bei „Blüten fangen“ zeigt es Punkte und drei Herzen; grün heißt: genug zum Sieg.
- **Ohne Antipp-Markierung des Browsers.**
- **Einmaliger Hinweis aufs Installieren**: eine Karte unten wie die Erinnerungskarte, kommt sanft von unten und nur in einem ruhigen Augenblick (im Zimmer, kein Screen darüber, kein Spiel, kein großer Moment, Mochipo reagiert gerade nicht; drei Sekunden lang, also nach der Begrüßung). Fehlt die Ruhe später, tritt sie zurück und kommt danach wieder. Überschrift „Mochipo als App“, ein Satz zum Grund (auf dem iPhone ohne „Safari“ und ohne Versprechen: „Im Browser kann dein Spielstand nach einer Woche ohne Besuch verloren gehen“), darunter die Antwort. Auf iPhone und iPad der Weg in einer Zeile mit den Zeichen aus Safari („Teilen“ → „Zum Home-Bildschirm“) und nur „Im Browser spielen“; wer schon ein Album hat, liest dazu, dass es im Browser bleibt. Auf Android „Installieren“ als dunkle Pille neben „Im Browser spielen“. So knapp, dass das Ei darüber zu sehen bleibt; in niedrigen Fenstern noch knapper. Dauerhaft steht die Installation in den Einstellungen, auf dem iPhone als Bildfolge „Teilen → Zum Home-Bildschirm“ fast ohne Text.

## Layout: Handy, Desktop, Querformat

- **Handy:** Das Spiel füllt den Bildschirm ohne Rahmen; oben die Gelee-Knöpfe (zurück ins Zimmer, Herz für den Status, Koffer im Urlaubs-Modus, Album, Einstellungen), unten die Blasen.
- **Desktop:** Die Szene füllt die ganze Fläche, auf breiten Bildschirmen sieht man mehr vom Raum statt eines Rahmens (Philipps Tendenz, den gegebenen Platz zu nutzen). Figur und Bedienung behalten ihre Größe relativ zur Szenen-Einheit; die Blasen stehen in einer mittleren Spalte, so breit wie ein Handy im Hochformat. Ab 900 px Breite im Querformat stehen die Knöpfe oben in den Ecken des Fensters, 64 statt 52 px groß. Karten öffnen sich neben der Figur, wenn Platz ist. Kein Kasten im Hochformat auf dem Desktop; Spiele nutzen die ganze Breite.
- **Querformat auf dem Handy:** Die Fläche ist niedrig, die Blasen stehen am rechten Rand senkrecht untereinander.
- **Größe der Figur:** Das Bild der Figur nimmt 56 % der Szenenbreite ein (`FIGURE_SCALE` in `src/scene/layout.ts`); der Körper misst damit beim Baby 24 %, in der Jugend 34 %, bei Erwachsenen 39 % der Breite. Alle Stufen haben denselben Maßstab, damit das Wachsen sichtbar bleibt. Gegenstände sind gegenüber Mochipo etwas größer (`PROP_SCALE`), die Büsche noch einmal mehr (`PROP_EXTRA`). Gründe im Entscheidungslog, „Größe der Figur“.

## Klang

Erzeugt im Browser mit Web Audio, ohne Tondateien. Die Laute sind Daten (`src/scene/sounds.ts`); die Stimme ergibt sich aus der Größe der Figur und dem Bewegungs-Charakter. Klangbild **„Rein“**: ein fast reiner Ton, wie eine Okarina. Philipp hat es aus fünf Klangbildern gewählt, weil nur dort die doppelt klingende Tonspur ganz weg war. Was Philipp gesagt hat: nicht piepsig, nicht grell, kein MIDI-Gepiepe, keine doppelt klingenden oder roboterhaften Töne; die tiefere, wärmere Stimme.

- **Wer eine Stimme hat:** nur ein Mochipo, das zu sehen ist. Das Ei klopft und knackt; nach dem Abschied und im Versteck schweigt die Stimmung. Ein verdeckter Tab bleibt ganz still: Dort beginnt kein Laut und keine Musik. Der Ton wird mit der ersten Berührung oder dem ersten Tastendruck freigegeben.
- **Nie zwei Laute zugleich:** Der zweite entfällt ganz; geprüft wird die ganze Sprechspanne (`talksOver` in `src/scene/sounds.ts`). Zwei Laute übereinander klingen wie zwei versetzte Tonspuren. Bei der Rückkehr geht deshalb die Begrüßung vor, die Stimmung wechselt dann leise.
- **Rufe:** Ruft eine Blase neu, meldet sich Mochipo selbst – Hunger „hm-hm“, Müdigkeit Gähnen, Laune ein fragendes „mh-hm?“, Schmutz ein fallendes „eh-ööh“, die beiden letzten in je zwei Fassungen im Wechsel. Dazu vibriert das Handy auf Android kurz.
- **Keine Tastentöne:** Es klingen Mochipo und seine Welt, nicht die Knöpfe.
- **Abwechslung:** Kichern, „hm-hm“, „mh“ und Gurren haben je drei Fassungen; nie erklingt zweimal hintereinander dieselbe.
- **Dinge der Welt:** der Klick des Lichtschalters (nur, wenn das Licht wirklich wechselt), der Gummiball am Boden (je härter, desto lauter, nur ein echter Aufprall), ein Wischen beim Rubbeln, der Vogelruf „Tschilp“. Kein Regen: Rauschen wird leicht grell.
- **Musik der großen Momente:** eine **Spieluhr** über einem warmen Klangteppich, eigene schlichte Tonfolgen in C-Dur (`src/scene/music.ts`); Philipp hat sie aus drei Fassungen gewählt. Aufbau, Höhepunkt mit Akkord und Glöckchen, Jubel, Willkommensmelodie, leise fallende Melodie beim Altwerden. Zum Abschied kehrt das Wiegenlied vom Schlüpfen leise und halb so schnell wieder und kommt auf seinem ersten Ton an.

**Arbeitsweise:** Claude kann Klang nicht hören. Klang-Änderungen werden erst lokal angehört und dann gepusht; angeboten werden Varianten zum Vergleich. Vorher misst Claude: Jeder neue Klang wird ohne Lautsprecher gerendert (`OfflineAudioContext` mit derselben Klangkette wie im Spiel, `createChain` in `src/scene/audio.ts`) und mit abgenommenen Lauten verglichen – Pegel, Schwerpunkt des Spektrums, Anteil über 1,5 kHz. Richtwerte der abgenommenen Stimme: Schwerpunkt 470 bis 700 Hz, nichts über 1,5 kHz; Geräusche wie Klopfen und Tropfen: Spitze um −11 dB, Schwerpunkt 200 bis 450 Hz.

**Lehren:** Zittern über `detune` im Verhältnis (in Cent, nicht in Hertz), Filter in Reihe (parallele löschen sich stellenweise aus), Hall sparsam – sonst klingt es roboterartig, „wie zwei Tonspuren“. Laute der Dinge nicht zu tief ansetzen: Ein Handy-Lautsprecher gibt rund 120 Hz kaum wieder (deshalb ist der Gummiball höher gestimmt).

## Abläufe

Gemeinsamer Grundsatz: **Besondere Momente warten auf den Besuch.** Schlüpfen, Entwicklung, Reifeform und Abschied laufen erst ab, wenn die App offen ist – niemand verpasst sie, passend zu „ohne Besuch passiert wenig“. Der Kern rechnet den Zeitpunkt aus; die App merkt sich, was zuletzt zu sehen war (`Pet.shown`), und spielt beim Öffnen genau einen Übergang von dort zum Jetzt. Der Ablauf steht als Daten in `src/scene/moments.ts` und `src/scene/egg.ts`, die Bühne zeichnet ihn, die Regie (`src/ui/game/director.ts`) dimmt den Raum. Die großen Momente laufen von selbst ab, ohne Knopf zum Überspringen: Man hat viele Tage darauf hingearbeitet.

**Begrüßung** („Während du weg warst …“)

Keine Karte, sondern eine Begrüßung in der Szene. Nach einer Pause freut sich Mochipo, dass du da bist; je länger die Pause, desto größer die Freude (ab 30 Minuten klein, ab 6 Stunden groß, ab einem Tag sehr groß); danach hüpft die Blase dessen, was es braucht. Dazu eine kleine Zeile, die nur Schönes sagt (etwa „Mochipo hat 8 Stunden geschlafen“), gebaut aus den Ereignissen des Kerns; bisher nur zum Schlaf. Keine Liste der Versäumnisse, kein Schmollen: Ist Mochipo hungrig, traurig oder krank, ist die Freude kürzer und matter, und Mochipo zeigt den Grund selbst. Schläft es, schläft es weiter, höchstens ein Murmeln. Steht ein Moment an (Schlüpfen, Entwicklung, Abschied), ist er die Begrüßung. Gemessen wird die Pause ab „zuletzt hingesehen“ (`Pet.seen`).

**Schlüpfen**

1. Beim Ei kann der Installationshinweis kommen (siehe oben, „Gestaltung der Bedienung“).
2. Das Ei liegt auf dem Teppich. Es atmet nicht, es kippelt ab und zu auf seiner Standfläche, mit jedem Riss öfter und kräftiger. Das Baby darin schläft. Antippen lässt das Ei weg von der Hand kippeln, es klopft leise, und das Baby schaut kurz heraus. Mit der Zeit und mit Tipps zeigen sich Risse; jeder neue kommt mit einem Ruck, zwei, drei Splittern, die am Ei herabrieseln, und einem Knacken. Ab dem zweiten Riss ist das Baby wach und drückt ab und zu gegen die Schale (gestreckt, `> <`). Einen Hinweis-Finger gibt es nicht (Philipp: „Da kommt man auch ohne Hilfe von selbst drauf“).
3. Rund acht bis zehn Sekunden ab dem letzten Riss: Der Raum dimmt. Das Ei rüttelt immer heftiger, Splitter rieseln, Licht dringt durch die Risse (es pulsiert langsam, es flackert nicht), ein Klangteppich steigt. Einen Moment ist es still, das Ei leuchtet hell. Dann springt die Schale mit großem Schein und goldenen Funken auf, die Hälften fliegen auseinander, ein voller Akkord, das Licht im Raum kommt zurück. Das Baby hält die Augen noch zu, blinzelt, schaut nach links und rechts, freut sich mit seinem ersten Laut und Herzchen, dazu eine kleine Willkommensmelodie. Will das Baby gleich schlafen (abends), bleibt das Licht bis zum Ende der Freude an.
4. Einen Namen vergibt man nicht: Mochipo heißt Mochipo.
5. Danach hüpft die Hunger-Blase einmal und zeigt, wofür die Blasen da sind; ein Tipp führt in die Küche.

**Entwicklung** (rund 12 bis 15 Sekunden samt Freude)

0. **Vorboten:** In den letzten sechs Stunden vor einer neuen Form schimmert das Blättchen im Takt, ab und zu funkelt es, oder Mochipo zappelt. Wer es sieht, weiß: Bald passiert etwas. Nicht vor der Reifeform (sie ist an Bedingungen geknüpft) und nicht vor dem Altwerden.
1. **Ankündigung (3 s):** Der Raum dimmt, eine leise Musik setzt ein. Mochipo hält inne, leuchtet von innen und schaut hinauf, goldene Lichtpünktchen ziehen nacheinander zu ihm heran.
2. **Aufbau (5 s):** Mochipo wird zur hellen Silhouette und wabbelt immer schneller, die Pünktchen kreisen immer enger und schneller um es herum (auch hinter ihm vorbei), die Musik steigt von C über F nach G und wird dichter.
3. **Höhepunkt:** großer Schein, die Pünktchen stieben als Funkenregen auseinander, ein voller Akkord mit Glöckchen. Die Figur wechselt, das Licht im Raum kommt zurück.
4. **Enthüllung:** Die Farbe kehrt zurück, die neue Form macht einen Freudenhüpfer mit Herzchen, ihr Name erscheint größer als andere Hinweise (der Grund klein darunter), eine kurze Jubelmelodie. In der Galerie wird die Silhouette aufgedeckt.

Die Reifeform (Erblühen) läuft genauso, mit rosa Pünktchen und Blüten statt Funken. Das Altwerden bleibt kurz und ruhig: kurz hell, eine leise, fallende Melodie, kein Jubel. Bei „Bewegung reduzieren“ kreisen halb so viele Pünktchen langsam, das Wabbeln ist schwächer, kein Flackern, Blitze nie öfter als einmal. Offline ohne das Bild der neuen Form bleibt Mochipo in der alten, der Moment spielt, sobald das Bild da ist.

**Abschied**

1. Der Senior wird über Tage ruhiger; am Ende schläft Mochipo friedlich ein.
2. Es wird hell und steigt als kleines Licht langsam nach oben, zum leisen Wiegenlied. Kein Grab, nichts Gruseliges.
3. Eine Erinnerungskarte ohne Namen: Form, Tage, gelernte Kunststücke, ein freundlicher Satz zur gemeinsamen Zeit; stirbt Mochipo vorzeitig (Hunger, Krankheit), nennt sie die Ursache sanft.
4. „Neues Ei“ erst nach drei Sekunden, nicht sofort als Knopf unter dem Abschied. Ist der Abschied gesehen, zeigt das Öffnen gleich die Erinnerungskarte. Wer fort ist, bleibt unsichtbar und stumm, bis das neue Ei erscheint.

**Baden**

Flecken (Matsch, Gras, Krümel) liegen auf dem Gelee. Im Bad schrubbt man mit dem Schwamm: Gemeint ist immer der Fleck, der dem Schwamm am nächsten ist; zwei, drei kurze Striche reichen, sie zählen zusammen, auch wenn der Finger absetzt. Der geschrubbte Fleck verblasst sichtbar und liegt dabei über dem Schaum. Beim Rubbeln wachsen Schaumhäufchen auf Mochipo, es kneift die Augen zusammen, die Häufchen wandern mit und zerplatzen beim Abspülen; ein Tipp auf einen Fleck wäscht ihn auch. Nach dem letzten Fleck steigen Seifenblasen auf, und Mochipo freut sich. Will Mochipo nicht baden, weicht es schon bei der ersten Berührung aus, stößt den Schwamm weg und quengelt. Hat man nachgegeben, als es nicht baden wollte, lässt es sich eine Weile nicht waschen: Es schiebt den Schwamm aus der Hand weg und schmollt im Bad, deutlich anders als das echte Quengeln.

**Kunststücke üben**

1. Ab der Kind-Stufe liegt im Zimmer eine Turnmatte (Faltmatte aus drei himmelblauen Polstern). Ein Tipp darauf startet die Übung; Mochipo hüpft hin.
2. Drei Versuche. Jedes Mal holt Mochipo Schwung und sinkt langsam tief ein. Ein Ring um Mochipo zieht sich zusammen und leuchtet gelb, wenn der richtige Moment da ist (0,9 bis 1,75 s, `BALANCE.tricks.moment`). Tippen irgendwo oder die Leertaste hilft.
3. Getroffen: Das Kunststück gelingt so gut, wie Mochipo es schon kann – am ersten Tag wackelig, dann fast, am Ende sitzt es. Mochipo freut sich auf jeder Stufe; wie wackelig es war, zeigen nur Bewegung und Laut (Philipp: Spiralaugen nach einem Treffer sähen aus wie ein Fehler). Verpasst: Mochipo plumpst kichernd zur Seite. Oben zählen drei Punkte mit (grün getroffen, grau verpasst).
4. Ab zwei Treffern zählt die Übung für heute: eine Zeile „Purzelbaum: 1 von 3 Tagen geübt“, nach dem letzten Tag „Purzelbaum gelernt!“ mit Herzen. Sonst „Fast geschafft! Gleich noch mal?“. Danach geht Üben weiter, nur zum Spaß.
5. Ist alles gelernt, was gerade dran ist, startet ein Tipp auf die Matte die Kür des Tages („Die Kür von heute“): drei bis fünf Kunststücke hintereinander, oben ein Punkt je Schritt. Mochipo holt immer schneller Schwung, der Ring leuchtet immer kürzer (`BALANCE.tricks.recital`). Ein Fehler ist erlaubt. Die erste geschaffte am Tag: Sterne, Herzen und „Kür geschafft! Morgen gibt es eine neue.“; danach nur zum Spaß.
6. Gelernte Kunststücke zeigt Mochipo manchmal von sich aus, wenn man es in Ruhe lässt, und sie stehen auf der Erinnerungskarte („Es konnte Purzelbaum und Pfannkuchen.“).

Die Kunststücke passen zum Gelee-Körper: Purzelbaum (dreht sich einmal um sich selbst), Pfannkuchen (ganz platt, dann ploppt es hoch), Sternsprung (hoch hinaus, aufgeplustert, mit Funkeln; ab der Jugend), für Erwachsene Turm (mit Anstrengung, `> <`), Wackeltanz und Doppelsalto.

**Spiegelspiel**

1. Im Bad eines erwachsenen Mochipo ist der runde Spiegel antippbar; Mochipo wünscht sich das Spiel auch (Gedankenblase mit Spiegel).
2. Mochipo macht kurz ein Gesicht mit dem Laut dazu („Schau genau hin!“) und schaut dann neutral. Zuerst sind es Gefühle, die es auch sonst zeigt, mit dem Können Grimassen, die dem Gesicht davor ähneln; die Gesichter sind dann auch kürzer zu sehen (`BALANCE.mirror`).
3. „Mach es nach!“: Ein Tipp auf die Augen oder den Mund wechselt sie an Mochipo selbst, kleine Pfeile am Rand zeigen, wo. Der Spiegel leuchtet und trägt einen Haken; ein Tipp darauf heißt „fertig“.
4. Richtig: Mochipo hüpft und kichert. Falsch: Es zeigt das richtige Gesicht noch einmal. Zähler und Zeile stehen unter dem Spiegel.
5. Nach einem Sieg die Zugabe „Und jetzt dein eigenes Gesicht!“: Mochipo sieht das erfundene Gesicht im Spiegel und freut sich, lacht oder wird getröstet. Ohne Folgen; tut 20 Sekunden niemand etwas, ist sie vorbei.

Spiralaugen und Wellenmund kommen nicht vor, so sieht Mochipo krank aus. Feuchte Augen haben im Spiel immer Kullertränen (Effekt `weep`), sonst sind sie von offenen kaum zu unterscheiden.

**Kein „fertig“ bei vollen Blasen**

- Solange heute für das Kunststück, das gerade dran ist, noch eine Übung zählt oder die Kür noch aussteht, funkeln zwei kleine gelbe Sterne über der Turnmatte.
- Einmal am Tag fragt Mochipo von sich aus mit einem Wunsch „üben?“ (Gedankenblase mit der Matte); antippen startet die Übung.
- Nach etwa jeder zweiten Begrüßung zeigt Mochipo ein gelerntes Kunststück, bevor das Ereignis kommt.
- Keine fünfte Blase; Philipp hat es so angesehen und gelassen.

**Urlaubs-Modus**

In der Pause schläft Mochipo unter einer Patchwork-Decke, die mitatmet; die Blasen ruhen, oben zeigt ein Koffer die restlichen Tage. Ein Tipp auf den Koffer führt zu den Einstellungen, wo sich die Pause beenden lässt.

**Kleine Ereignisse**

Je Besuch nach einer Pause kommt im Zimmer kurz nach der Begrüßung ein kleines Ereignis; wer gleich weiterläuft, bekommt es, sobald er wieder im Zimmer ist. Selten kommt nach zwei Minuten ein zweites, dann auch an anderen Orten. Nie zweimal hintereinander dasselbe, auch nicht über einen Neustart der App. Ohne Antippen geht jedes nach 25 s von selbst. Alles aus Blender.

- **Vogel (Zimmer):** fliegt von rechts herein und setzt sich auf den Lampenschirm (blau, gelb oder rosa), Mochipo guckt. Antippen: Er zwitschert („Tschilp“), Mochipo winkt mit einem Hüpfer, der Vogel fliegt nach links davon.
- **Schmetterling (überall):** flattert um Mochipos Kopf (zitronengelb oder flieder). Antippen: Er setzt sich auf Mochipos Blättchen, Herzen, dann fliegt er weiter. Er darf mit an einen anderen Ort.
- **Marienkäfer (Zimmer, Wiese):** landet auf Mochipo; Antippen kitzelt.
- **Traum (Zimmer, nach der Nacht):** Nach der Zeile zum Schlaf schwebt eine fliederfarbene Traumblase mit einem Bild (Ball, Blüte, Cupcake, Herz) über Mochipo. Antippen: Sie platzt, Mochipo kichert verschlafen.
- **Jubel (Zimmer):** an Lebenstag 10, 20, 30, 40 und 50 bei der Begrüßung.
- **Wetter (Wiese, beim ersten Gang je Besuch):** im Winter rieseln 20 s lang Flocken (landet eine auf Mochipo, staunt es mit Funkeln); im Herbst fallen Blätter; außerhalb des Winters manchmal ein kurzer Regenschauer, danach eine Pfütze, in die Mochipo hüpft.

Vogel und Schmetterling sind eine eigene Art von Gegenständen der Bühne (`flyer` in `src/scene/props.ts`), die ohne Schwerkraft schweben und im Bogen fliegen, mit eigenem Bild im Flug und Flügelschlag. Flocken, Blätter und Tropfen fallen wie die Blüten.

## Animationen und Ausdrücke

Mochipo zeigt jeden Zustand über Körper und Gesicht, nicht über Balken. Der Gelee-Körper darf stark stauchen, dehnen und zerfließen, und er reagiert auf den Finger: Man kann Mochipo antippen und daran ziehen, es wabbelt nach.

Ein Ausdruck entsteht aus vier Teilen, die sich frei kombinieren lassen, dazu ein Laut:

- **Haltung:** Animation des Körpers als Daten (Stauchen, Dehnen, Neigen, Zerfließen, Aufplustern, Springen, Drehen)
- **Augen:** Zustände als Bilder aus Blender (offen, Bogen-Lachen, zu, Spirale, groß-feucht, zusammengekniffen), dazu ein Lid im Browser (stufenlos halb zu, Blinzeln, ein Auge auf), Glanzpunkte und Blickrichtung
- **Mund:** im Browser gezeichnete Kurve mit Krümmung, Öffnung und Breite – fließende Übergänge, auch Kauen und Gähnen
- **Effekt-Elemente:** kleine eigene Bilder mit eigener Bewegung an Ankerpunkten (Herz, Tropfen, Funkeln, Bläschen, Wölkchen, Lobestern, Schweißtropfen, Schaum, Bissen). Von Emojis inspiriert, aber selbst im Mochipo-Look gestaltet; keine echten Emoji-Zeichen und keine Schrift

Alles sind Kombinationen aus dem Baukasten (Haltung, Augen, Mund, Effekte, Laut), als Daten in `src/scene/`: Haltungen in `clips.ts`, Mund und Augen in `face.ts` und `eyes.ts`, Effekte in `effects.ts`, Stimmungen in `moods.ts`, Reaktionen in `reactions.ts`, Eigenheiten in `quirks.ts`, Bewegungs-Charaktere in `character.ts`. Dieselbe Animation funktioniert für alle Formen. Der Kern kennt keine Animationen, Stimmungen oder Laute; `src/scene/expression.ts` übersetzt den Zustand in eine Stimmung (`moodFor`, `MOOD_RULES`) und das Ergebnis einer Aktion in eine Reaktion. Ändert eine Aktion die Stimmung, erklingt nur der Laut der Reaktion; ein Stimmungswechsel wartet, bis eine laufende Reaktion vorbei ist.

| Gruppe | Was gebaut ist |
| --- | --- |
| Pflege | kauen, Mahlzeit verweigern, gesäubert, Mund öffnet sich zum Futter, Happen sinkt vom Mund durchs Gelee und löst sich auf (gefärbt je Essen), Lieblingsessen genießen, Schaum beim Rubbeln, Seifenblasen nach dem letzten Fleck, geheilt (erleichtert mit Funkeln), wieder gesund (großer Hüpfer mit Herzen) |
| Erziehung | Nein (schmollt, beruhigt sich, hält den Kopf hin), Loben (Lobesterne, eigener Laut), Nachgeben (schnappt sich, was es wollte, ohne Herz), Sternchen eines gezählten Faktors, getröstet nach einem verlorenen Spiel, brave Gewohnheiten (Verbeugung nach dem Essen, „gute Nacht“-Wiegen mit dem Blättchen, Ball zur Seite stupsen) |
| Berührung | Antippen je Charakter und Stelle (genießen, hüpfen, Herzen), Ziehen und Nachwabbeln, in die Hand lehnen |
| Spiel | hüpfen links und rechts, jubeln, enttäuscht, Freude je Charakter mit Zurückschubsen, erfüllter Wunsch, Fund, Schnaufen eines rundlichen Mochipo, Kunststücke, Schwung holen, plumpsen |
| Schlaf | müde gähnen, Augen reiben, einnicken, ins Bett kuscheln; im Schlaf angetippt ein Auge halb auf, grummeln, weiterschlafen; Aufwachen ohne eigene Reaktion (die Stimmung wechselt, wenn das Licht angeht) |
| Einfälle | herumhüpfen und zurück (im Zimmer und auf der Wiese weiter), wackeln, umschauen, allein mit dem Ball spielen, hinter der Lampe ducken und hervorlugen, dösen (im Zimmer auf der Turnmatte), gelernte Kunststücke zeigen, Einfälle je Vorliebe |
| Begrüßung | freuen in drei Größen, matt freuen bei Hunger, Traurigkeit oder Krankheit, im Schlaf murmeln; kein Schmollen |
| Lebenszyklus | Ei kippelt und klopft, Schlüpfen, Vorboten, Entwicklung, Erblühen, Altwerden, Abschied als Licht |
| Urlaub | Mochipo schläft unter einer Patchwork-Decke, die mitatmet |

**Stimmungen.** Die Szene wählt aus dem Zustand des Kerns die dringendste Stimmung (`MOOD_RULES` in `src/scene/expression.ts`, von oben nach unten); passt keine, ist Mochipo zufrieden.

| Stimmung | Wann | Körper | Augen | Extras |
| --- | --- | --- | --- | --- |
| Schlafend | Schlaf, Urlaubs-Modus | langsames Atmen | zu | Schlaf-Bläschen, Schnarchen |
| Kritisch | kritisch | sehr blass, kaum Bewegung | halb zu | Schweißtropfen |
| Krank | krank | blass, zittert | Spiralen | – |
| Bettelnd | Quengeln um Naschen oder Aufbleiben | wiegt sich | groß, feucht | – |
| Quengelig | Quengeln gegen Baden oder Medizin | plustert sich auf | zusammengekniffen | Dampfwölkchen |
| Stolz | stolzer Moment | hält den Kopf hin | lachende Bögen | Funkeln |
| Geknickt | nach einem verlorenen Spiel | hält den Kopf hin | groß, feucht | Träne; Streicheln tröstet |
| Traurig | Sattheit oder Laune 0 | zerfließt flach | groß, feucht | Träne |
| Hungrig | Sattheit 1 | sackt ein, Mund geht auf und zu | offen | – |
| Müde | letzte Stunde vor der Schlafzeit, morgens nach einer zu kurzen Nacht | nickt weg | halb zu | – |
| Verlegen | zwei oder mehr Flecken | ruhig | lachende Bögen | Schweißtropfen |
| Fröhlich | Laune 4 und Sattheit mindestens 3 | hüpft, federt nach | lachende Bögen | Funkeln |
| Zufrieden | sonst | ruhiges Atmen, leichtes Wabbeln | offen, blinzelt | – |

Dazu **beleidigt**, gesteuert von der Regie statt vom Kern: Ist Hunger oder Traurigkeit eine Weile zu sehen und der Spieler tut derweil anderes, dreht Mochipo sich halb weg (Augen zu). Nie wegen Abwesenheit.

**Charakter.** Die Charakterzüge aus dem Stil-Baum sieht man: was Mochipo von sich aus tut, wie es sich bewegt (Tempo, Sprunghöhe, Wabbeligkeit), wie es auf den Finger reagiert (ein verschmustes lehnt sich in die Berührung) und wie es beim Öffnen begrüßt. Der Kern berechnet nur die Charakterzüge; die Szene setzt sie um.

**Eigenheiten statt starrer Charaktere:** Drei Bewegungs-Charaktere (ruhig, verspielt, verschmust) geben Tempo, Stimme und Grundton; verspielt wirkt, wer flink oder neugierig ist. Jeder Bewegungs-Charakter hat einen festen Bewegungs-Fingerabdruck (Blinzeltakt, Tempo, leichte Schieflage, Stimmlage); alle Mochipos mit demselben Charakter teilen ihn (**offen:** ob er stattdessen am Startwert des einzelnen Mochipo hängen soll). Dazu zeigt jede Vorliebe eigene Einfälle und kleine optische Merkmale, je stärker, desto deutlicher; Züge mischen sich (`src/scene/quirks.ts`): flink hüpft öfter und federt mehr, neugierig späht umher und blinzelt seltener, die Wasserratte macht Bläschen und glänzt nass mit Tröpfchen, fleißig übt von selbst ein Stück Purzelbaum und steht straffer, der Genießer leckt sich die Lippen und hat rosigere Bäckchen, verschmust wiegt sich mit Herzen und ist weicher. Brav zeigt sich sichtbar, nicht nur als Fehlen von frech: Ein braves Mochipo (ab 50 % Erziehung, mit steigender öfter) verbeugt sich nach dem Essen, wiegt sich beim Licht aus zum „gute Nacht“ und stupst den Ball nach dem Spielen zur Seite. Der Senior wird mit jedem Tag ruhiger.

**Augen:** offen, Lachen, zu, Spirale, groß-feucht (traurig, gerührt, geknickt, bettelnd) und zusammengekniffen (quengelig, verweigert, Anstrengung beim Turm, Seife beim Rubbeln). „Halb zu“ ist ein Lid über offenen und feuchten Augen: Es deckt das Auge von oben ab, mit einem Strich in der Konturfarbe, stufenlos (müde, kritisch, Blinzeln, „ein Auge auf“). Die Glanzpunkte sind eine eigene Ebene und zittern bei feuchten Augen, nicht bei „Bewegung reduzieren“.

**Effekte:** Herz, Tropfen (Träne), Funkeln, Bläschen (Schlaf), Wölkchen (Dampf), Lobestern, Schweißtropfen, Schaum, Bissen – je ein Bild aus Blender. Herzen, Sterne, Wölkchen und Schlaf-Bläschen sitzen am Ankerpunkt über dem Blättchen, Schweiß an der Stirn, Tränen abwechselnd an beiden Augen.

**Formen:** Formen einer Vorliebe tragen über die Stufen dieselbe Leitfarbe, ihr Leitmerkmal wächst; Kinderformen bündeln mehrere Vorlieben (Mischfarbe). Mochipo wächst sichtbar von Stufe zu Stufe; Baby und Kind in klarer Grundform, Erwachsene klar unterscheidbar, Reife- und Geheimformen besonders. Andenken hängen als kleine Anhängsel an Kopf und Wangen.

**Gewicht:** Rundlich ist Mochipo breiter, tiefer und schwerer im Wackeln, läuft langsamer, hüpft niedriger, holt bei Kunststücken länger Schwung und schnauft nach einem Spiel, einer Übung und einer Serie von Balltreffern; leicht ist es schmaler und höher. Es hat nicht seltener Einfälle, sondern öfter solche, die zurückführen: Bewegungs-Wünsche zählen dreifach und kommen doppelt so oft, Kuchen-Wünsche gar nicht.

**Ruhige Bewegung:** Bei „Bewegung reduzieren“ kein Springen, kein Funkeln, kein Nachwabbeln (`src/scene/motion.ts`), in der Bedienung keine Endlos-Animation.

### Bewusst so

Was leicht wie ein Fehler aussieht, aber gewollt ist: Eine Niederlage beendet einen laufenden stolzen Moment. Im Schlaf und beim Abschied ist Mochipo nie blass. Nach einem Nein beim Aufbleiben schläft es gleich ein; dann gibt es nichts zu loben. Ist es nach einer Dosis Medizin noch krank, zeigt es „krank“ statt „stolz“. Mochipo lacht den Spieler nie aus.
