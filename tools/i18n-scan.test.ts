import { describe, expect, it } from "vitest";
import { scanJsxForText } from "./i18n-scan.ts";

describe("scanJsxForText", () => {
	it("findet Text zwischen Tags", () => {
		expect(scanJsxForText("<p>Hallo Welt</p>")).toEqual([
			{ line: 1, text: "Hallo Welt" },
		]);
	});

	it("findet feste Texte in sichtbaren Attributen", () => {
		const src = `<button aria-label="Füttern" />\n<img alt={"Mochipo"} />`;
		expect(scanJsxForText(src).map((f) => f.text)).toEqual([
			"Füttern",
			"Mochipo",
		]);
	});

	it("akzeptiert Texte über t()", () => {
		const src = `<p>{t("app.name")}</p>\n<button aria-label={t("scene.label")} />`;
		expect(scanJsxForText(src)).toEqual([]);
	});

	it("ignoriert Leerraum, Zahlen und Satzzeichen", () => {
		expect(scanJsxForText("<p> </p><span>42</span><i>–</i>")).toEqual([]);
	});

	it("ignoriert technische Attribute", () => {
		expect(scanJsxForText(`<div class="scene" id="app" />`)).toEqual([]);
	});

	it("nennt die richtige Zeile", () => {
		expect(scanJsxForText("<div>\n\n  <p>Text</p>\n</div>")).toEqual([
			{ line: 3, text: "Text" },
		]);
	});
});
