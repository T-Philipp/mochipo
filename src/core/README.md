# src/core – Spielkern

Reine Funktionen: Simulation, Regeln, Entwicklungsbaum, Zufall. Keine Zugriffe auf DOM, Speicher, Uhr, `Math.random` oder Netzwerk – alles kommt als Parameter herein. Alle Zahlen stehen in `balance.ts`. Jede Logik hat Tests (`*.test.ts`). Siehe `docs/konzept.md`.

| Datei | Inhalt |
| --- | --- |
| `types.ts` | die gemeinsamen Typen: Tier, Log, Snapshot, Zustand, Katalog; Typen, die zu einer Datei gehören (`Refusal`, `SimulationEvent`, `Balance`, `WeightBand`), stehen dort |
| `balance.ts` | alle Balancing-Zahlen und die Regelversion |
| `forms.ts` | Entwicklungsbaum als Daten (Stufen, Formen, Reifungen, Beschäftigungen), Nachschlagen mit Ersatz für unbekannte IDs, Kette der Stufen |
| `catalog-check.ts` | Prüfung des Katalogs auf Widersprüche, für die Tests |
| `math.ts` | kleine Rechen-Helfer: `clamp`, `unit` |
| `random.ts` | deterministischer Zufall aus Startwert, Minute und Kanal |
| `time.ts` | Uhrzeit und Kalendertag am Ort aus Startzeit, Minute und Abstand zu UTC (`timeOf`, `dayOf` für den Zustand), Zählen höchstens einmal je Ortstag |
| `tick.ts` | Minutentakt: Abbau (schneller, solange jemand da ist), Verdauung und Häufchen, Schlafen und Aufwachen |
| `actions.ts` | Pflege-Aktionen anwenden oder mit Grund ablehnen, samt Flecken und Abstand der Häufchen |
| `mistakes.ts` | Pflegefehler: Fristen, Deckel je Tag, Zähler je Stufe |
| `lifespan.ts` | Dauer einer Stufe, auch die Erwachsenenzeit nach Pflege |
| `whining.ts` | Quengeln in vier Lagen: naschen würfeln, Naschen beim Ankommen, Verweigern würfeln, Häufigkeit nach Erziehung, auf den Besuch warten, Frist bei Anwesenheit; Nein und Nachgeben stehen in `actions.ts` |
| `evolve.ts` | Entwicklung: Stufenwechsel, Wahl der Form, Reifungen |
| `temperament.ts` | angeborenes Temperament und Begabung aus dem Startwert |
| `vacation.ts` | Urlaubs-Modus: Pause an und aus, Höchstdauer, Weiterleben |
| `simulate.ts` | vom Snapshot bis jetzt rechnen, Log-Einträge einspielen und dabei Ereignisse melden, erster Snapshot, Ergänzen älterer Zustände; `predict` rechnet ohne weitere Einträge voraus |
| `events.ts` | Ereignisse als Unterschied zweier Zustände: Häufchen, Hunger, Krankheit, Schlaf, Pflegefehler, besondere Momente, Abschied, abgelehnte Einträge |
| `sleep.ts` | Schlafzeit, Zubettgehzeit, Müdigkeit und ob das Licht ausgehen darf |
| `likes.ts` | Vorlieben: Freuden buchen nach dem Katalog der Beschäftigungen, Verblassen, Anteile, gewählte Gerichte, Andenken |
| `weight.ts` | Gewicht in Prozent vom Normalgewicht: Stoffwechsel, Füttern und Spielen, leicht, gut, rundlich, Anteil beim Stufenwechsel |
| `health.ts` | Gesundheit: krank werden (gewürfelt), kritisch, Todesursache; Zähler in Einklang bringen |
| `traits.ts` | Charakterzüge, berechnet aus dem Spielstil |
| `state.ts` | Startzustand (mit Startwert des Tiers: `initialState(utcOffset, seed)`), Zähler je Stufe, kleine Auskünfte über den Zustand (`isPresent`, `isStayingUp`, `isGroggy`, `isSated`, `isProud`, `wantsComfort`, `holdsOut`) |
| `purity.test.ts` | Wächter: Der Kern bleibt rein und lädt nichts von außerhalb |

Der Kern kennt keine Darstellung. Stufen, Formen und Reifungen sind stabile IDs (`string`); was dahintersteht, sagt der Katalog. Funktionen nehmen Katalog und Zahlen als Parameter mit Vorgabewert, damit Tests eigene hereingeben können.

Der Zustand (`PetState`) hält Zeit (Uhr-Minute, gelebte Minuten, UTC-Versatz), Entwicklung (Stufe, Form, Reifungen, Temperament), die sichtbaren Werte, Quengeln, stolzen Moment, Pause, Tod, und verborgen Krankheit, Fristen, Zähler je Stufe, Spielstil, Vorlieben, gewählte Gerichte und Andenken. `simulate(pet, log, snapshot, now)` ist eine reine Funktion ohne Zugriff auf Browser, Speicher oder Uhr.

## Hinweise für die Arbeit am Kern

1. **Parameter statt Modulwerte:** Katalog und Zahlen kommen als Parameter mit Vorgabewert herein (`catalog = CATALOG`, `balance = BALANCE`), damit der Simulator mit eigenen Zahlen rechnet (`catalogFrom(balance)`). Eingefroren sind sie nicht; nur der Typ verbietet das Ändern.
2. **Ganzzahlig rechnen:** Anteile in Prozent, nichts aufsummieren, was Kommazahlen braucht. Ganze Prozentwerte in `decayWhilePresentPercent` und `decayWhileAwayPercent` garantieren keine ganzzahligen Schritte; heute kein Problem.
3. **Zeit:** Uhrzeit und Ortstag kommen aus `time.ts` (`timeOf`, `dayOf`, `minuteOfDay`, `localDay`); „höchstens einmal je Ortstag“ zählen `countOn` und `countedOn`. Springt der Ortstag durch eine Zeitumstellung zurück, darf ein Deckel je Tag nicht neu zählen. Die Schlafzeit kommt aus `sleepOf(form, stage)`. Ein `utc-offset`-Eintrag wirkt ab dem nächsten Takt.
4. **Zufall:** gewürfelt wird nur über `rand` aus `random.ts`. Ein neuer Kanal ist ein neuer Eintrag in `CHANNELS`; Kanalnamen werden nie umbenannt. Fällt dieselbe Art von Wurf mehrmals in eine Minute (zwei Snacks), zählt `index` hoch; beim Snack ergibt sich die Nummer aus `recentSnacks`, der Wurf braucht `pet.seed`. Gerechnet wird mit 32 Bit: Etwa eines von 30.000 Paaren von Tieren hat zeitversetzt dieselbe Folge von Würfen – unerheblich.
5. **Reihenfolge im Takt:** Erst wirkt die vergangene Minute mit dem alten Schlaf-Zustand, dann wird der neue Moment bestimmt. Zähler für wache Minuten gehören in den ersten Teil. Der Stufenwechsel gehört zu den Folgen, nach der Prüfung auf den Tod und vor der Bestimmung des Schlafs – sonst ist ein nachts geschlüpftes Baby eine Minute wach. Nach jedem Takt und jeder Aktion bringt `settle()` aus `health.ts` die Zähler in Einklang: Fällt der Grund weg, beginnt die Frist neu.
6. **Regelversion:** Jede Änderung an Regeln oder Zahlen erhöht `RULES_VERSION` in `balance.ts`, weil es Spielstände gibt. Fehlende Felder eines älteren Zustands ergänzt `migrate()` in `simulate.ts` (das Temperament aus dem Startwert).
7. **Ereignisse** entstehen nur in Minuten, die getaktet werden: Nach dem Tod und in der Pause gibt es keine; das Ende der Pause selbst wird gemeldet. Das Ereignis `recovered` kommt auch nach „kritisch durch Hunger“ ohne Krankheit.
8. **Krankheit:** `neglect()` in `mistakes.ts` meldet, welche Fristen gerade voll wurden und vom Deckel gezählt sind (`counted`); daran hängen die Würfe. Krank macht nur ein gezählter Pflegefehler.
9. **Schlüpfen:** Die Hilfe ist eine Summe (`stageCredit`) ohne Obergrenze je Handgriff; heute hilft nur Antippen (`help: { stroke: 1 }`). Soll das Ei mehrere verschiedene Handgriffe je einmal verlangen, braucht der Kern Zähler je Handgriff.
10. **Stolperstellen, die bestehen:**
    - Ein abgelaufenes `proudUntil` bleibt bis zum nächsten Setzen stehen; `isProud()` in `state.ts` prüft es richtig. Immer über `isProud()` fragen.
    - Jeder Wechsel von schlafend zu wach schaltet das Licht an. Ein Stufenwechsel im Schlaf wartet deshalb, bis Mochipo wach ist. Bei einer Reise nach Westen ist das nicht gelöst: Mochipo wacht kurz auf, das Licht geht an, und es schläft mit Licht wieder ein.
    - In der Pause frieren `asleep` und `lightOn` ein; endet sie in der Schlafzeit, schläft Mochipo im Dunkeln weiter.
    - Zuwendung am Tag des Stufenwechsels zählt für die alte Stufe; `secret-heart` (sechs von sieben Tagen) hängt dadurch an der Uhrzeit des Schlüpfens.
    - Die Dauer der Erwachsenenzeit ändert sich laufend mit neuen Fehlern und Tagen mit Zuwendung (`lifespan.ts`).
    - Ein Log-Eintrag aus der Zukunft (verstellte Uhr) blockiert alle folgenden; als Platzhalter abgestimmt.
11. **Tests:** `mistakes.test.ts` prüft die Mechanik mit eigenen, festen Testzahlen, damit Balancing-Änderungen nicht Dutzende Tests brechen. Andere Kern-Tests rechnen mit den echten Zahlen und lesen Fristen aus `BALANCE`. Zusagen ans Balancing stehen in `balance.test.ts`.
