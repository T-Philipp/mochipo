# Entscheidungslog

Alle Entscheidungen trifft Philipp. Neue Einträge **oben** in der Tabelle ergänzen. Nichts löschen – überholte Entscheidungen als „ersetzt durch …“ markieren.

| Datum | Thema | Entscheidung | Begründung / Folge |
| --- | --- | --- | --- |
| 2026-12-15 | Layout | Auf dem Handy füllt das Spiel den ganzen Bildschirm, ohne Rahmen. Der Desktop ist noch nicht entschieden; Philipps Tendenz: den gegebenen Platz nutzen. Klärung in M0.6 | ein Rahmen auf dem Handy verschenkt Platz. Ersetzt für das Handy „dunkler Rahmen, helle Szene im Format 9:16“ |
| 2026-12-15 | Deploy und Repository | Repository bleibt öffentlich (Open Source). Jeder Push auf `main` deployt weiter nach `mochipo.tavra.de`, bis jemand spielt; zu P2 wird neu bewertet (M2.12). Eine Content-Security-Policy kommt dazu (M2.14) | Bots dürfen den Code sehen; die Sperre auf der Seite heißt „kein SEO, kein Bot-Traffic“, nicht „geheim“ |
| 2026-12-15 | Daten auf dem Gerät | Installationshinweis kommt vor dem ersten Ei (iPhone: Safari und installierte App haben getrennte Speicher). Einfacher Export und Import schon in Version 1 (M2.13). Ergänzt „Umzugs-Code: später“ – der QR-Umzug bleibt später | Galerie und Gefährten sollen Jahre halten, lokaler Speicher allein ist dafür zu fragil |
| 2026-12-15 | Grunddesign | M0.6 ist jetzt „Grunddesign als Entwurf“: Hintergründe, UI, UX, Animationen und Mochipo in ein bis zwei Formen, bewusst nicht ausgearbeitet. Alle Formen werden erst in Phase 3 ausgestaltet (M3.9). Der Kern bekommt vorab nur die Formenliste als Daten | Richtung muss stehen, bevor M1 losgeht; der Kern braucht kein Aussehen |
| 2026-12-15 | Snapshot und Log | Der Snapshot ist die Wahrheit und trägt eine Regelversion. Das Log ist nur Tagebuch und wird nie über den Snapshot hinaus neu durchgerechnet | spätere Balancing-Änderungen dürfen ein lebendes Tier nicht rückwirkend verändern |
| 2026-12-15 | Zeitzone | Schlafzeiten gelten in Ortszeit. Die Oberfläche schreibt Änderungen des UTC-Versatzes als Eintrag ins Log, der Kern rechnet damit | Kern bleibt rein und deterministisch, auch bei Sommerzeit und Reisen |
| 2026-12-15 | Fehlende Regeln | Loben zählt nur in einem „stolzen Moment“ (etwa nach gewonnenem Spiel oder genommener Medizin), sonst wirkungslos ohne Abzug. Kritisch heilt nach Ursache: Mahlzeit bei Hunger, Medizin bei Krankheit. Die Fristen von 12 und 18 Stunden ruhen im Schlaf. Zuwendungs-Bonus: ein Tag je fünf Tage mit mindestens einer Zuwendung, höchstens sieben. Krankheit, Startwerte: 50 % bei liegen gelassenem Häufchen, 30 % je Snack über fünf, 25 % bei einem Hunger-Fehler. Normalgewicht, Startwerte: 5, 10, 20 und 30 g je Stufe | Lücken, die M1.1 braucht; alle Zahlen sind Startwerte für den Simulator. Ergänzt „Gnadenfrist“: Vom ersten Problem bis zum Tod vergehen jetzt gut zwei Tage Uhrzeit |
| 2026-12-15 | Entwicklung | Stil-Baum statt Fehlerleiter: Verdeckte Charakterzüge aus dem Spielstil (verspielt, verfressen, verschmust, brav oder frech, Frühaufsteher oder Nachteule) bestimmen die Erwachsenenform. Die Pflegequalität bestimmt Gesundheit und Lebensdauer. Dazu eine zweite Entwicklung im Erwachsenenalter („Reifeform“) und zwei bis drei Geheimformen mit versteckten Bedingungen. Die Galerie zeigt ungesehene Formen als Silhouette mit Hinweis. Erbe über Generationen: später. Formenliste und Bedingungen entstehen in M0.7 | Entwicklungen sind die Hauptmotivation; die Form soll zeigen, wie man gespielt hat. Ersetzt den Baum aus „Entwicklung: je nach Pflege“ |
| 2026-12-15 | Abwesenheit | Ohne Besuch passiert wenig: Quengeln wartet bis zum nächsten Besuch. Pflegefehler sind je Abwesenheit gedeckelt (Startwert: höchstens einer je Art und Tag). Balancing-Ziel: Wer dreimal am Tag schaut, pflegt gut; Vernachlässigung entsteht erst über Tage; seltene Formen gibt es nur bei sehr guter Pflege | so hat es sich beim Original angefühlt; „Profile“ gibt es nur als Test-Bots im Lebenslauf-Simulator, nicht im Spiel |
| 2026-12-15 | Lebensdauer | Die lange Lebensdauer bleibt (Wochen bis Monate). Gegen die Leere nach der Jugend hilft die Reifeform, nicht ein kürzeres Leben | Bindung braucht Zeit. Bestätigt „Lebensdauer“ |
| 2026-12-15 | Urlaubs-Modus | In Version 1: Mochipo pausiert begrenzt. Lebenszeit und Uhrzeit sind im Kern ab M1.1 getrennt (in der Pause altert es nicht, Schlafzeiten hängen an der Uhr). Dauer und Grenzen in M0.7 | ein Wochenende ohne Gerät soll nicht tödlich sein; nachträglich wäre das ein Umbau |
| 2026-12-15 | Push-Nachrichten | Nicht in Version 1. Nach der Testwoche (P2) wird entschieden (M4.7). Weg: kleiner Dienst mit anonymem Fahrplan (Push-Adresse plus Zeitpunkte aus `predict()`), kein Sync, keine Konten, Text entsteht im Service Worker. Voraussetzungen bleiben im Plan: Service Worker, IndexedDB, `predict()` | ohne Server technisch nicht möglich; so bleibt es eine eigene Aufgabe statt eines Umbaus. Präzisiert „Push-Nachrichten: nicht in Version 1“ |
| 2026-12-15 | Grafikweg | Durchstich (M0.8) vor der Festlegung: Blender liefert je Form Standbild-Ebenen, der Browser verformt sie (WebGL). Verglichen wird mit vorgerenderten Vollbild-Sprites. Danach entscheidet Philipp | Vollbild-Sprites: rund 500 Sprite-Sheets, 100 bis 140 MB (gemessen an Testrender 04), jede Änderung heißt neu rendern. „Grafik: vorgerenderte Sprites“ gilt bis zur Entscheidung als offen |
| 2026-12-15 | Licht | Licht aus ist erlaubt, sobald Mochipo müde ist (etwa zwei Stunden vor der Schlafzeit). Morgens geht es von selbst an. Nickerchen zählen nicht | ein Kind mit früher Bettzeit darf nicht jeden Tag einen Pflegefehler bekommen. Ergänzt „Schlafenszeit“ |
| 2026-12-15 | Bot-Sperre | Vercel-Firewall: AI Crawlers und AI Assistants → Deny, Bot Protection → Challenge; Such- und Archiv-Crawler per Route in `vercel.json` → Deny | nur Menschen, auch keine KI-Assistenten; Challenge statt Deny, damit echte Besucher bei Fehlerkennung durchkommen |
| 2026-12-15 | Reihenfolge | Meilensteine strikt in der Reihenfolge der Roadmap; nichts beginnen, bevor alles davor erledigt ist | klarer, vorhersehbarer Fortschritt |
| 2026-12-15 | Arbeitsweise | Nur Claude arbeitet am Projekt (Chat, Claude CLI, Fable am Arbeits-Mac), nie parallel; direkt auf `main`. `CLAUDE.md` ist die einzige Regeldatei, `AGENTS.md` entfällt | einfache Struktur, keine Branch- und Belegungsregeln nötig |
| 2026-12-15 | Paketmanager | npm | in Node 26 enthalten, auf allen Rechnern ohne Zusatzinstallation |
| 2026-12-15 | Linter/Formatter | Biome | ein Werkzeug für beides, schnell, wenig Konfiguration |
| 2026-12-15 | UI-Framework | Preact mit `@preact/signals` | klein, JSX wie React, Signals passen zum Datenfluss Simulation → Zustand → Oberfläche; die Szene selbst läuft im Canvas |
| 2026-12-15 | Repository | öffentlich auf GitHub (`T-Philipp/mochipo`) | von Philipp so angelegt |
| 2026-12-15 | Projekt-Gedächtnis | Repository ist die einzige Quelle der Wahrheit; `CLAUDE.md` regelt den Pflichtablauf, `docs/stand.md` und `docs/roadmap.md` werden in jeder Sitzung nachgeführt | Arbeit auf mehreren Geräten ohne Kontextverlust |
| 2026-12-15 | Mehrsprachigkeit | Alle Texte von Anfang an über `src/i18n/`, Version 1 nur Deutsch | späteres Übersetzen ohne Umbau, siehe `i18n.md` |
| 2026-12-15 | Gnadenfrist | mindestens 30 Stunden vom ersten Problem bis zum Tod (12 h bis kritisch + 18 h kritisch) | Arbeitstag ungefährlich, vergessenes Wochenende nicht |
| 2026-12-15 | Name | **Mochipo** für App und Tierart, Subdomain `mochipo.tavra.de` | kurz, frei (Websuche ohne exakten Treffer), klingt nach Hüpfen |
| 2026-12-15 | Lebensdauer | 4–8 Wochen bei guter Pflege, plus Senioren-Stufe | lang genug für Bindung |
| 2026-12-15 | Herzkern | verworfen | Gefühle kommen über Animationen |
| 2026-12-15 | Stil | Gelee-Mochi mit Flausch-Augen, ca. 80 % deckend, Hintergrund schimmert durch | Testrender 04 |
| 2026-12-15 | Grafik | vorgerenderte Sprites aus Blender, Grundfigur mit Rig, alles per Skript | läuft auf jedem Gerät flüssig; Aufwand in Blender egal |
| 2026-12-15 | Schlafenszeit | keine Einstellung; jede Form hat feste Schlafzeiten wie im Original | Spieler macht nur das Licht aus |
| 2026-12-15 | Entwicklung | je nach Pflege, verzweigter Baum | Wiederspielwert, Sammeln von Formen |
| 2026-12-15 | Tod | ja, mit Warnstufen und Gnadenfrist, familienfreundlich dargestellt | Spannung wie im Original |
| 2026-12-15 | Tiere pro Gerät | genau eins | einfach, wie das Original |
| 2026-12-15 | Skript-/Roboter-Feature | verworfen | nicht kindgerecht |
| 2026-12-15 | Besuche | später | nicht nötig für Version 1 |
| 2026-12-15 | Umzugs-Code | später | Version 1 braucht keinen Gerätewechsel |
| 2026-12-15 | Push-Nachrichten | nicht in Version 1 | ohne Server nicht zuverlässig; Simulation bleibt nachrüstbar |
| 2026-12-15 | Speicherung | komplett lokal, kein Server, keine Anmeldung | keine Betriebskosten, keine Angriffsfläche |
| 2026-12-15 | Zielgruppe | Philipp, Familie, Freunde, Kinder eingeschlossen | Ton und Darstellung kindgerecht |
