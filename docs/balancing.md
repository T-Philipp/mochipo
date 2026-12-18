# Balancing – Lebenslauf-Simulator

Erzeugt mit `npm run lifesim` (M1.11). **Nicht von Hand ändern** – nach jeder Änderung an `src/core/balance.ts` oder an den Regeln neu erzeugen und den Unterschied ansehen.

Regelversion 9 · 100 Startwerte je Profil · jedes Leben beginnt an einem Montag im Januar (UTC+1) mit dem ersten Besuch.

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

Jeder Besuch verschiebt sich zufällig um bis zu 20 Minuten. Zwischen zwei Handgriffen vergehen 10 Sekunden, auch nach einem Spiel; nach dem letzten bleibt der Bot noch 3 Minuten.

## Überblick

| Profil | Lebensdauer in Tagen (Median, Spanne) | Kalendertage (Median) | Tod: Alter | Tod: Hunger | Tod: Krankheit | Tod: lebt noch | Pflegefehler (Median) | krank (Mittel) | Reifeform |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Schulkind | 53,0 (51,5–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Berufstätig | 53,0 (53,0–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 90 % |
| Dreimal am Tag | 53,0 (51,5–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 0 % |
| Snack-Fan | 53,0 (51,5–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 3,1 | 100 % |
| Vergesslich | 37,0 (6,2–38,5) | 37,0 | 96 | 4 | 0 | 0 | 32,5 | 2,3 | 0 % |
| Wochenendpause | 53,0 (53,0–53,1) | 73,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 58 % |
| Spielkind | 53,0 (53,0–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 0 % |
| Kuschler | 53,0 (53,0–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Kuschler, dreimal | 48,5 (42,5–53,0) | 48,5 | 100 | 0 | 0 | 0 | 3,0 | 0,0 | 0 % |
| Nascher | 48,0 (45,5–50,0) | 48,0 | 100 | 0 | 0 | 0 | 0,0 | 24,5 | 0 % |
| Streng | 50,0 (44,0–53,0) | 50,0 | 100 | 0 | 0 | 0 | 2,0 | 0,0 | 0 % |
| Lässt alles durchgehen | 32,0 (32,0–32,0) | 32,0 | 100 | 0 | 0 | 0 | 33,0 | 0,0 | 0 % |
| Nachteule | 38,0 (38,0–38,0) | 38,0 | 100 | 0 | 0 | 0 | 46,0 | 7,2 | 0 % |

## Pflegefehler nach Art (Mittel je Leben)

| Profil | Hunger | Laune | Häufchen | Licht |
| --- | --- | --- | --- | --- |
| Schulkind | 0,0 | 0,0 | 0,0 | 0,0 |
| Berufstätig | 0,0 | 0,0 | 0,0 | 0,0 |
| Dreimal am Tag | 0,0 | 0,0 | 0,0 | 0,4 |
| Snack-Fan | 0,0 | 0,0 | 0,0 | 0,2 |
| Vergesslich | 10,6 | 8,3 | 0,0 | 12,7 |
| Wochenendpause | 0,0 | 0,0 | 0,0 | 0,0 |
| Spielkind | 0,0 | 0,0 | 0,0 | 0,0 |
| Kuschler | 0,0 | 0,0 | 0,0 | 0,0 |
| Kuschler, dreimal | 0,0 | 3,0 | 0,0 | 0,5 |
| Nascher | 0,0 | 0,0 | 0,0 | 0,0 |
| Streng | 0,0 | 1,2 | 0,0 | 0,5 |
| Lässt alles durchgehen | 0,0 | 32,0 | 0,0 | 0,6 |
| Nachteule | 29,4 | 5,7 | 0,0 | 10,7 |

## Etwas zu tun? Handgriffe je Besuch

Gezählt werden wache Besuche nach dem Schlüpfen. Ein Handgriff ist angenommene Pflege außer Streicheln (das geht immer). „Beschäftigt“: Minuten vom Ankommen bis zum letzten Handgriff. „Leer“: wache Besuche ohne einen einzigen Handgriff. „Schlafend angetroffen“: Anteil aller Besuche nach dem Schlüpfen, bei denen Mochipo schlief – sie zählen in den übrigen Spalten nicht mit, dort gibt es außer dem Licht nichts zu tun.

| Profil | Stufe | Besuche | Handgriffe je Besuch | beschäftigt, Minuten | leer | schlafend angetroffen |
| --- | --- | --- | --- | --- | --- | --- |
| Schulkind | Baby | 277 | 8,2 | 2,0 | 0 % |  |
|  | Kind | 1159 | 5,3 | 2,2 | 0 % |  |
|  | Jugend | 2927 | 5,1 | 2,3 | 0 % |  |
|  | Erwachsen | 18150 | 4,7 | 2,1 | 0 % |  |
|  | Senior | 2490 | 4,7 | 2,2 | 0 % |  |
|  | alle | 25003 | 4,8 | 2,2 | 0 % | 5 % |
| Berufstätig | Baby | 203 | 10,0 | 1,8 | 0 % |  |
|  | Kind | 763 | 6,6 | 2,1 | 0 % |  |
|  | Jugend | 1866 | 6,5 | 2,3 | 0 % |  |
|  | Erwachsen | 13479 | 5,8 | 2,0 | 0 % |  |
|  | Senior | 1809 | 5,8 | 1,9 | 0 % |  |
|  | alle | 18120 | 6,0 | 2,0 | 0 % | 14 % |
| Dreimal am Tag | Baby | 150 | 9,5 | 2,0 | 0 % |  |
|  | Kind | 744 | 6,9 | 2,0 | 0 % |  |
|  | Jugend | 2093 | 6,4 | 1,9 | 0 % |  |
|  | Erwachsen | 10925 | 6,3 | 1,8 | 0 % |  |
|  | Senior | 1489 | 6,3 | 1,8 | 0 % |  |
|  | alle | 15401 | 6,4 | 1,9 | 0 % | 2 % |
| Snack-Fan | Baby | 251 | 7,5 | 2,3 | 0 % |  |
|  | Kind | 1038 | 4,9 | 2,2 | 0 % |  |
|  | Jugend | 2800 | 4,4 | 2,1 | 0 % |  |
|  | Erwachsen | 14677 | 4,4 | 2,1 | 0 % |  |
|  | Senior | 1998 | 4,4 | 2,1 | 0 % |  |
|  | alle | 20764 | 4,4 | 2,1 | 0 % | 1 % |
| Vergesslich | Baby | 120 | 8,9 | 1,8 | 0 % |  |
|  | Kind | 508 | 7,2 | 1,9 | 0 % |  |
|  | Jugend | 1397 | 6,8 | 1,8 | 0 % |  |
|  | Erwachsen | 4132 | 6,8 | 1,8 | 0 % |  |
|  | Senior | 935 | 6,8 | 1,8 | 0 % |  |
|  | alle | 7092 | 6,9 | 1,8 | 0 % | 2 % |
| Wochenendpause | Baby | 205 | 9,9 | 1,8 | 0 % |  |
|  | Kind | 768 | 6,5 | 2,1 | 0 % |  |
|  | Jugend | 1749 | 6,7 | 2,3 | 0 % |  |
|  | Erwachsen | 13667 | 5,7 | 1,9 | 0 % |  |
|  | Senior | 1859 | 5,7 | 1,9 | 0 % |  |
|  | alle | 18248 | 5,9 | 1,9 | 0 % | 18 % |
| Spielkind | Baby | 454 | 7,5 | 2,1 | 0 % |  |
|  | Kind | 1500 | 4,8 | 2,3 | 0 % |  |
|  | Jugend | 4272 | 4,4 | 2,2 | 0 % |  |
|  | Erwachsen | 23249 | 4,3 | 2,1 | 0 % |  |
|  | Senior | 3163 | 4,4 | 2,1 | 0 % |  |
|  | alle | 32638 | 4,4 | 2,1 | 0 % | 2 % |
| Kuschler | Baby | 255 | 5,3 | 1,9 | 0 % |  |
|  | Kind | 1199 | 3,1 | 1,9 | 0 % |  |
|  | Jugend | 2804 | 3,1 | 1,9 | 0 % |  |
|  | Erwachsen | 14791 | 3,1 | 1,9 | 0 % |  |
|  | Senior | 2007 | 3,1 | 1,9 | 0 % |  |
|  | alle | 21056 | 3,1 | 1,9 | 0 % | 0 % |
| Kuschler, dreimal | Baby | 153 | 5,1 | 1,9 | 0 % |  |
|  | Kind | 746 | 3,9 | 1,8 | 0 % |  |
|  | Jugend | 2099 | 3,7 | 1,9 | 0 % |  |
|  | Erwachsen | 9603 | 3,7 | 1,9 | 0 % |  |
|  | Senior | 1509 | 3,7 | 1,9 | 0 % |  |
|  | alle | 14110 | 3,7 | 1,9 | 0 % | 2 % |
| Nascher | Baby | 258 | 6,3 | 1,6 | 0 % |  |
|  | Kind | 1193 | 3,5 | 1,2 | 0 % |  |
|  | Jugend | 2797 | 3,3 | 1,1 | 0 % |  |
|  | Erwachsen | 12943 | 3,2 | 1,2 | 0 % |  |
|  | Senior | 1999 | 3,3 | 1,2 | 0 % |  |
|  | alle | 19190 | 3,3 | 1,2 | 0 % | 1 % |
| Streng | Baby | 154 | 7,0 | 1,7 | 0 % |  |
|  | Kind | 752 | 6,0 | 1,8 | 0 % |  |
|  | Jugend | 2103 | 5,8 | 1,7 | 0 % |  |
|  | Erwachsen | 10365 | 5,8 | 1,8 | 0 % |  |
|  | Senior | 1503 | 5,8 | 1,7 | 0 % |  |
|  | alle | 14877 | 5,8 | 1,8 | 0 % | 2 % |
| Lässt alles durchgehen | Baby | 156 | 5,0 | 2,2 | 0 % |  |
|  | Kind | 738 | 3,8 | 1,9 | 0 % |  |
|  | Jugend | 2098 | 3,6 | 1,7 | 0 % |  |
|  | Erwachsen | 4798 | 3,6 | 1,7 | 0 % |  |
|  | Senior | 1490 | 3,6 | 1,7 | 0 % |  |
|  | alle | 9280 | 3,6 | 1,7 | 0 % | 3 % |
| Nachteule | Baby | 60 | 9,8 | 2,7 | 0 % |  |
|  | Kind | 592 | 5,8 | 2,6 | 0 % |  |
|  | Jugend | 1756 | 5,5 | 2,4 | 1 % |  |
|  | Erwachsen | 7120 | 4,9 | 2,3 | 1 % |  |
|  | Senior | 1617 | 4,9 | 2,3 | 1 % |  |
|  | alle | 11145 | 5,1 | 2,3 | 1 % | 26 % |

## Gewicht

Gemessen beim Ankommen, bei wachen Besuchen nach dem Schlüpfen, in Prozent vom Normalgewicht der Stufe (M2.18). Je Stufe das Mittel, dahinter der Anteil der Besuche, bei denen Mochipo rundlich (r) oder leicht (l) war.

| Profil | Baby | Kind | Jugend | Erwachsen | Senior |
| --- | --- | --- | --- | --- | --- |
| Schulkind | 98 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % |
| Berufstätig | 95 % · r 0 % · l 0 % | 101 % · r 1 % · l 0 % | 101 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % |
| Dreimal am Tag | 94 % · r 0 % · l 0 % | 99 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % |
| Snack-Fan | 121 % · r 29 % · l 0 % | 166 % · r 96 % · l 0 % | 195 % · r 100 % · l 0 % | 205 % · r 100 % · l 0 % | 204 % · r 100 % · l 0 % |
| Vergesslich | 92 % · r 0 % · l 11 % | 90 % · r 0 % · l 28 % | 90 % · r 0 % · l 29 % | 89 % · r 0 % · l 31 % | 87 % · r 0 % · l 37 % |
| Wochenendpause | 94 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 101 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % |
| Spielkind | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % |
| Kuschler | 103 % · r 0 % · l 0 % | 118 % · r 6 % · l 0 % | 120 % · r 13 % · l 0 % | 121 % · r 15 % · l 0 % | 121 % · r 17 % · l 0 % |
| Kuschler, dreimal | 98 % · r 0 % · l 0 % | 104 % · r 0 % · l 0 % | 113 % · r 3 % · l 0 % | 117 % · r 8 % · l 0 % | 117 % · r 8 % · l 0 % |
| Nascher | 141 % · r 59 % · l 0 % | 226 % · r 100 % · l 0 % | 236 % · r 100 % · l 0 % | 237 % · r 100 % · l 0 % | 237 % · r 100 % · l 0 % |
| Streng | 92 % · r 0 % · l 0 % | 99 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % | 100 % · r 0 % · l 0 % |
| Lässt alles durchgehen | 94 % · r 0 % · l 0 % | 99 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % | 102 % · r 0 % · l 0 % |
| Nachteule | 69 % · r 0 % · l 98 % | 69 % · r 0 % · l 92 % | 59 % · r 0 % · l 99 % | 69 % · r 0 % · l 76 % | 71 % · r 0 % · l 70 % |

## Formen

Jede Form des Katalogs nach dem Ei mit den Profilen, die sie erreichen, und dem Anteil ihrer Leben. Prüfpunkt P1 verlangt, dass jede Form von mindestens einem Bot erreicht wird.

Alle 15 Formen nach dem Ei werden erreicht.

| Form | Stufe | erreicht von |
| --- | --- | --- |
| `baby` | baby | Schulkind 100 %, Berufstätig 100 %, Dreimal am Tag 100 %, Snack-Fan 100 %, Vergesslich 100 %, Wochenendpause 100 %, Spielkind 100 %, Kuschler 100 %, Kuschler, dreimal 100 %, Nascher 100 %, Streng 100 %, Lässt alles durchgehen 100 %, Nachteule 100 % |
| `child-lively` | child | Schulkind 1 %, Berufstätig 2 %, Dreimal am Tag 4 %, Snack-Fan 10 %, Vergesslich 16 %, Wochenendpause 1 %, Spielkind 12 %, Kuschler, dreimal 7 %, Nascher 87 %, Streng 32 %, Lässt alles durchgehen 77 %, Nachteule 14 % |
| `child-gentle` | child | Schulkind 99 %, Berufstätig 98 %, Dreimal am Tag 96 %, Snack-Fan 90 %, Vergesslich 84 %, Wochenendpause 99 %, Spielkind 88 %, Kuschler 100 %, Kuschler, dreimal 93 %, Nascher 13 %, Streng 68 %, Lässt alles durchgehen 23 %, Nachteule 86 % |
| `teen-wild` | teen | Berufstätig 2 %, Dreimal am Tag 1 %, Vergesslich 1 %, Wochenendpause 2 %, Spielkind 83 %, Kuschler, dreimal 1 %, Lässt alles durchgehen 78 % |
| `teen-gentle` | teen | Schulkind 96 %, Berufstätig 68 %, Dreimal am Tag 63 %, Snack-Fan 4 %, Vergesslich 70 %, Wochenendpause 79 %, Kuschler 100 %, Kuschler, dreimal 86 %, Streng 92 %, Nachteule 90 % |
| `teen-round` | teen | Schulkind 4 %, Berufstätig 30 %, Dreimal am Tag 36 %, Snack-Fan 96 %, Vergesslich 29 %, Wochenendpause 19 %, Spielkind 17 %, Kuschler, dreimal 13 %, Nascher 100 %, Streng 8 %, Lässt alles durchgehen 22 %, Nachteule 10 % |
| `secret-star` | adult | Schulkind 89 %, Berufstätig 16 %, Dreimal am Tag 10 %, Wochenendpause 2 % |
| `secret-heart` | adult | Schulkind 11 %, Snack-Fan 100 %, Kuschler 100 % |
| `secret-moon` | adult | Nachteule 24 % |
| `adult-playful` | adult | Spielkind 80 % |
| `adult-gourmand` | adult | Nascher 100 % |
| `adult-cuddly` | adult | Berufstätig 51 %, Dreimal am Tag 60 %, Vergesslich 7 %, Wochenendpause 51 %, Kuschler, dreimal 97 %, Nachteule 10 % |
| `adult-dutiful` | adult | Vergesslich 22 %, Streng 78 %, Nachteule 7 % |
| `adult-rascal` | adult | Lässt alles durchgehen 78 % |
| `adult-balanced` | adult | Berufstätig 33 %, Dreimal am Tag 30 %, Vergesslich 69 %, Wochenendpause 47 %, Spielkind 20 %, Kuschler, dreimal 3 %, Streng 22 %, Lässt alles durchgehen 22 %, Nachteule 59 % |

## Prüfung der Bots

Abgelehnte Handgriffe aller Bots zusammen (meist beginnt zwischen zwei Handgriffen die Schlafenszeit): `meal: dead` 1×, `play: asleep` 2×, `play: dead` 2×, `praise: asleep` 5×, `praise: dead` 2×, `stroke: asleep` 3×, `wash: asleep` 6×, `wash: dead` 1×.
