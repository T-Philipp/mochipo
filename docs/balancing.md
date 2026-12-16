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
| Schulkind | 42,5 (38,0–50,0) | 42,5 | 100 | 0 | 0 | 0 | 7 | 1,1 | 91 % |
| Berufstätig | 42,5 (38,0–50,0) | 42,5 | 100 | 0 | 0 | 0 | 7 | 1,2 | 92 % |
| Dreimal am Tag | 51,5 (50,0–53,0) | 51,5 | 100 | 0 | 0 | 0 | 1 | 0,0 | 0 % |
| Snack-Fan | 53,0 (51,5–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0 | 27,1 | 100 % |
| Vergesslich | 37,0 (2,3–38,0) | 37,0 | 77 | 23 | 0 | 0 | 46 | 3,9 | 0 % |
| Wochenendpause | 39,5 (39,0–50,1) | 53,5 | 100 | 0 | 0 | 0 | 9 | 1,3 | 57 % |

## Pflegefehler nach Art (Mittel je Leben)

| Profil | Hunger | Laune | Häufchen | Licht |
| --- | --- | --- | --- | --- |
| Schulkind | 4,5 | 2,7 | 0,1 | 0,0 |
| Berufstätig | 4,2 | 3,2 | 0,0 | 0,0 |
| Dreimal am Tag | 0,0 | 0,0 | 0,0 | 0,5 |
| Snack-Fan | 0,0 | 0,0 | 0,0 | 0,2 |
| Vergesslich | 17,4 | 14,3 | 0,1 | 11,3 |
| Wochenendpause | 5,0 | 3,8 | 0,0 | 0,0 |

## Etwas zu tun? Handgriffe je Besuch

Gezählt werden wache Besuche nach dem Schlüpfen. Ein Handgriff ist angenommene Pflege außer Streicheln (das geht immer). „Beschäftigt“: Minuten vom Ankommen bis zum letzten Handgriff. „Leer“: Besuche ohne einen einzigen Handgriff.

| Profil | Stufe | Besuche | Handgriffe je Besuch | beschäftigt, Minuten | leer |
| --- | --- | --- | --- | --- | --- |
| Schulkind | Baby | 300 | 11,5 | 2,8 | 0 % |
|  | Kind | 1197 | 7,1 | 2,4 | 1 % |
|  | Jugend | 3456 | 7,3 | 2,6 | 1 % |
|  | Erwachsen | 13079 | 7,4 | 2,5 | 0 % |
|  | Senior | 2446 | 7,5 | 2,5 | 0 % |
|  | alle | 20478 | 7,5 | 2,5 | 0 % |
| Berufstätig | Baby | 200 | 12,1 | 2,6 | 0 % |
|  | Kind | 600 | 11,3 | 2,7 | 0 % |
|  | Jugend | 1858 | 10,5 | 2,7 | 0 % |
|  | Erwachsen | 9535 | 9,6 | 2,7 | 0 % |
|  | Senior | 1821 | 9,6 | 2,7 | 0 % |
|  | alle | 14014 | 9,8 | 2,7 | 0 % |
| Dreimal am Tag | Baby | 150 | 11,1 | 2,6 | 0 % |
|  | Kind | 768 | 10,1 | 2,6 | 0 % |
|  | Jugend | 2091 | 10,4 | 2,6 | 0 % |
|  | Erwachsen | 10856 | 10,7 | 2,7 | 0 % |
|  | Senior | 1507 | 10,7 | 2,7 | 0 % |
|  | alle | 15372 | 10,6 | 2,7 | 0 % |
| Snack-Fan | Baby | 256 | 8,6 | 2,4 | 0 % |
|  | Kind | 1038 | 6,3 | 2,0 | 0 % |
|  | Jugend | 2801 | 6,6 | 2,1 | 0 % |
|  | Erwachsen | 14690 | 6,7 | 2,2 | 0 % |
|  | Senior | 2005 | 6,8 | 2,2 | 0 % |
|  | alle | 20790 | 6,7 | 2,2 | 0 % |
| Vergesslich | Baby | 116 | 10,6 | 2,6 | 0 % |
|  | Kind | 482 | 10,2 | 2,6 | 0 % |
|  | Jugend | 1347 | 10,2 | 2,7 | 0 % |
|  | Erwachsen | 3992 | 10,5 | 2,7 | 0 % |
|  | Senior | 812 | 10,5 | 2,7 | 0 % |
|  | alle | 6749 | 10,4 | 2,7 | 0 % |
| Wochenendpause | Baby | 200 | 12,0 | 2,6 | 0 % |
|  | Kind | 600 | 11,4 | 2,7 | 0 % |
|  | Jugend | 1751 | 11,0 | 2,8 | 0 % |
|  | Erwachsen | 9252 | 9,1 | 2,6 | 2 % |
|  | Senior | 1852 | 9,0 | 2,6 | 2 % |
|  | alle | 13655 | 9,5 | 2,6 | 2 % |

## Erwachsenenformen

| Form | Schulkind | Berufstätig | Dreimal am Tag | Snack-Fan | Vergesslich | Wochenendpause |
| --- | --- | --- | --- | --- | --- | --- |
| `adult-balanced` |  | 5 (5 %) | 22 (22 %) |  |  | 2 (2 %) |
| `adult-playful` |  | 95 (95 %) | 29 (29 %) |  | 95 (95 %) | 98 (98 %) |
| `nicht erreicht` |  |  |  |  | 5 (5 %) |  |
| `secret-heart` | 100 (100 %) |  |  | 23 (23 %) |  |  |
| `secret-star` |  |  | 49 (49 %) | 77 (77 %) |  |  |

## Prüfung der Bots

Abgelehnte Handgriffe aller Bots zusammen (meist beginnt zwischen zwei Handgriffen die Schlafenszeit): `meal: asleep` 1×, `play: asleep` 9×, `play: dead` 4×, `praise: asleep` 9×, `praise: dead` 1×, `stroke: asleep` 4×, `stroke: dead` 2×.
