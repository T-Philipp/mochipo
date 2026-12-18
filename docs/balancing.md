# Balancing – Lebenslauf-Simulator

Erzeugt mit `npm run lifesim` (M1.11). **Nicht von Hand ändern** – nach jeder Änderung an `src/core/balance.ts` oder an den Regeln neu erzeugen und den Unterschied ansehen.

Regelversion 10 · 100 Startwerte je Profil · jedes Leben beginnt an einem Montag im Januar (UTC+1) mit dem ersten Besuch.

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
| Berufstätig | 53,0 (53,0–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 92 % |
| Dreimal am Tag | 53,0 (51,5–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 0 % |
| Snack-Fan | 53,0 (51,5–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 2,8 | 100 % |
| Vergesslich | 37,0 (9,5–38,0) | 37,0 | 96 | 4 | 0 | 0 | 30,0 | 2,4 | 0 % |
| Wochenendpause | 53,0 (53,0–53,1) | 73,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 65 % |
| Spielkind | 53,0 (53,0–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 0 % |
| Kuschler | 53,0 (53,0–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Kuschler, dreimal | 48,5 (42,5–53,0) | 48,5 | 100 | 0 | 0 | 0 | 3,5 | 0,0 | 0 % |
| Nascher | 49,0 (47,0–50,0) | 49,0 | 100 | 0 | 0 | 0 | 0,0 | 25,8 | 0 % |
| Streng | 50,0 (47,0–53,0) | 50,0 | 100 | 0 | 0 | 0 | 2,0 | 0,0 | 0 % |
| Lässt alles durchgehen | 32,0 (32,0–32,0) | 32,0 | 100 | 0 | 0 | 0 | 32,0 | 0,0 | 0 % |
| Nachteule | 38,0 (38,0–38,0) | 38,0 | 100 | 0 | 0 | 0 | 46,0 | 7,4 | 0 % |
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
| Vergesslich | 9,9 | 7,7 | 0,0 | 12,2 |
| Wochenendpause | 0,0 | 0,0 | 0,0 | 0,0 |
| Spielkind | 0,0 | 0,0 | 0,0 | 0,0 |
| Kuschler | 0,0 | 0,0 | 0,0 | 0,0 |
| Kuschler, dreimal | 0,0 | 3,3 | 0,0 | 0,4 |
| Nascher | 0,0 | 0,0 | 0,0 | 0,0 |
| Streng | 0,0 | 1,6 | 0,0 | 0,5 |
| Lässt alles durchgehen | 0,0 | 32,0 | 0,0 | 0,5 |
| Nachteule | 30,0 | 5,8 | 0,0 | 10,1 |
| Geschwister: flink | 0,0 | 0,0 | 0,0 | 0,0 |
| Geschwister: neugierig | 0,0 | 0,0 | 0,0 | 0,0 |
| Geschwister: Wasserratte | 0,0 | 0,0 | 0,0 | 0,0 |
| Geschwister: fleißig | 0,0 | 0,0 | 0,0 | 0,0 |

## Etwas zu tun? Handgriffe je Besuch

Gezählt werden wache Besuche nach dem Schlüpfen. Ein Handgriff ist angenommene Pflege außer Streicheln (das geht immer). „Beschäftigt“: Minuten vom Ankommen bis zum letzten Handgriff. „Leer“: wache Besuche ohne einen einzigen Handgriff. „Schlafend angetroffen“: Anteil aller Besuche nach dem Schlüpfen, bei denen Mochipo schlief – sie zählen in den übrigen Spalten nicht mit, dort gibt es außer dem Licht nichts zu tun.

| Profil | Stufe | Besuche | Handgriffe je Besuch | beschäftigt, Minuten | leer | schlafend angetroffen |
| --- | --- | --- | --- | --- | --- | --- |
| Schulkind | Baby | 279 | 7,6 | 2,1 | 0 % |  |
|  | Kind | 1177 | 4,5 | 2,2 | 0 % |  |
|  | Jugend | 2935 | 4,4 | 2,2 | 0 % |  |
|  | Erwachsen | 18161 | 4,0 | 2,1 | 0 % |  |
|  | Senior | 2512 | 4,0 | 2,1 | 0 % |  |
|  | alle | 25064 | 4,1 | 2,1 | 0 % | 5 % |
| Berufstätig | Baby | 204 | 9,2 | 1,9 | 0 % |  |
|  | Kind | 751 | 5,9 | 2,1 | 0 % |  |
|  | Jugend | 1857 | 5,6 | 2,2 | 0 % |  |
|  | Erwachsen | 13511 | 5,1 | 2,0 | 0 % |  |
|  | Senior | 1804 | 5,1 | 1,9 | 0 % |  |
|  | alle | 18127 | 5,2 | 2,0 | 0 % | 14 % |
| Dreimal am Tag | Baby | 141 | 8,9 | 2,0 | 0 % |  |
|  | Kind | 760 | 5,9 | 2,0 | 0 % |  |
|  | Jugend | 2100 | 5,6 | 1,9 | 0 % |  |
|  | Erwachsen | 10894 | 5,5 | 1,9 | 0 % |  |
|  | Senior | 1497 | 5,5 | 1,9 | 0 % |  |
|  | alle | 15392 | 5,6 | 1,9 | 0 % | 2 % |
| Snack-Fan | Baby | 256 | 7,3 | 2,3 | 0 % |  |
|  | Kind | 1037 | 4,4 | 2,1 | 0 % |  |
|  | Jugend | 2807 | 4,1 | 2,1 | 0 % |  |
|  | Erwachsen | 14675 | 4,0 | 2,0 | 0 % |  |
|  | Senior | 1995 | 4,1 | 2,0 | 0 % |  |
|  | alle | 20770 | 4,1 | 2,1 | 0 % | 1 % |
| Vergesslich | Baby | 115 | 8,3 | 1,8 | 0 % |  |
|  | Kind | 527 | 6,3 | 2,0 | 0 % |  |
|  | Jugend | 1386 | 6,0 | 1,8 | 0 % |  |
|  | Erwachsen | 4265 | 6,0 | 1,8 | 0 % |  |
|  | Senior | 991 | 5,9 | 1,8 | 0 % |  |
|  | alle | 7284 | 6,0 | 1,8 | 0 % | 2 % |
| Wochenendpause | Baby | 205 | 9,3 | 2,0 | 0 % |  |
|  | Kind | 771 | 5,7 | 2,1 | 0 % |  |
|  | Jugend | 1772 | 5,8 | 2,2 | 0 % |  |
|  | Erwachsen | 13685 | 5,0 | 1,9 | 0 % |  |
|  | Senior | 1847 | 5,0 | 1,9 | 0 % |  |
|  | alle | 18280 | 5,2 | 1,9 | 0 % | 17 % |
| Spielkind | Baby | 458 | 7,0 | 2,2 | 0 % |  |
|  | Kind | 1496 | 4,1 | 2,3 | 0 % |  |
|  | Jugend | 4293 | 3,7 | 2,1 | 0 % |  |
|  | Erwachsen | 23247 | 3,7 | 2,0 | 0 % |  |
|  | Senior | 3157 | 3,7 | 2,0 | 0 % |  |
|  | alle | 32651 | 3,7 | 2,0 | 0 % | 2 % |
| Kuschler | Baby | 252 | 5,3 | 2,0 | 0 % |  |
|  | Kind | 1202 | 3,1 | 1,9 | 0 % |  |
|  | Jugend | 2804 | 3,1 | 1,9 | 0 % |  |
|  | Erwachsen | 14798 | 3,1 | 1,9 | 0 % |  |
|  | Senior | 1997 | 3,1 | 1,9 | 0 % |  |
|  | alle | 21053 | 3,1 | 1,9 | 0 % | 0 % |
| Kuschler, dreimal | Baby | 154 | 5,1 | 2,0 | 0 % |  |
|  | Kind | 740 | 3,8 | 1,8 | 0 % |  |
|  | Jugend | 2103 | 3,7 | 1,9 | 0 % |  |
|  | Erwachsen | 9530 | 3,6 | 1,9 | 0 % |  |
|  | Senior | 1506 | 3,7 | 1,9 | 0 % |  |
|  | alle | 14033 | 3,7 | 1,9 | 0 % | 2 % |
| Nascher | Baby | 260 | 6,3 | 1,6 | 0 % |  |
|  | Kind | 1187 | 3,4 | 1,2 | 0 % |  |
|  | Jugend | 2806 | 3,2 | 1,2 | 0 % |  |
|  | Erwachsen | 13025 | 3,3 | 1,2 | 0 % |  |
|  | Senior | 1996 | 3,2 | 1,2 | 0 % |  |
|  | alle | 19274 | 3,3 | 1,2 | 0 % | 1 % |
| Streng | Baby | 158 | 6,9 | 1,7 | 0 % |  |
|  | Kind | 763 | 5,2 | 1,8 | 0 % |  |
|  | Jugend | 2096 | 5,0 | 1,8 | 0 % |  |
|  | Erwachsen | 10160 | 5,0 | 1,8 | 0 % |  |
|  | Senior | 1511 | 5,0 | 1,8 | 0 % |  |
|  | alle | 14688 | 5,0 | 1,8 | 0 % | 2 % |
| Lässt alles durchgehen | Baby | 144 | 5,0 | 2,1 | 0 % |  |
|  | Kind | 764 | 3,8 | 1,9 | 0 % |  |
|  | Jugend | 2091 | 3,6 | 1,7 | 0 % |  |
|  | Erwachsen | 4811 | 3,6 | 1,7 | 0 % |  |
|  | Senior | 1488 | 3,6 | 1,7 | 0 % |  |
|  | alle | 9298 | 3,6 | 1,7 | 0 % | 3 % |
| Nachteule | Baby | 53 | 9,3 | 2,7 | 0 % |  |
|  | Kind | 599 | 5,1 | 2,5 | 1 % |  |
|  | Jugend | 1735 | 4,8 | 2,3 | 3 % |  |
|  | Erwachsen | 7073 | 4,2 | 2,2 | 3 % |  |
|  | Senior | 1597 | 4,2 | 2,2 | 3 % |  |
|  | alle | 11057 | 4,4 | 2,2 | 3 % | 27 % |
| Geschwister: flink | Baby | 302 | 7,7 | 2,2 | 0 % |  |
|  | Kind | 1166 | 4,5 | 2,1 | 0 % |  |
|  | Jugend | 2948 | 4,4 | 2,2 | 0 % |  |
|  | Erwachsen | 18150 | 4,0 | 2,0 | 0 % |  |
|  | Senior | 2491 | 4,0 | 2,0 | 0 % |  |
|  | alle | 25057 | 4,1 | 2,1 | 0 % | 5 % |
| Geschwister: neugierig | Baby | 275 | 8,1 | 2,0 | 0 % |  |
|  | Kind | 1165 | 4,9 | 2,2 | 0 % |  |
|  | Jugend | 2949 | 4,6 | 2,2 | 0 % |  |
|  | Erwachsen | 18166 | 4,3 | 2,1 | 0 % |  |
|  | Senior | 2495 | 4,3 | 2,1 | 0 % |  |
|  | alle | 25050 | 4,4 | 2,1 | 0 % | 5 % |
| Geschwister: Wasserratte | Baby | 286 | 8,1 | 1,9 | 0 % |  |
|  | Kind | 1169 | 4,9 | 2,1 | 0 % |  |
|  | Jugend | 2937 | 4,7 | 2,2 | 0 % |  |
|  | Erwachsen | 18166 | 4,3 | 2,1 | 0 % |  |
|  | Senior | 2485 | 4,3 | 2,1 | 0 % |  |
|  | alle | 25043 | 4,5 | 2,1 | 0 % | 5 % |
| Geschwister: fleißig | Baby | 286 | 7,9 | 2,0 | 0 % |  |
|  | Kind | 1163 | 4,0 | 2,1 | 0 % |  |
|  | Jugend | 2942 | 3,8 | 2,2 | 0 % |  |
|  | Erwachsen | 18137 | 3,6 | 2,0 | 0 % |  |
|  | Senior | 2507 | 3,5 | 2,1 | 0 % |  |
|  | alle | 25035 | 3,7 | 2,1 | 0 % | 5 % |

## Gewicht

Gemessen beim Ankommen, bei wachen Besuchen nach dem Schlüpfen, in Prozent vom Normalgewicht der Stufe (M2.18). Je Stufe das Mittel, dahinter der Anteil der Besuche, bei denen Mochipo rundlich (r) oder leicht (l) war.

| Profil | Baby | Kind | Jugend | Erwachsen | Senior |
| --- | --- | --- | --- | --- | --- |
| Schulkind | 99 % · r 0 % · l 0 % | 106 % · r 6 % · l 0 % | 108 % · r 10 % · l 0 % | 108 % · r 10 % · l 0 % | 108 % · r 10 % · l 0 % |
| Berufstätig | 97 % · r 0 % · l 0 % | 104 % · r 4 % · l 0 % | 106 % · r 9 % · l 0 % | 108 % · r 10 % · l 0 % | 108 % · r 10 % · l 0 % |
| Dreimal am Tag | 96 % · r 0 % · l 0 % | 103 % · r 3 % · l 0 % | 109 % · r 12 % · l 0 % | 110 % · r 15 % · l 0 % | 112 % · r 17 % · l 0 % |
| Snack-Fan | 122 % · r 31 % · l 0 % | 166 % · r 95 % · l 0 % | 195 % · r 100 % · l 0 % | 203 % · r 100 % · l 0 % | 203 % · r 100 % · l 0 % |
| Vergesslich | 95 % · r 0 % · l 9 % | 93 % · r 3 % · l 25 % | 93 % · r 4 % · l 28 % | 94 % · r 3 % · l 26 % | 95 % · r 3 % · l 23 % |
| Wochenendpause | 96 % · r 0 % · l 0 % | 104 % · r 5 % · l 0 % | 107 % · r 9 % · l 0 % | 108 % · r 11 % · l 0 % | 108 % · r 11 % · l 0 % |
| Spielkind | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % |
| Kuschler | 103 % · r 1 % · l 0 % | 118 % · r 9 % · l 0 % | 120 % · r 11 % · l 0 % | 120 % · r 14 % · l 0 % | 120 % · r 14 % · l 0 % |
| Kuschler, dreimal | 98 % · r 0 % · l 0 % | 104 % · r 1 % · l 0 % | 113 % · r 4 % · l 0 % | 117 % · r 8 % · l 0 % | 116 % · r 7 % · l 0 % |
| Nascher | 141 % · r 60 % · l 0 % | 226 % · r 100 % · l 0 % | 237 % · r 100 % · l 0 % | 237 % · r 100 % · l 0 % | 237 % · r 100 % · l 0 % |
| Streng | 92 % · r 0 % · l 0 % | 99 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % |
| Lässt alles durchgehen | 94 % · r 0 % · l 0 % | 99 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % |
| Nachteule | 70 % · r 0 % · l 92 % | 71 % · r 0 % · l 85 % | 64 % · r 0 % · l 91 % | 71 % · r 0 % · l 72 % | 73 % · r 0 % · l 66 % |
| Geschwister: flink | 98 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % |
| Geschwister: neugierig | 98 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % |
| Geschwister: Wasserratte | 98 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % |
| Geschwister: fleißig | 98 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % |

## Formen

Jede Form des Katalogs nach dem Ei mit den Profilen, die sie erreichen, und dem Anteil ihrer Leben. Prüfpunkt P1 verlangt, dass jede Form von mindestens einem Bot erreicht wird.

Alle 23 Formen nach dem Ei werden erreicht.

| Form | Stufe | erreicht von |
| --- | --- | --- |
| `baby` | baby | Schulkind 100 %, Berufstätig 100 %, Dreimal am Tag 100 %, Snack-Fan 100 %, Vergesslich 100 %, Wochenendpause 100 %, Spielkind 100 %, Kuschler 100 %, Kuschler, dreimal 100 %, Nascher 100 %, Streng 100 %, Lässt alles durchgehen 100 %, Nachteule 100 %, Geschwister: flink 100 %, Geschwister: neugierig 100 %, Geschwister: Wasserratte 100 %, Geschwister: fleißig 100 % |
| `child-balanced` | child | Schulkind 12 %, Berufstätig 12 %, Dreimal am Tag 13 %, Snack-Fan 3 %, Vergesslich 14 %, Wochenendpause 16 %, Spielkind 1 %, Kuschler 26 %, Kuschler, dreimal 25 %, Streng 27 %, Lässt alles durchgehen 11 %, Nachteule 20 %, Geschwister: flink 5 %, Geschwister: neugierig 13 %, Geschwister: Wasserratte 10 %, Geschwister: fleißig 29 % |
| `child-lively` | child | Schulkind 49 %, Berufstätig 45 %, Dreimal am Tag 49 %, Snack-Fan 1 %, Vergesslich 40 %, Wochenendpause 48 %, Spielkind 97 %, Kuschler 23 %, Kuschler, dreimal 40 %, Streng 39 %, Lässt alles durchgehen 89 %, Nachteule 50 %, Geschwister: flink 86 %, Geschwister: neugierig 72 %, Geschwister: Wasserratte 6 %, Geschwister: fleißig 45 % |
| `child-gentle` | child | Schulkind 25 %, Berufstätig 24 %, Dreimal am Tag 23 %, Snack-Fan 96 %, Vergesslich 26 %, Wochenendpause 14 %, Kuschler 51 %, Kuschler, dreimal 35 %, Nascher 100 %, Streng 16 %, Nachteule 14 %, Geschwister: flink 5 %, Geschwister: neugierig 13 %, Geschwister: Wasserratte 10 %, Geschwister: fleißig 11 % |
| `child-splashy` | child | Schulkind 14 %, Berufstätig 19 %, Dreimal am Tag 15 %, Vergesslich 20 %, Wochenendpause 22 %, Spielkind 2 %, Streng 18 %, Nachteule 16 %, Geschwister: flink 4 %, Geschwister: neugierig 2 %, Geschwister: Wasserratte 74 %, Geschwister: fleißig 15 % |
| `teen-balanced` | teen | Schulkind 12 %, Berufstätig 17 %, Dreimal am Tag 11 %, Snack-Fan 1 %, Vergesslich 17 %, Wochenendpause 20 %, Kuschler 5 %, Kuschler, dreimal 14 %, Streng 41 %, Lässt alles durchgehen 17 %, Nachteule 16 %, Geschwister: flink 2 %, Geschwister: neugierig 7 %, Geschwister: Wasserratte 11 %, Geschwister: fleißig 13 % |
| `teen-wild` | teen | Schulkind 26 %, Berufstätig 19 %, Dreimal am Tag 14 %, Vergesslich 11 %, Wochenendpause 18 %, Spielkind 100 %, Kuschler, dreimal 1 %, Streng 21 %, Lässt alles durchgehen 81 %, Nachteule 21 %, Geschwister: flink 96 %, Geschwister: Wasserratte 1 %, Geschwister: fleißig 3 % |
| `teen-gentle` | teen | Schulkind 5 %, Berufstätig 7 %, Dreimal am Tag 8 %, Vergesslich 7 %, Wochenendpause 7 %, Kuschler 89 %, Kuschler, dreimal 74 %, Streng 12 %, Nachteule 17 %, Geschwister: flink 1 %, Geschwister: neugierig 1 %, Geschwister: Wasserratte 1 %, Geschwister: fleißig 3 % |
| `teen-round` | teen | Schulkind 14 %, Berufstätig 16 %, Dreimal am Tag 19 %, Snack-Fan 99 %, Vergesslich 19 %, Wochenendpause 14 %, Kuschler 6 %, Kuschler, dreimal 11 %, Nascher 100 %, Nachteule 12 %, Geschwister: neugierig 4 % |
| `teen-explorer` | teen | Schulkind 25 %, Berufstätig 24 %, Dreimal am Tag 34 %, Vergesslich 24 %, Wochenendpause 27 %, Streng 20 %, Lässt alles durchgehen 2 %, Nachteule 26 %, Geschwister: flink 1 %, Geschwister: neugierig 88 %, Geschwister: fleißig 81 % |
| `teen-splashy` | teen | Schulkind 18 %, Berufstätig 17 %, Dreimal am Tag 14 %, Vergesslich 22 %, Wochenendpause 14 %, Streng 6 %, Nachteule 8 %, Geschwister: Wasserratte 87 % |
| `secret-star` | adult | Schulkind 2 %, Geschwister: flink 1 % |
| `secret-heart` | adult | Kuschler 84 % |
| `secret-moon` | adult | Nachteule 21 % |
| `adult-playful` | adult | Schulkind 24 %, Berufstätig 22 %, Dreimal am Tag 14 %, Vergesslich 10 %, Wochenendpause 19 %, Spielkind 100 %, Streng 27 %, Lässt alles durchgehen 17 %, Nachteule 23 %, Geschwister: flink 99 % |
| `adult-gourmand` | adult | Schulkind 14 %, Berufstätig 16 %, Dreimal am Tag 21 %, Snack-Fan 100 %, Vergesslich 18 %, Wochenendpause 16 %, Kuschler 2 %, Kuschler, dreimal 14 %, Nascher 100 %, Nachteule 12 % |
| `adult-explorer` | adult | Schulkind 15 %, Berufstätig 15 %, Dreimal am Tag 16 %, Vergesslich 18 %, Wochenendpause 19 %, Streng 16 %, Nachteule 12 %, Geschwister: neugierig 93 % |
| `adult-swimmer` | adult | Schulkind 17 %, Berufstätig 22 %, Dreimal am Tag 17 %, Vergesslich 27 %, Wochenendpause 18 %, Streng 14 %, Nachteule 13 %, Geschwister: Wasserratte 94 % |
| `adult-acrobat` | adult | Schulkind 19 %, Berufstätig 21 %, Dreimal am Tag 23 %, Vergesslich 20 %, Wochenendpause 23 %, Streng 18 %, Lässt alles durchgehen 15 %, Nachteule 15 %, Geschwister: neugierig 1 %, Geschwister: Wasserratte 1 %, Geschwister: fleißig 100 % |
| `adult-cuddly` | adult | Kuschler 10 %, Kuschler, dreimal 79 %, Lässt alles durchgehen 17 %, Geschwister: neugierig 1 % |
| `adult-dutiful` | adult | Schulkind 9 %, Berufstätig 4 %, Dreimal am Tag 9 %, Vergesslich 6 %, Wochenendpause 5 %, Kuschler 4 %, Kuschler, dreimal 1 %, Streng 25 %, Nachteule 4 %, Geschwister: neugierig 5 %, Geschwister: Wasserratte 5 % |
| `adult-rascal` | adult | Kuschler, dreimal 2 %, Lässt alles durchgehen 22 % |
| `adult-balanced` | adult | Kuschler, dreimal 4 %, Lässt alles durchgehen 29 % |

## Eigenart (M3.13, Zielwerte AX5)

Geschwister haben denselben Alltag wie das Schulkind und je einen anderen Liebling. Je Paar: Anteil der Startwerte, bei denen die Erwachsenenformen verschieden sind (Ziel: mindestens die Hälfte).

| Geschwister | verschieden |
| --- | --- |
| Geschwister: flink – Geschwister: neugierig | 100 % |
| Geschwister: flink – Geschwister: Wasserratte | 100 % |
| Geschwister: flink – Geschwister: fleißig | 100 % |
| Geschwister: neugierig – Geschwister: Wasserratte | 100 % |
| Geschwister: neugierig – Geschwister: fleißig | 99 % |
| Geschwister: Wasserratte – Geschwister: fleißig | 99 % |

Je Alltags- und Geschwisterprofil: die häufigste Form jeder Stufe (Ziel: höchstens 60 %) und der Anteil der Geheimformen (Ziel: unter 10 %).

| Profil | Kind | Jugend | Erwachsen | Geheimformen |
| --- | --- | --- | --- | --- |
| Schulkind | `child-lively` 49 % | `teen-wild` 26 % | `adult-playful` 24 % | 2 % |
| Berufstätig | `child-lively` 45 % | `teen-explorer` 24 % | `adult-playful` 22 % | 0 % |
| Dreimal am Tag | `child-lively` 49 % | `teen-explorer` 34 % | `adult-acrobat` 23 % | 0 % |
| Snack-Fan | `child-gentle` 96 % | `teen-round` 99 % | `adult-gourmand` 100 % | 0 % |
| Vergesslich | `child-lively` 40 % | `teen-explorer` 24 % | `adult-swimmer` 27 % | 0 % |
| Wochenendpause | `child-lively` 48 % | `teen-explorer` 27 % | `adult-acrobat` 23 % | 0 % |
| Geschwister: flink | `child-lively` 86 % | `teen-wild` 96 % | `adult-playful` 99 % | 1 % |
| Geschwister: neugierig | `child-lively` 72 % | `teen-explorer` 88 % | `adult-explorer` 93 % | 0 % |
| Geschwister: Wasserratte | `child-splashy` 74 % | `teen-splashy` 87 % | `adult-swimmer` 94 % | 0 % |
| Geschwister: fleißig | `child-lively` 45 % | `teen-explorer` 81 % | `adult-acrobat` 100 % | 0 % |

## Prüfung der Bots

Abgelehnte Handgriffe aller Bots zusammen (meist beginnt zwischen zwei Handgriffen die Schlafenszeit): `play: asleep` 2×, `play: dead` 1×, `praise: asleep` 1×, `praise: dead` 1×, `snack: dead` 1×, `stroke: asleep` 8×, `stroke: dead` 3×, `toy: asleep` 8×, `toy: dead` 2×, `wash: asleep` 5×, `wash: dead` 2×.
