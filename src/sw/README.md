# src/sw – Service Worker (M2.9)

| Datei | Inhalt |
| --- | --- |
| `rules.ts` | reine Regeln: welche Anfrage wie behandelt wird (`strategyFor`), was gespeichert werden darf (`storable`, nie eine Challenge), welche Bilder veraltet sind (`staleImages`, `unusedFigures`), ob eine Antwort eine Challenge der Firewall ist (`isChallenge`, M2.17); Tests in `rules.test.ts` |
| `worker.ts` | der Worker: App je Version im Speicher, Bilder erst bei Bedarf, aktiviert sich erst auf Zuruf der App (`activate`), wirft nicht mehr gebrauchte Figuren raus (`keep`); merkt sich eine Challenge der Firewall (Cache `mochipo-zustand`), meldet sie der App (höchstens stündlich) und holt dann den nächsten Seitenaufruf übers Netz, damit der Browser sie löst (M2.17) |
| `tsconfig.json` | eigene Typprüfung mit den Typen der Worker-Umgebung (`npm run typecheck` prüft beide) |

Gebaut wird der Worker von einem kleinen Plugin in `vite.config.ts` als `/sw.js`. Es setzt die Liste der App-Dateien (Seite, Einstieg samt sofort geladener Bausteine, Manifest, Icons) und eine Version ein, die sich mit jeder geänderten Datei ändert. Die Werkbank (`/?durchstich`) gehört nicht dazu, sie lädt nur übers Netz.

Beim Entwickeln (`npm run dev`) meldet die App keinen Worker an. Ausprobieren: `npm run build`, dann `npx vite preview`.
