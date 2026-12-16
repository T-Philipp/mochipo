# src/store – Speicher

IndexedDB-Adapter über `idb` (M2.2). Kennt keine Spielregeln: Er legt ab und holt zurück, gerechnet wird im Kern (`simulate`).

| Datei | Inhalt |
| --- | --- |
| `schema.ts` | Bereiche der Datenbank, Schema-Version der Datensätze, Liste der Migrationen |
| `store.ts` | `openStore()` und der Adapter: Spielstand laden, beginnen, fortschreiben, verabschieden; Gefährten, gesehene Formen, Einstellungen |
| `persist.ts` | `requestPersistence()`: bittet den Browser, die Daten dauerhaft zu behalten |
| `store.test.ts` | Tests mit `fake-indexeddb` |

## Bereiche

| Bereich | Schlüssel | Inhalt |
| --- | --- | --- |
| `pet` | ID des Tiers | das lebende Tier (`Pet` aus dem Kern) |
| `log` | laufende Nummer, Index `petId` | je Eintrag des Logs ein Datensatz, die Nummer ist die Reihenfolge |
| `snapshot` | ID des Tiers | zuletzt berechneter Zustand mit Regelversion |
| `companions` | ID des Tiers | Erinnerungen an verstorbene Tiere |
| `unlocks` | ID der Form | gesehene Formen mit dem ersten Zeitpunkt |
| `settings` | Name | je Einstellung ein Datensatz |

## Regeln

- **Alles oder nichts:** Jedes Schreiben läuft über `write()` in `store.ts`. Scheitert ein Teil – auch sofort, weil sich ein Wert nicht speichern lässt –, wird nichts geschrieben. Log und Snapshot kommen zusammen (`saveProgress`), das Log wird nur angehängt.
- **Zwei offene Fenster:** Wer schreibt, sagt, was er für den Stand hält: `saveProgress` und `endGame` die Zahl der bekannten Einträge, `startGame` das Tier, das ersetzt wird (oder `null`). Ist die Datenbank weiter, kommt `stale` zurück und nichts wird geschrieben – die Oberfläche lädt dann neu. Ein Snapshot neuerer Regeln wird nie von einer älteren App überschrieben.
- **Nichts wegwerfen, was man nicht kennt:** Datensätze werden ganz gespeichert. Felder und IDs einer neueren Version bleiben erhalten; den Ersatz für unbekannte IDs wählt der Kern (`formOf`, `stageOf`).
- **Neuere Daten:** Ist die Datenbank oder ein Datensatz neuer als die App, wird nicht gerechnet (`newer`) – die Oberfläche lädt sich neu, wie bei `needs-update` aus dem Kern.
- **Kaputte Daten** (`broken`) werden gemeldet, nicht gelöscht.

## Neue Migration

Einen Schritt ans Ende von `MIGRATIONS` in `schema.ts` hängen; die Version der Datenbank ist die Länge der Liste. Ein ausgelieferter Schritt wird nie mehr geändert. In einem Schritt nur auf Anfragen an die übergebene Transaktion warten (kein `fetch`, kein `setTimeout`), sonst schließt der Browser sie. Wirft ein Schritt, bleibt die Datenbank, wie sie war. Wartet er doch auf etwas Fremdes, meldet `openStore` das einmal (`failed`), die Version ist dann aber schon angehoben – **darum braucht jeder neue Schritt einen Test, der eine alte Datenbank anhebt.** Beispiel und Tests: `store.test.ts`, „Migrationen“. Fällt ein Bereich weg, bleibt er in `MochipoDB` stehen, damit alte Schritte weiter übersetzen.

Ändert sich nur die Form eines Datensatzes, ohne dass alte Daten umgeschrieben werden müssen, genügt es oft, beim Lesen zu ergänzen – so macht es `migrate()` im Kern für den Zustand.
