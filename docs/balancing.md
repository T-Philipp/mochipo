# Balancing – Lebenslauf-Simulator

Erzeugt mit `npm run lifesim` (M1.11). **Nicht von Hand ändern** – nach jeder Änderung an `src/core/balance.ts` oder an den Regeln neu erzeugen und den Unterschied ansehen.

Regelversion 14 · 100 Startwerte je Profil · jedes Leben beginnt an einem Montag im Januar (UTC+1) mit dem ersten Besuch.

Die Bots tun bei jedem Besuch alles, was gerade nötig ist: Licht im Schlaf aus, Schimpfen beim Quengeln und Loben im stolzen Moment (je nach Profil), Medizin, Saubermachen, Füttern und Spielen bis voll (höchstens so oft wie im Profil), einmal Streicheln (wenn das Profil streichelt), Licht aus, wenn Mochipo müde ist. Danach bleiben sie noch kurz (das Häufchen nach dem Essen). Ihre Pflege zählt als Spielerpflege und prägt den Charakter. Profile und Bots sind Annahmen über Spieler, keine Spielregeln (`tools/lifesim/`). Die Alltagsprofile stehen oben; darunter folgen Spielstile – einseitige Bots, die zeigen, dass jede Form erreichbar ist.

## Profile

| Profil | Besuche Mo–Fr | Besuche Sa–So | fällt aus | gewinnt | Snacks | erzieht | spielt je Besuch | streichelt |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Schulkind | 6:45, 13:30, 16:00, 18:30, 19:45 | 8:30, 11:00, 14:00, 17:00, 19:45 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | ja |
| Berufstätig | 6:30, 12:30, 18:00, 21:30 | 9:00, 13:00, 17:00, 21:30 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | ja |
| Dreimal am Tag | 7:30, 13:00, 20:00 | 7:30, 13:00, 20:00 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | ja |
| Snack-Fan | 7:30, 13:00, 16:00, 20:00 | 7:30, 13:00, 16:00, 20:00 | nie | 70 % | 60 % | 80 % | bis voll, höchstens 6 | ja |
| Vergesslich | 7:30, 13:00, 20:00 | 7:30, 13:00, 20:00 | 25 % der Besuche, 10 % der Tage | 70 % | 10 % | 50 % | bis voll, höchstens 6 | ja |
| Wochenendpause | 6:30, 12:30, 18:00, 21:30 | Pause Fr abends bis So abends | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | ja |
| Spielkind | 7:00, 10:00, 13:00, 15:30, 17:30, 19:30 | 8:00, 10:00, 12:00, 14:00, 16:00, 18:00, 19:30 | nie | 80 % | 0 % | 80 % | bis voll, höchstens 6 | nein |
| Kuschler | 7:00, 12:30, 16:30, 19:30 | 7:00, 12:30, 16:30, 19:30 | nie | 70 % | 10 % | 80 % | nie | ja |
| Kuschler, dreimal | 7:30, 13:00, 20:00 | 7:30, 13:00, 20:00 | nie | 70 % | 10 % | 80 % | nie | ja |
| Nascher | 7:00, 12:30, 16:30, 19:30 | 7:00, 12:30, 16:30, 19:30 | nie | 70 % | 90 % | 80 % | nie | nein |
| Streng | 7:30, 13:00, 20:00 | 7:30, 13:00, 20:00 | nie | 70 % | 0 % | 100 % | bis voll, höchstens 1 | nein |
| Lässt alles durchgehen | 7:30, 13:00, 20:00 | 7:30, 13:00, 20:00 | nie | 70 % | 0 % | 0 % | nie | nein |
| Nachteule | 18:00, 19:30, 21:00, 22:30 | 18:00, 19:30, 21:00, 22:30 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | ja |
| Geschwister: flink | 6:45, 13:30, 16:00, 18:30, 19:45 | 8:30, 11:00, 14:00, 17:00, 19:45 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | ja |
| Geschwister: neugierig | 6:45, 13:30, 16:00, 18:30, 19:45 | 8:30, 11:00, 14:00, 17:00, 19:45 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | ja |
| Geschwister: Wasserratte | 6:45, 13:30, 16:00, 18:30, 19:45 | 8:30, 11:00, 14:00, 17:00, 19:45 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | ja |
| Geschwister: fleißig | 6:45, 13:30, 16:00, 18:30, 19:45 | 8:30, 11:00, 14:00, 17:00, 19:45 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | ja |

Jeder Besuch verschiebt sich zufällig um bis zu 20 Minuten. Zwischen zwei Handgriffen vergehen 10 Sekunden, auch nach einem Spiel; nach dem letzten bleibt der Bot noch 3 Minuten.

## Überblick

| Profil | Lebensdauer in Tagen (Median, Spanne) | Kalendertage (Median) | Tod: Alter | Tod: Hunger | Tod: Krankheit | Tod: lebt noch | Pflegefehler (Median) | krank (Mittel) | Reifeform |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Schulkind | 44,0 (42,5–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Berufstätig | 44,0 (41,0–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,1 | 92 % |
| Dreimal am Tag | 43,3 (42,5–44,0) | 43,3 | 100 | 0 | 0 | 0 | 0,5 | 0,0 | 0 % |
| Snack-Fan | 44,0 (42,5–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 2,4 | 100 % |
| Vergesslich | 26,0 (10,2–31,5) | 26,0 | 98 | 2 | 0 | 0 | 22,0 | 1,6 | 0 % |
| Wochenendpause | 44,0 (44,0–44,1) | 60,0 | 100 | 0 | 0 | 0 | 0,0 | 0,1 | 70 % |
| Spielkind | 44,0 (44,0–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 0 % |
| Kuschler | 44,0 (44,0–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Kuschler, dreimal | 38,5 (33,0–44,0) | 38,5 | 100 | 0 | 0 | 0 | 3,0 | 0,0 | 0 % |
| Nascher | 40,0 (38,5–42,0) | 40,0 | 100 | 0 | 0 | 0 | 0,0 | 21,2 | 0 % |
| Streng | 41,0 (35,5–44,0) | 41,0 | 100 | 0 | 0 | 0 | 2,0 | 0,0 | 0 % |
| Lässt alles durchgehen | 23,0 (23,0–23,0) | 23,0 | 100 | 0 | 0 | 0 | 24,0 | 0,0 | 0 % |
| Nachteule | 27,0 (27,0–27,0) | 27,0 | 100 | 0 | 0 | 0 | 35,0 | 5,3 | 0 % |
| Geschwister: flink | 44,0 (42,5–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Geschwister: neugierig | 44,0 (42,5–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Geschwister: Wasserratte | 44,0 (42,5–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Geschwister: fleißig | 44,0 (42,5–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |

## Pflegefehler nach Art (Mittel je Leben)

| Profil | Hunger | Laune | Häufchen | Licht |
| --- | --- | --- | --- | --- |
| Schulkind | 0,0 | 0,0 | 0,0 | 0,0 |
| Berufstätig | 0,0 | 0,0 | 0,0 | 0,0 |
| Dreimal am Tag | 0,0 | 0,0 | 0,0 | 0,5 |
| Snack-Fan | 0,0 | 0,0 | 0,0 | 0,2 |
| Vergesslich | 7,4 | 5,9 | 0,0 | 8,7 |
| Wochenendpause | 0,0 | 0,0 | 0,0 | 0,0 |
| Spielkind | 0,0 | 0,0 | 0,0 | 0,0 |
| Kuschler | 0,0 | 0,0 | 0,0 | 0,0 |
| Kuschler, dreimal | 0,0 | 2,8 | 0,0 | 0,4 |
| Nascher | 0,0 | 0,0 | 0,0 | 0,0 |
| Streng | 0,0 | 1,5 | 0,0 | 0,5 |
| Lässt alles durchgehen | 0,0 | 23,2 | 0,0 | 0,5 |
| Nachteule | 21,4 | 5,6 | 0,0 | 8,3 |
| Geschwister: flink | 0,0 | 0,0 | 0,0 | 0,0 |
| Geschwister: neugierig | 0,0 | 0,0 | 0,0 | 0,0 |
| Geschwister: Wasserratte | 0,0 | 0,0 | 0,0 | 0,0 |
| Geschwister: fleißig | 0,0 | 0,0 | 0,0 | 0,0 |

## Etwas zu tun? Handgriffe je Besuch

Gezählt werden wache Besuche nach dem Schlüpfen. Ein Handgriff ist angenommene Pflege außer Streicheln (das geht immer). „Beschäftigt“: Minuten vom Ankommen bis zum letzten Handgriff. „Leer“: wache Besuche ohne einen einzigen Handgriff. „Schlafend angetroffen“: Anteil aller Besuche nach dem Schlüpfen, bei denen Mochipo schlief – sie zählen in den übrigen Spalten nicht mit, dort gibt es außer dem Licht nichts zu tun.

| Profil | Stufe | Besuche | Handgriffe je Besuch | beschäftigt, Minuten | leer | schlafend angetroffen |
| --- | --- | --- | --- | --- | --- | --- |
| Schulkind | Baby | 282 | 7,7 | 2,1 | 0 % |  |
|  | Kind | 1182 | 4,7 | 2,1 | 0 % |  |
|  | Jugend | 2939 | 4,5 | 2,2 | 0 % |  |
|  | Erwachsen | 13765 | 4,1 | 2,1 | 0 % |  |
|  | Senior | 2469 | 4,1 | 2,1 | 0 % |  |
|  | alle | 20637 | 4,3 | 2,1 | 0 % | 6 % |
| Berufstätig | Baby | 203 | 9,3 | 2,0 | 0 % |  |
|  | Kind | 743 | 5,8 | 2,1 | 0 % |  |
|  | Jugend | 1876 | 5,5 | 2,2 | 0 % |  |
|  | Erwachsen | 10191 | 4,9 | 2,0 | 0 % |  |
|  | Senior | 1858 | 4,9 | 2,0 | 0 % |  |
|  | alle | 14871 | 5,1 | 2,0 | 0 % | 15 % |
| Dreimal am Tag | Baby | 149 | 8,7 | 2,0 | 0 % |  |
|  | Kind | 744 | 5,9 | 2,0 | 0 % |  |
|  | Jugend | 2098 | 5,5 | 1,9 | 0 % |  |
|  | Erwachsen | 8176 | 5,3 | 1,9 | 0 % |  |
|  | Senior | 1508 | 5,3 | 1,9 | 0 % |  |
|  | alle | 12675 | 5,4 | 1,9 | 0 % | 2 % |
| Snack-Fan | Baby | 246 | 7,5 | 2,3 | 0 % |  |
|  | Kind | 1040 | 4,6 | 2,1 | 0 % |  |
|  | Jugend | 2808 | 4,2 | 2,1 | 0 % |  |
|  | Erwachsen | 11095 | 4,0 | 2,0 | 0 % |  |
|  | Senior | 2007 | 3,9 | 2,0 | 0 % |  |
|  | alle | 17196 | 4,1 | 2,0 | 0 % | 1 % |
| Vergesslich | Baby | 101 | 8,2 | 1,8 | 0 % |  |
|  | Kind | 504 | 6,5 | 2,0 | 0 % |  |
|  | Jugend | 1356 | 6,2 | 1,9 | 0 % |  |
|  | Erwachsen | 2127 | 5,9 | 1,8 | 0 % |  |
|  | Senior | 1026 | 5,9 | 1,9 | 0 % |  |
|  | alle | 5114 | 6,1 | 1,9 | 0 % | 4 % |
| Wochenendpause | Baby | 206 | 9,2 | 2,0 | 0 % |  |
|  | Kind | 756 | 5,6 | 2,1 | 0 % |  |
|  | Jugend | 1771 | 5,7 | 2,3 | 0 % |  |
|  | Erwachsen | 10352 | 4,9 | 1,9 | 0 % |  |
|  | Senior | 1861 | 4,8 | 1,9 | 0 % |  |
|  | alle | 14946 | 5,1 | 2,0 | 0 % | 19 % |
| Spielkind | Baby | 454 | 7,3 | 2,2 | 0 % |  |
|  | Kind | 1503 | 4,3 | 2,2 | 0 % |  |
|  | Jugend | 4264 | 4,0 | 2,2 | 0 % |  |
|  | Erwachsen | 17608 | 3,9 | 2,1 | 0 % |  |
|  | Senior | 3202 | 3,8 | 2,1 | 0 % |  |
|  | alle | 27031 | 3,9 | 2,2 | 0 % | 2 % |
| Kuschler | Baby | 251 | 5,3 | 2,0 | 0 % |  |
|  | Kind | 1207 | 3,4 | 2,0 | 0 % |  |
|  | Jugend | 2789 | 3,3 | 2,0 | 0 % |  |
|  | Erwachsen | 11211 | 3,2 | 1,9 | 0 % |  |
|  | Senior | 1986 | 3,2 | 2,0 | 0 % |  |
|  | alle | 17444 | 3,2 | 1,9 | 0 % | 1 % |
| Kuschler, dreimal | Baby | 152 | 5,1 | 2,0 | 0 % |  |
|  | Kind | 750 | 4,1 | 1,8 | 0 % |  |
|  | Jugend | 2097 | 3,9 | 1,9 | 0 % |  |
|  | Erwachsen | 6811 | 3,7 | 1,9 | 0 % |  |
|  | Senior | 1511 | 3,7 | 1,9 | 0 % |  |
|  | alle | 11321 | 3,8 | 1,9 | 0 % | 2 % |
| Nascher | Baby | 261 | 6,5 | 1,6 | 0 % |  |
|  | Kind | 1186 | 3,7 | 1,2 | 0 % |  |
|  | Jugend | 2800 | 3,3 | 1,2 | 0 % |  |
|  | Erwachsen | 9669 | 3,2 | 1,1 | 0 % |  |
|  | Senior | 2000 | 3,2 | 1,2 | 0 % |  |
|  | alle | 15916 | 3,3 | 1,2 | 0 % | 1 % |
| Streng | Baby | 153 | 7,1 | 1,7 | 0 % |  |
|  | Kind | 758 | 5,4 | 1,8 | 0 % |  |
|  | Jugend | 2107 | 5,3 | 1,8 | 0 % |  |
|  | Erwachsen | 7425 | 5,1 | 1,8 | 0 % |  |
|  | Senior | 1510 | 5,1 | 1,8 | 0 % |  |
|  | alle | 11953 | 5,2 | 1,8 | 0 % | 2 % |
| Lässt alles durchgehen | Baby | 144 | 5,0 | 2,1 | 0 % |  |
|  | Kind | 748 | 4,0 | 2,0 | 0 % |  |
|  | Jugend | 2092 | 3,8 | 1,8 | 0 % |  |
|  | Erwachsen | 2110 | 3,6 | 1,8 | 0 % |  |
|  | Senior | 1508 | 3,6 | 1,8 | 0 % |  |
|  | alle | 6602 | 3,7 | 1,8 | 0 % | 4 % |
| Nachteule | Baby | 60 | 9,4 | 2,7 | 0 % |  |
|  | Kind | 589 | 5,3 | 2,5 | 1 % |  |
|  | Jugend | 1729 | 5,1 | 2,3 | 1 % |  |
|  | Erwachsen | 3584 | 4,4 | 2,1 | 2 % |  |
|  | Senior | 1610 | 4,4 | 2,2 | 2 % |  |
|  | alle | 7572 | 4,6 | 2,2 | 2 % | 30 % |
| Geschwister: flink | Baby | 282 | 7,7 | 2,2 | 0 % |  |
|  | Kind | 1158 | 4,7 | 2,0 | 0 % |  |
|  | Jugend | 2952 | 4,5 | 2,2 | 0 % |  |
|  | Erwachsen | 13719 | 4,1 | 2,0 | 0 % |  |
|  | Senior | 2465 | 4,1 | 2,0 | 0 % |  |
|  | alle | 20576 | 4,2 | 2,1 | 0 % | 6 % |
| Geschwister: neugierig | Baby | 283 | 7,8 | 2,1 | 0 % |  |
|  | Kind | 1154 | 5,0 | 2,1 | 0 % |  |
|  | Jugend | 2936 | 4,7 | 2,2 | 0 % |  |
|  | Erwachsen | 13773 | 4,4 | 2,1 | 0 % |  |
|  | Senior | 2471 | 4,4 | 2,1 | 0 % |  |
|  | alle | 20617 | 4,5 | 2,1 | 0 % | 6 % |
| Geschwister: Wasserratte | Baby | 294 | 7,9 | 2,0 | 0 % |  |
|  | Kind | 1164 | 4,9 | 2,1 | 0 % |  |
|  | Jugend | 2938 | 4,7 | 2,2 | 0 % |  |
|  | Erwachsen | 13763 | 4,3 | 2,1 | 0 % |  |
|  | Senior | 2474 | 4,4 | 2,1 | 0 % |  |
|  | alle | 20633 | 4,5 | 2,1 | 0 % | 6 % |
| Geschwister: fleißig | Baby | 286 | 7,6 | 2,1 | 0 % |  |
|  | Kind | 1167 | 4,2 | 2,1 | 0 % |  |
|  | Jugend | 2945 | 4,0 | 2,2 | 0 % |  |
|  | Erwachsen | 13758 | 3,7 | 2,1 | 0 % |  |
|  | Senior | 2469 | 3,8 | 2,1 | 0 % |  |
|  | alle | 20625 | 3,9 | 2,1 | 0 % | 6 % |

## Gewicht

Gemessen beim Ankommen, bei wachen Besuchen nach dem Schlüpfen, in Prozent vom Normalgewicht der Stufe (M2.18). Je Stufe das Mittel, dahinter der Anteil der Besuche, bei denen Mochipo rundlich (r) oder leicht (l) war.

| Profil | Baby | Kind | Jugend | Erwachsen | Senior |
| --- | --- | --- | --- | --- | --- |
| Schulkind | 99 % · r 1 % · l 0 % | 106 % · r 6 % · l 0 % | 111 % · r 11 % · l 0 % | 113 % · r 14 % · l 0 % | 113 % · r 14 % · l 0 % |
| Berufstätig | 96 % · r 0 % · l 0 % | 104 % · r 4 % · l 0 % | 108 % · r 12 % · l 0 % | 112 % · r 16 % · l 0 % | 112 % · r 16 % · l 0 % |
| Dreimal am Tag | 96 % · r 0 % · l 0 % | 103 % · r 5 % · l 0 % | 112 % · r 17 % · l 0 % | 117 % · r 21 % · l 0 % | 118 % · r 21 % · l 0 % |
| Snack-Fan | 122 % · r 30 % · l 0 % | 166 % · r 95 % · l 0 % | 198 % · r 100 % · l 0 % | 211 % · r 100 % · l 0 % | 213 % · r 100 % · l 0 % |
| Vergesslich | 96 % · r 0 % · l 8 % | 89 % · r 2 % · l 33 % | 93 % · r 4 % · l 29 % | 98 % · r 7 % · l 22 % | 97 % · r 8 % · l 25 % |
| Wochenendpause | 96 % · r 0 % · l 0 % | 105 % · r 5 % · l 0 % | 109 % · r 13 % · l 0 % | 112 % · r 16 % · l 0 % | 112 % · r 16 % · l 0 % |
| Spielkind | 100 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % |
| Kuschler | 103 % · r 1 % · l 0 % | 119 % · r 12 % · l 0 % | 124 % · r 28 % · l 0 % | 124 % · r 25 % · l 0 % | 124 % · r 26 % · l 0 % |
| Kuschler, dreimal | 98 % · r 0 % · l 0 % | 104 % · r 0 % · l 0 % | 114 % · r 5 % · l 0 % | 119 % · r 11 % · l 0 % | 117 % · r 10 % · l 0 % |
| Nascher | 141 % · r 60 % · l 0 % | 225 % · r 100 % · l 0 % | 237 % · r 100 % · l 0 % | 237 % · r 100 % · l 0 % | 236 % · r 100 % · l 0 % |
| Streng | 92 % · r 0 % · l 0 % | 99 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % |
| Lässt alles durchgehen | 94 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 106 % · r 0 % · l 0 % | 108 % · r 0 % · l 0 % | 108 % · r 0 % · l 0 % |
| Nachteule | 70 % · r 0 % · l 93 % | 72 % · r 0 % · l 85 % | 66 % · r 0 % · l 88 % | 73 % · r 0 % · l 70 % | 77 % · r 1 % · l 59 % |
| Geschwister: flink | 98 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % |
| Geschwister: neugierig | 98 % · r 0 % · l 0 % | 104 % · r 0 % · l 0 % | 104 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % |
| Geschwister: Wasserratte | 98 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 104 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % |
| Geschwister: fleißig | 98 % · r 0 % · l 0 % | 104 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % |

## Erziehung (M3.22)

Median der Erziehung beim Ankommen: angeboren, an gelebten Tagen (Ende der Jugend ist Tag 11), beim letzten Besuch in der Jugend. Dahinter, wann sie zum ersten Mal voll war (Median der Leben, die es schaffen, und ihr Anteil), und woher sie kam: je Leben im Mittel, wie oft jeder Faktor zählte. Ziel (BG): Wer pflegt, erreicht 100 % frühestens gegen Ende der Jugend; frech wird man vor allem durch Nachgeben.

| Profil | Start | Tag 2 | Tag 5 | Tag 8 | Tag 11 | Tag 20 | Ende Jugend | voll ab Tag | Nein | Loben | Bett | Kunststück | Trost | Mahlzeit | Nachgeben |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Schulkind | 30 % | 46 % | 71 % | 99 % | 100 % | 100 % | 100 % | 8,0 · 100 % | 28,5 | 81,8 | 43,8 | 22,9 | 28,1 | 37,1 | 7,3 |
| Berufstätig | 30 % | 41 % | 58 % | 76 % | 92 % | 100 % | 92 % | 12,1 · 100 % | 8,8 | 66,0 | 39,8 | 22,3 | 25,4 | 37,0 | 2,4 |
| Dreimal am Tag | 30 % | 39 % | 58 % | 78 % | 97 % | 100 % | 97 % | 11,2 · 100 % | 7,0 | 57,3 | 39,8 | 21,1 | 23,9 | 35,7 | 1,7 |
| Snack-Fan | 30 % | 39 % | 54 % | 71 % | 89 % | 100 % | 89 % | 13,1 · 100 % | 15,9 | 44,2 | 41,0 | 14,5 | 15,4 | 17,0 | 4,2 |
| Vergesslich | 30 % | 35 % | 42 % | 52 % | 64 % | 94 % | 64 % | 20,0 · 72 % | 3,0 | 17,8 | 15,3 | 10,1 | 12,2 | 18,9 | 3,2 |
| Wochenendpause | 30 % | 44 % | 62 % | 78 % | 92 % | 100 % | 92 % | 12,0 · 100 % | 8,2 | 65,6 | 47,2 | 21,7 | 25,4 | 37,7 | 2,0 |
| Spielkind | 30 % | 50 % | 78 % | 100 % | 100 % | 100 % | 100 % | 7,0 · 100 % | 46,0 | 104,9 | 44,0 | 23,0 | 0,0 | 43,5 | 11,3 |
| Kuschler | 30 % | 37 % | 51 % | 64 % | 76 % | 100 % | 76 % | 17,5 · 100 % | 18,8 | 14,8 | 43,6 | 0,0 | 0,0 | 38,4 | 5,1 |
| Kuschler, dreimal | 30 % | 32 % | 40 % | 49 % | 57 % | 81 % | 56 % | 26,0 · 90 % | 7,0 | 5,6 | 35,0 | 0,0 | 0,0 | 34,2 | 1,7 |
| Nascher | 30 % | 38 % | 53 % | 66 % | 78 % | 100 % | 78 % | 17,1 · 100 % | 16,6 | 27,3 | 39,7 | 0,0 | 0,0 | 3,6 | 4,3 |
| Streng | 30 % | 38 % | 62 % | 84 % | 100 % | 100 % | 100 % | 10,2 · 100 % | 7,8 | 62,8 | 37,6 | 19,6 | 0,0 | 41,4 | 0,0 |
| Lässt alles durchgehen | 30 % | 28 % | 26 % | 24 % | 23 % | 15 % | 23 % | nie | 0,0 | 0,0 | 19,1 | 0,0 | 0,0 | 16,8 | 8,4 |
| Nachteule | 30 % | 37 % | 53 % | 68 % | 83 % | 100 % | 83 % | 14,0 · 100 % | 11,0 | 33,6 | 0,0 | 11,5 | 13,3 | 23,6 | 2,7 |
| Geschwister: flink | 30 % | 46 % | 72 % | 99 % | 100 % | 100 % | 100 % | 7,5 · 100 % | 27,9 | 79,3 | 43,9 | 20,1 | 26,6 | 39,1 | 7,2 |
| Geschwister: neugierig | 30 % | 45 % | 73 % | 97 % | 100 % | 100 % | 100 % | 7,5 · 100 % | 28,7 | 92,8 | 43,9 | 18,8 | 31,5 | 39,4 | 6,7 |
| Geschwister: Wasserratte | 30 % | 49 % | 74 % | 100 % | 100 % | 100 % | 100 % | 7,5 · 100 % | 28,4 | 91,6 | 43,8 | 19,2 | 31,7 | 38,8 | 7,9 |
| Geschwister: fleißig | 30 % | 43 % | 65 % | 93 % | 100 % | 100 % | 100 % | 8,7 · 100 % | 28,4 | 66,1 | 43,9 | 40,7 | 22,3 | 39,1 | 7,4 |

## Formen

Jede Form des Katalogs nach dem Ei mit den Profilen, die sie erreichen, und dem Anteil ihrer Leben. Prüfpunkt P1 verlangt, dass jede Form von mindestens einem Bot erreicht wird.

Alle 23 Formen nach dem Ei werden erreicht.

| Form | Stufe | erreicht von |
| --- | --- | --- |
| `baby` | baby | Schulkind 100 %, Berufstätig 100 %, Dreimal am Tag 100 %, Snack-Fan 100 %, Vergesslich 100 %, Wochenendpause 100 %, Spielkind 100 %, Kuschler 100 %, Kuschler, dreimal 100 %, Nascher 100 %, Streng 100 %, Lässt alles durchgehen 100 %, Nachteule 100 %, Geschwister: flink 100 %, Geschwister: neugierig 100 %, Geschwister: Wasserratte 100 %, Geschwister: fleißig 100 % |
| `child-balanced` | child | Schulkind 13 %, Berufstätig 12 %, Dreimal am Tag 9 %, Snack-Fan 12 %, Vergesslich 17 %, Wochenendpause 11 %, Kuschler 26 %, Kuschler, dreimal 27 %, Streng 9 %, Lässt alles durchgehen 23 %, Nachteule 16 %, Geschwister: flink 1 %, Geschwister: neugierig 5 %, Geschwister: Wasserratte 7 %, Geschwister: fleißig 8 % |
| `child-lively` | child | Schulkind 65 %, Berufstätig 63 %, Dreimal am Tag 64 %, Snack-Fan 7 %, Vergesslich 59 %, Wochenendpause 57 %, Spielkind 97 %, Kuschler 25 %, Kuschler, dreimal 53 %, Streng 67 %, Lässt alles durchgehen 77 %, Nachteule 62 %, Geschwister: flink 96 %, Geschwister: neugierig 90 %, Geschwister: Wasserratte 14 %, Geschwister: fleißig 67 % |
| `child-gentle` | child | Schulkind 2 %, Berufstätig 3 %, Dreimal am Tag 9 %, Snack-Fan 78 %, Vergesslich 7 %, Wochenendpause 4 %, Kuschler 49 %, Kuschler, dreimal 20 %, Nascher 100 %, Nachteule 4 %, Geschwister: fleißig 1 % |
| `child-splashy` | child | Schulkind 20 %, Berufstätig 22 %, Dreimal am Tag 18 %, Snack-Fan 3 %, Vergesslich 17 %, Wochenendpause 28 %, Spielkind 3 %, Streng 24 %, Nachteule 18 %, Geschwister: flink 3 %, Geschwister: neugierig 5 %, Geschwister: Wasserratte 79 %, Geschwister: fleißig 24 % |
| `teen-balanced` | teen | Schulkind 15 %, Berufstätig 12 %, Dreimal am Tag 12 %, Snack-Fan 4 %, Vergesslich 12 %, Wochenendpause 9 %, Kuschler, dreimal 5 %, Streng 13 %, Lässt alles durchgehen 18 %, Nachteule 13 %, Geschwister: flink 2 %, Geschwister: neugierig 4 %, Geschwister: Wasserratte 10 %, Geschwister: fleißig 7 % |
| `teen-wild` | teen | Schulkind 31 %, Berufstätig 23 %, Dreimal am Tag 19 %, Snack-Fan 2 %, Vergesslich 16 %, Wochenendpause 21 %, Spielkind 98 %, Kuschler, dreimal 1 %, Streng 37 %, Lässt alles durchgehen 79 %, Nachteule 26 %, Geschwister: flink 98 %, Geschwister: neugierig 5 %, Geschwister: fleißig 2 % |
| `teen-gentle` | teen | Schulkind 2 %, Wochenendpause 1 %, Kuschler 100 %, Kuschler, dreimal 94 %, Lässt alles durchgehen 2 %, Geschwister: neugierig 1 %, Geschwister: Wasserratte 1 %, Geschwister: fleißig 1 % |
| `teen-round` | teen | Schulkind 5 %, Berufstätig 6 %, Dreimal am Tag 11 %, Snack-Fan 94 %, Vergesslich 10 %, Wochenendpause 9 %, Nascher 100 %, Nachteule 5 % |
| `teen-explorer` | teen | Schulkind 28 %, Berufstätig 39 %, Dreimal am Tag 41 %, Vergesslich 40 %, Wochenendpause 40 %, Spielkind 1 %, Streng 36 %, Lässt alles durchgehen 1 %, Nachteule 38 %, Geschwister: neugierig 89 %, Geschwister: Wasserratte 2 %, Geschwister: fleißig 87 % |
| `teen-splashy` | teen | Schulkind 19 %, Berufstätig 20 %, Dreimal am Tag 17 %, Vergesslich 22 %, Wochenendpause 20 %, Spielkind 1 %, Streng 14 %, Nachteule 18 %, Geschwister: neugierig 1 %, Geschwister: Wasserratte 87 %, Geschwister: fleißig 3 % |
| `secret-star` | adult | Schulkind 5 %, Dreimal am Tag 1 %, Geschwister: flink 1 %, Geschwister: neugierig 4 %, Geschwister: Wasserratte 1 %, Geschwister: fleißig 1 % |
| `secret-heart` | adult | Kuschler 99 % |
| `secret-moon` | adult | Nachteule 25 % |
| `adult-playful` | adult | Schulkind 18 %, Berufstätig 21 %, Dreimal am Tag 13 %, Vergesslich 14 %, Wochenendpause 16 %, Spielkind 100 %, Streng 24 %, Lässt alles durchgehen 22 %, Nachteule 11 %, Geschwister: flink 93 %, Geschwister: neugierig 1 % |
| `adult-gourmand` | adult | Schulkind 22 %, Berufstätig 20 %, Dreimal am Tag 25 %, Snack-Fan 98 %, Vergesslich 27 %, Wochenendpause 20 %, Nascher 100 %, Streng 9 %, Nachteule 20 % |
| `adult-explorer` | adult | Schulkind 16 %, Berufstätig 16 %, Dreimal am Tag 13 %, Snack-Fan 1 %, Vergesslich 16 %, Wochenendpause 18 %, Streng 8 %, Nachteule 7 %, Geschwister: neugierig 83 % |
| `adult-swimmer` | adult | Schulkind 14 %, Berufstätig 14 %, Dreimal am Tag 13 %, Vergesslich 19 %, Wochenendpause 16 %, Streng 6 %, Nachteule 11 %, Geschwister: Wasserratte 82 % |
| `adult-acrobat` | adult | Schulkind 13 %, Berufstätig 21 %, Dreimal am Tag 19 %, Vergesslich 16 %, Wochenendpause 20 %, Streng 24 %, Lässt alles durchgehen 13 %, Nachteule 16 %, Geschwister: Wasserratte 1 %, Geschwister: fleißig 92 % |
| `adult-cuddly` | adult | Schulkind 3 %, Berufstätig 2 %, Dreimal am Tag 1 %, Kuschler 1 %, Kuschler, dreimal 100 %, Lässt alles durchgehen 17 %, Geschwister: flink 2 %, Geschwister: neugierig 2 %, Geschwister: Wasserratte 5 %, Geschwister: fleißig 2 % |
| `adult-dutiful` | adult | Schulkind 9 %, Berufstätig 5 %, Dreimal am Tag 15 %, Snack-Fan 1 %, Vergesslich 2 %, Wochenendpause 9 %, Streng 28 %, Nachteule 7 %, Geschwister: flink 4 %, Geschwister: neugierig 10 %, Geschwister: Wasserratte 11 %, Geschwister: fleißig 5 % |
| `adult-rascal` | adult | Vergesslich 1 %, Lässt alles durchgehen 28 % |
| `adult-balanced` | adult | Berufstätig 1 %, Vergesslich 4 %, Wochenendpause 1 %, Streng 1 %, Lässt alles durchgehen 20 %, Nachteule 3 % |

## Eigenart (M3.13, Zielwerte AX5)

Geschwister haben denselben Alltag wie das Schulkind und je einen anderen Liebling. Je Paar: Anteil der Startwerte, bei denen die Erwachsenenformen verschieden sind (Ziel: mindestens die Hälfte).

| Geschwister | verschieden |
| --- | --- |
| Geschwister: flink – Geschwister: neugierig | 98 % |
| Geschwister: flink – Geschwister: Wasserratte | 98 % |
| Geschwister: flink – Geschwister: fleißig | 98 % |
| Geschwister: neugierig – Geschwister: Wasserratte | 98 % |
| Geschwister: neugierig – Geschwister: fleißig | 98 % |
| Geschwister: Wasserratte – Geschwister: fleißig | 98 % |

Je Alltags- und Geschwisterprofil: die häufigste Form jeder Stufe (Ziel: höchstens 60 %) und der Anteil der Geheimformen (Ziel: unter 10 %).

| Profil | Kind | Jugend | Erwachsen | Geheimformen |
| --- | --- | --- | --- | --- |
| Schulkind | `child-lively` 65 % | `teen-wild` 31 % | `adult-gourmand` 22 % | 5 % |
| Berufstätig | `child-lively` 63 % | `teen-explorer` 39 % | `adult-playful` 21 % | 0 % |
| Dreimal am Tag | `child-lively` 64 % | `teen-explorer` 41 % | `adult-gourmand` 25 % | 1 % |
| Snack-Fan | `child-gentle` 78 % | `teen-round` 94 % | `adult-gourmand` 98 % | 0 % |
| Vergesslich | `child-lively` 59 % | `teen-explorer` 40 % | `adult-gourmand` 27 % | 0 % |
| Wochenendpause | `child-lively` 57 % | `teen-explorer` 40 % | `adult-gourmand` 20 % | 0 % |
| Geschwister: flink | `child-lively` 96 % | `teen-wild` 98 % | `adult-playful` 93 % | 1 % |
| Geschwister: neugierig | `child-lively` 90 % | `teen-explorer` 89 % | `adult-explorer` 83 % | 4 % |
| Geschwister: Wasserratte | `child-splashy` 79 % | `teen-splashy` 87 % | `adult-swimmer` 82 % | 1 % |
| Geschwister: fleißig | `child-lively` 67 % | `teen-explorer` 87 % | `adult-acrobat` 92 % | 1 % |

## Prüfung der Bots

Abgelehnte Handgriffe aller Bots zusammen (meist beginnt zwischen zwei Handgriffen die Schlafenszeit): `give-in: asleep` 1×, `meal: dead` 1×, `meal: sick` 1011×, `play: dead` 2×, `praise: asleep` 39×, `praise: dead` 1×, `scold: asleep` 2×, `snack: sick` 531×, `stroke: asleep` 5×, `stroke: dead` 1×, `toy: asleep` 7×, `toy: dead` 1×, `wash: asleep` 5×, `wash: dead` 1×.
