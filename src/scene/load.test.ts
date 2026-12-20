import { describe, expect, it } from "vitest";
import { createSheetLoader, SHEET_RETRY_MS } from "./load";
import type { PropSheet } from "./prop-atlas";

const SHEETS: Readonly<Record<string, PropSheet>> = {
	basic: { id: "basic", image: "grund.webp", rows: 2 },
	events: { id: "events", image: "ereignisse.webp", rows: 1 },
};

/** Ein Lader, dessen Dateien nach Wunsch kommen oder fehlen, mit verstellbarer Uhr. */
function loader(missing: readonly string[]) {
	const clock = { now: 0 };
	const reported: unknown[] = [];
	const shown: string[] = [];
	const asked: string[] = [];
	const sheets = createSheetLoader<string>({
		sheet: (id) => SHEETS[id],
		decode: (sheet) => {
			asked.push(sheet.id);
			return missing.includes(sheet.id)
				? Promise.reject(new Error(`${sheet.image} fehlt`))
				: Promise.resolve(`Bild ${sheet.image}`);
		},
		onImage: (id) => shown.push(id),
		now: () => clock.now,
		report: (error) => reported.push(error),
	});
	return { sheets, clock, reported, shown, asked };
}

/** Lässt alle schon erfüllten Versprechen ihre Folgen ausführen. */
const settle = () => new Promise((done) => setTimeout(done, 0));

describe("Bilder der Gegenstände", () => {
	it("lädt jedes Bild einmal, auch wenn jedes Bild der Bühne danach fragt", async () => {
		const { sheets, shown, asked } = loader([]);
		for (let i = 0; i < 5; i++) sheets.request("events");
		expect(sheets.started("events")).toBe(true);
		await settle();
		expect(asked).toEqual(["events"]);
		expect(shown).toEqual(["events"]);
		expect(sheets.images.get("events")).toBe("Bild ereignisse.webp");
	});

	it("meldet ein fehlendes Bild einmal, nicht je Frage, und versucht es später neu", async () => {
		const { sheets, clock, reported, asked } = loader(["events"]);
		for (let i = 0; i < 5; i++) sheets.request("events");
		await settle();
		for (let i = 0; i < 5; i++) sheets.request("events");
		await settle();
		expect(reported).toHaveLength(1);
		expect(asked).toEqual(["events"]);
		expect(sheets.started("events")).toBe(false);
		clock.now = SHEET_RETRY_MS;
		sheets.request("events");
		await settle();
		expect(asked).toEqual(["events", "events"]);
		expect(reported).toHaveLength(2);
	});

	it("lässt `load` scheitern, wenn das Bild fehlt, und übergeht Unbekanntes", async () => {
		const { sheets, reported } = loader(["basic"]);
		await expect(sheets.load("basic")).rejects.toThrow("grund.webp fehlt");
		await expect(sheets.load("unbekannt")).resolves.toBeUndefined();
		expect(reported).toEqual([]);
	});
});
