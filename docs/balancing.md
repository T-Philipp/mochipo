# Balancing – Lebenslauf-Simulator

Erzeugt mit `npm run lifesim` (M1.11). **Nicht von Hand ändern** – nach jeder Änderung an `src/core/balance.ts` oder an den Regeln neu erzeugen und den Unterschied ansehen.

Regelversion 11 · 100 Startwerte je Profil · jedes Leben beginnt an einem Montag im Januar (UTC+1) mit dem ersten Besuch.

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
| Schulkind | 53,0 (51,5–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,1 | 100 % |
| Berufstätig | 53,0 (50,0–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,1 | 96 % |
| Dreimal am Tag | 51,5 (51,5–53,0) | 51,5 | 100 | 0 | 0 | 0 | 1,0 | 0,0 | 0 % |
| Snack-Fan | 53,0 (51,5–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 3,0 | 100 % |
| Vergesslich | 37,0 (10,2–38,0) | 37,0 | 96 | 4 | 0 | 0 | 30,0 | 2,4 | 0 % |
| Wochenendpause | 53,0 (50,0–53,1) | 73,0 | 100 | 0 | 0 | 0 | 0,0 | 0,1 | 67 % |
| Spielkind | 53,0 (53,0–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 0 % |
| Kuschler | 53,0 (53,0–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 94 % |
| Kuschler, dreimal | 47,0 (42,5–51,5) | 47,0 | 100 | 0 | 0 | 0 | 4,0 | 0,0 | 0 % |
| Nascher | 49,0 (47,5–51,0) | 49,0 | 100 | 0 | 0 | 0 | 0,0 | 25,6 | 0 % |
| Streng | 50,0 (45,5–53,0) | 50,0 | 100 | 0 | 0 | 0 | 2,0 | 0,0 | 0 % |
| Lässt alles durchgehen | 32,0 (32,0–32,0) | 32,0 | 100 | 0 | 0 | 0 | 33,0 | 0,0 | 0 % |
| Nachteule | 38,0 (38,0–38,0) | 38,0 | 100 | 0 | 0 | 0 | 46,0 | 7,2 | 0 % |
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
| Vergesslich | 10,3 | 8,0 | 0,0 | 12,2 |
| Wochenendpause | 0,0 | 0,0 | 0,0 | 0,0 |
| Spielkind | 0,0 | 0,0 | 0,0 | 0,0 |
| Kuschler | 0,0 | 0,0 | 0,0 | 0,0 |
| Kuschler, dreimal | 0,0 | 3,2 | 0,0 | 0,4 |
| Nascher | 0,0 | 0,0 | 0,0 | 0,0 |
| Streng | 0,0 | 1,7 | 0,0 | 0,5 |
| Lässt alles durchgehen | 0,0 | 32,1 | 0,0 | 0,5 |
| Nachteule | 29,3 | 6,0 | 0,0 | 10,6 |
| Geschwister: flink | 0,0 | 0,0 | 0,0 | 0,0 |
| Geschwister: neugierig | 0,0 | 0,0 | 0,0 | 0,0 |
| Geschwister: Wasserratte | 0,0 | 0,0 | 0,0 | 0,0 |
| Geschwister: fleißig | 0,0 | 0,0 | 0,0 | 0,0 |

## Etwas zu tun? Handgriffe je Besuch

Gezählt werden wache Besuche nach dem Schlüpfen. Ein Handgriff ist angenommene Pflege außer Streicheln (das geht immer). „Beschäftigt“: Minuten vom Ankommen bis zum letzten Handgriff. „Leer“: wache Besuche ohne einen einzigen Handgriff. „Schlafend angetroffen“: Anteil aller Besuche nach dem Schlüpfen, bei denen Mochipo schlief – sie zählen in den übrigen Spalten nicht mit, dort gibt es außer dem Licht nichts zu tun.

| Profil | Stufe | Besuche | Handgriffe je Besuch | beschäftigt, Minuten | leer | schlafend angetroffen |
| --- | --- | --- | --- | --- | --- | --- |
| Schulkind | Baby | 281 | 7,9 | 2,1 | 0 % |  |
|  | Kind | 1167 | 4,5 | 2,2 | 0 % |  |
|  | Jugend | 2933 | 4,3 | 2,2 | 0 % |  |
|  | Erwachsen | 18171 | 3,9 | 2,1 | 0 % |  |
|  | Senior | 2499 | 3,9 | 2,0 | 0 % |  |
|  | alle | 25051 | 4,0 | 2,1 | 0 % | 5 % |
| Berufstätig | Baby | 203 | 9,7 | 2,0 | 0 % |  |
|  | Kind | 746 | 5,8 | 2,0 | 0 % |  |
|  | Jugend | 1856 | 5,5 | 2,2 | 0 % |  |
|  | Erwachsen | 13526 | 4,9 | 2,0 | 0 % |  |
|  | Senior | 1816 | 4,9 | 2,0 | 0 % |  |
|  | alle | 18147 | 5,0 | 2,0 | 0 % | 14 % |
| Dreimal am Tag | Baby | 140 | 9,3 | 2,1 | 0 % |  |
|  | Kind | 744 | 5,9 | 2,0 | 0 % |  |
|  | Jugend | 2104 | 5,4 | 1,9 | 0 % |  |
|  | Erwachsen | 10874 | 5,3 | 1,9 | 0 % |  |
|  | Senior | 1496 | 5,3 | 1,8 | 0 % |  |
|  | alle | 15358 | 5,3 | 1,9 | 0 % | 2 % |
| Snack-Fan | Baby | 250 | 7,6 | 2,3 | 0 % |  |
|  | Kind | 1050 | 4,4 | 2,2 | 0 % |  |
|  | Jugend | 2805 | 4,0 | 2,0 | 0 % |  |
|  | Erwachsen | 14692 | 3,9 | 2,0 | 0 % |  |
|  | Senior | 1995 | 3,8 | 2,0 | 0 % |  |
|  | alle | 20792 | 4,0 | 2,1 | 0 % | 1 % |
| Vergesslich | Baby | 110 | 8,5 | 1,8 | 0 % |  |
|  | Kind | 533 | 6,5 | 1,9 | 0 % |  |
|  | Jugend | 1373 | 6,0 | 1,8 | 0 % |  |
|  | Erwachsen | 4217 | 5,9 | 1,8 | 0 % |  |
|  | Senior | 985 | 5,9 | 1,8 | 0 % |  |
|  | alle | 7218 | 6,0 | 1,8 | 0 % | 2 % |
| Wochenendpause | Baby | 204 | 9,6 | 2,0 | 0 % |  |
|  | Kind | 761 | 5,7 | 2,1 | 0 % |  |
|  | Jugend | 1759 | 5,6 | 2,3 | 0 % |  |
|  | Erwachsen | 13660 | 4,8 | 1,9 | 0 % |  |
|  | Senior | 1873 | 4,8 | 1,9 | 0 % |  |
|  | alle | 18257 | 5,0 | 2,0 | 0 % | 18 % |
| Spielkind | Baby | 454 | 7,2 | 2,2 | 0 % |  |
|  | Kind | 1498 | 4,1 | 2,2 | 0 % |  |
|  | Jugend | 4282 | 3,7 | 2,1 | 0 % |  |
|  | Erwachsen | 23242 | 3,6 | 2,0 | 0 % |  |
|  | Senior | 3143 | 3,7 | 2,0 | 0 % |  |
|  | alle | 32619 | 3,7 | 2,1 | 0 % | 2 % |
| Kuschler | Baby | 251 | 5,3 | 2,0 | 0 % |  |
|  | Kind | 1203 | 3,3 | 1,9 | 0 % |  |
|  | Jugend | 2794 | 3,1 | 1,9 | 0 % |  |
|  | Erwachsen | 14801 | 3,1 | 1,9 | 0 % |  |
|  | Senior | 1996 | 3,1 | 1,9 | 0 % |  |
|  | alle | 21045 | 3,1 | 1,9 | 0 % | 0 % |
| Kuschler, dreimal | Baby | 152 | 5,1 | 2,0 | 0 % |  |
|  | Kind | 749 | 4,0 | 1,8 | 0 % |  |
|  | Jugend | 2093 | 3,8 | 1,8 | 0 % |  |
|  | Erwachsen | 9515 | 3,7 | 1,9 | 0 % |  |
|  | Senior | 1499 | 3,7 | 1,9 | 0 % |  |
|  | alle | 14008 | 3,7 | 1,9 | 0 % | 2 % |
| Nascher | Baby | 262 | 6,5 | 1,7 | 0 % |  |
|  | Kind | 1188 | 3,5 | 1,2 | 0 % |  |
|  | Jugend | 2813 | 3,1 | 1,2 | 0 % |  |
|  | Erwachsen | 13289 | 3,1 | 1,2 | 0 % |  |
|  | Senior | 1998 | 3,1 | 1,1 | 0 % |  |
|  | alle | 19550 | 3,2 | 1,2 | 0 % | 1 % |
| Streng | Baby | 153 | 7,1 | 1,7 | 0 % |  |
|  | Kind | 755 | 5,3 | 1,8 | 0 % |  |
|  | Jugend | 2102 | 5,0 | 1,8 | 0 % |  |
|  | Erwachsen | 10120 | 4,9 | 1,8 | 0 % |  |
|  | Senior | 1497 | 4,9 | 1,8 | 0 % |  |
|  | alle | 14627 | 5,0 | 1,8 | 0 % | 2 % |
| Lässt alles durchgehen | Baby | 144 | 5,0 | 2,1 | 0 % |  |
|  | Kind | 760 | 4,0 | 1,9 | 0 % |  |
|  | Jugend | 2093 | 3,8 | 1,7 | 0 % |  |
|  | Erwachsen | 4804 | 3,6 | 1,7 | 0 % |  |
|  | Senior | 1502 | 3,6 | 1,7 | 0 % |  |
|  | alle | 9303 | 3,7 | 1,7 | 0 % | 3 % |
| Nachteule | Baby | 55 | 9,5 | 2,7 | 0 % |  |
|  | Kind | 592 | 5,3 | 2,4 | 1 % |  |
|  | Jugend | 1721 | 4,9 | 2,3 | 2 % |  |
|  | Erwachsen | 7125 | 4,2 | 2,2 | 3 % |  |
|  | Senior | 1622 | 4,2 | 2,2 | 3 % |  |
|  | alle | 11115 | 4,4 | 2,2 | 3 % | 27 % |
| Geschwister: flink | Baby | 292 | 8,0 | 2,2 | 0 % |  |
|  | Kind | 1172 | 4,6 | 2,1 | 0 % |  |
|  | Jugend | 2948 | 4,3 | 2,1 | 0 % |  |
|  | Erwachsen | 18170 | 3,9 | 2,0 | 0 % |  |
|  | Senior | 2508 | 3,9 | 2,0 | 0 % |  |
|  | alle | 25090 | 4,0 | 2,1 | 0 % | 5 % |
| Geschwister: neugierig | Baby | 282 | 8,3 | 2,0 | 0 % |  |
|  | Kind | 1176 | 4,9 | 2,2 | 0 % |  |
|  | Jugend | 2941 | 4,5 | 2,2 | 0 % |  |
|  | Erwachsen | 18142 | 4,2 | 2,1 | 0 % |  |
|  | Senior | 2490 | 4,2 | 2,1 | 0 % |  |
|  | alle | 25031 | 4,4 | 2,1 | 0 % | 5 % |
| Geschwister: Wasserratte | Baby | 294 | 8,3 | 2,0 | 0 % |  |
|  | Kind | 1148 | 4,8 | 2,1 | 0 % |  |
|  | Jugend | 2955 | 4,6 | 2,2 | 0 % |  |
|  | Erwachsen | 18141 | 4,2 | 2,1 | 0 % |  |
|  | Senior | 2489 | 4,2 | 2,1 | 0 % |  |
|  | alle | 25027 | 4,4 | 2,1 | 0 % | 5 % |
| Geschwister: fleißig | Baby | 292 | 7,9 | 2,1 | 0 % |  |
|  | Kind | 1157 | 4,0 | 2,1 | 0 % |  |
|  | Jugend | 2945 | 3,8 | 2,2 | 0 % |  |
|  | Erwachsen | 18150 | 3,5 | 2,0 | 0 % |  |
|  | Senior | 2500 | 3,5 | 2,0 | 0 % |  |
|  | alle | 25044 | 3,6 | 2,1 | 0 % | 5 % |

## Gewicht

Gemessen beim Ankommen, bei wachen Besuchen nach dem Schlüpfen, in Prozent vom Normalgewicht der Stufe (M2.18). Je Stufe das Mittel, dahinter der Anteil der Besuche, bei denen Mochipo rundlich (r) oder leicht (l) war.

| Profil | Baby | Kind | Jugend | Erwachsen | Senior |
| --- | --- | --- | --- | --- | --- |
| Schulkind | 99 % · r 0 % · l 0 % | 106 % · r 7 % · l 0 % | 108 % · r 9 % · l 0 % | 108 % · r 11 % · l 0 % | 108 % · r 10 % · l 0 % |
| Berufstätig | 96 % · r 0 % · l 0 % | 103 % · r 3 % · l 0 % | 105 % · r 7 % · l 0 % | 108 % · r 10 % · l 0 % | 107 % · r 9 % · l 0 % |
| Dreimal am Tag | 96 % · r 0 % · l 0 % | 103 % · r 4 % · l 0 % | 108 % · r 10 % · l 0 % | 111 % · r 15 % · l 0 % | 110 % · r 15 % · l 0 % |
| Snack-Fan | 122 % · r 30 % · l 0 % | 165 % · r 94 % · l 0 % | 195 % · r 100 % · l 0 % | 204 % · r 100 % · l 0 % | 204 % · r 100 % · l 0 % |
| Vergesslich | 95 % · r 0 % · l 9 % | 92 % · r 3 % · l 29 % | 92 % · r 2 % · l 31 % | 94 % · r 3 % · l 26 % | 95 % · r 4 % · l 26 % |
| Wochenendpause | 96 % · r 0 % · l 0 % | 104 % · r 3 % · l 0 % | 106 % · r 9 % · l 0 % | 108 % · r 11 % · l 0 % | 107 % · r 9 % · l 0 % |
| Spielkind | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % |
| Kuschler | 103 % · r 1 % · l 0 % | 118 % · r 11 % · l 0 % | 122 % · r 19 % · l 0 % | 122 % · r 19 % · l 0 % | 121 % · r 13 % · l 0 % |
| Kuschler, dreimal | 98 % · r 0 % · l 0 % | 104 % · r 0 % · l 0 % | 113 % · r 3 % · l 0 % | 118 % · r 9 % · l 0 % | 116 % · r 6 % · l 0 % |
| Nascher | 141 % · r 60 % · l 0 % | 225 % · r 100 % · l 0 % | 237 % · r 100 % · l 0 % | 236 % · r 100 % · l 0 % | 237 % · r 100 % · l 0 % |
| Streng | 92 % · r 0 % · l 0 % | 99 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % |
| Lässt alles durchgehen | 94 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 104 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % |
| Nachteule | 70 % · r 0 % · l 93 % | 71 % · r 0 % · l 85 % | 64 % · r 0 % · l 90 % | 73 % · r 0 % · l 67 % | 75 % · r 0 % · l 62 % |
| Geschwister: flink | 98 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % |
| Geschwister: neugierig | 98 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % |
| Geschwister: Wasserratte | 98 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 103 % · r 0 % · l 0 % |
| Geschwister: fleißig | 98 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % |

## Formen

Jede Form des Katalogs nach dem Ei mit den Profilen, die sie erreichen, und dem Anteil ihrer Leben. Prüfpunkt P1 verlangt, dass jede Form von mindestens einem Bot erreicht wird.

Alle 23 Formen nach dem Ei werden erreicht.

| Form | Stufe | erreicht von |
| --- | --- | --- |
| `baby` | baby | Schulkind 100 %, Berufstätig 100 %, Dreimal am Tag 100 %, Snack-Fan 100 %, Vergesslich 100 %, Wochenendpause 100 %, Spielkind 100 %, Kuschler 100 %, Kuschler, dreimal 100 %, Nascher 100 %, Streng 100 %, Lässt alles durchgehen 100 %, Nachteule 100 %, Geschwister: flink 100 %, Geschwister: neugierig 100 %, Geschwister: Wasserratte 100 %, Geschwister: fleißig 100 % |
| `child-balanced` | child | Schulkind 11 %, Berufstätig 11 %, Dreimal am Tag 7 %, Snack-Fan 2 %, Vergesslich 11 %, Wochenendpause 6 %, Spielkind 1 %, Kuschler 26 %, Kuschler, dreimal 26 %, Streng 13 %, Lässt alles durchgehen 11 %, Nachteule 15 %, Geschwister: flink 3 %, Geschwister: neugierig 5 %, Geschwister: Wasserratte 8 %, Geschwister: fleißig 9 % |
| `child-lively` | child | Schulkind 59 %, Berufstätig 53 %, Dreimal am Tag 62 %, Snack-Fan 1 %, Vergesslich 50 %, Wochenendpause 53 %, Spielkind 96 %, Kuschler 23 %, Kuschler, dreimal 39 %, Streng 65 %, Lässt alles durchgehen 89 %, Nachteule 58 %, Geschwister: flink 93 %, Geschwister: neugierig 87 %, Geschwister: Wasserratte 8 %, Geschwister: fleißig 64 % |
| `child-gentle` | child | Schulkind 13 %, Berufstätig 16 %, Dreimal am Tag 15 %, Snack-Fan 97 %, Vergesslich 17 %, Wochenendpause 11 %, Kuschler 51 %, Kuschler, dreimal 35 %, Nascher 100 %, Nachteule 7 %, Geschwister: flink 2 %, Geschwister: neugierig 3 %, Geschwister: Wasserratte 6 %, Geschwister: fleißig 6 % |
| `child-splashy` | child | Schulkind 17 %, Berufstätig 20 %, Dreimal am Tag 16 %, Vergesslich 22 %, Wochenendpause 30 %, Spielkind 3 %, Streng 22 %, Nachteule 20 %, Geschwister: flink 2 %, Geschwister: neugierig 5 %, Geschwister: Wasserratte 78 %, Geschwister: fleißig 21 % |
| `teen-balanced` | teen | Schulkind 10 %, Berufstätig 12 %, Dreimal am Tag 11 %, Vergesslich 14 %, Wochenendpause 11 %, Kuschler 5 %, Kuschler, dreimal 14 %, Streng 18 %, Lässt alles durchgehen 12 %, Nachteule 13 %, Geschwister: flink 5 %, Geschwister: neugierig 6 %, Geschwister: Wasserratte 11 %, Geschwister: fleißig 8 % |
| `teen-wild` | teen | Schulkind 24 %, Berufstätig 24 %, Dreimal am Tag 15 %, Vergesslich 11 %, Wochenendpause 22 %, Spielkind 100 %, Kuschler, dreimal 2 %, Streng 37 %, Lässt alles durchgehen 86 %, Nachteule 26 %, Geschwister: flink 92 %, Geschwister: neugierig 2 %, Geschwister: Wasserratte 3 %, Geschwister: fleißig 4 % |
| `teen-gentle` | teen | Schulkind 1 %, Dreimal am Tag 1 %, Wochenendpause 1 %, Kuschler 86 %, Kuschler, dreimal 76 % |
| `teen-round` | teen | Schulkind 11 %, Berufstätig 14 %, Dreimal am Tag 21 %, Snack-Fan 100 %, Vergesslich 18 %, Wochenendpause 15 %, Kuschler 9 %, Kuschler, dreimal 8 %, Nascher 100 %, Nachteule 15 %, Geschwister: flink 1 %, Geschwister: Wasserratte 1 %, Geschwister: fleißig 2 % |
| `teen-explorer` | teen | Schulkind 35 %, Berufstätig 31 %, Dreimal am Tag 34 %, Vergesslich 39 %, Wochenendpause 36 %, Streng 33 %, Lässt alles durchgehen 2 %, Nachteule 34 %, Geschwister: flink 2 %, Geschwister: neugierig 91 %, Geschwister: Wasserratte 1 %, Geschwister: fleißig 85 % |
| `teen-splashy` | teen | Schulkind 19 %, Berufstätig 19 %, Dreimal am Tag 18 %, Vergesslich 18 %, Wochenendpause 15 %, Streng 12 %, Nachteule 12 %, Geschwister: neugierig 1 %, Geschwister: Wasserratte 84 %, Geschwister: fleißig 1 % |
| `secret-star` | adult | Schulkind 1 %, Geschwister: fleißig 1 % |
| `secret-heart` | adult | Kuschler 81 % |
| `secret-moon` | adult | Nachteule 24 % |
| `adult-playful` | adult | Schulkind 24 %, Berufstätig 21 %, Dreimal am Tag 16 %, Vergesslich 12 %, Wochenendpause 17 %, Spielkind 100 %, Streng 23 %, Lässt alles durchgehen 16 %, Nachteule 19 %, Geschwister: flink 98 %, Geschwister: Wasserratte 1 % |
| `adult-gourmand` | adult | Schulkind 14 %, Berufstätig 15 %, Dreimal am Tag 21 %, Snack-Fan 100 %, Vergesslich 21 %, Wochenendpause 16 %, Kuschler, dreimal 8 %, Nascher 100 %, Nachteule 13 % |
| `adult-explorer` | adult | Schulkind 19 %, Berufstätig 16 %, Dreimal am Tag 13 %, Vergesslich 17 %, Wochenendpause 21 %, Streng 15 %, Nachteule 10 %, Geschwister: neugierig 97 % |
| `adult-swimmer` | adult | Schulkind 14 %, Berufstätig 17 %, Dreimal am Tag 20 %, Vergesslich 24 %, Wochenendpause 18 %, Streng 16 %, Nachteule 11 %, Geschwister: flink 1 %, Geschwister: Wasserratte 90 % |
| `adult-acrobat` | adult | Schulkind 18 %, Berufstätig 21 %, Dreimal am Tag 25 %, Vergesslich 20 %, Wochenendpause 22 %, Streng 20 %, Lässt alles durchgehen 11 %, Nachteule 16 %, Geschwister: neugierig 1 %, Geschwister: Wasserratte 1 %, Geschwister: fleißig 97 % |
| `adult-cuddly` | adult | Schulkind 2 %, Berufstätig 1 %, Kuschler 16 %, Kuschler, dreimal 85 %, Lässt alles durchgehen 17 %, Nachteule 1 %, Geschwister: Wasserratte 1 % |
| `adult-dutiful` | adult | Schulkind 8 %, Berufstätig 9 %, Dreimal am Tag 5 %, Vergesslich 1 %, Wochenendpause 6 %, Kuschler, dreimal 1 %, Streng 26 %, Nachteule 4 %, Geschwister: flink 1 %, Geschwister: neugierig 2 %, Geschwister: Wasserratte 7 %, Geschwister: fleißig 2 % |
| `adult-rascal` | adult | Vergesslich 1 %, Lässt alles durchgehen 49 % |
| `adult-balanced` | adult | Vergesslich 3 %, Kuschler 3 %, Kuschler, dreimal 6 %, Lässt alles durchgehen 7 %, Nachteule 2 % |

## Eigenart (M3.13, Zielwerte AX5)

Geschwister haben denselben Alltag wie das Schulkind und je einen anderen Liebling. Je Paar: Anteil der Startwerte, bei denen die Erwachsenenformen verschieden sind (Ziel: mindestens die Hälfte).

| Geschwister | verschieden |
| --- | --- |
| Geschwister: flink – Geschwister: neugierig | 100 % |
| Geschwister: flink – Geschwister: Wasserratte | 98 % |
| Geschwister: flink – Geschwister: fleißig | 100 % |
| Geschwister: neugierig – Geschwister: Wasserratte | 100 % |
| Geschwister: neugierig – Geschwister: fleißig | 99 % |
| Geschwister: Wasserratte – Geschwister: fleißig | 100 % |

Je Alltags- und Geschwisterprofil: die häufigste Form jeder Stufe (Ziel: höchstens 60 %) und der Anteil der Geheimformen (Ziel: unter 10 %).

| Profil | Kind | Jugend | Erwachsen | Geheimformen |
| --- | --- | --- | --- | --- |
| Schulkind | `child-lively` 59 % | `teen-explorer` 35 % | `adult-playful` 24 % | 1 % |
| Berufstätig | `child-lively` 53 % | `teen-explorer` 31 % | `adult-playful` 21 % | 0 % |
| Dreimal am Tag | `child-lively` 62 % | `teen-explorer` 34 % | `adult-acrobat` 25 % | 0 % |
| Snack-Fan | `child-gentle` 97 % | `teen-round` 100 % | `adult-gourmand` 100 % | 0 % |
| Vergesslich | `child-lively` 50 % | `teen-explorer` 39 % | `adult-swimmer` 24 % | 0 % |
| Wochenendpause | `child-lively` 53 % | `teen-explorer` 36 % | `adult-acrobat` 22 % | 0 % |
| Geschwister: flink | `child-lively` 93 % | `teen-wild` 92 % | `adult-playful` 98 % | 0 % |
| Geschwister: neugierig | `child-lively` 87 % | `teen-explorer` 91 % | `adult-explorer` 97 % | 0 % |
| Geschwister: Wasserratte | `child-splashy` 78 % | `teen-splashy` 84 % | `adult-swimmer` 90 % | 0 % |
| Geschwister: fleißig | `child-lively` 64 % | `teen-explorer` 85 % | `adult-acrobat` 97 % | 1 % |

## Prüfung der Bots

Abgelehnte Handgriffe aller Bots zusammen (meist beginnt zwischen zwei Handgriffen die Schlafenszeit): `give-in: asleep` 1×, `meal: sick` 1223×, `play: asleep` 1×, `play: dead` 2×, `praise: asleep` 39×, `praise: dead` 2×, `scold: asleep` 3×, `snack: sick` 573×, `stroke: asleep` 6×, `stroke: dead` 1×, `toy: asleep` 9×, `toy: dead` 1×, `wash: asleep` 7×, `wash: dead` 2×.
