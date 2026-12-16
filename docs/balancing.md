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
| Schulkind | 48,5 (40,3–53,0) | 48,5 | 100 | 0 | 0 | 0 | 4 | 0,6 | 95 % |
| Berufstätig | 43,3 (38,0–51,5) | 43,3 | 100 | 0 | 0 | 0 | 7 | 1,0 | 91 % |
| Dreimal am Tag | 51,5 (48,5–53,0) | 51,5 | 100 | 0 | 0 | 0 | 1 | 0,1 | 0 % |
| Snack-Fan | 53,0 (51,5–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0 | 26,4 | 100 % |
| Vergesslich | 37,0 (14,5–38,0) | 37,0 | 96 | 4 | 0 | 0 | 49 | 4,5 | 0 % |
| Wochenendpause | 42,5 (39,0–53,0) | 58,5 | 100 | 0 | 0 | 0 | 7 | 0,9 | 58 % |

## Pflegefehler nach Art (Mittel je Leben)

| Profil | Hunger | Laune | Häufchen | Licht |
| --- | --- | --- | --- | --- |
| Schulkind | 2,2 | 1,4 | 0,0 | 0,0 |
| Berufstätig | 3,6 | 3,0 | 0,0 | 0,0 |
| Dreimal am Tag | 0,5 | 0,1 | 0,0 | 0,5 |
| Snack-Fan | 0,0 | 0,0 | 0,0 | 0,2 |
| Vergesslich | 19,5 | 16,0 | 0,1 | 12,3 |
| Wochenendpause | 4,2 | 3,5 | 0,0 | 0,0 |

## Etwas zu tun? Handgriffe je Besuch

Gezählt werden wache Besuche nach dem Schlüpfen. Ein Handgriff ist angenommene Pflege außer Streicheln (das geht immer). „Beschäftigt“: Minuten vom Ankommen bis zum letzten Handgriff. „Leer“: Besuche ohne einen einzigen Handgriff.

| Profil | Stufe | Besuche | Handgriffe je Besuch | beschäftigt, Minuten | leer |
| --- | --- | --- | --- | --- | --- |
| Schulkind | Baby | 339 | 11,3 | 2,7 | 0 % |
|  | Kind | 1427 | 7,1 | 2,5 | 1 % |
|  | Jugend | 3423 | 7,2 | 2,5 | 1 % |
|  | Erwachsen | 15874 | 7,5 | 2,5 | 0 % |
|  | Senior | 2452 | 7,4 | 2,5 | 0 % |
|  | alle | 23515 | 7,4 | 2,5 | 0 % |
| Berufstätig | Baby | 206 | 11,7 | 2,6 | 0 % |
|  | Kind | 759 | 11,0 | 2,7 | 0 % |
|  | Jugend | 1843 | 10,6 | 2,8 | 0 % |
|  | Erwachsen | 9991 | 9,6 | 2,7 | 0 % |
|  | Senior | 1822 | 9,5 | 2,7 | 0 % |
|  | alle | 14621 | 9,8 | 2,7 | 0 % |
| Dreimal am Tag | Baby | 150 | 11,1 | 2,6 | 0 % |
|  | Kind | 764 | 10,2 | 2,6 | 0 % |
|  | Jugend | 2096 | 10,3 | 2,6 | 0 % |
|  | Erwachsen | 10639 | 10,7 | 2,7 | 0 % |
|  | Senior | 1507 | 10,7 | 2,7 | 0 % |
|  | alle | 15156 | 10,6 | 2,7 | 0 % |
| Snack-Fan | Baby | 256 | 8,6 | 2,4 | 0 % |
|  | Kind | 1039 | 6,4 | 2,1 | 0 % |
|  | Jugend | 2796 | 6,5 | 2,1 | 0 % |
|  | Erwachsen | 14698 | 6,7 | 2,2 | 0 % |
|  | Senior | 2005 | 6,8 | 2,2 | 0 % |
|  | alle | 20794 | 6,7 | 2,2 | 0 % |
| Vergesslich | Baby | 116 | 10,6 | 2,7 | 0 % |
|  | Kind | 498 | 10,3 | 2,6 | 0 % |
|  | Jugend | 1378 | 10,3 | 2,7 | 0 % |
|  | Erwachsen | 4288 | 10,6 | 2,7 | 0 % |
|  | Senior | 991 | 10,5 | 2,7 | 0 % |
|  | alle | 7271 | 10,5 | 2,7 | 0 % |
| Wochenendpause | Baby | 202 | 11,8 | 2,5 | 0 % |
|  | Kind | 769 | 10,9 | 2,7 | 0 % |
|  | Jugend | 1772 | 10,9 | 2,8 | 0 % |
|  | Erwachsen | 9813 | 9,0 | 2,6 | 2 % |
|  | Senior | 1848 | 9,0 | 2,6 | 2 % |
|  | alle | 14404 | 9,4 | 2,6 | 2 % |

## Erwachsenenformen

| Form | Schulkind | Berufstätig | Dreimal am Tag | Snack-Fan | Vergesslich | Wochenendpause |
| --- | --- | --- | --- | --- | --- | --- |
| `adult-balanced` |  | 22 (22 %) | 29 (29 %) |  | 1 (1 %) | 17 (17 %) |
| `adult-playful` |  | 78 (78 %) | 42 (42 %) |  | 99 (99 %) | 82 (82 %) |
| `secret-heart` | 50 (50 %) |  |  | 27 (27 %) |  |  |
| `secret-star` | 50 (50 %) |  | 29 (29 %) | 73 (73 %) |  | 1 (1 %) |

## Prüfung der Bots

Abgelehnte Handgriffe aller Bots zusammen (meist beginnt zwischen zwei Handgriffen die Schlafenszeit): `meal: asleep` 1×, `play: asleep` 9×, `play: dead` 1×, `praise: asleep` 13×, `praise: dead` 2×, `stroke: asleep` 4×, `stroke: dead` 1×.
