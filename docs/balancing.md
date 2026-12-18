# Balancing – Lebenslauf-Simulator

Erzeugt mit `npm run lifesim` (M1.11). **Nicht von Hand ändern** – nach jeder Änderung an `src/core/balance.ts` oder an den Regeln neu erzeugen und den Unterschied ansehen.

Regelversion 13 · 100 Startwerte je Profil · jedes Leben beginnt an einem Montag im Januar (UTC+1) mit dem ersten Besuch.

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
| Schulkind | 53,0 (51,5–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Berufstätig | 53,0 (50,0–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,1 | 96 % |
| Dreimal am Tag | 52,3 (51,5–53,0) | 52,3 | 100 | 0 | 0 | 0 | 0,5 | 0,0 | 0 % |
| Snack-Fan | 53,0 (51,5–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 3,0 | 100 % |
| Vergesslich | 37,0 (17,0–38,5) | 37,0 | 98 | 2 | 0 | 0 | 31,0 | 2,2 | 0 % |
| Wochenendpause | 53,0 (53,0–53,1) | 73,0 | 100 | 0 | 0 | 0 | 0,0 | 0,1 | 65 % |
| Spielkind | 53,0 (53,0–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 0 % |
| Kuschler | 53,0 (53,0–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Kuschler, dreimal | 48,5 (42,5–53,0) | 48,5 | 100 | 0 | 0 | 0 | 3,0 | 0,0 | 0 % |
| Nascher | 50,0 (48,0–52,0) | 50,0 | 100 | 0 | 0 | 0 | 0,0 | 26,5 | 0 % |
| Streng | 50,0 (43,5–53,0) | 50,0 | 100 | 0 | 0 | 0 | 2,0 | 0,0 | 0 % |
| Lässt alles durchgehen | 32,0 (32,0–32,0) | 32,0 | 100 | 0 | 0 | 0 | 33,0 | 0,0 | 0 % |
| Nachteule | 38,0 (38,0–38,0) | 38,0 | 100 | 0 | 0 | 0 | 46,0 | 7,5 | 0 % |
| Geschwister: flink | 53,0 (51,5–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Geschwister: neugierig | 53,0 (51,5–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Geschwister: Wasserratte | 53,0 (51,5–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Geschwister: fleißig | 53,0 (51,5–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |

## Pflegefehler nach Art (Mittel je Leben)

| Profil | Hunger | Laune | Häufchen | Licht |
| --- | --- | --- | --- | --- |
| Schulkind | 0,0 | 0,0 | 0,0 | 0,0 |
| Berufstätig | 0,0 | 0,0 | 0,0 | 0,0 |
| Dreimal am Tag | 0,0 | 0,0 | 0,0 | 0,5 |
| Snack-Fan | 0,0 | 0,0 | 0,0 | 0,2 |
| Vergesslich | 10,1 | 8,0 | 0,0 | 12,4 |
| Wochenendpause | 0,0 | 0,0 | 0,0 | 0,0 |
| Spielkind | 0,0 | 0,0 | 0,0 | 0,0 |
| Kuschler | 0,0 | 0,0 | 0,0 | 0,0 |
| Kuschler, dreimal | 0,0 | 3,0 | 0,0 | 0,4 |
| Nascher | 0,0 | 0,0 | 0,0 | 0,0 |
| Streng | 0,0 | 1,8 | 0,0 | 0,5 |
| Lässt alles durchgehen | 0,0 | 32,2 | 0,0 | 0,5 |
| Nachteule | 29,7 | 5,4 | 0,0 | 10,7 |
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
|  | Jugend | 2931 | 4,4 | 2,2 | 0 % |  |
|  | Erwachsen | 18171 | 4,0 | 2,1 | 0 % |  |
|  | Senior | 2510 | 4,0 | 2,1 | 0 % |  |
|  | alle | 25076 | 4,1 | 2,1 | 0 % | 5 % |
| Berufstätig | Baby | 203 | 9,3 | 2,0 | 0 % |  |
|  | Kind | 743 | 5,8 | 2,1 | 0 % |  |
|  | Jugend | 1862 | 5,5 | 2,2 | 0 % |  |
|  | Erwachsen | 13502 | 4,8 | 2,0 | 0 % |  |
|  | Senior | 1784 | 4,9 | 2,0 | 0 % |  |
|  | alle | 18094 | 5,0 | 2,0 | 0 % | 14 % |
| Dreimal am Tag | Baby | 149 | 8,7 | 2,0 | 0 % |  |
|  | Kind | 744 | 5,9 | 2,0 | 0 % |  |
|  | Jugend | 2109 | 5,4 | 1,9 | 0 % |  |
|  | Erwachsen | 10869 | 5,2 | 1,9 | 0 % |  |
|  | Senior | 1502 | 5,2 | 1,9 | 0 % |  |
|  | alle | 15373 | 5,3 | 1,9 | 0 % | 2 % |
| Snack-Fan | Baby | 246 | 7,5 | 2,3 | 0 % |  |
|  | Kind | 1040 | 4,6 | 2,1 | 0 % |  |
|  | Jugend | 2812 | 4,1 | 2,0 | 0 % |  |
|  | Erwachsen | 14701 | 3,9 | 2,0 | 0 % |  |
|  | Senior | 1987 | 3,9 | 2,0 | 0 % |  |
|  | alle | 20786 | 4,0 | 2,0 | 0 % | 1 % |
| Vergesslich | Baby | 101 | 8,2 | 1,8 | 0 % |  |
|  | Kind | 504 | 6,5 | 2,0 | 0 % |  |
|  | Jugend | 1377 | 6,0 | 1,8 | 0 % |  |
|  | Erwachsen | 4243 | 5,8 | 1,8 | 0 % |  |
|  | Senior | 1023 | 5,8 | 1,8 | 0 % |  |
|  | alle | 7248 | 5,9 | 1,8 | 0 % | 3 % |
| Wochenendpause | Baby | 206 | 9,2 | 2,0 | 0 % |  |
|  | Kind | 756 | 5,6 | 2,1 | 0 % |  |
|  | Jugend | 1753 | 5,6 | 2,2 | 0 % |  |
|  | Erwachsen | 13723 | 4,8 | 1,9 | 0 % |  |
|  | Senior | 1886 | 4,7 | 1,9 | 0 % |  |
|  | alle | 18324 | 4,9 | 1,9 | 0 % | 17 % |
| Spielkind | Baby | 454 | 7,3 | 2,2 | 0 % |  |
|  | Kind | 1503 | 4,3 | 2,2 | 0 % |  |
|  | Jugend | 4286 | 3,9 | 2,2 | 0 % |  |
|  | Erwachsen | 23247 | 3,8 | 2,1 | 0 % |  |
|  | Senior | 3153 | 3,8 | 2,2 | 0 % |  |
|  | alle | 32643 | 3,8 | 2,1 | 0 % | 2 % |
| Kuschler | Baby | 251 | 5,3 | 2,0 | 0 % |  |
|  | Kind | 1207 | 3,4 | 2,0 | 0 % |  |
|  | Jugend | 2789 | 3,3 | 2,0 | 0 % |  |
|  | Erwachsen | 14808 | 3,2 | 1,9 | 0 % |  |
|  | Senior | 1994 | 3,2 | 1,9 | 0 % |  |
|  | alle | 21049 | 3,2 | 1,9 | 0 % | 0 % |
| Kuschler, dreimal | Baby | 152 | 5,1 | 2,0 | 0 % |  |
|  | Kind | 750 | 4,1 | 1,8 | 0 % |  |
|  | Jugend | 2097 | 3,9 | 1,9 | 0 % |  |
|  | Erwachsen | 9628 | 3,7 | 1,9 | 0 % |  |
|  | Senior | 1506 | 3,7 | 1,9 | 0 % |  |
|  | alle | 14133 | 3,8 | 1,9 | 0 % | 2 % |
| Nascher | Baby | 261 | 6,5 | 1,6 | 0 % |  |
|  | Kind | 1186 | 3,7 | 1,2 | 0 % |  |
|  | Jugend | 2800 | 3,3 | 1,2 | 0 % |  |
|  | Erwachsen | 13644 | 3,2 | 1,2 | 0 % |  |
|  | Senior | 2008 | 3,1 | 1,1 | 0 % |  |
|  | alle | 19899 | 3,3 | 1,2 | 0 % | 1 % |
| Streng | Baby | 153 | 7,1 | 1,7 | 0 % |  |
|  | Kind | 758 | 5,4 | 1,8 | 0 % |  |
|  | Jugend | 2105 | 5,1 | 1,8 | 0 % |  |
|  | Erwachsen | 10075 | 5,0 | 1,8 | 0 % |  |
|  | Senior | 1504 | 5,0 | 1,8 | 0 % |  |
|  | alle | 14595 | 5,0 | 1,8 | 0 % | 2 % |
| Lässt alles durchgehen | Baby | 144 | 5,0 | 2,1 | 0 % |  |
|  | Kind | 748 | 4,0 | 2,0 | 0 % |  |
|  | Jugend | 2092 | 3,8 | 1,8 | 0 % |  |
|  | Erwachsen | 4818 | 3,6 | 1,8 | 0 % |  |
|  | Senior | 1494 | 3,6 | 1,8 | 0 % |  |
|  | alle | 9296 | 3,7 | 1,8 | 0 % | 3 % |
| Nachteule | Baby | 60 | 9,4 | 2,7 | 0 % |  |
|  | Kind | 589 | 5,3 | 2,5 | 1 % |  |
|  | Jugend | 1743 | 5,0 | 2,3 | 2 % |  |
|  | Erwachsen | 7112 | 4,3 | 2,2 | 3 % |  |
|  | Senior | 1619 | 4,3 | 2,2 | 3 % |  |
|  | alle | 11123 | 4,5 | 2,2 | 3 % | 27 % |
| Geschwister: flink | Baby | 282 | 7,7 | 2,2 | 0 % |  |
|  | Kind | 1158 | 4,7 | 2,0 | 0 % |  |
|  | Jugend | 2949 | 4,4 | 2,2 | 0 % |  |
|  | Erwachsen | 18131 | 4,0 | 2,0 | 0 % |  |
|  | Senior | 2494 | 4,0 | 2,0 | 0 % |  |
|  | alle | 25014 | 4,1 | 2,1 | 0 % | 5 % |
| Geschwister: neugierig | Baby | 283 | 7,8 | 2,1 | 0 % |  |
|  | Kind | 1154 | 5,0 | 2,1 | 0 % |  |
|  | Jugend | 2933 | 4,7 | 2,2 | 0 % |  |
|  | Erwachsen | 18144 | 4,3 | 2,1 | 0 % |  |
|  | Senior | 2489 | 4,3 | 2,1 | 0 % |  |
|  | alle | 25003 | 4,4 | 2,1 | 0 % | 5 % |
| Geschwister: Wasserratte | Baby | 294 | 7,9 | 2,0 | 0 % |  |
|  | Kind | 1164 | 4,9 | 2,1 | 0 % |  |
|  | Jugend | 2945 | 4,7 | 2,2 | 0 % |  |
|  | Erwachsen | 18165 | 4,3 | 2,1 | 0 % |  |
|  | Senior | 2499 | 4,3 | 2,1 | 0 % |  |
|  | alle | 25067 | 4,4 | 2,1 | 0 % | 5 % |
| Geschwister: fleißig | Baby | 286 | 7,6 | 2,1 | 0 % |  |
|  | Kind | 1167 | 4,2 | 2,1 | 0 % |  |
|  | Jugend | 2948 | 3,9 | 2,2 | 0 % |  |
|  | Erwachsen | 18188 | 3,6 | 2,0 | 0 % |  |
|  | Senior | 2502 | 3,5 | 2,0 | 0 % |  |
|  | alle | 25091 | 3,7 | 2,1 | 0 % | 5 % |

## Gewicht

Gemessen beim Ankommen, bei wachen Besuchen nach dem Schlüpfen, in Prozent vom Normalgewicht der Stufe (M2.18). Je Stufe das Mittel, dahinter der Anteil der Besuche, bei denen Mochipo rundlich (r) oder leicht (l) war.

| Profil | Baby | Kind | Jugend | Erwachsen | Senior |
| --- | --- | --- | --- | --- | --- |
| Schulkind | 99 % · r 1 % · l 0 % | 106 % · r 6 % · l 0 % | 109 % · r 10 % · l 0 % | 109 % · r 12 % · l 0 % | 110 % · r 12 % · l 0 % |
| Berufstätig | 96 % · r 0 % · l 0 % | 104 % · r 4 % · l 0 % | 106 % · r 8 % · l 0 % | 109 % · r 12 % · l 0 % | 108 % · r 12 % · l 0 % |
| Dreimal am Tag | 96 % · r 0 % · l 0 % | 103 % · r 5 % · l 0 % | 109 % · r 12 % · l 0 % | 110 % · r 15 % · l 0 % | 111 % · r 16 % · l 0 % |
| Snack-Fan | 122 % · r 30 % · l 0 % | 166 % · r 95 % · l 0 % | 196 % · r 100 % · l 0 % | 205 % · r 100 % · l 0 % | 207 % · r 100 % · l 0 % |
| Vergesslich | 96 % · r 0 % · l 8 % | 89 % · r 2 % · l 33 % | 93 % · r 4 % · l 29 % | 94 % · r 4 % · l 27 % | 97 % · r 5 % · l 21 % |
| Wochenendpause | 96 % · r 0 % · l 0 % | 105 % · r 5 % · l 0 % | 106 % · r 8 % · l 0 % | 108 % · r 11 % · l 0 % | 108 % · r 11 % · l 0 % |
| Spielkind | 100 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % |
| Kuschler | 103 % · r 1 % · l 0 % | 119 % · r 12 % · l 0 % | 124 % · r 28 % · l 0 % | 124 % · r 25 % · l 0 % | 124 % · r 25 % · l 0 % |
| Kuschler, dreimal | 98 % · r 0 % · l 0 % | 104 % · r 0 % · l 0 % | 114 % · r 5 % · l 0 % | 119 % · r 11 % · l 0 % | 118 % · r 9 % · l 0 % |
| Nascher | 141 % · r 60 % · l 0 % | 225 % · r 100 % · l 0 % | 237 % · r 100 % · l 0 % | 237 % · r 100 % · l 0 % | 237 % · r 100 % · l 0 % |
| Streng | 92 % · r 0 % · l 0 % | 99 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % |
| Lässt alles durchgehen | 94 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 106 % · r 0 % · l 0 % | 108 % · r 0 % · l 0 % | 108 % · r 0 % · l 0 % |
| Nachteule | 70 % · r 0 % · l 93 % | 72 % · r 0 % · l 85 % | 67 % · r 0 % · l 87 % | 74 % · r 0 % · l 68 % | 74 % · r 0 % · l 64 % |
| Geschwister: flink | 98 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % |
| Geschwister: neugierig | 98 % · r 0 % · l 0 % | 104 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % |
| Geschwister: Wasserratte | 98 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % |
| Geschwister: fleißig | 98 % · r 0 % · l 0 % | 104 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % |

## Erziehung (M3.22)

Median der Erziehung beim Ankommen: angeboren, an gelebten Tagen (Ende der Jugend ist Tag 11), beim letzten Besuch in der Jugend. Dahinter, wann sie zum ersten Mal voll war (Median der Leben, die es schaffen, und ihr Anteil), und woher sie kam: je Leben im Mittel, wie oft jeder Faktor zählte. Ziel (BG): Wer pflegt, erreicht 100 % frühestens gegen Ende der Jugend; frech wird man vor allem durch Nachgeben.

| Profil | Start | Tag 2 | Tag 5 | Tag 8 | Tag 11 | Tag 20 | Ende Jugend | voll ab Tag | Nein | Loben | Bett | Kunststück | Trost | Mahlzeit | Nachgeben |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Schulkind | 30 % | 46 % | 71 % | 99 % | 100 % | 100 % | 100 % | 7,7 · 100 % | 35,0 | 93,2 | 52,8 | 31,9 | 31,7 | 44,9 | 8,9 |
| Berufstätig | 30 % | 41 % | 57 % | 73 % | 88 % | 100 % | 88 % | 12,6 · 100 % | 10,9 | 74,9 | 48,9 | 30,7 | 29,2 | 45,5 | 2,7 |
| Dreimal am Tag | 30 % | 39 % | 59 % | 78 % | 95 % | 100 % | 95 % | 11,5 · 100 % | 8,0 | 65,7 | 48,8 | 29,7 | 26,4 | 42,8 | 1,9 |
| Snack-Fan | 30 % | 39 % | 54 % | 72 % | 89 % | 100 % | 89 % | 13,0 · 100 % | 18,8 | 50,6 | 50,1 | 20,2 | 17,8 | 20,6 | 4,8 |
| Vergesslich | 30 % | 35 % | 43 % | 51 % | 61 % | 94 % | 61 % | 21,8 · 94 % | 3,9 | 23,7 | 22,4 | 16,1 | 15,4 | 26,4 | 3,5 |
| Wochenendpause | 30 % | 44 % | 62 % | 77 % | 92 % | 100 % | 92 % | 12,3 · 100 % | 10,4 | 75,2 | 58,1 | 30,0 | 29,5 | 45,1 | 2,5 |
| Spielkind | 30 % | 50 % | 77 % | 100 % | 100 % | 100 % | 100 % | 7,0 · 100 % | 53,5 | 121,3 | 53,0 | 30,1 | 0,0 | 52,0 | 13,5 |
| Kuschler | 30 % | 37 % | 51 % | 64 % | 76 % | 100 % | 76 % | 17,5 · 100 % | 21,9 | 17,3 | 52,6 | 0,0 | 0,0 | 46,4 | 6,0 |
| Kuschler, dreimal | 30 % | 32 % | 40 % | 49 % | 57 % | 81 % | 56 % | 27,0 · 100 % | 8,1 | 6,4 | 44,3 | 0,0 | 0,0 | 42,5 | 1,9 |
| Nascher | 30 % | 38 % | 53 % | 66 % | 78 % | 100 % | 78 % | 17,1 · 100 % | 19,3 | 33,4 | 49,7 | 0,0 | 0,0 | 4,6 | 5,1 |
| Streng | 30 % | 38 % | 62 % | 80 % | 100 % | 100 % | 99 % | 11,0 · 100 % | 8,7 | 69,5 | 46,4 | 27,9 | 0,0 | 50,1 | 0,0 |
| Lässt alles durchgehen | 30 % | 28 % | 26 % | 24 % | 23 % | 15 % | 23 % | nie | 0,0 | 0,0 | 28,1 | 0,0 | 0,0 | 22,9 | 11,3 |
| Nachteule | 30 % | 37 % | 55 % | 68 % | 83 % | 100 % | 83 % | 13,6 · 100 % | 15,1 | 46,5 | 0,0 | 18,9 | 18,2 | 33,2 | 3,8 |
| Geschwister: flink | 30 % | 46 % | 71 % | 97 % | 100 % | 100 % | 100 % | 8,4 · 100 % | 34,5 | 91,1 | 52,8 | 26,2 | 31,7 | 46,8 | 8,6 |
| Geschwister: neugierig | 30 % | 45 % | 72 % | 100 % | 100 % | 100 % | 100 % | 7,5 · 100 % | 34,5 | 109,2 | 52,9 | 25,6 | 37,4 | 47,0 | 8,3 |
| Geschwister: Wasserratte | 30 % | 49 % | 75 % | 100 % | 100 % | 100 % | 100 % | 7,4 · 100 % | 34,2 | 109,5 | 52,8 | 25,2 | 37,6 | 47,2 | 9,0 |
| Geschwister: fleißig | 30 % | 43 % | 65 % | 92 % | 100 % | 100 % | 100 % | 9,0 · 100 % | 34,8 | 71,3 | 52,9 | 50,8 | 22,7 | 47,3 | 8,3 |

## Formen

Jede Form des Katalogs nach dem Ei mit den Profilen, die sie erreichen, und dem Anteil ihrer Leben. Prüfpunkt P1 verlangt, dass jede Form von mindestens einem Bot erreicht wird.

Alle 23 Formen nach dem Ei werden erreicht.

| Form | Stufe | erreicht von |
| --- | --- | --- |
| `baby` | baby | Schulkind 100 %, Berufstätig 100 %, Dreimal am Tag 100 %, Snack-Fan 100 %, Vergesslich 100 %, Wochenendpause 100 %, Spielkind 100 %, Kuschler 100 %, Kuschler, dreimal 100 %, Nascher 100 %, Streng 100 %, Lässt alles durchgehen 100 %, Nachteule 100 %, Geschwister: flink 100 %, Geschwister: neugierig 100 %, Geschwister: Wasserratte 100 %, Geschwister: fleißig 100 % |
| `child-balanced` | child | Schulkind 12 %, Berufstätig 11 %, Dreimal am Tag 7 %, Snack-Fan 2 %, Vergesslich 18 %, Wochenendpause 9 %, Kuschler 24 %, Kuschler, dreimal 26 %, Streng 9 %, Lässt alles durchgehen 23 %, Nachteule 18 %, Geschwister: flink 3 %, Geschwister: neugierig 6 %, Geschwister: Wasserratte 7 %, Geschwister: fleißig 8 % |
| `child-lively` | child | Schulkind 55 %, Berufstätig 54 %, Dreimal am Tag 60 %, Snack-Fan 1 %, Vergesslich 49 %, Wochenendpause 51 %, Spielkind 97 %, Kuschler 22 %, Kuschler, dreimal 37 %, Streng 67 %, Lässt alles durchgehen 77 %, Nachteule 56 %, Geschwister: flink 92 %, Geschwister: neugierig 84 %, Geschwister: Wasserratte 11 %, Geschwister: fleißig 60 % |
| `child-gentle` | child | Schulkind 14 %, Berufstätig 16 %, Dreimal am Tag 17 %, Snack-Fan 97 %, Vergesslich 17 %, Wochenendpause 15 %, Kuschler 54 %, Kuschler, dreimal 37 %, Nascher 100 %, Nachteule 8 %, Geschwister: flink 2 %, Geschwister: neugierig 5 %, Geschwister: Wasserratte 7 %, Geschwister: fleißig 9 % |
| `child-splashy` | child | Schulkind 19 %, Berufstätig 19 %, Dreimal am Tag 16 %, Vergesslich 16 %, Wochenendpause 25 %, Spielkind 3 %, Streng 24 %, Nachteule 18 %, Geschwister: flink 3 %, Geschwister: neugierig 5 %, Geschwister: Wasserratte 75 %, Geschwister: fleißig 23 % |
| `teen-balanced` | teen | Schulkind 15 %, Berufstätig 5 %, Dreimal am Tag 8 %, Vergesslich 8 %, Wochenendpause 10 %, Kuschler 8 %, Kuschler, dreimal 16 %, Streng 13 %, Lässt alles durchgehen 18 %, Nachteule 9 %, Geschwister: flink 2 %, Geschwister: neugierig 6 %, Geschwister: Wasserratte 9 %, Geschwister: fleißig 9 % |
| `teen-wild` | teen | Schulkind 28 %, Berufstätig 22 %, Dreimal am Tag 16 %, Vergesslich 13 %, Wochenendpause 20 %, Spielkind 98 %, Kuschler, dreimal 2 %, Streng 37 %, Lässt alles durchgehen 79 %, Nachteule 25 %, Geschwister: flink 97 %, Geschwister: neugierig 4 %, Geschwister: fleißig 2 % |
| `teen-gentle` | teen | Wochenendpause 1 %, Kuschler 86 %, Kuschler, dreimal 72 %, Lässt alles durchgehen 2 %, Geschwister: neugierig 1 %, Geschwister: Wasserratte 1 % |
| `teen-round` | teen | Schulkind 13 %, Berufstätig 19 %, Dreimal am Tag 20 %, Snack-Fan 100 %, Vergesslich 20 %, Wochenendpause 14 %, Kuschler 6 %, Kuschler, dreimal 10 %, Nascher 100 %, Nachteule 16 %, Geschwister: flink 1 %, Geschwister: Wasserratte 1 %, Geschwister: fleißig 1 % |
| `teen-explorer` | teen | Schulkind 26 %, Berufstätig 35 %, Dreimal am Tag 40 %, Vergesslich 39 %, Wochenendpause 36 %, Spielkind 1 %, Streng 36 %, Lässt alles durchgehen 1 %, Nachteule 34 %, Geschwister: neugierig 88 %, Geschwister: Wasserratte 2 %, Geschwister: fleißig 86 % |
| `teen-splashy` | teen | Schulkind 18 %, Berufstätig 19 %, Dreimal am Tag 16 %, Vergesslich 20 %, Wochenendpause 19 %, Spielkind 1 %, Streng 14 %, Nachteule 16 %, Geschwister: neugierig 1 %, Geschwister: Wasserratte 87 %, Geschwister: fleißig 2 % |
| `secret-star` | adult | Schulkind 1 %, Geschwister: neugierig 1 % |
| `secret-heart` | adult | Kuschler 89 % |
| `secret-moon` | adult | Nachteule 23 % |
| `adult-playful` | adult | Schulkind 19 %, Berufstätig 23 %, Dreimal am Tag 16 %, Vergesslich 12 %, Wochenendpause 21 %, Spielkind 100 %, Streng 27 %, Lässt alles durchgehen 22 %, Nachteule 16 %, Geschwister: flink 99 %, Geschwister: Wasserratte 2 % |
| `adult-gourmand` | adult | Schulkind 15 %, Berufstätig 16 %, Dreimal am Tag 21 %, Snack-Fan 100 %, Vergesslich 19 %, Wochenendpause 17 %, Kuschler 2 %, Kuschler, dreimal 3 %, Nascher 100 %, Nachteule 9 %, Geschwister: flink 1 % |
| `adult-explorer` | adult | Schulkind 16 %, Berufstätig 16 %, Dreimal am Tag 14 %, Vergesslich 18 %, Wochenendpause 17 %, Streng 11 %, Nachteule 14 %, Geschwister: neugierig 96 % |
| `adult-swimmer` | adult | Schulkind 18 %, Berufstätig 18 %, Dreimal am Tag 17 %, Vergesslich 23 %, Wochenendpause 19 %, Streng 15 %, Nachteule 11 %, Geschwister: Wasserratte 93 % |
| `adult-acrobat` | adult | Schulkind 16 %, Berufstätig 20 %, Dreimal am Tag 27 %, Vergesslich 20 %, Wochenendpause 19 %, Streng 30 %, Lässt alles durchgehen 13 %, Nachteule 17 %, Geschwister: fleißig 99 % |
| `adult-cuddly` | adult | Schulkind 2 %, Kuschler 5 %, Kuschler, dreimal 89 %, Lässt alles durchgehen 17 % |
| `adult-dutiful` | adult | Schulkind 13 %, Berufstätig 7 %, Dreimal am Tag 4 %, Vergesslich 4 %, Wochenendpause 5 %, Kuschler 2 %, Streng 16 %, Nachteule 6 %, Geschwister: neugierig 3 %, Geschwister: Wasserratte 5 %, Geschwister: fleißig 1 % |
| `adult-rascal` | adult | Lässt alles durchgehen 28 % |
| `adult-balanced` | adult | Dreimal am Tag 1 %, Vergesslich 4 %, Wochenendpause 2 %, Kuschler 2 %, Kuschler, dreimal 8 %, Streng 1 %, Lässt alles durchgehen 20 %, Nachteule 4 % |

## Eigenart (M3.13, Zielwerte AX5)

Geschwister haben denselben Alltag wie das Schulkind und je einen anderen Liebling. Je Paar: Anteil der Startwerte, bei denen die Erwachsenenformen verschieden sind (Ziel: mindestens die Hälfte).

| Geschwister | verschieden |
| --- | --- |
| Geschwister: flink – Geschwister: neugierig | 100 % |
| Geschwister: flink – Geschwister: Wasserratte | 98 % |
| Geschwister: flink – Geschwister: fleißig | 100 % |
| Geschwister: neugierig – Geschwister: Wasserratte | 100 % |
| Geschwister: neugierig – Geschwister: fleißig | 100 % |
| Geschwister: Wasserratte – Geschwister: fleißig | 100 % |

Je Alltags- und Geschwisterprofil: die häufigste Form jeder Stufe (Ziel: höchstens 60 %) und der Anteil der Geheimformen (Ziel: unter 10 %).

| Profil | Kind | Jugend | Erwachsen | Geheimformen |
| --- | --- | --- | --- | --- |
| Schulkind | `child-lively` 55 % | `teen-wild` 28 % | `adult-playful` 19 % | 1 % |
| Berufstätig | `child-lively` 54 % | `teen-explorer` 35 % | `adult-playful` 23 % | 0 % |
| Dreimal am Tag | `child-lively` 60 % | `teen-explorer` 40 % | `adult-acrobat` 27 % | 0 % |
| Snack-Fan | `child-gentle` 97 % | `teen-round` 100 % | `adult-gourmand` 100 % | 0 % |
| Vergesslich | `child-lively` 49 % | `teen-explorer` 39 % | `adult-swimmer` 23 % | 0 % |
| Wochenendpause | `child-lively` 51 % | `teen-explorer` 36 % | `adult-playful` 21 % | 0 % |
| Geschwister: flink | `child-lively` 92 % | `teen-wild` 97 % | `adult-playful` 99 % | 0 % |
| Geschwister: neugierig | `child-lively` 84 % | `teen-explorer` 88 % | `adult-explorer` 96 % | 1 % |
| Geschwister: Wasserratte | `child-splashy` 75 % | `teen-splashy` 87 % | `adult-swimmer` 93 % | 0 % |
| Geschwister: fleißig | `child-lively` 60 % | `teen-explorer` 86 % | `adult-acrobat` 99 % | 0 % |

## Prüfung der Bots

Abgelehnte Handgriffe aller Bots zusammen (meist beginnt zwischen zwei Handgriffen die Schlafenszeit): `give-in: asleep` 1×, `meal: dead` 1×, `meal: sick` 884×, `praise: asleep` 48×, `praise: dead` 3×, `scold: asleep` 2×, `snack: sick` 485×, `stroke: asleep` 5×, `stroke: dead` 3×, `toy: asleep` 7×, `toy: dead` 2×, `wash: asleep` 5×.
