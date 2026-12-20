import { describe, expect, it } from "vitest";
import {
	frequencyOf,
	instrumentOf,
	PIECE_NAMES,
	type PieceName,
	piece,
} from "./music";

describe("Musik der großen Momente", () => {
	it("bleibt weich: kein Grundton über 1,1 kHz", () => {
		for (const name of PIECE_NAMES)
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

	it("kennt jedes Stück und spielt jeden Ton mit einem Instrument", () => {
		expect(PIECE_NAMES).toContain("rise");
		expect(PIECE_NAMES).toContain("farewell");
		expect(PIECE_NAMES).toContain("rub");
		for (const name of PIECE_NAMES) {
			expect(piece(name).length, name).toBeGreaterThan(0);
			for (const note of piece(name))
				expect(instrumentOf(note), name).toBeTruthy();
		}
		const instruments = (name: PieceName) =>
			new Set(piece(name).map(instrumentOf));
		expect(instruments("welcome")).toEqual(new Set(["pad", "musicbox"]));
		expect(instruments("crack")).toEqual(new Set(["crack"]));
	});

	it("klingt leise genug, dass nichts übersteuert", () => {
		for (const name of PIECE_NAMES)
			for (const note of piece(name, 8)) {
				expect(note.gain).toBeGreaterThan(0);
				expect(note.gain).toBeLessThanOrEqual(0.6);
			}
	});
});
