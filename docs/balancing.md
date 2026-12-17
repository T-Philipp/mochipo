# Balancing – Lebenslauf-Simulator

Erzeugt mit `npm run lifesim` (M1.11). **Nicht von Hand ändern** – nach jeder Änderung an `src/core/balance.ts` oder an den Regeln neu erzeugen und den Unterschied ansehen.

Regelversion 3 · 100 Startwerte je Profil · jedes Leben beginnt an einem Montag im Januar (UTC+1) mit dem ersten Besuch.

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
| Schulkind | 48,5 (38,0–53,0) | 48,5 | 100 | 0 | 0 | 0 | 3,0 | 0,4 | 94 % |
| Berufstätig | 44,0 (38,0–50,0) | 44,0 | 100 | 0 | 0 | 0 | 6,0 | 0,8 | 92 % |
| Dreimal am Tag | 51,5 (50,0–53,0) | 51,5 | 100 | 0 | 0 | 0 | 1,0 | 0,1 | 0 % |
| Snack-Fan | 53,0 (51,5–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 26,2 | 100 % |
| Vergesslich | 37,0 (3,2–38,0) | 37,0 | 92 | 8 | 0 | 0 | 47,0 | 4,8 | 0 % |
| Wochenendpause | 41,0 (39,0–50,0) | 57,0 | 100 | 0 | 0 | 0 | 8,0 | 1,2 | 53 % |
| Kuschler | 53,0 (53,0–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Kuschler, dreimal | 38,0 (38,0–38,0) | 38,0 | 100 | 0 | 0 | 0 | 25,0 | 0,1 | 0 % |
| Nascher | 53,0 (50,0–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 86,3 | 0 % |
| Streng | 38,0 (38,0–44,0) | 38,0 | 100 | 0 | 0 | 0 | 13,0 | 0,1 | 0 % |
| Lässt alles durchgehen | 32,0 (32,0–32,0) | 32,0 | 100 | 0 | 0 | 0 | 33,0 | 0,1 | 0 % |
| Nachteule | 38,0 (38,0–38,0) | 38,0 | 100 | 0 | 0 | 0 | 76,0 | 9,3 | 0 % |

## Pflegefehler nach Art (Mittel je Leben)

| Profil | Hunger | Laune | Häufchen | Licht |
| --- | --- | --- | --- | --- |
| Schulkind | 2,0 | 1,5 | 0,0 | 0,0 |
| Berufstätig | 3,5 | 3,0 | 0,0 | 0,0 |
| Dreimal am Tag | 0,4 | 0,0 | 0,0 | 0,4 |
| Snack-Fan | 0,0 | 0,0 | 0,0 | 0,2 |
| Vergesslich | 18,7 | 14,9 | 0,0 | 11,8 |
| Wochenendpause | 4,2 | 3,6 | 0,0 | 0,0 |
| Kuschler | 0,0 | 0,0 | 0,0 | 0,0 |
| Kuschler, dreimal | 0,4 | 24,3 | 0,0 | 0,5 |
| Nascher | 0,0 | 0,0 | 0,0 | 0,0 |
| Streng | 0,4 | 11,7 | 0,0 | 0,5 |
| Lässt alles durchgehen | 0,4 | 32,0 | 0,0 | 0,6 |
| Nachteule | 38,0 | 38,0 | 0,3 | 0,0 |

## Etwas zu tun? Handgriffe je Besuch

Gezählt werden wache Besuche nach dem Schlüpfen. Ein Handgriff ist angenommene Pflege außer Streicheln (das geht immer). „Beschäftigt“: Minuten vom Ankommen bis zum letzten Handgriff. „Leer“: wache Besuche ohne einen einzigen Handgriff. „Schlafend angetroffen“: Anteil aller Besuche nach dem Schlüpfen, bei denen Mochipo schlief – sie zählen in den übrigen Spalten nicht mit, dort gibt es außer dem Licht nichts zu tun.

| Profil | Stufe | Besuche | Handgriffe je Besuch | beschäftigt, Minuten | leer | schlafend angetroffen |
| --- | --- | --- | --- | --- | --- | --- |
| Schulkind | Baby | 346 | 8,7 | 2,7 | 0 % |  |
|  | Kind | 1416 | 5,6 | 2,5 | 1 % |  |
|  | Jugend | 3458 | 5,7 | 2,4 | 1 % |  |
|  | Erwachsen | 16001 | 5,9 | 2,5 | 0 % |  |
|  | Senior | 2456 | 5,9 | 2,5 | 0 % |  |
|  | alle | 23677 | 5,9 | 2,5 | 0 % | 2 % |
| Berufstätig | Baby | 203 | 9,2 | 2,7 | 0 % |  |
|  | Kind | 764 | 8,5 | 2,6 | 0 % |  |
|  | Jugend | 1830 | 8,2 | 2,6 | 0 % |  |
|  | Erwachsen | 10050 | 7,4 | 2,6 | 0 % |  |
|  | Senior | 1835 | 7,4 | 2,6 | 0 % |  |
|  | alle | 14682 | 7,6 | 2,6 | 0 % | 15 % |
| Dreimal am Tag | Baby | 150 | 8,8 | 2,6 | 0 % |  |
|  | Kind | 739 | 8,0 | 2,6 | 0 % |  |
|  | Jugend | 2099 | 8,0 | 2,6 | 0 % |  |
|  | Erwachsen | 10720 | 8,3 | 2,6 | 0 % |  |
|  | Senior | 1501 | 8,2 | 2,6 | 0 % |  |
|  | alle | 15209 | 8,3 | 2,6 | 0 % | 2 % |
| Snack-Fan | Baby | 254 | 7,1 | 2,3 | 0 % |  |
|  | Kind | 1045 | 5,6 | 2,0 | 0 % |  |
|  | Jugend | 2804 | 5,7 | 2,0 | 0 % |  |
|  | Erwachsen | 14703 | 6,0 | 2,1 | 0 % |  |
|  | Senior | 1994 | 6,0 | 2,1 | 0 % |  |
|  | alle | 20800 | 5,9 | 2,1 | 0 % | 1 % |
| Vergesslich | Baby | 120 | 8,3 | 2,6 | 0 % |  |
|  | Kind | 496 | 8,0 | 2,6 | 0 % |  |
|  | Jugend | 1404 | 8,0 | 2,6 | 0 % |  |
|  | Erwachsen | 4170 | 8,2 | 2,6 | 0 % |  |
|  | Senior | 943 | 8,2 | 2,6 | 0 % |  |
|  | alle | 7133 | 8,1 | 2,6 | 0 % | 3 % |
| Wochenendpause | Baby | 205 | 9,1 | 2,7 | 0 % |  |
|  | Kind | 765 | 8,6 | 2,7 | 0 % |  |
|  | Jugend | 1767 | 8,6 | 2,7 | 0 % |  |
|  | Erwachsen | 9711 | 7,1 | 2,5 | 4 % |  |
|  | Senior | 1864 | 7,0 | 2,4 | 4 % |  |
|  | alle | 14312 | 7,3 | 2,5 | 3 % | 19 % |
| Kuschler | Baby | 252 | 5,4 | 2,1 | 0 % |  |
|  | Kind | 1201 | 4,3 | 2,6 | 0 % |  |
|  | Jugend | 2801 | 4,3 | 2,6 | 0 % |  |
|  | Erwachsen | 14804 | 4,5 | 2,5 | 0 % |  |
|  | Senior | 1993 | 4,5 | 2,5 | 0 % |  |
|  | alle | 21051 | 4,5 | 2,5 | 0 % | 0 % |
| Kuschler, dreimal | Baby | 153 | 5,1 | 2,0 | 0 % |  |
|  | Kind | 740 | 4,9 | 2,2 | 0 % |  |
|  | Jugend | 2114 | 5,0 | 2,4 | 0 % |  |
|  | Erwachsen | 6594 | 5,1 | 2,4 | 0 % |  |
|  | Senior | 1507 | 5,1 | 2,4 | 0 % |  |
|  | alle | 11108 | 5,1 | 2,3 | 0 % | 2 % |
| Nascher | Baby | 251 | 5,2 | 1,4 | 0 % |  |
|  | Kind | 1209 | 4,5 | 1,3 | 0 % |  |
|  | Jugend | 2788 | 4,7 | 1,3 | 0 % |  |
|  | Erwachsen | 14582 | 5,0 | 1,4 | 0 % |  |
|  | Senior | 2027 | 5,1 | 1,4 | 0 % |  |
|  | alle | 20857 | 4,9 | 1,4 | 0 % | 0 % |
| Streng | Baby | 154 | 6,7 | 2,2 | 0 % |  |
|  | Kind | 755 | 6,6 | 2,3 | 0 % |  |
|  | Jugend | 2096 | 6,7 | 2,3 | 0 % |  |
|  | Erwachsen | 6775 | 6,8 | 2,3 | 0 % |  |
|  | Senior | 1493 | 6,8 | 2,3 | 0 % |  |
|  | alle | 11273 | 6,8 | 2,3 | 0 % | 2 % |
| Lässt alles durchgehen | Baby | 156 | 5,0 | 2,8 | 0 % |  |
|  | Kind | 733 | 4,9 | 2,6 | 0 % |  |
|  | Jugend | 2109 | 4,9 | 2,6 | 0 % |  |
|  | Erwachsen | 4790 | 5,1 | 2,6 | 0 % |  |
|  | Senior | 1509 | 5,1 | 2,6 | 0 % |  |
|  | alle | 9297 | 5,0 | 2,6 | 0 % | 3 % |
| Nachteule | Baby | 60 | 9,9 | 2,8 | 0 % |  |
|  | Kind | 587 | 6,4 | 2,5 | 9 % |  |
|  | Jugend | 1768 | 5,8 | 2,5 | 6 % |  |
|  | Erwachsen | 7282 | 5,3 | 2,5 | 1 % |  |
|  | Senior | 1644 | 5,2 | 2,4 | 1 % |  |
|  | alle | 11341 | 5,4 | 2,5 | 3 % | 25 % |

## Formen

Jede Form des Katalogs nach dem Ei mit den Profilen, die sie erreichen, und dem Anteil ihrer Leben. Prüfpunkt P1 verlangt, dass jede Form von mindestens einem Bot erreicht wird.

Alle 15 Formen nach dem Ei werden erreicht.

| Form | Stufe | erreicht von |
| --- | --- | --- |
| `baby` | baby | Schulkind 100 %, Berufstätig 100 %, Dreimal am Tag 100 %, Snack-Fan 100 %, Vergesslich 100 %, Wochenendpause 100 %, Kuschler 100 %, Kuschler, dreimal 100 %, Nascher 100 %, Streng 100 %, Lässt alles durchgehen 100 %, Nachteule 100 % |
| `child-lively` | child | Berufstätig 2 %, Dreimal am Tag 4 %, Snack-Fan 10 %, Vergesslich 17 %, Kuschler, dreimal 7 %, Nascher 96 %, Streng 30 %, Lässt alles durchgehen 77 %, Nachteule 13 % |
| `child-gentle` | child | Schulkind 100 %, Berufstätig 98 %, Dreimal am Tag 96 %, Snack-Fan 90 %, Vergesslich 83 %, Wochenendpause 100 %, Kuschler 100 %, Kuschler, dreimal 93 %, Nascher 4 %, Streng 70 %, Lässt alles durchgehen 23 %, Nachteule 87 % |
| `teen-wild` | teen | Berufstätig 27 %, Dreimal am Tag 12 %, Vergesslich 4 %, Wochenendpause 22 %, Lässt alles durchgehen 78 % |
| `teen-gentle` | teen | Schulkind 13 %, Berufstätig 22 %, Dreimal am Tag 29 %, Snack-Fan 1 %, Vergesslich 49 %, Wochenendpause 22 %, Kuschler 100 %, Kuschler, dreimal 87 %, Streng 89 %, Nachteule 79 % |
| `teen-round` | teen | Schulkind 87 %, Berufstätig 51 %, Dreimal am Tag 59 %, Snack-Fan 99 %, Vergesslich 46 %, Wochenendpause 56 %, Kuschler, dreimal 13 %, Nascher 100 %, Streng 11 %, Lässt alles durchgehen 22 %, Nachteule 21 % |
| `secret-star` | adult | Schulkind 59 %, Dreimal am Tag 27 % |
| `secret-heart` | adult | Schulkind 41 %, Snack-Fan 100 %, Kuschler 100 % |
| `secret-moon` | adult | Nachteule 31 % |
| `adult-playful` | adult | Berufstätig 22 %, Dreimal am Tag 9 %, Vergesslich 4 %, Wochenendpause 25 % |
| `adult-gourmand` | adult | Nascher 100 % |
| `adult-cuddly` | adult | Berufstätig 23 %, Dreimal am Tag 21 %, Vergesslich 3 %, Wochenendpause 18 %, Kuschler, dreimal 97 %, Nachteule 14 % |
| `adult-dutiful` | adult | Vergesslich 15 %, Streng 78 %, Nachteule 8 % |
| `adult-rascal` | adult | Lässt alles durchgehen 78 % |
| `adult-balanced` | adult | Berufstätig 55 %, Dreimal am Tag 43 %, Vergesslich 75 %, Wochenendpause 57 %, Kuschler, dreimal 3 %, Streng 22 %, Lässt alles durchgehen 22 %, Nachteule 47 % |

## Prüfung der Bots

Abgelehnte Handgriffe aller Bots zusammen (meist beginnt zwischen zwei Handgriffen die Schlafenszeit): `play: asleep` 5×, `play: dead` 1×, `praise: asleep` 11×, `praise: dead` 2×, `stroke: asleep` 1×, `stroke: dead` 3×.
