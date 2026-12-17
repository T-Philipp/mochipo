# Balancing – Lebenslauf-Simulator

Erzeugt mit `npm run lifesim` (M1.11). **Nicht von Hand ändern** – nach jeder Änderung an `src/core/balance.ts` oder an den Regeln neu erzeugen und den Unterschied ansehen.

Regelversion 4 · 100 Startwerte je Profil · jedes Leben beginnt an einem Montag im Januar (UTC+1) mit dem ersten Besuch.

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
| Schulkind | 51,5 (45,5–53,0) | 51,5 | 100 | 0 | 0 | 0 | 1,0 | 0,3 | 100 % |
| Berufstätig | 48,5 (38,5–53,0) | 48,5 | 100 | 0 | 0 | 0 | 3,0 | 0,4 | 91 % |
| Dreimal am Tag | 51,5 (50,0–53,0) | 51,5 | 100 | 0 | 0 | 0 | 1,0 | 0,1 | 0 % |
| Snack-Fan | 53,0 (51,5–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 18,5 | 100 % |
| Vergesslich | 37,0 (3,2–38,0) | 37,0 | 96 | 4 | 0 | 0 | 45,0 | 4,0 | 0 % |
| Wochenendpause | 48,5 (39,0–53,1) | 66,5 | 100 | 0 | 0 | 0 | 3,0 | 0,4 | 57 % |
| Kuschler | 53,0 (53,0–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Kuschler, dreimal | 38,0 (38,0–38,0) | 38,0 | 100 | 0 | 0 | 0 | 25,0 | 0,1 | 0 % |
| Nascher | 52,0 (48,5–53,0) | 52,0 | 100 | 0 | 0 | 0 | 0,0 | 67,2 | 0 % |
| Streng | 38,0 (38,0–42,5) | 38,0 | 100 | 0 | 0 | 0 | 13,0 | 0,1 | 0 % |
| Lässt alles durchgehen | 32,0 (32,0–32,0) | 32,0 | 100 | 0 | 0 | 0 | 33,0 | 0,1 | 0 % |
| Nachteule | 38,0 (38,0–38,0) | 38,0 | 100 | 0 | 0 | 0 | 81,0 | 9,4 | 0 % |

## Pflegefehler nach Art (Mittel je Leben)

| Profil | Hunger | Laune | Häufchen | Licht |
| --- | --- | --- | --- | --- |
| Schulkind | 1,4 | 0,1 | 0,0 | 0,0 |
| Berufstätig | 1,6 | 1,5 | 0,0 | 0,0 |
| Dreimal am Tag | 0,4 | 0,0 | 0,0 | 0,4 |
| Snack-Fan | 0,0 | 0,0 | 0,0 | 0,2 |
| Vergesslich | 16,3 | 15,5 | 0,0 | 12,0 |
| Wochenendpause | 1,8 | 1,6 | 0,0 | 0,0 |
| Kuschler | 0,0 | 0,0 | 0,0 | 0,0 |
| Kuschler, dreimal | 0,4 | 24,0 | 0,0 | 0,5 |
| Nascher | 0,0 | 0,0 | 0,0 | 0,0 |
| Streng | 0,4 | 12,1 | 0,0 | 0,5 |
| Lässt alles durchgehen | 0,4 | 32,0 | 0,0 | 0,6 |
| Nachteule | 38,0 | 38,0 | 0,0 | 12,5 |

## Etwas zu tun? Handgriffe je Besuch

Gezählt werden wache Besuche nach dem Schlüpfen. Ein Handgriff ist angenommene Pflege außer Streicheln (das geht immer). „Beschäftigt“: Minuten vom Ankommen bis zum letzten Handgriff. „Leer“: wache Besuche ohne einen einzigen Handgriff. „Schlafend angetroffen“: Anteil aller Besuche nach dem Schlüpfen, bei denen Mochipo schlief – sie zählen in den übrigen Spalten nicht mit, dort gibt es außer dem Licht nichts zu tun.

| Profil | Stufe | Besuche | Handgriffe je Besuch | beschäftigt, Minuten | leer | schlafend angetroffen |
| --- | --- | --- | --- | --- | --- | --- |
| Schulkind | Baby | 277 | 8,8 | 2,7 | 0 % |  |
|  | Kind | 1175 | 6,2 | 2,5 | 0 % |  |
|  | Jugend | 2940 | 6,0 | 2,4 | 0 % |  |
|  | Erwachsen | 17257 | 5,5 | 2,4 | 0 % |  |
|  | Senior | 2473 | 5,5 | 2,4 | 0 % |  |
|  | alle | 24122 | 5,6 | 2,4 | 0 % | 5 % |
| Berufstätig | Baby | 203 | 9,2 | 2,7 | 0 % |  |
|  | Kind | 763 | 8,1 | 2,6 | 0 % |  |
|  | Jugend | 1829 | 7,9 | 2,6 | 0 % |  |
|  | Erwachsen | 11832 | 7,3 | 2,5 | 0 % |  |
|  | Senior | 1806 | 7,4 | 2,5 | 0 % |  |
|  | alle | 16433 | 7,5 | 2,5 | 0 % | 15 % |
| Dreimal am Tag | Baby | 150 | 8,8 | 2,6 | 0 % |  |
|  | Kind | 741 | 8,0 | 2,6 | 0 % |  |
|  | Jugend | 2110 | 7,6 | 2,5 | 0 % |  |
|  | Erwachsen | 10707 | 7,5 | 2,6 | 0 % |  |
|  | Senior | 1493 | 7,5 | 2,6 | 0 % |  |
|  | alle | 15201 | 7,6 | 2,6 | 0 % | 2 % |
| Snack-Fan | Baby | 254 | 7,1 | 2,3 | 0 % |  |
|  | Kind | 1047 | 5,6 | 2,1 | 0 % |  |
|  | Jugend | 2801 | 5,4 | 2,0 | 0 % |  |
|  | Erwachsen | 14705 | 5,4 | 2,0 | 0 % |  |
|  | Senior | 2007 | 5,4 | 2,0 | 0 % |  |
|  | alle | 20814 | 5,5 | 2,0 | 0 % | 1 % |
| Vergesslich | Baby | 120 | 8,3 | 2,6 | 0 % |  |
|  | Kind | 500 | 8,0 | 2,6 | 0 % |  |
|  | Jugend | 1394 | 7,7 | 2,6 | 0 % |  |
|  | Erwachsen | 4249 | 7,7 | 2,6 | 0 % |  |
|  | Senior | 944 | 7,6 | 2,6 | 0 % |  |
|  | alle | 7207 | 7,7 | 2,6 | 0 % | 2 % |
| Wochenendpause | Baby | 205 | 9,1 | 2,7 | 0 % |  |
|  | Kind | 765 | 8,2 | 2,6 | 0 % |  |
|  | Jugend | 1748 | 8,1 | 2,6 | 0 % |  |
|  | Erwachsen | 11834 | 7,0 | 2,4 | 0 % |  |
|  | Senior | 1887 | 6,9 | 2,4 | 0 % |  |
|  | alle | 16439 | 7,2 | 2,4 | 0 % | 18 % |
| Kuschler | Baby | 253 | 5,4 | 2,1 | 0 % |  |
|  | Kind | 1202 | 4,2 | 2,6 | 0 % |  |
|  | Jugend | 2794 | 4,1 | 2,6 | 0 % |  |
|  | Erwachsen | 14803 | 4,1 | 2,6 | 0 % |  |
|  | Senior | 1998 | 4,1 | 2,6 | 0 % |  |
|  | alle | 21050 | 4,1 | 2,6 | 0 % | 0 % |
| Kuschler, dreimal | Baby | 153 | 5,1 | 2,0 | 0 % |  |
|  | Kind | 744 | 4,9 | 2,2 | 0 % |  |
|  | Jugend | 2109 | 4,7 | 2,3 | 0 % |  |
|  | Erwachsen | 6595 | 4,7 | 2,3 | 0 % |  |
|  | Senior | 1499 | 4,7 | 2,3 | 0 % |  |
|  | alle | 11100 | 4,7 | 2,3 | 0 % | 2 % |
| Nascher | Baby | 252 | 5,3 | 1,4 | 0 % |  |
|  | Kind | 1207 | 4,4 | 1,2 | 0 % |  |
|  | Jugend | 2797 | 4,3 | 1,2 | 0 % |  |
|  | Erwachsen | 14240 | 4,3 | 1,2 | 0 % |  |
|  | Senior | 2002 | 4,3 | 1,2 | 0 % |  |
|  | alle | 20498 | 4,3 | 1,2 | 0 % | 0 % |
| Streng | Baby | 154 | 6,7 | 2,2 | 0 % |  |
|  | Kind | 757 | 6,6 | 2,3 | 0 % |  |
|  | Jugend | 2093 | 6,4 | 2,4 | 0 % |  |
|  | Erwachsen | 6745 | 6,4 | 2,4 | 0 % |  |
|  | Senior | 1510 | 6,3 | 2,4 | 0 % |  |
|  | alle | 11259 | 6,4 | 2,4 | 0 % | 2 % |
| Lässt alles durchgehen | Baby | 156 | 5,0 | 2,8 | 0 % |  |
|  | Kind | 733 | 4,9 | 2,6 | 0 % |  |
|  | Jugend | 2110 | 4,7 | 2,4 | 0 % |  |
|  | Erwachsen | 4790 | 4,7 | 2,4 | 0 % |  |
|  | Senior | 1508 | 4,7 | 2,4 | 0 % |  |
|  | alle | 9297 | 4,7 | 2,5 | 0 % | 3 % |
| Nachteule | Baby | 60 | 8,9 | 2,7 | 0 % |  |
|  | Kind | 587 | 5,9 | 2,4 | 9 % |  |
|  | Jugend | 1763 | 5,5 | 2,5 | 6 % |  |
|  | Erwachsen | 7263 | 5,0 | 2,5 | 4 % |  |
|  | Senior | 1638 | 4,9 | 2,5 | 4 % |  |
|  | alle | 11311 | 5,1 | 2,5 | 5 % | 25 % |

## Formen

Jede Form des Katalogs nach dem Ei mit den Profilen, die sie erreichen, und dem Anteil ihrer Leben. Prüfpunkt P1 verlangt, dass jede Form von mindestens einem Bot erreicht wird.

Alle 15 Formen nach dem Ei werden erreicht.

| Form | Stufe | erreicht von |
| --- | --- | --- |
| `baby` | baby | Schulkind 100 %, Berufstätig 100 %, Dreimal am Tag 100 %, Snack-Fan 100 %, Vergesslich 100 %, Wochenendpause 100 %, Kuschler 100 %, Kuschler, dreimal 100 %, Nascher 100 %, Streng 100 %, Lässt alles durchgehen 100 %, Nachteule 100 % |
| `child-lively` | child | Berufstätig 2 %, Dreimal am Tag 4 %, Snack-Fan 10 %, Vergesslich 17 %, Kuschler, dreimal 7 %, Nascher 95 %, Streng 30 %, Lässt alles durchgehen 77 %, Nachteule 13 % |
| `child-gentle` | child | Schulkind 100 %, Berufstätig 98 %, Dreimal am Tag 96 %, Snack-Fan 90 %, Vergesslich 83 %, Wochenendpause 100 %, Kuschler 100 %, Kuschler, dreimal 93 %, Nascher 5 %, Streng 70 %, Lässt alles durchgehen 23 %, Nachteule 87 % |
| `teen-wild` | teen | Berufstätig 16 %, Dreimal am Tag 13 %, Vergesslich 3 %, Wochenendpause 19 %, Lässt alles durchgehen 78 % |
| `teen-gentle` | teen | Schulkind 36 %, Berufstätig 31 %, Dreimal am Tag 30 %, Snack-Fan 1 %, Vergesslich 50 %, Wochenendpause 31 %, Kuschler 100 %, Kuschler, dreimal 88 %, Streng 89 %, Nachteule 79 % |
| `teen-round` | teen | Schulkind 64 %, Berufstätig 53 %, Dreimal am Tag 57 %, Snack-Fan 99 %, Vergesslich 46 %, Wochenendpause 50 %, Kuschler, dreimal 12 %, Nascher 100 %, Streng 11 %, Lässt alles durchgehen 22 %, Nachteule 21 % |
| `secret-star` | adult | Schulkind 68 %, Berufstätig 17 %, Dreimal am Tag 27 %, Wochenendpause 16 % |
| `secret-heart` | adult | Schulkind 32 %, Snack-Fan 100 %, Kuschler 100 % |
| `secret-moon` | adult | Nachteule 30 % |
| `adult-playful` | adult | Berufstätig 12 %, Dreimal am Tag 5 %, Vergesslich 2 %, Wochenendpause 17 % |
| `adult-gourmand` | adult | Nascher 100 % |
| `adult-cuddly` | adult | Berufstätig 23 %, Dreimal am Tag 26 %, Vergesslich 3 %, Wochenendpause 21 %, Kuschler, dreimal 97 %, Nachteule 14 % |
| `adult-dutiful` | adult | Vergesslich 19 %, Streng 79 %, Nachteule 8 % |
| `adult-rascal` | adult | Lässt alles durchgehen 78 % |
| `adult-balanced` | adult | Berufstätig 48 %, Dreimal am Tag 42 %, Vergesslich 74 %, Wochenendpause 46 %, Kuschler, dreimal 3 %, Streng 21 %, Lässt alles durchgehen 22 %, Nachteule 48 % |

## Prüfung der Bots

Abgelehnte Handgriffe aller Bots zusammen (meist beginnt zwischen zwei Handgriffen die Schlafenszeit): `play: asleep` 5×, `play: dead` 2×, `praise: asleep` 10×, `praise: dead` 1×, `stroke: asleep` 1×.
