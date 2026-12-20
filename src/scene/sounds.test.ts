import { describe, expect, it } from "vitest";
import { CHARACTERS, fingerprint } from "./character";
import { CLIPS } from "./clips";
import {
	BASE_PITCH,
	BIRD_CHIRP,
	BIRD_CUES,
	BIRD_VOICE,
	CLIP_CUES,
	CUE_VARIANTS,
	CUES,
	type CueName,
	MOOD_CUES,
	mouthLevel,
	type Note,
	phraseOf,
	pickVariant,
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

	it("gibt den Beispiel-Charakteren hörbar verschiedene Stimmen", () => {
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
					vowel: "a",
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
		for (const size of [1, 0.62]) {
			for (const character of Object.values(CHARACTERS)) {
				const each = voiceFor(size, character.voice, character.tempo, 1);
				for (const [name, cue] of Object.entries(CUES)) {
					for (const event of resolveCue(cue, each, 0, () => 1)) {
						for (const hertz of [event.fromHz, event.toHz]) {
							expect(hertz, name).toBeGreaterThan(110);
							// Philipps Rückmeldung zur ersten Fassung: zu piepsig. Kein Grundton über 1,2 kHz
							expect(hertz, name).toBeLessThan(1200);
						}
						expect(event.length, name).toBeGreaterThan(0.04);
						expect(event.gain, name).toBeLessThanOrEqual(1);
					}
				}
			}
		}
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
		// Genau der Fall aus dem Spiel-Entwurf: derselbe Laut, 70 ms versetzt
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

describe("Vogelrufe (M2.17)", () => {
	it("bleiben weich und unter 1,2 kHz wie alle Laute", () => {
		for (const [name, cue] of Object.entries(BIRD_CUES)) {
			for (const event of resolveCue(cue, BIRD_VOICE, 0, () => 1)) {
				expect(event.kind, name).toBe("chirp");
				for (const hertz of [event.fromHz, event.toHz]) {
					expect(hertz, name).toBeGreaterThan(110);
					expect(hertz, name).toBeLessThan(1200);
				}
				expect(event.gain, name).toBeLessThanOrEqual(1);
			}
		}
		expect(Object.keys(BIRD_CUES)).toContain(BIRD_CHIRP);
	});

	it("bewegen den Mund nicht: Ein Vogelruf ist kein gesprochener Laut", () => {
		const events = resolveCue(BIRD_CUES.tschilp, BIRD_VOICE, 0, () => 0.5);
		expect(phraseOf(events)).toBeUndefined();
		expect(mouthLevel(events, 0.05)).toBe(0);
	});
});

/** Alle Töne eines Lauts für kleine und große Figuren und jeden Charakter im angenehmen Bereich? */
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
			}
		}
	}
}

describe("Fassungen häufiger Laute (M4.1, CP5)", () => {
	it("gibt es für Kichern, „hm-hm“, „mh“ und Gurren, je mindestens zwei weitere", () => {
		for (const name of ["giggle", "hmhm", "hum", "coo"] as const)
			expect(variantsOf(name).length, name).toBeGreaterThanOrEqual(3);
		// Die erste Fassung ist die ursprüngliche; ein Laut ohne weitere hat nur sie
		expect(variantsOf("giggle")[0]).toBe(CUES.giggle);
		expect(variantsOf("praise")).toEqual([CUES.praise]);
	});

	it("bleiben derselbe Laut: nur Stimme, keine neuen Vokale, ähnlich lang, nie piepsig", () => {
		for (const [name, variants] of Object.entries(CUE_VARIANTS)) {
			const original: readonly Note[] = CUES[name as CueName];
			const vowels = new Set(original.map((note) => note.vowel));
			const length = Math.max(...original.map((note) => note.at + note.length));
			for (const notes of variants) {
				for (const note of notes) {
					expect(note.kind, name).toBe("voice");
					expect(vowels.has(note.vowel), name).toBe(true);
				}
				const end = Math.max(...notes.map((note) => note.at + note.length));
				expect(Math.abs(end - length), name).toBeLessThanOrEqual(0.15);
				expectPleasant(name, notes);
			}
		}
	});

	it("wählt zufällig, aber nie zweimal hintereinander dieselbe Fassung", () => {
		expect(pickVariant(1, undefined, 0.7)).toBe(0);
		expect(pickVariant(1, 0, 0.7)).toBe(0);
		expect([0, 0.5, 0.99].map((r) => pickVariant(3, undefined, r))).toEqual([
			0, 1, 2,
		]);
		for (const last of [0, 1, 2])
			for (const random of [0, 0.25, 0.5, 0.75, 0.999]) {
				const next = pickVariant(3, last, random);
				expect(next).not.toBe(last);
				expect(next).toBeGreaterThanOrEqual(0);
				expect(next).toBeLessThan(3);
			}
		// Jede andere Fassung ist erreichbar
		expect(new Set([0, 0.999].map((r) => pickVariant(3, 1, r)))).toEqual(
			new Set([0, 2]),
		);
	});
});

describe("Rufe (M4.1, CP3)", () => {
	it("klingen mit Mochipos Stimme, kurz und nie piepsig, in beiden Fassungen", () => {
		for (const name of ["ask", "ugh"] as const) {
			const variants = variantsOf(name);
			// Philipp fand je beide gut (CR): Sie wechseln sich ab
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
