import { describe, expect, it } from "vitest";
import { scanJsxForText } from "./i18n-scan.ts";

describe("scanJsxForText", () => {
	it("findet Text zwischen Tags", () => {
		expect(scanJsxForText("<p>Hallo Welt</p>")).toEqual([
			{ line: 1, text: "Hallo Welt" },
		]);
	});

	it("findet feste Texte in sichtbaren Attributen", () => {
		const src = `<>\n<button aria-label="Füttern" />\n<img alt={"Mochipo"} />\n</>`;
		expect(scanJsxForText(src).map((f) => f.text)).toEqual([
			"Füttern",
			"Mochipo",
		]);
	});

	it("akzeptiert Texte über t()", () => {
		const src = `<>\n<p>{t("app.name")}</p>\n<button aria-label={t("scene.label")} />\n</>`;
		expect(scanJsxForText(src)).toEqual([]);
	});

	it("ignoriert Leerraum, Zahlen und Satzzeichen", () => {
		expect(scanJsxForText("<><p> </p><span>42</span><i>–</i></>")).toEqual([]);
	});

	it("ignoriert technische Attribute", () => {
		expect(scanJsxForText(`<div class="scene" id="app" />`)).toEqual([]);
	});

	it("nennt die richtige Zeile", () => {
		expect(scanJsxForText("<div>\n\n  <p>Text</p>\n</div>")).toEqual([
			{ line: 3, text: "Text" },
		]);
	});

	it("nennt die Zeile des Textes, nicht die des Tags davor", () => {
		expect(scanJsxForText("<p>\n\tHallo\n</p>")).toEqual([
			{ line: 2, text: "Hallo" },
		]);
	});

	it("zählt Zeilen auch nach Umlauten und Emojis richtig", () => {
		const src = `// äöü € 😀\nconst x = <p>Text</p>;`;
		expect(scanJsxForText(src)).toEqual([{ line: 2, text: "Text" }]);
	});

	it("findet feste Texte als Kind in geschweiften Klammern", () => {
		const src = `<p>{"Hallo"}{\`Du \${name}\`}{ok ? "Ja" : "Nein"}{ok && "Gut"}</p>`;
		expect(scanJsxForText(src).map((f) => f.text)).toEqual([
			"Hallo",
			"Du",
			"Ja",
			"Nein",
			"Gut",
		]);
	});

	it("findet feste Texte in Attributen hinter einer Bedingung", () => {
		const src = `<button aria-label={open ? "Zu" : t("a.b")} />`;
		expect(scanJsxForText(src).map((f) => f.text)).toEqual(["Zu"]);
	});

	it("ignoriert Zeichen wie &nbsp;", () => {
		expect(scanJsxForText("<p>&nbsp;&#8211;&amp;</p>")).toEqual([]);
		expect(scanJsxForText("<p>&nbsp;Hallo</p>")).toEqual([
			{ line: 1, text: "Hallo" },
		]);
	});

	it("ignoriert Zeichenfolgen außerhalb von JSX und in technischen Ausdrücken", () => {
		const src = `const mode = "Werkbank";\nconst x = <div class={on ? "an" : "aus"} onClick={() => go("status")} />;`;
		expect(scanJsxForText(src)).toEqual([]);
	});

	// Die drei Fehlalarme der früheren Textsuche (docs/stand.md, Beobachtungen bis M1.10)
	describe("kein Fehlalarm", () => {
		it("bei zwei Typangaben in spitzen Klammern hintereinander", () => {
			const src = `const a = signal<Mode>("bench");\nconst b = new Set<Name>();\nconst c = <p>{t("app.name")}</p>;`;
			expect(scanJsxForText(src)).toEqual([]);
		});

		it("bei einem Pfeil direkt vor JSX", () => {
			const src = `load().then((module) => render(<module.App />, root));`;
			expect(scanJsxForText(src)).toEqual([]);
		});

		it("bei einer Pfeilfunktion vor return (", () => {
			const src = `const Row = (props: { count: number }) => {\n\tconst big = props.count > 3;\n\treturn (\n\t\t<li class={big ? "big" : ""}>{props.count}</li>\n\t);\n};`;
			expect(scanJsxForText(src)).toEqual([]);
		});
	});

	it("meldet eine Datei, die sich nicht lesen lässt", () => {
		expect(() => scanJsxForText("const x = <p>;", "kaputt.tsx")).toThrow(
			/kaputt\.tsx/,
		);
	});
});
