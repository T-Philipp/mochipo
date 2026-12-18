import { describe, expect, it } from "vitest";
import {
	frequencyOf,
	instrumentOf,
	MUSIC_VARIANT,
	MUSIC_VARIANTS,
	type PieceName,
	piece,
} from "./music";

const PIECES: readonly PieceName[] = [
	"rise",
	"climax",
	"fanfare",
	"welcome",
	"calm",
	"crack",
	"knock",
];

describe("Musik der großen Momente (M3.19, CC4)", () => {
	it("bleibt im Klangbild „Rein“: kein Grundton über 1,1 kHz", () => {
		for (const name of PIECES)
			for (const note of piece(name, 8))
				expect(frequencyOf(note.note)).toBeLessThanOrEqual(1100);
	});

	it("dauert der Aufbau so lange wie verlangt und wird dichter", () => {
		const notes = piece("rise", 8).filter((note) => note.play === "lead");
		expect(Math.max(...notes.map((note) => note.at))).toBeLessThan(8);
		const gaps = notes.slice(1).map((note, i) => note.at - (notes[i]?.at ?? 0));
		expect(gaps.at(-1)).toBeLessThan(gaps[0] ?? 0);
		const end = Math.max(...piece("rise", 8).map((n) => n.at + n.length));
		expect(end).toBeLessThan(8.6);
	});

	it("spielt jede Rolle in jeder Fassung mit einem Instrument", () => {
		for (const variant of Object.keys(MUSIC_VARIANTS) as Array<
			keyof typeof MUSIC_VARIANTS
		>)
			for (const name of PIECES)
				for (const note of piece(name))
					expect(instrumentOf(note, variant)).toBeTruthy();
		expect(MUSIC_VARIANTS).toHaveProperty(MUSIC_VARIANT);
	});

	it("klingt leise genug, dass nichts übersteuert", () => {
		for (const name of PIECES)
			for (const note of piece(name, 8)) {
				expect(note.gain).toBeGreaterThan(0);
				expect(note.gain).toBeLessThanOrEqual(0.6);
			}
	});
});
