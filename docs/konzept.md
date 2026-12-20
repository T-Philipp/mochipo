# Konzept Mochipo

Das Spiel, wie es gilt. Änderungen nur nach Entscheidung von Philipp; neue Entscheidungen zusätzlich in `entscheidungen.md`. Alle Zahlen stehen in `src/core/balance.ts`; sie sind Startwerte und Platzhalter, bis die Testwoche und der Lebenslauf-Simulator sie einstellen (Roadmap, Balancing aus der Testwoche). Weicht dieses Dokument vom Code ab, gilt der Code.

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
| Laune | 0–4 | ja, als Blase | sinkt mit der Zeit; Spiel gewonnen +2, verloren +1 (Blüten fangen, Verstecken, Seifenblasen, Rezept); Ballspielen je Treffer ein Viertel (vier Treffer +1, im Zimmer und auf der Wiese); gelungene Übung auf der Turnmatte +1; Streicheln +1 höchstens einmal je Stunde; Snack +1 |
| Häufchen | 0–4 | ja, im Bild | entstehen nach dem Essen: das erste 2 Minuten danach, weitere aus derselben Fütterung je 20 bis 40 Minuten nach dem vorigen. Sie erscheinen nur, während jemand da ist, sonst kurz nach dem nächsten Öffnen; während niemand da ist, läuft nur die Zeit bis zum ersten, die übrigen kommen verteilt über den Besuch. Saubermachen entfernt alle, auch im Schlaf |
| Gewicht | in Gramm, gerechnet in Prozent vom Normalgewicht der Stufe | ja, im Status | Mahlzeit +2 %, Snack +10 %, Spiel und Übung −4 %, Ball −1 % je Treffer (Abnehmen nur bis zum Normalgewicht); wach Stoffwechsel zurück zum Normalgewicht, bei leerer Sattheit darunter (siehe „Gewicht mit Folgen“) |
| Erziehung | 0–100 % | ja, im Status | aus vielen Faktoren; es zählt nur, was Mochipo etwas beibringt: Nein beim Quengeln +4 %, Loben im stolzen Moment +2 % (höchstens einmal je Stunde und dreimal am Tag); je höchstens einmal am Tag +1 %: rechtzeitig ins Bett, Kunststück geübt, nach einem verlorenen Spiel getröstet, erste Mahlzeit des Tages ohne vorher zu naschen. Nachgeben −6 %, Quengeln übergehen −2 % (nur, solange jemand da ist). Zu Beginn 0 % plus das Angeborene (0 bis 50 % in Schritten von 5) |
| Gesundheit | gesund / krank / kritisch | ja, über Animation | siehe Krankheit |

Verborgen und nur intern: **Pflegefehler** (Zähler pro Stufe und gesamt), **Zuwendung** (Tage, an denen gespielt, Ball gespielt, gelobt oder gestreichelt wurde, je Stufe gezählt; dazu gezähltes Streicheln) und **Charakterzüge** (siehe Lebenszyklus). Die Zahlen beim Nachgeben und bei den täglichen Faktoren sind mit dem Simulator eingestellt: Mit −4 % fürs Nachgeben wurde ein nachgiebiges Mochipo kaum frech, mit +2 % je Routine waren Fleißige an Tag 7 voll erzogen statt gegen Ende der Jugend.

### Aktionen

1. **Füttern:** Mahlzeit oder Snack. In der Küche stehen zwei Gerichte zur Wahl (Reis, Suppe, Obst wechseln reihum), dazu ein Cupcake als Snack; jedes Mochipo hat ein Lieblingsessen. Ist die Sattheit voll, verweigert Mochipo die Mahlzeit. Snacks nimmt es immer: Sie machen satt und froh, aber dick und in Mengen krank.
2. **Spielen:** drei kleine Spiele an zwei Orten und ein Küchenspiel. Auf der Wiese startet ein Tipp auf den Blütenbaum „Blüten fangen“: Blüten trudeln vom Himmel, Mochipo fängt sie durch Ziehen oder Tippen links und rechts, 15 Sekunden, acht Blüten, ab fünf gewonnen. Ebenfalls auf der Wiese „Verstecken“ (Mochipo versteckt sich dreimal hinter drei Büschen, je drei Versuche, ab zwei gefundenen gewonnen), im Bad „Seifenblasen“ (zwölf Blasen in 16 Sekunden, ab acht geplatzten gewonnen), in der Küche ab der Jugend „Rezept“ (siehe „Etwas zu tun“). Jedes Spiel wird mit dem Können schwerer (drei Stufen: mehr und schnellere Blüten bis zehn, ab sieben gewonnen; Rascheln und Versteckwechsel; schneller steigende Blasen; längere Rezepte) und mit jeder verlorenen Runde wieder leichter. Die meisten Blüten einer Runde sind der Rekord dieses Mochipo und werden gefeiert, wenn er fällt. Auch Verlieren hebt die Laune ein wenig. Ist die Laune schon voll, zählt eine Runde nicht, gespielt werden darf trotzdem. Krank startet kein Spiel. Dazu liegt im Zimmer und auf der Wiese ein Ball: Trifft er Mochipo, ist das Ballspielen, eine kleine Belohnung, deutlich weniger als ein Spiel.
3. **Saubermachen und Baden** (zwei Ursachen, eine Blase): Häufchen macht man im Zimmer weg, auch im Schlaf. Beim Spielen, beim Ballspielen und beim Naschen bekommt Mochipo manchmal Flecken (Matsch, Gras, Krümel; höchstens drei; je Spielrunde 33 %, je Balltreffer 8 %, je Snack 20 %). Im Bad schrubbt man sie mit dem Schwamm einzeln ab, mit kurzen Strichen oder durch Antippen; der letzte bringt Seifenblasen und Freude. Flecken sind kein Pflegefehler und machen nicht krank, ab zwei ist Mochipo etwas unzufrieden. Die Sauberkeits-Blase zeigt beides zusammen und führt zuerst zu den Häufchen.
4. **Medizin:** heilt Krankheit, je nach Schwere ein oder zwei Dosen. Auch „kritisch“ durch Krankheit heilt nur Medizin. Bei Krankheit erscheint sie an jedem Ort.
5. **Licht aus/an und ins Bett bringen:** Licht aus ist ab der Zubettgehzeit erlaubt, drei Stunden vor der Schlafzeit: Wer um 19 oder 20 Uhr zum letzten Mal vorbeischaut, bringt auch den Erwachsenen schon ins Bett, ohne dass er später bei Licht schläft. Im Dunkeln schläft Mochipo binnen einer Minute ein und schläft bis zum Morgen; Licht an weckt es wieder. Müde sieht es nur in der letzten Stunde vor der Schlafzeit aus (mit dreien wäre es den ganzen Abend starr) und ist dann lebendig müde: gähnt, reibt sich die Augen, nickt ein, kuschelt sich beim Kraulen in die Hand. Morgens geht das Licht von selbst an.
6. **Nein sagen und Loben:** Mochipo quengelt, wenn es etwas will, das gerade nicht gut ist – satt naschen, zur Schlafenszeit weiterspielen, nicht baden, keine Medizin. Naschen würfelt der Takt (bei 0 % Erziehung im Schnitt alle sechs wachen Stunden, bei 100 % alle 20, erst ab Sattheit 3); ein sattes Mochipo will außerdem beim Ankommen des Spielers manchmal naschen (bei 0 % Erziehung bei jedem zweiten Besuch, bei 100 % bei jedem siebten), sonst sähe ein Spieler das Quengeln nur rund dreimal je Leben. Nicht baden, keine Medizin und weiterspielen entstehen, wenn man den Handgriff versucht (bei 0 % Erziehung in 35 % der Fälle, bei 100 % nie). Nach dem Beginn eines Quengelns kommt eine Stunde lang kein neues, damit der Spaß nicht verloren geht. Die Quengelblase ist zackig. Das ✕ daneben ist Nein, hebt die Erziehung und holt einen verweigerten Handgriff nach. Ein Tipp auf die Blase ist Nachgeben: Mochipo bekommt, was es will, mit der natürlichen Folge, und wird frecher – Snack mit Gewicht; eine Stunde länger wach (danach geht das Licht von selbst aus), morgens eine Stunde müde und schlechter gelaunt; beim Baden 30 Minuten und bei der Medizin eine Stunde lang lässt es den Handgriff nicht zu. Wer das Quengeln zehn wache Minuten übergeht, solange er da ist, verliert etwas Erziehung. Nach einem Nein schmollt Mochipo kurz, beruhigt sich und hält den Kopf hin – das ist ein stolzer Moment, Antippen lobt. Weitere stolze Momente: nach einem gewonnenen Spiel oder genommener Medizin (je zehn Minuten). Nach einem verlorenen Spiel ist es zehn Minuten lang geknickt und hält den Kopf hin; Streicheln tröstet. Erziehung entsteht aus Grenzen (Nein), Routinen (rechtzeitig ins Bett, erst die Mahlzeit) und Ermutigung (Loben, Kunststück üben, Trost). Zählt ein Faktor, steigen neben Mochipos Kopf kleine Sternchen auf, beim Nein erst, wenn es sich beruhigt hat; so merkt ein Kind, was zählt. Loben außerhalb davon ist wirkungslos, aber ohne Abzug; ein Nein ohne Quengeln auch. Im Schlaf endet jedes Quengeln. Niedrige Erziehung hat Folgen: Mochipo quengelt öfter, lernt Kunststücke langsamer (unter 25 % in vier Übungstagen, ab 75 % in zwei, sonst drei) und braucht bei der Pflege manchmal einen zweiten Versuch; die Reifeform verlangt mindestens 50 % Erziehung. Alles lässt sich mit Beharrlichkeit wieder drehen. Frech ist die Folge von Nachgeben, kein liebenswerter Stil; ohne Spott, Mochipo lacht den Spieler nie aus.
7. **Streicheln:** Antippen von Mochipo; Kopf, Bauch und Seite reagieren verschieden. Es wabbelt, zählt zur Zuwendung, Laune +1 höchstens einmal pro Stunde.

### Pflegefehler

Ein Pflegefehler entsteht, wenn …

- Sattheit oder Laune länger als **5 Stunden** auf 0 stehen (jeder weitere 5-Stunden-Block zählt erneut). Von voll bis zum ersten Fehler vergehen so im Grundtakt rund 10 Stunden ohne Füttern und 11 ohne Zuwendung, ohne Besuch rund 15 und 17. Mit 3 Stunden sammelte selbst „dreimal am Tag“ 25 Fehler je Leben (Lebenslauf-Simulator),
- Häufchen länger als **4 Stunden** liegen bleiben,
- das Licht nach Beginn des Nachtschlafs länger als **1 Stunde** an bleibt (einmal je Nacht).

Gezählt wird in wachen Minuten. Deckel: höchstens ein Fehler je Art und Kalendertag am Ort („Ohne Besuch passiert wenig“).

### Leitlinien

**Etwas zu tun:** Wer drin ist, soll immer etwas zu tun haben und Abwechslung bekommen, nicht Ertrag oder Fortschritt („Niemand wird stundenlang den selben Ball werfen“), ohne dass daraus ein Rollenspiel wird – darum keine Währung und kein Tausch. Mochipo teilt kleine Wünsche in einer Gedankenblase mit (gekrault werden, den Ball zugeworfen bekommen, einen Snack, Verstecken, Blüten fangen, Seifenblasen, kochen, „üben?“ einmal am Tag); erfüllt freut es sich, das ✕ daneben heißt „nicht jetzt“, ohne Folgen. Freude zeigt Mochipo jedes Mal etwas anders, je Charakter, manchmal schubst es den Ball zurück. Lässt man es in Ruhe, tut es von sich aus etwas (zur Seite hüpfen, allein mit dem Ball spielen, ein gelerntes Kunststück zeigen, nach 45 Sekunden Ruhe dösen). Nach einer gewonnenen Runde findet es zu 40 % ein neues Fundstück (Muschel, Stein, Feder, Kleeblatt, Murmel, Sternchen), das danach im Zimmer vorn am Boden liegt; die Funde gehören zum jeweiligen Mochipo. Dazu gibt es vier späte Funde (Eichel, Knopf, Schlüssel, Meerglas), die nur Erwachsene finden, höchstens einen alle fünf Tage, damit sie sich über die Erwachsenenzeit verteilen; sie stehen auf einem Wandbrett, das ab der Erwachsenenzeit im Zimmer hängt, auch leer. **Küchenspiel „Rezept“** (ab der Jugend, Start als Wunsch „kochen“): Teller und Kuchen gehen weg, links steht ein Topf, vorn liegen vier Zutaten (Möhre, Pilz, Tomate, Brokkoli). Mochipo denkt in einer Gedankenblase nacheinander an zwei bis vier davon; man wirft sie in derselben Reihenfolge in den Topf. Eine falsche beendet die Runde, ist alles drin, kostet Mochipo mit Herzen. Es zählt für die Laune wie die anderen Spiele und voll auf „Genießer“, macht nicht satt und ändert das Gewicht nicht, sonst wäre es ein zweites Füttern. So hat die Küche als einziger Ort auch ein Spiel, und „Genießer“ wird man nicht nur durch Kuchen.

**Etwas, das wächst:** Mochipo lernt über Tage Kunststücke: Purzelbaum und Pfannkuchen ab der Kind-Stufe, Sternsprung ab der Jugend, als Erwachsener Turm, Wackeltanz und Doppelsalto, je Woche der Erwachsenenzeit eins, damit die lange Zeit immer wieder Neues bringt; als Senior sind alle offen. Auf der Turnmatte im Zimmer übt man mit ihm: Wer im richtigen Moment tippt, hilft ihm. Je Kunststück und Tag zählt eine Übung (ab zwei Treffern in drei Versuchen), nach drei Übungstagen sitzt es (siehe Erziehung). Ein verpasster Tag kostet nichts, Gelerntes bleibt. Gelernte Kunststücke zeigt Mochipo von sich aus, auch nach etwa jeder zweiten Begrüßung, und sie stehen auf der Erinnerungskarte. Belohnt wird das Wiederkommen, nicht das Durchspielen; keine Währung. Die Kunststücke gehören zum jeweiligen Mochipo, der Kern kennt sie nur als Übung.

**Neues bei jedem Besuch:** Nach einer Pause (ab 30 Minuten) bringt jeder Besuch ein kleines Ereignis, das man antippen kann, selten (25 %) nach zwei Minuten ein zweites; nie zweimal hintereinander dasselbe. Im Zimmer ein Vogel auf der Lampe, ein Traum am Morgen; an jedem Ort ein Schmetterling, der sich auf Mochipos Blättchen setzt; im Zimmer und auf der Wiese ein Marienkäfer, der auf Mochipo landet (Antippen kitzelt); an Lebenstag 10, 20, 30, 40 und 50 ein kleiner Jubel bei der Begrüßung. Auf der Wiese das Wetter, einmal je Besuch: im Winter (Dezember bis Februar) Schnee, im Herbst (September bis November) fallende Blätter, außerhalb des Winters mit 20 % ein kurzer Regenschauer (nur, wenn kein Spiel läuft) mit einer Pfütze danach, in die Mochipo hüpft (eine Wasserratte mit Herzen). Nur Freude und Abwechslung, nichts zu sammeln, keine Wirkung auf Mochipo. Anlass war Philipps „ok die Blasen sind voll, dann kann ich ja wieder die App zu machen“: Volle Blasen sollen nicht „fertig“ heißen. Darum funkeln über der Turnmatte zwei Sterne, solange heute noch eine Übung zählt; eine fünfte Blase gibt es nicht.

**Ohne Besuch ruhiger:** Solange jemand da ist (die App ist sichtbar oder jemand hat in den letzten fünf Minuten etwas getan), sinken Sattheit und Laune dreimal so schnell; ist niemand da, halb so schnell. Wer drin ist, hat etwas zu tun; wer weg ist, findet kein ausgehungertes Mochipo. Häufchen, Schlaf und die Fristen der Pflegefehler bleiben davon unberührt.

**Ohne Besuch passiert wenig:** Pflegefehler sind gedeckelt (höchstens einer je Art und Tag). Quengeln kostet in der Abwesenheit nichts. Wer es übergeht, solange er da ist, verliert etwas Erziehung; ein Pflegefehler ist das nicht.

**Balancing-Ziel:** Wer dreimal am Tag schaut, pflegt gut. Vernachlässigung entsteht erst über Tage. Seltene Formen gibt es nur bei sehr guter Pflege.

**Emotionen erklären das Spiel:** Was eine Handlung bewirkt, zeigt Mochipo über seine Emotionen – wer es glücklich, aber dick füttern will, darf das und sieht die Folgen. Das Spiel erklärt sich beim Spielen selbst, ohne Wiki. Kniffe, die man sich auf dem Schulhof weitererzählt, gehören dazu.

**Belohnen statt bestrafen:** Das Spiel soll oft geöffnet werden und genau das belohnen. Wer drin ist, hat immer etwas zu tun und wird dafür belohnt; das Häufchen kommt deshalb kurz nach dem Essen, solange man noch da ist. Abwesenheit wird nicht bestraft: Ein Kind, das in der Schule kein Handy nutzen darf, soll keinen Nachteil haben. Die Fristen der Pflegefehler sind daran angepasst (Lebenslauf-Simulator, `docs/balancing.md`).

### Schlaf

Jede Stufe hat feste Schlafzeiten: Baby 19–6:30 Uhr, Kind 20–6:30 Uhr, Jugend 21–6:30 Uhr, Erwachsen und Senior 22–6:30 Uhr, die Geheimform `secret-moon` 23–9 Uhr. Wer vor der Schule oder Arbeit vorbeischaut oder abends spät nach Hause kommt, soll füttern können. Keine Einstellung durch den Spieler. Die Schlafzeiten gelten in Ortszeit. Im Schlaf sinken Sattheit und Laune nur mit 20 % der normalen Geschwindigkeit, die Fristen bis „kritisch“ und bis zum Tod ruhen, und außer dem Licht gibt es keine Pflegefehler. Nickerchen gibt es nicht. Wecken ist nicht möglich: Licht an weckt nur ein Mochipo, das in der Zubettgehzeit ins Bett gebracht wurde; im Schlaf angetippt, rüttelt es sich kurz wach (blinzeln, grummeln, ein Auge auf) und schläft weiter, ohne Folgen im Kern.

**Offen: Morgenbesuch weckt.** Ein Besuch kurz vor der Aufwachzeit, etwa in der letzten Stunde, könnte Mochipo wecken („Guten Morgen“). Das wäre natürlicher als jede feste Uhrzeit: Wer früh aus dem Haus muss, fände kein schlafendes Mochipo mehr vor. Neue Mechanik, noch nicht entschieden (Merkliste für das Balancing).

### Urlaubs-Modus

Der Spieler kann Mochipo begrenzt pausieren. In der Pause altert es nicht, und es passiert nichts. Dafür sind im Kern Lebenszeit und Uhrzeit getrennt: Alter und Stufen zählen gelebte Minuten, die Schlafzeiten hängen an der Uhr. Der Schalter liegt in den Einstellungen. Eine Pause dauert höchstens 14 Tage und endet dann von selbst. Solange Mochipo kritisch ist, lässt sie sich nicht einschalten. In der Pause schläft Mochipo zugedeckt, die Blasen ruhen, oben zeigt ein Koffer die restlichen Tage; ein Tipp auf den Koffer führt zu den Einstellungen, wo sich die Pause beenden lässt. Eine Sperrfrist zwischen zwei Pausen gibt es nicht (offene Frage, nach der Testwoche).

### Krankheit

Mochipo kann krank werden durch: Häufchen, die zu lange liegen (50 %), mehr als acht Snacks innerhalb von 24 Stunden (15 % je weiterem Snack; ein rundliches Mochipo schon ab dem achten), oder einen Pflegefehler bei Sattheit (25 %). Jeder Auslöser würfelt über einen eigenen Kanal des deterministischen Zufalls. Wer mäßig nascht, wird praktisch nie krank, wer überwiegend Snacks gibt, etwa alle zwei Tage. Jede zweite Krankheit ist schwer und braucht zwei Dosen. Krank heißt: zittert, Spiralaugen, blass, spielt nicht. Unbehandelt wird es nach **12 wachen Stunden** kritisch.

### Tod

- **Kritisch** wird Mochipo, wenn es seit 12 wachen Stunden unbehandelt krank ist oder seit 12 wachen Stunden Sattheit 0 hat. Geheilt wird nach Ursache: eine Mahlzeit (oder ein Snack) bei Hunger, Medizin bei Krankheit.
- **Stirbt**, wenn es danach weitere **30 wache Stunden** kritisch bleibt. Die Fristen ruhen im Schlaf: Vom ersten Problem bis zum Tod vergehen 42 wache Stunden, von der letzten Mahlzeit rund drei Tage Uhrzeit. Ein voller Arbeitstag gefährdet Mochipo nicht, ein vergessenes Wochenende überlebt es kritisch. Für längere Abwesenheit gibt es den Urlaubs-Modus.
- **Am Lebensende** stirbt es auch bei bester Pflege, als Senior und ganz friedlich.
- **Der Weg dahin:** Sterben kann Mochipo nur, wenn man es bewusst ignoriert. Bis dahin zeigt es über Emotionen wie „beleidigt“, was los ist; es wieder aufzupäppeln darf Spaß machen (eigene Freude „wieder gesund“). Sofort bestraft wird nicht.
- **Darstellung:** Mochipo schläft ein und wird zu einem kleinen Licht, das nach oben schwebt. Kein Grab, nichts Gruseliges. Danach eine Erinnerungskarte (Alter, Endform, gelernte Kunststücke, Ursache in freundlichen Worten) und ein neues Ei.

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

**Vorlieben statt Mengen:** Gezählt wird, *womit* ein Kind Mochipo freiwillig Freude macht, nicht wie viel; wer viel und wer wenig spielt, zählt gleich. Jede Beschäftigung (Spiel, Spielzeug, Kunststück, Streicheln, Kuchen, Gericht) steht in einem **Katalog** (`activities` in `src/core/forms.ts`) und sagt, auf welche Vorlieben sie einzahlt. Ein neues Spiel, Gericht oder Spielzeug ist ein neuer Eintrag; die Regeln bleiben (Philipp: „Kommt ein neues Spiel, Essen, Ort dazu, soll sich das genauso ins Spiel integrieren und Auswirkungen haben wie die bisherigen.“). Ein Test stellt sicher, dass alles, was die Oberfläche anbietet, im Katalog steht (`src/ui/game/activities.test.ts`). Pflicht (Waschen, Saubermachen, Medizin, Licht) zählt nicht als Vorliebe. Beim Essen zählt das gewählte Gericht schwach, weil gegessen werden muss (Reis → fleißig, Suppe → verschmust, Obst → flink; Annahme). Gelesen wird der Anteil jeder Vorliebe an allem, mit einer Dämpfung, solange wenig geschah; jüngere Tage zählen mehr (Halbwertszeit zwei Tage), so kann sich Mochipo mit dem Kind verändern. Anlass: Vorher nahmen normale Spieler fast alle denselben Weg, zwei Geschwister mit normaler Pflege bekamen dieselben Formen.

**Angeborenes Temperament:** Jedes Mochipo bringt aus seinem Startwert eine kleine zufällige Neigung mit – je Zug höchstens 0,15 –, dazu eine eigene Erziehung zu Beginn. Für Geheimformen und die Reifeform zählt das Angeborene nicht.

| Zug | wächst durch |
| --- | --- |
| flink | Blüten fangen, Ballspielen, Obst; jedes Spiel ein wenig |
| neugierig | Verstecken; jedes Spiel ein wenig |
| Wasserratte | Seifenblasen |
| fleißig | Kunststücke üben, Reis |
| verschmust | Streicheln (zählt schwach: es gehört zu jedem Besuch), Suppe |
| Genießer | das Küchenspiel „Rezept“ (ab der Jugend), Kuchen (nur halb) |
| brav oder frech | hohe oder niedrige Erziehung |
| Nachteule | Pflege überwiegend am Abend (18 bis 4 Uhr Ortszeit) |
| rundlich | das Gewicht (voll ab 180 % vom Normalgewicht) |

Die Züge zeigen sich auch im Verhalten (siehe „Charakter“). **Andenken:** Beim Verlassen einer Stufe behält Mochipo ein kleines Andenken seiner stärksten Vorliebe, wenn sie mindestens 0,5 erreicht. Es hängt als kleines Anhängsel an Mochipo (Schleifchen, Kleeblatt, Muschel, Stern, Herz, Keks), rechts und links am Kopf, dann an den Wangen, und bleibt durch alle Stufen. **Roter Faden:** Jede Vorliebe hat eine Leitfarbe und ein Leitmerkmal, das von Stufe zu Stufe wächst; so sieht ein Kind, wohin sein Mochipo sich entwickelt.

### Formen

Beim Wechsel der Stufe entscheidet der Stand der Züge. Jede Form der nächsten Stufe ist erreichbar; es gibt keine Pfade, die etwas verbauen. Jede Stufe ist eine echte Wahl. Die Form mit der stärksten Neigung gewinnt, wenn ihr Zug mindestens 0,3 erreicht und 0,05 Vorsprung hat (brav und frech zählen dabei mit 0,6). Sticht nichts heraus, entscheidet beim Erwachsenen die Erziehung (brav oder frech ab 0,75); sonst ist Mochipo auf jeder Stufe „ausgeglichen“. Ein fälliger Wechsel wartet, bis Mochipo wach ist.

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
| Erwachsen | `adult-dutiful` | keine Vorliebe heraussticht und die Erziehung hoch ist |
| Erwachsen | `adult-rascal` | keine Vorliebe heraussticht und die Erziehung niedrig ist |
| Erwachsen | `adult-balanced` | weder eine Vorliebe noch die Erziehung heraussticht |

Die Kind-Form wählt sich nach dem Baby-Tag. Darum gibt es Verstecken und Seifenblasen schon für das Baby: Gäbe es sie erst ab dem Kind, entstünde `child-splashy` nie.

**Geheimformen** haben Vorrang vor den übrigen Erwachsenenformen, wenn ihre Bedingung beim Erwachsenwerden erfüllt ist (die seltenste zuerst):

| Form | Bedingung | Hinweis in der Galerie |
| --- | --- | --- |
| `secret-star` | die beste Geheimform: Baby, Kind und Jugend ohne Pflegefehler, Erziehung mindestens 95 % (100 % wären nach einem schlechten Tag weg), Zuwendung an mindestens 9 der 10 Tage von Kind und Jugend, vielseitig: mindestens vier Vorlieben ab 0,4 (mehr nicht, weil sich das Spielen mit dem Küchenspiel auf sechs Vorlieben verteilt) | etwas mit einem Stern |
| `secret-heart` | sehr hohe Zuwendung über die ganze Jugend: an mindestens 6 ihrer 7 Tage, verschmust mindestens 0,8 und mindestens 25-mal gezähltes Streicheln in der Jugend (viermal am Tag reicht, dreimal nicht) | etwas mit Herzen |
| `secret-moon` | überwiegend am Abend gepflegt (Nachteule mindestens 0,7) | etwas mit Mond und Sternen |

Ein Tag Spielraum bei Stern und Herz, weil der Tag des Stufenwechsels je nach Uhrzeit der alten oder der neuen Stufe zufällt. Die beste Geheimform bekommt nur, wer etwas Besonderes getan und viel Arbeit hineingesteckt hat; ein normales Spiel ergibt eine normale Form.

**Reifeform:** Nach 14 Tagen als Erwachsener blüht die Knospe auf, wenn es in dieser Zeit höchstens drei Pflegefehler, mindestens zehn Tage mit Zuwendung und mindestens 50-mal gezähltes Streicheln gab (höchstens einmal je Stunde, also etwa vier Besuche am Tag; dreimal am Tag kommt auf 42) und die Erziehung bei mindestens 50 % liegt. Sonst bleibt die Knospe – ohne Strafe. Die Reifeform ist ein Erfolgserlebnis für besonders eifrige Spieler.

Weitere Regeln:

- Pflegefehler werden je Stufe und insgesamt gezählt; für die Lebensdauer zählt die Gesamtsumme.
- Der Spieler hilft dem Ei beim Schlüpfen: Jedes Antippen spart eine Minute der zehn.
- Besondere Momente warten auf den Besuch: Schlüpfen, Entwicklung, Reifeform und Abschied rechnet der Kern zum richtigen Zeitpunkt aus; gespielt werden sie beim nächsten Öffnen der App, genau ein Übergang vom zuletzt Gesehenen zum Jetzt. Die Abläufe stehen in `docs/design.md`.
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
- **Folgen in der Anzeige:** Rundlich ist Mochipo breiter, tiefer und schwerer im Wackeln, läuft langsamer, hüpft niedriger, holt bei Kunststücken länger Schwung und schnauft nach einem Spiel, einer Übung und einer Serie von Balltreffern; leicht ist es schmaler und höher. Es hat nicht seltener Einfälle, sondern öfter solche, die zurückführen: Bewegungs-Wünsche zählen dreifach und kommen doppelt so oft, Kuchen-Wünsche gar nicht. Ohne Spott: kein „dick“ in Texten, nichts Beschämendes, der Weg zurück ist sichtbar.
- Offen, nach dem Ausprobieren: Minispiele für ein rundliches Mochipo etwas schwerer, dafür zählen sie doppelt fürs Abnehmen.

## Emotionen und Animationen

Mochipo zeigt jeden Zustand über Körper und Gesicht, nicht über Balken. Der Gelee-Körper darf stark stauchen, dehnen und zerfließen, und er reagiert auf den Finger: Man kann Mochipo antippen und daran ziehen, es wabbelt nach.

### Ausdrucks-Baukasten

Ein Ausdruck entsteht aus vier Teilen, die sich frei kombinieren lassen, dazu ein Laut:

- **Haltung:** Animation des Körpers als Daten (Stauchen, Dehnen, Neigen, Zerfließen, Aufplustern, Springen, Drehen)
- **Augen:** Zustände als Bilder aus Blender (offen, Bogen-Lachen, zu, Spirale, groß-feucht, zusammengekniffen), dazu ein Lid im Browser (stufenlos halb zu, Blinzeln, ein Auge auf), Glanzpunkte und Blickrichtung
- **Mund:** im Browser gezeichnete Kurve mit Krümmung, Öffnung und Breite – fließende Übergänge, auch Kauen und Gähnen
- **Effekt-Elemente:** kleine eigene Bilder mit eigener Bewegung an Ankerpunkten (Herz, Tropfen, Funkeln, Bläschen, Wölkchen, Lobestern, Schweißtropfen, Schaum, Bissen). Von Emojis inspiriert, aber selbst im Mochipo-Look gestaltet; keine echten Emoji-Zeichen und keine Schrift

Stimmungen und Reaktionen sind Kombinationen aus dem Baukasten, keine eigenen Bildfolgen.

### Charakter

Die Charakterzüge aus dem Stil-Baum sieht man: was Mochipo von sich aus tut, wie es sich bewegt (Tempo, Sprunghöhe, Wabbeligkeit), wie es auf den Finger reagiert (ein verschmustes lehnt sich in die Berührung) und wie es beim Öffnen begrüßt. Der Kern berechnet nur die Charakterzüge; die Szene setzt sie um.

**Eigenheiten statt starrer Charaktere:** Drei Bewegungs-Charaktere (ruhig, verspielt, verschmust) geben Tempo, Stimme und Grundton; verspielt wirkt, wer flink oder neugierig ist. Jeder Bewegungs-Charakter hat einen festen Bewegungs-Fingerabdruck (Blinzeltakt, Tempo, leichte Schieflage, Stimmlage); alle Mochipos mit demselben Charakter teilen ihn (**offen:** ob er stattdessen am Startwert des einzelnen Mochipo hängen soll). Dazu zeigt jede Vorliebe eigene Einfälle und kleine optische Merkmale, je stärker, desto deutlicher; Züge mischen sich (`src/scene/quirks.ts`): flink hüpft öfter und federt mehr, neugierig späht umher und blinzelt seltener, die Wasserratte macht Bläschen und glänzt nass mit Tröpfchen, fleißig übt von selbst ein Stück Purzelbaum und steht straffer, der Genießer leckt sich die Lippen und hat rosigere Bäckchen, verschmust wiegt sich mit Herzen und ist weicher. Brav zeigt sich sichtbar, nicht nur als Fehlen von frech: Ein braves Mochipo (ab 50 % Erziehung, mit steigender öfter) verbeugt sich nach dem Essen, wiegt sich beim Licht aus zum „gute Nacht“ und stupst den Ball nach dem Spielen zur Seite. Der Senior wird mit jedem Tag ruhiger.

### Stimmungen (Schleife)

Die Szene wählt aus dem Zustand des Kerns die dringendste Stimmung (`MOOD_RULES` in `src/scene/expression.ts`, von oben nach unten); passt keine, ist Mochipo zufrieden.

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

### Reaktionen (einmalig)

Auf Pflege und Ereignisse antwortet Mochipo mit kurzen Reaktionen (`src/scene/reactions.ts`): kauen, Mahlzeit verweigern, jubeln nach einem Spiel, enttäuscht nach einem verlorenen, gesäubert, geheilt (erleichtert mit Funkeln) und wieder gesund (großer Hüpfer mit Herzen), Nein (schmollt kurz), Loben (Sterne, eigener Laut), Nachgeben (schnappt sich, was es wollte, ohne Herz), Streicheln je Charakter, Lieblingsessen, erfüllter Wunsch, Fund, Kunststücke und Übung, Happen, der durchs Gelee wandert, Schaum beim Rubbeln, Seifenblasen nach dem letzten Fleck, ins Bett kuscheln, müde Einfälle, Schnaufen, brave Gewohnheiten, Begrüßungen in drei Größen und matt, Murmeln und Wachrütteln im Schlaf, Schlüpfen, Entwicklung, Altwerden, Abschied. Ändert eine Aktion die Stimmung, erklingt nur der Laut der Reaktion; ein Stimmungswechsel wartet, bis eine laufende Reaktion vorbei ist.

### Ebenen

Blender liefert je Form Standbilder mit 1.024 px und Transparenz: Körper (mit Kontur, Merkmalen und Blasen), Gesicht (Bäckchen), Augen je Zustand, Glanzpunkte, das Blättchen in seinen Fassungen. Dazu ein JSON mit den Ankerpunkten. Der Browser legt ein Gitter über den Körper und verformt es mit WebGL 2; die Augen sitzen an ihren Ankerpunkten und verzerren sich nur zum Teil mit. Animationen sind Daten (Stützpunkte je Größe, Federn für das Nachwabbeln) und gelten für jede Form. Vorgerenderte Vollbild-Sprites (12 Bilder pro Sekunde, 512 px) wurden verglichen und verworfen: Ebenen sind kleiner, flüssiger und reagieren auf den Finger. Messwerte stehen in `docs/stand.md`.

### Format der Ebenen (Version 1)

Je Figur ein Ordner unter `public/figuren/<id>/` mit `figur.json` und den Bildern. Gelesen und geprüft von `src/scene/figure.ts`; die Grafik-Pipeline (`blender/figuren.sh`) liefert genau dieses Format. Alle Koordinaten sind Bildkoordinaten der Figur: 0 bis 1, Ursprung unten links. Ein Umriss ist `[links, unten, rechts, oben]`.

```json
{
	"version": 1,
	"id": "baby",
	"body": [0.286, 0.159, 0.714, 0.528],
	"line": [173, 111, 139],
	"preview": "vorschau.7b334b8f.webp",
	"layers": [
		{ "id": "body", "kind": "grid", "image": "body.d51ea977.webp", "box": [0.275, 0.148, 0.725, 0.539] },
		{ "id": "face", "kind": "grid", "image": "face.6d366086.webp", "box": [0.352, 0.210, 0.648, 0.257] },
		{ "id": "mouth", "kind": "mouth", "box": [0.476, 0.216, 0.524, 0.232] },
		{ "id": "eyes", "kind": "eyes", "image": "eyes.28cd9a9f.webp",
			"states": [{ "id": "open", "blinks": true, "outlines": [[0.390, 0.225, 0.476, 0.322], [0.524, 0.225, 0.610, 0.322]] },
				{ "id": "happy" }, { "id": "closed" }, { "id": "spiral" }, { "id": "wet", "blinks": true, "outlines": […] }, { "id": "squint" }],
			"region": […], "boxes": […], "centers": […],
			"glints": { "image": "glints.….webp", "states": ["open", "wet"] } },
		{ "id": "sprout", "kind": "choice", "options": [{ "id": "keim", "image": "….webp", "box": […] }] }
	],
	"anchors": { "top": […], "crown": […], "tear": […], "tear-right": […], "brow": […], "cheek-left": […], "cheek-right": […] }
}
```

| Feld | Bedeutung |
| --- | --- |
| `version` | Nummer des Formats. Eine fremde Nummer wird abgelehnt |
| `id` | stabiler Name der Figur |
| `body` | Umriss des Körpers in Ruhe: Darauf beziehen sich Verformung, Größe, Schatten und Stimme |
| `line` | Farbe der Kontur (0 bis 255); in ihr wird der Mund gezeichnet |
| `preview` | Dateiname eines kleinen Bilds der ganzen Figur für Galerie und Status; die Szene liest es nicht (nicht beim Ei) |
| `layers` | Ebenen in Zeichenreihenfolge. Jede hat eine stabile `id` und eine Art `kind` |
| `anchors` | benannte Punkte für Effekte, starre Ebenen und Anhängsel: `top` (Scheitel des Körpers), `crown` (über dem höchsten Blättchen; Herzen, Sterne, Schlaf-Bläschen), `tear` und `tear-right` (Augenwinkel), `brow` (Stirn über dem rechten Auge; Schweiß), `cheek-left` und `cheek-right` (Bäckchen; Andenken). Das Ei hat `top` und `crack` |

Arten von Ebenen:

| `kind` | Angaben | Verhalten |
| --- | --- | --- |
| `grid` | `image`, `box` | Bild, das mit dem Körper verformt wird. `box` ist der Ausschnitt der Figur, den das Bild zeigt; das Gitter liegt über diesem Ausschnitt, nicht über dem ganzen Bild |
| `rigid` | `image`, `box`, `anchor` | Bild, das Form und Größe behält (Hut). Es wandert mit seinem Ankerpunkt und neigt sich mit dem Körper |
| `eyes` | `image`, `states`, `region`, `boxes`, `centers`, optional `glints` | Das Bild zeigt je Zeile einen Zustand, jede Zeile den Ausschnitt `region`. Je Auge ein Teil davon und eine Mitte. Ein Zustand mit `blinks: true` hat ein Lid: Er blinzelt und fällt zu; das Lid deckt das Auge von oben ab und fällt über den Umriss `outlines` (je Auge, sonst der Ausschnitt des Auges), mit einem Strich in der Konturfarbe. Die übrigen Zustände werden beim Wechsel gestaucht. `glints`: die Glanzpunkte als eigenes Bild mit denselben Ausschnitten, eine Zeile je genanntem Zustand; sie verzerren nicht mit und verschwinden unter dem Lid. Kennt die Figur einen Zustand nicht, gilt der erste |
| `mouth` | `box` | Umriss des Ruhemundes; gezeichnet wird im Browser |
| `choice` | `options`: je Fassung `id`, `image`, `box` | Mehrere Fassungen einer Ebene, gezeigt wird genau eine, verformt wie `grid`: das Blättchen (Baby `keim`, Kind `leaves`, Jugend `bud`, Erwachsene `bud`, `bloom`, `seed`), beim Ei Inhalt, Risse und Licht. Welche, sagt das Aussehen der Form; ohne Wahl oder bei einer unbekannten Fassung gilt die erste, mit `none` keine |

Regeln:

- **Augen und Mund sind Einträge in der Reihenfolge** wie jede andere Ebene – so kann etwas davor liegen (Brille, Hutkrempe). **Beide dürfen fehlen** (Ei).
- **Unbekannte Arten werden übersprungen, unbekannte Felder überlesen.** Solche Ergänzungen erhöhen die Version nicht. Nur was eine ältere App falsch zeichnen ließe, bekommt eine neue Nummer.
- **Bilder tragen ihre Prüfsumme im Namen** (`body.d51ea977.webp`, die ersten acht Stellen von SHA-256) und liegen neben der Beschreibung; `image` ist ein Dateiname, kein Pfad. `figur.json` selbst hat einen festen Namen. So passen Bild und Beschreibung nach einem Update zusammen, und Bilder dürfen dauerhaft im Cache bleiben.
- **Jedes Bild ist zugeschnitten** auf das, was es zeigt, mit vier Pixeln durchsichtigem Rand.
- **Ein Skin tauscht Bilder, ein Accessoire ist eine weitere Ebene.** Die IDs der Ebenen bleiben.
- Die Effekt-Bilder gelten für alle Figuren: `public/figuren/effekte.json` nennt das Bild und die Reihenfolge der Spalten. Die Gegenstände stehen in `public/figuren/gegenstaende.json` (vier Bilder nach Anlass, dazu kleine Symbole für die Oberfläche); auch die Andenken sind Gegenstände (`keep-*`), die die Bühne an die Wangen und den Kopf hängt.

Welche Form des Kerns welche Figur zeigt und welche Fassung des Blättchens, steht nicht im Format, sondern in `src/scene/looks.ts`. Jede Form hat ihre eigene Figur, der Ordner heißt wie die Form; die Reifeform zeigt die Blüte, Senioren die Pusteblume und blassen im Browser ab. Das Ei hat eine Figur ohne Augen und Mund (Baby darin schlafend, wach oder drückend, Schale, Risse in drei Stufen, Licht).

## Look und Blender-Pipeline

Alle Grafiken der Figuren und Gegenstände entstehen per Python-Skript in Blender 5.3 und lassen sich jederzeit neu rendern. Läuft lokal auf Philipps Rechnern (CachyOS, Arbeits-Mac).

**Der Look (Testrender 04):**

- Körper: Mochi-Kuppel, unten abgeflacht und leicht verbreitert, glatt unterteilt
- Material: halbtransparent (Alpha ca. 0,82, Render-Methode „Blended“), Klarlack für Glanz, geringe Rauheit
- Augen: dunkle, glänzende Ellipsen mit zwei leuchtenden Glanzpunkten (Flausch-Stil), rosa Bäckchen; der Mund wird im Browser gezeichnet
- Kontur: Freestyle, nur Silhouette und Rand, dunkles Blau, nicht an Bäckchen, Glanzpunkten, Blasen
- Licht: drei runde Flächenlichter (Haupt, Füll, Kante), Ansichtstransformation „Standard“ (AgX wäscht Farben aus)
- Kamera: orthografisch, frontal, leicht erhöht, transparenter Hintergrund
- Renderer: EEVEE

**Erkenntnisse:** Echte Refraktion macht das Innere milchig, deshalb Alpha-Blending. Eckige Lichter erzeugen eckige Glanzflecken, deshalb runde. Vor dunklem Hintergrund wirkt das Gelee trüb, darum lebt Mochipo immer vor einer hellen Fläche, die durchschimmern darf (auch nachts: ein sanftes Licht hinter Mochipo). Ein Herzkern wurde getestet und verworfen.

**Pipeline:** `sh blender/figuren.sh` ruft `blender/figuren.py` auf: Es baut aus den Formen als Daten (`blender/formen.py`, die einzige Quelle für Farbe, Proportion, Merkmale und Blättchen) und dem Ei (`blender/ei.py`) auf der Grundfigur (`blender/base.py`) die Ebenen (`blender/ebenen.py`), dann rendert `blender/gegenstaende.py` Effekte, Gegenstände und Symbole. Das Skript wandelt nach WebP, schneidet zu, hängt die Prüfsumme an und legt alles nach `public/figuren/`. Einzelne Formen: `sh blender/figuren.sh baby egg`; nur Gegenstände: `--nur-gegenstaende`. Favicon und App-Icons: `blender/icon.py` mit `icon.sh`. Animationen entstehen nicht in Blender, sondern als Daten im Browser. Einzelheiten in `blender/README.md`.

**Hintergründe:** vier Orte, Zimmer, Küche, Bad und Wiese, je mit und ohne Licht, als Vektorbilder in `src/scene/backdrops/`. Sie entstehen mit `npm run backdrops` (`tools/backdrops.ts`), nicht in Blender und nie von Hand. Den Bodenschatten zeichnet die Bühne in der Farbe des Bodens (siehe `docs/design.md`).

## Architektur

Statische Web-App ohne Backend. Vercel liefert nur Dateien aus (Projekt `mochipo`, `mochipo.tavra.de`); jeder Push auf `main` geht live, Vorschau-Deployments sind hinter Vercel Authentication. Das Repository ist öffentlich (Open Source).

**Nur für Menschen:** `robots.txt` sperrt alles, der Header `X-Robots-Tag` sagt `noindex, nofollow, noarchive, nosnippet, noimageindex, noai, noimageai`. In der Vercel-Firewall stehen „AI Crawlers“ und „AI Assistants“ auf Deny, „Bot Protection“ auf Challenge (Einstellungen im Dashboard); Such- und Archiv-Crawler sperrt zusätzlich eine Route in `vercel.json`. Kein Tracking, keine Analyse, keine Ressourcen von fremden Servern. Die Bot Protection darf nur Seitenaufrufe prüfen: Die Seite kommt aus dem Speicher des Service Workers, eine Challenge auf Bilder würde dort nie gelöst. Dafür gibt es im Dashboard eine Ausnahme: Die Regel „Bypass assets“ steht ganz oben und lässt sich nur dort ändern (Projekt → Firewall → Custom Rules). Sie gilt für Pfade, die mit `/figuren/`, `/assets/` oder `/icons/` beginnen (und `/fonts/`, falls schon eingetragen), sowie für `/sw.js` und `/manifest.webmanifest`; jeder Ordner der Shell des Service Workers gehört dazu, also auch `/fonts/` (ob sie es schon nennt, prüft Philipp vor der Testwoche). Wer Probleme mit dem Worker hat, lädt hart neu oder meldet ihn ab, statt „Website-Daten löschen“ – das löscht den Spielstand. Der Service Worker speichert nie eine Challenge, merkt sie sich und holt dann den nächsten Seitenaufruf übers Netz, damit der Browser sie löst.

**Content-Security-Policy:** Nichts wird von fremden Servern geladen: alles nur `'self'`, ohne `'unsafe-inline'`, `data:` und `blob:`. Sie steht mit den übrigen Sicherheits-Headern (`Referrer-Policy`, `X-Content-Type-Options`, `Permissions-Policy`, HSTS, COOP, CORP, `X-Frame-Options`) in `vercel.json`; `vite preview` liefert dieselben Header aus, damit der End-to-End-Test unter ihr läuft, und sie fließen in die Version des Service Workers ein. Braucht die App später etwas Neues (etwa `blob:` für Bilder), wächst die Richtlinie dort mit.

```
Oberfläche (Preact) ──Aktionen──▶ Spielkern simulate() ──Zustand──▶ Szene (WebGL 2)
                                        ▲ │
                                laden   │ ▼ speichern
                                   Speicher (IndexedDB)
Service Worker: App je Version offline, Bilder erst bei Bedarf
Blender-Pipeline (lokal) → public/figuren/ → Build/Deploy → Vercel (statisch, Bots gesperrt)
```

| Bereich | Wahl |
| --- | --- |
| Laufzeit / Build | Node 26, Vite, TypeScript (strict) |
| Oberfläche | Preact mit `@preact/signals` |
| Szene | WebGL 2: Ebenen aus Blender, im Browser verformt |
| Speicher | IndexedDB über `idb` |
| Offline / Installation | eigener Service Worker (`/sw.js`) und Web-App-Manifest |
| Tests | Vitest (Kern, reine Module, Werkzeuge), Playwright (End-to-End mit vorgespulter Uhr, `npm run e2e`) |
| Werkzeuge | npm, Biome |
| Hosting | Vercel, Projekt `mochipo`, `mochipo.tavra.de` |

### Ordner

Jeder Ordner hat eine README mit allen Dateien.

| Ordner | Inhalt |
| --- | --- |
| `src/core/` | Spielkern: reine Funktionen, alle Zahlen in `balance.ts`, Entwicklungsbaum und Katalog in `forms.ts`, Typen in `types.ts`, `simulate` und `predict`. Keine Zugriffe auf DOM, Speicher, Uhr, `Math.random` oder Netzwerk (Wächter `purity.test.ts`) |
| `src/scene/` | Szene: Hintergründe, Bühne in WebGL 2 (`stage.ts`), Format der Ebenen (`figure.ts`), Ausdrucks-Baukasten, Stimmungen, Reaktionen, Eigenheiten, große Momente, Klang und Musik. Den Zustand des Kerns lesen nur `expression.ts`, `quirks.ts` und `heft.ts` |
| `src/ui/` | Oberfläche: App-Shell, Screens (Hauptbildschirm, Status, Album, Einstellungen), unter `game/` Sitzung, Regie (`director.ts`), Orte, Spiele, Wünsche, Ereignisse, Funde, Kunststücke |
| `src/store/` | Speicher: IndexedDB-Adapter, Schema und Migrationen |
| `src/sw/` | Service Worker: reine Regeln (`rules.ts`) und der Worker |
| `src/i18n/` | Texte, `de.ts` ist die Referenz (`docs/i18n.md`) |
| `public/` | Manifest, Icons, `robots.txt`, Schrift (`fonts/`), Bilder der Figuren und Gegenstände (`figuren/`) |
| `blender/` | Python-Skripte der Grafik-Pipeline |
| `tools/` | Lebenslauf-Simulator, Doku-Wächter, Hintergründe, Prüfung der Texte, Einrichtung |
| `e2e/` | End-to-End-Test mit Playwright: ein gepflegtes und ein vernachlässigtes Leben bei vorgespulter Uhr |

## Erweiterbarkeit

Leitlinie: Nichts wird so festgenagelt, dass spätere Änderungen wehtun – auch wenn schon jemand spielt. Neue Animationen, Entwicklungsstufen, Formen, Skins und Accessoires kommen als Daten und Bilder dazu, ohne Umbau und ohne dass Spielstände brechen. Daraus folgen sechs Regeln:

1. **Der Kern kennt keine Darstellung.** Er liefert Zustand und Charakterzüge („müde, verschmust“), keine Animationen, Augenzustände oder Effekte. Die Szene übersetzt das in einen Ausdruck. So lässt sich der Ausdruck jederzeit umbauen, ohne Spielstände anzufassen.
2. **Inhalte sind Daten.** Formen, Stufen, Entwicklungsregeln, Beschäftigungen, Orte, Stimmungen, Animationen, Effekte, Skins und Accessoires stehen in Katalogen, nicht in if-Kaskaden. Ein neuer Eintrag plus Bilder genügt.
3. **Stufen sind nicht fest verdrahtet.** Der Entwicklungsbaum ist ein Graph aus Formen mit Übergängen. Eine weitere Stufe oder eine zweite Reifung ist ein neuer Knoten, kein Umbau. Kein Code verlässt sich darauf, dass es genau sechs Stufen gibt (`checkCatalog` prüft den Katalog, Tests ergänzen eine Form und eine Stufe nur über Daten).
4. **Spielstände speichern stabile Namen.** Gespeichert werden IDs wie `form: "child-lively"`, nie Dateipfade, Positionen in Listen oder Animationsnamen. IDs sind überall englisch, klein geschrieben und mit Bindestrich getrennt; die sichtbaren Namen kommen aus den Übersetzungen. IDs werden nie umbenannt oder wiederverwendet. Kennt eine ältere oder neuere Version eine ID nicht, fällt sie auf einen Ersatz zurück, statt abzustürzen (`formOf`, `stageOf`); fremde Felder bleiben beim Speichern erhalten.
5. **Alles Gespeicherte trägt eine Version.** Schema-Version mit Migrationen für die Datenbank, Regelversion im Snapshot (neue Regeln gelten ab jetzt, nie rückwirkend), Versionsnummer im Format der Ebenen.
6. **Eine Figur ist eine Liste von Ebenen.** Das Format beschreibt je Form beliebig viele Ebenen samt Art (mit dem Körper verformt oder starr an einem Ankerpunkt) und benannte Ankerpunkte. Ein Skin tauscht Bilder, ein Accessoire ist eine weitere Ebene. Unbekannte Arten werden übersprungen.

Ausgeliefert wird so, dass Änderungen ankommen: Der Service Worker hält die App je Version offline bereit; eine neue Version lädt im Hintergrund und wird beim nächsten Wegsehen still aktiv, ohne Frage. Bilder werden nur bei Bedarf geladen und nur die gebrauchten gespeichert; nicht mehr gebrauchte Figuren wirft er hinaus. Fehlt offline das Bild einer neuen Form, bleibt Mochipo sichtbar in der alten, und der Moment spielt, sobald das Bild da ist; der Kern rechnet trotzdem weiter. Offline ohne Spoiler: Der Status zeigt die gesehene Form, die Galerie schaltet erst nach dem Moment frei.

## Datenmodell

Alles in IndexedDB, Aufbau in `src/store/schema.ts` (Übersicht in `src/store/README.md`), gültige Typen in `src/core/types.ts`. Jeder Datensatz trägt eine Schema-Version. Jedes Schreiben ist alles oder nichts, Log und Snapshot kommen zusammen. Zwei offene Fenster überschreiben sich nicht; Daten einer neueren App werden nicht angefasst, sondern die App lädt sich neu. Kaputte Daten werden gemeldet, nicht gelöscht: Ist der Spielstand unlesbar, kann man nach einer Rückfrage neu anfangen; verworfen wird nur das kaputte Spiel, Erinnerungen, entdeckte Formen und Einstellungen bleiben.

| Bereich | Inhalt | Lebensdauer |
| --- | --- | --- |
| `pet` | das lebende Tier: ID, Startwert, Zeitpunkt des Eis, Name (bleibt `null`, Mochipo heißt Mochipo; das Feld bleibt für später), dazu was nur die Oberfläche braucht: zuletzt gesehene Form (`shown`), zuletzt hingesehen (`seen`), Fundstücke, Rekord, Kunststücke | bis zum Tod |
| `log` | je Eintrag ein Datensatz: Pflege-Aktionen, UTC-Versatz, Pause an und aus, Besuch | bis zum Tod |
| `snapshot` | zuletzt berechneter Zustand, Regelversion, Zahl der eingerechneten Log-Einträge | laufend überschrieben |
| `companions` | Erinnerungen an verstorbene Tiere: Stufe, Form, Reifungen, gelebte Minuten, Ursache, Todeszeit, Kunststücke | dauerhaft |
| `unlocks` | gesehene Formen mit dem ersten Zeitpunkt, für die Galerie | dauerhaft |
| `settings` | Ton an/aus, Lautstärke, Vibration, Installationshinweis beantwortet | dauerhaft |

Tier, Log und Snapshot hängen an der ID des Tiers; mehrere Tiere wären ohne Umbau der Daten möglich. Der Abschied löscht Tier, Log und Snapshot, es bleibt die Erinnerung. Der Zustand (`PetState`) hält Zeit (Uhr-Minute, gelebte Minuten, UTC-Versatz), Entwicklung (Stufe, Form, Reifungen, Temperament), die sichtbaren Werte, Quengeln, stolzen Moment, Pause, Tod, und verborgen Krankheit, Fristen, Zähler je Stufe, Spielstil, Vorlieben, gewählte Gerichte und Andenken. `simulate(pet, log, snapshot, now)` ist eine reine Funktion ohne Zugriff auf Browser, Speicher oder Uhr.

Die App bittet den Browser, die Daten dauerhaft zu behalten (`navigator.storage.persist()`), sobald das erste Ei geschlüpft ist, und fragt bei jedem Start erneut, solange die Zusage fehlt. Auf dem iPhone haben Safari und die installierte App getrennte Speicher, und Safari löscht im Tab nach sieben Tagen Browser-Nutzung ohne Besuch alles, was die Seite gespeichert hat; ob `persist()` davor schützt, ist nicht belegt. Darum weist das Spiel einmal selbst aufs Installieren hin, mit einer Karte auf dem Hauptbildschirm und der Wahl „Im Browser spielen“: auf iPhone und iPad in jedem Browser, solange das Ei daliegt (für andere Browser dort ist das Löschen nicht belegt, die Karte sagt deshalb „kann verloren gehen“), auf Android, sobald der Browser seinen Dialog anbietet (dort zieht der Spielstand mit, die App ist das angenehmere Spielen). Dauerhaft angeboten wird die Installation nur in den Einstellungen; sie bleibt freiwillig, wer später installiert, beginnt auf dem iPhone neu.

## UI und Screens

Auf dem Handy füllt das Spiel den ganzen Bildschirm, ohne Rahmen. Auf dem Desktop füllt die Szene ebenfalls die ganze Fläche; die Bedienung sitzt in einer mittleren Spalte, so breit wie ein Handy im Hochformat (Einzelheiten in `docs/design.md`).

Die Screens hängen nicht am Browser-Verlauf: Die Adresse bleibt immer dieselbe, die Zurück-Geste des Geräts hat im Spiel keine Aufgabe, und wer neu lädt, beginnt auf dem Hauptbildschirm. Ein Wechsel zwischen Screens oder Orten lädt nichts nach, sonst fühlt er sich nicht flüssig an. Spiele und Momente haben keinen eigenen Screen; sie laufen in der Szene, ohne harten Wechsel.

1. **Hauptbildschirm:** Szene mit Mochipo, unten vier Bedürfnis-Blasen (Hunger, Laune, Sauberkeit, Schlaf). Sie zeigen den Füllstand und führen an den passenden Ort (Hunger in die Küche, Laune auf die Wiese, Sauberkeit zu den Häufchen im Zimmer oder sonst ins Bad, Schlaf ins Zimmer); gepflegt wird dort mit der Hand (Futter zum Mund ziehen, mit dem Schwamm rubbeln, das Licht ausmachen). Antippen bewirkt dasselbe wie Ziehen. Erzogen wird ohne Knöpfe: Quengelt Mochipo, steht eine zackige Wunschblase über ihm, das ✕ daneben ist Nein, ein Tipp auf die Blase Nachgeben; im stolzen Moment ist Streicheln Loben. Medizin erscheint bei Krankheit. Antippen von Mochipo = Streicheln. Einzelheiten in `docs/design.md`.
2. **„Während du weg warst …“:** keine Karte, sondern eine Begrüßung in der Szene. Nach einer Pause freut sich Mochipo, dass du da bist; je länger die Pause, desto größer die Freude (ab 30 Minuten klein, ab 6 Stunden groß, ab einem Tag sehr groß); danach hüpft die Blase dessen, was es braucht. Dazu eine kleine Zeile, die nur Schönes sagt (etwa „Mochipo hat 8 Stunden geschlafen“), gebaut aus den Ereignissen des Kerns; bisher nur zum Schlaf. Keine Liste der Versäumnisse, kein Schmollen: Ist Mochipo hungrig, traurig oder krank, ist die Freude kürzer und matter, und Mochipo zeigt den Grund selbst. Schläft es, schläft es weiter, höchstens ein Murmeln. Steht ein Moment an (Schlüpfen, Entwicklung, Abschied), ist er die Begrüßung. Gemessen wird die Pause ab „zuletzt hingesehen“ (`Pet.seen`).
3. **Status:** Das Herz oben klappt eine schmale Karte auf, Mochipo bleibt sichtbar und anfassbar. Sie zeigt, was sonst nirgends steht: die Stufe als Weg aus Blättchen mit einem Ring bis zur nächsten, das Alter in Tagen (am ersten Tag in Stunden), das Gewicht mit Mochipo als Zeiger auf einer Skala (leicht, gut, rundlich) und die Erziehung als vier Sternchen. Sattheit und Laune zeigen die Blasen.
4. **Spiele:** am Ort selbst: „Blüten fangen“ (der Blütenbaum startet es) und „Verstecken“ auf der Wiese, „Seifenblasen“ im Bad, „Rezept“ in der Küche ab der Jugend (die letzten drei starten als Wunsch von Mochipo). Oben zählt ein Schildchen mit, die Blasen treten zurück.
5. **Schlüpfen:** Das Ei kippelt, man hilft ihm durch Antippen, Mochipo schlüpft – in der Szene. Einen Namen vergibt man nicht: Mochipo heißt Mochipo, wie Tamagotchi; so prägt sich auch der Name der App ein. Davor kommt einmalig der Installationshinweis (siehe Datenmodell).
6. **Entwicklung:** großer Moment mit Licht und Musik, neue Form, Name der Form mit Grund klein darunter – in der Szene.
7. **Abschied:** wird zum Licht, Erinnerungskarte, „Neues Ei“ erst nach ein paar Sekunden – in der Szene.
8. **Bisherige Gefährten:** Fotoalbum mit Erinnerungen und allen Formen je Stufe, ungesehene als Silhouette mit Hinweis.
9. **Einstellungen:** Lautstärke, Vibration, Urlaubs-Modus, Installation, Info und Datenschutz (kurzer Text in `src/i18n/de.ts`, Kontakt als „philipp [at] tavra [punkt] de“; ein Impressum braucht es nicht).

Regeln: Tippflächen ≥ 48 × 48 px, nicht mögliche Aktionen ausgegraut; ohne Lesen spielbar; Ton standardmäßig an mit Stummschalter; Vibration bei Rufen auf Android (zweimal 40 ms, wenn eine Blase neu ruft, nur bei offener App, eigener Schalter); Schrift Nunito als eigene Datei auf dem eigenen Server (Lizenz OFL daneben); `prefers-reduced-motion` respektieren.

## Spätere Versionen

- Push-Nachrichten: Entscheidung nach der Testwoche. Ohne Server geht es nicht. Vorgesehen ist ein kleiner Dienst mit anonymem Fahrplan: Das Gerät schickt nur seine Push-Adresse und die Zeitpunkte aus `predict()`, der Dienst sendet zur rechten Zeit, der Text entsteht im Service Worker. Kein Sync, keine Konten, kein Spielstand auf dem Server. Vorarbeit (nachgelesen 2026-12-15): Vercel Hobby erlaubt Cron nur einmal täglich (bis 59 Minuten Abweichung); Upstash QStash schickt kostenlos 1.000 Nachrichten am Tag, mit höchstens sieben Tagen Verzögerung. Wege: (A) Vercel plus QStash – kein zweiter Hoster für Code, aber ein Dritter sieht die verschlüsselten Aufträge; (B) alles zu Cloudflare – Cron im Minutentakt kostenlos, dafür Umzug von Hosting, DNS und Bot-Regeln; (C) Seite bei Vercel, kleiner Worker bei Cloudflare. Philipps Tendenz: (C) – es darf nichts kosten und muss sicher sein; 1.000 Nachrichten reichen nicht, sollte die ganze Schule spielen (300 Kinder × sechs Erinnerungen), und Cloudflare kennt er. Vor dem Bau klären: `tavra.de` liegt per Nameserver bei Vercel (ein Worker unter `tavra.de` braucht die Zone bei Cloudflare, sonst `workers.dev`); „nur Aufrufe von Mochipo“ lässt sich über die Herkunft nicht gegen Skripte durchsetzen – Schutz geben Ratenbegrenzung, Prüfung der Push-Adresse gegen die bekannten Push-Dienste und eine Obergrenze je Gerät; die Grenzen des kostenlosen Workers entscheiden, ob Cron mit Datenbank oder ein Wecker je Gerät passt. Datenschutz: Push-Adresse und Zeitpunkte liegen dann auf einem Server, ab da gilt sicher die DSGVO – Datenschutzerklärung ergänzen, Vertrag zur Auftragsverarbeitung mit dem Hoster (der von Vercel nennt die Enterprise-Bedingungen; ob er im Hobby-Tarif gilt, ist unklar), Einwilligung von Kindern (in Deutschland erst ab 16 allein wirksam); ob Name und E-Mail-Adresse als Kontakt genügen oder die Postanschrift nötig ist (Art. 13 DSGVO), vor einem größeren Kreis klären
- Umzugs-Code per QR für den Gerätewechsel
- Erbe über Generationen als Bedingung für weitere Formen. Dafür muss mehr von einem Leben bleiben: Heute löscht der Abschied Tier, Log und Snapshot, es bleibt nur die Erinnerung
- Besuche: zwei Mochipos treffen sich per Link oder QR
- weitere Minispiele, Jahreszeiten, Wetter, Tag-Nacht-Wechsel nach echter Uhrzeit, etwa ein Himmel der Wiese, der sich mit der Tageszeit färbt (Schnee, Herbstblätter und Regen gibt es schon); weitere kleine Ereignisse wie ein Regenbogen nach dem Regen oder eine Seifenblase, die von selbst hereinschwebt
- Ein Kunststück je Vorliebe, etwa eine Fontäne für die Wasserratte, sodass jedes Leben andere Kunststücke zeigt
- weitere Sprachen per KI-Übersetzung, mindestens Englisch, Französisch und Spanisch; vorbereitet nach `docs/i18n.md`, „Übersetzen mit KI“. Dazu gehört dann eine Sprachwahl in den Einstellungen (bisher nur aus dem Browser) und ein Blick, ob längere Texte überall Platz haben
- Play Store prüfen (Philipp: „ob eine googlePlay Store Einbindung möglich ist“), etwa als TWA; dann muss `/.well-known/assetlinks.json` an der Challenge der Firewall vorbei. Langfristig ist eine Einbindung in die Stores wohl der beste Weg, auch fürs iPhone: Teilen lässt sich bisher nur der Link, und im Safari-Tab löscht Safari den Spielstand nach sieben Tagen ohne Besuch
- Auslieferung über Pull Requests mit ausführlicher CI-Kette und allen Tests vor dem Merge statt Push auf `main`, falls der Nutzerkreis wächst und Fehler mehr Schaden anrichten
- Barrierearmut über das Nötigste hinaus: ruhige Fassungen der dunklen Hintergründe bei „Bewegung reduzieren“ (Sterne und Glühwürmchen stehen still); die Gerichte in der Küche nennen beim Vorlesen, was es gibt (heute „Mahlzeit“ und „Andere Mahlzeit“); Karten auf dem Hauptbildschirm (Erinnerung, „Neu anfangen“, Installationshinweis) nehmen den Fokus und schließen mit Escape; der unsichtbare Knopf „Mochipo streicheln“ zeigt sich, wenn er den Fokus hat
