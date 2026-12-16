# Balancing – Lebenslauf-Simulator

Erzeugt mit `npm run lifesim` (M1.11). **Nicht von Hand ändern** – nach jeder Änderung an `src/core/balance.ts` oder an den Regeln neu erzeugen und den Unterschied ansehen.

Regelversion 1 · 100 Startwerte je Profil · jedes Leben beginnt an einem Montag im Januar (UTC+1) mit dem ersten Besuch.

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
| Schulkind | 49,6 (42,5–53,0) | 49,6 | 100 | 0 | 0 | 0 | 3,0 | 0,5 | 95 % |
| Berufstätig | 42,5 (38,0–53,0) | 42,5 | 100 | 0 | 0 | 0 | 7,0 | 0,9 | 90 % |
| Dreimal am Tag | 51,5 (50,0–53,0) | 51,5 | 100 | 0 | 0 | 0 | 1,0 | 0,1 | 0 % |
| Snack-Fan | 53,0 (51,5–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 27,1 | 100 % |
| Vergesslich | 37,0 (5,5–38,0) | 37,0 | 93 | 7 | 0 | 0 | 48,0 | 4,6 | 0 % |
| Wochenendpause | 41,0 (39,0–50,1) | 57,0 | 100 | 0 | 0 | 0 | 8,0 | 1,2 | 61 % |
| Kuschler | 53,0 (53,0–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Kuschler, dreimal | 38,0 (38,0–38,0) | 38,0 | 100 | 0 | 0 | 0 | 25,0 | 0,1 | 0 % |
| Nascher | 53,0 (50,0–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 86,3 | 0 % |
| Streng | 38,0 (38,0–38,0) | 38,0 | 100 | 0 | 0 | 0 | 38,0 | 0,1 | 0 % |
| Lässt alles durchgehen | 32,0 (32,0–32,0) | 32,0 | 100 | 0 | 0 | 0 | 33,0 | 0,1 | 0 % |
| Nachteule | 38,0 (38,0–38,0) | 38,0 | 100 | 0 | 0 | 0 | 76,0 | 9,6 | 0 % |

## Pflegefehler nach Art (Mittel je Leben)

| Profil | Hunger | Laune | Häufchen | Licht |
| --- | --- | --- | --- | --- |
| Schulkind | 1,9 | 1,4 | 0,0 | 0,0 |
| Berufstätig | 3,6 | 3,1 | 0,0 | 0,0 |
| Dreimal am Tag | 0,3 | 0,0 | 0,0 | 0,6 |
| Snack-Fan | 0,0 | 0,0 | 0,0 | 0,2 |
| Vergesslich | 19,2 | 15,4 | 0,1 | 12,3 |
| Wochenendpause | 4,4 | 3,7 | 0,0 | 0,0 |
| Kuschler | 0,0 | 0,0 | 0,0 | 0,0 |
| Kuschler, dreimal | 0,4 | 24,3 | 0,0 | 0,5 |
| Nascher | 0,0 | 0,0 | 0,0 | 0,0 |
| Streng | 0,4 | 37,6 | 0,0 | 0,5 |
| Lässt alles durchgehen | 0,4 | 32,0 | 0,0 | 0,6 |
| Nachteule | 38,0 | 38,0 | 0,3 | 0,0 |

## Etwas zu tun? Handgriffe je Besuch

Gezählt werden wache Besuche nach dem Schlüpfen. Ein Handgriff ist angenommene Pflege außer Streicheln (das geht immer). „Beschäftigt“: Minuten vom Ankommen bis zum letzten Handgriff. „Leer“: wache Besuche ohne einen einzigen Handgriff. „Schlafend angetroffen“: Anteil aller Besuche nach dem Schlüpfen, bei denen Mochipo schlief – sie zählen in den übrigen Spalten nicht mit, dort gibt es außer dem Licht nichts zu tun.

| Profil | Stufe | Besuche | Handgriffe je Besuch | beschäftigt, Minuten | leer | schlafend angetroffen |
| --- | --- | --- | --- | --- | --- | --- |
| Schulkind | Baby | 335 | 11,9 | 2,6 | 0 % |  |
|  | Kind | 1440 | 7,3 | 2,5 | 1 % |  |
|  | Jugend | 3451 | 7,5 | 2,6 | 1 % |  |
|  | Erwachsen | 16043 | 7,7 | 2,5 | 0 % |  |
|  | Senior | 2460 | 7,8 | 2,5 | 0 % |  |
|  | alle | 23729 | 7,7 | 2,5 | 0 % | 2 % |
| Berufstätig | Baby | 204 | 12,6 | 2,5 | 0 % |  |
|  | Kind | 754 | 11,7 | 2,6 | 0 % |  |
|  | Jugend | 1853 | 11,2 | 2,7 | 0 % |  |
|  | Erwachsen | 9951 | 10,1 | 2,7 | 0 % |  |
|  | Senior | 1851 | 10,0 | 2,6 | 0 % |  |
|  | alle | 14613 | 10,3 | 2,6 | 0 % | 15 % |
| Dreimal am Tag | Baby | 148 | 12,3 | 2,5 | 0 % |  |
|  | Kind | 741 | 11,0 | 2,6 | 0 % |  |
|  | Jugend | 2100 | 11,0 | 2,6 | 0 % |  |
|  | Erwachsen | 10645 | 11,4 | 2,7 | 0 % |  |
|  | Senior | 1508 | 11,3 | 2,7 | 0 % |  |
|  | alle | 15142 | 11,3 | 2,6 | 0 % | 2 % |
| Snack-Fan | Baby | 259 | 8,6 | 2,4 | 0 % |  |
|  | Kind | 1046 | 6,6 | 2,1 | 0 % |  |
|  | Jugend | 2796 | 6,6 | 2,1 | 0 % |  |
|  | Erwachsen | 14697 | 6,9 | 2,2 | 0 % |  |
|  | Senior | 1997 | 6,9 | 2,2 | 0 % |  |
|  | alle | 20795 | 6,8 | 2,2 | 0 % | 1 % |
| Vergesslich | Baby | 114 | 11,1 | 2,7 | 0 % |  |
|  | Kind | 478 | 10,5 | 2,6 | 0 % |  |
|  | Jugend | 1383 | 10,5 | 2,6 | 0 % |  |
|  | Erwachsen | 4143 | 10,8 | 2,7 | 0 % |  |
|  | Senior | 926 | 10,9 | 2,7 | 0 % |  |
|  | alle | 7044 | 10,7 | 2,7 | 0 % | 2 % |
| Wochenendpause | Baby | 205 | 12,7 | 2,5 | 0 % |  |
|  | Kind | 741 | 11,7 | 2,6 | 0 % |  |
|  | Jugend | 1764 | 11,7 | 2,7 | 0 % |  |
|  | Erwachsen | 9586 | 9,6 | 2,5 | 3 % |  |
|  | Senior | 1848 | 9,5 | 2,5 | 3 % |  |
|  | alle | 14144 | 10,0 | 2,5 | 3 % | 19 % |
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
|  | Kind | 754 | 6,6 | 2,3 | 0 % |  |
|  | Jugend | 2100 | 6,7 | 2,3 | 0 % |  |
|  | Erwachsen | 6597 | 6,8 | 2,3 | 0 % |  |
|  | Senior | 1491 | 6,8 | 2,3 | 0 % |  |
|  | alle | 11096 | 6,8 | 2,3 | 0 % | 2 % |
| Lässt alles durchgehen | Baby | 156 | 5,0 | 2,8 | 0 % |  |
|  | Kind | 733 | 4,9 | 2,6 | 0 % |  |
|  | Jugend | 2109 | 4,9 | 2,6 | 0 % |  |
|  | Erwachsen | 4790 | 5,1 | 2,6 | 0 % |  |
|  | Senior | 1509 | 5,1 | 2,6 | 0 % |  |
|  | alle | 9297 | 5,0 | 2,6 | 0 % | 3 % |
| Nachteule | Baby | 56 | 13,4 | 2,7 | 0 % |  |
|  | Kind | 592 | 8,5 | 2,4 | 7 % |  |
|  | Jugend | 1733 | 7,6 | 2,4 | 6 % |  |
|  | Erwachsen | 7177 | 6,8 | 2,4 | 1 % |  |
|  | Senior | 1629 | 6,8 | 2,4 | 1 % |  |
|  | alle | 11187 | 7,1 | 2,4 | 2 % | 26 % |

## Formen

Jede Form des Katalogs nach dem Ei mit den Profilen, die sie erreichen, und dem Anteil ihrer Leben. Prüfpunkt P1 verlangt, dass jede Form von mindestens einem Bot erreicht wird.

Alle 15 Formen nach dem Ei werden erreicht.

| Form | Stufe | erreicht von |
| --- | --- | --- |
| `baby` | baby | Schulkind 100 %, Berufstätig 100 %, Dreimal am Tag 100 %, Snack-Fan 100 %, Vergesslich 100 %, Wochenendpause 100 %, Kuschler 100 %, Kuschler, dreimal 100 %, Nascher 100 %, Streng 100 %, Lässt alles durchgehen 100 %, Nachteule 100 % |
| `child-lively` | child | Berufstätig 2 %, Dreimal am Tag 1 %, Snack-Fan 5 %, Vergesslich 28 %, Wochenendpause 1 %, Kuschler, dreimal 7 %, Nascher 96 %, Streng 30 %, Lässt alles durchgehen 77 %, Nachteule 10 % |
| `child-gentle` | child | Schulkind 100 %, Berufstätig 98 %, Dreimal am Tag 99 %, Snack-Fan 95 %, Vergesslich 72 %, Wochenendpause 99 %, Kuschler 100 %, Kuschler, dreimal 93 %, Nascher 4 %, Streng 70 %, Lässt alles durchgehen 23 %, Nachteule 90 % |
| `teen-wild` | teen | Berufstätig 76 %, Dreimal am Tag 93 %, Vergesslich 89 %, Wochenendpause 82 %, Lässt alles durchgehen 78 %, Nachteule 56 % |
| `teen-gentle` | teen | Kuschler 100 %, Kuschler, dreimal 87 %, Streng 89 %, Nachteule 8 % |
| `teen-round` | teen | Schulkind 100 %, Berufstätig 24 %, Dreimal am Tag 7 %, Snack-Fan 100 %, Vergesslich 11 %, Wochenendpause 18 %, Kuschler, dreimal 13 %, Nascher 100 %, Streng 11 %, Lässt alles durchgehen 22 %, Nachteule 36 % |
| `secret-star` | adult | Schulkind 65 %, Berufstätig 3 %, Dreimal am Tag 25 %, Snack-Fan 69 % |
| `secret-heart` | adult | Schulkind 35 %, Snack-Fan 31 %, Kuschler 100 % |
| `secret-moon` | adult | Nachteule 26 % |
| `adult-playful` | adult | Berufstätig 76 %, Dreimal am Tag 45 %, Vergesslich 97 %, Wochenendpause 86 %, Nachteule 50 % |
| `adult-gourmand` | adult | Nascher 100 % |
| `adult-cuddly` | adult | Kuschler, dreimal 97 %, Nachteule 1 % |
| `adult-dutiful` | adult | Streng 78 % |
| `adult-rascal` | adult | Lässt alles durchgehen 78 % |
| `adult-balanced` | adult | Berufstätig 21 %, Dreimal am Tag 30 %, Wochenendpause 14 %, Kuschler, dreimal 3 %, Streng 22 %, Lässt alles durchgehen 22 %, Nachteule 23 % |

## Prüfung der Bots

Abgelehnte Handgriffe aller Bots zusammen (meist beginnt zwischen zwei Handgriffen die Schlafenszeit): `medicine: asleep` 1×, `play: asleep` 12×, `play: dead` 7×, `praise: asleep` 10×, `praise: dead` 3×, `snack: dead` 1×, `stroke: asleep` 2×, `stroke: dead` 2×.
