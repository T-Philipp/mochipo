# Konzept Mochipo

Die Regeln des Spiels, wie sie gelten: Werte, Pflege, Lebenszyklus, Zeit, dazu die Liste der späteren Versionen. Wie es aussieht, sich bedient und klingt, steht in `docs/design.md`; warum es so ist, in `docs/entscheidungen.md`; die Technik in den READMEs der Ordner. Änderungen nur nach Entscheidung von Philipp. Alle Zahlen stehen in `src/core/balance.ts`; sie sind Startwerte und Platzhalter, bis die Testwoche und der Lebenslauf-Simulator sie einstellen. Weicht dieses Dokument vom Code ab, gilt der Code.

## Überblick

Mochipo ist ein Tamagotchi-artiges Spiel als Web-App: Man zieht ein glibberiges Gelee-Mochi vom Ei bis ins hohe Alter groß. Wie man es pflegt, bestimmt, wozu es sich entwickelt. Version 1 läuft komplett lokal im Browser, ohne Server, ohne Anmeldung.

**Zielgruppe:** Philipp, Familie und Freunde, Kinder ab etwa acht Jahren eingeschlossen. Alle können lesen; trotzdem soll das Spiel ohne Lesen funktionieren. Dass es bekannter wird, ist möglich, aber kein Ziel.

**Version 1 umfasst:**

- ein Tier pro Gerät, vom Ei bis zum Tod, danach ein neues Ei
- Pflege-Aktionen, Pflegefehler, Krankheit, Schlaf und Tod
- Entwicklung über sechs Stufen mit 23 Formen, je nach Spielstil und Pflege
- Urlaubs-Modus: Mochipo pausiert begrenzt
- Ausdruck der Gefühle über einen Ausdrucks-Baukasten (Ebenen aus Blender, im Browser verformt)
- Galerie „Bisherige Gefährten“ mit freigeschalteten Formen
- installierbar als PWA, offline-fähig
- alle Texte übersetzbar angelegt (Version 1 nur Deutsch)

**Nicht in Version 1:** Push-Nachrichten (Entscheidung nach der Testwoche), Export und Import, Umzugs-Code per QR, Besuche zwischen Tieren, Anmeldung oder Konten, Programmier-Features, Werbung, Tracking, SEO. Export und Import gibt es nicht, weil sich damit das Mochipo eines anderen Kindes kopieren ließe und ohne Server und Konten nichts das verhindert: Mochipo lebt in seinem Gerät, wie beim Tamagotchi.

## Spielmechanik

Mochipo hat sechs Werte, die mit der Zeit sinken oder steigen. Der Spieler hält sie mit sieben Aktionen im grünen Bereich. Wer zu lange nicht reagiert, sammelt Pflegefehler. Die Fehler steuern Gesundheit und Lebensdauer; die Form bestimmt der Spielstil (siehe Lebenszyklus).

### Werte

| Wert | Bereich | sichtbar? | Was ihn ändert |
| --- | --- | --- | --- |
| Sattheit | 0–4 | ja, als Blase | sinkt mit der Zeit; Mahlzeit +1, Snack +1 |
| Laune | 0–4 | ja, als Blase | sinkt mit der Zeit; Spiel gewonnen +2, verloren +1 (Blüten fangen, Verstecken, Seifenblasen, Rezept, Spiegelspiel); Ballspielen je Treffer ein Viertel (vier Treffer +1, im Zimmer und auf der Wiese); gelungene Übung auf der Turnmatte +1; Streicheln +1 höchstens einmal je Stunde; Snack +1 |
| Häufchen | 0–4 | ja, im Bild | entstehen nach dem Essen: das erste 2 Minuten danach, weitere aus derselben Fütterung je 20 bis 40 Minuten nach dem vorigen. Sie erscheinen nur, während jemand da ist, sonst kurz nach dem nächsten Öffnen; während niemand da ist, läuft nur die Zeit bis zum ersten, die übrigen kommen verteilt über den Besuch. Saubermachen entfernt alle, auch im Schlaf |
| Gewicht | in Gramm, gerechnet in Prozent vom Normalgewicht der Stufe | ja, im Status | Mahlzeit +2 %, Snack +10 %, Spiel und Übung −4 %, Ball −1 % je Treffer (Abnehmen nur bis zum Normalgewicht); wach Stoffwechsel zurück zum Normalgewicht, bei leerer Sattheit darunter (siehe „Gewicht mit Folgen“) |
| Erziehung | 0–100 % | ja, im Status | aus vielen Faktoren; es zählt nur, was Mochipo etwas beibringt: Nein beim Quengeln +4 %, Loben im stolzen Moment +2 % (höchstens einmal je Stunde und dreimal am Tag); je höchstens einmal am Tag +1 %: rechtzeitig ins Bett, Kunststück geübt, nach einem verlorenen Spiel getröstet, erste Mahlzeit des Tages ohne vorher zu naschen. Nachgeben −6 %, Quengeln übergehen −2 % (nur, solange jemand da ist). Zu Beginn 0 % plus das Angeborene (0 bis 50 % in Schritten von 5) |
| Gesundheit | gesund / krank / kritisch | ja, über Animation | siehe Krankheit |

Verborgen und nur intern: **Pflegefehler** (Zähler pro Stufe und gesamt), **Zuwendung** (Tage, an denen gespielt, Ball gespielt, geübt, gelobt oder gestreichelt wurde, je Stufe gezählt; dazu gezähltes Streicheln) und **Charakterzüge** (siehe Lebenszyklus). Die Zahlen beim Nachgeben und bei den täglichen Faktoren sind mit dem Simulator eingestellt: Mit −4 % fürs Nachgeben wurde ein nachgiebiges Mochipo kaum frech, mit +2 % je Routine waren Fleißige an Tag 7 voll erzogen statt gegen Ende der Jugend.

### Aktionen

1. **Füttern:** Mahlzeit oder Snack. In der Küche stehen zwei Gerichte zur Wahl (Reis, Suppe, Obst wechseln reihum), dazu ein Cupcake als Snack; jedes Mochipo hat ein Lieblingsessen. Ist die Sattheit voll, verweigert Mochipo die Mahlzeit. Snacks nimmt es immer: Sie machen satt und froh, aber dick und in Mengen krank.
2. **Spielen:** drei kleine Spiele an zwei Orten und ein Küchenspiel. Auf der Wiese startet ein Tipp auf den Blütenbaum „Blüten fangen“: Blüten trudeln vom Himmel, Mochipo fängt sie durch Ziehen oder Tippen links und rechts. Es wird immer schneller, später kommen Schübe; ab und zu fällt eine goldene Blüte, schneller und drei Punkte wert. Nach drei verpassten ist Schluss, spätestens nach 45 Sekunden; ab zehn Punkten gewonnen. Ebenfalls auf der Wiese „Verstecken“ (ein Hütchenspiel: Man sieht, hinter welchen der drei Büsche Mochipo hüpft, dann tauschen die Büsche die Plätze; dreimal, je ein Versuch, ab zwei gefundenen gewonnen), im Bad „Seifenblasen“ (24 Blasen in 18 Sekunden, ab 15 geplatzten gewonnen; drei Treffer kurz nacheinander ergeben eine große Blase, die beim Platzen alle in der Nähe mitnimmt), in der Küche ab der Jugend „Rezept“ (siehe „Etwas zu tun“). Jedes Spiel wird mit dem Können schwerer (drei Stufen: „Blüten fangen“ beginnt schneller; mehr und schnellere Tausche; schneller steigende Blasen und ein höheres Ziel, 17 und 19; längere Rezepte) und mit jeder verlorenen Runde wieder leichter; die Stufe merkt sich jedes Mochipo. Die meisten Punkte einer Runde sind der Rekord dieses Mochipo und werden gefeiert, wenn er fällt. Auch Verlieren hebt die Laune ein wenig. Ist die Laune schon voll, zählt eine Runde nicht, gespielt werden darf trotzdem. Krank startet kein Spiel. Dazu liegt im Zimmer und auf der Wiese ein Ball: Trifft er Mochipo, ist das Ballspielen, eine kleine Belohnung, deutlich weniger als ein Spiel.
3. **Saubermachen und Baden** (zwei Ursachen, eine Blase): Häufchen macht man im Zimmer weg, auch im Schlaf. Beim Spielen, beim Ballspielen und beim Naschen bekommt Mochipo manchmal Flecken (Matsch, Gras, Krümel; höchstens drei; je Spielrunde 33 %, je Balltreffer 8 %, je Snack 20 %). Im Bad schrubbt man sie mit dem Schwamm einzeln ab, mit kurzen Strichen oder durch Antippen; der letzte bringt Seifenblasen und Freude. Flecken sind kein Pflegefehler und machen nicht krank, ab zwei ist Mochipo etwas unzufrieden. Die Sauberkeits-Blase zeigt beides zusammen und führt zuerst zu den Häufchen.
4. **Medizin:** heilt Krankheit, je nach Schwere ein oder zwei Dosen. Auch „kritisch“ durch Krankheit heilt nur Medizin. Bei Krankheit erscheint sie an jedem Ort.
5. **Licht aus/an und ins Bett bringen:** Licht aus ist ab der Zubettgehzeit erlaubt, drei Stunden vor der Schlafzeit: Wer um 19 oder 20 Uhr zum letzten Mal vorbeischaut, bringt auch den Erwachsenen schon ins Bett, ohne dass er später bei Licht schläft. Im Dunkeln schläft Mochipo binnen einer Minute ein und schläft bis zum Morgen; Licht an weckt es wieder. Müde sieht es nur in der letzten Stunde vor der Schlafzeit aus (mit dreien wäre es den ganzen Abend starr) und ist dann lebendig müde: gähnt, reibt sich die Augen, nickt ein, kuschelt sich beim Kraulen in die Hand. Morgens geht das Licht von selbst an.
6. **Nein sagen und Loben:** Mochipo quengelt, wenn es etwas will, das gerade nicht gut ist – satt naschen, zur Schlafenszeit weiterspielen, nicht baden, keine Medizin. Naschen würfelt der Takt (bei 0 % Erziehung im Schnitt alle sechs wachen Stunden, bei 100 % alle 20, erst ab Sattheit 3); ein sattes Mochipo will außerdem beim Ankommen des Spielers manchmal naschen (bei 0 % Erziehung bei jedem zweiten Besuch, bei 100 % bei jedem siebten), sonst sähe ein Spieler das Quengeln nur rund dreimal je Leben. Nicht baden, keine Medizin und weiterspielen entstehen, wenn man den Handgriff versucht (bei 0 % Erziehung in 35 % der Fälle, bei 100 % nie). Nach dem Beginn eines Quengelns kommt eine Stunde lang kein neues, damit der Spaß nicht verloren geht. Die Quengelblase ist zackig. Das ✕ daneben ist Nein, hebt die Erziehung und holt einen verweigerten Handgriff nach. Ein Tipp auf die Blase ist Nachgeben: Mochipo bekommt, was es will, mit der natürlichen Folge, und wird frecher – Snack mit Gewicht; eine Stunde länger wach (danach geht das Licht von selbst aus), morgens eine Stunde müde und schlechter gelaunt; beim Baden 5 Minuten und bei der Medizin eine Stunde lang lässt es den Handgriff nicht zu. Wer das Quengeln zehn wache Minuten übergeht, solange er da ist, verliert etwas Erziehung. Nach einem Nein schmollt Mochipo kurz, beruhigt sich und hält den Kopf hin – das ist ein stolzer Moment, Antippen lobt. Weitere stolze Momente: nach einem gewonnenen Spiel oder genommener Medizin (je zehn Minuten). Nach einem verlorenen Spiel ist es zehn Minuten lang geknickt und hält den Kopf hin; Streicheln tröstet. Erziehung entsteht aus Grenzen (Nein), Routinen (rechtzeitig ins Bett, erst die Mahlzeit) und Ermutigung (Loben, Kunststück üben, Trost). Zählt ein Faktor, steigen neben Mochipos Kopf kleine Sternchen auf, beim Nein erst, wenn es sich beruhigt hat; so merkt ein Kind, was zählt. Loben außerhalb davon ist wirkungslos, aber ohne Abzug; ein Nein ohne Quengeln auch. Im Schlaf endet jedes Quengeln. Niedrige Erziehung hat Folgen: Mochipo quengelt öfter, lernt Kunststücke langsamer (unter 25 % in vier Übungstagen, ab 75 % in zwei, sonst drei) und braucht bei der Pflege manchmal einen zweiten Versuch; die Reifeform verlangt mindestens 50 % Erziehung. Alles lässt sich mit Beharrlichkeit wieder drehen. Frech ist die Folge von Nachgeben, kein liebenswerter Stil; ohne Spott, Mochipo lacht den Spieler nie aus.
7. **Streicheln:** Antippen von Mochipo; Kopf, Bauch und Seite reagieren verschieden. Es wabbelt, zählt zur Zuwendung, Laune +1 höchstens einmal pro Stunde.

### Pflegefehler

Ein Pflegefehler entsteht, wenn …

- Sattheit oder Laune länger als **5 Stunden** auf 0 stehen (jeder weitere 5-Stunden-Block zählt erneut). Von voll bis zum ersten Fehler vergehen so im Grundtakt rund 10 Stunden ohne Füttern und 11 ohne Zuwendung, ohne Besuch rund 15 und 17. Mit 3 Stunden sammelte selbst „dreimal am Tag“ 25 Fehler je Leben (Lebenslauf-Simulator),
- Häufchen länger als **4 Stunden** liegen bleiben,
- das Licht nach Beginn des Nachtschlafs länger als **1 Stunde** an bleibt (einmal je Nacht).

Gezählt wird in wachen Minuten. Deckel: höchstens ein Fehler je Art und Kalendertag am Ort („Ohne Besuch passiert wenig“).

### Beschäftigung und Besuch

**Etwas zu tun:** Wer drin ist, soll immer etwas zu tun haben und Abwechslung bekommen, nicht Ertrag oder Fortschritt („Niemand wird stundenlang den selben Ball werfen“), ohne dass daraus ein Rollenspiel wird – darum keine Währung und kein Tausch. Mochipo teilt kleine Wünsche in einer Gedankenblase mit (gekrault werden, den Ball zugeworfen bekommen, einen Snack, Verstecken, Blüten fangen, Seifenblasen, kochen, „üben?“ einmal am Tag); erfüllt freut es sich, das ✕ daneben heißt „nicht jetzt“, ohne Folgen. Freude zeigt Mochipo jedes Mal etwas anders, je Charakter, manchmal schubst es den Ball zurück. Lässt man es in Ruhe, tut es von sich aus etwas (zur Seite hüpfen, allein mit dem Ball spielen, ein gelerntes Kunststück zeigen, nach 45 Sekunden Ruhe dösen). Nach einer gewonnenen Runde findet es zu 40 % ein neues Fundstück (Muschel, Stein, Feder, Kleeblatt, Murmel, Sternchen), das danach im Zimmer vorn am Boden liegt; die Funde gehören zum jeweiligen Mochipo. Dazu gibt es vier späte Funde (Eichel, Knopf, Schlüssel, Meerglas), die nur Erwachsene finden, höchstens einen alle fünf Tage, damit sie sich über die Erwachsenenzeit verteilen; sie stehen auf einem Wandbrett, das ab der Erwachsenenzeit im Zimmer hängt, auch leer. **Küchenspiel „Rezept“** (ab der Jugend, Start als Wunsch „kochen“): Teller und Kuchen gehen weg, links steht ein Topf, vorn liegen vier Zutaten (Möhre, Pilz, Tomate, Brokkoli). Mochipo denkt in einer Gedankenblase nacheinander an zwei bis vier davon; man wirft sie in derselben Reihenfolge in den Topf. Eine falsche beendet die Runde, ist alles drin, kostet Mochipo mit Herzen. Es zählt für die Laune wie die anderen Spiele und voll auf „Genießer“, macht nicht satt und ändert das Gewicht nicht, sonst wäre es ein zweites Füttern. So hat die Küche als einziger Ort auch ein Spiel, und „Genießer“ wird man nicht nur durch Kuchen. **Spiegelspiel** (für Erwachsene, Start am runden Spiegel im Bad oder als Wunsch): Mochipo macht drei oder vier Gesichter vor, man stellt jedes an Augen und Mund nach; der zweite Fehler beendet die Runde. Es zählt für die Laune wie die anderen Spiele und voll auf „verschmust“, das Gewicht ändert es nicht.

**Etwas, das wächst:** Mochipo lernt über Tage Kunststücke: Purzelbaum und Pfannkuchen ab der Kind-Stufe, Sternsprung ab der Jugend, als Erwachsener Turm, Wackeltanz und Doppelsalto, je Woche der Erwachsenenzeit eins, damit die lange Zeit immer wieder Neues bringt; als Senior sind alle offen. Auf der Turnmatte im Zimmer übt man mit ihm: Wer im richtigen Moment tippt, hilft ihm. Je Kunststück und Tag zählt eine Übung (ab zwei Treffern in drei Versuchen), nach drei Übungstagen sitzt es (siehe Erziehung). Ein verpasster Tag kostet nichts, Gelerntes bleibt. Ist alles gelernt, was gerade dran ist, gibt es auf der Matte die **Kür des Tages**: eine Folge aus drei bis fünf gelernten Kunststücken, jeden Tag eine andere, bei der es von Schritt zu Schritt schneller geht und einer danebengehen darf. Jede geschaffte Kür zählt wie eine Übung (Laune, Abnehmen, Zuwendung, „fleißig“), die erste am Tag wird groß gefeiert. Gelernte Kunststücke zeigt Mochipo von sich aus, auch nach etwa jeder zweiten Begrüßung, und sie stehen auf der Erinnerungskarte. Belohnt wird das Wiederkommen, nicht das Durchspielen; keine Währung. Die Kunststücke gehören zum jeweiligen Mochipo, der Kern kennt sie nur als Übung.

**Neues bei jedem Besuch:** Nach einer Pause (ab 30 Minuten) bringt jeder Besuch ein kleines Ereignis, das man antippen kann, selten (25 %) nach zwei Minuten ein zweites; nie zweimal hintereinander dasselbe. Im Zimmer ein Vogel auf der Lampe, ein Traum am Morgen; an jedem Ort ein Schmetterling, der sich auf Mochipos Blättchen setzt; im Zimmer und auf der Wiese ein Marienkäfer, der auf Mochipo landet (Antippen kitzelt); an Lebenstag 10, 20, 30, 40 und 50 ein kleiner Jubel bei der Begrüßung. Auf der Wiese das Wetter, einmal je Besuch: im Winter (Dezember bis Februar) Schnee, im Herbst (September bis November) fallende Blätter, außerhalb des Winters mit 20 % ein kurzer Regenschauer (nur, wenn kein Spiel läuft) mit einer Pfütze danach, in die Mochipo hüpft (eine Wasserratte mit Herzen). Nur Freude und Abwechslung, nichts zu sammeln, keine Wirkung auf Mochipo. Anlass war Philipps „ok die Blasen sind voll, dann kann ich ja wieder die App zu machen“: Volle Blasen sollen nicht „fertig“ heißen. Darum funkeln über der Turnmatte zwei Sterne, solange heute noch eine Übung oder die Kür zählt; eine fünfte Blase gibt es nicht.

**Ohne Besuch ruhiger:** Solange jemand da ist (die App ist sichtbar oder jemand hat in den letzten fünf Minuten etwas getan), sinken Sattheit und Laune dreimal so schnell; ist niemand da, halb so schnell. Wer drin ist, hat etwas zu tun; wer weg ist, findet kein ausgehungertes Mochipo. Häufchen, Schlaf und die Fristen der Pflegefehler bleiben davon unberührt.

**Ohne Besuch passiert wenig:** Pflegefehler sind gedeckelt (höchstens einer je Art und Tag). Quengeln kostet in der Abwesenheit nichts. Wer es übergeht, solange er da ist, verliert etwas Erziehung; ein Pflegefehler ist das nicht.

**Balancing-Ziel:** Wer dreimal am Tag schaut, pflegt gut. Vernachlässigung entsteht erst über Tage. Seltene Formen gibt es nur bei sehr guter Pflege.

### Schlaf

Jede Stufe hat feste Schlafzeiten: Baby 19–6:30 Uhr, Kind 20–6:30 Uhr, Jugend 21–6:30 Uhr, Erwachsen und Senior 22–6:30 Uhr, die Geheimform `secret-moon` 23–9 Uhr. Wer vor der Schule oder Arbeit vorbeischaut oder abends spät nach Hause kommt, soll füttern können. Keine Einstellung durch den Spieler. Die Schlafzeiten gelten in Ortszeit. Im Schlaf sinken Sattheit und Laune nur mit 20 % der normalen Geschwindigkeit, die Fristen bis „kritisch“ und bis zum Tod ruhen, und außer dem Licht gibt es keine Pflegefehler. Nickerchen gibt es nicht. Wecken ist nicht möglich: Licht an weckt nur ein Mochipo, das in der Zubettgehzeit ins Bett gebracht wurde; im Schlaf angetippt, rüttelt es sich kurz wach (blinzeln, grummeln, ein Auge auf) und schläft weiter, ohne Folgen im Kern.

**Offen: Morgenbesuch weckt.** Ein Besuch kurz vor der Aufwachzeit, etwa in der letzten Stunde, könnte Mochipo wecken („Guten Morgen“). Das wäre natürlicher als jede feste Uhrzeit: Wer früh aus dem Haus muss, fände kein schlafendes Mochipo mehr vor. Neue Mechanik, noch nicht entschieden (Merkliste für das Balancing).

### Urlaubs-Modus

Der Spieler kann Mochipo begrenzt pausieren. In der Pause altert es nicht, und es passiert nichts. Dafür sind im Kern Lebenszeit und Uhrzeit getrennt: Alter und Stufen zählen gelebte Minuten, die Schlafzeiten hängen an der Uhr. Der Schalter liegt in den Einstellungen. Eine Pause dauert höchstens 14 Tage und endet dann von selbst. Solange Mochipo kritisch ist, lässt sie sich nicht einschalten. Wie die Pause aussieht, steht in `docs/design.md`. Eine Sperrfrist zwischen zwei Pausen gibt es nicht (offene Frage, nach der Testwoche).

### Krankheit

Mochipo kann krank werden durch: Häufchen, die zu lange liegen (50 %), mehr als acht Snacks innerhalb von 24 Stunden (15 % je weiterem Snack; ein rundliches Mochipo schon ab dem achten), oder einen Pflegefehler bei Sattheit (25 %). Jeder Auslöser würfelt über einen eigenen Kanal des deterministischen Zufalls. Wer mäßig nascht, wird praktisch nie krank, wer überwiegend Snacks gibt, etwa alle zwei Tage. Jede zweite Krankheit ist schwer und braucht zwei Dosen. Krank spielt Mochipo nicht (Aussehen: Stimmung „krank“ in `docs/design.md`). Unbehandelt wird es nach **12 wachen Stunden** kritisch.

### Tod

- **Kritisch** wird Mochipo, wenn es seit 12 wachen Stunden unbehandelt krank ist oder seit 12 wachen Stunden Sattheit 0 hat. Geheilt wird nach Ursache: eine Mahlzeit (oder ein Snack) bei Hunger, Medizin bei Krankheit.
- **Stirbt**, wenn es danach weitere **30 wache Stunden** kritisch bleibt. Die Fristen ruhen im Schlaf: Vom ersten Problem bis zum Tod vergehen 42 wache Stunden, von der letzten Mahlzeit rund drei Tage Uhrzeit. Ein voller Arbeitstag gefährdet Mochipo nicht, ein vergessenes Wochenende überlebt es kritisch. Für längere Abwesenheit gibt es den Urlaubs-Modus.
- **Am Lebensende** stirbt es auch bei bester Pflege, als Senior und ganz friedlich.
- **Der Weg dahin:** Sterben kann Mochipo nur, wenn man es bewusst ignoriert. Bis dahin zeigt es über Emotionen wie „beleidigt“, was los ist; es wieder aufzupäppeln darf Spaß machen (eigene Freude „wieder gesund“). Sofort bestraft wird nicht.
- **Darstellung:** familienfreundlich, ohne Grab; danach eine Erinnerungskarte und ein neues Ei (Ablauf „Abschied“ in `docs/design.md`).

## Lebenszyklus und Entwicklungsbaum

**Stil-Baum statt Fehlerleiter:** Die Form zeigt, wie man gespielt hat. Die Pflegequalität bestimmt, wie gesund und alt Mochipo wird. Keine Form ist eine Strafe.

### Leitmotiv: das Blättchen

Auf Mochipos Kopf wächst ein Blättchen, das den Lebenslauf erzählt:

| Stufe | Blättchen | Figuren |
| --- | --- | --- |
| Ei | – | `egg` |
| Baby | Keim | `baby` |
| Kind | zwei Blätter | vier Formen |
| Jugend | Knospe | sechs Formen |
| Erwachsen | Knospe, je Form anders | neun Formen und drei Geheimformen |
| Reifeform | die Knospe blüht auf | keine neue Figur: Fassung `bloom` des Blättchens |
| Senior | die Blüte wird zur Pusteblume | keine neue Figur: Fassung `seed`, im Browser verblasst |

Am Ende steigt das Licht wie ein Samen auf. Zusammen sind das 23 Figuren plus Ei.

### Charakterzüge

Mochipo sammelt verdeckt Züge aus dem Spielstil. Jeder ist eine Zahl von 0 bis 1; wie sie berechnet werden, steht in `src/core/balance.ts`, `src/core/likes.ts` und `src/core/traits.ts`.

**Vorlieben statt Mengen:** Gezählt wird, *womit* ein Kind Mochipo freiwillig Freude macht, nicht wie viel; wer viel und wer wenig spielt, zählt gleich. Jede Beschäftigung (Spiel, Spielzeug, Kunststück, Streicheln, Kuchen, Gericht) steht in einem **Katalog** (`activities` in `src/core/forms.ts`) und sagt, auf welche Vorlieben sie einzahlt. Ein neues Spiel, Gericht oder Spielzeug ist ein neuer Eintrag; die Regeln bleiben (Philipp: „Kommt ein neues Spiel, Essen, Ort dazu, soll sich das genauso ins Spiel integrieren und Auswirkungen haben wie die bisherigen.“). Ein Test stellt sicher, dass alles, was die Oberfläche anbietet, im Katalog steht (`src/ui/game/activities.test.ts`). Pflicht (Waschen, Saubermachen, Medizin, Licht) zählt nicht als Vorliebe. Beim Essen zählt das gewählte Gericht schwach, weil gegessen werden muss (Reis → fleißig, Suppe → verschmust, Obst → flink; Annahme). Der Ball zählt ebenso schwach und höchstens einmal je Stunde, weil er überall bereitliegt und nebenbei angetippt wird. Gelesen wird der Anteil jeder Vorliebe an allem, mit einer Dämpfung, solange wenig geschah; jüngere Tage zählen mehr (Halbwertszeit zwei Tage), so kann sich Mochipo mit dem Kind verändern. Anlass: Vorher nahmen normale Spieler fast alle denselben Weg, zwei Geschwister mit normaler Pflege bekamen dieselben Formen.

**Angeborenes Temperament:** Jedes Mochipo bringt aus seinem Startwert eine kleine zufällige Neigung mit – je Zug höchstens 0,15 –, dazu eine eigene Erziehung zu Beginn und eine **Begabung**: Eine zufällige Vorliebe ist mit 0,35 bis 0,65 viel stärker angeboren. So bekommt dasselbe Kind beim nächsten Ei meist ein anderes Mochipo, auch wenn es genauso spielt; wer etwas deutlich öfter tut als alles andere oder klar erzieht, kommt gegen die Begabung an. Kommt die Form von der Begabung und wurde etwas anderes gespielt, steht das bei der Entwicklung als Grund („Das ist ihm angeboren: …“). Für Geheimformen und die Reifeform zählt das Angeborene nicht.

| Zug | wächst durch |
| --- | --- |
| flink | Blüten fangen; Ballspielen und Obst nur schwach |
| neugierig | Verstecken |
| Wasserratte | Seifenblasen |
| fleißig | Kunststücke üben, Reis |
| verschmust | Streicheln (einmal je Stunde schwach, weil es zu jedem Besuch gehört; wer in der Stunde mehr als viermal streichelt, zahlt bis zum siebten Mal weiter ein, zusammen doppelt so viel), Spiegelspiel (für Erwachsene), Suppe |
| Genießer | das Küchenspiel „Rezept“ (ab der Jugend), Kuchen (nur schwach: Gegessen wird bei jedem Besuch) |
| brav oder frech | hohe oder niedrige Erziehung |
| Nachteule | Pflege überwiegend am Abend (18 bis 4 Uhr Ortszeit) |
| rundlich | das Gewicht (voll ab 180 % vom Normalgewicht) |

Die Züge zeigen sich auch im Verhalten (`docs/design.md`, „Charakter“). **Andenken:** Beim Verlassen einer Stufe behält Mochipo ein kleines Andenken seiner stärksten Vorliebe, wenn sie mindestens 0,375 erreicht. Es hängt als kleines Anhängsel an Mochipo (Schleifchen, Kleeblatt, Muschel, Stern, Herz, Keks), rechts und links am Kopf, dann an den Wangen, und bleibt durch alle Stufen. **Roter Faden:** Jede Vorliebe hat eine Leitfarbe und ein Leitmerkmal, das von Stufe zu Stufe wächst; so sieht ein Kind, wohin sein Mochipo sich entwickelt.

### Formen

Beim Wechsel der Stufe entscheidet der Stand der Züge. Jede Form der nächsten Stufe ist erreichbar; es gibt keine Pfade, die etwas verbauen. Jede Stufe ist eine echte Wahl. Die Form mit der stärksten Neigung gewinnt, wenn ihr Zug mindestens 0,3 erreicht und 0,05 Vorsprung hat (brav und frech zählen dabei mit 0,6). Beim Erwachsenen haben brav und frech eigene Formen. Ab 0,75 treten sie mit Gewicht 0,7 gegen die Vorlieben an: Volle Erziehung schlägt jede Vorliebe unter 0,75. Liegen Begabung und Gespieltes gleichauf, zählt das Gespielte. Sticht auch dann nichts heraus, entscheidet beim Erwachsenen eine deutliche Erziehung; sonst ist Mochipo auf jeder Stufe „ausgeglichen“. Ein fälliger Wechsel wartet, bis Mochipo wach ist.

| Stufe | Form | entsteht, wenn … |
| --- | --- | --- |
| Kind | `child-balanced` | nichts heraussticht (Ersatz) |
| Kind | `child-lively` | flink, neugierig oder frech am stärksten ist |
| Kind | `child-gentle` | verschmust, Genießer oder brav am stärksten ist |
| Kind | `child-splashy` | Wasserratte oder fleißig am stärksten ist |
| Jugend | `teen-balanced` | nichts heraussticht (Ersatz) |
| Jugend | `teen-wild` | flink oder frech am stärksten ist |
| Jugend | `teen-gentle` | verschmust oder brav am stärksten ist |
| Jugend | `teen-round` | Genießer oder rundlich am stärksten ist |
| Jugend | `teen-explorer` | neugierig oder fleißig am stärksten ist |
| Jugend | `teen-splashy` | Wasserratte am stärksten ist |
| Erwachsen | `adult-playful` | flink am stärksten ist |
| Erwachsen | `adult-explorer` | neugierig am stärksten ist |
| Erwachsen | `adult-swimmer` | Wasserratte am stärksten ist |
| Erwachsen | `adult-acrobat` | fleißig am stärksten ist |
| Erwachsen | `adult-gourmand` | Genießer oder rundlich am stärksten ist |
| Erwachsen | `adult-cuddly` | verschmust am stärksten ist |
| Erwachsen | `adult-dutiful` | die Erziehung hoch und keine Vorliebe stärker ist |
| Erwachsen | `adult-rascal` | die Erziehung niedrig und keine Vorliebe stärker ist |
| Erwachsen | `adult-balanced` | weder eine Vorliebe noch die Erziehung heraussticht |

Die Kind-Form wählt sich nach dem Baby-Tag. Darum gibt es Verstecken und Seifenblasen schon für das Baby: Gäbe es sie erst ab dem Kind, entstünde `child-splashy` nie.

**Geheimformen** haben Vorrang vor den übrigen Erwachsenenformen, wenn ihre Bedingung beim Erwachsenwerden erfüllt ist (die seltenste zuerst):

| Form | Bedingung | Hinweis in der Galerie |
| --- | --- | --- |
| `secret-star` | die beste Geheimform: Baby, Kind und Jugend ohne Pflegefehler, Erziehung mindestens 95 % (100 % wären nach einem schlechten Tag weg), Zuwendung an mindestens 9 der 10 Tage von Kind und Jugend, vielseitig: mindestens vier Vorlieben ab 0,4 (mehr nicht, weil sich das Spielen mit dem Küchenspiel auf sechs Vorlieben verteilt) | etwas mit einem Stern |
| `secret-heart` | sehr hohe Zuwendung über die ganze Jugend: an mindestens 6 ihrer 7 Tage, Kuscheln mit mindestens 36 % Anteil an allen Freuden und mindestens 25-mal gezähltes Streicheln in der Jugend (viermal am Tag reicht, dreimal nicht) | etwas mit Herzen |
| `secret-moon` | überwiegend am Abend gepflegt (Nachteule mindestens 0,7) | etwas mit Mond und Sternen |

Ein Tag Spielraum bei Stern und Herz, weil der Tag des Stufenwechsels je nach Uhrzeit der alten oder der neuen Stufe zufällt. Die beste Geheimform bekommt nur, wer etwas Besonderes getan und viel Arbeit hineingesteckt hat; ein normales Spiel ergibt eine normale Form.

**Reifeform:** Nach 14 Tagen als Erwachsener blüht die Knospe auf, wenn es in dieser Zeit höchstens drei Pflegefehler, mindestens zehn Tage mit Zuwendung und mindestens 50-mal gezähltes Streicheln gab (höchstens einmal je Stunde, also etwa vier Besuche am Tag; dreimal am Tag kommt auf 42) und die Erziehung bei mindestens 50 % liegt. Sonst bleibt die Knospe – ohne Strafe. Die Reifeform ist ein Erfolgserlebnis für besonders eifrige Spieler.

Weitere Regeln:

- Pflegefehler werden je Stufe und insgesamt gezählt; für die Lebensdauer zählt die Gesamtsumme.
- Der Spieler hilft dem Ei beim Schlüpfen: Jedes Antippen spart eine Minute der zehn.
- Besondere Momente warten auf den Besuch: Schlüpfen, Entwicklung, Reifeform und Abschied rechnet der Kern zum richtigen Zeitpunkt aus; gespielt werden sie beim nächsten Öffnen der App, genau ein Übergang vom zuletzt Gesehenen zum Jetzt (Abläufe in `docs/design.md`).
- Die Galerie zeigt ungesehene Formen als Silhouette mit einem kleinen Hinweis (Stufe, bei Geheimformen der Hinweis oben); die Reifeform zählt dort als eigene Entdeckung.
- Der Baum ist ein Graph aus Daten (`forms.ts`): Eine weitere Form oder Stufe ist ein neuer Eintrag. Das Aussehen der Figuren entsteht in `blender/formen.py`.

## Zeit-Simulation und Balancing

Die Simulation ist deterministisch: Aus Startwert, Pflege-Log und aktueller Uhrzeit ergibt sich immer derselbe Zustand, egal wie oft oder wann die App geöffnet wird.

- **Takt:** Schritte von 1 Minute Spielzeit. Beim Öffnen werden alle Schritte seit dem letzten Stand nachgeholt (8 Wochen ≈ 80.000 Schritte).
- **Zufall nach Minute, nicht nach Aufruf:** Jeder Wurf hängt nur von Startwert, Minutenindex und Kanal ab (zählerbasierter Zufall). Getrennte Kanäle je Ereignisart, damit neue Ereignisarten alte Würfe nicht verschieben.
- **Aktionen** werden mit Zeitstempel ins Pflege-Log geschrieben und in den Takt eingespielt.
- **Der Snapshot ist die Wahrheit.** Er speichert den zuletzt berechneten Zustand samt Regelversion. Das Log ist nur Tagebuch und wird nie über den Snapshot hinaus neu durchgerechnet. Ändern sich später Regeln oder Zahlen, gelten sie ab dem Snapshot – ein lebendes Tier verändert sich nicht rückwirkend. Jede Änderung an Regeln oder Zahlen erhöht deshalb die Regelversion (`RULES_VERSION`). Das Log wird nur angehängt, nie umsortiert oder gekürzt: Der Snapshot merkt sich, wie viele Einträge eingerechnet sind. Trifft eine ältere App auf einen Snapshot neuerer Regeln, rechnet sie nicht, sondern lädt sich selbst neu. Einem älteren Zustand ergänzt `migrate` fehlende Felder.
- **Ortszeit:** Der Kern kennt keine Uhr und keine Zeitzone. Die Oberfläche schreibt den UTC-Versatz beim Anlegen und bei jeder Änderung (Sommerzeit, Reise) als Eintrag ins Log.
- **Lebenszeit und Uhrzeit sind getrennt:** Alter und Stufen zählen gelebte Minuten (im Urlaubs-Modus stehen sie), Schlafzeiten hängen an der Uhr.
- **Uhr zurückgestellt:** kein Rückwärtsrechnen, die Simulation wartet. Ein Eintrag mit einem Zeitpunkt vor dem bisher Gerechneten wirkt „jetzt“, in der Minute des Snapshots, statt verloren zu gehen. Vorstellen der Uhr wird nicht abgefangen.
- **Vorausschau:** `predict` rechnet ohne Aktionen in die Zukunft – Grundlage für spätere Push-Nachrichten.
- **Ereignisse:** `simulate` liefert alle Ereignisse ungefiltert, jedes einmal beim Eintreten (Häufchen, hungrig, traurig, krank, kritisch, wieder gesund, Schlaf, Quengeln, Pflegefehler, Pause beendet, besondere Momente, abgelehnte Einträge). Was die Szene davon zeigt, entscheidet sie; eine Liste der Versäumnisse gibt es nicht.
- **Zeitraffer für Tests:** `/?zeitraffer` mit ×1, ×60 und ×600 und eigener Datenbank `mochipo-zeitraffer`; der Spielstand unter der normalen Adresse bekommt so nie Zeiten aus der Zukunft. Dort führt „Moment zeigen“ die großen Momente und den Installationshinweis vor, ohne den Spielstand zu ändern.

### Lebensphasen

| Stufe | Dauer | Formen |
| --- | --- | --- |
| Ei | höchstens 10 Minuten; der Spieler hilft beim Schlüpfen, dann geht es schneller | 1 |
| Baby | 1 Tag | 1 |
| Kind | 3 Tage | 4 |
| Jugend | 7 Tage | 6 |
| Erwachsen | 7–28 Tage, je nach Pflege; nach 14 Tagen kann die Reifeform aufblühen | 9 und 3 Geheimformen |
| Senior | 5 Tage | Variante der jeweiligen Erwachsenenform |

Gesamt: etwa 3,3 Wochen bei schlechter Pflege bis etwa 6,3 Wochen bei sehr guter. Lieber mehr Leben und mehr Formen in der Galerie als eine lange gleiche Erwachsenenzeit: Sie ist die längste Stufe, und jede Stufe soll etwas Neues bringen.

### Startwerte

| Größe | Baby | ab Kind |
| --- | --- | --- |
| Sattheit −1 alle | 30 Min | 75 Min |
| Laune −1 alle | 40 Min | 90 Min |
| Häufchen nach Mahlzeit | 2 Min | 2 Min |

Das ist der Grundtakt. Solange jemand da ist, sinken Sattheit und Laune dreimal so schnell, ohne Besuch halb so schnell (siehe „Ohne Besuch ruhiger“). Ohne Besuch ist eine volle Anzeige ab dem Kind damit nach rund 10 bis 12 Stunden leer (im Grundtakt 5 bis 6), der erste Pflegefehler kommt 5 Stunden danach. Drei Blicke am Tag reichen für gute Pflege. Das Baby schlüpft mit Sattheit 1 und Laune 2, damit die Hunger-Blase gleich zeigt, wofür sie da ist.

### Dauer der Erwachsenenphase

```
D_erwachsen = 21 − min(1,5 · F, 14) + min(Z, 7)   [Tage]
```

F = Zahl der Pflegefehler im ganzen Leben, Z = Zuwendungs-Bonus: ein Tag je fünf Tage mit mindestens einer Zuwendung, höchstens sieben. Ergebnis: 7–28 Tage. Die 21 Grundtage sind ein Platzhalter, entschieden wird nach der Testwoche. Die Reifeform erlaubt höchstens drei Fehler; wer so wenige hat, ist mindestens 16,5 Tage erwachsen und erlebt das Aufblühen nach 14.

### Gewicht mit Folgen

Wer viel nascht und wenig spielt, bekommt ein rundliches, träges Mochipo. Philipp: „Wenn ich ihn bewusst überfüttere und er isst und isst und isst, soll man das schon merken.“ Normalgewicht je Stufe: Baby 5 g, Kind 10 g, Jugend 20 g, Erwachsen und Senior 30 g.

- **Rechnung in Prozent:** Mahlzeit, Kuchen und Spiel ändern das Gewicht um einen Anteil vom Normalgewicht der Stufe; so wirkt ein Kuchen beim Baby wie beim Erwachsenen. Beim Stufenwechsel bleibt der Anteil. Gezeigt wird in Gramm.
- **Stoffwechsel:** Wach baut Mochipo ab, was über dem Normalgewicht liegt (1 % je Stunde und dazu 2 % vom Überschuss, so pendelt es sich ein), nie darunter. Spiel, Übung und Ballspielen helfen beim Abnehmen, aber nur bis zum Normalgewicht. Hungrig nimmt Mochipo nie langsamer ab als satt. Unter das Normalgewicht bringt allein der Hunger (leere Sattheit, wach, 3 % je Stunde), bis zur Untergrenze. Im Schlaf ruht beides.
- **Grenzen:** leicht unter 85 %, rundlich über 130 %; Spanne 50 bis 250 %. Gemessen mit dem Simulator: Wer bei Hunger füttert, bleibt bei rund 100 %; viel Kuchen ergibt rundlich, Vernachlässigung leicht.
- **Folgen in den Regeln:** Ein rundliches Mochipo verträgt weniger Kuchen (sieben statt acht am Tag, bevor es krank werden kann) und ist nach einem Kuchen schneller wieder hungrig (15 % des Wegs zur nächsten Stufe Sattheit sind gleich gegangen). Der Zug „rundlich“ spricht bei der Entwicklung für die runden Formen (`teen-round`, `adult-gourmand`); eine rundliche Form ist nicht schlechter.
- **Folgen in der Anzeige:** Rundlich sieht und bewegt sich Mochipo anders und hat öfter Einfälle, die zurückführen (`docs/design.md`, „Gewicht“). Ohne Spott: kein „dick“ in Texten, nichts Beschämendes, der Weg zurück ist sichtbar.
- Offen, nach dem Ausprobieren: Minispiele für ein rundliches Mochipo etwas schwerer, dafür zählen sie doppelt fürs Abnehmen.

## Spätere Versionen

- Push-Nachrichten: Entscheidung nach der Testwoche. Ohne Server geht es nicht. Vorgesehen ist ein kleiner Dienst mit anonymem Fahrplan: Das Gerät schickt nur seine Push-Adresse und die Zeitpunkte aus `predict()`, der Dienst sendet zur rechten Zeit, der Text entsteht im Service Worker. Kein Sync, keine Konten, kein Spielstand auf dem Server. Vorarbeit (nachgelesen 2026-12-15): Vercel Hobby erlaubt Cron nur einmal täglich (bis 59 Minuten Abweichung); Upstash QStash schickt kostenlos 1.000 Nachrichten am Tag, mit höchstens sieben Tagen Verzögerung. Wege: (A) Vercel plus QStash – kein zweiter Hoster für Code, aber ein Dritter sieht die verschlüsselten Aufträge; (B) alles zu Cloudflare – Cron im Minutentakt kostenlos, dafür Umzug von Hosting, DNS und Bot-Regeln; (C) Seite bei Vercel, kleiner Worker bei Cloudflare. Philipps Tendenz: (C) – es darf nichts kosten und muss sicher sein; 1.000 Nachrichten reichen nicht, sollte die ganze Schule spielen (300 Kinder × sechs Erinnerungen), und Cloudflare kennt er. Vor dem Bau klären: `tavra.de` liegt per Nameserver bei Vercel (ein Worker unter `tavra.de` braucht die Zone bei Cloudflare, sonst `workers.dev`); „nur Aufrufe von Mochipo“ lässt sich über die Herkunft nicht gegen Skripte durchsetzen – Schutz geben Ratenbegrenzung, Prüfung der Push-Adresse gegen die bekannten Push-Dienste und eine Obergrenze je Gerät; die Grenzen des kostenlosen Workers entscheiden, ob Cron mit Datenbank oder ein Wecker je Gerät passt. Datenschutz: Push-Adresse und Zeitpunkte liegen dann auf einem Server, ab da gilt sicher die DSGVO – Datenschutzerklärung ergänzen, Vertrag zur Auftragsverarbeitung mit dem Hoster (der von Vercel nennt die Enterprise-Bedingungen; ob er im Hobby-Tarif gilt, ist unklar), Einwilligung von Kindern (in Deutschland erst ab 16 allein wirksam); ob Name und E-Mail-Adresse als Kontakt genügen oder die Postanschrift nötig ist (Art. 13 DSGVO), vor einem größeren Kreis klären
- Umzugs-Code per QR für den Gerätewechsel
- Erbe über Generationen als Bedingung für weitere Formen. Dafür muss mehr von einem Leben bleiben: Heute löscht der Abschied Tier, Log und Snapshot, es bleibt nur die Erinnerung
- Besuche: zwei Mochipos treffen sich per Link oder QR
- weitere Minispiele, Jahreszeiten, Wetter (Schnee, Herbstblätter, Regen und ein Himmel nach der Uhrzeit auf der Wiese gibt es schon); weitere kleine Ereignisse wie ein Regenbogen nach dem Regen oder eine Seifenblase, die von selbst hereinschwebt
- Ein Kunststück je Vorliebe, etwa eine Fontäne für die Wasserratte, sodass jedes Leben andere Kunststücke zeigt
- weitere Sprachen per KI-Übersetzung, mindestens Englisch, Französisch und Spanisch; vorbereitet nach `src/i18n/README.md`, „Übersetzen mit KI“. Dazu gehört dann eine Sprachwahl in den Einstellungen (bisher nur aus dem Browser) und ein Blick, ob längere Texte überall Platz haben
- Play Store prüfen (Philipp: „ob eine googlePlay Store Einbindung möglich ist“), etwa als TWA; dann muss `/.well-known/assetlinks.json` an der Challenge der Firewall vorbei. Langfristig ist eine Einbindung in die Stores wohl der beste Weg, auch fürs iPhone: Teilen lässt sich bisher nur der Link, und im Safari-Tab löscht Safari den Spielstand nach sieben Tagen ohne Besuch. Vorarbeit (nachgelesen 2026-12-22): Google verlangt von neuen privaten Konten einen Test mit zwölf Personen über 14 Tage am Stück, dazu Datenschutzerklärung, Fragebogen zur Alterseinstufung und die Regeln für Familien-Apps; Apple lehnt bloß verpackte Websites ab. Beide verlangen eine Angabe zum Händlerstatus, bei Händlern stehen Anschrift und Telefon öffentlich im Store. Vorher rechtlich prüfen lassen: Anschrift, Alterseinstufung, Vertrag zur Auftragsverarbeitung mit Vercel im Hobby-Tarif
- Auslieferung über Pull Requests mit ausführlicher CI-Kette und allen Tests vor dem Merge statt Push auf `main`, falls der Nutzerkreis wächst und Fehler mehr Schaden anrichten
- Barrierearmut über das Nötigste hinaus: ruhige Fassungen der dunklen Hintergründe bei „Bewegung reduzieren“ (Sterne und Glühwürmchen stehen still); die Gerichte in der Küche nennen beim Vorlesen, was es gibt (heute „Mahlzeit“ und „Andere Mahlzeit“); Karten auf dem Hauptbildschirm (Erinnerung, „Neu anfangen“, Installationshinweis) nehmen den Fokus und schließen mit Escape; der unsichtbare Knopf „Mochipo streicheln“ zeigt sich, wenn er den Fokus hat
