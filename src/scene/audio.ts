/**
 * Klangerzeugung mit Web Audio – ohne Tondateien (seit M0.6, fertig gemacht in M4.1).
 *
 * Gegen den Eindruck von „MIDI-Gepiepe“: weiche Wellenformen, gleitende Tonhöhen,
 * Vokalfärbung über Filter, leichte Verstimmung bei jedem Laut. Kein Hall.
 */
import {
	frequencyOf,
	type Instrument,
	instrumentOf,
	MUSIC_VARIANT,
	type MusicNote,
	type MusicVariant,
	type PieceName,
	piece,
	type WorldSound,
} from "./music";
import {
	BIRD_CUES,
	BIRD_VOICE,
	type ChirpName,
	CUES,
	type CueName,
	mouthLevel,
	type Phrase,
	phraseOf,
	pickVariant,
	resolveCue,
	type SoundEvent,
	talksOver,
	type Voice,
	variantsOf,
} from "./sounds";

export interface Sound {
	/** Muss aus einer Berührung heraus aufgerufen werden: Vorher lässt der Browser keinen Ton zu. */
	unlock(): void;
	play(cue: CueName, voice: Voice, delay?: number): void;
	/** Ein Vogelruf mit der Stimme des Vogels (M2.17). */
	chirp(name: ChirpName, delay?: number): void;
	/**
	 * Musik eines großen Moments (M3.19, CC4) in der gewählten Fassung. `seconds`: Länge des
	 * Aufbaus („rise“). Redet nicht in Laute hinein und wird von ihnen nicht verdrängt.
	 */
	music(name: PieceName, seconds?: number, delay?: number): void;
	/** Fassung der Musik, zum Anhören in der Werkbank und im Zeitraffer (`?klang=…`). */
	setMusic(variant: MusicVariant): void;
	/**
	 * Geräusch eines Dings der Welt (M4.1, CP6): Lichtschalter, Ball am Boden, Rubbeln.
	 * `strength`: 0..1, etwa wie hart der Ball aufkommt.
	 */
	world(name: WorldSound, strength?: number): void;
	/** Wie weit der Mund gerade vom Sprechen offen steht, 0..1. */
	level(): number;
	setMuted(muted: boolean): void;
	/** Lautstärke 0..1 (M2.10); 0 ist so still wie stumm. */
	setVolume(volume: number): void;
	/** Bricht alle laufenden und geplanten Laute ab, etwa vor einer neuen Hörprobe. */
	hush(): void;
	/** Klangbild der Stimme, zum Vergleichen in der Werkbank. */
	setTimbre(timbre: Timbre): void;
	/** Verschiebt alle Stimmen: 1 = wie berechnet, kleiner ist tiefer. */
	setPitch(factor: number): void;
}

/**
 * Baut die Kette hinter allen Lauten: Höhen absenken, dazu ein Begrenzer, der nur im
 * Notfall eingreift. Bewusst ohne Hall: Die erste Fassung hatte eine kurze Hallfahne,
 * und die klang wie eine zweite, leicht verzögerte Tonspur.
 * Gibt den Eingang zurück, an den die Laute angeschlossen werden.
 */
export function createChain(
	context: BaseAudioContext,
	output: AudioNode,
): AudioNode {
	// Höhen absenken: nimmt allen Lauten das Grelle
	const warmth = context.createBiquadFilter();
	warmth.type = "highshelf";
	warmth.frequency.value = 1800;
	warmth.gain.value = -9;

	// Greift erst kurz vor der Übersteuerung ein; im Normalfall bleibt der Klang unberührt
	const limiter = context.createDynamicsCompressor();
	limiter.threshold.value = -2;
	limiter.knee.value = 0;
	limiter.ratio.value = 20;
	limiter.attack.value = 0.002;
	limiter.release.value = 0.08;

	warmth.connect(limiter).connect(output);
	return warmth;
}

/** Hüllkurve: weich an, halten, weich aus. */
function envelope(
	context: BaseAudioContext,
	event: SoundEvent,
	peak: number,
	attack: number,
	release: number,
): GainNode {
	const gain = context.createGain();
	const end = event.start + event.length;
	gain.gain.setValueAtTime(0, event.start);
	gain.gain.linearRampToValueAtTime(peak, event.start + attack);
	gain.gain.setValueAtTime(peak, Math.max(event.start + attack, end - release));
	gain.gain.linearRampToValueAtTime(0, end);
	return gain;
}

function glide(param: AudioParam, event: SoundEvent, factor = 1) {
	param.setValueAtTime(Math.max(20, event.fromHz * factor), event.start);
	param.exponentialRampToValueAtTime(
		Math.max(20, event.toHz * factor),
		event.start + event.length,
	);
}

/**
 * Klangbilder der Stimme. Entschieden ist „pure“ (Philipp, 2026-12-15); die anderen
 * bleiben zum Vergleich in der Werkbank, solange es sie gibt. Dieselben Laute, anders erzeugt:
 * - soft: zwei weiche Schwingungen mit tiefer Oktave und Vokalfärbung
 * - pure: fast reiner Ton, wie eine Okarina
 * - jelly: blubbrig – jede Silbe schwappt von unten an und wabbelt
 * - pluck: gezupft wie eine Kalimba, klingt aus statt zu singen
 * - vocal: obertonreicher, mit kräftiger Vokalfärbung, näher an einer Stimme
 */
export const TIMBRES = ["soft", "pure", "jelly", "pluck", "vocal"] as const;
export type Timbre = (typeof TIMBRES)[number];

/** Schwingung, deren Tonhöhe über die Silbe gleitet. `factor` wählt den Teilton. */
function tone(
	context: BaseAudioContext,
	event: SoundEvent,
	type: OscillatorType,
	factor = 1,
): OscillatorNode {
	const oscillator = context.createOscillator();
	oscillator.type = type;
	glide(oscillator.frequency, event, factor);
	oscillator.start(event.start);
	oscillator.stop(event.start + event.length + 0.05);
	return oscillator;
}

/**
 * Zittern über die Verstimmung in Cent: So bleiben alle Teiltöne im selben Verhältnis.
 * (Ein Zittern in Hertz verstimmt sie gegeneinander – das klang nach zwei Tonspuren.)
 */
function addVibrato(
	context: BaseAudioContext,
	event: SoundEvent,
	cents: number,
	oscillators: readonly OscillatorNode[],
) {
	const vibrato = context.createOscillator();
	vibrato.frequency.value = 5.6;
	const depth = context.createGain();
	depth.gain.value = cents * event.vibrato;
	vibrato.connect(depth);
	for (const oscillator of oscillators) depth.connect(oscillator.detune);
	vibrato.start(event.start);
	vibrato.stop(event.start + event.length + 0.05);
}

function level(context: BaseAudioContext, value: number): GainNode {
	const gain = context.createGain();
	gain.gain.value = value;
	return gain;
}

function filter(
	context: BaseAudioContext,
	type: BiquadFilterType,
	frequency: number,
	q = 0.7,
	boost = 0,
): BiquadFilterNode {
	const node = context.createBiquadFilter();
	node.type = type;
	node.frequency.value = frequency;
	// Beim Tiefpass ist Q eine Resonanz in Dezibel: -3 ergibt einen glatten Verlauf ohne Überhöhung
	node.Q.value = type === "lowpass" ? -3 : q;
	node.gain.value = boost;
	return node;
}

/** Weich: gedämpftes Dreieck, tiefe Oktave für Wärme, Vokalfärbung in einer Reihe. */
function voiceSoft(
	context: BaseAudioContext,
	out: AudioNode,
	event: SoundEvent,
) {
	const body = tone(context, event, "triangle");
	const shine = tone(context, event, "sine", 2);
	const chest = tone(context, event, "sine", 0.5);
	addVibrato(context, event, 16, [body, shine, chest]);

	const source = context.createGain();
	const highest = Math.max(event.fromHz, event.toHz);
	body
		.connect(filter(context, "lowpass", Math.min(2600, highest * 2.6)))
		.connect(source);
	shine.connect(level(context, 0.08)).connect(source);
	chest.connect(level(context, 0.3)).connect(source);

	// Filter in Reihe: Parallele Wege löschen sich stellenweise aus und klingen hohl
	source
		.connect(filter(context, "lowpass", Math.min(2400, event.formants[0] * 2)))
		.connect(filter(context, "peaking", event.formants[0], 1.6, 7))
		.connect(filter(context, "peaking", event.formants[1], 2, 3))
		.connect(
			envelope(
				context,
				event,
				event.gain * 0.27,
				Math.min(0.05, event.length * 0.35),
				Math.min(0.11, event.length * 0.45),
			),
		)
		.connect(out);
}

/** Rein: fast nur der Grundton, sehr weicher Einsatz. */
function voicePure(
	context: BaseAudioContext,
	out: AudioNode,
	event: SoundEvent,
) {
	const body = tone(context, event, "sine");
	const shine = tone(context, event, "sine", 2);
	addVibrato(context, event, 12, [body, shine]);
	const source = context.createGain();
	body.connect(source);
	shine.connect(level(context, 0.06)).connect(source);
	source
		.connect(
			envelope(
				context,
				event,
				event.gain * 0.5,
				Math.min(0.07, event.length * 0.4),
				Math.min(0.12, event.length * 0.45),
			),
		)
		.connect(out);
}

/** Gelee: schwappt von unten in den Ton und wabbelt in der Lautstärke aus. */
function voiceJelly(
	context: BaseAudioContext,
	out: AudioNode,
	event: SoundEvent,
) {
	const end = event.start + event.length;
	const scoop = Math.min(0.06, event.length * 0.3);
	const oscillators = [1, 0.5].map((factor) => {
		const oscillator = context.createOscillator();
		oscillator.type = "sine";
		oscillator.frequency.setValueAtTime(
			event.fromHz * factor * 0.8,
			event.start,
		);
		oscillator.frequency.exponentialRampToValueAtTime(
			event.fromHz * factor,
			event.start + scoop,
		);
		oscillator.frequency.exponentialRampToValueAtTime(
			Math.max(20, event.toHz * factor),
			end,
		);
		oscillator.start(event.start);
		oscillator.stop(end + 0.05);
		return oscillator;
	});
	const [body, chest] = oscillators;
	if (!body || !chest) return;
	addVibrato(context, event, 10, oscillators);

	const source = context.createGain();
	body.connect(source);
	chest.connect(level(context, 0.4)).connect(source);

	// Wabbeln: die Lautstärke schwingt schnell und beruhigt sich zum Ende der Silbe
	const wobbled = context.createGain();
	wobbled.gain.value = 1;
	const wobble = context.createOscillator();
	wobble.frequency.value = 15;
	const amount = context.createGain();
	amount.gain.setValueAtTime(0.38, event.start);
	amount.gain.linearRampToValueAtTime(0.04, end);
	wobble.connect(amount).connect(wobbled.gain);
	wobble.start(event.start);
	wobble.stop(end + 0.05);

	source
		.connect(filter(context, "lowpass", 1500))
		.connect(wobbled)
		.connect(
			envelope(
				context,
				event,
				event.gain * 0.4,
				Math.min(0.03, event.length * 0.3),
				Math.min(0.1, event.length * 0.45),
			),
		)
		.connect(out);
}

/** Gezupft: Der Ton wird angeschlagen und klingt aus, statt gesungen zu werden. */
function voicePluck(
	context: BaseAudioContext,
	out: AudioNode,
	event: SoundEvent,
) {
	const ring = Math.max(0.3, event.length * 1.7);
	const end = event.start + ring;
	for (const [factor, gain, share] of [
		[1, 0.62, 1],
		[3, 0.1, 0.35],
	] as const) {
		const oscillator = context.createOscillator();
		oscillator.type = "sine";
		// Kein Gleiten: gezupft wird der Ton, auf dem die Silbe ankommt
		oscillator.frequency.value = event.toHz * factor;
		const amp = context.createGain();
		amp.gain.setValueAtTime(0, event.start);
		amp.gain.linearRampToValueAtTime(event.gain * gain, event.start + 0.005);
		amp.gain.exponentialRampToValueAtTime(0.0006, event.start + ring * share);
		oscillator.connect(amp).connect(out);
		oscillator.start(event.start);
		oscillator.stop(end + 0.02);
	}
}

/** Stimme: obertonreiche Quelle, kräftige Vokalfärbung, etwas tiefer. */
function voiceVocal(
	context: BaseAudioContext,
	out: AudioNode,
	event: SoundEvent,
) {
	const lower = 0.84;
	const body = tone(context, event, "sawtooth", lower);
	const chest = tone(context, event, "sine", lower * 0.5);
	addVibrato(context, event, 18, [body, chest]);
	const source = context.createGain();
	body.connect(level(context, 0.5)).connect(source);
	chest.connect(level(context, 0.35)).connect(source);
	source
		.connect(filter(context, "lowpass", 1500, 0.5))
		.connect(filter(context, "peaking", event.formants[0], 3, 11))
		.connect(filter(context, "peaking", event.formants[1], 4, 8))
		.connect(filter(context, "lowpass", 2600, 0.5))
		.connect(
			envelope(
				context,
				event,
				event.gain * 0.46,
				Math.min(0.045, event.length * 0.35),
				Math.min(0.11, event.length * 0.45),
			),
		)
		.connect(out);
}

const VOICES: Readonly<
	Record<
		Timbre,
		(context: BaseAudioContext, out: AudioNode, event: SoundEvent) => void
	>
> = {
	soft: voiceSoft,
	pure: voicePure,
	jelly: voiceJelly,
	pluck: voicePluck,
	vocal: voiceVocal,
};

/** Wassertropfen: ein Sinus, der schnell nach oben gleitet und sofort ausklingt. */
function playBlub(
	context: BaseAudioContext,
	out: AudioNode,
	event: SoundEvent,
) {
	const end = event.start + event.length;
	const drop = context.createOscillator();
	drop.type = "sine";
	drop.frequency.setValueAtTime(event.fromHz, event.start);
	drop.frequency.exponentialRampToValueAtTime(
		event.toHz,
		event.start + event.length * 0.6,
	);
	const amp = context.createGain();
	amp.gain.setValueAtTime(0, event.start);
	amp.gain.linearRampToValueAtTime(event.gain * 0.6, event.start + 0.004);
	amp.gain.exponentialRampToValueAtTime(0.0008, end);
	drop.connect(amp).connect(out);
	drop.start(event.start);
	drop.stop(end + 0.02);
}

/**
 * Vogelruf (M2.17): ein weicher Sinuston, der schnell gleitet, mit kurzem Einsatz und einem
 * feinen Flattern der Lautstärke, damit er nicht wie ein Pfeifton klingt.
 */
function playChirp(
	context: BaseAudioContext,
	out: AudioNode,
	event: SoundEvent,
) {
	const end = event.start + event.length;
	const tone = context.createOscillator();
	tone.type = "sine";
	tone.frequency.setValueAtTime(event.fromHz, event.start);
	tone.frequency.exponentialRampToValueAtTime(event.toHz, end);
	// Erst flattern, dann die Hüllkurve: So geht der Ton am Ende sicher auf null, ohne Knacksen
	const trem = context.createGain();
	trem.gain.value = 1;
	const flutter = context.createOscillator();
	flutter.frequency.value = 38;
	const depth = context.createGain();
	depth.gain.value = 0.25;
	flutter.connect(depth).connect(trem.gain);
	const amp = context.createGain();
	amp.gain.setValueAtTime(0, event.start);
	amp.gain.linearRampToValueAtTime(event.gain * 0.5, event.start + 0.008);
	amp.gain.setValueAtTime(event.gain * 0.5, end - event.length * 0.35);
	amp.gain.exponentialRampToValueAtTime(0.0008, end);
	amp.gain.linearRampToValueAtTime(0, end + 0.01);
	tone.connect(trem).connect(amp).connect(out);
	tone.start(event.start);
	flutter.start(event.start);
	tone.stop(end + 0.03);
	flutter.stop(end + 0.03);
}

/** Federnder Gelee-Ton: gleitet hoch und wabbelt aus. */
function playBoing(
	context: BaseAudioContext,
	out: AudioNode,
	event: SoundEvent,
) {
	const end = event.start + event.length;
	const tone = context.createOscillator();
	tone.type = "sine";
	tone.frequency.setValueAtTime(event.fromHz, event.start);
	tone.frequency.exponentialRampToValueAtTime(
		event.toHz,
		event.start + event.length * 0.4,
	);
	const wobble = context.createOscillator();
	wobble.frequency.value = 13;
	const depth = context.createGain();
	depth.gain.setValueAtTime(0, event.start);
	depth.gain.linearRampToValueAtTime(
		event.toHz * 0.09,
		event.start + event.length * 0.4,
	);
	depth.gain.linearRampToValueAtTime(0, end);
	wobble.connect(depth).connect(tone.frequency);

	const amp = context.createGain();
	amp.gain.setValueAtTime(0, event.start);
	amp.gain.linearRampToValueAtTime(event.gain * 0.55, event.start + 0.012);
	amp.gain.exponentialRampToValueAtTime(0.0008, end);
	tone.connect(amp).connect(out);
	for (const node of [tone, wobble]) {
		node.start(event.start);
		node.stop(end + 0.02);
	}
}

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

/** Eine Sekunde Rauschen je Kontext, einmal erzeugt. */
function noiseOf(context: BaseAudioContext): AudioBuffer {
	let buffer = noiseBuffers.get(context);
	if (!buffer) {
		buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
		const data = buffer.getChannelData(0);
		let seed = 7;
		for (let i = 0; i < data.length; i++) {
			seed = (seed * 16807) % 2147483647;
			data[i] = (seed / 2147483647) * 2 - 1;
		}
		noiseBuffers.set(context, buffer);
	}
	return buffer;
}

/** Atemgeräusch: gefiltertes Rauschen, das langsam an- und abschwillt. */
function playBreath(
	context: BaseAudioContext,
	out: AudioNode,
	event: SoundEvent,
) {
	const noise = context.createBufferSource();
	noise.buffer = noiseOf(context);
	noise.loop = true;
	const filter = context.createBiquadFilter();
	filter.type = "bandpass";
	filter.frequency.value = 600;
	filter.Q.value = 0.8;
	const amp = envelope(
		context,
		event,
		event.gain * 0.25,
		event.length * 0.4,
		event.length * 0.5,
	);
	noise.connect(filter).connect(amp).connect(out);
	noise.start(event.start);
	noise.stop(event.start + event.length + 0.02);
}

/** Ein Ton der Musik mit Beginn in der Uhr des Kontexts. */
interface Played {
	readonly start: number;
	readonly length: number;
	readonly hz: number;
	readonly gain: number;
}

/** Lautstärke, die sofort ansetzt und abklingt: angeschlagene Instrumente. */
function struck(
	context: BaseAudioContext,
	tone: Played,
	peak: number,
	decay: number,
): GainNode {
	const amp = context.createGain();
	const end = tone.start + tone.length;
	amp.gain.setValueAtTime(0, tone.start);
	amp.gain.linearRampToValueAtTime(peak, tone.start + 0.004);
	amp.gain.setTargetAtTime(0, tone.start + 0.004, decay);
	amp.gain.setValueAtTime(0, end + 0.05);
	return amp;
}

function sine(
	context: BaseAudioContext,
	hz: number,
	type: OscillatorType = "sine",
): OscillatorNode {
	const oscillator = context.createOscillator();
	oscillator.type = type;
	oscillator.frequency.value = hz;
	return oscillator;
}

/** Schwingungen starten und rechtzeitig nach dem Ende anhalten. */
function run(nodes: readonly OscillatorNode[], tone: Played) {
	for (const node of nodes) {
		node.start(tone.start);
		node.stop(tone.start + tone.length + 0.1);
	}
}

/** Glockenspiel: Grundton mit zwei unharmonischen Teiltönen, klingt lang aus. */
function playBell(context: BaseAudioContext, out: AudioNode, tone: Played) {
	const partials = [
		[1, 1],
		[2.76, 0.28],
		[5.4, 0.08],
	] as const;
	const nodes = partials.map(([ratio, level]) => {
		const oscillator = sine(context, tone.hz * ratio);
		// Höhere Teiltöne verklingen schneller: Das macht den Glockenklang weich
		oscillator
			.connect(
				struck(
					context,
					tone,
					tone.gain * level * 0.5,
					tone.length / (2.5 * ratio),
				),
			)
			.connect(out);
		return oscillator;
	});
	run(nodes, tone);
}

/** Spieluhr: gezupfte Metallzunge, zwei leicht verstimmte Töne, kurz und zart. */
function playMusicbox(context: BaseAudioContext, out: AudioNode, tone: Played) {
	const first = sine(context, tone.hz);
	const second = sine(context, tone.hz * 1.003);
	const octave = sine(context, tone.hz * 2);
	const decay = Math.min(0.5, tone.length / 3);
	first.connect(struck(context, tone, tone.gain * 0.32, decay)).connect(out);
	second
		.connect(struck(context, tone, tone.gain * 0.22, decay * 1.4))
		.connect(out);
	octave
		.connect(struck(context, tone, tone.gain * 0.1, decay / 3))
		.connect(out);
	run([first, second, octave], tone);
}

/** Harfe: weiche Dreieckswelle, deren Höhen schneller abklingen als der Grundton. */
function playHarp(context: BaseAudioContext, out: AudioNode, tone: Played) {
	const string = sine(context, tone.hz, "triangle");
	const body = sine(context, tone.hz);
	const soften = context.createBiquadFilter();
	soften.type = "lowpass";
	soften.frequency.setValueAtTime(Math.min(4000, tone.hz * 6), tone.start);
	soften.frequency.setTargetAtTime(tone.hz * 1.5, tone.start, 0.15);
	string
		.connect(soften)
		.connect(struck(context, tone, tone.gain * 0.32, tone.length / 2.5))
		.connect(out);
	body
		.connect(struck(context, tone, tone.gain * 0.25, tone.length / 2))
		.connect(out);
	run([string, body], tone);
}

/**
 * Klangteppich: drei leicht verstimmte Schwingungen hinter einem Filter, der sich langsam
 * öffnet. Schwillt weich an und aus, ohne Anschlag.
 */
function playPad(context: BaseAudioContext, out: AudioNode, tone: Played) {
	const end = tone.start + tone.length;
	const nodes = [-7, 7].map((cents) => {
		const oscillator = sine(context, tone.hz, "sawtooth");
		oscillator.detune.value = cents;
		return oscillator;
	});
	nodes.push(sine(context, tone.hz, "triangle"));
	const filter = context.createBiquadFilter();
	filter.type = "lowpass";
	filter.Q.value = 0.4;
	filter.frequency.setValueAtTime(380, tone.start);
	filter.frequency.linearRampToValueAtTime(1300, end);
	const attack = Math.min(1.2, tone.length * 0.4);
	const release = Math.min(0.7, tone.length * 0.3);
	const amp = context.createGain();
	amp.gain.setValueAtTime(0, tone.start);
	amp.gain.linearRampToValueAtTime(tone.gain * 0.12, tone.start + attack);
	amp.gain.setValueAtTime(tone.gain * 0.12, end - release);
	amp.gain.linearRampToValueAtTime(0, end);
	for (const node of nodes) node.connect(filter);
	filter.connect(amp).connect(out);
	run(nodes, tone);
}

/** Knacken: ein kurzes, helles Rauschen und ein kleiner, tiefer Rumpler. */
function playCrack(context: BaseAudioContext, out: AudioNode, tone: Played) {
	const noise = context.createBufferSource();
	noise.buffer = noiseOf(context);
	const band = context.createBiquadFilter();
	band.type = "bandpass";
	band.frequency.value = 1700;
	band.Q.value = 1.2;
	noise
		.connect(band)
		.connect(struck(context, tone, tone.gain * 0.9, 0.018))
		.connect(out);
	noise.start(tone.start);
	noise.stop(tone.start + tone.length + 0.05);
	const thump = sine(context, 140);
	thump.frequency.setValueAtTime(140, tone.start);
	thump.frequency.exponentialRampToValueAtTime(70, tone.start + 0.08);
	thump.connect(struck(context, tone, tone.gain * 0.5, 0.03)).connect(out);
	run([thump], tone);
}

/** Klopfen auf die Schale: ein kurzer, hohler Ton. */
function playKnock(context: BaseAudioContext, out: AudioNode, tone: Played) {
	const knock = sine(context, tone.hz);
	knock.frequency.setValueAtTime(tone.hz, tone.start);
	knock.frequency.exponentialRampToValueAtTime(
		tone.hz * 0.7,
		tone.start + tone.length,
	);
	knock.connect(struck(context, tone, tone.gain * 0.6, 0.025)).connect(out);
	run([knock], tone);
}

/** Hüllkurve eines kurzen Geräuschs, das weich an- und abschwillt. */
function swell(
	context: BaseAudioContext,
	tone: Played,
	peak: number,
	attack: number,
): GainNode {
	const amp = context.createGain();
	const end = tone.start + tone.length;
	amp.gain.setValueAtTime(0, tone.start);
	amp.gain.linearRampToValueAtTime(peak, tone.start + attack);
	amp.gain.linearRampToValueAtTime(0, end);
	return amp;
}

/** Lichtschalter: ein kurzes, gedämpftes Klicken – wenig Rauschen und ein kleiner Stoß. */
function playClick(context: BaseAudioContext, out: AudioNode, tone: Played) {
	const noise = context.createBufferSource();
	noise.buffer = noiseOf(context);
	const band = context.createBiquadFilter();
	band.type = "bandpass";
	band.frequency.value = 900;
	band.Q.value = 1.5;
	noise
		.connect(band)
		.connect(struck(context, tone, tone.gain * 1.4, 0.008))
		.connect(out);
	noise.start(tone.start);
	noise.stop(tone.start + tone.length + 0.05);
	const body = sine(context, 320);
	body.frequency.setValueAtTime(320, tone.start);
	body.frequency.exponentialRampToValueAtTime(200, tone.start + 0.03);
	body.connect(struck(context, tone, tone.gain * 0.65, 0.012)).connect(out);
	run([body], tone);
}

/** Ball am Boden: ein Gummiball – der Aufprall mit einem kurzen, federnden Oberton. */
function playBounce(context: BaseAudioContext, out: AudioNode, tone: Played) {
	const thump = sine(context, tone.hz * 1.4);
	thump.frequency.setValueAtTime(tone.hz * 1.4, tone.start);
	thump.frequency.exponentialRampToValueAtTime(tone.hz, tone.start + 0.06);
	thump.connect(struck(context, tone, tone.gain * 0.8, 0.03)).connect(out);
	const spring = sine(context, tone.hz * 2);
	spring.frequency.setValueAtTime(tone.hz * 2, tone.start);
	spring.frequency.exponentialRampToValueAtTime(
		tone.hz * 2.7,
		tone.start + 0.1,
	);
	spring.connect(struck(context, tone, tone.gain * 0.3, 0.04)).connect(out);
	run([thump, spring], tone);
}

/** Rubbeln: weiches Wischen – gefiltertes Rauschen, das an- und abschwillt. */
function playSwish(context: BaseAudioContext, out: AudioNode, tone: Played) {
	const noise = context.createBufferSource();
	noise.buffer = noiseOf(context);
	noise.loop = true;
	const band = context.createBiquadFilter();
	band.type = "bandpass";
	band.Q.value = 1.4;
	band.frequency.setValueAtTime(480, tone.start);
	band.frequency.linearRampToValueAtTime(820, tone.start + tone.length);
	noise
		.connect(band)
		.connect(swell(context, tone, tone.gain * 1.6, tone.length * 0.35))
		.connect(out);
	noise.start(tone.start);
	noise.stop(tone.start + tone.length + 0.02);
}

const INSTRUMENTS: Readonly<
	Record<
		Instrument,
		(context: BaseAudioContext, out: AudioNode, tone: Played) => void
	>
> = {
	bell: playBell,
	musicbox: playMusicbox,
	harp: playHarp,
	pad: playPad,
	crack: playCrack,
	knock: playKnock,
	click: playClick,
	bounce: playBounce,
	swish: playSwish,
};

/** Schließt die Töne eines Stücks an `out` an; `start` in der Uhr des Kontexts. */
export function renderMusic(
	context: BaseAudioContext,
	out: AudioNode,
	notes: readonly MusicNote[],
	variant: MusicVariant,
	start: number,
): void {
	for (const note of notes)
		INSTRUMENTS[instrumentOf(note, variant)](context, out, {
			start: start + note.at,
			length: note.length,
			hz: frequencyOf(note.note),
			gain: note.gain,
		});
}

/** Schließt die Töne eines Lauts an `out` an. Zeiten gelten in der Uhr des Kontexts. */
export function renderEvents(
	context: BaseAudioContext,
	out: AudioNode,
	events: readonly SoundEvent[],
	timbre: Timbre = "pure",
): void {
	for (const event of events) {
		if (event.kind === "voice") VOICES[timbre](context, out, event);
		else if (event.kind === "blub") playBlub(context, out, event);
		else if (event.kind === "boing") playBoing(context, out, event);
		else if (event.kind === "chirp") playChirp(context, out, event);
		else playBreath(context, out, event);
	}
}

/** Verstärkung bei voller Lautstärke. */
const MAX_GAIN = 0.8;

export function createSound(): Sound {
	let context: AudioContext | undefined;
	let chain: AudioNode | undefined;
	let master: GainNode | undefined;
	let muted = false;
	let volume = 1;
	let timbre: Timbre = "pure";
	let variant: MusicVariant = MUSIC_VARIANT;
	/** Lauter als 0,8 ist der Klang nie (so klang er in der Werkbank). */
	const gainNow = () => (muted ? 0 : MAX_GAIN * volume);
	const silent = () => muted || volume <= 0;
	/**
	 * Darf jetzt etwas erklingen? Nicht stumm, der Browser lässt Ton zu, und die Seite ist zu sehen:
	 * Ein verdeckter Tab bleibt still (M4.1, CP2 d) – Stimmung, Einfälle und Musik, denn dort sieht
	 * niemand, wem die Stimme gehört. Was schon klingt, klingt aus.
	 */
	const audible = () =>
		!silent() &&
		context?.state === "running" &&
		document.visibilityState !== "hidden";
	let pitch = 1;
	/** Geplante und laufende Töne, für die Mundbewegung. */
	let pending: SoundEvent[] = [];
	/** Sprechspannen der laufenden und geplanten Laute. */
	let phrases: Phrase[] = [];
	/** Sammelschiene der Laute; `hush` ersetzt sie, damit Altes verstummt. */
	let bus: GainNode | undefined;
	/** Zuletzt gespielte Fassung je Laut (M4.1, CP5): nie zweimal hintereinander dieselbe. */
	const lastVariant = new Map<CueName, number>();

	return {
		unlock() {
			if (!context) {
				context = new AudioContext();
				master = context.createGain();
				master.gain.value = gainNow();
				master.connect(context.destination);
				chain = createChain(context, master);
				bus = context.createGain();
				bus.connect(chain);
			}
			if (context.state === "suspended") void context.resume();
		},
		play(cue, voice, delay = 0) {
			if (!context || !bus || !audible()) return;
			const now = context.currentTime;
			pending = pending.filter((event) => event.start + event.length > now);
			phrases = phrases.filter((phrase) => phrase.end > now);
			// Häufige Laute haben mehrere Fassungen (M4.1, CP5)
			const variants = variantsOf(cue);
			const index = pickVariant(
				variants.length,
				lastVariant.get(cue),
				Math.random(),
			);
			const events = resolveCue(
				variants[index] ?? CUES[cue],
				{ ...voice, pitch: voice.pitch * pitch },
				now + 0.02 + delay,
				Math.random,
			);
			// Nicht durcheinanderreden: Redet der Laut in einen anderen hinein, entfällt er ganz
			const phrase = phraseOf(events);
			if (phrase) {
				if (talksOver(phrase, phrases)) return;
				phrases.push(phrase);
			}
			// Gemerkt wird nur, was wirklich zu hören war
			lastVariant.set(cue, index);
			renderEvents(context, bus, events, timbre);
			pending.push(...events);
		},
		chirp(name, delay = 0) {
			if (!context || !bus || !audible()) return;
			const now = context.currentTime;
			const events = resolveCue(
				BIRD_CUES[name],
				BIRD_VOICE,
				now + 0.02 + delay,
				Math.random,
			);
			renderEvents(context, bus, events, timbre);
		},
		music(name, seconds, delay = 0) {
			if (!context || !bus || !audible()) return;
			renderMusic(
				context,
				bus,
				piece(name, seconds),
				variant,
				context.currentTime + 0.02 + delay,
			);
		},
		setMusic(next) {
			variant = next;
		},
		world(name, strength = 1) {
			if (!context || !bus || !audible()) return;
			const loud = Math.min(1, Math.max(0, strength));
			renderMusic(
				context,
				bus,
				piece(name).map((note) => ({ ...note, gain: note.gain * loud })),
				variant,
				context.currentTime + 0.01,
			);
		},
		level() {
			if (!context || silent()) return 0;
			return mouthLevel(pending, context.currentTime);
		},
		setMuted(next) {
			muted = next;
			if (context && master)
				master.gain.setTargetAtTime(gainNow(), context.currentTime, 0.03);
		},
		setVolume(next) {
			volume = Math.min(1, Math.max(0, next));
			if (context && master)
				master.gain.setTargetAtTime(gainNow(), context.currentTime, 0.03);
		},
		hush() {
			if (!context || !chain) return;
			bus?.gain.setTargetAtTime(0, context.currentTime, 0.012);
			bus = context.createGain();
			bus.connect(chain);
			pending = [];
			phrases = [];
		},
		setTimbre(next) {
			timbre = next;
		},
		setPitch(factor) {
			pitch = factor;
		},
	};
}
