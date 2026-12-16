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
| Schulkind | 42,5 (38,0–50,0) | 42,5 | 100 | 0 | 0 | 0 | 7 | 1,2 | 96 % |
| Berufstätig | 38,0 (38,0–42,5) | 38,0 | 100 | 0 | 0 | 0 | 16 | 2,5 | 27 % |
| Dreimal am Tag | 51,5 (50,0–53,0) | 51,5 | 100 | 0 | 0 | 0 | 1 | 0,1 | 100 % |
| Snack-Fan | 51,5 (51,5–53,0) | 51,5 | 100 | 0 | 0 | 0 | 1 | 104,0 | 100 % |
| Vergesslich | 37,0 (2,3–38,0) | 37,0 | 76 | 24 | 0 | 0 | 41 | 3,3 | 0 % |
| Wochenendpause | 39,0 (38,0–39,5) | 53,0 | 100 | 0 | 0 | 0 | 21 | 3,2 | 23 % |

## Pflegefehler nach Art (Mittel je Leben)

| Profil | Hunger | Laune | Häufchen | Licht |
| --- | --- | --- | --- | --- |
| Schulkind | 4,2 | 2,2 | 0,1 | 1,0 |
| Berufstätig | 8,0 | 6,9 | 0,5 | 1,0 |
| Dreimal am Tag | 0,0 | 0,0 | 0,0 | 0,5 |
| Snack-Fan | 0,0 | 0,0 | 0,0 | 0,6 |
| Vergesslich | 14,2 | 13,4 | 0,1 | 11,1 |
| Wochenendpause | 10,4 | 9,1 | 0,5 | 1,2 |

## Etwas zu tun? Handgriffe je Besuch

Gezählt werden wache Besuche nach dem Schlüpfen. Ein Handgriff ist angenommene Pflege außer Streicheln (das geht immer). „Beschäftigt“: Minuten vom Ankommen bis zum letzten Handgriff. „Leer“: Besuche ohne einen einzigen Handgriff.

| Profil | Stufe | Besuche | Handgriffe je Besuch | beschäftigt, Minuten | leer |
| --- | --- | --- | --- | --- | --- |
| Schulkind | Baby | 300 | 11,5 | 2,8 | 0 % |
|  | Kind | 1190 | 7,1 | 2,4 | 1 % |
|  | Jugend | 3454 | 7,3 | 2,5 | 0 % |
|  | Erwachsen | 13073 | 7,3 | 2,5 | 0 % |
|  | Senior | 2467 | 7,4 | 2,6 | 0 % |
|  | alle | 20484 | 7,4 | 2,5 | 0 % |
| Berufstätig | Baby | 200 | 12,1 | 2,6 | 0 % |
|  | Kind | 600 | 11,2 | 2,7 | 0 % |
|  | Jugend | 1858 | 10,4 | 2,7 | 0 % |
|  | Erwachsen | 6920 | 9,8 | 2,7 | 0 % |
|  | Senior | 1679 | 9,7 | 2,7 | 0 % |
|  | alle | 11257 | 10,0 | 2,7 | 0 % |
| Dreimal am Tag | Baby | 150 | 11,1 | 2,6 | 0 % |
|  | Kind | 768 | 10,1 | 2,6 | 0 % |
|  | Jugend | 2091 | 10,4 | 2,6 | 0 % |
|  | Erwachsen | 10869 | 10,5 | 2,6 | 0 % |
|  | Senior | 1501 | 10,5 | 2,6 | 0 % |
|  | alle | 15379 | 10,5 | 2,6 | 0 % |
| Snack-Fan | Baby | 251 | 8,8 | 2,4 | 0 % |
|  | Kind | 1039 | 7,1 | 2,2 | 0 % |
|  | Jugend | 2803 | 7,4 | 2,3 | 0 % |
|  | Erwachsen | 14496 | 7,6 | 2,3 | 0 % |
|  | Senior | 1996 | 7,6 | 2,3 | 0 % |
|  | alle | 20585 | 7,5 | 2,3 | 0 % |
| Vergesslich | Baby | 116 | 10,6 | 2,6 | 0 % |
|  | Kind | 482 | 10,2 | 2,6 | 0 % |
|  | Jugend | 1347 | 10,2 | 2,7 | 0 % |
|  | Erwachsen | 3628 | 10,3 | 2,6 | 0 % |
|  | Senior | 810 | 10,3 | 2,6 | 0 % |
|  | alle | 6383 | 10,3 | 2,7 | 0 % |
| Wochenendpause | Baby | 200 | 12,0 | 2,6 | 0 % |
|  | Kind | 600 | 11,2 | 2,8 | 0 % |
|  | Jugend | 1751 | 10,7 | 2,8 | 0 % |
|  | Erwachsen | 7021 | 9,8 | 2,6 | 1 % |
|  | Senior | 1551 | 9,8 | 2,6 | 1 % |
|  | alle | 11123 | 10,1 | 2,6 | 0 % |

## Erwachsenenformen

| Form | Schulkind | Berufstätig | Dreimal am Tag | Snack-Fan | Vergesslich | Wochenendpause |
| --- | --- | --- | --- | --- | --- | --- |
| `adult-balanced` |  | 5 (5 %) | 22 (22 %) |  |  | 2 (2 %) |
| `adult-playful` |  | 95 (95 %) | 29 (29 %) |  | 95 (95 %) | 98 (98 %) |
| `nicht erreicht` |  |  |  |  | 5 (5 %) |  |
| `secret-heart` | 100 (100 %) |  |  | 56 (56 %) |  |  |
| `secret-star` |  |  | 49 (49 %) | 44 (44 %) |  |  |

## Prüfung der Bots

Abgelehnte Handgriffe aller Bots zusammen (meist beginnt zwischen zwei Handgriffen die Schlafenszeit): `meal: asleep` 2×, `medicine: asleep` 2×, `play: asleep` 91×, `play: dead` 5×, `praise: asleep` 31×, `praise: dead` 1×, `stroke: asleep` 37×, `stroke: dead` 4×.
