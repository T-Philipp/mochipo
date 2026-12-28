import { describe, expect, expectTypeOf, it } from "vitest";
import { CATALOG, PREFERENCE_IDS } from "../core/forms";
import { de } from "./de";
import {
	fmt,
	formName,
	formReason,
	giftReason,
	type Key,
	locales,
	t,
} from "./index";
import { createTranslator, detectLocale } from "./translate";
import type { Dictionary } from "./types";

const sample = {
	greeting: "Hallo {name}!",
	plain: "Einfach",
	items: { one: "{count} Ding", other: "{count} Dinge", zero: "Keine Dinge" },
	nested: { deep: { text: "Tief" } },
} as const satisfies Dictionary;

describe("createTranslator", () => {
	const tr = createTranslator("de", sample);

	it("liefert einfache Texte und verschachtelte Schlüssel", () => {
		expect(tr("plain")).toBe("Einfach");
		expect(tr("nested.deep.text")).toBe("Tief");
	});

	it("setzt Platzhalter ein", () => {
		expect(tr("greeting", { name: "Mochipo" })).toBe("Hallo Mochipo!");
	});

	it("lässt fehlende Platzhalter sichtbar stehen", () => {
		expect(tr("greeting")).toBe("Hallo {name}!");
	});

	it("wählt die Mehrzahl über Intl.PluralRules", () => {
		expect(tr("items", { count: 1 })).toBe("1 Ding");
		expect(tr("items", { count: 3 })).toBe("3 Dinge");
		expect(tr("items", { count: 0 })).toBe("Keine Dinge");
	});

	it("formatiert Zahlen in der Sprache", () => {
		expect(tr("items", { count: 1000 })).toBe("1.000 Dinge");
		expect(createTranslator("en", sample)("items", { count: 1000 })).toBe(
			"1,000 Dinge",
		);
	});

	it("gibt bei unbekanntem Schlüssel den Schlüssel zurück", () => {
		expect(tr("gibt.es.nicht")).toBe("gibt.es.nicht");
		expect(tr("nested")).toBe("nested");
	});
});

describe("detectLocale", () => {
	const available = ["de", "en"] as const;

	it("nimmt die erste passende Browser-Sprache", () => {
		expect(detectLocale(["fr", "en-US", "de"], available, "de")).toBe("en");
	});

	it("erkennt Regionalvarianten über die Grundsprache", () => {
		expect(detectLocale(["de-AT"], available, "en")).toBe("de");
	});

	it("fällt auf den Standard zurück", () => {
		expect(detectLocale(["fr", "it"], available, "de")).toBe("de");
		expect(detectLocale([], available, "de")).toBe("de");
	});
});

/** Alle Schlüsselpfade eines Wörterbuchs, Mehrzahlformen zählen als ein Blatt. */
function keyPaths(dictionary: Dictionary, prefix = ""): string[] {
	return Object.entries(dictionary).flatMap(([key, value]) => {
		const path = `${prefix}${key}`;
		if (typeof value === "string" || "other" in value) return [path];
		return keyPaths(value as Dictionary, `${path}.`);
	});
}

describe("Sprachen", () => {
	const reference = keyPaths(de).sort();

	for (const [code, messages] of Object.entries(locales)) {
		it(`${code} hat genau die Schlüssel der Referenz`, () => {
			expect(keyPaths(messages).sort()).toEqual(reference);
		});
	}

	it("t() übersetzt mit der aktuellen Sprache", () => {
		expect(t("app.name")).toBe("Mochipo");
		expect(t("away.slept", { count: 2 })).toBe(
			"Mochipo hat 2 Stunden geschlafen.",
		);
		expect(t("away.slept", { count: 1 })).toBe(
			"Mochipo hat eine Stunde geschlafen.",
		);
		expect(t("home.found", { find: "eine Feder" })).toBe(
			"Mochipo hat eine Feder gefunden!",
		);
	});

	it("fmt formatiert über Intl", () => {
		expect(fmt.number(1234.5)).toBe("1.234,5");
		expect(
			fmt.date(Date.UTC(2026, 11, 15), {
				timeZone: "UTC",
				dateStyle: "medium",
			}),
		).toBe("15.12.2026");
	});

	it("prüft Schlüssel und Parameter zur Übersetzungszeit", () => {
		expectTypeOf<"app.name">().toExtend<Key>();
		expectTypeOf<"away.slept">().toExtend<Key>();
		// @ts-expect-error – unbekannter Schlüssel
		t("gibt.es.nicht");
		// @ts-expect-error – Mehrzahl-Text ohne Parameter
		t("away.slept");
		// @ts-expect-error – Parameter „find“ fehlt
		t("home.found", {});
		// @ts-expect-error – Text ohne Platzhalter bekommt keine Parameter
		t("app.name", { name: "x" });
	});
});

describe("formName", () => {
	it("kennt jede Form des Kerns", () => {
		for (const form of CATALOG.forms)
			expect(formName(form.id), form.id).not.toBe(form.id);
	});

	it("zeigt eine unbekannte Form mit ihrer ID", () => {
		expect(formName("gibt-es-nicht")).toBe("gibt-es-nicht");
	});
});

describe("formReason", () => {
	it("nennt für jede Form, zu der man sich entwickelt, einen Grund", () => {
		const grown = CATALOG.forms.filter(
			(form) => form.stage !== "egg" && form.stage !== "baby",
		);
		expect(grown.length).toBeGreaterThan(15);
		for (const form of grown) expect(formReason(form.id), form.id).toBeTruthy();
	});

	it("hat keinen Grund für Ei, Baby und Unbekanntes", () => {
		expect(formReason("egg")).toBeUndefined();
		expect(formReason("baby")).toBeUndefined();
		expect(formReason("gibt-es-nicht")).toBeUndefined();
	});
});

describe("giftReason", () => {
	it("nennt für jede Vorliebe, dass sie angeboren ist, sonst nichts", () => {
		const reasons = PREFERENCE_IDS.map((id) => giftReason(id));
		for (const reason of reasons) expect(reason).toContain("angeboren");
		expect(new Set(reasons).size).toBe(PREFERENCE_IDS.length);
		expect(giftReason("gibt-es-nicht")).toBeUndefined();
	});
});
