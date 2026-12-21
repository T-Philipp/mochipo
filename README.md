# Mochipo

Ein glibberiges Gelee-Mochi zum Großziehen – Tamagotchi-artig, als Web-App für Familie und Freunde.

- Spielen: https://mochipo.tavra.de
- Für jede Claude-Sitzung: zuerst [`CLAUDE.md`](CLAUDE.md) lesen, dann [`docs/stand.md`](docs/stand.md).

## Einrichtung

Voraussetzung: Node 26 (`node -v`) und git.

```bash
git clone https://github.com/T-Philipp/mochipo.git
cd mochipo
npm install        # richtet automatisch Git-Hook und Playwright-Chromium ein
npm run dev        # Entwicklungsserver
npm run check      # Typen, Biome, i18n, Tests
npm run e2e        # End-to-End-Test: zwei Leben vom Ei bis zum Abschied, rund 20 Minuten
```

`package.json` legt `node-html-parser` per `overrides` auf `^9.0.22` fest: `@preact/preset-vite` zieht über `vite-prerender-plugin` sonst die verwundbare Reihe `^6.1.12` nach. Der Build selbst nutzt den Parser nicht (kein Prerendering). Der Override kann weg, sobald `npm ls node-html-parser` ohne ihn 9.0.22 oder neuer zeigt.

**Werkzeuge:** Biome formatiert auch Markdown; Markdown und Python sind in `biome.json` ausgenommen, damit die Doku von Hand editierbar bleibt. `tsconfig.json` erlaubt Importe mit `.ts`-Endung (`allowImportingTsExtensions`), damit Skripte in `tools/` direkt mit Node 26 laufen. Pushen von `.github/workflows/` braucht einen GitHub-Token mit `workflow`-Berechtigung (`gh auth refresh -h github.com -s workflow`, oder den Zugang im Git Credential Manager löschen und neu anmelden).

## Architektur

```
Oberfläche (Preact) ──Aktionen──▶ Spielkern simulate() ──Zustand──▶ Szene (WebGL 2)
                                        ▲ │
                                laden   │ ▼ speichern
                                   Speicher (IndexedDB)
Service Worker: App je Version offline, Bilder erst bei Bedarf
Blender-Pipeline (lokal) → public/figuren/ → Build/Deploy → Vercel (statisch, Bots gesperrt)
```

| Bereich | Wahl |
| --- | --- |
| Laufzeit / Build | Node 26, Vite, TypeScript (strict) |
| Oberfläche | Preact mit `@preact/signals` |
| Szene | WebGL 2: Ebenen aus Blender, im Browser verformt |
| Speicher | IndexedDB über `idb` |
| Offline / Installation | eigener Service Worker (`/sw.js`) und Web-App-Manifest |
| Tests | Vitest (Kern, reine Module, Werkzeuge), Playwright (End-to-End mit vorgespulter Uhr, `npm run e2e`) |
| Werkzeuge | npm, Biome |
| Hosting | Vercel, Projekt `mochipo`, `mochipo.tavra.de` |

Statische Web-App ohne Backend. Vercel liefert nur Dateien aus (Projekt `mochipo`, `mochipo.tavra.de`); jeder Push auf `main` geht live, Vorschau-Deployments sind hinter Vercel Authentication. Hobby-Tarif: nur private, nicht kommerzielle Nutzung. Das Repository ist öffentlich (Open Source).

**Nur für Menschen:** `robots.txt` sperrt alles, der Header `X-Robots-Tag` sagt `noindex, nofollow, noarchive, nosnippet, noimageindex, noai, noimageai`. In der Vercel-Firewall stehen „AI Crawlers“ und „AI Assistants“ auf Deny, „Bot Protection“ auf Challenge (Einstellungen im Dashboard); Such- und Archiv-Crawler sperrt zusätzlich eine Route in `vercel.json`. Kein Tracking, keine Analyse, keine Ressourcen von fremden Servern. Die Bot Protection darf nur Seitenaufrufe prüfen: Die Seite kommt aus dem Speicher des Service Workers, eine Challenge auf Bilder würde dort nie gelöst. Dafür gibt es im Dashboard eine Ausnahme: Die Regel „Bypass assets“ steht ganz oben und lässt sich nur dort ändern (Projekt → Firewall → Custom Rules). Sie gilt für Pfade, die mit `/figuren/`, `/assets/` oder `/icons/` beginnen (und `/fonts/`, falls schon eingetragen), sowie für `/sw.js` und `/manifest.webmanifest`. Jeder Ordner der Shell des Service Workers gehört dazu, also auch `/fonts/`: Eine neue Version gilt erst als installiert, wenn jede Shell-Datei da ist; bekommt eine davon eine Challenge, bleibt still der alte Worker aktiv (ob die Regel `/fonts/` schon nennt, prüft Philipp vor der Testwoche, `docs/roadmap.md`). Die Firewall lässt sich nur im Dashboard ändern, Claudes Anbindung bekommt 403. Bot Protection fängt alle Clients ohne JavaScript ab (429), auch `curl` und vermutlich Link-Vorschauen; Header deshalb im Browser prüfen. Wer Probleme mit dem Worker hat, lädt hart neu oder meldet ihn ab, statt „Website-Daten löschen“ – das löscht den Spielstand. Der Service Worker speichert nie eine Challenge, merkt sie sich und holt dann den nächsten Seitenaufruf übers Netz, damit der Browser sie löst.

**Content-Security-Policy:** Nichts wird von fremden Servern geladen: alles nur `'self'`, ohne `'unsafe-inline'`, `data:` und `blob:`. Sie steht mit den übrigen Sicherheits-Headern (`Referrer-Policy`, `X-Content-Type-Options`, `Permissions-Policy`, HSTS, COOP, CORP, `X-Frame-Options`) in `vercel.json`; `vite preview` liefert dieselben Header aus, damit der End-to-End-Test unter ihr läuft, und sie fließen in die Version des Service Workers ein. Braucht die App später etwas Neues (etwa `blob:` für Bilder), wächst die Richtlinie dort mit.

## Ordner

| Ordner | Inhalt |
| --- | --- |
| [`src/core/`](src/core/README.md) | Spielkern: reine Funktionen und ihre Tests |
| [`src/i18n/`](src/i18n/README.md) | Texte je Sprache, `de.ts` ist die Referenz |
| [`src/store/`](src/store/README.md) | Speicher in IndexedDB |
| [`src/sw/`](src/sw/README.md) | Service Worker: offline und Aktualisierung, gebaut als `/sw.js` |
| [`src/scene/`](src/scene/README.md) | Szene in WebGL 2: was man von Mochipo sieht und hört |
| [`src/ui/`](src/ui/README.md) | Oberfläche: Preact-Screens und Komponenten |
| `public/` | Manifest, Icons (`sh blender/icon.sh`), Schrift mit Lizenz, `robots.txt`, `figuren/` (`sh blender/figuren.sh`). Wird unverändert ausgeliefert, deshalb liegt dort keine README |
| [`blender/`](blender/README.md) | Grafik-Pipeline: Python-Skripte für Blender, die Figuren, Gegenstände und Icons rendern |
| [`tools/`](tools/README.md) | Hilfsskripte: Doku-Wächter, i18n-Prüfung, Hintergründe, Lebenslauf-Simulator, Einrichtung |
| `e2e/` | End-to-End-Test mit Playwright: zwei Leben, vorgespulte Uhr |
| `docs/` | die Dokumente unten |

## Dokumente

| Dokument | Inhalt |
| --- | --- |
| [docs/stand.md](docs/stand.md) | wo das Projekt gerade steht, offene Fragen, Messwerte |
| [docs/roadmap.md](docs/roadmap.md) | Meilensteine und Aufgaben |
| [docs/konzept.md](docs/konzept.md) | Regeln des Spiels und spätere Versionen |
| [docs/design.md](docs/design.md) | Look, Bedienung, Orte, Abläufe, Klang, Animationen |
| [docs/entscheidungen.md](docs/entscheidungen.md) | Entscheidungen mit Grund |
| [docs/balancing.md](docs/balancing.md) | Bericht des Lebenslauf-Simulators (erzeugt mit `npm run lifesim`) |

Die Technik steht in den READMEs der Ordner, die Architektur oben.
