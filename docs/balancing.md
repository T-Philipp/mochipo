# Balancing – Lebenslauf-Simulator

Erzeugt mit `npm run lifesim` (M1.11). **Nicht von Hand ändern** – nach jeder Änderung an `src/core/balance.ts` oder an den Regeln neu erzeugen und den Unterschied ansehen.

Regelversion 1 · 100 Startwerte je Profil · jedes Leben beginnt an einem Montag im Januar (UTC+1) mit dem ersten Besuch.

Die Bots tun bei jedem Besuch alles, was gerade nötig ist: Licht im Schlaf aus, Schimpfen beim Quengeln und Loben im stolzen Moment (je nach Profil), Medizin, Saubermachen, Füttern und Spielen bis voll (höchstens so oft wie im Profil), einmal Streicheln (wenn das Profil streichelt), Licht aus, wenn Mochipo müde ist. Danach bleiben sie drei Minuten (das Häufchen nach dem Essen). Ihre Pflege zählt als Spielerpflege und prägt den Charakter. Profile und Bots sind Annahmen über Spieler, keine Spielregeln (`tools/lifesim/`). Die Alltagsprofile stehen oben; darunter folgen Spielstile – einseitige Bots, die zeigen, dass jede Form erreichbar ist.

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

Jeder Besuch verschiebt sich zufällig um bis zu 20 Minuten.

## Überblick

| Profil | Lebensdauer in Tagen (Median, Spanne) | Kalendertage (Median) | Tod: Alter | Tod: Hunger | Tod: Krankheit | Tod: lebt noch | Pflegefehler (Median) | krank (Mittel) | Reifeform |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Schulkind | 48,5 (40,3–53,0) | 48,5 | 100 | 0 | 0 | 0 | 4 | 0,6 | 95 % |
| Berufstätig | 43,3 (38,0–51,5) | 43,3 | 100 | 0 | 0 | 0 | 7 | 1,0 | 91 % |
| Dreimal am Tag | 51,5 (48,5–53,0) | 51,5 | 100 | 0 | 0 | 0 | 1 | 0,1 | 0 % |
| Snack-Fan | 53,0 (51,5–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0 | 26,4 | 100 % |
| Vergesslich | 37,0 (14,5–38,0) | 37,0 | 96 | 4 | 0 | 0 | 49 | 4,5 | 0 % |
| Wochenendpause | 42,5 (39,0–53,0) | 58,5 | 100 | 0 | 0 | 0 | 7 | 0,9 | 58 % |
| Kuschler | 53,0 (53,0–53,0) | 53,0 | 100 | 0 | 0 | 0 | 0 | 0,0 | 100 % |
| Kuschler, dreimal | 38,0 (38,0–38,0) | 38,0 | 100 | 0 | 0 | 0 | 26 | 0,1 | 0 % |
| Nascher | 52,0 (51,0–53,0) | 52,0 | 100 | 0 | 0 | 0 | 0 | 85,8 | 0 % |
| Streng | 38,0 (38,0–38,0) | 38,0 | 100 | 0 | 0 | 0 | 39 | 0,1 | 0 % |
| Lässt alles durchgehen | 32,0 (32,0–32,0) | 32,0 | 100 | 0 | 0 | 0 | 33 | 0,1 | 0 % |
| Nachteule | 38,0 (38,0–38,0) | 38,0 | 100 | 0 | 0 | 0 | 76 | 9,6 | 0 % |

## Pflegefehler nach Art (Mittel je Leben)

| Profil | Hunger | Laune | Häufchen | Licht |
| --- | --- | --- | --- | --- |
| Schulkind | 2,2 | 1,4 | 0,0 | 0,0 |
| Berufstätig | 3,6 | 3,0 | 0,0 | 0,0 |
| Dreimal am Tag | 0,5 | 0,1 | 0,0 | 0,5 |
| Snack-Fan | 0,0 | 0,0 | 0,0 | 0,2 |
| Vergesslich | 19,5 | 16,0 | 0,1 | 12,3 |
| Wochenendpause | 4,2 | 3,5 | 0,0 | 0,0 |
| Kuschler | 0,0 | 0,0 | 0,0 | 0,0 |
| Kuschler, dreimal | 0,4 | 24,6 | 0,0 | 0,5 |
| Nascher | 0,0 | 0,0 | 0,0 | 0,0 |
| Streng | 0,4 | 37,5 | 0,0 | 0,5 |
| Lässt alles durchgehen | 0,4 | 32,0 | 0,0 | 0,5 |
| Nachteule | 38,0 | 38,0 | 0,3 | 0,0 |

## Etwas zu tun? Handgriffe je Besuch

Gezählt werden wache Besuche nach dem Schlüpfen. Ein Handgriff ist angenommene Pflege außer Streicheln (das geht immer). „Beschäftigt“: Minuten vom Ankommen bis zum letzten Handgriff. „Leer“: Besuche ohne einen einzigen Handgriff.

| Profil | Stufe | Besuche | Handgriffe je Besuch | beschäftigt, Minuten | leer |
| --- | --- | --- | --- | --- | --- |
| Schulkind | Baby | 339 | 11,3 | 2,7 | 0 % |
|  | Kind | 1427 | 7,1 | 2,5 | 1 % |
|  | Jugend | 3423 | 7,2 | 2,5 | 1 % |
|  | Erwachsen | 15874 | 7,5 | 2,5 | 0 % |
|  | Senior | 2452 | 7,4 | 2,5 | 0 % |
|  | alle | 23515 | 7,4 | 2,5 | 0 % |
| Berufstätig | Baby | 206 | 11,7 | 2,6 | 0 % |
|  | Kind | 759 | 11,0 | 2,7 | 0 % |
|  | Jugend | 1843 | 10,6 | 2,8 | 0 % |
|  | Erwachsen | 9991 | 9,6 | 2,7 | 0 % |
|  | Senior | 1822 | 9,5 | 2,7 | 0 % |
|  | alle | 14621 | 9,8 | 2,7 | 0 % |
| Dreimal am Tag | Baby | 150 | 11,1 | 2,6 | 0 % |
|  | Kind | 764 | 10,2 | 2,6 | 0 % |
|  | Jugend | 2096 | 10,3 | 2,6 | 0 % |
|  | Erwachsen | 10639 | 10,7 | 2,7 | 0 % |
|  | Senior | 1507 | 10,7 | 2,7 | 0 % |
|  | alle | 15156 | 10,6 | 2,7 | 0 % |
| Snack-Fan | Baby | 256 | 8,6 | 2,4 | 0 % |
|  | Kind | 1039 | 6,4 | 2,1 | 0 % |
|  | Jugend | 2796 | 6,5 | 2,1 | 0 % |
|  | Erwachsen | 14698 | 6,7 | 2,2 | 0 % |
|  | Senior | 2005 | 6,8 | 2,2 | 0 % |
|  | alle | 20794 | 6,7 | 2,2 | 0 % |
| Vergesslich | Baby | 116 | 10,6 | 2,7 | 0 % |
|  | Kind | 498 | 10,3 | 2,6 | 0 % |
|  | Jugend | 1378 | 10,3 | 2,7 | 0 % |
|  | Erwachsen | 4288 | 10,6 | 2,7 | 0 % |
|  | Senior | 991 | 10,5 | 2,7 | 0 % |
|  | alle | 7271 | 10,5 | 2,7 | 0 % |
| Wochenendpause | Baby | 202 | 11,8 | 2,5 | 0 % |
|  | Kind | 769 | 10,9 | 2,7 | 0 % |
|  | Jugend | 1772 | 10,9 | 2,8 | 0 % |
|  | Erwachsen | 9813 | 9,0 | 2,6 | 2 % |
|  | Senior | 1848 | 9,0 | 2,6 | 2 % |
|  | alle | 14404 | 9,4 | 2,6 | 2 % |
| Kuschler | Baby | 257 | 5,4 | 2,1 | 0 % |
|  | Kind | 1196 | 4,3 | 2,6 | 0 % |
|  | Jugend | 2786 | 4,4 | 2,6 | 0 % |
|  | Erwachsen | 14818 | 4,5 | 2,5 | 0 % |
|  | Senior | 1993 | 4,5 | 2,5 | 0 % |
|  | alle | 21050 | 4,5 | 2,5 | 0 % |
| Kuschler, dreimal | Baby | 156 | 5,1 | 2,0 | 0 % |
|  | Kind | 743 | 4,9 | 2,2 | 0 % |
|  | Jugend | 2095 | 5,0 | 2,3 | 0 % |
|  | Erwachsen | 6605 | 5,1 | 2,4 | 0 % |
|  | Senior | 1500 | 5,1 | 2,4 | 0 % |
|  | alle | 11099 | 5,1 | 2,4 | 0 % |
| Nascher | Baby | 252 | 5,4 | 1,4 | 0 % |
|  | Kind | 1197 | 4,5 | 1,3 | 0 % |
|  | Jugend | 2803 | 4,6 | 1,3 | 0 % |
|  | Erwachsen | 14565 | 4,9 | 1,4 | 0 % |
|  | Senior | 1994 | 4,9 | 1,4 | 0 % |
|  | alle | 20811 | 4,8 | 1,3 | 0 % |
| Streng | Baby | 159 | 6,9 | 2,2 | 0 % |
|  | Kind | 727 | 6,6 | 2,3 | 0 % |
|  | Jugend | 2102 | 6,6 | 2,3 | 0 % |
|  | Erwachsen | 6611 | 6,8 | 2,3 | 0 % |
|  | Senior | 1493 | 6,8 | 2,3 | 0 % |
|  | alle | 11092 | 6,8 | 2,3 | 0 % |
| Lässt alles durchgehen | Baby | 147 | 5,1 | 2,8 | 0 % |
|  | Kind | 745 | 4,9 | 2,6 | 0 % |
|  | Jugend | 2102 | 5,0 | 2,6 | 0 % |
|  | Erwachsen | 4799 | 5,1 | 2,6 | 0 % |
|  | Senior | 1509 | 5,1 | 2,6 | 0 % |
|  | alle | 9302 | 5,0 | 2,6 | 0 % |
| Nachteule | Baby | 49 | 12,7 | 2,7 | 0 % |
|  | Kind | 606 | 8,0 | 2,4 | 6 % |
|  | Jugend | 1775 | 7,1 | 2,4 | 5 % |
|  | Erwachsen | 7117 | 6,5 | 2,4 | 1 % |
|  | Senior | 1616 | 6,4 | 2,4 | 1 % |
|  | alle | 11163 | 6,7 | 2,4 | 2 % |

## Formen

Jede Form des Katalogs nach dem Ei mit den Profilen, die sie erreichen, und dem Anteil ihrer Leben. Prüfpunkt P1 verlangt, dass jede Form von mindestens einem Bot erreicht wird.

Alle 15 Formen nach dem Ei werden erreicht.

| Form | Stufe | erreicht von |
| --- | --- | --- |
| `baby` | baby | Schulkind 100 %, Berufstätig 100 %, Dreimal am Tag 100 %, Snack-Fan 100 %, Vergesslich 100 %, Wochenendpause 100 %, Kuschler 100 %, Kuschler, dreimal 100 %, Nascher 100 %, Streng 100 %, Lässt alles durchgehen 100 %, Nachteule 100 % |
| `child-lively` | child | Berufstätig 1 %, Dreimal am Tag 9 %, Snack-Fan 8 %, Vergesslich 27 %, Kuschler 2 %, Kuschler, dreimal 5 %, Nascher 94 %, Streng 28 %, Lässt alles durchgehen 77 %, Nachteule 28 % |
| `child-gentle` | child | Schulkind 100 %, Berufstätig 99 %, Dreimal am Tag 91 %, Snack-Fan 92 %, Vergesslich 73 %, Wochenendpause 100 %, Kuschler 98 %, Kuschler, dreimal 95 %, Nascher 6 %, Streng 72 %, Lässt alles durchgehen 23 %, Nachteule 72 % |
| `teen-wild` | teen | Berufstätig 78 %, Dreimal am Tag 88 %, Vergesslich 87 %, Wochenendpause 72 %, Kuschler, dreimal 2 %, Lässt alles durchgehen 78 %, Nachteule 56 % |
| `teen-gentle` | teen | Vergesslich 1 %, Kuschler 100 %, Kuschler, dreimal 82 %, Streng 95 %, Nachteule 9 % |
| `teen-round` | teen | Schulkind 100 %, Berufstätig 22 %, Dreimal am Tag 12 %, Snack-Fan 100 %, Vergesslich 12 %, Wochenendpause 28 %, Kuschler, dreimal 16 %, Nascher 100 %, Streng 5 %, Lässt alles durchgehen 22 %, Nachteule 35 % |
| `secret-star` | adult | Schulkind 50 %, Dreimal am Tag 29 %, Snack-Fan 73 %, Wochenendpause 1 % |
| `secret-heart` | adult | Schulkind 50 %, Snack-Fan 27 %, Kuschler 100 % |
| `secret-moon` | adult | Nachteule 24 % |
| `adult-playful` | adult | Berufstätig 78 %, Dreimal am Tag 42 %, Vergesslich 99 %, Wochenendpause 82 %, Nachteule 53 % |
| `adult-gourmand` | adult | Nascher 100 % |
| `adult-cuddly` | adult | Kuschler, dreimal 97 % |
| `adult-dutiful` | adult | Streng 80 % |
| `adult-rascal` | adult | Lässt alles durchgehen 78 % |
| `adult-balanced` | adult | Berufstätig 22 %, Dreimal am Tag 29 %, Vergesslich 1 %, Wochenendpause 17 %, Kuschler, dreimal 3 %, Streng 20 %, Lässt alles durchgehen 22 %, Nachteule 23 % |

## Prüfung der Bots

Abgelehnte Handgriffe aller Bots zusammen (meist beginnt zwischen zwei Handgriffen die Schlafenszeit): `meal: asleep` 1×, `play: asleep` 9×, `play: dead` 2×, `praise: asleep` 18×, `praise: dead` 4×, `stroke: asleep` 6×, `stroke: dead` 1×.
