import { describe, expect, it } from "vitest";
import { CHARACTERS, fingerprint } from "./character";
import { CLIPS } from "./clips";
import {
	BASE_PITCH,
	BIRD_CUE,
	BIRD_VOICE,
	CLIP_CUES,
	CUE_VARIANTS,
	CUES,
	type CueName,
	MOOD_CUES,
	mouthLevel,
	type Note,
	phraseOf,
	resolveCue,
	talksOver,
	type Voice,
	variantsOf,
	voiceFor,
} from "./sounds";

const voice: Voice = { pitch: 540, tempo: 1, vibrato: 1 };
const middle = () => 0.5;

describe("voiceFor", () => {
	const neutral = { pitch: 1, vibrato: 1 };

	it("lässt kleine Figuren höher klingen", () => {
		const adult = voiceFor(1, neutral, 1, 0.5);
		const baby = voiceFor(0.62, neutral, 1, 0.5);
		expect(adult.pitch).toBeCloseTo(BASE_PITCH);
		// Deutlich höher, aber weniger als eine Quinte: sonst wird das Baby piepsig
		expect(baby.pitch / adult.pitch).toBeGreaterThan(1.2);
		expect(baby.pitch / adult.pitch).toBeLessThan(1.45);
	});

	it("gibt den Bewegungs-Charakteren hörbar verschiedene Stimmen", () => {
		const pitch = (name: keyof typeof CHARACTERS) => {
			const character = CHARACTERS[name];
			const print = fingerprint(character.seed);
			return voiceFor(1, character.voice, character.tempo, print.voice).pitch;
		};
		// Mehr als ein Halbton Abstand (Faktor 1,06) zwischen je zwei Charakteren
		expect(pitch("playful") / pitch("cuddly")).toBeGreaterThan(1.06);
		expect(pitch("cuddly") / pitch("calm")).toBeGreaterThan(1.06);
	});

	it("verschiebt die Tonhöhe durch die Eigenheit nur wenig", () => {
		const low = voiceFor(1, neutral, 1, 0).pitch;
		const high = voiceFor(1, neutral, 1, 1).pitch;
		expect(high / low).toBeGreaterThan(1.05);
		expect(high / low).toBeLessThan(1.1);
	});
});

describe("resolveCue", () => {
	it("rechnet Halbtöne in Hertz um", () => {
		const [event] = resolveCue(
			[
				{
					kind: "voice",
					at: 0,
					length: 0.2,
					from: 12,
					to: -12,
					gain: 1,
				},
			],
			voice,
			0,
			middle,
		);
		expect(event?.fromHz).toBeCloseTo(1080);
		expect(event?.toHz).toBeCloseTo(270);
	});

	it("verschiebt den Beginn und staucht die Zeit mit dem Sprechtempo", () => {
		const slow = resolveCue(CUES.giggle, voice, 2, middle);
		const fast = resolveCue(CUES.giggle, { ...voice, tempo: 2 }, 2, middle);
		expect(slow[1]?.start).toBeCloseTo(2.14);
		expect(fast[1]?.start).toBeCloseTo(2.07);
		expect(fast[1]?.length).toBeCloseTo((slow[1]?.length ?? 0) / 2);
	});

	it("verstimmt jeden Ton nur ganz leicht", () => {
		const low = resolveCue(CUES.hum, voice, 0, () => 0)[0]?.fromHz ?? 0;
		const high = resolveCue(CUES.hum, voice, 0, () => 1)[0]?.fromHz ?? 0;
		expect(high / low).toBeGreaterThan(1.02);
		expect(high / low).toBeLessThan(1.04);
	});

	it("bleibt für alle Laute, Formen und Charaktere im angenehmen Bereich", () => {
		for (const [name, cue] of Object.entries(CUES)) expectPleasant(name, cue);
	});
});

describe("mouthLevel", () => {
	const events = resolveCue(CUES.giggle, voice, 1, middle);

	it("ist vor und nach dem Laut null und dazwischen offen", () => {
		expect(mouthLevel(events, 0.9)).toBe(0);
		expect(mouthLevel(events, 1.05)).toBeGreaterThan(0.3);
		expect(mouthLevel(events, 3)).toBe(0);
	});

	it("schließt den Mund zwischen zwei Silben", () => {
		expect(mouthLevel(events, 1.125)).toBe(0);
	});

	it("bewegt den Mund nicht für Tropfen und Federn", () => {
		const boing = resolveCue(CUES.boing, voice, 0, middle);
		expect(mouthLevel(boing, 0.1)).toBe(0);
	});
});

describe("phraseOf und talksOver", () => {
	const giggle = phraseOf(resolveCue(CUES.giggle, voice, 1, middle));

	it("fasst alle Silben eines Lauts samt Pausen zu einer Spanne zusammen", () => {
		expect(giggle?.start).toBeCloseTo(1);
		expect(giggle?.end).toBeCloseTo(1.42);
		expect(phraseOf(resolveCue(CUES.blub, voice, 0, middle))).toBeUndefined();
	});

	it("erkennt einen Laut, der kurz danach in denselben hineinredet", () => {
		const second = phraseOf(resolveCue(CUES.giggle, voice, 1.07, middle));
		if (!giggle || !second) throw new Error("Laut ohne Silben");
		// Derselbe Laut, 70 ms versetzt
		expect(talksOver(second, [giggle])).toBe(true);
		// Auch in der Pause zwischen zwei Silben
		expect(talksOver({ start: 1.115, end: 1.13 }, [giggle])).toBe(true);
	});

	it("lässt Laute davor und danach zu", () => {
		if (!giggle) throw new Error("Laut ohne Silben");
		expect(talksOver({ start: 0.2, end: 0.9 }, [giggle])).toBe(false);
		expect(talksOver({ start: 1.5, end: 1.9 }, [giggle])).toBe(false);
		expect(talksOver({ start: 0, end: 5 }, [])).toBe(false);
	});
});

describe("Zuordnungen", () => {
	it("geben jeder Stimmung einen Laut mit Stimme", () => {
		for (const [mood, { cue }] of Object.entries(MOOD_CUES))
			expect(
				CUES[cue].some((note) => note.kind === "voice"),
				mood,
			).toBe(true);
	});

	it("legen Laute nur in einmalige Animationen und innerhalb ihrer Dauer", () => {
		for (const [clip, cues] of Object.entries(CLIP_CUES)) {
			const { loop, duration } = CLIPS[clip as keyof typeof CLIPS];
			expect(loop, clip).toBe(false);
			for (const { at } of cues) expect(at).toBeLessThan(duration);
		}
	});

	it("halten jeden Laut kurz genug, dass er nicht nervt", () => {
		for (const name of Object.keys(CUES) as CueName[]) {
			const end = Math.max(...CUES[name].map((note) => note.at + note.length));
			expect(end, name).toBeLessThanOrEqual(1.3);
		}
	});
});

describe("Vogelruf", () => {
	it("bleibt weich und unter 1,2 kHz wie alle Laute", () => {
		for (const event of resolveCue(BIRD_CUE, BIRD_VOICE, 0, () => 1)) {
			expect(event.kind).toBe("chirp");
			for (const hertz of [event.fromHz, event.toHz]) {
				expect(hertz).toBeGreaterThan(110);
				expect(hertz).toBeLessThan(1200);
			}
			expect(event.gain).toBeLessThanOrEqual(1);
		}
	});

	it("bewegt den Mund nicht: Ein Vogelruf ist kein gesprochener Laut", () => {
		const events = resolveCue(BIRD_CUE, BIRD_VOICE, 0, () => 0.5);
		expect(phraseOf(events)).toBeUndefined();
		expect(mouthLevel(events, 0.05)).toBe(0);
	});
});

/**
 * Alle Töne eines Lauts für kleine und große Figuren und jeden Charakter im angenehmen
 * Bereich? Kein Grundton über 1,2 kHz: Höher klingt es piepsig.
 */
function expectPleasant(name: string, notes: readonly Note[]) {
	for (const size of [1, 0.62]) {
		for (const character of Object.values(CHARACTERS)) {
			const each = voiceFor(size, character.voice, character.tempo, 1);
			for (const event of resolveCue(notes, each, 0, () => 1)) {
				for (const hertz of [event.fromHz, event.toHz]) {
					expect(hertz, name).toBeGreaterThan(110);
					expect(hertz, name).toBeLessThan(1200);
				}
				expect(event.length, name).toBeGreaterThan(0.04);
				expect(event.gain, name).toBeLessThanOrEqual(1);
			}
		}
	}
}

describe("Fassungen häufiger Laute", () => {
	it("gibt es für Kichern, „hm-hm“, „mh“ und Gurren, je mindestens zwei weitere", () => {
		for (const name of ["giggle", "hmhm", "hum", "coo"] as const)
			expect(variantsOf(name).length, name).toBeGreaterThanOrEqual(3);
		// Die erste Fassung ist die aus CUES; ein Laut ohne weitere hat nur sie
		expect(variantsOf("giggle")[0]).toBe(CUES.giggle);
		expect(variantsOf("praise")).toEqual([CUES.praise]);
	});

	it("bleiben derselbe Laut: nur Stimme, ähnlich lang, nie piepsig", () => {
		for (const [name, variants] of Object.entries(CUE_VARIANTS)) {
			const original: readonly Note[] = CUES[name as CueName];
			const length = Math.max(...original.map((note) => note.at + note.length));
			for (const notes of variants) {
				for (const note of notes) expect(note.kind, name).toBe("voice");
				const end = Math.max(...notes.map((note) => note.at + note.length));
				expect(Math.abs(end - length), name).toBeLessThanOrEqual(0.15);
				expectPleasant(name, notes);
			}
		}
	});
});

describe("Rufe", () => {
	it("klingen mit Mochipos Stimme, kurz und nie piepsig, in beiden Fassungen", () => {
		for (const name of ["ask", "ugh"] as const) {
			const variants = variantsOf(name);
			// Beide Fassungen wechseln sich ab
			expect(variants.length, name).toBe(2);
			for (const notes of variants) {
				expect(
					notes.every((note) => note.kind === "voice"),
					name,
				).toBe(true);
				expect(
					Math.max(...notes.map((note) => note.at + note.length)),
					name,
				).toBeLessThanOrEqual(0.6);
				expectPleasant(name, notes);
			}
		}
	});
});
