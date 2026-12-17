# Balancing – Lebenslauf-Simulator

Erzeugt mit `npm run lifesim` (M1.11). **Nicht von Hand ändern** – nach jeder Änderung an `src/core/balance.ts` oder an den Regeln neu erzeugen und den Unterschied ansehen.

Regelversion 6 · 100 Startwerte je Profil · jedes Leben beginnt an einem Montag im Januar (UTC+1) mit dem ersten Besuch.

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
| Schulkind | 51,5 (45,5–53,0) | 51,5 | 100 | 0 | 0 | 0 | 1,0 | 0,2 | 100 % |
| Berufstätig | 47,8 (38,5–53,0) | 47,8 | 100 | 0 | 0 | 0 | 3,5 | 0,4 | 94 % |
| Dreimal am Tag | 51,5 (50,0–53,0) | 51,5 | 100 | 0 | 0 | 0 | 1,0 | 0,1 | 0 % |
| Snack-Fan | 53,0 (51,5–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 18,3 | 100 % |
| Vergesslich | 37,0 (3,2–38,0) | 37,0 | 97 | 3 | 0 | 0 | 44,5 | 4,0 | 0 % |
| Wochenendpause | 47,8 (39,0–53,1) | 65,7 | 100 | 0 | 0 | 0 | 3,5 | 0,4 | 63 % |
| Kuschler | 53,0 (53,0–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0,0 | 0,0 | 100 % |
| Kuschler, dreimal | 38,0 (38,0–38,0) | 38,0 | 100 | 0 | 0 | 0 | 25,0 | 0,1 | 0 % |
| Nascher | 52,0 (48,5–53,0) | 52,0 | 100 | 0 | 0 | 0 | 0,0 | 67,2 | 0 % |
| Streng | 38,0 (38,0–42,5) | 38,0 | 100 | 0 | 0 | 0 | 13,0 | 0,1 | 0 % |
| Lässt alles durchgehen | 32,0 (32,0–32,0) | 32,0 | 100 | 0 | 0 | 0 | 33,0 | 0,1 | 0 % |
| Nachteule | 38,0 (38,0–38,0) | 38,0 | 100 | 0 | 0 | 0 | 82,0 | 9,4 | 0 % |

## Pflegefehler nach Art (Mittel je Leben)

| Profil | Hunger | Laune | Häufchen | Licht |
| --- | --- | --- | --- | --- |
| Schulkind | 1,0 | 0,1 | 0,0 | 0,0 |
| Berufstätig | 1,7 | 1,6 | 0,0 | 0,0 |
| Dreimal am Tag | 0,4 | 0,0 | 0,0 | 0,4 |
| Snack-Fan | 0,0 | 0,0 | 0,0 | 0,2 |
| Vergesslich | 16,2 | 15,3 | 0,0 | 12,0 |
| Wochenendpause | 1,8 | 1,6 | 0,0 | 0,0 |
| Kuschler | 0,0 | 0,0 | 0,0 | 0,0 |
| Kuschler, dreimal | 0,4 | 24,0 | 0,0 | 0,5 |
| Nascher | 0,0 | 0,0 | 0,0 | 0,0 |
| Streng | 0,4 | 12,1 | 0,0 | 0,5 |
| Lässt alles durchgehen | 0,4 | 32,0 | 0,0 | 0,6 |
| Nachteule | 38,0 | 38,0 | 0,0 | 15,6 |

## Etwas zu tun? Handgriffe je Besuch

Gezählt werden wache Besuche nach dem Schlüpfen. Ein Handgriff ist angenommene Pflege außer Streicheln (das geht immer). „Beschäftigt“: Minuten vom Ankommen bis zum letzten Handgriff. „Leer“: wache Besuche ohne einen einzigen Handgriff. „Schlafend angetroffen“: Anteil aller Besuche nach dem Schlüpfen, bei denen Mochipo schlief – sie zählen in den übrigen Spalten nicht mit, dort gibt es außer dem Licht nichts zu tun.

| Profil | Stufe | Besuche | Handgriffe je Besuch | beschäftigt, Minuten | leer | schlafend angetroffen |
| --- | --- | --- | --- | --- | --- | --- |
| Schulkind | Baby | 277 | 8,8 | 1,8 | 0 % |  |
|  | Kind | 1175 | 6,2 | 1,8 | 0 % |  |
|  | Jugend | 2936 | 5,9 | 1,8 | 0 % |  |
|  | Erwachsen | 17511 | 5,5 | 1,8 | 0 % |  |
|  | Senior | 2477 | 5,5 | 1,8 | 0 % |  |
|  | alle | 24376 | 5,6 | 1,8 | 0 % | 5 % |
| Berufstätig | Baby | 203 | 9,2 | 1,7 | 0 % |  |
|  | Kind | 763 | 8,1 | 1,9 | 0 % |  |
|  | Jugend | 1823 | 7,9 | 1,9 | 0 % |  |
|  | Erwachsen | 11745 | 7,3 | 1,6 | 0 % |  |
|  | Senior | 1806 | 7,3 | 1,6 | 0 % |  |
|  | alle | 16340 | 7,5 | 1,6 | 0 % | 15 % |
| Dreimal am Tag | Baby | 150 | 8,8 | 1,9 | 0 % |  |
|  | Kind | 745 | 8,0 | 1,9 | 0 % |  |
|  | Jugend | 2104 | 7,6 | 1,7 | 0 % |  |
|  | Erwachsen | 10707 | 7,5 | 1,7 | 0 % |  |
|  | Senior | 1496 | 7,5 | 1,7 | 0 % |  |
|  | alle | 15202 | 7,6 | 1,7 | 0 % | 2 % |
| Snack-Fan | Baby | 254 | 7,2 | 1,9 | 0 % |  |
|  | Kind | 1052 | 5,7 | 1,9 | 0 % |  |
|  | Jugend | 2803 | 5,6 | 1,8 | 0 % |  |
|  | Erwachsen | 14697 | 5,6 | 1,8 | 0 % |  |
|  | Senior | 2011 | 5,6 | 1,8 | 0 % |  |
|  | alle | 20817 | 5,6 | 1,8 | 0 % | 1 % |
| Vergesslich | Baby | 120 | 8,2 | 1,7 | 0 % |  |
|  | Kind | 496 | 7,9 | 1,8 | 0 % |  |
|  | Jugend | 1392 | 7,7 | 1,6 | 0 % |  |
|  | Erwachsen | 4300 | 7,6 | 1,6 | 0 % |  |
|  | Senior | 961 | 7,6 | 1,6 | 0 % |  |
|  | alle | 7269 | 7,7 | 1,6 | 0 % | 2 % |
| Wochenendpause | Baby | 205 | 9,1 | 1,6 | 0 % |  |
|  | Kind | 764 | 8,2 | 1,9 | 0 % |  |
|  | Jugend | 1750 | 8,1 | 2,0 | 0 % |  |
|  | Erwachsen | 11774 | 7,0 | 1,6 | 0 % |  |
|  | Senior | 1869 | 6,9 | 1,6 | 0 % |  |
|  | alle | 16362 | 7,2 | 1,6 | 0 % | 18 % |
| Kuschler | Baby | 253 | 5,4 | 1,7 | 0 % |  |
|  | Kind | 1203 | 4,1 | 1,9 | 0 % |  |
|  | Jugend | 2797 | 4,1 | 1,9 | 0 % |  |
|  | Erwachsen | 14801 | 4,1 | 1,9 | 0 % |  |
|  | Senior | 1997 | 4,1 | 1,9 | 0 % |  |
|  | alle | 21051 | 4,1 | 1,9 | 0 % | 0 % |
| Kuschler, dreimal | Baby | 153 | 5,1 | 2,0 | 0 % |  |
|  | Kind | 744 | 4,9 | 1,8 | 0 % |  |
|  | Jugend | 2110 | 4,7 | 1,6 | 0 % |  |
|  | Erwachsen | 6593 | 4,7 | 1,6 | 0 % |  |
|  | Senior | 1501 | 4,7 | 1,6 | 0 % |  |
|  | alle | 11101 | 4,7 | 1,6 | 0 % | 2 % |
| Nascher | Baby | 252 | 5,3 | 1,4 | 0 % |  |
|  | Kind | 1207 | 4,4 | 1,2 | 0 % |  |
|  | Jugend | 2797 | 4,3 | 1,2 | 0 % |  |
|  | Erwachsen | 14240 | 4,3 | 1,2 | 0 % |  |
|  | Senior | 2003 | 4,3 | 1,2 | 0 % |  |
|  | alle | 20499 | 4,3 | 1,2 | 0 % | 0 % |
| Streng | Baby | 154 | 6,7 | 1,7 | 0 % |  |
|  | Kind | 757 | 6,6 | 1,6 | 0 % |  |
|  | Jugend | 2093 | 6,4 | 1,5 | 0 % |  |
|  | Erwachsen | 6750 | 6,4 | 1,5 | 0 % |  |
|  | Senior | 1509 | 6,3 | 1,5 | 0 % |  |
|  | alle | 11263 | 6,4 | 1,5 | 0 % | 2 % |
| Lässt alles durchgehen | Baby | 156 | 5,0 | 2,2 | 0 % |  |
|  | Kind | 733 | 4,9 | 2,1 | 0 % |  |
|  | Jugend | 2110 | 4,7 | 1,8 | 0 % |  |
|  | Erwachsen | 4790 | 4,7 | 1,8 | 0 % |  |
|  | Senior | 1508 | 4,7 | 1,8 | 0 % |  |
|  | alle | 9297 | 4,7 | 1,8 | 0 % | 3 % |
| Nachteule | Baby | 60 | 8,9 | 2,6 | 0 % |  |
|  | Kind | 589 | 6,0 | 2,3 | 0 % |  |
|  | Jugend | 1764 | 5,5 | 2,2 | 0 % |  |
|  | Erwachsen | 7506 | 5,1 | 2,0 | 0 % |  |
|  | Senior | 1698 | 5,0 | 2,0 | 0 % |  |
|  | alle | 11617 | 5,2 | 2,1 | 0 % | 23 % |

## Formen

Jede Form des Katalogs nach dem Ei mit den Profilen, die sie erreichen, und dem Anteil ihrer Leben. Prüfpunkt P1 verlangt, dass jede Form von mindestens einem Bot erreicht wird.

Alle 15 Formen nach dem Ei werden erreicht.

| Form | Stufe | erreicht von |
| --- | --- | --- |
| `baby` | baby | Schulkind 100 %, Berufstätig 100 %, Dreimal am Tag 100 %, Snack-Fan 100 %, Vergesslich 100 %, Wochenendpause 100 %, Kuschler 100 %, Kuschler, dreimal 100 %, Nascher 100 %, Streng 100 %, Lässt alles durchgehen 100 %, Nachteule 100 % |
| `child-lively` | child | Berufstätig 2 %, Dreimal am Tag 4 %, Snack-Fan 10 %, Vergesslich 17 %, Kuschler, dreimal 7 %, Nascher 95 %, Streng 30 %, Lässt alles durchgehen 77 %, Nachteule 13 % |
| `child-gentle` | child | Schulkind 100 %, Berufstätig 98 %, Dreimal am Tag 96 %, Snack-Fan 90 %, Vergesslich 83 %, Wochenendpause 100 %, Kuschler 100 %, Kuschler, dreimal 93 %, Nascher 5 %, Streng 70 %, Lässt alles durchgehen 23 %, Nachteule 87 % |
| `teen-wild` | teen | Berufstätig 16 %, Dreimal am Tag 14 %, Vergesslich 3 %, Wochenendpause 19 %, Lässt alles durchgehen 78 % |
| `teen-gentle` | teen | Schulkind 36 %, Berufstätig 31 %, Dreimal am Tag 29 %, Snack-Fan 1 %, Vergesslich 51 %, Wochenendpause 31 %, Kuschler 100 %, Kuschler, dreimal 88 %, Streng 89 %, Nachteule 81 % |
| `teen-round` | teen | Schulkind 64 %, Berufstätig 53 %, Dreimal am Tag 57 %, Snack-Fan 99 %, Vergesslich 45 %, Wochenendpause 50 %, Kuschler, dreimal 12 %, Nascher 100 %, Streng 11 %, Lässt alles durchgehen 22 %, Nachteule 19 % |
| `secret-star` | adult | Schulkind 67 %, Berufstätig 16 %, Dreimal am Tag 27 %, Wochenendpause 17 % |
| `secret-heart` | adult | Schulkind 33 %, Snack-Fan 100 %, Kuschler 100 % |
| `secret-moon` | adult | Nachteule 41 % |
| `adult-playful` | adult | Berufstätig 12 %, Dreimal am Tag 5 %, Vergesslich 2 %, Wochenendpause 17 % |
| `adult-gourmand` | adult | Nascher 100 % |
| `adult-cuddly` | adult | Berufstätig 23 %, Dreimal am Tag 28 %, Vergesslich 4 %, Wochenendpause 22 %, Kuschler, dreimal 97 %, Nachteule 13 % |
| `adult-dutiful` | adult | Vergesslich 19 %, Streng 79 %, Nachteule 7 % |
| `adult-rascal` | adult | Lässt alles durchgehen 78 % |
| `adult-balanced` | adult | Berufstätig 49 %, Dreimal am Tag 40 %, Vergesslich 73 %, Wochenendpause 44 %, Kuschler, dreimal 3 %, Streng 21 %, Lässt alles durchgehen 22 %, Nachteule 39 % |

## Prüfung der Bots

Abgelehnte Handgriffe aller Bots zusammen (meist beginnt zwischen zwei Handgriffen die Schlafenszeit): `play: asleep` 5×, `play: dead` 1×, `praise: asleep` 10×, `praise: dead` 1×, `stroke: asleep` 1×, `stroke: dead` 2×.
