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
| `temperament.ts` | angeborenes Temperament aus dem Startwert |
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
