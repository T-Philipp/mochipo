# src/sw – Service Worker

| Datei | Inhalt |
| --- | --- |
| `rules.ts` | reine Regeln: welche Anfrage wie behandelt wird (`strategyFor`; nur `/` und `/index.html` sind die Seite, eine Datei im Tab bleibt eine Datei), was gespeichert werden darf (`storable`, nie eine Challenge), welche Bilder veraltet sind (`referencedImages`, `staleImages`, `unusedFigures`), ob eine Antwort eine Challenge der Firewall ist (`isChallenge`); dazu die Typen der Nachrichten zwischen App und Worker (`ToWorker`, `FromWorker`). Tests in `rules.test.ts` |
| `worker.ts` | der Worker: App je Version im Speicher, Bilder erst bei Bedarf, aktiviert sich erst auf Zuruf der App (`activate`), und nur, wenn sie verspricht, dass alles gespeichert ist (`saved`; sonst erst, wenn Mochipo überall geschlossen ist), wirft nicht mehr gebrauchte Figuren raus (`keep`); merkt sich eine Challenge der Firewall (Cache `mochipo-zustand`), meldet sie der App (höchstens stündlich) und holt dann den nächsten Seitenaufruf übers Netz, damit der Browser sie löst |
| `tsconfig.json` | eigene Typprüfung mit den Typen der Worker-Umgebung (`npm run typecheck` prüft beide) |

Gebaut wird der Worker von einem kleinen Plugin in `vite.config.ts` als `/sw.js`. Es setzt die Liste der App-Dateien (Seite, Einstieg samt sofort geladener Bausteine, Manifest, Icons, Schrift) und eine Version ein, die sich mit jeder geänderten Datei und mit den Headern aus `vercel.json` ändert. Der Worker läuft als klassisches Skript und darf nichts importieren: Die App lädt aus `rules.ts` deshalb nur Typen, sonst bricht der Build ab.

Eine neue Version lädt im Hintergrund und wird beim nächsten Wegsehen still aktiv, ohne Frage. Bilder lädt der Worker nur bei Bedarf und speichert nur die gebrauchten.

Beim Entwickeln (`npm run dev`) meldet die App keinen Worker an. Ausprobieren: `npm run build`, dann `npm run preview`.
