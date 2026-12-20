# src/i18n – Texte

Alle sichtbaren Texte. `de.ts` ist die Referenz, weitere Sprachen erfüllen denselben Typ. Regeln in `docs/i18n.md`.

| Datei | Inhalt |
| --- | --- |
| `de.ts` | die deutschen Texte, zugleich die Vorlage für den Typ aller Sprachen |
| `types.ts` | Typen: Schlüssel der Texte und die Parameter, die ein Text verlangt |
| `translate.ts` | Übersetzer ohne Zustand: Text zum Schlüssel, Platzhalter, Mehrzahl; Wahl der Sprache |
| `index.ts` | Liste der Sprachen, die aktuelle Sprache als Signal, `t()`; dazu die Namen der Formen (`formName`, `formReason`) und die Formatierer für Zahlen, Daten, Zeitspannen und Aufzählungen (`fmt`) |
| `i18n.test.ts` | Tests |
