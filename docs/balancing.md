# Balancing – Lebenslauf-Simulator

Erzeugt mit `npm run lifesim` (M1.11). **Nicht von Hand ändern** – nach jeder Änderung an `src/core/balance.ts` oder an den Regeln neu erzeugen und den Unterschied ansehen.

Regelversion 19 · 100 Startwerte je Profil · jedes Leben beginnt an einem Montag im Januar (UTC+1) mit dem ersten Besuch.

Die Bots tun bei jedem Besuch alles, was gerade nötig ist: Licht im Schlaf aus, Schimpfen beim Quengeln und Loben im stolzen Moment (je nach Profil), Medizin, Saubermachen, Füttern und Spielen bis voll (höchstens so oft wie im Profil), nebenbei den Ball antippen (je Profil, auch bei voller Laune), Streicheln (wie oft, sagt das Profil), Licht aus, wenn Mochipo müde ist. Danach bleiben sie noch kurz (das Häufchen nach dem Essen). Ihre Pflege zählt als Spielerpflege und prägt den Charakter. Profile und Bots sind Annahmen über Spieler, keine Spielregeln (`tools/lifesim/`). Die Alltagsprofile stehen oben; darunter folgen Spielstile – einseitige Bots, die zeigen, dass jede Form erreichbar ist.

## Profile

| Profil | Besuche Mo–Fr | Besuche Sa–So | fällt aus | gewinnt | Snacks | erzieht | spielt je Besuch | Ball nebenbei | streichelt |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Schulkind | 6:45, 13:30, 16:00, 18:30, 19:45 | 8:30, 11:00, 14:00, 17:00, 19:45 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | 4 Treffer | 3× |
| Berufstätig | 6:30, 12:30, 18:00, 21:30 | 9:00, 13:00, 17:00, 21:30 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | 4 Treffer | 3× |
| Dreimal am Tag | 7:30, 13:00, 20:00 | 7:30, 13:00, 20:00 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | 4 Treffer | 3× |
| Streichelt viel | 6:45, 13:30, 16:00, 18:30, 19:45 | 8:30, 11:00, 14:00, 17:00, 19:45 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | 4 Treffer | 21× |
| Snack-Fan | 7:30, 13:00, 16:00, 20:00 | 7:30, 13:00, 16:00, 20:00 | nie | 70 % | 60 % | 80 % | bis voll, höchstens 6 | 4 Treffer | 3× |
| Vergesslich | 7:30, 13:00, 20:00 | 7:30, 13:00, 20:00 | 25 % der Besuche, 10 % der Tage | 70 % | 10 % | 50 % | bis voll, höchstens 6 | 4 Treffer | 3× |
| Wochenendpause | 6:30, 12:30, 18:00, 21:30 | Pause Fr abends bis So abends | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | 4 Treffer | 3× |
| Spielkind | 7:00, 10:00, 13:00, 15:30, 17:30, 19:30 | 8:00, 10:00, 12:00, 14:00, 16:00, 18:00, 19:30 | nie | 80 % | 0 % | 80 % | bis voll, höchstens 6 | 4 Treffer | nein |
| Kuschler | 7:00, 12:30, 16:30, 19:30 | 7:00, 12:30, 16:30, 19:30 | nie | 70 % | 10 % | 80 % | nie | 0 Treffer | 11× |
| Kuschler, dreimal | 7:30, 13:00, 20:00 | 7:30, 13:00, 20:00 | nie | 70 % | 10 % | 80 % | nie | 0 Treffer | 3× |
| Nascher | 7:00, 12:30, 16:30, 19:30 | 7:00, 12:30, 16:30, 19:30 | nie | 70 % | 90 % | 80 % | nie | 0 Treffer | nein |
| Streng | 7:30, 13:00, 20:00 | 7:30, 13:00, 20:00 | nie | 70 % | 0 % | 100 % | bis voll, höchstens 1 | 0 Treffer | nein |
| Lässt alles durchgehen | 7:30, 13:00, 20:00 | 7:30, 13:00, 20:00 | nie | 70 % | 0 % | 0 % | nie | 0 Treffer | nein |
| Nachteule | 18:00, 19:30, 21:00, 22:30 | 18:00, 19:30, 21:00, 22:30 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | 4 Treffer | 3× |
| Geschwister: flink | 6:45, 13:30, 16:00, 18:30, 19:45 | 8:30, 11:00, 14:00, 17:00, 19:45 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | 4 Treffer | 3× |
| Geschwister: neugierig | 6:45, 13:30, 16:00, 18:30, 19:45 | 8:30, 11:00, 14:00, 17:00, 19:45 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | 4 Treffer | 3× |
| Geschwister: Wasserratte | 6:45, 13:30, 16:00, 18:30, 19:45 | 8:30, 11:00, 14:00, 17:00, 19:45 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | 4 Treffer | 3× |
| Geschwister: fleißig | 6:45, 13:30, 16:00, 18:30, 19:45 | 8:30, 11:00, 14:00, 17:00, 19:45 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | 4 Treffer | 3× |

Jeder Besuch verschiebt sich zufällig um bis zu 20 Minuten. Zwischen zwei Handgriffen vergehen 10 Sekunden, auch nach einem Spiel; nach dem letzten bleibt der Bot noch 3 Minuten.

## Überblick

| Profil | Lebensdauer in Tagen (Median, Spanne) | Kalendertage (Median) | Tod: Alter | Tod: Hunger | Tod: Krankheit | Tod: lebt noch | Pflegefehler (Median) | krank (Mittel) | Reifeform |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Schulkind | 44,0 (42,5–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Berufstätig | 44,0 (44,0–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 95 % |
| Dreimal am Tag | 44,0 (42,5–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 0 % |
| Streichelt viel | 44,0 (42,5–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,1 | 100 % |
| Snack-Fan | 44,0 (42,5–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 2,9 | 100 % |
| Vergesslich | 26,0 (6,3–34,0) | 26,0 | 96 | 4 | 0 | 0 | 22,0 | 1,9 | 0 % |
| Wochenendpause | 44,0 (41,0–44,1) | 60,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 63 % |
| Spielkind | 44,0 (44,0–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 0 % |
| Kuschler | 44,0 (44,0–44,0) | 44,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Kuschler, dreimal | 38,5 (32,5–42,5) | 38,5 | 100 | 0 | 0 | 0 | 4,0 | 0,0 | 0 % |
| Nascher | 40,0 (39,0–42,0) | 40,0 | 100 | 0 | 0 | 0 | 0,0 | 20,9 | 0 % |
| Streng | 41,0 (35,5–44,0) | 41,0 | 100 | 0 | 0 | 0 | 2,0 | 0,0 | 0 % |
| Lässt alles durchgehen | 23,0 (23,0–23,0) | 23,0 | 100 | 0 | 0 | 0 | 24,0 | 0,0 | 0 % |
| Nachteule | 27,0 (27,0–27,0) | 27,0 | 100 | 0 | 0 | 0 | 35,0 | 4,3 | 0 % |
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
| Streichelt viel | 0,0 | 0,0 | 0,0 | 0,0 |
| Snack-Fan | 0,0 | 0,0 | 0,0 | 0,2 |
| Vergesslich | 7,4 | 5,9 | 0,0 | 8,9 |
| Wochenendpause | 0,0 | 0,0 | 0,0 | 0,0 |
| Spielkind | 0,0 | 0,0 | 0,0 | 0,0 |
| Kuschler | 0,0 | 0,0 | 0,0 | 0,0 |
| Kuschler, dreimal | 0,0 | 3,4 | 0,0 | 0,4 |
| Nascher | 0,0 | 0,0 | 0,0 | 0,0 |
| Streng | 0,0 | 1,9 | 0,0 | 0,5 |
| Lässt alles durchgehen | 0,0 | 23,2 | 0,0 | 0,5 |
| Nachteule | 17,6 | 5,7 | 0,0 | 12,0 |
| Geschwister: flink | 0,0 | 0,0 | 0,0 | 0,0 |
| Geschwister: neugierig | 0,0 | 0,0 | 0,0 | 0,0 |
| Geschwister: Wasserratte | 0,0 | 0,0 | 0,0 | 0,0 |
| Geschwister: fleißig | 0,0 | 0,0 | 0,0 | 0,0 |

## Etwas zu tun? Handgriffe je Besuch

Gezählt werden wache Besuche nach dem Schlüpfen. Ein Handgriff ist angenommene Pflege außer Streicheln (das geht immer). „Beschäftigt“: Minuten vom Ankommen bis zum letzten Handgriff. „Leer“: wache Besuche ohne einen einzigen Handgriff. „Schlafend angetroffen“: Anteil aller Besuche nach dem Schlüpfen, bei denen Mochipo schlief – sie zählen in den übrigen Spalten nicht mit, dort gibt es außer dem Licht nichts zu tun.

| Profil | Stufe | Besuche | Handgriffe je Besuch | beschäftigt, Minuten | leer | schlafend angetroffen |
| --- | --- | --- | --- | --- | --- | --- |
| Schulkind | Baby | 276 | 7,9 | 2,5 | 0 % |  |
|  | Kind | 1161 | 4,9 | 1,9 | 0 % |  |
|  | Jugend | 2944 | 4,6 | 1,9 | 0 % |  |
|  | Erwachsen | 13728 | 4,4 | 1,8 | 0 % |  |
|  | Senior | 2462 | 4,4 | 1,8 | 0 % |  |
|  | alle | 20571 | 4,5 | 1,8 | 0 % | 6 % |
| Berufstätig | Baby | 205 | 9,3 | 2,8 | 0 % |  |
|  | Kind | 758 | 5,9 | 2,0 | 0 % |  |
|  | Jugend | 1858 | 5,7 | 2,0 | 0 % |  |
|  | Erwachsen | 10229 | 5,2 | 1,9 | 0 % |  |
|  | Senior | 1859 | 5,2 | 1,9 | 0 % |  |
|  | alle | 14909 | 5,4 | 1,9 | 0 % | 15 % |
| Dreimal am Tag | Baby | 149 | 8,5 | 2,0 | 0 % |  |
|  | Kind | 767 | 6,2 | 2,0 | 0 % |  |
|  | Jugend | 2098 | 5,7 | 2,1 | 0 % |  |
|  | Erwachsen | 8192 | 5,6 | 2,0 | 0 % |  |
|  | Senior | 1497 | 5,7 | 2,0 | 0 % |  |
|  | alle | 12703 | 5,7 | 2,0 | 0 % | 2 % |
| Streichelt viel | Baby | 268 | 8,3 | 4,1 | 0 % |  |
|  | Kind | 1160 | 5,2 | 3,2 | 0 % |  |
|  | Jugend | 2958 | 4,9 | 3,2 | 0 % |  |
|  | Erwachsen | 13742 | 4,6 | 3,1 | 0 % |  |
|  | Senior | 2459 | 4,6 | 3,0 | 0 % |  |
|  | alle | 20587 | 4,7 | 3,1 | 0 % | 6 % |
| Snack-Fan | Baby | 252 | 7,7 | 2,5 | 0 % |  |
|  | Kind | 1034 | 5,0 | 2,2 | 0 % |  |
|  | Jugend | 2792 | 4,5 | 2,2 | 0 % |  |
|  | Erwachsen | 11108 | 4,3 | 2,2 | 0 % |  |
|  | Senior | 2004 | 4,3 | 2,2 | 0 % |  |
|  | alle | 17190 | 4,4 | 2,2 | 0 % | 2 % |
| Vergesslich | Baby | 111 | 8,4 | 2,0 | 0 % |  |
|  | Kind | 486 | 6,7 | 2,0 | 0 % |  |
|  | Jugend | 1449 | 6,4 | 2,2 | 0 % |  |
|  | Erwachsen | 2069 | 6,3 | 2,1 | 0 % |  |
|  | Senior | 970 | 6,3 | 2,1 | 0 % |  |
|  | alle | 5085 | 6,4 | 2,1 | 0 % | 4 % |
| Wochenendpause | Baby | 207 | 9,3 | 2,8 | 0 % |  |
|  | Kind | 756 | 5,9 | 2,0 | 0 % |  |
|  | Jugend | 1763 | 5,9 | 2,1 | 0 % |  |
|  | Erwachsen | 10301 | 5,2 | 1,9 | 0 % |  |
|  | Senior | 1864 | 5,1 | 1,9 | 0 % |  |
|  | alle | 14891 | 5,3 | 1,9 | 0 % | 19 % |
| Spielkind | Baby | 455 | 7,1 | 2,5 | 0 % |  |
|  | Kind | 1497 | 4,4 | 1,7 | 0 % |  |
|  | Jugend | 4286 | 4,0 | 1,6 | 0 % |  |
|  | Erwachsen | 17616 | 3,9 | 1,6 | 0 % |  |
|  | Senior | 3190 | 3,8 | 1,6 | 0 % |  |
|  | alle | 27044 | 4,0 | 1,7 | 0 % | 2 % |
| Kuschler | Baby | 250 | 5,3 | 2,1 | 0 % |  |
|  | Kind | 1209 | 3,5 | 1,6 | 0 % |  |
|  | Jugend | 2791 | 3,3 | 1,7 | 0 % |  |
|  | Erwachsen | 11193 | 3,2 | 1,7 | 0 % |  |
|  | Senior | 2010 | 3,2 | 1,7 | 0 % |  |
|  | alle | 17453 | 3,3 | 1,7 | 0 % | 1 % |
| Kuschler, dreimal | Baby | 152 | 5,1 | 1,2 | 0 % |  |
|  | Kind | 752 | 4,1 | 1,6 | 0 % |  |
|  | Jugend | 2099 | 3,9 | 1,7 | 0 % |  |
|  | Erwachsen | 6559 | 3,7 | 1,8 | 0 % |  |
|  | Senior | 1506 | 3,7 | 1,8 | 0 % |  |
|  | alle | 11068 | 3,8 | 1,7 | 0 % | 2 % |
| Nascher | Baby | 262 | 6,5 | 1,6 | 0 % |  |
|  | Kind | 1186 | 3,7 | 1,2 | 0 % |  |
|  | Jugend | 2800 | 3,3 | 1,2 | 0 % |  |
|  | Erwachsen | 9669 | 3,2 | 1,1 | 0 % |  |
|  | Senior | 2000 | 3,2 | 1,2 | 0 % |  |
|  | alle | 15917 | 3,3 | 1,2 | 0 % | 1 % |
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
|  | Kind | 605 | 5,6 | 2,0 | 0 % |  |
|  | Jugend | 1732 | 5,2 | 1,9 | 0 % |  |
|  | Erwachsen | 3808 | 4,6 | 1,7 | 0 % |  |
|  | Senior | 1738 | 4,5 | 1,7 | 0 % |  |
|  | alle | 7943 | 4,8 | 1,7 | 0 % | 26 % |
| Geschwister: flink | Baby | 284 | 7,8 | 2,8 | 0 % |  |
|  | Kind | 1158 | 5,0 | 1,9 | 0 % |  |
|  | Jugend | 2935 | 4,6 | 1,9 | 0 % |  |
|  | Erwachsen | 13730 | 4,2 | 1,8 | 0 % |  |
|  | Senior | 2473 | 4,2 | 1,7 | 0 % |  |
|  | alle | 20580 | 4,4 | 1,8 | 0 % | 6 % |
| Geschwister: neugierig | Baby | 291 | 8,0 | 2,5 | 0 % |  |
|  | Kind | 1161 | 5,2 | 1,8 | 0 % |  |
|  | Jugend | 2945 | 4,9 | 1,8 | 0 % |  |
|  | Erwachsen | 13778 | 4,5 | 1,7 | 0 % |  |
|  | Senior | 2467 | 4,5 | 1,7 | 0 % |  |
|  | alle | 20642 | 4,7 | 1,8 | 0 % | 6 % |
| Geschwister: Wasserratte | Baby | 297 | 8,0 | 2,4 | 0 % |  |
|  | Kind | 1166 | 5,2 | 1,8 | 0 % |  |
|  | Jugend | 2938 | 4,9 | 1,8 | 0 % |  |
|  | Erwachsen | 13749 | 4,5 | 1,7 | 0 % |  |
|  | Senior | 2469 | 4,5 | 1,7 | 0 % |  |
|  | alle | 20619 | 4,7 | 1,8 | 0 % | 6 % |
| Geschwister: fleißig | Baby | 290 | 7,7 | 2,5 | 0 % |  |
|  | Kind | 1176 | 4,6 | 1,7 | 0 % |  |
|  | Jugend | 2943 | 4,3 | 1,8 | 0 % |  |
|  | Erwachsen | 13756 | 4,1 | 1,7 | 0 % |  |
|  | Senior | 2471 | 4,1 | 1,7 | 0 % |  |
|  | alle | 20636 | 4,2 | 1,7 | 0 % | 6 % |

## Gewicht

Gemessen beim Ankommen, bei wachen Besuchen nach dem Schlüpfen, in Prozent vom Normalgewicht der Stufe (M2.18). Je Stufe das Mittel, dahinter der Anteil der Besuche, bei denen Mochipo rundlich (r) oder leicht (l) war.

| Profil | Baby | Kind | Jugend | Erwachsen | Senior |
| --- | --- | --- | --- | --- | --- |
| Schulkind | 97 % · r 0 % · l 0 % | 103 % · r 1 % · l 0 % | 102 % · r 1 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % |
| Berufstätig | 95 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 103 % · r 3 % · l 0 % | 103 % · r 2 % · l 0 % | 103 % · r 2 % · l 0 % |
| Dreimal am Tag | 94 % · r 0 % · l 0 % | 101 % · r 1 % · l 0 % | 104 % · r 2 % · l 0 % | 105 % · r 5 % · l 0 % | 105 % · r 5 % · l 0 % |
| Streichelt viel | 98 % · r 1 % · l 0 % | 103 % · r 1 % · l 0 % | 102 % · r 1 % · l 0 % | 103 % · r 2 % · l 0 % | 103 % · r 1 % · l 0 % |
| Snack-Fan | 115 % · r 15 % · l 0 % | 145 % · r 75 % · l 0 % | 151 % · r 82 % · l 0 % | 158 % · r 88 % · l 0 % | 160 % · r 91 % · l 0 % |
| Vergesslich | 94 % · r 0 % · l 6 % | 87 % · r 0 % · l 38 % | 92 % · r 1 % · l 25 % | 93 % · r 1 % · l 26 % | 92 % · r 1 % · l 28 % |
| Wochenendpause | 94 % · r 0 % · l 0 % | 101 % · r 1 % · l 0 % | 103 % · r 3 % · l 0 % | 103 % · r 2 % · l 0 % | 103 % · r 2 % · l 0 % |
| Spielkind | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % |
| Kuschler | 103 % · r 1 % · l 0 % | 119 % · r 11 % · l 0 % | 125 % · r 29 % · l 0 % | 125 % · r 27 % · l 0 % | 125 % · r 26 % · l 0 % |
| Kuschler, dreimal | 98 % · r 0 % · l 0 % | 104 % · r 0 % · l 0 % | 115 % · r 6 % · l 0 % | 119 % · r 12 % · l 0 % | 119 % · r 12 % · l 0 % |
| Nascher | 141 % · r 60 % · l 0 % | 225 % · r 100 % · l 0 % | 237 % · r 100 % · l 0 % | 237 % · r 100 % · l 0 % | 236 % · r 100 % · l 0 % |
| Streng | 92 % · r 0 % · l 0 % | 99 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % |
| Lässt alles durchgehen | 94 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 105 % · r 0 % · l 0 % | 108 % · r 0 % · l 0 % | 108 % · r 0 % · l 0 % |
| Nachteule | 68 % · r 0 % · l 98 % | 70 % · r 0 % · l 89 % | 65 % · r 0 % · l 91 % | 78 % · r 0 % · l 57 % | 83 % · r 0 % · l 41 % |
| Geschwister: flink | 97 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % |
| Geschwister: neugierig | 97 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % |
| Geschwister: Wasserratte | 97 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % |
| Geschwister: fleißig | 97 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % |

## Erziehung (M3.22)

Median der Erziehung beim Ankommen: angeboren, an gelebten Tagen (Ende der Jugend ist Tag 11), beim letzten Besuch in der Jugend. Dahinter, wann sie zum ersten Mal voll war (Median der Leben, die es schaffen, und ihr Anteil), und woher sie kam: je Leben im Mittel, wie oft jeder Faktor zählte. Ziel (BG): Wer pflegt, erreicht 100 % frühestens gegen Ende der Jugend; frech wird man vor allem durch Nachgeben.

| Profil | Start | Tag 2 | Tag 5 | Tag 8 | Tag 11 | Tag 20 | Ende Jugend | voll ab Tag | Nein | Loben | Bett | Kunststück | Trost | Mahlzeit | Nachgeben |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Schulkind | 30 % | 45 % | 72 % | 98 % | 100 % | 100 % | 100 % | 8,0 · 100 % | 30,2 | 76,0 | 43,8 | 17,4 | 25,4 | 37,2 | 7,0 |
| Berufstätig | 30 % | 42 % | 59 % | 76 % | 91 % | 100 % | 90 % | 12,4 · 100 % | 10,3 | 62,0 | 39,8 | 16,8 | 24,9 | 37,1 | 2,6 |
| Dreimal am Tag | 30 % | 42 % | 58 % | 77 % | 95 % | 100 % | 95 % | 11,5 · 100 % | 7,9 | 55,5 | 39,9 | 16,1 | 22,2 | 35,4 | 1,9 |
| Streichelt viel | 30 % | 45 % | 69 % | 98 % | 100 % | 100 % | 100 % | 8,0 · 100 % | 29,9 | 81,3 | 43,9 | 18,1 | 27,0 | 36,8 | 7,1 |
| Snack-Fan | 30 % | 37 % | 55 % | 74 % | 90 % | 100 % | 90 % | 12,5 · 100 % | 17,4 | 42,8 | 41,1 | 10,5 | 14,4 | 17,1 | 4,7 |
| Vergesslich | 30 % | 34 % | 42 % | 50 % | 60 % | 87 % | 60 % | 20,5 · 69 % | 4,1 | 16,9 | 15,1 | 7,7 | 11,3 | 18,6 | 3,9 |
| Wochenendpause | 30 % | 42 % | 57 % | 74 % | 90 % | 100 % | 90 % | 12,5 · 100 % | 9,8 | 61,8 | 46,9 | 17,1 | 23,9 | 37,4 | 2,2 |
| Spielkind | 30 % | 46 % | 78 % | 100 % | 100 % | 100 % | 100 % | 7,2 · 100 % | 46,0 | 91,0 | 44,0 | 13,0 | 0,0 | 43,4 | 11,6 |
| Kuschler | 30 % | 35 % | 50 % | 64 % | 77 % | 100 % | 77 % | 17,5 · 100 % | 18,4 | 14,6 | 43,6 | 0,0 | 0,0 | 38,5 | 4,7 |
| Kuschler, dreimal | 30 % | 30 % | 41 % | 51 % | 59 % | 80 % | 59 % | 27,0 · 89 % | 6,6 | 5,3 | 34,1 | 0,0 | 0,0 | 33,2 | 1,8 |
| Nascher | 30 % | 37 % | 52 % | 66 % | 79 % | 100 % | 79 % | 17,0 · 100 % | 16,6 | 27,1 | 39,7 | 0,0 | 0,0 | 3,7 | 4,3 |
| Streng | 30 % | 37 % | 57 % | 77 % | 94 % | 100 % | 94 % | 11,5 · 100 % | 7,8 | 55,1 | 36,6 | 13,4 | 0,0 | 40,7 | 0,0 |
| Lässt alles durchgehen | 30 % | 28 % | 26 % | 24 % | 23 % | 17 % | 23 % | nie | 0,0 | 0,0 | 19,1 | 0,0 | 0,0 | 17,0 | 8,2 |
| Nachteule | 30 % | 37 % | 53 % | 71 % | 87 % | 100 % | 86 % | 13,1 · 99 % | 12,9 | 33,1 | 0,0 | 8,8 | 12,1 | 23,5 | 3,3 |
| Geschwister: flink | 30 % | 47 % | 69 % | 95 % | 100 % | 100 % | 100 % | 8,7 · 100 % | 29,9 | 67,1 | 43,8 | 10,4 | 21,9 | 38,7 | 7,5 |
| Geschwister: neugierig | 30 % | 48 % | 71 % | 96 % | 100 % | 100 % | 100 % | 8,3 · 100 % | 29,5 | 85,3 | 43,9 | 14,6 | 29,2 | 39,0 | 7,8 |
| Geschwister: Wasserratte | 30 % | 48 % | 73 % | 100 % | 100 % | 100 % | 100 % | 7,5 · 100 % | 29,3 | 85,2 | 43,9 | 14,7 | 28,8 | 39,0 | 6,8 |
| Geschwister: fleißig | 30 % | 48 % | 69 % | 95 % | 100 % | 100 % | 100 % | 8,4 · 100 % | 28,9 | 65,0 | 43,9 | 37,4 | 21,5 | 39,3 | 7,6 |

## Formen

Jede Form des Katalogs nach dem Ei mit den Profilen, die sie erreichen, und dem Anteil ihrer Leben. Prüfpunkt P1 verlangt, dass jede Form von mindestens einem Bot erreicht wird.

Alle 23 Formen nach dem Ei werden erreicht.

| Form | Stufe | erreicht von |
| --- | --- | --- |
| `baby` | baby | Schulkind 100 %, Berufstätig 100 %, Dreimal am Tag 100 %, Streichelt viel 100 %, Snack-Fan 100 %, Vergesslich 100 %, Wochenendpause 100 %, Spielkind 100 %, Kuschler 100 %, Kuschler, dreimal 100 %, Nascher 100 %, Streng 100 %, Lässt alles durchgehen 100 %, Nachteule 100 %, Geschwister: flink 100 %, Geschwister: neugierig 100 %, Geschwister: Wasserratte 100 %, Geschwister: fleißig 100 % |
| `child-balanced` | child | Berufstätig 2 %, Streichelt viel 3 %, Snack-Fan 5 %, Vergesslich 1 %, Wochenendpause 1 %, Spielkind 3 %, Kuschler 9 %, Nascher 2 %, Lässt alles durchgehen 1 %, Nachteule 2 %, Geschwister: fleißig 2 % |
| `child-lively` | child | Schulkind 40 %, Berufstätig 45 %, Dreimal am Tag 46 %, Streichelt viel 34 %, Snack-Fan 32 %, Vergesslich 48 %, Wochenendpause 45 %, Spielkind 74 %, Kuschler 16 %, Kuschler, dreimal 46 %, Streng 49 %, Lässt alles durchgehen 52 %, Nachteule 44 %, Geschwister: flink 57 %, Geschwister: neugierig 61 %, Geschwister: Wasserratte 24 %, Geschwister: fleißig 42 % |
| `child-gentle` | child | Schulkind 27 %, Berufstätig 26 %, Dreimal am Tag 23 %, Streichelt viel 32 %, Snack-Fan 37 %, Vergesslich 25 %, Wochenendpause 24 %, Spielkind 9 %, Kuschler 62 %, Kuschler, dreimal 31 %, Nascher 94 %, Streng 23 %, Lässt alles durchgehen 25 %, Nachteule 25 %, Geschwister: flink 22 %, Geschwister: neugierig 23 %, Geschwister: Wasserratte 20 %, Geschwister: fleißig 28 % |
| `child-splashy` | child | Schulkind 33 %, Berufstätig 27 %, Dreimal am Tag 31 %, Streichelt viel 31 %, Snack-Fan 26 %, Vergesslich 26 %, Wochenendpause 30 %, Spielkind 14 %, Kuschler 13 %, Kuschler, dreimal 23 %, Nascher 4 %, Streng 28 %, Lässt alles durchgehen 22 %, Nachteule 29 %, Geschwister: flink 21 %, Geschwister: neugierig 16 %, Geschwister: Wasserratte 56 %, Geschwister: fleißig 28 % |
| `teen-balanced` | teen | Schulkind 2 %, Berufstätig 3 %, Dreimal am Tag 1 %, Streichelt viel 4 %, Snack-Fan 3 %, Vergesslich 2 %, Wochenendpause 4 %, Kuschler, dreimal 11 %, Streng 8 %, Nachteule 2 %, Geschwister: flink 4 %, Geschwister: neugierig 1 %, Geschwister: Wasserratte 6 %, Geschwister: fleißig 1 % |
| `teen-wild` | teen | Schulkind 19 %, Berufstätig 19 %, Dreimal am Tag 19 %, Streichelt viel 10 %, Snack-Fan 10 %, Vergesslich 25 %, Wochenendpause 18 %, Spielkind 90 %, Kuschler, dreimal 13 %, Streng 20 %, Lässt alles durchgehen 38 %, Nachteule 23 %, Geschwister: flink 48 %, Geschwister: neugierig 12 %, Geschwister: Wasserratte 11 %, Geschwister: fleißig 10 % |
| `teen-gentle` | teen | Schulkind 27 %, Berufstätig 19 %, Dreimal am Tag 18 %, Streichelt viel 58 %, Snack-Fan 14 %, Vergesslich 16 %, Wochenendpause 18 %, Spielkind 3 %, Kuschler 100 %, Kuschler, dreimal 52 %, Streng 15 %, Lässt alles durchgehen 16 %, Nachteule 19 %, Geschwister: flink 23 %, Geschwister: neugierig 24 %, Geschwister: Wasserratte 21 %, Geschwister: fleißig 20 % |
| `teen-round` | teen | Schulkind 6 %, Berufstätig 9 %, Dreimal am Tag 5 %, Streichelt viel 2 %, Snack-Fan 46 %, Vergesslich 8 %, Wochenendpause 8 %, Spielkind 1 %, Kuschler, dreimal 6 %, Nascher 100 %, Streng 6 %, Lässt alles durchgehen 12 %, Nachteule 6 %, Geschwister: flink 5 %, Geschwister: neugierig 5 %, Geschwister: Wasserratte 3 %, Geschwister: fleißig 7 % |
| `teen-explorer` | teen | Schulkind 24 %, Berufstätig 29 %, Dreimal am Tag 31 %, Streichelt viel 14 %, Snack-Fan 11 %, Vergesslich 30 %, Wochenendpause 30 %, Spielkind 3 %, Kuschler, dreimal 11 %, Streng 29 %, Lässt alles durchgehen 19 %, Nachteule 28 %, Geschwister: flink 11 %, Geschwister: neugierig 49 %, Geschwister: Wasserratte 11 %, Geschwister: fleißig 48 % |
| `teen-splashy` | teen | Schulkind 22 %, Berufstätig 21 %, Dreimal am Tag 26 %, Streichelt viel 12 %, Snack-Fan 16 %, Vergesslich 19 %, Wochenendpause 22 %, Spielkind 3 %, Kuschler, dreimal 7 %, Streng 22 %, Lässt alles durchgehen 15 %, Nachteule 22 %, Geschwister: flink 9 %, Geschwister: neugierig 9 %, Geschwister: Wasserratte 48 %, Geschwister: fleißig 14 % |
| `secret-star` | adult | Berufstätig 1 %, Streichelt viel 1 %, Geschwister: neugierig 1 %, Geschwister: Wasserratte 1 %, Geschwister: fleißig 3 % |
| `secret-heart` | adult | Kuschler 100 % |
| `secret-moon` | adult | Nachteule 47 % |
| `adult-playful` | adult | Schulkind 13 %, Berufstätig 13 %, Dreimal am Tag 11 %, Streichelt viel 5 %, Snack-Fan 5 %, Vergesslich 13 %, Wochenendpause 11 %, Spielkind 77 %, Kuschler, dreimal 3 %, Streng 11 %, Lässt alles durchgehen 7 %, Nachteule 7 %, Geschwister: flink 25 %, Geschwister: neugierig 10 %, Geschwister: Wasserratte 10 %, Geschwister: fleißig 7 % |
| `adult-gourmand` | adult | Schulkind 7 %, Berufstätig 11 %, Dreimal am Tag 12 %, Streichelt viel 4 %, Snack-Fan 48 %, Vergesslich 17 %, Wochenendpause 15 %, Spielkind 1 %, Kuschler, dreimal 3 %, Nascher 100 %, Streng 5 %, Lässt alles durchgehen 10 %, Nachteule 9 %, Geschwister: flink 4 %, Geschwister: neugierig 1 %, Geschwister: Wasserratte 3 %, Geschwister: fleißig 4 % |
| `adult-explorer` | adult | Schulkind 6 %, Berufstätig 8 %, Dreimal am Tag 7 %, Streichelt viel 4 %, Snack-Fan 2 %, Vergesslich 11 %, Wochenendpause 10 %, Streng 7 %, Lässt alles durchgehen 7 %, Nachteule 7 %, Geschwister: flink 1 %, Geschwister: neugierig 26 %, Geschwister: Wasserratte 2 %, Geschwister: fleißig 1 % |
| `adult-swimmer` | adult | Schulkind 10 %, Berufstätig 12 %, Dreimal am Tag 12 %, Streichelt viel 11 %, Snack-Fan 4 %, Vergesslich 21 %, Wochenendpause 10 %, Spielkind 2 %, Streng 14 %, Lässt alles durchgehen 11 %, Nachteule 3 %, Geschwister: flink 6 %, Geschwister: neugierig 5 %, Geschwister: Wasserratte 27 %, Geschwister: fleißig 5 % |
| `adult-acrobat` | adult | Schulkind 8 %, Berufstätig 11 %, Dreimal am Tag 10 %, Streichelt viel 2 %, Snack-Fan 3 %, Vergesslich 13 %, Wochenendpause 6 %, Spielkind 1 %, Kuschler, dreimal 1 %, Streng 8 %, Lässt alles durchgehen 8 %, Nachteule 4 %, Geschwister: flink 4 %, Geschwister: neugierig 3 %, Geschwister: Wasserratte 4 %, Geschwister: fleißig 21 % |
| `adult-cuddly` | adult | Schulkind 20 %, Berufstätig 17 %, Dreimal am Tag 18 %, Streichelt viel 49 %, Snack-Fan 14 %, Vergesslich 18 %, Wochenendpause 19 %, Kuschler, dreimal 89 %, Streng 6 %, Lässt alles durchgehen 12 %, Nachteule 12 %, Geschwister: flink 20 %, Geschwister: neugierig 19 %, Geschwister: Wasserratte 18 %, Geschwister: fleißig 17 % |
| `adult-dutiful` | adult | Schulkind 36 %, Berufstätig 27 %, Dreimal am Tag 29 %, Streichelt viel 24 %, Snack-Fan 23 %, Vergesslich 5 %, Wochenendpause 29 %, Spielkind 19 %, Kuschler, dreimal 3 %, Streng 49 %, Nachteule 11 %, Geschwister: flink 40 %, Geschwister: neugierig 35 %, Geschwister: Wasserratte 35 %, Geschwister: fleißig 42 % |
| `adult-rascal` | adult | Vergesslich 1 %, Kuschler, dreimal 1 %, Lässt alles durchgehen 45 % |
| `adult-balanced` | adult | Dreimal am Tag 1 %, Snack-Fan 1 % |

## Eigenart (M3.13, Zielwerte AX5)

Geschwister haben denselben Alltag wie das Schulkind und je einen anderen Liebling. Je Paar: Anteil der Leben, bei denen die Erwachsenenformen verschieden sind. Jedes Kind hat sein eigenes Ei (Ziel: mindestens die Hälfte); die letzte Spalte zeigt zum Vergleich, was dasselbe Ei mit derselben Begabung bei beiden würde.

| Geschwister | verschieden | mit demselben Ei |
| --- | --- | --- |
| Geschwister: flink – Geschwister: neugierig | 79 % | 41 % |
| Geschwister: flink – Geschwister: Wasserratte | 78 % | 41 % |
| Geschwister: flink – Geschwister: fleißig | 77 % | 44 % |
| Geschwister: neugierig – Geschwister: Wasserratte | 82 % | 54 % |
| Geschwister: neugierig – Geschwister: fleißig | 80 % | 51 % |
| Geschwister: Wasserratte – Geschwister: fleißig | 79 % | 51 % |

Je Alltags- und Geschwisterprofil: die häufigste Form jeder Stufe (Ziel: höchstens 60 %) und der Anteil der Geheimformen (Ziel: unter 10 %).

| Profil | Kind | Jugend | Erwachsen | Geheimformen |
| --- | --- | --- | --- | --- |
| Schulkind | `child-lively` 40 % | `teen-gentle` 27 % | `adult-dutiful` 36 % | 0 % |
| Berufstätig | `child-lively` 45 % | `teen-explorer` 29 % | `adult-dutiful` 27 % | 1 % |
| Dreimal am Tag | `child-lively` 46 % | `teen-explorer` 31 % | `adult-dutiful` 29 % | 0 % |
| Streichelt viel | `child-lively` 34 % | `teen-gentle` 58 % | `adult-cuddly` 49 % | 1 % |
| Snack-Fan | `child-gentle` 37 % | `teen-round` 46 % | `adult-gourmand` 48 % | 0 % |
| Vergesslich | `child-lively` 48 % | `teen-explorer` 30 % | `adult-swimmer` 21 % | 0 % |
| Wochenendpause | `child-lively` 45 % | `teen-explorer` 30 % | `adult-dutiful` 29 % | 0 % |
| Geschwister: flink | `child-lively` 57 % | `teen-wild` 48 % | `adult-dutiful` 40 % | 0 % |
| Geschwister: neugierig | `child-lively` 61 % | `teen-explorer` 49 % | `adult-dutiful` 35 % | 1 % |
| Geschwister: Wasserratte | `child-splashy` 56 % | `teen-splashy` 48 % | `adult-dutiful` 35 % | 1 % |
| Geschwister: fleißig | `child-lively` 42 % | `teen-explorer` 48 % | `adult-dutiful` 42 % | 3 % |

## Vielfalt: dasselbe Kind, neues Ei

Ein Kind spielt immer auf dieselbe Weise und zieht 40 Eier groß. Je Alltag 21 Kinder: sieben Lieblinge (auch keiner), je lasch, mittel und streng erzogen. „Wieder gleich“: So oft bekommen zwei seiner Eier dieselbe Form (Ziel beim Erwachsenen: höchstens 35 %, wer viel streichelt höchstens die Hälfte). „Erziehung ändert“: bei so vielen Eiern führt strenge statt lascher Erziehung zu einem anderen Erwachsenen (Ziel: mindestens ein Drittel). „Begabung entschied“: So oft nennt das Spiel die Begabung als Grund, weil etwas anderes gespielt wurde.

| Alltag | Kind wieder gleich | Jugend wieder gleich | Erwachsen wieder gleich | am wenigsten Abwechslung | Erziehung ändert | Begabung entschied | häufigste Erwachsene |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Schulkind | 35 % | 24 % | 25 % | 55 % | 52 % | 38 % | `adult-dutiful` 19 %, `adult-rascal` 17 %, `adult-swimmer` 16 %, `adult-cuddly` 15 %, `adult-gourmand` 11 % |
| Berufstätig | 33 % | 26 % | 21 % | 36 % | 37 % | 49 % | `adult-swimmer` 20 %, `adult-gourmand` 17 %, `adult-cuddly` 14 %, `adult-dutiful` 14 %, `adult-explorer` 12 % |
| Dreimal am Tag | 34 % | 28 % | 22 % | 40 % | 38 % | 47 % | `adult-swimmer` 20 %, `adult-gourmand` 16 %, `adult-dutiful` 15 %, `adult-cuddly` 14 %, `adult-explorer` 11 % |
| Streichelt viel | 32 % | 43 % | 47 % | 81 % | 44 % | 20 % | `adult-cuddly` 61 %, `adult-dutiful` 13 %, `adult-swimmer` 8 %, `adult-gourmand` 5 %, `adult-rascal` 4 % |

## Prüfung der Bots

Abgelehnte Handgriffe aller Bots zusammen (meist beginnt zwischen zwei Handgriffen die Schlafenszeit): `exercise: sick` 3×, `meal: asleep` 1×, `meal: sick` 1219×, `play: asleep` 1×, `play: sick` 2×, `praise: asleep` 45×, `praise: dead` 1×, `snack: sick` 695×, `stroke: asleep` 27×, `stroke: dead` 36×, `toy: asleep` 41×, `toy: dead` 16×, `toy: sick` 4×, `wash: asleep` 10×, `wash: dead` 2×.
