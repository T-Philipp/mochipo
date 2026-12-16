import { describe, expect, it } from "vitest";
import { CATALOG } from "../core/forms";
import { FIGURES } from "./figure";
import { type Look, lookFor, plainLook, tintColor, tintMatrix } from "./looks";

describe("lookFor", () => {
	it("gibt jeder Form des Kerns eine Figur, nur dem Ei nicht", () => {
		for (const form of CATALOG.forms) {
			const look = lookFor(form.id, form.stage);
			if (form.stage === "egg") expect(look, form.id).toBeUndefined();
			else expect(FIGURES, form.id).toContain(look?.figure);
		}
	});

	it("zeigt das Baby klein und alles danach groß", () => {
		expect(lookFor("baby", "baby")?.figure).toBe("baby");
		expect(lookFor("child-lively", "child")?.figure).toBe("adult");
		expect(lookFor("adult-cuddly", "senior")?.figure).toBe("adult");
	});

	it("färbt die Formen einer Stufe mindestens 30 Grad auseinander", () => {
		const distance = (a: number, b: number) => {
			const d = Math.abs(a - b) % 360;
			return Math.min(d, 360 - d);
		};
		for (const stage of ["child", "teen", "adult"]) {
			const hues = CATALOG.forms
				.filter((form) => form.stage === stage)
				.map((form) => lookFor(form.id, stage)?.hue ?? 0);
			for (const [i, a] of hues.entries())
				for (const b of hues.slice(i + 1))
					expect(
						distance(a, b),
						`${stage}: ${a} und ${b}`,
					).toBeGreaterThanOrEqual(30);
		}
	});

	it("lässt Mochipo von Stufe zu Stufe sichtbar wachsen", () => {
		// Die kleine Figur ist 0,62 so breit wie die große (Körper in figur.json)
		const width = (look: Look | undefined) =>
			(look?.figure === "baby" ? 0.62 : 1) * (look?.scale ?? 0);
		const sizes = [
			lookFor("baby", "baby"),
			lookFor("child-gentle", "child"),
			lookFor("teen-gentle", "teen"),
			lookFor("adult-dutiful", "adult"),
		].map(width);
		for (let i = 1; i < sizes.length; i++)
			expect(sizes[i] ?? 0).toBeGreaterThan((sizes[i - 1] ?? 0) + 0.08);
	});

	it("macht die Farbe mit dem Alter kräftiger und lässt sie als Senior verblassen", () => {
		const saturation = (form: string, stage: string) =>
			lookFor(form, stage)?.saturation ?? 0;
		expect(saturation("child-gentle", "child")).toBeLessThan(
			saturation("teen-gentle", "teen"),
		);
		expect(saturation("teen-gentle", "teen")).toBeLessThan(
			saturation("adult-cuddly", "adult"),
		);
		expect(saturation("adult-cuddly", "senior")).toBeLessThan(
			saturation("adult-cuddly", "adult"),
		);
		expect(lookFor("adult-cuddly", "senior")?.hue).toBe(
			lookFor("adult-cuddly", "adult")?.hue,
		);
	});

	it("hebt die Reifeform ab: größer und kräftiger, auch als Senior", () => {
		for (const stage of ["adult", "senior"]) {
			const plain = lookFor("adult-cuddly", stage);
			const bloom = lookFor("adult-cuddly", stage, ["bloom"]);
			expect(bloom?.scale, stage).toBeGreaterThan(plain?.scale ?? 0);
			expect(bloom?.saturation, stage).toBeGreaterThan(plain?.saturation ?? 0);
			expect(bloom?.hue, stage).toBe(plain?.hue);
		}
		expect(lookFor("adult-cuddly", "adult", ["unbekannt"])).toEqual(
			lookFor("adult-cuddly", "adult"),
		);
	});

	it("fällt bei unbekannter Form oder Stufe auf die große Figur zurück", () => {
		expect(lookFor("gibt-es-nicht", "auch-nicht")).toEqual(plainLook("adult"));
	});
});

describe("tintMatrix", () => {
	const apply = (
		hue: number,
		saturation: number,
		color: [number, number, number],
	) => tintColor(tintMatrix(hue, saturation), color);

	it("lässt ohne Drehung alles, wie es ist", () => {
		const [r, g, b] = apply(0, 1, [120, 180, 240]);
		expect(r).toBeCloseTo(120);
		expect(g).toBeCloseTo(180);
		expect(b).toBeCloseTo(240);
	});

	it("lässt Grau bei jeder Drehung Grau", () => {
		for (const hue of [-175, -45, 65, 125]) {
			const [r, g, b] = apply(hue, 1, [128, 128, 128]);
			expect(r).toBeCloseTo(128, 0);
			expect(g).toBeCloseTo(128, 0);
			expect(b).toBeCloseTo(128, 0);
		}
	});

	it("macht aus Blau mit einer Drittel-Drehung eine andere Grundfarbe", () => {
		const [r, g, b] = apply(120, 1, [40, 60, 220]);
		expect(r).toBeGreaterThan(b);
		expect(r).toBeGreaterThan(g);
	});

	it("nimmt ohne Sättigung alle Farbe", () => {
		const [r, g, b] = apply(0, 0, [40, 60, 220]);
		expect(r).toBeCloseTo(g);
		expect(g).toBeCloseTo(b);
	});

	it("bleibt im gültigen Bereich", () => {
		for (const channel of apply(125, 1, [255, 0, 255])) {
			expect(channel).toBeGreaterThanOrEqual(0);
			expect(channel).toBeLessThanOrEqual(255);
		}
	});
});
