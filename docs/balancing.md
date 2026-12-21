# Balancing – Lebenslauf-Simulator

Erzeugt mit `npm run lifesim` (M1.11). **Nicht von Hand ändern** – nach jeder Änderung an `src/core/balance.ts` oder an den Regeln neu erzeugen und den Unterschied ansehen.

Regelversion 16 · 100 Startwerte je Profil · jedes Leben beginnt an einem Montag im Januar (UTC+1) mit dem ersten Besuch.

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
| Schulkind | 44,0 (44,0–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Berufstätig | 44,0 (41,0–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 93 % |
| Dreimal am Tag | 43,3 (42,5–44,0) | 43,3 | 100 | 0 | 0 | 0 | 0,5 | 0,0 | 0 % |
| Snack-Fan | 44,0 (42,5–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 2,3 | 100 % |
| Vergesslich | 26,0 (10,2–29,0) | 26,0 | 98 | 2 | 0 | 0 | 23,0 | 1,8 | 0 % |
| Wochenendpause | 44,0 (44,0–44,1) | 60,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 59 % |
| Spielkind | 44,0 (44,0–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 0 % |
| Kuschler | 44,0 (44,0–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Kuschler, dreimal | 38,5 (33,0–44,0) | 38,5 | 100 | 0 | 0 | 0 | 3,0 | 0,0 | 0 % |
| Nascher | 40,0 (39,0–42,0) | 40,0 | 100 | 0 | 0 | 0 | 0,0 | 21,1 | 0 % |
| Streng | 41,0 (37,0–44,0) | 41,0 | 100 | 0 | 0 | 0 | 2,0 | 0,0 | 0 % |
| Lässt alles durchgehen | 23,0 (23,0–23,0) | 23,0 | 100 | 0 | 0 | 0 | 24,0 | 0,0 | 0 % |
| Nachteule | 27,0 (27,0–27,0) | 27,0 | 100 | 0 | 0 | 0 | 35,0 | 5,0 | 0 % |
| Geschwister: flink | 44,0 (42,5–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Geschwister: neugierig | 44,0 (44,0–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Geschwister: Wasserratte | 44,0 (44,0–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Geschwister: fleißig | 44,0 (42,5–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |

## Pflegefehler nach Art (Mittel je Leben)

| Profil | Hunger | Laune | Häufchen | Licht |
| --- | --- | --- | --- | --- |
| Schulkind | 0,0 | 0,0 | 0,0 | 0,0 |
| Berufstätig | 0,0 | 0,0 | 0,0 | 0,0 |
| Dreimal am Tag | 0,0 | 0,0 | 0,0 | 0,5 |
| Snack-Fan | 0,0 | 0,0 | 0,0 | 0,2 |
| Vergesslich | 7,7 | 6,2 | 0,0 | 9,2 |
| Wochenendpause | 0,0 | 0,0 | 0,0 | 0,0 |
| Spielkind | 0,0 | 0,0 | 0,0 | 0,0 |
| Kuschler | 0,0 | 0,0 | 0,0 | 0,0 |
| Kuschler, dreimal | 0,0 | 2,8 | 0,0 | 0,4 |
| Nascher | 0,0 | 0,0 | 0,0 | 0,0 |
| Streng | 0,0 | 1,4 | 0,0 | 0,5 |
| Lässt alles durchgehen | 0,0 | 23,2 | 0,0 | 0,5 |
| Nachteule | 20,1 | 5,5 | 0,0 | 9,6 |
| Geschwister: flink | 0,0 | 0,0 | 0,0 | 0,0 |
| Geschwister: neugierig | 0,0 | 0,0 | 0,0 | 0,0 |
| Geschwister: Wasserratte | 0,0 | 0,0 | 0,0 | 0,0 |
| Geschwister: fleißig | 0,0 | 0,0 | 0,0 | 0,0 |

## Etwas zu tun? Handgriffe je Besuch

Gezählt werden wache Besuche nach dem Schlüpfen. Ein Handgriff ist angenommene Pflege außer Streicheln (das geht immer). „Beschäftigt“: Minuten vom Ankommen bis zum letzten Handgriff. „Leer“: wache Besuche ohne einen einzigen Handgriff. „Schlafend angetroffen“: Anteil aller Besuche nach dem Schlüpfen, bei denen Mochipo schlief – sie zählen in den übrigen Spalten nicht mit, dort gibt es außer dem Licht nichts zu tun.

| Profil | Stufe | Besuche | Handgriffe je Besuch | beschäftigt, Minuten | leer | schlafend angetroffen |
| --- | --- | --- | --- | --- | --- | --- |
| Schulkind | Baby | 281 | 7,7 | 1,9 | 0 % |  |
|  | Kind | 1176 | 4,7 | 1,8 | 0 % |  |
|  | Jugend | 2932 | 4,5 | 1,9 | 0 % |  |
|  | Erwachsen | 13778 | 4,1 | 1,9 | 0 % |  |
|  | Senior | 2467 | 4,1 | 1,9 | 0 % |  |
|  | alle | 20634 | 4,2 | 1,9 | 0 % | 6 % |
| Berufstätig | Baby | 203 | 9,3 | 2,0 | 0 % |  |
|  | Kind | 748 | 5,7 | 1,6 | 0 % |  |
|  | Jugend | 1849 | 5,5 | 1,8 | 0 % |  |
|  | Erwachsen | 10217 | 4,9 | 1,8 | 0 % |  |
|  | Senior | 1866 | 4,8 | 1,8 | 0 % |  |
|  | alle | 14883 | 5,1 | 1,8 | 0 % | 15 % |
| Dreimal am Tag | Baby | 149 | 8,7 | 1,7 | 0 % |  |
|  | Kind | 734 | 5,9 | 1,7 | 0 % |  |
|  | Jugend | 2105 | 5,5 | 1,8 | 0 % |  |
|  | Erwachsen | 8180 | 5,3 | 1,8 | 0 % |  |
|  | Senior | 1498 | 5,3 | 1,8 | 0 % |  |
|  | alle | 12666 | 5,4 | 1,8 | 0 % | 2 % |
| Snack-Fan | Baby | 247 | 7,4 | 2,2 | 0 % |  |
|  | Kind | 1042 | 4,6 | 2,0 | 0 % |  |
|  | Jugend | 2812 | 4,1 | 2,0 | 0 % |  |
|  | Erwachsen | 11096 | 4,0 | 2,0 | 0 % |  |
|  | Senior | 1994 | 3,9 | 2,0 | 0 % |  |
|  | alle | 17191 | 4,1 | 2,0 | 0 % | 1 % |
| Vergesslich | Baby | 101 | 8,2 | 1,7 | 0 % |  |
|  | Kind | 507 | 6,4 | 1,7 | 0 % |  |
|  | Jugend | 1349 | 6,2 | 1,8 | 0 % |  |
|  | Erwachsen | 2075 | 5,9 | 1,8 | 0 % |  |
|  | Senior | 988 | 5,9 | 1,7 | 0 % |  |
|  | alle | 5020 | 6,1 | 1,8 | 0 % | 4 % |
| Wochenendpause | Baby | 206 | 9,2 | 1,9 | 0 % |  |
|  | Kind | 757 | 5,6 | 1,6 | 0 % |  |
|  | Jugend | 1766 | 5,6 | 1,8 | 0 % |  |
|  | Erwachsen | 10269 | 4,9 | 1,7 | 0 % |  |
|  | Senior | 1863 | 4,8 | 1,7 | 0 % |  |
|  | alle | 14861 | 5,1 | 1,7 | 0 % | 19 % |
| Spielkind | Baby | 454 | 7,2 | 2,2 | 0 % |  |
|  | Kind | 1502 | 4,2 | 1,8 | 0 % |  |
|  | Jugend | 4271 | 3,9 | 1,8 | 0 % |  |
|  | Erwachsen | 17608 | 3,8 | 1,8 | 0 % |  |
|  | Senior | 3191 | 3,7 | 1,8 | 0 % |  |
|  | alle | 27026 | 3,9 | 1,8 | 0 % | 2 % |
| Kuschler | Baby | 251 | 5,3 | 1,7 | 0 % |  |
|  | Kind | 1203 | 3,4 | 1,8 | 0 % |  |
|  | Jugend | 2798 | 3,3 | 1,8 | 0 % |  |
|  | Erwachsen | 11202 | 3,2 | 1,8 | 0 % |  |
|  | Senior | 1992 | 3,1 | 1,8 | 0 % |  |
|  | alle | 17446 | 3,2 | 1,8 | 0 % | 1 % |
| Kuschler, dreimal | Baby | 152 | 5,1 | 2,0 | 0 % |  |
|  | Kind | 749 | 4,1 | 1,8 | 0 % |  |
|  | Jugend | 2100 | 3,8 | 1,8 | 0 % |  |
|  | Erwachsen | 6805 | 3,7 | 1,8 | 0 % |  |
|  | Senior | 1507 | 3,7 | 1,8 | 0 % |  |
|  | alle | 11313 | 3,8 | 1,8 | 0 % | 2 % |
| Nascher | Baby | 261 | 6,5 | 1,6 | 0 % |  |
|  | Kind | 1185 | 3,7 | 1,2 | 0 % |  |
|  | Jugend | 2801 | 3,3 | 1,2 | 0 % |  |
|  | Erwachsen | 9672 | 3,2 | 1,1 | 0 % |  |
|  | Senior | 2001 | 3,2 | 1,2 | 0 % |  |
|  | alle | 15920 | 3,3 | 1,2 | 0 % | 1 % |
| Streng | Baby | 153 | 7,1 | 1,4 | 0 % |  |
|  | Kind | 762 | 5,4 | 1,7 | 0 % |  |
|  | Jugend | 2105 | 5,3 | 1,7 | 0 % |  |
|  | Erwachsen | 7447 | 5,1 | 1,8 | 0 % |  |
|  | Senior | 1509 | 5,1 | 1,8 | 0 % |  |
|  | alle | 11976 | 5,2 | 1,7 | 0 % | 2 % |
| Lässt alles durchgehen | Baby | 144 | 5,0 | 1,8 | 0 % |  |
|  | Kind | 752 | 3,9 | 1,7 | 0 % |  |
|  | Jugend | 2095 | 3,7 | 1,7 | 0 % |  |
|  | Erwachsen | 2107 | 3,6 | 1,7 | 0 % |  |
|  | Senior | 1503 | 3,6 | 1,7 | 0 % |  |
|  | alle | 6601 | 3,7 | 1,7 | 0 % | 4 % |
| Nachteule | Baby | 60 | 9,4 | 2,7 | 0 % |  |
|  | Kind | 594 | 5,3 | 2,1 | 1 % |  |
|  | Jugend | 1738 | 5,0 | 1,9 | 0 % |  |
|  | Erwachsen | 3677 | 4,3 | 1,8 | 0 % |  |
|  | Senior | 1661 | 4,3 | 1,8 | 0 % |  |
|  | alle | 7730 | 4,6 | 1,8 | 0 % | 28 % |
| Geschwister: flink | Baby | 282 | 7,6 | 2,1 | 0 % |  |
|  | Kind | 1159 | 4,7 | 1,7 | 0 % |  |
|  | Jugend | 2945 | 4,5 | 1,8 | 0 % |  |
|  | Erwachsen | 13753 | 4,1 | 1,8 | 0 % |  |
|  | Senior | 2479 | 4,1 | 1,8 | 0 % |  |
|  | alle | 20618 | 4,2 | 1,8 | 0 % | 6 % |
| Geschwister: neugierig | Baby | 283 | 7,7 | 1,9 | 0 % |  |
|  | Kind | 1157 | 5,0 | 1,8 | 0 % |  |
|  | Jugend | 2937 | 4,6 | 1,9 | 0 % |  |
|  | Erwachsen | 13772 | 4,3 | 1,9 | 0 % |  |
|  | Senior | 2465 | 4,3 | 1,9 | 0 % |  |
|  | alle | 20614 | 4,5 | 1,9 | 0 % | 6 % |
| Geschwister: Wasserratte | Baby | 294 | 7,9 | 1,9 | 0 % |  |
|  | Kind | 1165 | 4,9 | 1,8 | 0 % |  |
|  | Jugend | 2932 | 4,7 | 1,9 | 0 % |  |
|  | Erwachsen | 13786 | 4,3 | 1,9 | 0 % |  |
|  | Senior | 2451 | 4,3 | 1,9 | 0 % |  |
|  | alle | 20628 | 4,5 | 1,9 | 0 % | 6 % |
| Geschwister: fleißig | Baby | 286 | 7,6 | 2,0 | 0 % |  |
|  | Kind | 1171 | 4,2 | 1,7 | 0 % |  |
|  | Jugend | 2941 | 4,0 | 1,8 | 0 % |  |
|  | Erwachsen | 13768 | 3,7 | 1,8 | 0 % |  |
|  | Senior | 2467 | 3,7 | 1,9 | 0 % |  |
|  | alle | 20633 | 3,8 | 1,8 | 0 % | 6 % |

## Gewicht

Gemessen beim Ankommen, bei wachen Besuchen nach dem Schlüpfen, in Prozent vom Normalgewicht der Stufe (M2.18). Je Stufe das Mittel, dahinter der Anteil der Besuche, bei denen Mochipo rundlich (r) oder leicht (l) war.

| Profil | Baby | Kind | Jugend | Erwachsen | Senior |
| --- | --- | --- | --- | --- | --- |
| Schulkind | 99 % · r 1 % · l 0 % | 107 % · r 5 % · l 0 % | 111 % · r 12 % · l 0 % | 113 % · r 14 % · l 0 % | 113 % · r 14 % · l 0 % |
| Berufstätig | 96 % · r 0 % · l 0 % | 104 % · r 4 % · l 0 % | 108 % · r 11 % · l 0 % | 112 % · r 15 % · l 0 % | 112 % · r 15 % · l 0 % |
| Dreimal am Tag | 96 % · r 0 % · l 0 % | 103 % · r 4 % · l 0 % | 112 % · r 17 % · l 0 % | 116 % · r 21 % · l 0 % | 115 % · r 20 % · l 0 % |
| Snack-Fan | 122 % · r 30 % · l 0 % | 166 % · r 95 % · l 0 % | 199 % · r 100 % · l 0 % | 210 % · r 100 % · l 0 % | 212 % · r 100 % · l 0 % |
| Vergesslich | 96 % · r 0 % · l 8 % | 89 % · r 2 % · l 33 % | 93 % · r 5 % · l 29 % | 97 % · r 8 % · l 25 % | 94 % · r 5 % · l 30 % |
| Wochenendpause | 96 % · r 0 % · l 0 % | 105 % · r 5 % · l 0 % | 109 % · r 13 % · l 0 % | 113 % · r 16 % · l 0 % | 112 % · r 16 % · l 0 % |
| Spielkind | 100 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % |
| Kuschler | 103 % · r 1 % · l 0 % | 119 % · r 11 % · l 0 % | 123 % · r 25 % · l 0 % | 123 % · r 23 % · l 0 % | 122 % · r 18 % · l 0 % |
| Kuschler, dreimal | 98 % · r 0 % · l 0 % | 104 % · r 0 % · l 0 % | 114 % · r 5 % · l 0 % | 119 % · r 11 % · l 0 % | 117 % · r 9 % · l 0 % |
| Nascher | 141 % · r 60 % · l 0 % | 225 % · r 100 % · l 0 % | 237 % · r 100 % · l 0 % | 237 % · r 100 % · l 0 % | 236 % · r 100 % · l 0 % |
| Streng | 92 % · r 0 % · l 0 % | 99 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % |
| Lässt alles durchgehen | 94 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 105 % · r 0 % · l 0 % | 108 % · r 0 % · l 0 % | 108 % · r 0 % · l 0 % |
| Nachteule | 70 % · r 0 % · l 93 % | 72 % · r 0 % · l 86 % | 66 % · r 0 % · l 89 % | 76 % · r 1 % · l 62 % | 79 % · r 1 % · l 52 % |
| Geschwister: flink | 98 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 104 % · r 1 % · l 0 % | 103 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % |
| Geschwister: neugierig | 98 % · r 0 % · l 0 % | 104 % · r 0 % · l 0 % | 104 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % |
| Geschwister: Wasserratte | 98 % · r 0 % · l 0 % | 104 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % |
| Geschwister: fleißig | 98 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % |

## Erziehung (M3.22)

Median der Erziehung beim Ankommen: angeboren, an gelebten Tagen (Ende der Jugend ist Tag 11), beim letzten Besuch in der Jugend. Dahinter, wann sie zum ersten Mal voll war (Median der Leben, die es schaffen, und ihr Anteil), und woher sie kam: je Leben im Mittel, wie oft jeder Faktor zählte. Ziel (BG): Wer pflegt, erreicht 100 % frühestens gegen Ende der Jugend; frech wird man vor allem durch Nachgeben.

| Profil | Start | Tag 2 | Tag 5 | Tag 8 | Tag 11 | Tag 20 | Ende Jugend | voll ab Tag | Nein | Loben | Bett | Kunststück | Trost | Mahlzeit | Nachgeben |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Schulkind | 30 % | 46 % | 72 % | 99 % | 100 % | 100 % | 100 % | 8,0 · 100 % | 28,6 | 82,6 | 43,9 | 23,2 | 28,1 | 37,5 | 7,0 |
| Berufstätig | 30 % | 41 % | 60 % | 76 % | 92 % | 100 % | 92 % | 12,2 · 100 % | 8,5 | 65,3 | 39,8 | 22,1 | 26,0 | 36,7 | 2,6 |
| Dreimal am Tag | 30 % | 40 % | 59 % | 79 % | 95 % | 100 % | 95 % | 11,5 · 100 % | 6,8 | 56,7 | 39,7 | 20,8 | 24,1 | 35,9 | 1,7 |
| Snack-Fan | 30 % | 37 % | 54 % | 71 % | 87 % | 100 % | 87 % | 13,1 · 100 % | 15,9 | 44,2 | 41,0 | 14,0 | 16,0 | 16,9 | 4,4 |
| Vergesslich | 30 % | 35 % | 42 % | 52 % | 61 % | 92 % | 60 % | 19,5 · 69 % | 2,8 | 17,8 | 14,8 | 9,7 | 11,7 | 18,4 | 3,2 |
| Wochenendpause | 30 % | 43 % | 62 % | 78 % | 93 % | 100 % | 93 % | 12,2 · 100 % | 8,7 | 65,7 | 47,2 | 21,7 | 25,6 | 37,4 | 1,9 |
| Spielkind | 30 % | 50 % | 79 % | 100 % | 100 % | 100 % | 100 % | 6,5 · 100 % | 44,9 | 104,7 | 44,0 | 23,4 | 0,0 | 43,2 | 11,4 |
| Kuschler | 30 % | 36 % | 50 % | 62 % | 76 % | 100 % | 76 % | 16,5 · 100 % | 19,0 | 15,0 | 43,5 | 0,0 | 0,0 | 38,4 | 4,4 |
| Kuschler, dreimal | 30 % | 32 % | 39 % | 49 % | 57 % | 81 % | 57 % | 26,0 · 94 % | 7,0 | 5,5 | 34,9 | 0,0 | 0,0 | 34,3 | 1,7 |
| Nascher | 30 % | 38 % | 53 % | 66 % | 79 % | 100 % | 79 % | 17,0 · 100 % | 16,7 | 27,4 | 39,7 | 0,0 | 0,0 | 3,7 | 4,3 |
| Streng | 30 % | 38 % | 62 % | 84 % | 100 % | 100 % | 100 % | 10,2 · 100 % | 7,6 | 62,8 | 37,7 | 19,9 | 0,0 | 41,4 | 0,0 |
| Lässt alles durchgehen | 30 % | 28 % | 26 % | 24 % | 23 % | 17 % | 23 % | nie | 0,0 | 0,0 | 19,1 | 0,0 | 0,0 | 17,0 | 8,2 |
| Nachteule | 30 % | 39 % | 54 % | 68 % | 82 % | 100 % | 82 % | 13,1 · 100 % | 11,6 | 34,0 | 0,0 | 11,7 | 13,6 | 23,6 | 2,7 |
| Geschwister: flink | 30 % | 47 % | 73 % | 98 % | 100 % | 100 % | 100 % | 7,8 · 100 % | 29,4 | 79,9 | 43,9 | 19,3 | 26,7 | 39,0 | 7,4 |
| Geschwister: neugierig | 30 % | 45 % | 73 % | 99 % | 100 % | 100 % | 100 % | 7,7 · 100 % | 28,4 | 91,2 | 43,9 | 19,2 | 31,2 | 39,5 | 7,1 |
| Geschwister: Wasserratte | 30 % | 47 % | 72 % | 100 % | 100 % | 100 % | 100 % | 7,4 · 100 % | 28,4 | 92,2 | 43,9 | 18,7 | 31,3 | 39,1 | 7,3 |
| Geschwister: fleißig | 30 % | 41 % | 65 % | 94 % | 100 % | 100 % | 100 % | 8,5 · 100 % | 28,3 | 65,4 | 43,8 | 40,8 | 21,2 | 39,3 | 7,0 |

## Formen

Jede Form des Katalogs nach dem Ei mit den Profilen, die sie erreichen, und dem Anteil ihrer Leben. Prüfpunkt P1 verlangt, dass jede Form von mindestens einem Bot erreicht wird.

Alle 23 Formen nach dem Ei werden erreicht.

| Form | Stufe | erreicht von |
| --- | --- | --- |
| `baby` | baby | Schulkind 100 %, Berufstätig 100 %, Dreimal am Tag 100 %, Snack-Fan 100 %, Vergesslich 100 %, Wochenendpause 100 %, Spielkind 100 %, Kuschler 100 %, Kuschler, dreimal 100 %, Nascher 100 %, Streng 100 %, Lässt alles durchgehen 100 %, Nachteule 100 %, Geschwister: flink 100 %, Geschwister: neugierig 100 %, Geschwister: Wasserratte 100 %, Geschwister: fleißig 100 % |
| `child-balanced` | child | Schulkind 12 %, Berufstätig 12 %, Dreimal am Tag 9 %, Snack-Fan 12 %, Vergesslich 17 %, Wochenendpause 10 %, Kuschler 25 %, Kuschler, dreimal 27 %, Streng 9 %, Lässt alles durchgehen 23 %, Nachteule 16 %, Geschwister: flink 2 %, Geschwister: neugierig 5 %, Geschwister: Wasserratte 8 %, Geschwister: fleißig 11 % |
| `child-lively` | child | Schulkind 66 %, Berufstätig 63 %, Dreimal am Tag 64 %, Snack-Fan 7 %, Vergesslich 59 %, Wochenendpause 57 %, Spielkind 97 %, Kuschler 25 %, Kuschler, dreimal 53 %, Streng 67 %, Lässt alles durchgehen 77 %, Nachteule 62 %, Geschwister: flink 95 %, Geschwister: neugierig 90 %, Geschwister: Wasserratte 14 %, Geschwister: fleißig 65 % |
| `child-gentle` | child | Schulkind 2 %, Berufstätig 3 %, Dreimal am Tag 9 %, Snack-Fan 78 %, Vergesslich 7 %, Wochenendpause 5 %, Kuschler 50 %, Kuschler, dreimal 20 %, Nascher 100 %, Nachteule 4 % |
| `child-splashy` | child | Schulkind 20 %, Berufstätig 22 %, Dreimal am Tag 18 %, Snack-Fan 3 %, Vergesslich 17 %, Wochenendpause 28 %, Spielkind 3 %, Streng 24 %, Nachteule 18 %, Geschwister: flink 3 %, Geschwister: neugierig 5 %, Geschwister: Wasserratte 78 %, Geschwister: fleißig 24 % |
| `teen-balanced` | teen | Schulkind 18 %, Berufstätig 11 %, Dreimal am Tag 13 %, Snack-Fan 4 %, Vergesslich 12 %, Wochenendpause 9 %, Spielkind 1 %, Kuschler, dreimal 6 %, Streng 13 %, Lässt alles durchgehen 17 %, Nachteule 15 %, Geschwister: flink 1 %, Geschwister: neugierig 7 %, Geschwister: Wasserratte 6 %, Geschwister: fleißig 10 % |
| `teen-wild` | teen | Schulkind 30 %, Berufstätig 23 %, Dreimal am Tag 20 %, Snack-Fan 4 %, Vergesslich 16 %, Wochenendpause 20 %, Spielkind 98 %, Kuschler, dreimal 1 %, Streng 35 %, Lässt alles durchgehen 80 %, Nachteule 28 %, Geschwister: flink 98 %, Geschwister: neugierig 4 %, Geschwister: fleißig 3 % |
| `teen-gentle` | teen | Schulkind 1 %, Kuschler 100 %, Kuschler, dreimal 93 %, Lässt alles durchgehen 2 %, Geschwister: neugierig 1 %, Geschwister: Wasserratte 1 % |
| `teen-round` | teen | Schulkind 2 %, Berufstätig 5 %, Dreimal am Tag 11 %, Snack-Fan 90 %, Vergesslich 11 %, Wochenendpause 8 %, Nascher 100 %, Nachteule 3 % |
| `teen-explorer` | teen | Schulkind 30 %, Berufstätig 42 %, Dreimal am Tag 38 %, Snack-Fan 1 %, Vergesslich 39 %, Wochenendpause 42 %, Streng 39 %, Lässt alles durchgehen 1 %, Nachteule 38 %, Geschwister: neugierig 86 %, Geschwister: Wasserratte 4 %, Geschwister: fleißig 85 % |
| `teen-splashy` | teen | Schulkind 19 %, Berufstätig 19 %, Dreimal am Tag 18 %, Snack-Fan 1 %, Vergesslich 22 %, Wochenendpause 21 %, Spielkind 1 %, Streng 13 %, Nachteule 16 %, Geschwister: flink 1 %, Geschwister: neugierig 2 %, Geschwister: Wasserratte 89 %, Geschwister: fleißig 2 % |
| `secret-star` | adult | Schulkind 2 %, Berufstätig 1 %, Dreimal am Tag 1 %, Geschwister: flink 1 %, Geschwister: neugierig 2 %, Geschwister: Wasserratte 3 %, Geschwister: fleißig 1 % |
| `secret-heart` | adult | Kuschler 99 % |
| `secret-moon` | adult | Nachteule 33 % |
| `adult-playful` | adult | Schulkind 19 %, Berufstätig 21 %, Dreimal am Tag 14 %, Vergesslich 12 %, Wochenendpause 14 %, Spielkind 100 %, Streng 22 %, Lässt alles durchgehen 21 %, Nachteule 10 %, Geschwister: flink 94 %, Geschwister: neugierig 1 % |
| `adult-gourmand` | adult | Schulkind 17 %, Berufstätig 21 %, Dreimal am Tag 25 %, Snack-Fan 98 %, Vergesslich 27 %, Wochenendpause 20 %, Nascher 100 %, Streng 9 %, Nachteule 15 %, Geschwister: neugierig 1 %, Geschwister: Wasserratte 1 % |
| `adult-explorer` | adult | Schulkind 14 %, Berufstätig 14 %, Dreimal am Tag 12 %, Vergesslich 15 %, Wochenendpause 17 %, Streng 7 %, Nachteule 8 %, Geschwister: neugierig 80 % |
| `adult-swimmer` | adult | Schulkind 15 %, Berufstätig 11 %, Dreimal am Tag 13 %, Vergesslich 20 %, Wochenendpause 14 %, Streng 7 %, Nachteule 12 %, Geschwister: Wasserratte 79 % |
| `adult-acrobat` | adult | Schulkind 14 %, Berufstätig 24 %, Dreimal am Tag 21 %, Snack-Fan 2 %, Vergesslich 17 %, Wochenendpause 24 %, Streng 24 %, Lässt alles durchgehen 11 %, Nachteule 13 %, Geschwister: flink 1 %, Geschwister: fleißig 91 % |
| `adult-cuddly` | adult | Schulkind 7 %, Berufstätig 1 %, Kuschler 1 %, Kuschler, dreimal 100 %, Lässt alles durchgehen 16 %, Nachteule 1 %, Geschwister: flink 1 %, Geschwister: neugierig 4 %, Geschwister: Wasserratte 6 %, Geschwister: fleißig 1 % |
| `adult-dutiful` | adult | Schulkind 12 %, Berufstätig 5 %, Dreimal am Tag 13 %, Vergesslich 3 %, Wochenendpause 9 %, Streng 29 %, Nachteule 8 %, Geschwister: flink 3 %, Geschwister: neugierig 12 %, Geschwister: Wasserratte 10 %, Geschwister: fleißig 6 % |
| `adult-rascal` | adult | Lässt alles durchgehen 28 % |
| `adult-balanced` | adult | Berufstätig 2 %, Dreimal am Tag 1 %, Vergesslich 5 %, Wochenendpause 2 %, Streng 2 %, Lässt alles durchgehen 24 %, Geschwister: Wasserratte 1 %, Geschwister: fleißig 1 % |

## Eigenart (M3.13, Zielwerte AX5)

Geschwister haben denselben Alltag wie das Schulkind und je einen anderen Liebling. Je Paar: Anteil der Startwerte, bei denen die Erwachsenenformen verschieden sind (Ziel: mindestens die Hälfte).

| Geschwister | verschieden |
| --- | --- |
| Geschwister: flink – Geschwister: neugierig | 98 % |
| Geschwister: flink – Geschwister: Wasserratte | 100 % |
| Geschwister: flink – Geschwister: fleißig | 99 % |
| Geschwister: neugierig – Geschwister: Wasserratte | 99 % |
| Geschwister: neugierig – Geschwister: fleißig | 100 % |
| Geschwister: Wasserratte – Geschwister: fleißig | 100 % |

Je Alltags- und Geschwisterprofil: die häufigste Form jeder Stufe (Ziel: höchstens 60 %) und der Anteil der Geheimformen (Ziel: unter 10 %).

| Profil | Kind | Jugend | Erwachsen | Geheimformen |
| --- | --- | --- | --- | --- |
| Schulkind | `child-lively` 66 % | `teen-explorer` 30 % | `adult-playful` 19 % | 2 % |
| Berufstätig | `child-lively` 63 % | `teen-explorer` 42 % | `adult-acrobat` 24 % | 1 % |
| Dreimal am Tag | `child-lively` 64 % | `teen-explorer` 38 % | `adult-gourmand` 25 % | 1 % |
| Snack-Fan | `child-gentle` 78 % | `teen-round` 90 % | `adult-gourmand` 98 % | 0 % |
| Vergesslich | `child-lively` 59 % | `teen-explorer` 39 % | `adult-gourmand` 27 % | 0 % |
| Wochenendpause | `child-lively` 57 % | `teen-explorer` 42 % | `adult-acrobat` 24 % | 0 % |
| Geschwister: flink | `child-lively` 95 % | `teen-wild` 98 % | `adult-playful` 94 % | 1 % |
| Geschwister: neugierig | `child-lively` 90 % | `teen-explorer` 86 % | `adult-explorer` 80 % | 2 % |
| Geschwister: Wasserratte | `child-splashy` 78 % | `teen-splashy` 89 % | `adult-swimmer` 79 % | 3 % |
| Geschwister: fleißig | `child-lively` 65 % | `teen-explorer` 85 % | `adult-acrobat` 91 % | 1 % |

## Prüfung der Bots

Abgelehnte Handgriffe aller Bots zusammen (meist beginnt zwischen zwei Handgriffen die Schlafenszeit): `give-in: asleep` 1×, `meal: sick` 934×, `play: dead` 2×, `praise: asleep` 50×, `scold: asleep` 4×, `snack: sick` 509×, `stroke: asleep` 6×, `stroke: dead` 2×, `toy: asleep` 6×, `wash: asleep` 2×.
