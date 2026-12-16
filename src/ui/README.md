# src/ui – Oberfläche

Preact-Screens und Komponenten mit `@preact/signals`. Kein Text direkt im JSX – alles über `t()` aus `src/i18n`.

| Datei | Inhalt |
| --- | --- |
| `App.tsx` | App-Shell: Die Szene füllt die Fläche, darüber der Hauptbildschirm mit der Bedienung in einer mittleren Spalte. Ein Screen ersetzt ihn (`full`) oder legt sich als Karte darüber (`overlay`) |
| `nav.ts` | Screens als Zustandsautomat: Liste der acht Screens mit ihrer Art (`root`, `place`, `moment`) und Darstellung (`full`, `overlay`), dazu `createNav()`. Hängt nicht am Browser-Verlauf |
| `screens/index.ts` | zu jedem Screen die Ansicht |
| `screens/titles.ts` | zu jedem Screen der Name (über `t()`) |
| `screens/ScreenFrame.tsx` | Rahmen aller Screens außer dem Hauptbildschirm: Überschrift, bei Orten der Weg zurück (Knopf, Escape, beim Overlay ein Tipp daneben), bei Momenten „Weiter“ |
| `screens/Home.tsx` | Hauptbildschirm; bis M2.4 mit einer vorläufigen Liste aller Screens |
| `screens/*.tsx` | je Screen eine Datei, noch ohne Inhalt (M2.5 bis M2.10) |
| `app.css` | Layout der Shell. Die Regeln `.frame` und `.scene` nutzt nur noch die Werkbank, sie entfallen in M2.3 |

Neuer Screen: Eintrag in `SCREENS` (`nav.ts`), Datei unter `screens/`, Eintrag in `screens/index.ts` und `screens/titles.ts`, Text in `src/i18n/de.ts`. Fehlt etwas davon, meldet es die Typprüfung.
