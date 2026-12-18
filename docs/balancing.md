# Balancing – Lebenslauf-Simulator

Erzeugt mit `npm run lifesim` (M1.11). **Nicht von Hand ändern** – nach jeder Änderung an `src/core/balance.ts` oder an den Regeln neu erzeugen und den Unterschied ansehen.

Regelversion 12 · 100 Startwerte je Profil · jedes Leben beginnt an einem Montag im Januar (UTC+1) mit dem ersten Besuch.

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
| Berufstätig | 53,0 (50,0–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 99 % |
| Dreimal am Tag | 52,3 (51,5–53,0) | 52,3 | 100 | 0 | 0 | 0 | 0,5 | 0,0 | 0 % |
| Snack-Fan | 53,0 (51,5–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 3,1 | 100 % |
| Vergesslich | 37,0 (27,2–42,5) | 37,0 | 99 | 1 | 0 | 0 | 31,0 | 2,4 | 0 % |
| Wochenendpause | 53,0 (53,0–53,1) | 73,0 | 100 | 0 | 0 | 0 | 0,0 | 0,1 | 64 % |
| Spielkind | 53,0 (53,0–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 0 % |
| Kuschler | 53,0 (53,0–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Kuschler, dreimal | 48,5 (42,5–51,5) | 48,5 | 100 | 0 | 0 | 0 | 3,0 | 0,0 | 0 % |
| Nascher | 49,0 (47,5–51,0) | 49,0 | 100 | 0 | 0 | 0 | 0,0 | 26,0 | 0 % |
| Streng | 50,0 (45,5–53,0) | 50,0 | 100 | 0 | 0 | 0 | 2,0 | 0,0 | 0 % |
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
| Vergesslich | 10,4 | 8,2 | 0,0 | 12,2 |
| Wochenendpause | 0,0 | 0,0 | 0,0 | 0,0 |
| Spielkind | 0,0 | 0,0 | 0,0 | 0,0 |
| Kuschler | 0,0 | 0,0 | 0,0 | 0,0 |
| Kuschler, dreimal | 0,0 | 3,0 | 0,0 | 0,4 |
| Nascher | 0,0 | 0,0 | 0,0 | 0,0 |
| Streng | 0,0 | 1,7 | 0,0 | 0,5 |
| Lässt alles durchgehen | 0,0 | 32,0 | 0,0 | 0,5 |
| Nachteule | 29,3 | 5,8 | 0,0 | 10,7 |
| Geschwister: flink | 0,0 | 0,0 | 0,0 | 0,0 |
| Geschwister: neugierig | 0,0 | 0,0 | 0,0 | 0,0 |
| Geschwister: Wasserratte | 0,0 | 0,0 | 0,0 | 0,0 |
| Geschwister: fleißig | 0,0 | 0,0 | 0,0 | 0,0 |

## Etwas zu tun? Handgriffe je Besuch

Gezählt werden wache Besuche nach dem Schlüpfen. Ein Handgriff ist angenommene Pflege außer Streicheln (das geht immer). „Beschäftigt“: Minuten vom Ankommen bis zum letzten Handgriff. „Leer“: wache Besuche ohne einen einzigen Handgriff. „Schlafend angetroffen“: Anteil aller Besuche nach dem Schlüpfen, bei denen Mochipo schlief – sie zählen in den übrigen Spalten nicht mit, dort gibt es außer dem Licht nichts zu tun.

| Profil | Stufe | Besuche | Handgriffe je Besuch | beschäftigt, Minuten | leer | schlafend angetroffen |
| --- | --- | --- | --- | --- | --- | --- |
| Schulkind | Baby | 282 | 7,7 | 2,1 | 0 % |  |
|  | Kind | 1171 | 4,5 | 2,2 | 0 % |  |
|  | Jugend | 2931 | 4,2 | 2,2 | 0 % |  |
|  | Erwachsen | 18168 | 3,9 | 2,1 | 0 % |  |
|  | Senior | 2491 | 3,9 | 2,1 | 0 % |  |
|  | alle | 25043 | 4,0 | 2,1 | 0 % | 5 % |
| Berufstätig | Baby | 203 | 9,3 | 2,0 | 0 % |  |
|  | Kind | 742 | 5,7 | 2,1 | 0 % |  |
|  | Jugend | 1860 | 5,3 | 2,2 | 0 % |  |
|  | Erwachsen | 13551 | 4,8 | 2,0 | 0 % |  |
|  | Senior | 1811 | 4,9 | 2,0 | 0 % |  |
|  | alle | 18167 | 4,9 | 2,0 | 0 % | 14 % |
| Dreimal am Tag | Baby | 149 | 8,7 | 2,0 | 0 % |  |
|  | Kind | 736 | 5,8 | 2,0 | 0 % |  |
|  | Jugend | 2113 | 5,3 | 1,9 | 0 % |  |
|  | Erwachsen | 10863 | 5,2 | 1,9 | 0 % |  |
|  | Senior | 1508 | 5,1 | 1,9 | 0 % |  |
|  | alle | 15369 | 5,2 | 1,9 | 0 % | 2 % |
| Snack-Fan | Baby | 247 | 7,5 | 2,3 | 0 % |  |
|  | Kind | 1041 | 4,5 | 2,2 | 0 % |  |
|  | Jugend | 2809 | 4,0 | 2,0 | 0 % |  |
|  | Erwachsen | 14698 | 3,9 | 2,0 | 0 % |  |
|  | Senior | 2007 | 3,8 | 2,0 | 0 % |  |
|  | alle | 20802 | 3,9 | 2,1 | 0 % | 1 % |
| Vergesslich | Baby | 101 | 8,2 | 1,7 | 0 % |  |
|  | Kind | 506 | 6,4 | 2,0 | 0 % |  |
|  | Jugend | 1354 | 6,0 | 1,8 | 0 % |  |
|  | Erwachsen | 4411 | 5,7 | 1,8 | 0 % |  |
|  | Senior | 1029 | 5,8 | 1,8 | 0 % |  |
|  | alle | 7401 | 5,9 | 1,8 | 0 % | 3 % |
| Wochenendpause | Baby | 206 | 9,1 | 2,0 | 0 % |  |
|  | Kind | 754 | 5,6 | 2,1 | 0 % |  |
|  | Jugend | 1749 | 5,5 | 2,2 | 0 % |  |
|  | Erwachsen | 13730 | 4,7 | 1,9 | 0 % |  |
|  | Senior | 1847 | 4,7 | 1,9 | 0 % |  |
|  | alle | 18286 | 4,9 | 1,9 | 0 % | 17 % |
| Spielkind | Baby | 454 | 7,3 | 2,2 | 0 % |  |
|  | Kind | 1505 | 4,1 | 2,2 | 0 % |  |
|  | Jugend | 4280 | 3,7 | 2,1 | 0 % |  |
|  | Erwachsen | 23242 | 3,6 | 2,1 | 0 % |  |
|  | Senior | 3157 | 3,6 | 2,0 | 0 % |  |
|  | alle | 32638 | 3,7 | 2,1 | 0 % | 2 % |
| Kuschler | Baby | 251 | 5,3 | 2,0 | 0 % |  |
|  | Kind | 1204 | 3,3 | 1,9 | 0 % |  |
|  | Jugend | 2793 | 3,1 | 1,9 | 0 % |  |
|  | Erwachsen | 14802 | 3,1 | 1,9 | 0 % |  |
|  | Senior | 1996 | 3,1 | 1,9 | 0 % |  |
|  | alle | 21046 | 3,1 | 1,9 | 0 % | 0 % |
| Kuschler, dreimal | Baby | 152 | 5,1 | 2,0 | 0 % |  |
|  | Kind | 748 | 4,0 | 1,8 | 0 % |  |
|  | Jugend | 2093 | 3,8 | 1,9 | 0 % |  |
|  | Erwachsen | 9613 | 3,7 | 1,9 | 0 % |  |
|  | Senior | 1502 | 3,6 | 1,9 | 0 % |  |
|  | alle | 14108 | 3,7 | 1,9 | 0 % | 2 % |
| Nascher | Baby | 261 | 6,5 | 1,6 | 0 % |  |
|  | Kind | 1186 | 3,6 | 1,2 | 0 % |  |
|  | Jugend | 2802 | 3,2 | 1,2 | 0 % |  |
|  | Erwachsen | 13318 | 3,1 | 1,2 | 0 % |  |
|  | Senior | 2010 | 3,1 | 1,1 | 0 % |  |
|  | alle | 19577 | 3,2 | 1,2 | 0 % | 1 % |
| Streng | Baby | 153 | 7,1 | 1,7 | 0 % |  |
|  | Kind | 754 | 5,3 | 1,8 | 0 % |  |
|  | Jugend | 2097 | 5,0 | 1,8 | 0 % |  |
|  | Erwachsen | 10133 | 4,9 | 1,8 | 0 % |  |
|  | Senior | 1505 | 5,0 | 1,8 | 0 % |  |
|  | alle | 14642 | 5,0 | 1,8 | 0 % | 2 % |
| Lässt alles durchgehen | Baby | 144 | 5,0 | 2,1 | 0 % |  |
|  | Kind | 763 | 3,9 | 1,9 | 0 % |  |
|  | Jugend | 2095 | 3,7 | 1,7 | 0 % |  |
|  | Erwachsen | 4804 | 3,6 | 1,7 | 0 % |  |
|  | Senior | 1505 | 3,6 | 1,7 | 0 % |  |
|  | alle | 9311 | 3,7 | 1,7 | 0 % | 3 % |
| Nachteule | Baby | 60 | 9,4 | 2,7 | 0 % |  |
|  | Kind | 587 | 5,0 | 2,4 | 1 % |  |
|  | Jugend | 1742 | 4,8 | 2,3 | 2 % |  |
|  | Erwachsen | 7120 | 4,1 | 2,2 | 3 % |  |
|  | Senior | 1631 | 4,2 | 2,2 | 4 % |  |
|  | alle | 11140 | 4,3 | 2,2 | 3 % | 27 % |
| Geschwister: flink | Baby | 282 | 7,7 | 2,2 | 0 % |  |
|  | Kind | 1173 | 4,5 | 2,1 | 0 % |  |
|  | Jugend | 2951 | 4,3 | 2,2 | 0 % |  |
|  | Erwachsen | 18136 | 3,9 | 2,0 | 0 % |  |
|  | Senior | 2507 | 3,9 | 2,1 | 0 % |  |
|  | alle | 25049 | 4,0 | 2,1 | 0 % | 5 % |
| Geschwister: neugierig | Baby | 283 | 7,8 | 2,1 | 0 % |  |
|  | Kind | 1156 | 4,9 | 2,2 | 0 % |  |
|  | Jugend | 2938 | 4,5 | 2,2 | 0 % |  |
|  | Erwachsen | 18148 | 4,2 | 2,1 | 0 % |  |
|  | Senior | 2498 | 4,2 | 2,1 | 0 % |  |
|  | alle | 25023 | 4,3 | 2,1 | 0 % | 5 % |
| Geschwister: Wasserratte | Baby | 294 | 7,9 | 2,0 | 0 % |  |
|  | Kind | 1166 | 4,8 | 2,2 | 0 % |  |
|  | Jugend | 2936 | 4,6 | 2,2 | 0 % |  |
|  | Erwachsen | 18145 | 4,2 | 2,1 | 0 % |  |
|  | Senior | 2488 | 4,2 | 2,1 | 0 % |  |
|  | alle | 25029 | 4,3 | 2,1 | 0 % | 5 % |
| Geschwister: fleißig | Baby | 286 | 7,6 | 2,1 | 0 % |  |
|  | Kind | 1169 | 4,0 | 2,1 | 0 % |  |
|  | Jugend | 2939 | 3,8 | 2,2 | 0 % |  |
|  | Erwachsen | 18199 | 3,5 | 2,0 | 0 % |  |
|  | Senior | 2488 | 3,5 | 2,0 | 0 % |  |
|  | alle | 25081 | 3,6 | 2,1 | 0 % | 5 % |

## Gewicht

Gemessen beim Ankommen, bei wachen Besuchen nach dem Schlüpfen, in Prozent vom Normalgewicht der Stufe (M2.18). Je Stufe das Mittel, dahinter der Anteil der Besuche, bei denen Mochipo rundlich (r) oder leicht (l) war.

| Profil | Baby | Kind | Jugend | Erwachsen | Senior |
| --- | --- | --- | --- | --- | --- |
| Schulkind | 99 % · r 1 % · l 0 % | 106 % · r 6 % · l 0 % | 108 % · r 10 % · l 0 % | 109 % · r 12 % · l 0 % | 108 % · r 12 % · l 0 % |
| Berufstätig | 96 % · r 0 % · l 0 % | 104 % · r 3 % · l 0 % | 106 % · r 7 % · l 0 % | 107 % · r 10 % · l 0 % | 108 % · r 11 % · l 0 % |
| Dreimal am Tag | 96 % · r 0 % · l 0 % | 103 % · r 4 % · l 0 % | 108 % · r 11 % · l 0 % | 110 % · r 15 % · l 0 % | 111 % · r 16 % · l 0 % |
| Snack-Fan | 122 % · r 30 % · l 0 % | 165 % · r 94 % · l 0 % | 195 % · r 100 % · l 0 % | 205 % · r 100 % · l 0 % | 205 % · r 100 % · l 0 % |
| Vergesslich | 96 % · r 0 % · l 8 % | 90 % · r 3 % · l 33 % | 91 % · r 2 % · l 31 % | 95 % · r 4 % · l 24 % | 95 % · r 5 % · l 26 % |
| Wochenendpause | 96 % · r 0 % · l 0 % | 104 % · r 5 % · l 0 % | 106 % · r 9 % · l 0 % | 108 % · r 12 % · l 0 % | 107 % · r 10 % · l 0 % |
| Spielkind | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % |
| Kuschler | 103 % · r 1 % · l 0 % | 118 % · r 11 % · l 0 % | 122 % · r 18 % · l 0 % | 122 % · r 18 % · l 0 % | 121 % · r 14 % · l 0 % |
| Kuschler, dreimal | 98 % · r 0 % · l 0 % | 104 % · r 0 % · l 0 % | 113 % · r 3 % · l 0 % | 118 % · r 10 % · l 0 % | 117 % · r 7 % · l 0 % |
| Nascher | 141 % · r 60 % · l 0 % | 225 % · r 100 % · l 0 % | 236 % · r 100 % · l 0 % | 236 % · r 100 % · l 0 % | 237 % · r 100 % · l 0 % |
| Streng | 92 % · r 0 % · l 0 % | 99 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % |
| Lässt alles durchgehen | 94 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % |
| Nachteule | 70 % · r 0 % · l 93 % | 71 % · r 0 % · l 86 % | 65 % · r 0 % · l 89 % | 73 % · r 0 % · l 68 % | 74 % · r 0 % · l 63 % |
| Geschwister: flink | 98 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % |
| Geschwister: neugierig | 98 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % |
| Geschwister: Wasserratte | 98 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % |
| Geschwister: fleißig | 98 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % |

## Erziehung (M3.22)

Median der Erziehung beim Ankommen: angeboren, an gelebten Tagen (Ende der Jugend ist Tag 11), beim letzten Besuch in der Jugend. Dahinter, wann sie zum ersten Mal voll war (Median der Leben, die es schaffen, und ihr Anteil), und woher sie kam: je Leben im Mittel, wie oft jeder Faktor zählte. Ziel (BG): Wer pflegt, erreicht 100 % frühestens gegen Ende der Jugend; frech wird man vor allem durch Nachgeben.

| Profil | Start | Tag 2 | Tag 5 | Tag 8 | Tag 11 | Tag 20 | Ende Jugend | voll ab Tag | Nein | Loben | Bett | Kunststück | Trost | Mahlzeit | Nachgeben |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Schulkind | 30 % | 48 % | 74 % | 100 % | 100 % | 100 % | 100 % | 7,5 · 100 % | 14,7 | 84,4 | 52,9 | 32,4 | 31,7 | 45,3 | 3,3 |
| Berufstätig | 30 % | 45 % | 66 % | 85 % | 100 % | 100 % | 100 % | 10,3 · 100 % | 5,7 | 73,2 | 48,7 | 31,4 | 29,1 | 45,3 | 1,4 |
| Dreimal am Tag | 30 % | 40 % | 65 % | 88 % | 100 % | 100 % | 100 % | 9,2 · 100 % | 3,4 | 63,6 | 48,9 | 29,4 | 27,1 | 43,8 | 0,7 |
| Snack-Fan | 30 % | 38 % | 58 % | 76 % | 95 % | 100 % | 95 % | 11,5 · 100 % | 9,5 | 45,5 | 50,1 | 20,8 | 17,3 | 21,0 | 2,4 |
| Vergesslich | 30 % | 37 % | 47 % | 62 % | 76 % | 100 % | 76 % | 15,8 · 100 % | 1,8 | 24,2 | 23,1 | 16,3 | 16,0 | 28,2 | 1,8 |
| Wochenendpause | 30 % | 47 % | 69 % | 87 % | 100 % | 100 % | 100 % | 9,5 · 100 % | 4,4 | 72,7 | 58,0 | 30,8 | 29,2 | 45,8 | 1,0 |
| Spielkind | 30 % | 52 % | 77 % | 100 % | 100 % | 100 % | 100 % | 7,2 · 100 % | 23,0 | 112,9 | 53,0 | 31,3 | 0,0 | 53,3 | 5,8 |
| Kuschler | 30 % | 37 % | 49 % | 60 % | 70 % | 100 % | 70 % | 19,2 · 100 % | 9,0 | 7,1 | 52,3 | 0,0 | 0,0 | 47,9 | 2,5 |
| Kuschler, dreimal | 30 % | 32 % | 40 % | 50 % | 61 % | 90 % | 61 % | 23,5 · 100 % | 3,0 | 2,3 | 44,1 | 0,0 | 0,0 | 43,7 | 0,6 |
| Nascher | 30 % | 38 % | 54 % | 68 % | 78 % | 100 % | 78 % | 16,5 · 100 % | 10,1 | 26,0 | 48,6 | 0,0 | 0,0 | 5,0 | 2,3 |
| Streng | 30 % | 39 % | 64 % | 83 % | 100 % | 100 % | 100 % | 10,1 · 100 % | 3,5 | 67,3 | 46,6 | 27,5 | 0,0 | 50,3 | 0,0 |
| Lässt alles durchgehen | 30 % | 29 % | 34 % | 37 % | 41 % | 64 % | 41 % | 26,0 · 47 % | 0,0 | 0,0 | 28,3 | 0,0 | 0,0 | 31,2 | 3,0 |
| Nachteule | 30 % | 36 % | 53 % | 69 % | 85 % | 100 % | 85 % | 13,1 · 100 % | 5,7 | 40,9 | 0,0 | 19,1 | 17,6 | 32,8 | 1,5 |
| Geschwister: flink | 30 % | 48 % | 74 % | 100 % | 100 % | 100 % | 100 % | 7,3 · 100 % | 14,9 | 84,2 | 52,8 | 26,5 | 31,3 | 48,0 | 3,7 |
| Geschwister: neugierig | 30 % | 48 % | 74 % | 100 % | 100 % | 100 % | 100 % | 6,6 · 100 % | 14,0 | 102,5 | 52,9 | 26,1 | 37,5 | 48,0 | 3,9 |
| Geschwister: Wasserratte | 30 % | 51 % | 78 % | 100 % | 100 % | 100 % | 100 % | 6,5 · 100 % | 14,3 | 103,2 | 52,8 | 25,7 | 37,8 | 48,0 | 3,9 |
| Geschwister: fleißig | 30 % | 47 % | 72 % | 99 % | 100 % | 100 % | 100 % | 8,0 · 100 % | 14,3 | 60,5 | 52,8 | 50,7 | 23,2 | 47,8 | 3,7 |

## Formen

Jede Form des Katalogs nach dem Ei mit den Profilen, die sie erreichen, und dem Anteil ihrer Leben. Prüfpunkt P1 verlangt, dass jede Form von mindestens einem Bot erreicht wird.

Alle 23 Formen nach dem Ei werden erreicht.

| Form | Stufe | erreicht von |
| --- | --- | --- |
| `baby` | baby | Schulkind 100 %, Berufstätig 100 %, Dreimal am Tag 100 %, Snack-Fan 100 %, Vergesslich 100 %, Wochenendpause 100 %, Spielkind 100 %, Kuschler 100 %, Kuschler, dreimal 100 %, Nascher 100 %, Streng 100 %, Lässt alles durchgehen 100 %, Nachteule 100 %, Geschwister: flink 100 %, Geschwister: neugierig 100 %, Geschwister: Wasserratte 100 %, Geschwister: fleißig 100 % |
| `child-balanced` | child | Schulkind 12 %, Berufstätig 11 %, Dreimal am Tag 7 %, Snack-Fan 2 %, Vergesslich 18 %, Wochenendpause 10 %, Kuschler 26 %, Kuschler, dreimal 26 %, Streng 9 %, Lässt alles durchgehen 23 %, Nachteule 18 %, Geschwister: flink 3 %, Geschwister: neugierig 6 %, Geschwister: Wasserratte 7 %, Geschwister: fleißig 8 % |
| `child-lively` | child | Schulkind 55 %, Berufstätig 54 %, Dreimal am Tag 60 %, Snack-Fan 1 %, Vergesslich 49 %, Wochenendpause 50 %, Spielkind 97 %, Kuschler 20 %, Kuschler, dreimal 37 %, Streng 67 %, Lässt alles durchgehen 77 %, Nachteule 56 %, Geschwister: flink 92 %, Geschwister: neugierig 84 %, Geschwister: Wasserratte 11 %, Geschwister: fleißig 60 % |
| `child-gentle` | child | Schulkind 14 %, Berufstätig 16 %, Dreimal am Tag 17 %, Snack-Fan 97 %, Vergesslich 17 %, Wochenendpause 15 %, Kuschler 54 %, Kuschler, dreimal 37 %, Nascher 100 %, Nachteule 8 %, Geschwister: flink 2 %, Geschwister: neugierig 5 %, Geschwister: Wasserratte 7 %, Geschwister: fleißig 9 % |
| `child-splashy` | child | Schulkind 19 %, Berufstätig 19 %, Dreimal am Tag 16 %, Vergesslich 16 %, Wochenendpause 25 %, Spielkind 3 %, Streng 24 %, Nachteule 18 %, Geschwister: flink 3 %, Geschwister: neugierig 5 %, Geschwister: Wasserratte 75 %, Geschwister: fleißig 23 % |
| `teen-balanced` | teen | Schulkind 14 %, Berufstätig 8 %, Dreimal am Tag 9 %, Vergesslich 9 %, Wochenendpause 9 %, Kuschler 5 %, Kuschler, dreimal 13 %, Streng 16 %, Lässt alles durchgehen 27 %, Nachteule 12 %, Geschwister: flink 1 %, Geschwister: neugierig 6 %, Geschwister: Wasserratte 6 %, Geschwister: fleißig 11 % |
| `teen-wild` | teen | Schulkind 23 %, Berufstätig 23 %, Dreimal am Tag 17 %, Vergesslich 14 %, Wochenendpause 20 %, Spielkind 100 %, Kuschler, dreimal 2 %, Streng 37 %, Lässt alles durchgehen 68 %, Nachteule 28 %, Geschwister: flink 95 %, Geschwister: neugierig 6 %, Geschwister: Wasserratte 2 %, Geschwister: fleißig 3 % |
| `teen-gentle` | teen | Schulkind 1 %, Kuschler 87 %, Kuschler, dreimal 76 %, Lässt alles durchgehen 4 % |
| `teen-round` | teen | Schulkind 13 %, Berufstätig 18 %, Dreimal am Tag 20 %, Snack-Fan 100 %, Vergesslich 19 %, Wochenendpause 15 %, Kuschler 8 %, Kuschler, dreimal 9 %, Nascher 100 %, Nachteule 13 %, Geschwister: flink 1 %, Geschwister: Wasserratte 1 %, Geschwister: fleißig 1 % |
| `teen-explorer` | teen | Schulkind 30 %, Berufstätig 30 %, Dreimal am Tag 37 %, Vergesslich 37 %, Wochenendpause 37 %, Streng 33 %, Lässt alles durchgehen 1 %, Nachteule 33 %, Geschwister: flink 3 %, Geschwister: neugierig 87 %, Geschwister: fleißig 85 % |
| `teen-splashy` | teen | Schulkind 19 %, Berufstätig 21 %, Dreimal am Tag 17 %, Vergesslich 21 %, Wochenendpause 19 %, Streng 14 %, Nachteule 14 %, Geschwister: neugierig 1 %, Geschwister: Wasserratte 91 % |
| `secret-star` | adult | Geschwister: neugierig 1 % |
| `secret-heart` | adult | Kuschler 83 % |
| `secret-moon` | adult | Nachteule 24 % |
| `adult-playful` | adult | Schulkind 25 %, Berufstätig 24 %, Dreimal am Tag 15 %, Vergesslich 15 %, Wochenendpause 22 %, Spielkind 100 %, Streng 23 %, Lässt alles durchgehen 18 %, Nachteule 13 %, Geschwister: flink 98 % |
| `adult-gourmand` | adult | Schulkind 14 %, Berufstätig 16 %, Dreimal am Tag 21 %, Snack-Fan 100 %, Vergesslich 20 %, Wochenendpause 17 %, Kuschler, dreimal 9 %, Nascher 100 %, Nachteule 11 % |
| `adult-explorer` | adult | Schulkind 16 %, Berufstätig 14 %, Dreimal am Tag 14 %, Vergesslich 16 %, Wochenendpause 20 %, Streng 14 %, Nachteule 9 %, Geschwister: neugierig 94 % |
| `adult-swimmer` | adult | Schulkind 18 %, Berufstätig 19 %, Dreimal am Tag 18 %, Vergesslich 24 %, Wochenendpause 19 %, Streng 16 %, Nachteule 12 %, Geschwister: Wasserratte 94 % |
| `adult-acrobat` | adult | Schulkind 16 %, Berufstätig 22 %, Dreimal am Tag 25 %, Vergesslich 19 %, Wochenendpause 19 %, Streng 21 %, Lässt alles durchgehen 15 %, Nachteule 19 %, Geschwister: fleißig 98 % |
| `adult-cuddly` | adult | Schulkind 1 %, Kuschler 15 %, Kuschler, dreimal 84 %, Lässt alles durchgehen 19 %, Nachteule 3 % |
| `adult-dutiful` | adult | Schulkind 10 %, Berufstätig 5 %, Dreimal am Tag 7 %, Vergesslich 4 %, Wochenendpause 3 %, Kuschler, dreimal 1 %, Streng 26 %, Lässt alles durchgehen 2 %, Nachteule 5 %, Geschwister: flink 2 %, Geschwister: neugierig 5 %, Geschwister: Wasserratte 6 %, Geschwister: fleißig 2 % |
| `adult-rascal` | adult | Lässt alles durchgehen 14 % |
| `adult-balanced` | adult | Vergesslich 2 %, Kuschler 2 %, Kuschler, dreimal 6 %, Lässt alles durchgehen 32 %, Nachteule 4 % |

## Eigenart (M3.13, Zielwerte AX5)

Geschwister haben denselben Alltag wie das Schulkind und je einen anderen Liebling. Je Paar: Anteil der Startwerte, bei denen die Erwachsenenformen verschieden sind (Ziel: mindestens die Hälfte).

| Geschwister | verschieden |
| --- | --- |
| Geschwister: flink – Geschwister: neugierig | 100 % |
| Geschwister: flink – Geschwister: Wasserratte | 100 % |
| Geschwister: flink – Geschwister: fleißig | 100 % |
| Geschwister: neugierig – Geschwister: Wasserratte | 100 % |
| Geschwister: neugierig – Geschwister: fleißig | 100 % |
| Geschwister: Wasserratte – Geschwister: fleißig | 100 % |

Je Alltags- und Geschwisterprofil: die häufigste Form jeder Stufe (Ziel: höchstens 60 %) und der Anteil der Geheimformen (Ziel: unter 10 %).

| Profil | Kind | Jugend | Erwachsen | Geheimformen |
| --- | --- | --- | --- | --- |
| Schulkind | `child-lively` 55 % | `teen-explorer` 30 % | `adult-playful` 25 % | 0 % |
| Berufstätig | `child-lively` 54 % | `teen-explorer` 30 % | `adult-playful` 24 % | 0 % |
| Dreimal am Tag | `child-lively` 60 % | `teen-explorer` 37 % | `adult-acrobat` 25 % | 0 % |
| Snack-Fan | `child-gentle` 97 % | `teen-round` 100 % | `adult-gourmand` 100 % | 0 % |
| Vergesslich | `child-lively` 49 % | `teen-explorer` 37 % | `adult-swimmer` 24 % | 0 % |
| Wochenendpause | `child-lively` 50 % | `teen-explorer` 37 % | `adult-playful` 22 % | 0 % |
| Geschwister: flink | `child-lively` 92 % | `teen-wild` 95 % | `adult-playful` 98 % | 0 % |
| Geschwister: neugierig | `child-lively` 84 % | `teen-explorer` 87 % | `adult-explorer` 94 % | 1 % |
| Geschwister: Wasserratte | `child-splashy` 75 % | `teen-splashy` 91 % | `adult-swimmer` 94 % | 0 % |
| Geschwister: fleißig | `child-lively` 60 % | `teen-explorer` 85 % | `adult-acrobat` 98 % | 0 % |

## Prüfung der Bots

Abgelehnte Handgriffe aller Bots zusammen (meist beginnt zwischen zwei Handgriffen die Schlafenszeit): `give-in: asleep` 1×, `meal: dead` 1×, `meal: sick` 1151×, `play: dead` 3×, `praise: asleep` 43×, `scold: asleep` 3×, `snack: dead` 1×, `snack: sick` 886×, `stroke: asleep` 5×, `stroke: dead` 4×, `toy: asleep` 6×, `toy: dead` 2×, `wash: asleep` 4×, `wash: dead` 1×.
