# Balancing – Lebenslauf-Simulator

Erzeugt mit `npm run lifesim` (M1.11). **Nicht von Hand ändern** – nach jeder Änderung an `src/core/balance.ts` oder an den Regeln neu erzeugen und den Unterschied ansehen.

Regelversion 1 · 100 Startwerte je Profil · jedes Leben beginnt an einem Montag im Januar (UTC+1) mit dem ersten Besuch.

Die Bots tun bei jedem Besuch alles, was gerade nötig ist: Licht im Schlaf aus, Schimpfen beim Quengeln und Loben im stolzen Moment (je nach Profil), Medizin, Saubermachen, Füttern und Spielen bis voll, einmal Streicheln, Licht aus, wenn Mochipo müde ist. Danach bleiben sie drei Minuten (das Häufchen nach dem Essen). Ihre Pflege zählt als Spielerpflege und prägt den Charakter. Profile und Bots sind Annahmen über Spieler, keine Spielregeln (`tools/lifesim/`).

## Profile

| Profil | Besuche Mo–Fr | Besuche Sa–So | fällt aus | gewinnt | Snacks | erzieht |
| --- | --- | --- | --- | --- | --- | --- |
| Schulkind | 6:45, 13:30, 16:00, 18:30, 19:45 | 8:30, 11:00, 14:00, 17:00, 19:45 | nie | 70 % | 10 % | 80 % |
| Berufstätig | 6:30, 12:30, 18:00, 21:30 | 9:00, 13:00, 17:00, 21:30 | nie | 70 % | 10 % | 80 % |
| Dreimal am Tag | 7:30, 13:00, 20:00 | 7:30, 13:00, 20:00 | nie | 70 % | 10 % | 80 % |
| Snack-Fan | 7:30, 13:00, 16:00, 20:00 | 7:30, 13:00, 16:00, 20:00 | nie | 70 % | 60 % | 80 % |
| Vergesslich | 7:30, 13:00, 20:00 | 7:30, 13:00, 20:00 | 25 % der Besuche, 10 % der Tage | 70 % | 10 % | 50 % |
| Wochenendpause | 6:30, 12:30, 18:00, 21:30 | Pause Fr abends bis So abends | nie | 70 % | 10 % | 80 % |

Jeder Besuch verschiebt sich zufällig um bis zu 20 Minuten.

## Überblick

| Profil | Lebensdauer in Tagen (Median, Spanne) | Kalendertage (Median) | Tod: Alter | Tod: Hunger | Tod: Krankheit | Tod: lebt noch | Pflegefehler (Median) | krank (Mittel) | Reifeform |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Schulkind | 38,0 (38,0–38,0) | 38,0 | 100 | 0 | 0 | 0 | 55 | 6,7 | 0 % |
| Berufstätig | 38,0 (38,0–38,0) | 38,0 | 100 | 0 | 0 | 0 | 45 | 6,2 | 0 % |
| Dreimal am Tag | 38,0 (38,0–38,0) | 38,0 | 100 | 0 | 0 | 0 | 25 | 4,0 | 1 % |
| Snack-Fan | 38,0 (38,0–38,0) | 38,0 | 100 | 0 | 0 | 0 | 30 | 60,5 | 3 % |
| Vergesslich | 37,0 (2,3–38,0) | 37,0 | 58 | 42 | 0 | 0 | 57 | 5,5 | 0 % |
| Wochenendpause | 39,0 (38,0–39,1) | 53,0 | 100 | 0 | 0 | 0 | 60 | 8,7 | 0 % |

## Pflegefehler nach Art (Mittel je Leben)

| Profil | Hunger | Laune | Häufchen | Licht |
| --- | --- | --- | --- | --- |
| Schulkind | 27,4 | 26,7 | 0,1 | 0,8 |
| Berufstätig | 23,1 | 19,6 | 1,0 | 1,2 |
| Dreimal am Tag | 15,8 | 8,0 | 0,0 | 0,5 |
| Snack-Fan | 15,9 | 14,3 | 0,0 | 0,6 |
| Vergesslich | 22,9 | 19,0 | 0,1 | 10,3 |
| Wochenendpause | 31,3 | 25,1 | 1,8 | 1,0 |

## Etwas zu tun? Handgriffe je Besuch

Gezählt werden wache Besuche nach dem Schlüpfen. Ein Handgriff ist angenommene Pflege außer Streicheln (das geht immer). „Beschäftigt“: Minuten vom Ankommen bis zum letzten Handgriff. „Leer“: Besuche ohne einen einzigen Handgriff.

| Profil | Stufe | Besuche | Handgriffe je Besuch | beschäftigt, Minuten | leer |
| --- | --- | --- | --- | --- | --- |
| Schulkind | Baby | 300 | 11,4 | 2,7 | 0 % |
|  | Kind | 1195 | 7,1 | 2,5 | 1 % |
|  | Jugend | 3000 | 7,2 | 2,5 | 0 % |
|  | Erwachsen | 9400 | 7,2 | 2,6 | 0 % |
|  | Senior | 2200 | 7,3 | 2,6 | 0 % |
|  | alle | 16095 | 7,3 | 2,6 | 0 % |
| Berufstätig | Baby | 200 | 12,3 | 2,6 | 0 % |
|  | Kind | 600 | 11,3 | 2,8 | 0 % |
|  | Jugend | 1600 | 10,5 | 2,8 | 0 % |
|  | Erwachsen | 6047 | 10,1 | 2,7 | 0 % |
|  | Senior | 1443 | 10,0 | 2,7 | 0 % |
|  | alle | 9890 | 10,3 | 2,7 | 0 % |
| Dreimal am Tag | Baby | 151 | 11,7 | 2,8 | 0 % |
|  | Kind | 764 | 10,1 | 2,6 | 0 % |
|  | Jugend | 1730 | 10,7 | 2,6 | 0 % |
|  | Erwachsen | 5526 | 10,8 | 2,6 | 0 % |
|  | Senior | 1271 | 10,9 | 2,6 | 0 % |
|  | alle | 9442 | 10,8 | 2,6 | 0 % |
| Snack-Fan | Baby | 251 | 9,1 | 2,5 | 0 % |
|  | Kind | 1046 | 7,1 | 2,2 | 0 % |
|  | Jugend | 2454 | 7,2 | 2,3 | 0 % |
|  | Erwachsen | 7716 | 7,2 | 2,2 | 0 % |
|  | Senior | 1744 | 7,3 | 2,2 | 0 % |
|  | alle | 13211 | 7,3 | 2,2 | 0 % |
| Vergesslich | Baby | 114 | 11,1 | 2,7 | 0 % |
|  | Kind | 484 | 10,3 | 2,7 | 0 % |
|  | Jugend | 1105 | 10,7 | 2,7 | 0 % |
|  | Erwachsen | 2721 | 10,6 | 2,7 | 0 % |
|  | Senior | 489 | 10,7 | 2,7 | 0 % |
|  | alle | 4913 | 10,6 | 2,7 | 0 % |
| Wochenendpause | Baby | 200 | 12,1 | 2,6 | 0 % |
|  | Kind | 600 | 11,4 | 2,8 | 0 % |
|  | Jugend | 1400 | 11,1 | 2,8 | 0 % |
|  | Erwachsen | 5813 | 10,3 | 2,7 | 0 % |
|  | Senior | 1295 | 10,2 | 2,7 | 0 % |
|  | alle | 9308 | 10,5 | 2,7 | 0 % |

## Erwachsenenformen

| Form | Schulkind | Berufstätig | Dreimal am Tag | Snack-Fan | Vergesslich | Wochenendpause |
| --- | --- | --- | --- | --- | --- | --- |
| `adult-balanced` |  |  | 6 (6 %) | 1 (1 %) |  |  |
| `adult-playful` |  | 100 (100 %) | 94 (94 %) |  | 92 (92 %) | 100 (100 %) |
| `nicht erreicht` |  |  |  |  | 8 (8 %) |  |
| `secret-heart` | 100 (100 %) |  |  | 99 (99 %) |  |  |

## Prüfung der Bots

Abgelehnte Handgriffe aller Bots zusammen (meist beginnt zwischen zwei Handgriffen die Schlafenszeit): `meal: asleep` 5×, `meal: dead` 1×, `medicine: asleep` 2×, `medicine: dead` 1×, `play: asleep` 102×, `play: dead` 1×, `praise: asleep` 33×, `snack: asleep` 1×, `stroke: asleep` 33×, `stroke: dead` 2×.
