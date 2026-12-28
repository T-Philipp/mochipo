# src/i18n – Texte und Übersetzbarkeit

Alle sichtbaren Texte. Version 1 erscheint nur auf Deutsch. Trotzdem ist jeder Text so angelegt, dass eine weitere Sprache nur eine neue Datei ist – ohne Umbau im Code. `de.ts` ist die Referenz, weitere Sprachen erfüllen denselben Typ.

| Datei | Inhalt |
| --- | --- |
| `de.ts` | die deutschen Texte, zugleich die Vorlage für den Typ aller Sprachen |
| `types.ts` | Typen: Schlüssel der Texte und die Parameter, die ein Text verlangt |
| `translate.ts` | Übersetzer ohne Zustand (`createTranslator(locale, dictionary)`): Text zum Schlüssel, Platzhalter, Mehrzahl; Wahl der Sprache (`detectLocale`) |
| `index.ts` | Liste der Sprachen, die aktuelle Sprache als Signal, `t()`; dazu die Namen der Formen (`formName`, `formReason`, `giftReason`) und die Formatierer für Zahlen, Daten, Zeitspannen und Aufzählungen (`fmt`) |
| `i18n.test.ts` | Tests, auch Typprüfungen (`@ts-expect-error`) und Vollständigkeit aller Sprachen |
| `tools/check-i18n.ts`, `tools/i18n-scan.ts` | finden Text direkt im JSX (`npm run check:i18n`, Teil von `npm run check`) |

## Regeln

1. **Kein sichtbarer Text im Code.** Jede Beschriftung, jeder Hinweis, jeder `aria-label`, jeder Formname und jede Todesursache kommt über `t('schluessel')`. Ausnahmen: Log-Ausgaben für Entwickler und Tests.
2. **`src/i18n/de.ts` ist die Referenz.** Andere Sprachen (`en.ts`, …) müssen denselben Typ erfüllen; fehlt ein Schlüssel, schlägt die Typprüfung fehl.
3. **Schlüssel nach Bereich und Bedeutung,** nicht nach dem deutschen Wortlaut: `action.feed.meal`, `status.weight`, `form.adult1.name`, `death.cause.hunger`, `away.slept`.
4. **Platzhalter statt Zusammenkleben:** `'{name} hat zweimal Hunger gehabt'` ist falsch zusammengesetzt; richtig ist ein Schlüssel mit Parametern, z. B. `t('away.hungry', { name, count })`. Satzbau und Wortstellung bleiben so je Sprache frei.
5. **Mehrzahl über `Intl.PluralRules`:** Mehrzahl-Texte als Objekt mit Kategorien (`one`, `other`, bei Bedarf `zero`, `few`, `many`), nie mit `count === 1 ? … : …` im Code.
6. **Zahlen, Gewichte, Daten und Zeiträume** über `Intl.NumberFormat`, `Intl.DateTimeFormat`, `Intl.RelativeTimeFormat` – nie selbst formatieren.
7. **Keine Texte in Grafiken.** Sprites und Hintergründe enthalten keine Schrift.
8. **Platz für längere Übersetzungen** lassen: Beschriftungen dürfen umbrechen, keine festen Breiten für Textcontainer.
9. **Namen, die der Spieler vergibt,** werden nie übersetzt.

## Benutzung

```typescript
// src/i18n/de.ts (Auszug)
export const de = {
  app: { name: "Mochipo" },
  away: {
    slept: {
      one: "Mochipo hat eine Stunde geschlafen.",
      other: "Mochipo hat {count} Stunden geschlafen.",
    },
  },
} as const;
```

```typescript
import { t, fmt } from "../i18n";

t("app.name");                                   // "Mochipo"
t("away.slept", { count: 6 });                   // "Mochipo hat 6 Stunden geschlafen." – Mehrzahl über Intl.PluralRules, Zahl über Intl.NumberFormat
fmt.number(1234.5);                              // "1.234,5"
fmt.date(Date.now(), { dateStyle: "medium" });
fmt.relative(-2, "hour");                        // "vor 2 Stunden"
```

- **Typprüfung:** Ein unbekannter Schlüssel, ein fehlender Platzhalter-Parameter oder Parameter für einen Text ohne Platzhalter sind Typfehler. Mehrzahl-Texte verlangen immer `count` als Zahl.
- **Mehrzahl:** Objekt mit `one`, `other` (Pflicht) und bei Bedarf `zero`, `two`, `few`, `many`. `zero` greift bei `count === 0` vor den Sprachregeln.
- **Sprache:** Signal `locale`; Start aus `navigator.languages`, Rückfall `de`. `main.tsx` setzt `<html lang>` und den Seitentitel passend. Komponenten, die `t()` nutzen, aktualisieren sich beim Sprachwechsel automatisch.
- **Fehlender Schlüssel zur Laufzeit** (sollte wegen der Typen nicht vorkommen): `t()` gibt den Schlüssel selbst zurück.
- **Grenzen von `check:i18n`:** Liest jede `.tsx`-Datei mit dem Parser, den Vite mitbringt (`parseSync`). Erkennt Text zwischen Tags, feste Texte als Kind in geschweiften Klammern (`{"…"}`, auch hinter `?:`, `&&`, `||`, `??` und mit `+` zusammengeklebt) und feste Texte in `aria-label`, `aria-description`, `aria-valuetext`, `aria-roledescription`, `aria-placeholder`, `title`, `alt`, `placeholder`, `label`. Nicht erkannt werden Texte in Variablen außerhalb von JSX und Texte in eigenen Eigenschaften von Komponenten (`<Karte text="…" />`) – dafür gilt Regel 1.

## Übersetzen mit KI

Geplant: Englisch, Französisch und Spanisch, übersetzt mit KI (Philipp). Damit danach nichts umgebaut werden muss, trägt `de.ts` die Hinweise selbst: Wo ein Text mehr ist als ein Satz (Wortspiele, Ton, Ansprache), steht ein Kommentar daneben. Die KI bekommt `de.ts` samt Kommentaren und diesen Abschnitt.

**Auftrag an die KI (Kern):** Übersetze `src/i18n/de.ts` nach `<code>.ts` mit `export const <code>: Messages = { … }`. Schlüssel, Struktur und `{platzhalter}` bleiben unverändert; Kommentare sind Hinweise, nicht zu übersetzen.

**Ton:**
- Zielgruppe sind Kinder ab dem Lesealter und ihre Familien: kurz, warm, einfach, nie tadelnd, nie spöttisch.
- Den Spieler duzen (Französisch „tu“, Spanisch „tú“); Mochipo ist „es“ (Englisch „it“, in romanischen Sprachen das passende Geschlecht von „Mochipo“, männlich).
- Lieber natürlich als wörtlich: Ein Satz darf in der Zielsprache anders gebaut sein.

**Wortspiele frei nachdichten:** Die Namen der Formen (`form`) sind Spitznamen, die den Grund verraten („Kuschelzwiebel“: verschmust und zwiebelförmig). Nicht wörtlich übersetzen, sondern einen eigenen kurzen, lustigen Spitznamen mit derselben Idee finden; die Idee steht je Name im Kommentar. Der Grund steht in `formReason` und wird normal übersetzt.

**Glossar (fest):**

| Deutsch | Bedeutung | Regel |
| --- | --- | --- |
| Mochipo | das Wesen und der Name des Spiels | nie übersetzen |
| Blättchen | das Pflänzchen auf dem Kopf, zeigt die Stufe | ein niedliches Wort für ein kleines Blatt oder einen Spross |
| Stufen: Ei, Baby, Kind, Jugend, Erwachsen, Senior | Lebensabschnitte | einheitlich durch alle Texte |
| Vorlieben: flink, neugierig, Wasserratte, fleißig, verschmust, Genießer | was Mochipo gern tut | einheitlich; in `formReason` und den Namen dieselbe Idee |
| Quengeln, Nein sagen, Nachgeben, Loben | Erziehung | kindgerecht, ohne Strafe |

**Prüfen:** `npm run check` (fehlende oder überzählige Schlüssel sind Typfehler, der Vollständigkeitstest prüft jede Sprache). Danach einmal im Spiel ansehen, ob längere Texte Platz haben (Regel 8), vor allem Blasen, Karten und die Zeile unter dem Namen einer neuen Form.

## Neue Sprache hinzufügen

1. `src/i18n/<code>.ts` anlegen: `export const en: Messages = { … }` (`Messages` aus `src/i18n/index.ts`).
2. In `locales` in `src/i18n/index.ts` eintragen.
3. `npm run check` muss grün sein.
4. Eintrag in `docs/entscheidungen.md`.
