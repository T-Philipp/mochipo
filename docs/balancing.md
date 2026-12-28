# Balancing – Lebenslauf-Simulator

Erzeugt mit `npm run lifesim` (M1.11). **Nicht von Hand ändern** – nach jeder Änderung an `src/core/balance.ts` oder an den Regeln neu erzeugen und den Unterschied ansehen.

Regelversion 18 · 100 Startwerte je Profil · jedes Leben beginnt an einem Montag im Januar (UTC+1) mit dem ersten Besuch.

Die Bots tun bei jedem Besuch alles, was gerade nötig ist: Licht im Schlaf aus, Schimpfen beim Quengeln und Loben im stolzen Moment (je nach Profil), Medizin, Saubermachen, Füttern und Spielen bis voll (höchstens so oft wie im Profil), nebenbei den Ball antippen (je Profil, auch bei voller Laune), einmal Streicheln (wenn das Profil streichelt), Licht aus, wenn Mochipo müde ist. Danach bleiben sie noch kurz (das Häufchen nach dem Essen). Ihre Pflege zählt als Spielerpflege und prägt den Charakter. Profile und Bots sind Annahmen über Spieler, keine Spielregeln (`tools/lifesim/`). Die Alltagsprofile stehen oben; darunter folgen Spielstile – einseitige Bots, die zeigen, dass jede Form erreichbar ist.

## Profile

| Profil | Besuche Mo–Fr | Besuche Sa–So | fällt aus | gewinnt | Snacks | erzieht | spielt je Besuch | Ball nebenbei | streichelt |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Schulkind | 6:45, 13:30, 16:00, 18:30, 19:45 | 8:30, 11:00, 14:00, 17:00, 19:45 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | 4 Treffer | ja |
| Berufstätig | 6:30, 12:30, 18:00, 21:30 | 9:00, 13:00, 17:00, 21:30 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | 4 Treffer | ja |
| Dreimal am Tag | 7:30, 13:00, 20:00 | 7:30, 13:00, 20:00 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | 4 Treffer | ja |
| Snack-Fan | 7:30, 13:00, 16:00, 20:00 | 7:30, 13:00, 16:00, 20:00 | nie | 70 % | 60 % | 80 % | bis voll, höchstens 6 | 4 Treffer | ja |
| Vergesslich | 7:30, 13:00, 20:00 | 7:30, 13:00, 20:00 | 25 % der Besuche, 10 % der Tage | 70 % | 10 % | 50 % | bis voll, höchstens 6 | 4 Treffer | ja |
| Wochenendpause | 6:30, 12:30, 18:00, 21:30 | Pause Fr abends bis So abends | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | 4 Treffer | ja |
| Spielkind | 7:00, 10:00, 13:00, 15:30, 17:30, 19:30 | 8:00, 10:00, 12:00, 14:00, 16:00, 18:00, 19:30 | nie | 80 % | 0 % | 80 % | bis voll, höchstens 6 | 4 Treffer | nein |
| Kuschler | 7:00, 12:30, 16:30, 19:30 | 7:00, 12:30, 16:30, 19:30 | nie | 70 % | 10 % | 80 % | nie | 0 Treffer | ja |
| Kuschler, dreimal | 7:30, 13:00, 20:00 | 7:30, 13:00, 20:00 | nie | 70 % | 10 % | 80 % | nie | 0 Treffer | ja |
| Nascher | 7:00, 12:30, 16:30, 19:30 | 7:00, 12:30, 16:30, 19:30 | nie | 70 % | 90 % | 80 % | nie | 0 Treffer | nein |
| Streng | 7:30, 13:00, 20:00 | 7:30, 13:00, 20:00 | nie | 70 % | 0 % | 100 % | bis voll, höchstens 1 | 0 Treffer | nein |
| Lässt alles durchgehen | 7:30, 13:00, 20:00 | 7:30, 13:00, 20:00 | nie | 70 % | 0 % | 0 % | nie | 0 Treffer | nein |
| Nachteule | 18:00, 19:30, 21:00, 22:30 | 18:00, 19:30, 21:00, 22:30 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | 4 Treffer | ja |
| Geschwister: flink | 6:45, 13:30, 16:00, 18:30, 19:45 | 8:30, 11:00, 14:00, 17:00, 19:45 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | 4 Treffer | ja |
| Geschwister: neugierig | 6:45, 13:30, 16:00, 18:30, 19:45 | 8:30, 11:00, 14:00, 17:00, 19:45 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | 4 Treffer | ja |
| Geschwister: Wasserratte | 6:45, 13:30, 16:00, 18:30, 19:45 | 8:30, 11:00, 14:00, 17:00, 19:45 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | 4 Treffer | ja |
| Geschwister: fleißig | 6:45, 13:30, 16:00, 18:30, 19:45 | 8:30, 11:00, 14:00, 17:00, 19:45 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | 4 Treffer | ja |

Jeder Besuch verschiebt sich zufällig um bis zu 20 Minuten. Zwischen zwei Handgriffen vergehen 10 Sekunden, auch nach einem Spiel; nach dem letzten bleibt der Bot noch 3 Minuten.

## Überblick

| Profil | Lebensdauer in Tagen (Median, Spanne) | Kalendertage (Median) | Tod: Alter | Tod: Hunger | Tod: Krankheit | Tod: lebt noch | Pflegefehler (Median) | krank (Mittel) | Reifeform |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Schulkind | 44,0 (42,5–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Berufstätig | 44,0 (44,0–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 91 % |
| Dreimal am Tag | 44,0 (42,5–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 0 % |
| Snack-Fan | 44,0 (42,5–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 3,1 | 100 % |
| Vergesslich | 26,0 (6,3–31,5) | 26,0 | 97 | 3 | 0 | 0 | 22,0 | 1,6 | 0 % |
| Wochenendpause | 44,0 (41,0–44,1) | 60,0 | 100 | 0 | 0 | 0 | 0,0 | 0,1 | 68 % |
| Spielkind | 44,0 (44,0–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 0 % |
| Kuschler | 44,0 (44,0–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Kuschler, dreimal | 38,5 (33,0–44,0) | 38,5 | 100 | 0 | 0 | 0 | 3,0 | 0,0 | 0 % |
| Nascher | 40,0 (39,0–42,0) | 40,0 | 100 | 0 | 0 | 0 | 0,0 | 21,1 | 0 % |
| Streng | 41,0 (35,5–44,0) | 41,0 | 100 | 0 | 0 | 0 | 2,0 | 0,0 | 0 % |
| Lässt alles durchgehen | 23,0 (23,0–23,0) | 23,0 | 100 | 0 | 0 | 0 | 24,0 | 0,0 | 0 % |
| Nachteule | 27,0 (27,0–27,0) | 27,0 | 100 | 0 | 0 | 0 | 36,0 | 3,9 | 0 % |
| Geschwister: flink | 44,0 (42,5–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Geschwister: neugierig | 44,0 (42,5–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Geschwister: Wasserratte | 44,0 (44,0–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Geschwister: fleißig | 44,0 (42,5–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |

## Pflegefehler nach Art (Mittel je Leben)

| Profil | Hunger | Laune | Häufchen | Licht |
| --- | --- | --- | --- | --- |
| Schulkind | 0,0 | 0,0 | 0,0 | 0,0 |
| Berufstätig | 0,0 | 0,0 | 0,0 | 0,0 |
| Dreimal am Tag | 0,0 | 0,0 | 0,0 | 0,5 |
| Snack-Fan | 0,0 | 0,0 | 0,0 | 0,2 |
| Vergesslich | 7,5 | 6,0 | 0,0 | 8,8 |
| Wochenendpause | 0,0 | 0,0 | 0,0 | 0,0 |
| Spielkind | 0,0 | 0,0 | 0,0 | 0,0 |
| Kuschler | 0,0 | 0,0 | 0,0 | 0,0 |
| Kuschler, dreimal | 0,0 | 2,8 | 0,0 | 0,4 |
| Nascher | 0,0 | 0,0 | 0,0 | 0,0 |
| Streng | 0,0 | 1,9 | 0,0 | 0,5 |
| Lässt alles durchgehen | 0,0 | 23,2 | 0,0 | 0,5 |
| Nachteule | 16,9 | 5,8 | 0,0 | 12,7 |
| Geschwister: flink | 0,0 | 0,0 | 0,0 | 0,0 |
| Geschwister: neugierig | 0,0 | 0,0 | 0,0 | 0,0 |
| Geschwister: Wasserratte | 0,0 | 0,0 | 0,0 | 0,0 |
| Geschwister: fleißig | 0,0 | 0,0 | 0,0 | 0,0 |

## Etwas zu tun? Handgriffe je Besuch

Gezählt werden wache Besuche nach dem Schlüpfen. Ein Handgriff ist angenommene Pflege außer Streicheln (das geht immer). „Beschäftigt“: Minuten vom Ankommen bis zum letzten Handgriff. „Leer“: wache Besuche ohne einen einzigen Handgriff. „Schlafend angetroffen“: Anteil aller Besuche nach dem Schlüpfen, bei denen Mochipo schlief – sie zählen in den übrigen Spalten nicht mit, dort gibt es außer dem Licht nichts zu tun.

| Profil | Stufe | Besuche | Handgriffe je Besuch | beschäftigt, Minuten | leer | schlafend angetroffen |
| --- | --- | --- | --- | --- | --- | --- |
| Schulkind | Baby | 279 | 7,9 | 2,4 | 0 % |  |
|  | Kind | 1158 | 5,0 | 1,7 | 0 % |  |
|  | Jugend | 2953 | 4,6 | 1,8 | 0 % |  |
|  | Erwachsen | 13765 | 4,3 | 1,7 | 0 % |  |
|  | Senior | 2457 | 4,4 | 1,7 | 0 % |  |
|  | alle | 20612 | 4,5 | 1,7 | 0 % | 6 % |
| Berufstätig | Baby | 205 | 9,3 | 2,6 | 0 % |  |
|  | Kind | 753 | 5,9 | 1,9 | 0 % |  |
|  | Jugend | 1851 | 5,7 | 1,9 | 0 % |  |
|  | Erwachsen | 10207 | 5,2 | 1,8 | 0 % |  |
|  | Senior | 1859 | 5,1 | 1,8 | 0 % |  |
|  | alle | 14875 | 5,3 | 1,8 | 0 % | 15 % |
| Dreimal am Tag | Baby | 149 | 8,5 | 2,0 | 0 % |  |
|  | Kind | 761 | 6,2 | 1,9 | 0 % |  |
|  | Jugend | 2100 | 5,7 | 1,9 | 0 % |  |
|  | Erwachsen | 8194 | 5,6 | 1,9 | 0 % |  |
|  | Senior | 1495 | 5,6 | 1,9 | 0 % |  |
|  | alle | 12699 | 5,7 | 1,9 | 0 % | 2 % |
| Snack-Fan | Baby | 250 | 7,6 | 2,3 | 0 % |  |
|  | Kind | 1040 | 5,0 | 2,0 | 0 % |  |
|  | Jugend | 2798 | 4,5 | 2,1 | 0 % |  |
|  | Erwachsen | 11113 | 4,3 | 2,1 | 0 % |  |
|  | Senior | 2008 | 4,3 | 2,1 | 0 % |  |
|  | alle | 17209 | 4,4 | 2,1 | 0 % | 1 % |
| Vergesslich | Baby | 111 | 8,4 | 2,0 | 0 % |  |
|  | Kind | 481 | 6,7 | 1,9 | 0 % |  |
|  | Jugend | 1389 | 6,4 | 2,0 | 0 % |  |
|  | Erwachsen | 1983 | 6,3 | 1,9 | 0 % |  |
|  | Senior | 1030 | 6,2 | 1,9 | 0 % |  |
|  | alle | 4994 | 6,4 | 1,9 | 0 % | 4 % |
| Wochenendpause | Baby | 207 | 9,3 | 2,6 | 0 % |  |
|  | Kind | 760 | 5,9 | 1,9 | 0 % |  |
|  | Jugend | 1763 | 5,8 | 1,9 | 0 % |  |
|  | Erwachsen | 10313 | 5,1 | 1,8 | 0 % |  |
|  | Senior | 1853 | 5,1 | 1,7 | 0 % |  |
|  | alle | 14896 | 5,3 | 1,8 | 0 % | 19 % |
| Spielkind | Baby | 455 | 7,1 | 2,5 | 0 % |  |
|  | Kind | 1497 | 4,4 | 1,7 | 0 % |  |
|  | Jugend | 4286 | 4,0 | 1,6 | 0 % |  |
|  | Erwachsen | 17616 | 3,9 | 1,6 | 0 % |  |
|  | Senior | 3190 | 3,8 | 1,6 | 0 % |  |
|  | alle | 27044 | 4,0 | 1,7 | 0 % | 2 % |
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
| Streng | Baby | 152 | 6,6 | 1,4 | 0 % |  |
|  | Kind | 743 | 5,3 | 1,6 | 0 % |  |
|  | Jugend | 2090 | 5,1 | 1,7 | 0 % |  |
|  | Erwachsen | 7234 | 5,0 | 1,7 | 0 % |  |
|  | Senior | 1505 | 5,0 | 1,7 | 0 % |  |
|  | alle | 11724 | 5,1 | 1,7 | 0 % | 2 % |
| Lässt alles durchgehen | Baby | 144 | 5,0 | 1,8 | 0 % |  |
|  | Kind | 752 | 3,9 | 1,7 | 0 % |  |
|  | Jugend | 2095 | 3,7 | 1,7 | 0 % |  |
|  | Erwachsen | 2107 | 3,6 | 1,7 | 0 % |  |
|  | Senior | 1503 | 3,6 | 1,7 | 0 % |  |
|  | alle | 6601 | 3,7 | 1,7 | 0 % | 4 % |
| Nachteule | Baby | 60 | 9,4 | 2,4 | 0 % |  |
|  | Kind | 596 | 5,6 | 2,1 | 0 % |  |
|  | Jugend | 1746 | 5,3 | 2,0 | 0 % |  |
|  | Erwachsen | 3868 | 4,6 | 1,8 | 0 % |  |
|  | Senior | 1756 | 4,4 | 1,8 | 0 % |  |
|  | alle | 8026 | 4,8 | 1,8 | 0 % | 25 % |
| Geschwister: flink | Baby | 287 | 7,7 | 2,6 | 0 % |  |
|  | Kind | 1160 | 4,9 | 1,8 | 0 % |  |
|  | Jugend | 2930 | 4,6 | 1,8 | 0 % |  |
|  | Erwachsen | 13758 | 4,2 | 1,7 | 0 % |  |
|  | Senior | 2464 | 4,2 | 1,7 | 0 % |  |
|  | alle | 20599 | 4,4 | 1,7 | 0 % | 6 % |
| Geschwister: neugierig | Baby | 289 | 8,0 | 2,4 | 0 % |  |
|  | Kind | 1155 | 5,3 | 1,7 | 0 % |  |
|  | Jugend | 2954 | 4,9 | 1,7 | 0 % |  |
|  | Erwachsen | 13787 | 4,5 | 1,6 | 0 % |  |
|  | Senior | 2466 | 4,5 | 1,6 | 0 % |  |
|  | alle | 20651 | 4,6 | 1,6 | 0 % | 6 % |
| Geschwister: Wasserratte | Baby | 297 | 8,0 | 2,3 | 0 % |  |
|  | Kind | 1158 | 5,2 | 1,7 | 0 % |  |
|  | Jugend | 2932 | 4,8 | 1,7 | 0 % |  |
|  | Erwachsen | 13764 | 4,5 | 1,6 | 0 % |  |
|  | Senior | 2462 | 4,5 | 1,6 | 0 % |  |
|  | alle | 20613 | 4,6 | 1,6 | 0 % | 6 % |
| Geschwister: fleißig | Baby | 293 | 7,6 | 2,4 | 0 % |  |
|  | Kind | 1157 | 4,5 | 1,6 | 0 % |  |
|  | Jugend | 2940 | 4,4 | 1,6 | 0 % |  |
|  | Erwachsen | 13762 | 4,1 | 1,6 | 0 % |  |
|  | Senior | 2463 | 4,1 | 1,5 | 0 % |  |
|  | alle | 20615 | 4,2 | 1,6 | 0 % | 6 % |

## Gewicht

Gemessen beim Ankommen, bei wachen Besuchen nach dem Schlüpfen, in Prozent vom Normalgewicht der Stufe (M2.18). Je Stufe das Mittel, dahinter der Anteil der Besuche, bei denen Mochipo rundlich (r) oder leicht (l) war.

| Profil | Baby | Kind | Jugend | Erwachsen | Senior |
| --- | --- | --- | --- | --- | --- |
| Schulkind | 98 % · r 0 % · l 0 % | 102 % · r 1 % · l 0 % | 102 % · r 1 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % |
| Berufstätig | 95 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 103 % · r 3 % · l 0 % | 103 % · r 3 % · l 0 % | 104 % · r 4 % · l 0 % |
| Dreimal am Tag | 94 % · r 0 % · l 0 % | 101 % · r 1 % · l 0 % | 104 % · r 2 % · l 0 % | 105 % · r 5 % · l 0 % | 105 % · r 4 % · l 0 % |
| Snack-Fan | 115 % · r 15 % · l 0 % | 144 % · r 71 % · l 0 % | 153 % · r 84 % · l 0 % | 158 % · r 89 % · l 0 % | 158 % · r 89 % · l 0 % |
| Vergesslich | 94 % · r 0 % · l 6 % | 87 % · r 0 % · l 37 % | 91 % · r 1 % · l 29 % | 91 % · r 1 % · l 29 % | 91 % · r 0 % · l 31 % |
| Wochenendpause | 94 % · r 0 % · l 0 % | 101 % · r 1 % · l 0 % | 103 % · r 3 % · l 0 % | 103 % · r 2 % · l 0 % | 103 % · r 2 % · l 0 % |
| Spielkind | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % |
| Kuschler | 103 % · r 1 % · l 0 % | 119 % · r 11 % · l 0 % | 123 % · r 25 % · l 0 % | 123 % · r 23 % · l 0 % | 122 % · r 18 % · l 0 % |
| Kuschler, dreimal | 98 % · r 0 % · l 0 % | 104 % · r 0 % · l 0 % | 114 % · r 5 % · l 0 % | 119 % · r 11 % · l 0 % | 117 % · r 9 % · l 0 % |
| Nascher | 141 % · r 60 % · l 0 % | 225 % · r 100 % · l 0 % | 237 % · r 100 % · l 0 % | 237 % · r 100 % · l 0 % | 236 % · r 100 % · l 0 % |
| Streng | 92 % · r 0 % · l 0 % | 99 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % |
| Lässt alles durchgehen | 94 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 105 % · r 0 % · l 0 % | 108 % · r 0 % · l 0 % | 108 % · r 0 % · l 0 % |
| Nachteule | 68 % · r 0 % · l 98 % | 70 % · r 0 % · l 88 % | 65 % · r 0 % · l 90 % | 80 % · r 0 % · l 52 % | 84 % · r 0 % · l 37 % |
| Geschwister: flink | 97 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % |
| Geschwister: neugierig | 97 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % |
| Geschwister: Wasserratte | 97 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % |
| Geschwister: fleißig | 97 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % |

## Erziehung (M3.22)

Median der Erziehung beim Ankommen: angeboren, an gelebten Tagen (Ende der Jugend ist Tag 11), beim letzten Besuch in der Jugend. Dahinter, wann sie zum ersten Mal voll war (Median der Leben, die es schaffen, und ihr Anteil), und woher sie kam: je Leben im Mittel, wie oft jeder Faktor zählte. Ziel (BG): Wer pflegt, erreicht 100 % frühestens gegen Ende der Jugend; frech wird man vor allem durch Nachgeben.

| Profil | Start | Tag 2 | Tag 5 | Tag 8 | Tag 11 | Tag 20 | Ende Jugend | voll ab Tag | Nein | Loben | Bett | Kunststück | Trost | Mahlzeit | Nachgeben |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Schulkind | 30 % | 47 % | 70 % | 95 % | 100 % | 100 % | 100 % | 8,5 · 100 % | 29,3 | 75,8 | 43,8 | 16,4 | 25,5 | 37,2 | 7,2 |
| Berufstätig | 30 % | 42 % | 58 % | 72 % | 91 % | 100 % | 90 % | 12,2 · 100 % | 10,2 | 61,4 | 39,6 | 17,1 | 24,2 | 37,1 | 2,8 |
| Dreimal am Tag | 30 % | 43 % | 59 % | 76 % | 93 % | 100 % | 93 % | 12,0 · 100 % | 8,0 | 54,8 | 39,8 | 15,9 | 21,8 | 35,6 | 1,9 |
| Snack-Fan | 30 % | 37 % | 55 % | 72 % | 89 % | 100 % | 89 % | 12,8 · 100 % | 17,7 | 43,4 | 41,2 | 10,0 | 14,4 | 17,2 | 4,7 |
| Vergesslich | 30 % | 34 % | 38 % | 49 % | 56 % | 87 % | 54 % | 20,5 · 63 % | 3,9 | 16,9 | 14,9 | 7,1 | 11,2 | 18,6 | 3,9 |
| Wochenendpause | 30 % | 43 % | 60 % | 77 % | 93 % | 100 % | 92 % | 12,1 · 100 % | 9,5 | 61,6 | 46,7 | 16,6 | 23,6 | 37,6 | 2,6 |
| Spielkind | 30 % | 46 % | 78 % | 100 % | 100 % | 100 % | 100 % | 7,2 · 100 % | 46,0 | 91,0 | 44,0 | 13,0 | 0,0 | 43,4 | 11,6 |
| Kuschler | 30 % | 36 % | 50 % | 62 % | 76 % | 100 % | 76 % | 16,5 · 100 % | 19,0 | 15,0 | 43,5 | 0,0 | 0,0 | 38,4 | 4,4 |
| Kuschler, dreimal | 30 % | 32 % | 39 % | 49 % | 57 % | 81 % | 57 % | 26,0 · 94 % | 7,0 | 5,5 | 34,9 | 0,0 | 0,0 | 34,3 | 1,7 |
| Nascher | 30 % | 38 % | 53 % | 66 % | 79 % | 100 % | 79 % | 17,0 · 100 % | 16,7 | 27,4 | 39,7 | 0,0 | 0,0 | 3,7 | 4,3 |
| Streng | 30 % | 37 % | 57 % | 77 % | 94 % | 100 % | 94 % | 11,5 · 100 % | 7,8 | 55,1 | 36,6 | 13,4 | 0,0 | 40,7 | 0,0 |
| Lässt alles durchgehen | 30 % | 28 % | 26 % | 24 % | 23 % | 17 % | 23 % | nie | 0,0 | 0,0 | 19,1 | 0,0 | 0,0 | 17,0 | 8,2 |
| Nachteule | 30 % | 37 % | 53 % | 69 % | 84 % | 100 % | 84 % | 13,0 · 100 % | 12,8 | 33,3 | 0,0 | 8,8 | 12,6 | 23,6 | 3,3 |
| Geschwister: flink | 30 % | 47 % | 70 % | 96 % | 100 % | 100 % | 100 % | 8,4 · 100 % | 29,9 | 68,1 | 43,9 | 10,6 | 21,3 | 38,9 | 7,1 |
| Geschwister: neugierig | 30 % | 49 % | 75 % | 97 % | 100 % | 100 % | 100 % | 8,0 · 100 % | 28,8 | 84,7 | 43,9 | 15,4 | 28,9 | 39,4 | 7,6 |
| Geschwister: Wasserratte | 30 % | 47 % | 72 % | 100 % | 100 % | 100 % | 100 % | 7,7 · 100 % | 28,9 | 85,4 | 43,9 | 15,0 | 28,7 | 39,3 | 6,7 |
| Geschwister: fleißig | 30 % | 47 % | 65 % | 96 % | 100 % | 100 % | 100 % | 8,4 · 100 % | 29,1 | 64,9 | 43,9 | 37,0 | 21,5 | 39,4 | 7,3 |

## Formen

Jede Form des Katalogs nach dem Ei mit den Profilen, die sie erreichen, und dem Anteil ihrer Leben. Prüfpunkt P1 verlangt, dass jede Form von mindestens einem Bot erreicht wird.

Alle 23 Formen nach dem Ei werden erreicht.

| Form | Stufe | erreicht von |
| --- | --- | --- |
| `baby` | baby | Schulkind 100 %, Berufstätig 100 %, Dreimal am Tag 100 %, Snack-Fan 100 %, Vergesslich 100 %, Wochenendpause 100 %, Spielkind 100 %, Kuschler 100 %, Kuschler, dreimal 100 %, Nascher 100 %, Streng 100 %, Lässt alles durchgehen 100 %, Nachteule 100 %, Geschwister: flink 100 %, Geschwister: neugierig 100 %, Geschwister: Wasserratte 100 %, Geschwister: fleißig 100 % |
| `child-balanced` | child | Schulkind 13 %, Berufstätig 10 %, Dreimal am Tag 13 %, Snack-Fan 5 %, Vergesslich 14 %, Wochenendpause 10 %, Spielkind 3 %, Kuschler 25 %, Kuschler, dreimal 27 %, Streng 13 %, Lässt alles durchgehen 23 %, Nachteule 17 %, Geschwister: flink 9 %, Geschwister: neugierig 5 %, Geschwister: Wasserratte 14 %, Geschwister: fleißig 20 % |
| `child-lively` | child | Schulkind 62 %, Berufstätig 64 %, Dreimal am Tag 59 %, Snack-Fan 7 %, Vergesslich 69 %, Wochenendpause 64 %, Spielkind 95 %, Kuschler 25 %, Kuschler, dreimal 53 %, Streng 76 %, Lässt alles durchgehen 77 %, Nachteule 69 %, Geschwister: flink 83 %, Geschwister: neugierig 90 %, Geschwister: Wasserratte 22 %, Geschwister: fleißig 62 % |
| `child-gentle` | child | Schulkind 7 %, Berufstätig 9 %, Dreimal am Tag 10 %, Snack-Fan 87 %, Vergesslich 6 %, Wochenendpause 8 %, Kuschler 50 %, Kuschler, dreimal 20 %, Nascher 100 %, Streng 1 %, Nachteule 3 %, Geschwister: flink 6 %, Geschwister: fleißig 1 % |
| `child-splashy` | child | Schulkind 18 %, Berufstätig 17 %, Dreimal am Tag 18 %, Snack-Fan 1 %, Vergesslich 11 %, Wochenendpause 18 %, Spielkind 2 %, Streng 10 %, Nachteule 11 %, Geschwister: flink 2 %, Geschwister: neugierig 5 %, Geschwister: Wasserratte 64 %, Geschwister: fleißig 17 % |
| `teen-balanced` | teen | Schulkind 21 %, Berufstätig 14 %, Dreimal am Tag 18 %, Snack-Fan 2 %, Vergesslich 18 %, Wochenendpause 8 %, Spielkind 1 %, Kuschler, dreimal 6 %, Streng 20 %, Lässt alles durchgehen 17 %, Nachteule 22 %, Geschwister: flink 15 %, Geschwister: neugierig 20 %, Geschwister: Wasserratte 20 %, Geschwister: fleißig 21 % |
| `teen-wild` | teen | Schulkind 30 %, Berufstätig 28 %, Dreimal am Tag 23 %, Snack-Fan 1 %, Vergesslich 31 %, Wochenendpause 29 %, Spielkind 98 %, Kuschler, dreimal 1 %, Streng 43 %, Lässt alles durchgehen 80 %, Nachteule 36 %, Geschwister: flink 75 %, Geschwister: neugierig 5 %, Geschwister: Wasserratte 6 %, Geschwister: fleißig 3 % |
| `teen-gentle` | teen | Schulkind 16 %, Berufstätig 2 %, Vergesslich 1 %, Wochenendpause 4 %, Kuschler 100 %, Kuschler, dreimal 93 %, Lässt alles durchgehen 2 %, Nachteule 2 %, Geschwister: flink 10 %, Geschwister: neugierig 6 %, Geschwister: Wasserratte 4 %, Geschwister: fleißig 14 % |
| `teen-round` | teen | Schulkind 3 %, Berufstätig 11 %, Dreimal am Tag 12 %, Snack-Fan 95 %, Vergesslich 9 %, Wochenendpause 8 %, Nascher 100 %, Nachteule 6 % |
| `teen-explorer` | teen | Schulkind 21 %, Berufstätig 30 %, Dreimal am Tag 32 %, Snack-Fan 2 %, Vergesslich 24 %, Wochenendpause 37 %, Streng 27 %, Lässt alles durchgehen 1 %, Nachteule 25 %, Geschwister: neugierig 69 %, Geschwister: Wasserratte 1 %, Geschwister: fleißig 62 % |
| `teen-splashy` | teen | Schulkind 9 %, Berufstätig 15 %, Dreimal am Tag 15 %, Vergesslich 17 %, Wochenendpause 14 %, Spielkind 1 %, Streng 10 %, Nachteule 9 %, Geschwister: Wasserratte 69 % |
| `secret-star` | adult | Schulkind 3 %, Berufstätig 1 %, Dreimal am Tag 1 %, Wochenendpause 1 %, Geschwister: neugierig 4 %, Geschwister: Wasserratte 3 %, Geschwister: fleißig 2 % |
| `secret-heart` | adult | Kuschler 99 % |
| `secret-moon` | adult | Nachteule 51 % |
| `adult-playful` | adult | Schulkind 18 %, Berufstätig 28 %, Dreimal am Tag 21 %, Vergesslich 15 %, Wochenendpause 17 %, Spielkind 99 %, Streng 32 %, Lässt alles durchgehen 21 %, Nachteule 16 %, Geschwister: flink 66 %, Geschwister: neugierig 4 %, Geschwister: Wasserratte 2 %, Geschwister: fleißig 2 % |
| `adult-gourmand` | adult | Schulkind 14 %, Berufstätig 17 %, Dreimal am Tag 25 %, Snack-Fan 99 %, Vergesslich 23 %, Wochenendpause 18 %, Nascher 100 %, Streng 1 %, Nachteule 11 % |
| `adult-explorer` | adult | Schulkind 11 %, Berufstätig 8 %, Dreimal am Tag 9 %, Vergesslich 9 %, Wochenendpause 14 %, Streng 7 %, Nachteule 4 %, Geschwister: neugierig 50 % |
| `adult-swimmer` | adult | Schulkind 9 %, Berufstätig 13 %, Dreimal am Tag 10 %, Vergesslich 18 %, Wochenendpause 13 %, Streng 4 %, Nachteule 3 %, Geschwister: Wasserratte 52 %, Geschwister: fleißig 1 % |
| `adult-acrobat` | adult | Schulkind 8 %, Berufstätig 18 %, Dreimal am Tag 17 %, Vergesslich 17 %, Wochenendpause 14 %, Streng 20 %, Lässt alles durchgehen 11 %, Nachteule 6 %, Geschwister: fleißig 65 % |
| `adult-cuddly` | adult | Schulkind 17 %, Berufstätig 3 %, Dreimal am Tag 2 %, Vergesslich 1 %, Wochenendpause 5 %, Kuschler 1 %, Kuschler, dreimal 100 %, Lässt alles durchgehen 16 %, Nachteule 3 %, Geschwister: flink 12 %, Geschwister: neugierig 21 %, Geschwister: Wasserratte 20 %, Geschwister: fleißig 11 % |
| `adult-dutiful` | adult | Schulkind 20 %, Berufstätig 12 %, Dreimal am Tag 13 %, Snack-Fan 1 %, Vergesslich 6 %, Wochenendpause 16 %, Spielkind 1 %, Streng 31 %, Nachteule 5 %, Geschwister: flink 22 %, Geschwister: neugierig 21 %, Geschwister: Wasserratte 22 %, Geschwister: fleißig 19 % |
| `adult-rascal` | adult | Lässt alles durchgehen 28 % |
| `adult-balanced` | adult | Dreimal am Tag 2 %, Vergesslich 9 %, Wochenendpause 2 %, Streng 5 %, Lässt alles durchgehen 24 %, Nachteule 1 %, Geschwister: Wasserratte 1 % |

## Eigenart (M3.13, Zielwerte AX5)

Geschwister haben denselben Alltag wie das Schulkind und je einen anderen Liebling. Je Paar: Anteil der Startwerte, bei denen die Erwachsenenformen verschieden sind (Ziel: mindestens die Hälfte).

| Geschwister | verschieden |
| --- | --- |
| Geschwister: flink – Geschwister: neugierig | 87 % |
| Geschwister: flink – Geschwister: Wasserratte | 90 % |
| Geschwister: flink – Geschwister: fleißig | 93 % |
| Geschwister: neugierig – Geschwister: Wasserratte | 90 % |
| Geschwister: neugierig – Geschwister: fleißig | 95 % |
| Geschwister: Wasserratte – Geschwister: fleißig | 97 % |

Je Alltags- und Geschwisterprofil: die häufigste Form jeder Stufe (Ziel: höchstens 60 %) und der Anteil der Geheimformen (Ziel: unter 10 %).

| Profil | Kind | Jugend | Erwachsen | Geheimformen |
| --- | --- | --- | --- | --- |
| Schulkind | `child-lively` 62 % | `teen-wild` 30 % | `adult-dutiful` 20 % | 3 % |
| Berufstätig | `child-lively` 64 % | `teen-explorer` 30 % | `adult-playful` 28 % | 1 % |
| Dreimal am Tag | `child-lively` 59 % | `teen-explorer` 32 % | `adult-gourmand` 25 % | 1 % |
| Snack-Fan | `child-gentle` 87 % | `teen-round` 95 % | `adult-gourmand` 99 % | 0 % |
| Vergesslich | `child-lively` 69 % | `teen-wild` 31 % | `adult-gourmand` 23 % | 0 % |
| Wochenendpause | `child-lively` 64 % | `teen-explorer` 37 % | `adult-gourmand` 18 % | 1 % |
| Geschwister: flink | `child-lively` 83 % | `teen-wild` 75 % | `adult-playful` 66 % | 0 % |
| Geschwister: neugierig | `child-lively` 90 % | `teen-explorer` 69 % | `adult-explorer` 50 % | 4 % |
| Geschwister: Wasserratte | `child-splashy` 64 % | `teen-splashy` 69 % | `adult-swimmer` 52 % | 3 % |
| Geschwister: fleißig | `child-lively` 62 % | `teen-explorer` 62 % | `adult-acrobat` 65 % | 2 % |

## Prüfung der Bots

Abgelehnte Handgriffe aller Bots zusammen (meist beginnt zwischen zwei Handgriffen die Schlafenszeit): `give-in: asleep` 1×, `meal: asleep` 1×, `meal: dead` 1×, `meal: sick` 1068×, `play: asleep` 1×, `play: dead` 2×, `praise: asleep` 37×, `praise: dead` 1×, `scold: asleep` 4×, `snack: sick` 598×, `stroke: asleep` 13×, `stroke: dead` 5×, `toy: asleep` 45×, `toy: dead` 26×, `wash: asleep` 14×, `wash: dead` 1×.
