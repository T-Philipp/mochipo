# src/store – Speicher

IndexedDB-Adapter über `idb`. Kennt keine Spielregeln: Er legt ab und holt zurück, gerechnet wird im Kern (`simulate`).

| Datei | Inhalt |
| --- | --- |
| `schema.ts` | Bereiche der Datenbank, Schema-Version der Datensätze, Liste der Migrationen |
| `store.ts` | `openStore()` und der Adapter: Spielstand laden, beginnen, fortschreiben, verabschieden; Gefährten, gesehene Formen, Einstellungen |
| `persist.ts` | `requestPersistence()`: bittet den Browser, die Daten dauerhaft zu behalten |
| `store.test.ts` | Tests mit `fake-indexeddb` |

## Bereiche

Aufbau in `schema.ts`, gültige Typen in `src/core/types.ts`. Jeder Datensatz trägt eine Schema-Version. Ist der Spielstand unlesbar, kann man nach einer Rückfrage neu anfangen; verworfen wird nur das kaputte Spiel, Erinnerungen, entdeckte Formen und Einstellungen bleiben.

| Bereich | Schlüssel | Inhalt | Lebensdauer |
| --- | --- | --- | --- |
| `pet` | ID des Tiers | das lebende Tier: ID, Startwert, Zeitpunkt des Eis, Name (bleibt `null`, Mochipo heißt Mochipo; das Feld bleibt für später), dazu was nur die Oberfläche braucht: zuletzt gesehene Form (`shown`), zuletzt hingesehen (`seen`), Fundstücke, Rekord, Kunststücke | bis zum Tod |
| `log` | laufende Nummer, Index `petId` | je Eintrag ein Datensatz: Pflege-Aktionen, UTC-Versatz, Pause an und aus, Besuch | bis zum Tod |
| `snapshot` | ID des Tiers | zuletzt berechneter Zustand, Regelversion, Zahl der eingerechneten Log-Einträge | laufend überschrieben |
| `companions` | ID des Tiers | Erinnerungen an verstorbene Tiere: Stufe, Form, Reifungen, gelebte Minuten, Ursache, Todeszeit, Kunststücke | dauerhaft |
| `unlocks` | ID der Form | gesehene Formen mit dem ersten Zeitpunkt, für die Galerie | dauerhaft |
| `settings` | Name | Ton an/aus, Lautstärke, Vibration, Installationshinweis beantwortet | dauerhaft |

Tier, Log und Snapshot hängen an der ID des Tiers; mehrere Tiere wären ohne Umbau der Daten möglich. Der Abschied löscht Tier, Log und Snapshot, es bleibt die Erinnerung.

Die App bittet den Browser, die Daten dauerhaft zu behalten (`navigator.storage.persist()`), sobald das erste Ei geschlüpft ist, und fragt bei jedem Start erneut, solange die Zusage fehlt. Auf dem iPhone haben Safari und die installierte App getrennte Speicher, und Safari löscht im Tab nach sieben Tagen Browser-Nutzung ohne Besuch alles, was die Seite gespeichert hat; ob `persist()` davor schützt, ist nicht belegt. Darum weist das Spiel einmal selbst aufs Installieren hin (`src/ui/install.ts`).

## Regeln

- **Alles oder nichts:** Jedes Schreiben läuft über `write()` in `store.ts`. Scheitert ein Teil – auch sofort, weil sich ein Wert nicht speichern lässt –, wird nichts geschrieben. Log und Snapshot kommen zusammen (`saveProgress`), das Log wird nur angehängt.
- **Zwei offene Fenster:** Wer schreibt, sagt, was er für den Stand hält: `saveProgress` und `endGame` die Zahl der bekannten Einträge, `startGame` das Tier, das ersetzt wird (oder `null`). Ist die Datenbank weiter, kommt `stale` zurück und nichts wird geschrieben – die Oberfläche lädt dann neu. Ein Snapshot neuerer Regeln wird nie von einer älteren App überschrieben.
- **Nichts wegwerfen, was man nicht kennt:** Datensätze werden ganz gespeichert. Felder und IDs einer neueren Version bleiben erhalten; den Ersatz für unbekannte IDs wählt der Kern (`formOf`, `stageOf`).
- **Neuere Daten:** Ist die Datenbank oder ein Datensatz neuer als die App, wird nicht gerechnet (`newer`) – die Oberfläche lädt sich neu, wie bei `needs-update` aus dem Kern.
- **Kaputte Daten** (`broken`) werden gemeldet, nicht gelöscht.
- **Laden:** `loadGame` lädt immer das ganze Log, obwohl `simulate` nur die Einträge ab `appliedEntries` braucht; bei 501 Einträgen 2 bis 9 ms, erst ansehen, wenn ein Handy zu langsam ist.

## Neue Migration

Einen Schritt ans Ende von `MIGRATIONS` in `schema.ts` hängen; die Version der Datenbank ist die Länge der Liste. Ein ausgelieferter Schritt wird nie mehr geändert. In einem Schritt nur auf Anfragen an die übergebene Transaktion warten (kein `fetch`, kein `setTimeout`), sonst schließt der Browser sie. Wirft ein Schritt, bleibt die Datenbank, wie sie war. Wartet er doch auf etwas Fremdes, meldet `openStore` das einmal (`failed`), die Version ist dann aber schon angehoben – **darum braucht jeder neue Schritt einen Test, der eine alte Datenbank anhebt.** Beispiel und Tests: `store.test.ts`, „Migrationen“. Fällt ein Bereich weg, bleibt er in `MochipoDB` stehen, damit alte Schritte weiter übersetzen.

Ändert sich nur die Form eines Datensatzes, ohne dass alte Daten umgeschrieben werden müssen, genügt es oft, beim Lesen zu ergänzen – so macht es `migrate()` im Kern für den Zustand.
