# Konzept Mochipo

Stand: 2026-12-17. Änderungen nur nach Entscheidung von Philipp; neue Entscheidungen zusätzlich in `entscheidungen.md`.

## Überblick

Mochipo ist ein Tamagotchi-artiges Spiel als Web-App: Man zieht ein glibberiges Gelee-Mochi vom Ei bis ins hohe Alter groß. Wie man es pflegt, bestimmt, wozu es sich entwickelt. Version 1 läuft komplett lokal im Browser, ohne Server, ohne Anmeldung.

**Zielgruppe:** Philipp, Familie und Freunde, Kinder ab etwa acht Jahren eingeschlossen. Alle können lesen; trotzdem soll das Spiel ohne Lesen funktionieren. Dass es bekannter wird, ist möglich, aber kein Ziel.

**Version 1 umfasst:**

- ein Tier pro Gerät, vom Ei bis zum Tod, danach ein neues Ei
- Pflege-Aktionen, Pflegefehler, Krankheit, Schlaf und Tod
- Entwicklung über 6 Stufen, je nach Spielstil und Pflege (Zahl der Formen: siehe Lebenszyklus)
- Urlaubs-Modus: Mochipo pausiert begrenzt
- ~~einfacher Export und Import der eigenen Daten~~ – entfällt (2026-12-17): Mochipo lebt in seinem Gerät; Kopien des Mochipo anderer soll es nicht geben
- Ausdruck der Gefühle über Animationen und einen Ausdrucks-Baukasten (Ebenen aus Blender, im Browser verformt)
- Galerie „Bisherige Gefährten“ mit freigeschalteten Formen
- installierbar als PWA, offline-fähig
- alle Texte übersetzbar angelegt (Version 1 nur Deutsch)

**Nicht in Version 1:** Push-Nachrichten (Entscheidung nach der Testwoche, siehe „Spätere Versionen“), Umzugs-Code per QR, Besuche zwischen Tieren, Anmeldung oder Konten, Programmier-Features, Werbung, Tracking, SEO.

## Spielmechanik

Mochipo hat sechs Werte, die mit der Zeit sinken oder steigen. Der Spieler hält sie mit sieben Aktionen im grünen Bereich. Wer zu lange nicht reagiert, sammelt Pflegefehler. Die Fehler steuern Gesundheit und Lebensdauer; die Form bestimmt der Spielstil (siehe Lebenszyklus).

### Werte

| Wert | Bereich | sichtbar? | Was ihn ändert |
| --- | --- | --- | --- |
| Sattheit | 0–4 Stück | ja, als Blase | sinkt mit der Zeit, Mahlzeit +1, Snack +1 |
| Laune | 0–4 Stück | ja, als Blase | sinkt mit der Zeit, Spiel gewonnen +2, verloren +1 (Blüten fangen, Verstecken, Seifenblasen), Ballspielen je Treffer ein Viertel (vier Treffer +1, im Zimmer und auf der Wiese, seit 2026-12-17), Streicheln +1 höchstens einmal je Stunde, Snack +1 |
| Häufchen | 0–4 | ja, im Bild | entstehen nach dem Essen: das erste kurz danach, weitere aus derselben Fütterung 20 bis 40 Minuten später; sie erscheinen nur, während jemand da ist, sonst kurz nach dem nächsten Öffnen (seit 2026-12-17). Während niemand da ist, läuft nur die Zeit bis zum ersten; die übrigen behalten ihren Abstand und kommen verteilt über den Besuch (seit 2026-12-19). Saubermachen entfernt alle, auch im Schlaf |
| Gewicht | in Gramm, gerechnet in Prozent vom Normalgewicht der Stufe (M2.18) | ja, im Status | Mahlzeit +2 %, Snack +10 %, Spielen und Üben −4 %, Ball −1 % je Treffer (Abnehmen nur bis zum Normalgewicht); wach Stoffwechsel zurück zum Normalgewicht, bei leerer Sattheit darunter |
| Erziehung | 0–100 % | ja, im Status | seit M3.22 aus vielen Faktoren (BG, BI, Platzhalter): Es zählt nur, was Mochipo etwas beibringt. Nein beim Quengeln +4 %, Loben im stolzen Moment +2 % (höchstens einmal je Stunde und dreimal am Tag); je höchstens einmal am Tag +1 % (seit BK): rechtzeitig ins Bett, Kunststück üben, nach einem verlorenen Spiel trösten, erste Mahlzeit des Tages ohne vorher zu naschen. Nachgeben −6 %, Quengeln übergehen −2 % (nur, solange jemand da ist) |
| Gesundheit | gesund / krank / kritisch | ja, über Animation | siehe Krankheit |

Verborgen und nur intern: **Pflegefehler** (Zähler pro Stufe und gesamt), **Zuwendung** (an wie vielen Tagen gespielt, gelobt oder gestreichelt wurde) und **Charakterzüge** (siehe Lebenszyklus).

### Aktionen

1. **Füttern:** Mahlzeit oder Snack. Ist die Sattheit voll, verweigert Mochipo die Mahlzeit. Snacks nimmt es immer: Sie machen satt und froh, aber dick und in Mengen krank (entschieden am 2026-12-16).
2. **Spielen:** das Minispiel „Blüten fangen“ auf der Wiese. Antippen des Blütenbaums startet es, ohne eigenen Bildschirm. Blüten trudeln vom Himmel, Mochipo fängt sie – durch Ziehen oder durch Tippen links und rechts. Rund 15 Sekunden, acht Blüten; ab fünf gefangenen ist gewonnen. Wer gewinnt, bekommt mehr und schnellere Blüten (bis zehn, ab sieben gewonnen), wer verliert, wieder weniger; die meisten Blüten einer Runde sind der Rekord dieses Mochipo und werden gefeiert, wenn er fällt (AB2, Platzhalter). Auch Verlieren hebt die Laune ein wenig. Ist die Laune schon voll, zählt eine Runde nicht mehr, gespielt werden darf trotzdem. Daneben liegt auf der Wiese ein Ball: Trifft er Mochipo, ist das Ballspielen, eine kleine Belohnung, deutlich weniger als das Minispiel (entschieden am 2026-12-17). Seit M2.15 gibt es zwei weitere Spiele, „Verstecken“ auf der Wiese und „Seifenblasen“ im Bad; sie belohnen wie das Minispiel deutlich mehr als der Ball (siehe „Etwas zu tun“).
3. **Saubermachen und Baden** (seit 2026-12-17 zwei Ursachen, eine Blase): Häufchen macht man im Zimmer weg, auch im Schlaf. Beim Spielen und Naschen bekommt Mochipo manchmal Flecken (Matsch, Gras, Krümel; höchstens drei, nur wenn jemand da ist); im Bad rubbelt man sie mit dem Schwamm einzeln ab, der letzte bringt Seifenblasen und Freude. Flecken sind kein Pflegefehler und machen nicht krank, ab zwei ist Mochipo etwas unzufrieden. Die Sauberkeits-Blase zeigt beides zusammen und führt zuerst zu den Häufchen.
4. **Medizin:** heilt Krankheit, je nach Schwere 1–2 Dosen. Auch „kritisch“ durch Krankheit heilt nur Medizin.
5. **Licht aus/an und ins Bett bringen:** Licht aus ist ab der Zubettgehzeit erlaubt, drei Stunden vor der Schlafzeit (entschieden am 2026-12-16). Seit 2026-12-17 (M2.15 f) bringt man Mochipo damit ins Bett: Im Dunkeln schläft es binnen einer Minute ein und schläft bis zum Morgen; Licht an weckt es wieder. Müde sieht es nur in der letzten Stunde vor der Schlafzeit aus und ist dann lebendig müde (gähnt, reibt sich die Augen, nickt ein, kuschelt sich beim Kraulen in die Hand). Morgens geht das Licht von selbst an. Seit M3.15 will ein freches Mochipo in der Müdigkeit manchmal weiterspielen (Quengeln); wer nachgibt, hat ein Mochipo, das eine Stunde länger wach bleibt (danach geht das Licht von selbst aus) und morgens müde und schlechter gelaunt ist.
6. **Nein sagen / Loben** (seit M3.15, BA und BD): Mochipo quengelt, wenn es etwas will, das gerade nicht gut ist – satt naschen, zur Schlafenszeit weiterspielen, nicht baden, keine Medizin. Naschen will ein sattes Mochipo seit M3.22 (BK) auch beim Ankommen des Spielers manchmal, ein freches öfter (Platzhalter: bei 0 % Erziehung bei jedem zweiten Besuch, bei 100 % bei jedem siebten); so erlebt jeder das Quengeln regelmäßig. Die Quengelblase ist zackig. Das ✕ daneben ist Nein und hebt die Erziehung; ein Tipp auf die Blase ist Nachgeben: Mochipo bekommt, was es will, mit der natürlichen Folge, und wird frecher. Nach einem Nein schmollt es kurz, beruhigt sich und hält den Kopf hin – das ist ein stolzer Moment, Antippen lobt. Weitere stolze Momente: nach einem gewonnenen Spiel oder genommener Medizin. Nach einem verlorenen Spiel ist es geknickt und hält den Kopf hin; Streicheln tröstet (seit M3.22). Erziehung entsteht seit M3.22 aus vielen Faktoren (Tabelle der Werte): Grenzen (Nein), Routinen (rechtzeitig ins Bett, erst die Mahlzeit) und Ermutigung (Loben, Kunststück üben, Trost). Zählt ein Faktor, steigen neben Mochipos Kopf kleine Sternchen auf, beim Nein erst, wenn es sich beruhigt hat; so merkt ein Kind, was zählt. Loben außerhalb davon ist wirkungslos, aber ohne Abzug; ein Nein ohne Quengeln auch. Im Schlaf endet jedes Quengeln. Niedrige Erziehung hat Folgen: Mochipo quengelt öfter, lernt Kunststücke langsamer und braucht bei der Pflege manchmal einen zweiten Versuch; die Reifeform verlangt mindestens 50 % Erziehung. Alles lässt sich mit Beharrlichkeit wieder drehen.
7. **Streicheln:** Antippen von Mochipo. Es wabbelt und reagiert, zählt zur Zuwendung. Laune +1 höchstens einmal pro Stunde.

### Pflegefehler

Ein Pflegefehler entsteht, wenn …

- Sattheit oder Laune länger als **5 Stunden** auf 0 stehen (jeder weitere 5-Stunden-Block zählt erneut). Von voll bis zum ersten Fehler vergehen so im Grundtakt rund 10 Stunden ohne Füttern und 11 ohne Zuwendung, ohne Besuch seit M2.15 (c) rund 15 und 17 (entschieden am 2026-12-16, vorher 3 Stunden),
- Häufchen länger als **4 Stunden** liegen bleiben,
- das Licht nach Beginn des Nachtschlafs länger als **1 Stunde** an bleibt (Nickerchen zählen nicht).

**Etwas zu tun** (M2.15, 2026-12-17): Wer drin ist, soll immer etwas zu tun haben und Abwechslung bekommen, ohne dass daraus ein Rollenspiel wird. Mochipo teilt kleine Wünsche in einer Gedankenblase mit (gekrault werden, den Ball zugeworfen bekommen, einen Snack, Verstecken, Blüten fangen, Seifenblasen); erfüllt freut es sich. Drei kleine Spiele, je an einem Ort: Blüten fangen und Verstecken auf der Wiese, Seifenblasen im Bad; jedes zählt für die Laune, solange sie nicht voll ist, und wird mit dem Können etwas schwerer. Freude zeigt Mochipo jedes Mal etwas anders, manchmal schubst es den Ball zurück. Lässt man es in Ruhe, tut es von sich aus etwas (zur Seite hüpfen, allein mit dem Ball spielen, dösen). In der Küche wechselt das Essen, jedes Mochipo hat ein Lieblingsessen. Nach einer gewonnenen Runde findet es manchmal ein Fundstück, das im Zimmer liegen bleibt. Seit M3.23 (BO) gibt es dazu vier späte Funde (Eichel, Knopf, Schlüssel, Meerglas), die nur Erwachsene finden, höchstens einen alle fünf Tage; sie stehen auf einem Wandbrett, das ab der Erwachsenenzeit im Zimmer hängt. **Küchenspiel „Rezept“** (M3.23, BO, BP, ab der Jugend, Start als Wunsch „kochen“): Schalen und Kuchen gehen weg, links steht ein Topf, vorn vier Zutaten (Möhre, Pilz, Tomate, Brokkoli). Mochipo denkt in einer Gedankenblase nacheinander an zwei bis vier davon; man wirft sie in derselben Reihenfolge in den Topf. Eine falsche beendet die Runde, ist alles drin, kostet Mochipo mit Herzen. Wer gewinnt, bekommt längere Rezepte. Es zählt für die Laune wie die anderen Spiele und voll auf „Genießer“, macht nicht satt und ändert das Gewicht nicht.

**Etwas, das wächst** (M2.17, 2026-12-18): Mochipo lernt über Tage Kunststücke (Purzelbaum und Pfannkuchen ab der Kind-Stufe, Sternsprung ab der Jugend; seit M3.23 für Erwachsene Turm, Wackeltanz und Doppelsalto, gestaffelt je Woche der Erwachsenenzeit eins, damit die lange Zeit immer wieder Neues bringt, BO; als Senior sind alle offen). Auf der Turnmatte im Zimmer übt man mit ihm: Wer im richtigen Moment tippt, hilft ihm. Je Tag zählt eine Übung, nach drei Übungstagen sitzt es. Ein verpasster Tag kostet nichts, Gelerntes bleibt. Gelernte Kunststücke zeigt Mochipo von sich aus, und sie stehen auf der Erinnerungskarte. Belohnt wird das Wiederkommen, nicht das Durchspielen; keine Währung. Die Kunststücke gehören zum jeweiligen Mochipo, der Kern kennt sie nicht.

**Neues bei jedem Besuch** (M2.17, 2026-12-18): Nach einer Pause bringt jeder Besuch ein kleines Ereignis, das man antippen kann: ein Vogel auf der Lampe, ein Schmetterling, der sich auf Mochipos Blättchen setzt, ein Traum am Morgen, im Winter Schnee auf der Wiese. Seit M3.23 (BO): ein Marienkäfer, der auf Mochipo landet (Antippen kitzelt), im Herbst fallende Blätter auf der Wiese, außerhalb des Winters manchmal ein kurzer Regenschauer auf der Wiese (nur, wenn kein Spiel läuft) mit einer Pfütze danach, in die Mochipo hüpft (eine Wasserratte mit Herzen), und an Lebenstag 10, 20, 30, 40 und 50 ein kleiner Jubel bei der Begrüßung. Nur Freude und Abwechslung, nichts zu sammeln, keine Wirkung auf Mochipo.

**Ohne Besuch ruhiger** (entschieden am 2026-12-17, M2.15 c): Solange jemand da ist (die App ist sichtbar oder jemand hat in den letzten fünf Minuten etwas getan), sinken Sattheit und Laune dreimal so schnell; ist niemand da, halb so schnell. Wer drin ist, hat etwas zu tun; wer weg ist, findet kein ausgehungertes Mochipo. Häufchen, Schlaf und die Fristen der Pflegefehler bleiben davon unberührt.

**Ohne Besuch passiert wenig.** Pflegefehler sind je Abwesenheit gedeckelt (Startwert: höchstens einer je Art und Tag). Quengeln kostet in der Abwesenheit nichts. Wer es übergeht, solange er da ist, verliert etwas Erziehung (seit M3.15); ein Pflegefehler ist das nicht.

**Balancing-Ziel:** Wer dreimal am Tag schaut, pflegt gut. Vernachlässigung entsteht erst über Tage. Seltene Formen gibt es nur bei sehr guter Pflege.

**Emotionen erklären das Spiel** (entschieden am 2026-12-16): Was eine Handlung bewirkt, zeigt Mochipo über seine Emotionen – wer es glücklich, aber dick füttern will, darf das und sieht die Folgen. Das Spiel erklärt sich beim Spielen selbst, ohne Wiki. Kniffe, die man sich auf dem Schulhof weitererzählt, gehören dazu.

**Belohnen statt bestrafen** (entschieden am 2026-12-16): Das Spiel soll oft geöffnet werden und genau das belohnen. Wer drin ist, hat immer etwas zu tun und wird dafür belohnt; das Häufchen kommt deshalb kurz nach dem Essen, solange man noch da ist. Abwesenheit wird nicht bestraft: Ein Kind, das in der Schule kein Handy nutzen darf, soll keinen Nachteil haben. Die Fristen der Pflegefehler oben sind seit dem 2026-12-16 daran angepasst (Lebenslauf-Simulator, `docs/balancing.md`).

### Schlaf

Jede Stufe hat feste Schlafzeiten (Startwerte): Baby 19–6:30 Uhr, Kind 20–6:30 Uhr, Jugend 21–6:30 Uhr, Erwachsen und Senior 22–6:30 Uhr (entschieden am 2026-12-16, vorher 21:30–7:30 und für Baby und Kind bis 7 Uhr: Wer vor der Schule oder Arbeit vorbeischaut oder abends spät nach Hause kommt, soll füttern können), die Geheimform `secret-moon` 23–9 Uhr. Keine Einstellung durch den Spieler. Die Schlafzeiten gelten in Ortszeit. Im Schlaf sinken Sattheit und Laune nur mit 20 % der normalen Geschwindigkeit, die Fristen bis „kritisch“ und bis zum Tod ruhen, und außer dem Licht gibt es keine Pflegefehler. Wecken ist nicht möglich: Licht an weckt nur ein Mochipo, das in der Zubettgehzeit ins Bett gebracht wurde (M2.15 f); im Schlaf angetippt, rüttelt es sich kurz wach und schläft weiter, ohne Folgen im Kern (M2.8).

**Offen (2026-12-16): Morgenbesuch weckt.** Ein Besuch kurz vor der Aufwachzeit, etwa in der letzten Stunde, könnte Mochipo wecken („Guten Morgen“). Das wäre natürlicher als jede feste Uhrzeit: Wer früh aus dem Haus muss, fände kein schlafendes Mochipo mehr vor. Neue Mechanik, noch nicht entschieden.

### Urlaubs-Modus

Der Spieler kann Mochipo begrenzt pausieren. In der Pause altert es nicht, und es passiert nichts. Dafür sind im Kern Lebenszeit und Uhrzeit getrennt: Alter und Stufen zählen gelebte Minuten, die Schlafzeiten hängen an der Uhr. Grenzen (entschieden am 2026-12-15): Der Schalter liegt in den Einstellungen. Eine Pause dauert höchstens 14 Tage und endet dann von selbst. Solange Mochipo kritisch ist, lässt sie sich nicht einschalten. In der Pause schläft Mochipo, die Blasen ruhen, oben zeigt ein Koffer die restlichen Tage; ein Tipp auf den Koffer führt zu den Einstellungen, wo sich die Pause beenden lässt (M2.10).

### Krankheit

Mochipo kann krank werden durch: Häufchen, die zu lange liegen, mehr als 8 Snacks innerhalb von 24 Stunden, oder einen Pflegefehler bei Sattheit. Jeder Auslöser würfelt mit fester Wahrscheinlichkeit (deterministischer Zufall; Startwerte: 50 % bei liegen gelassenem Häufchen, 15 % je Snack über acht, 25 % bei einem Pflegefehler bei Sattheit). Snacks seit 2026-12-16 (vorher mehr als 5, je 30 %): Wer mäßig nascht, wird praktisch nie krank, wer überwiegend Snacks gibt, etwa alle zwei Tage. Krank heißt: zittert, Spiralaugen, frisst und spielt nicht. Unbehandelt wird es nach **12 wachen Stunden** kritisch.

### Tod

- **Kritisch** wird Mochipo, wenn es seit 12 wachen Stunden unbehandelt krank ist oder seit 12 wachen Stunden Sattheit 0 hat. Geheilt wird nach Ursache: eine Mahlzeit bei Hunger, Medizin bei Krankheit.
- **Stirbt**, wenn es danach weitere **30 wache Stunden** kritisch bleibt (entschieden am 2026-12-16, vorher 18). Die Fristen ruhen im Schlaf: Vom ersten Problem bis zum Tod vergehen 42 wache Stunden, von der letzten Mahlzeit rund drei Tage Uhrzeit. Ein voller Arbeitstag gefährdet Mochipo nicht, ein vergessenes Wochenende überlebt es kritisch. Für längere Abwesenheit gibt es den Urlaubs-Modus.
- **Am Lebensende** stirbt es auch bei bester Pflege, als Senior und ganz friedlich.
- **Der Weg dahin** (entschieden am 2026-12-16): Sterben kann Mochipo nur, wenn man es bewusst ignoriert. Bis dahin zeigt es über Emotionen wie „beleidigt“, was los ist; es wieder aufzupäppeln darf Spaß machen. Sofort bestraft wird nicht.
- **Darstellung:** Mochipo schläft ein und wird zu einem kleinen Licht, das nach oben schwebt. Kein Grab, nichts Gruseliges. Danach eine Erinnerungskarte (Alter, Endform, Ursache in freundlichen Worten) und ein neues Ei.

## Lebenszyklus und Entwicklungsbaum

**Stil-Baum statt Fehlerleiter** (entschieden am 2026-12-15): Die Form zeigt, wie man gespielt hat. Die Pflegequalität bestimmt, wie gesund und alt Mochipo wird. Keine Form ist eine Strafe.

### Leitmotiv: das Blättchen

Auf Mochipos Kopf wächst ein Blättchen, das den Lebenslauf erzählt:

| Stufe | Blättchen | Figuren |
| --- | --- | --- |
| Ei | – | `egg` |
| Baby | Keim | `baby` |
| Kind | zwei Blätter | `child-lively`, `child-gentle` |
| Jugend | Knospe | `teen-wild`, `teen-gentle`, `teen-round` |
| Erwachsen | Knospe, je Form anders | sechs Formen und drei Geheimformen, siehe unten |
| Reifeform | die Knospe blüht auf | keine neue Figur: zusätzliche Ebene auf der Erwachsenenform |
| Senior | die Blüte wird zur Pusteblume | keine neue Figur: Farb- und Ebenen-Variante |

Am Ende steigt das Licht wie ein Samen auf. Zusammen sind das 15 Figuren plus Ei.

### Charakterzüge

Mochipo sammelt verdeckt Züge aus dem Spielstil. Jeder ist eine Zahl von 0 bis 1; wie sie genau berechnet werden, steht als Startwerte in `src/core/balance.ts`, `src/core/likes.ts` und `src/core/traits.ts`.

**Vorlieben statt Mengen (M3.13, entschieden am 2026-12-18, AW, AX).** Gezählt wird, *womit* ein Kind Mochipo freiwillig Freude macht, nicht wie viel. Jede Beschäftigung (Spiel, Spielzeug, Kunststück, Streicheln, Kuchen) steht in einem **Katalog** (`activities` in `src/core/forms.ts`) und sagt, auf welche Vorlieben sie einzahlt. Ein neues Spiel, Gericht oder Spielzeug ist ein neuer Eintrag; die Regeln bleiben. Pflicht (Waschen, Saubermachen, Medizin, Licht) zählt nicht als Vorliebe (AZ2). Beim Essen zählt, welches Gericht man wählt, schwach (AZ1: Reis → fleißig, Suppe → verschmust, Obst → flink, Platzhalter). Gelesen wird der Anteil jeder Vorliebe an allem, mit einer Dämpfung, solange wenig geschah; jüngere Tage zählen mehr (Halbwertszeit zwei Tage), so kann sich Mochipo mit dem Kind verändern.

**Angeborenes Temperament** (entschieden am 2026-12-16): Jedes Mochipo bringt aus seinem Startwert eine kleine zufällige Neigung mit – je Vorliebe und für die Nachteule einen Zuschlag (seit M3.13 höchstens 0,15), dazu eine eigene Erziehung zu Beginn. Für Geheimformen und die Reifeform zählt das Angeborene nicht.

| Zug | wächst durch |
| --- | --- |
| flink | Blüten fangen, Ballspielen, Obst |
| neugierig | Verstecken |
| Wasserratte | Seifenblasen |
| fleißig | Kunststücke üben, Reis |
| verschmust | Streicheln (zählt schwach: es gehört zu jedem Besuch), Suppe |
| Genießer | das Küchenspiel „Rezept“ (ab der Jugend, seit M3.23), Kuchen (seit M3.23 nur halb, BP) |
| brav oder frech | hohe oder niedrige Erziehung |
| Nachteule | Pflege überwiegend am Abend |
| rundlich | das Gewicht (M2.18) |

Die Züge zeigen sich auch im Verhalten (siehe „Charakter“; verspielt wirkt, wer flink oder neugierig ist). **Andenken (AX6):** Beim Verlassen einer Stufe behält Mochipo ein kleines Andenken seiner stärksten Vorliebe, wenn eine deutlich hervorsticht; seit M3.18 hängt es als kleines Anhängsel an Mochipo (Schleifchen, Kleeblatt, Muschel, Stern, Herz, Keks), rechts und links am Kopf, dann an den Wangen, und bleibt durch alle Stufen. **Roter Faden (M3.18, BV):** Jede Vorliebe hat eine Leitfarbe und ein Leitmerkmal, das von Stufe zu Stufe wächst; so sieht ein Kind, wohin sein Mochipo sich entwickelt.

### Formen

Beim Wechsel der Stufe entscheidet der Stand der Züge. Jede Form der nächsten Stufe ist erreichbar; es gibt keine Pfade, die etwas verbauen. Seit M3.13 ist jede Stufe eine echte Wahl; die neuen Formen sind Platzhalter, ihr Aussehen entsteht in M3.9. Sticht nichts heraus, ist Mochipo auf jeder Stufe „ausgeglichen“ (BB, M3.14); beim Erwachsenen entscheidet vorher noch die Erziehung. Eine Vorliebe sticht heraus ab 0,3 Stärke und 0,05 Vorsprung (Platzhalter).

| Stufe | Form | entsteht, wenn … |
| --- | --- | --- |
| Kind | `child-balanced` | nichts heraussticht (Ersatz, BB) |
| Kind | `child-lively` | flink, neugierig oder frech am stärksten ist |
| Kind | `child-gentle` | verschmust, Genießer oder brav am stärksten ist |
| Kind | `child-splashy` | Wasserratte oder fleißig am stärksten ist |
| Jugend | `teen-balanced` | nichts heraussticht (Ersatz, BB) |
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

**Geheimformen** haben Vorrang vor den übrigen Erwachsenenformen, wenn ihre Bedingung beim Erwachsenwerden erfüllt ist:

| Form | Bedingung (Startwert) | Hinweis in der Galerie |
| --- | --- | --- |
| `secret-moon` | überwiegend am Abend gepflegt | etwas mit Mond und Sternen |
| `secret-heart` | sehr hohe Zuwendung über die ganze Jugend: an fast jedem Tag, sehr verschmust und viel gezähltes Streicheln | etwas mit Herzen |
| `secret-star` | die beste Geheimform: vom Schlüpfen bis zum Erwachsenen ohne Pflegefehler, Erziehung mindestens 95 % (seit M3.22, BI; vorher 100 %), Zuwendung an fast jedem Tag, vielseitig (seit M3.13: mindestens vier Vorlieben ab 0,45; seit M3.23 ab 0,4, weil sich das Spielen mit dem Küchenspiel auf sechs Vorlieben verteilt) | etwas mit einem Stern |

Die beste Geheimform bekommt nur, wer etwas Besonderes getan und viel Arbeit hineingesteckt hat; ein normales Spiel ergibt eine normale Form (entschieden am 2026-12-16).

**Reifeform:** Nach 14 Tagen als Erwachsener blüht die Knospe auf, wenn es in dieser Zeit höchstens drei Pflegefehler, mindestens zehn Tage mit Zuwendung und mindestens 50-mal gezähltes Streicheln gab (höchstens einmal je Stunde, also etwa vier Besuche am Tag) und die Erziehung bei mindestens 50 % liegt (seit M3.15, BD, Platzhalter). Sonst bleibt die Knospe – ohne Strafe. Die Reifeform ist ein Erfolgserlebnis für besonders eifrige Spieler (entschieden am 2026-12-16); weitere Formen für mehr Eigenart je nach Erziehung und Pflege sollen dazukommen.

Weitere Regeln:

- Pflegefehler werden je Stufe und insgesamt gezählt; für die Lebensdauer zählt die Gesamtsumme.
- Besondere Momente warten auf den Besuch (entschieden am 2026-12-15): Schlüpfen, Entwicklung, Reifeform und Abschied rechnet der Kern zum richtigen Zeitpunkt aus; gespielt werden sie beim nächsten Öffnen der App. Die Abläufe stehen in `docs/design.md`.
- Die Galerie zeigt ungesehene Formen als Silhouette mit einem kleinen Hinweis; die Reifeform zählt dort als eigene Entdeckung.
- Der Baum ist ein Graph aus Daten (`forms.ts`): Eine weitere Form oder Stufe ist ein neuer Eintrag. Später möglich: Erbe über Generationen.
- Alle Schwellen sind Startwerte; der Lebenslauf-Simulator justiert sie in Phase 1. Das Aussehen der Figuren entsteht in `blender/formen.py` (M3.18).

## Zeit-Simulation und Balancing

Die Simulation ist deterministisch: Aus Startwert, Pflege-Log und aktueller Uhrzeit ergibt sich immer derselbe Zustand, egal wie oft oder wann die App geöffnet wird.

- **Takt:** Schritte von 1 Minute Spielzeit. Beim Öffnen werden alle Schritte seit dem letzten Stand nachgeholt (8 Wochen ≈ 80.000 Schritte).
- **Zufall nach Minute, nicht nach Aufruf:** Jeder Wurf hängt nur von Startwert, Minutenindex und Kanal ab (zählerbasierter Zufall). Das Ergebnis ist unabhängig davon, wie oft die App geöffnet wurde.
- **Aktionen** werden mit Zeitstempel ins Pflege-Log geschrieben und in den Takt eingespielt.
- **Der Snapshot ist die Wahrheit.** Er speichert den zuletzt berechneten Zustand samt Regelversion. Das Log ist nur Tagebuch und wird nie über den Snapshot hinaus neu durchgerechnet. Ändern sich später Regeln oder Zahlen, gelten sie ab dem Snapshot – ein lebendes Tier verändert sich nicht rückwirkend. Das Log wird nur angehängt, nie umsortiert oder gekürzt: Der Snapshot merkt sich, wie viele Einträge eingerechnet sind. Trifft eine ältere App auf einen Snapshot neuerer Regeln, rechnet sie nicht, sondern lädt sich selbst neu.
- **Ortszeit:** Der Kern kennt keine Uhr und keine Zeitzone. Die Oberfläche schreibt den UTC-Versatz beim Schlüpfen und bei jeder Änderung (Sommerzeit, Reise) als Eintrag ins Log.
- **Lebenszeit und Uhrzeit sind getrennt:** Alter und Stufen zählen gelebte Minuten (im Urlaubs-Modus stehen sie), Schlafzeiten hängen an der Uhr.
- **Uhr zurückgestellt:** kein Rückwärtsrechnen, die Simulation wartet. Ein Eintrag mit einem Zeitpunkt vor dem bisher Gerechneten wirkt „jetzt“, in der Minute des Snapshots, statt verloren zu gehen. Vorstellen der Uhr wird nicht abgefangen.
- **Vorausschau:** Die Simulation kann ohne Aktionen in die Zukunft rechnen – Grundlage für spätere Push-Nachrichten.
- **Zeitraffer für Tests:** `/?zeitraffer` mit ×1, ×60 und ×600 und eigener Datenbank (seit M2.4); der Spielstand unter der normalen Adresse bleibt unberührt.

### Lebensphasen

| Stufe | Dauer | Formen |
| --- | --- | --- |
| Ei | höchstens 10 Minuten; der Spieler hilft beim Schlüpfen, dann geht es schneller | 1 |
| Baby | 1 Tag | 1 |
| Kind | 3 Tage | 2 |
| Jugend | 7 Tage | 3 |
| Erwachsen | 7–28 Tage, je nach Pflege (seit M3.23, BO, Platzhalter bis M5.1; vorher 16–37); nach 14 Tagen kann die Reifeform aufblühen | 6 und 3 Geheimformen |
| Senior | ca. 5 Tage | Variante der jeweiligen Erwachsenenform |

Gesamt: etwa 3,3 Wochen bei schlechter Pflege bis etwa 6,3 Wochen bei sehr guter (seit M3.23, BO: lieber mehr Leben, mehr Formen in der Galerie, als eine lange gleiche Erwachsenenzeit).

### Startwerte

| Größe | Baby | ab Kind |
| --- | --- | --- |
| Sattheit −1 alle | 30 Min | 75 Min |
| Laune −1 alle | 40 Min | 90 Min |
| Häufchen nach Mahlzeit | kurz danach (Startwert: 2 Min) | kurz danach (Startwert: 2 Min) |

Das ist der Grundtakt. Seit M2.15 (c) sinken Sattheit und Laune dreimal so schnell, solange jemand da ist, und halb so schnell ohne Besuch (siehe „Ohne Besuch ruhiger“). Ohne Besuch ist eine volle Anzeige ab dem Kind damit nach rund 10 bis 12 Stunden leer (im Grundtakt 5 bis 6), der erste Pflegefehler kommt 5 Stunden danach. Drei Blicke am Tag reichen für gute Pflege.

### Dauer der Erwachsenenphase

```
D_erwachsen = 21 − min(1,5 · F, 14) + min(Z, 7)   [Tage]
```

F = Zahl der Pflegefehler im ganzen Leben, Z = Zuwendungs-Bonus: ein Tag je fünf Tage mit mindestens einer Zuwendung (Spielen, Loben, Streicheln), höchstens sieben. Ergebnis: 7–28 Tage (seit M3.23, BO; vorher 30 Grundtage, 16–37). Die Reifeform erlaubt höchstens drei Fehler; wer so wenige hat, ist mindestens 16,5 Tage erwachsen und erlebt das Aufblühen nach 14. Weil Pflegefehler je Abwesenheit gedeckelt sind, muss der Simulator die Formel neu einstellen.

Normalgewicht je Stufe (Startwerte): Baby 5 g, Kind 10 g, Jugend 20 g, Erwachsen 30 g.

**Gewicht mit Folgen (M2.18, entschieden am 2026-12-18, AS und AT; alle Zahlen Platzhalter in `balance.ts`, eingestellt mit dem Simulator).** Aus Philipps Idee vom 2026-12-16: Wer viel nascht und wenig spielt, bekommt ein rundliches, träges Mochipo.

- **Rechnung in Prozent:** Mahlzeit, Kuchen und Spiel ändern das Gewicht um einen Anteil vom Normalgewicht der Stufe; beim Stufenwechsel bleibt der Anteil. Gezeigt wird in Gramm.
- **Stoffwechsel:** Wach baut Mochipo ab, was über dem Normalgewicht liegt (gleichmäßig und dazu ein Anteil vom Überschuss, so pendelt es sich ein), nie darunter. Spielen, Kunststück-Üben und Ballspielen helfen beim Abnehmen (AU1), aber nur bis zum Normalgewicht. Hungrig nimmt Mochipo nie langsamer ab als satt. Unter das Normalgewicht bringt allein der Hunger (leere Sattheit, wach), bis zur Untergrenze. Im Schlaf ruht beides.
- **Grenzen:** leicht unter 85 %, rundlich über 130 %; Spanne 50 bis 250 %. Gemessen mit dem Simulator: Wer bei Hunger füttert, bleibt bei rund 100 %; viel Kuchen ergibt rundlich (Snack-Fan um 190 %, Nascher am oberen Rand), Vernachlässigung leicht.
- **Folgen in den Regeln:** Ein rundliches Mochipo verträgt weniger Kuchen (sieben statt acht am Tag, bevor es krank werden kann) und ist nach einem Kuchen schneller wieder hungrig (15 % des Wegs zur nächsten Stufe Sattheit sind gleich gegangen, AU3). Der Zug „rundlich“ spricht bei der Entwicklung für die runden Formen (`teen-round`, `adult-gourmand`), neben „verfressen“; eine rundliche Form ist nicht schlechter. Den Umbau der Formwahl macht M3.13.
- **Folgen in der Anzeige:** Rundlich ist Mochipo breiter, tiefer und schwerer im Wackeln, läuft langsamer, hüpft niedriger und schnauft nach einem Spiel, einer Übung und einer Serie von Balltreffern (AU2); leicht ist es schmaler und höher. Es hat nicht seltener Einfälle, sondern öfter solche, die zurückführen: Es wünscht sich Ballspielen oder ein Spiel (AT1). Ohne Spott: kein „dick“ in Texten, nichts Beschämendes, der Weg zurück ist sichtbar.
- **Spielstände von früher:** Beim Wechsel auf Regelversion 9 gilt einmalig das Normalgewicht der Stufe (AT2).
- Später, nach dem Ausprobieren: Minispiele für ein rundliches Mochipo etwas schwerer, dafür zählen sie doppelt fürs Abnehmen (AS4 c).

## Emotionen und Animationen

Mochipo zeigt jeden Zustand über Körper und Gesicht, nicht über Balken. Der Gelee-Körper darf stark stauchen, dehnen und zerfließen, und er reagiert auf den Finger: Man kann Mochipo antippen und daran ziehen, es wabbelt nach.

### Ausdrucks-Baukasten

Ein Ausdruck entsteht aus vier Teilen, die sich frei kombinieren lassen (Entscheidung vom 2026-12-15):

- **Haltung:** Animation des Körpers als Daten (Stauchen, Dehnen, Neigen, Zerfließen, Aufplustern, Springen)
- **Augen:** Zustände als Bilder aus Blender (offen, Bogen-Lachen, halb zu, zu, feucht, Spirale …), dazu Blinzeln und Blickrichtung
- **Mund:** im Browser gezeichnete Kurve mit Krümmung, Öffnung und Breite – fließende Übergänge, auch Kauen und Gähnen
- **Effekt-Elemente:** kleine eigene Bilder mit eigener Bewegung an Ankerpunkten (Schlaf-Bläschen, Schweißtropfen, Träne, Herz, Funkeln, Dampfwölkchen …). Von Emojis inspiriert, aber selbst im Mochipo-Look gestaltet; keine echten Emoji-Zeichen und keine Schrift

Die folgende Tabelle nennt die wichtigsten Stimmungen. Sie sind Kombinationen aus dem Baukasten, keine eigenen Bildfolgen.

### Charakter

Die Charakterzüge aus dem Stil-Baum sieht man: was Mochipo von sich aus tut (ein verspieltes hüpft öfter spontan), wie es sich bewegt (Tempo, Sprunghöhe, Wabbeligkeit), wie es auf den Finger reagiert (ein verschmustes lehnt sich in die Berührung) und wie es beim Öffnen begrüßt. Aus dem Startwert bekommt jedes Mochipo zusätzlich einen kleinen Bewegungs-Fingerabdruck. Der Kern berechnet nur die Charakterzüge; die Szene setzt sie um.

**Eigenheiten statt starrer Charaktere (M3.16, BN).** Drei Bewegungs-Charaktere (ruhig, verspielt, verschmust) geben Tempo, Stimme und Grundton. Dazu zeigt jede Vorliebe eigene Einfälle und kleine optische Merkmale, je stärker, desto deutlicher; Züge mischen sich (`src/scene/quirks.ts`): flink hüpft öfter und federt mehr, neugierig späht umher und blinzelt seltener, die Wasserratte macht Bläschen und glänzt nass mit Tröpfchen, fleißig übt von selbst ein Stück Purzelbaum und steht straffer, der Genießer leckt sich die Lippen und hat rosigere Bäckchen, verschmust wiegt sich mit Herzen und ist weicher. Ein braves Mochipo (ab 50 % Erziehung, mit steigender öfter) verbeugt sich nach dem Essen, wiegt sich beim Licht aus zum „gute Nacht“ und räumt den Ball zur Seite. Der Senior wird mit jedem Tag ruhiger.

### Stimmungen (Schleife)

| Stimmung | Wann | Körper | Augen | Extras |
| --- | --- | --- | --- | --- |
| Fröhlich | Laune 4 | hüpft, federt nach | lachende Bögen ^ ^ | Glitzerfunken |
| Zufrieden | Standard | ruhiges Atmen, leichtes Wabbeln | offen, blinzelt | – |
| Hungrig | Sattheit ≤ 1 | sackt ein, schielt zum Napf | groß, nach unten | Blase steigt auf |
| Traurig | Laune ≤ 1 | zerfließt flach | groß, feucht, zittern | Träne |
| Müde | kurz vor Schlafzeit | breiter, flacher | halb zu, nickt weg | – |
| Krank | krank | blass, zittert | Spiralen | – |
| Kritisch | kritisch (seit M3.16 eigene Stimmung) | sehr blass, kaum Bewegung | halb zu | Schweißtropfen |
| Geknickt | nach einem verlorenen Spiel (M3.22) | hält den Kopf hin | offen | Träne; Streicheln tröstet |
| Beleidigt | Hunger oder Traurigkeit ist eine Weile zu sehen, und der Spieler tut derweil anderes (M3.16, BN); nie wegen Abwesenheit | dreht sich halb weg, plustert sich auf | zu | – |
| Quengelig | grundloses Quengeln | plustert sich auf, vibriert | zusammengekniffen | Dampfwölkchen |
| Schlafend | Schlafzeit | langsames Atmen | geschlossene Bögen | Zzz-Bläschen |

### Aktions-Animationen (einmalig)

Seit M3.16: Wieder gesund nach krank oder kritisch (großer Hüpfer mit Herzen, „Aufpäppeln macht Freude“). Mahlzeit (Happen wandert sichtbar durchs Gelee, kommt mit M3.20), Snack, Mahlzeit verweigern, Minispiel (Hüpfen links/rechts, Jubeln, Enttäuschung), Saubermachen (Schaumbad), Medizin, Loben, Schimpfen, Streicheln (Wabbelwelle), Einschlafen, Aufwachen, Schlüpfen, Entwicklung, Lebensende (wird zum Licht).

### Ebenen

Blender liefert je Form Standbilder mit 1.024 px und Transparenz: Körper (mit Kontur und Blasen), Gesicht (Bäckchen), Augen je Zustand. Dazu ein JSON mit den Ankerpunkten (Körperumriss, Augen, Mund). Der Browser legt ein Gitter über den Körper und verformt es mit WebGL 2; die Augen sitzen an ihren Ankerpunkten und verzerren sich nur zum Teil mit. Animationen sind Daten (Stützpunkte je Größe, Federn für das Nachwabbeln) und gelten für jede Form.

Messwerte und Grenzen des Wegs stehen in `docs/stand.md`. Vorgerenderte Vollbild-Sprites (12 Bilder pro Sekunde, 512 px) wurden im Durchstich M0.8 verglichen und verworfen.

### Format der Ebenen (Version 1, festgelegt in M2.3)

Je Figur ein Ordner unter `public/figuren/<id>/` mit `figur.json` und den Bildern. Gelesen und geprüft von `src/scene/figure.ts`; die Grafik-Pipeline (`blender/durchstich.sh`) liefert genau dieses Format. Alle Koordinaten sind Bildkoordinaten der Figur: 0 bis 1, Ursprung unten links. Ein Umriss ist `[links, unten, rechts, oben]`.

```json
{
	"version": 1,
	"id": "baby",
	"body": [0.286, 0.362, 0.714, 0.730],
	"line": [173, 111, 139],
	"layers": [
		{ "id": "body", "kind": "grid", "image": "body.c75d57a7.webp", "box": [0.275, 0.351, 0.725, 0.741] },
		{ "id": "face", "kind": "grid", "image": "face.7097386b.webp", "box": [0.352, 0.413, 0.648, 0.460] },
		{ "id": "mouth", "kind": "mouth", "box": [0.476, 0.419, 0.524, 0.435] },
		{ "id": "eyes", "kind": "eyes", "image": "eyes.65c480a3.webp",
			"states": [{ "id": "open", "blinks": true, "outlines": [[0.389, 0.425, 0.478, 0.528], [0.522, 0.425, 0.611, 0.528]] },
				{ "id": "happy" }, { "id": "closed" }, { "id": "spiral" }, { "id": "wet", "blinks": true, "outlines": […] }, { "id": "squint" }],
			"region": [0.377, 0.417, 0.623, 0.535],
			"boxes": [[0.377, 0.417, 0.5, 0.535], [0.5, 0.417, 0.623, 0.535]],
			"centers": [[0.433, 0.476], [0.567, 0.476]],
			"glints": { "image": "glints.1b2c3d4e.webp", "states": ["open", "wet"] } },
		{ "id": "sprout", "kind": "grid", "image": "sprout.ff357f2e.webp", "box": [0.442, 0.708, 0.560, 0.813] }
	],
	"anchors": { "top": [0.5, 0.730], "crown": [0.5, 0.823], "tear": [0.407, 0.427], "tear-right": [0.593, 0.427], "brow": [0.6, 0.6], "cheek-left": [0.37, 0.43], "cheek-right": [0.63, 0.43] }
}
```

| Feld | Bedeutung |
| --- | --- |
| `version` | Nummer des Formats. Eine fremde Nummer wird abgelehnt |
| `id` | stabiler Name der Figur |
| `body` | Umriss des Körpers in Ruhe: Darauf beziehen sich Verformung, Größe, Schatten und Stimme |
| `line` | Farbe der Kontur (0 bis 255); in ihr wird der Mund gezeichnet |
| `layers` | Ebenen in Zeichenreihenfolge. Jede hat eine stabile `id` und eine Art `kind` |
| `anchors` | benannte Punkte für Effekte, starre Ebenen und Accessoires: `top` (Scheitel des Körpers), `crown` (über dem höchsten Blättchen; Herzen, Sterne, Schlaf-Bläschen), `tear` und `tear-right` (Augenwinkel), `brow` (Stirn über dem rechten Auge; Schweiß), `cheek-left` und `cheek-right` (Bäckchen; für die Andenken in M3.18). Seit M3.17 |

Arten von Ebenen:

| `kind` | Angaben | Verhalten |
| --- | --- | --- |
| `grid` | `image`, `box` | Bild, das mit dem Körper verformt wird. `box` ist der Ausschnitt der Figur, den das Bild zeigt; das Gitter liegt über diesem Ausschnitt, nicht über dem ganzen Bild |
| `rigid` | `image`, `box`, `anchor` | Bild, das Form und Größe behält (Hut). Es wandert mit seinem Ankerpunkt und neigt sich mit dem Körper |
| `eyes` | `image`, `states`, `region`, `boxes`, `centers`, optional `glints` | Das Bild zeigt je Zeile einen Zustand, jede Zeile den Ausschnitt `region`. Je Auge ein Teil davon und eine Mitte. Ein Zustand mit `blinks: true` hat ein Lid: Er blinzelt und fällt zu; das Lid deckt das Auge von oben ab und fällt über den Umriss `outlines` (je Auge, sonst der Ausschnitt des Auges), mit einem Strich in der Konturfarbe (seit M3.17). Die übrigen Zustände werden beim Wechsel gestaucht. `glints`: die Glanzpunkte als eigenes Bild mit denselben Ausschnitten, eine Zeile je genanntem Zustand; sie verzerren nicht mit und verschwinden unter dem Lid. Kennt die Figur einen Zustand nicht, gilt der erste |
| `mouth` | `box` | Umriss des Ruhemundes; gezeichnet wird im Browser |
| `choice` | `options`: je Fassung `id`, `image`, `box` | Mehrere Fassungen einer Ebene, gezeigt wird genau eine, verformt wie `grid` (seit M3.12: das Blättchen, bei Erwachsenen `bud`, `bloom`, `seed`). Welche, sagt das Aussehen der Form; ohne Wahl oder bei einer unbekannten Fassung gilt die erste |

Regeln:

- **Augen und Mund sind Einträge in der Reihenfolge** wie jede andere Ebene – so kann etwas davor liegen (Brille, Hutkrempe). **Beide dürfen fehlen** (Ei).
- **`preview`** (seit M2.7 c, nicht beim Ei): Dateiname eines kleinen Bilds der ganzen Figur für die Galerie „Bisherige Gefährten“; die Szene liest es nicht.
- **Unbekannte Arten werden übersprungen, unbekannte Felder überlesen.** Solche Ergänzungen erhöhen die Version nicht. Nur was eine ältere App falsch zeichnen ließe, bekommt eine neue Nummer.
- **Bilder tragen ihre Prüfsumme im Namen** (`body.c75d57a7.webp`, die ersten acht Stellen von SHA-256) und liegen neben der Beschreibung; `image` ist ein Dateiname, kein Pfad. `figur.json` selbst hat einen festen Namen. So passen Bild und Beschreibung nach einem Update zusammen, und Bilder dürfen dauerhaft im Cache bleiben (M2.9).
- **Jedes Bild ist zugeschnitten** auf das, was es zeigt, mit vier Pixeln durchsichtigem Rand.
- **Ein Skin tauscht Bilder, ein Accessoire ist eine weitere Ebene.** Die IDs der Ebenen bleiben.
- Die Effekt-Bilder gelten für alle Figuren: `public/figuren/effekte.json` nennt das Bild und die Reihenfolge der Spalten.

Welche Form des Kerns welche Figur zeigt und welche Fassung des Blättchens, steht nicht im Format, sondern in `src/scene/looks.ts`. Seit M3.12 hat jede Form ihre eigene Figur, der Ordner heißt wie die Form; die Reifeform zeigt die Blüte, Senioren die Pusteblume und blassen im Browser ab. Das Ei hat seit M2.7 eine Figur ohne Augen und Mund (`egg`: Baby darin, Schale, Risse als Auswahl-Ebene `cracks` mit `none` für ein Ei ohne Risse).

## Look und Blender-Pipeline

Alle Grafiken entstehen per Python-Skript in Blender 5.3 und lassen sich jederzeit neu rendern.

**Stand des Looks (Testrender 04, 2026-12-15):**

- Körper: Mochi-Kuppel, unten abgeflacht und leicht verbreitert, glatt unterteilt
- Material: halbtransparent (Alpha ca. 0,82, Render-Methode „Blended“), Klarlack für Glanz, geringe Rauheit, Grundfarbe Hellblau
- Augen: dunkle, glänzende Ellipsen mit zwei leuchtenden Glanzpunkten (Flausch-Stil), rosa Bäckchen, kleiner Bogen-Mund
- Kontur: Freestyle, nur Silhouette und Rand, 3 px bei 768 px, dunkles Blau, nicht an Bäckchen, Glanzpunkten, Blasen
- Licht: drei runde Flächenlichter (Haupt, Füll, Kante), Ansichtstransformation „Standard“ (AgX wäscht Farben aus)
- Kamera: orthografisch, frontal, leicht erhöht, transparenter Hintergrund
- Renderer: EEVEE

**Erkenntnisse:** Echte Refraktion macht das Innere milchig, deshalb Alpha-Blending. Eckige Lichter erzeugen eckige Glanzflecken, deshalb runde. Vor dunklem Hintergrund wirkt das Gelee trüb, darum lebt Mochipo immer in einer hellen Umgebung, die durchschimmern darf. Ein Herzkern wurde getestet und verworfen.

**Pipeline (Ziel für Phase 3):** `blender/base.py` (Grundfigur, Augenzustände, Material, Licht, Kamera) → `blender/forms.py` (Formen als Parameter) → `blender/render.py` (Ebenen, headless) → `tools/pack.ts` (zuschneiden, WebP, JSON nach `public/figuren/`). Bis dahin erledigt das `sh blender/durchstich.sh` mit `blender/durchstich.py` und den Formen aus `blender/formen.py` (siehe `blender/README.md`). Animationen entstehen nicht in Blender, sondern als Daten im Browser. Läuft lokal auf Philipps Rechnern (CachyOS, Arbeits-Mac).

**Hintergründe:** vier Orte, Zimmer, Küche, Bad und Wiese, je mit und ohne Licht (seit M2.4; bis M3.20 Zeichnungen in `src/scene/backdrops/`). Bodenschatten wird mitgerendert.

## Architektur

Statische Web-App ohne Backend. Vercel liefert nur Dateien aus. Das Repository ist öffentlich (Open Source); die Bot-Sperre der Seite heißt „kein SEO, kein Bot-Traffic“. Eine Content-Security-Policy erzwingt, dass nichts von fremden Servern geladen wird (M2.14): alles nur `'self'`, ohne `'unsafe-inline'`, `data:` und `blob:`. Sie steht mit den übrigen Sicherheits-Headern in `vercel.json`; `vite preview` liefert dieselben Header aus, damit der End-to-End-Test unter ihr läuft, und sie fließen in die Version des Service Workers ein. Braucht die App später etwas Neues (etwa `blob:` für Bilder), wächst die Richtlinie dort mit. Die Bot Protection der Vercel-Firewall darf nur Seitenaufrufe prüfen: Die Seite kommt aus dem Speicher des Service Workers, eine Challenge auf Bilder würde dort nie gelöst. Dafür gibt es eine Ausnahme für die statischen Dateien in der Firewall (M2.17), und der Service Worker holt nach einer Challenge den nächsten Seitenaufruf übers Netz, damit der Browser sie löst.

```
Oberfläche (Preact) ──Aktionen──▶ Spielkern simulate() ──Zustand──▶ Szene (WebGL)
                                        ▲ │
                                laden   │ ▼ speichern
                                   Speicher (IndexedDB)
Service Worker: App je Version offline, Ebenen erst bei Bedarf (M2.9)
Blender-Pipeline (lokal) → Build/Deploy → Vercel (statisch, Bots gesperrt)
```

| Bereich | Wahl |
| --- | --- |
| Laufzeit / Build | Node 26, Vite, TypeScript (strict) |
| Oberfläche | Preact mit `@preact/signals` |
| Szene | WebGL 2: Ebenen aus Blender, im Browser verformt |
| Speicher | IndexedDB über `idb` |
| Offline / Installation | Service Worker + Web-App-Manifest |
| Tests | Vitest (Kern), Playwright (Ende-zu-Ende im Zeitraffer) |
| Werkzeuge | npm, Biome |
| Hosting | Vercel, Projekt `mochipo`, `mochipo.tavra.de` |

## Erweiterbarkeit

Leitlinie (Entscheidung vom 2026-12-15): Nichts wird so festgenagelt, dass spätere Änderungen wehtun – auch wenn schon jemand spielt. Neue Animationen, Entwicklungsstufen, Formen, Skins und Accessoires kommen als Daten und Bilder dazu, ohne Umbau und ohne dass Spielstände brechen. Daraus folgen sechs Regeln:

1. **Der Kern kennt keine Darstellung.** Er liefert Zustand und Charakterzüge („müde, verschmust“), keine Animationen, Augenzustände oder Effekte. Die Szene übersetzt das in einen Ausdruck. So lässt sich der Ausdruck jederzeit umbauen, ohne Spielstände anzufassen.
2. **Inhalte sind Daten.** Formen, Stufen, Entwicklungsregeln, Stimmungen, Animationen, Effekte, Skins und Accessoires stehen in Katalogen (Datendateien), nicht in if-Kaskaden. Ein neuer Eintrag plus Bilder genügt.
3. **Stufen sind nicht fest verdrahtet.** Der Entwicklungsbaum ist ein Graph aus Formen mit Übergängen. Eine weitere Stufe oder eine zweite Entwicklung ist ein neuer Knoten, kein Umbau. Kein Code verlässt sich darauf, dass es genau sechs Stufen gibt.
4. **Spielstände speichern stabile Namen.** Gespeichert werden IDs wie `form: "child-a"` oder `accessory: "bow"`, nie Dateipfade, Positionen in Listen oder Animationsnamen. IDs sind überall englisch, klein geschrieben und mit Bindestrich getrennt (Entscheidung vom 2026-12-15); die sichtbaren Namen kommen aus den Übersetzungen. IDs werden nie umbenannt oder wiederverwendet. Kennt eine ältere oder neuere Version eine ID nicht, fällt sie auf einen Ersatz zurück, statt abzustürzen.
5. **Alles Gespeicherte trägt eine Version.** Schema-Version mit Migrationen für die Datenbank, Regelversion im Snapshot (neue Regeln gelten ab jetzt, nie rückwirkend), Versionsnummer im Format der Ebenen.
6. **Eine Figur ist eine Liste von Ebenen.** Das Format beschreibt je Form beliebig viele Ebenen samt Art (mit dem Körper verformt oder starr an einem Ankerpunkt) und benannte Ankerpunkte. Ein Skin tauscht Bilder, ein Accessoire ist eine weitere Ebene. Unbekannte Arten werden übersprungen.

Ausgeliefert wird so, dass Änderungen ankommen (M2.9, entschieden am 2026-12-17): Der Service Worker hält die App je Version offline bereit; eine neue Version lädt im Hintergrund und wird beim nächsten Wegsehen still aktiv, ohne Frage. Bilder werden nur bei Bedarf geladen und nur die gebrauchten gespeichert; nichts wird vorab geladen, die Datenmenge bleibt so klein wie möglich. Fehlt offline das Bild einer neuen Form, bleibt Mochipo sichtbar in der alten, bis das Bild da ist; der Kern rechnet trotzdem weiter.

## Datenmodell

Alles in IndexedDB. Beim ersten Start `navigator.storage.persist()`. Jeder Datensatz trägt eine Schema-Version. Auf dem iPhone haben Safari und die installierte App getrennte Speicher. Die Installation bleibt trotzdem freiwillig und steht dauerhaft nur in den Einstellungen (entschieden am 2026-12-17); wer später installiert, beginnt dort neu. Seit 2026-12-20 (CO) weist das Spiel einmal selbst darauf hin, mit einer Karte auf dem Hauptbildschirm und der Wahl „im Browser spielen“: auf iPhone und iPad in jedem Browser, solange das Ei daliegt (Safari löscht im Tab nach sieben Tagen Browser-Nutzung ohne Besuch alles, was die Seite gespeichert hat; für andere Browser dort ist das nicht belegt, die Karte sagt deshalb „kann verloren gehen“), auf Android, sobald der Browser seinen Dialog anbietet (dort zieht der Spielstand mit, die App ist das angenehmere Spielen). Export und Import gibt es nicht (entschieden am 2026-12-17). Ist der Spielstand unlesbar, kann man neu anfangen; Erinnerungen, entdeckte Formen und Einstellungen bleiben (M2.13).

**Seit M2.2 (2026-12-16) steht der Aufbau der Datenbank in `src/store/schema.ts`** (Übersicht in `src/store/README.md`): Tier, Log und Snapshot hängen an der ID des Tiers, das Log liegt als ein Datensatz je Eintrag vor, jedes Schreiben ist alles oder nichts, Log und Snapshot kommen zusammen. Zwei offene Fenster überschreiben sich nicht; Daten einer neueren App werden nicht angefasst, sondern die App lädt sich neu.

**Seit M1.1 (2026-12-16) stehen die gültigen Typen in `src/core/types.ts`.** Die Typen unten sind der Stand der ersten Planung. M1.1 ergänzt, was die Entscheidungen vom 2026-12-15 verlangen: Regelversion im Snapshot, alle Timer und die Zähler je Stufe in `PetState`, Charakterzüge, gelebte Minuten getrennt von der Uhrzeit sowie Log-Einträge für UTC-Versatz und Urlaubs-Modus.

| Bereich | Inhalt | Lebensdauer |
| --- | --- | --- |
| `pet` | aktuelles Tier: Startwert, Schlüpfzeit, Name (bleibt leer, Mochipo heißt Mochipo; das Feld bleibt für später) | bis zum Tod |
| `log` | alle Aktionen mit Zeitstempel | bis zum Tod |
| `snapshot` | zuletzt berechneter Zustand + Minutenindex | laufend überschrieben |
| `companions` | Erinnerungen an verstorbene Tiere | dauerhaft |
| `unlocks` | gesehene Formen für die Galerie | dauerhaft |
| `settings` | Ton an/aus, Lautstärke, Vibration (seit M2.10; Sprache und Entwickler-Schalter noch nicht) | dauerhaft |

```typescript
type Stage = 'egg' | 'baby' | 'child' | 'teen' | 'adult' | 'senior';
type Health = 'healthy' | 'sick' | 'critical' | 'dead';

interface Pet {
  schema: 1;
  id: string;          // zufällige UUID
  seed: number;        // Startwert für den Zufall
  name: string;
  hatchedAt: number;   // Unix-Zeit in ms
}

interface CareAction {
  at: number;
  kind: 'meal' | 'snack' | 'play' | 'toy' | 'clean' | 'medicine'
      | 'lightOff' | 'lightOn' | 'praise' | 'scold' | 'pet';
  result?: 'won' | 'lost';
}

interface PetState {
  minute: number;
  stage: Stage;
  form: FormId;
  fullness: 0 | 1 | 2 | 3 | 4;
  mood: 0 | 1 | 2 | 3 | 4;
  poops: 0 | 1 | 2 | 3 | 4;
  weight: number;
  discipline: number;
  health: Health;
  asleep: boolean;
  lightOn: boolean;
  careMistakes: number;
  affection: number;
  whining: boolean;
}

interface Companion {
  name: string;
  form: FormId;
  ageDays: number;
  cause: 'oldAge' | 'hunger' | 'sickness';
  diedAt: number;
}
```

`simulate(pet, log, snapshot, now)` ist eine reine Funktion ohne Zugriff auf Browser, Speicher oder Uhr.

## UI und Screens

Auf dem Handy füllt das Spiel den ganzen Bildschirm, ohne Rahmen. Auf dem Desktop füllt die Szene ebenfalls die ganze Fläche; die Bedienung sitzt in einer mittleren Spalte, so breit wie ein Handy im Hochformat (mit M0.6 abgenommen, Einzelheiten in `docs/design.md`).

Die Screens hängen nicht am Browser-Verlauf (Entscheidung vom 2026-12-16): Die Adresse bleibt immer dieselbe, die Zurück-Geste des Geräts hat im Spiel keine Aufgabe, und wer neu lädt, beginnt auf dem Hauptbildschirm. Ein Wechsel zwischen Screens lädt nichts nach.

1. **Hauptbildschirm:** Szene mit Mochipo, unten vier Bedürfnis-Blasen (Hunger, Laune, Sauberkeit, Schlaf). Sie zeigen den Füllstand und führen an den passenden Ort; gepflegt wird dort mit der Hand (Futter zum Mund ziehen, mit dem Schwamm rubbeln, das Licht ausmachen). Erzogen wird ohne Knöpfe (entschieden am 2026-12-17, M2.4): Quengelt Mochipo, zeigt eine Gedankenblase einen Wunsch, sie wegzuwischen ist Schimpfen; im stolzen Moment ist Streicheln Loben. Medizin erscheint bei Krankheit. Antippen von Mochipo = Streicheln. Einzelheiten und Entwurf in `docs/design.md`.
2. **„Während du weg warst …“:** keine Karte, sondern eine Begrüßung in der Szene (entschieden am 2026-12-17). Nach einer Pause freut sich Mochipo, dass du da bist, je länger die Pause, desto größer die Freude; danach hüpft die Blase dessen, was es braucht. Dazu eine kleine Zeile, die nur Schönes sagt (etwa „Mochipo hat 8 Stunden geschlafen“), gebaut aus den Ereignissen des Kerns (M1.10). Keine Liste der Versäumnisse, kein Schmollen: Ist Mochipo hungrig, traurig oder krank, ist die Freude kürzer und matter, und Mochipo zeigt den Grund selbst. Schläft es, schläft es weiter; Antippen rüttelt es kurz wach, ohne Folgen. Steht ein Moment an (Schlüpfen, Entwicklung, Abschied), ist er die Begrüßung. Gemessen wird die Pause ab „zuletzt hingesehen“ (`Pet.seen`).
3. **Status:** das Herz oben links klappt eine schmale Karte auf, Mochipo bleibt sichtbar und anfassbar. Sie zeigt, was sonst nirgends steht: die Stufe als Weg aus Blättchen, das Alter in Tagen, das Gewicht gemessen am Normalgewicht der Stufe (leicht, gut, rundlich) und die Erziehung in vier Abschnitten. Sattheit und Laune zeigen die Blasen (entschieden am 2026-12-17).
4. **Spiele:** kein eigener Bildschirm, sie laufen am Ort selbst: „Blüten fangen“ (seit M2.6, der Blütenbaum startet es) und „Verstecken“ auf der Wiese, „Seifenblasen“ im Bad (seit M2.15, Start als Wunsch von Mochipo), „Rezept“ in der Küche ab der Jugend (seit M3.23, ebenfalls als Wunsch). Oben zählt eine Reihe mit, die Blasen treten zurück.
5. **Schlüpfen:** Ei wackelt, Mochipo schlüpft – in der Szene, ohne eigenen Bildschirm. Einen Namen vergibt man nicht: Mochipo heißt Mochipo (entschieden am 2026-12-17). Der Installationshinweis ist seit 2026-12-20 eine einmalige Karte beim Ei (CO, siehe „Speicherung“).
6. **Entwicklung:** Leuchten, neue Form, Name der Form – in der Szene.
7. **Abschied:** wird zum Licht, Erinnerungskarte, „Neues Ei“ – in der Szene.
8. **Bisherige Gefährten:** Liste und Galerie, ungesehene Formen als Silhouette mit Hinweis.
9. **Einstellungen:** Lautstärke, Vibration, Urlaubs-Modus, Installation, Info und Datenschutz (M2.10). Export und Import entfallen (2026-12-17).

Regeln: Tippflächen ≥ 48 × 48 px, nicht mögliche Aktionen ausgegraut; ohne Lesen spielbar; Ton standardmäßig an mit Stummschalter; Vibration bei Rufen auf Android; Schrift Nunito als eigene Datei auf dem eigenen Server (seit M3.20, CL; vorher Systemschriften); `prefers-reduced-motion` respektieren.

## Spätere Versionen

- Push-Nachrichten: Entscheidung nach der Testwoche (M5.2). Ohne Server geht es nicht. Vorgesehen ist ein kleiner Dienst mit anonymem Fahrplan: Das Gerät schickt nur seine Push-Adresse und die Zeitpunkte aus `predict()`, der Dienst sendet zur rechten Zeit, der Text entsteht im Service Worker. Kein Sync, keine Konten, kein Spielstand auf dem Server
- Umzugs-Code per QR für den Gerätewechsel
- Erbe über Generationen als Bedingung für weitere Formen
- Besuche: zwei Mochipos treffen sich per Link oder QR
- weitere Minispiele, Jahreszeiten, Wetter, Tag-Nacht-Wechsel nach echter Uhrzeit (Schnee seit M2.17; Regen und Herbstblätter kommen mit M3.23, BO)
- Ein Kunststück je Vorliebe, etwa eine Fontäne für die Wasserratte, sodass jedes Leben andere Kunststücke zeigt (BO, 2026-12-18)
- weitere Sprachen per KI-Übersetzung, mindestens Englisch, Französisch und Spanisch (Philipp, 2026-12-18, BZ); vorbereitet nach `docs/i18n.md`, „Übersetzen mit KI“. Dazu gehört dann eine Sprachwahl in den Einstellungen (bisher nur aus dem Browser) und ein Blick, ob längere Texte überall Platz haben
- Play Store prüfen (Philipp, 2026-12-17: „ob eine googlePlay Store Einbindung möglich ist“), etwa als TWA; dann muss `/.well-known/assetlinks.json` an der Challenge der Firewall vorbei. Langfristig ist eine Einbindung in die Stores wohl der beste Weg, auch fürs iPhone (Philipp, 2026-12-20): Teilen lässt sich bisher nur der Link, und im Safari-Tab löscht Safari den Spielstand nach sieben Tagen ohne Besuch
- Auslieferung über Pull Requests mit ausführlicher CI-Kette und allen Tests vor dem Merge statt Push auf `main`, falls der Nutzerkreis wächst und Fehler mehr Schaden anrichten (Philipp, 2026-12-20, AM2)
- Barrierearmut über das Nötigste hinaus (M4.2, Philipp, 2026-12-20): ruhige Fassungen der dunklen Hintergründe bei „Bewegung reduzieren“ (Sterne und Glühwürmchen stehen still); die Gerichte in der Küche nennen beim Vorlesen, was es gibt; Karten auf dem Hauptbildschirm (Erinnerung, „Neu anfangen“, Installationshinweis) nehmen den Fokus und schließen mit Escape; der unsichtbare Knopf „Mochipo streicheln“ zeigt sich, wenn er den Fokus hat
