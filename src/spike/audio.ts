/**
 * Klangerzeugung der Klang-Skizze (M0.6) mit Web Audio – ohne Tondateien.
 *
 * Gegen den Eindruck von „MIDI-Gepiepe“: weiche Wellenformen, gleitende Tonhöhen,
 * Vokalfärbung über Filter, etwas Raumklang, leichte Verstimmung bei jedem Laut.
 */
import {
	CUES,
	type CueName,
	mouthLevel,
	resolveCue,
	type SoundEvent,
	type Voice,
} from "./sounds";

export interface Sound {
	/** Muss aus einer Berührung heraus aufgerufen werden: Vorher lässt der Browser keinen Ton zu. */
	unlock(): void;
	play(cue: CueName, voice: Voice, delay?: number): void;
	/** Wie weit der Mund gerade vom Sprechen offen steht, 0..1. */
	level(): number;
	setMuted(muted: boolean): void;
}

/**
 * Baut die Kette hinter allen Lauten: etwas Raumklang, ein Begrenzer gegen Übersteuern.
 * Gibt den Eingang zurück, an den die Laute angeschlossen werden.
 */
export function createChain(
	context: BaseAudioContext,
	output: AudioNode,
): AudioNode {
	const input = context.createGain();
	const limiter = context.createDynamicsCompressor();
	limiter.threshold.value = -14;
	limiter.ratio.value = 6;
	limiter.attack.value = 0.004;
	limiter.release.value = 0.12;

	// Raumklang: kurzes, abklingendes Rauschen als Hallfahne
	const seconds = 0.4;
	const impulse = context.createBuffer(
		1,
		Math.ceil(context.sampleRate * seconds),
		context.sampleRate,
	);
	const data = impulse.getChannelData(0);
	let seed = 1;
	let smoothed = 0;
	for (let i = 0; i < data.length; i++) {
		seed = (seed * 16807) % 2147483647;
		const noise = (seed / 2147483647) * 2 - 1;
		// Geglättetes Rauschen: ein dunkler, weicher Raum ohne Zischen
		smoothed += (noise - smoothed) * 0.18;
		data[i] = smoothed * 2.4 * (1 - i / data.length) ** 3;
	}
	const room = context.createConvolver();
	room.buffer = impulse;
	const roomLevel = context.createGain();
	roomLevel.gain.value = 0.22;

	// Höhen absenken: nimmt allen Lauten das Grelle
	const warmth = context.createBiquadFilter();
	warmth.type = "highshelf";
	warmth.frequency.value = 1800;
	warmth.gain.value = -9;

	input.connect(limiter);
	input.connect(room).connect(roomLevel).connect(limiter);
	limiter.connect(warmth).connect(output);
	return input;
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

/** Gesungene Silbe: zwei weiche Schwingungen, durch Vokal-Filter gefärbt, mit leichtem Zittern. */
function playVoice(
	context: BaseAudioContext,
	out: AudioNode,
	event: SoundEvent,
) {
	const end = event.start + event.length;
	const body = context.createOscillator();
	body.type = "triangle";
	glide(body.frequency, event);
	const shine = context.createOscillator();
	shine.type = "sine";
	glide(shine.frequency, event, 2);
	const shineLevel = context.createGain();
	shineLevel.gain.value = 0.08;
	// Tiefe Oktave für Wärme
	const chest = context.createOscillator();
	chest.type = "sine";
	glide(chest.frequency, event, 0.5);
	const chestLevel = context.createGain();
	chestLevel.gain.value = 0.3;

	const vibrato = context.createOscillator();
	vibrato.frequency.value = 6.2;
	const depth = context.createGain();
	depth.gain.value = event.fromHz * 0.012 * event.vibrato;
	vibrato.connect(depth);
	depth.connect(body.frequency);
	depth.connect(shine.frequency);
	depth.connect(chest.frequency);

	const source = context.createGain();
	// Die Dreieckschwingung vorab dämpfen: nimmt die harten Obertöne
	const mellow = context.createBiquadFilter();
	mellow.type = "lowpass";
	mellow.frequency.value = Math.min(
		2600,
		Math.max(event.fromHz, event.toHz) * 2.6,
	);
	body.connect(mellow).connect(source);
	shine.connect(shineLevel).connect(source);
	chest.connect(chestLevel).connect(source);

	const amp = envelope(
		context,
		event,
		event.gain * 0.5,
		Math.min(0.05, event.length * 0.35),
		Math.min(0.11, event.length * 0.45),
	);
	// Drei Wege: gedämpfter Grundklang und zwei Resonanzen des Vokals
	const soft = context.createBiquadFilter();
	soft.type = "lowpass";
	soft.frequency.value = Math.min(2400, event.formants[0] * 1.6);
	const softLevel = context.createGain();
	softLevel.gain.value = 0.7;
	source.connect(soft).connect(softLevel).connect(amp);
	for (const [frequency, q, level] of [
		[event.formants[0], 4, 0.8],
		[event.formants[1], 5, 0.18],
	] as const) {
		const formant = context.createBiquadFilter();
		formant.type = "bandpass";
		formant.frequency.value = frequency;
		formant.Q.value = q;
		const formantLevel = context.createGain();
		formantLevel.gain.value = level;
		source.connect(formant).connect(formantLevel).connect(amp);
	}
	amp.connect(out);

	for (const node of [body, shine, chest, vibrato]) {
		node.start(event.start);
		node.stop(end + 0.05);
	}
}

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

/** Atemgeräusch: gefiltertes Rauschen, das langsam an- und abschwillt. */
function playBreath(
	context: BaseAudioContext,
	out: AudioNode,
	event: SoundEvent,
) {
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
	const noise = context.createBufferSource();
	noise.buffer = buffer;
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

/** Schließt die Töne eines Lauts an `out` an. Zeiten gelten in der Uhr des Kontexts. */
export function renderEvents(
	context: BaseAudioContext,
	out: AudioNode,
	events: readonly SoundEvent[],
): void {
	for (const event of events) {
		if (event.kind === "voice") playVoice(context, out, event);
		else if (event.kind === "blub") playBlub(context, out, event);
		else if (event.kind === "boing") playBoing(context, out, event);
		else playBreath(context, out, event);
	}
}

export function createSound(): Sound {
	let context: AudioContext | undefined;
	let chain: AudioNode | undefined;
	let master: GainNode | undefined;
	let muted = false;
	/** Geplante und laufende Töne, für die Mundbewegung. */
	let pending: SoundEvent[] = [];

	return {
		unlock() {
			if (!context) {
				context = new AudioContext();
				master = context.createGain();
				master.gain.value = muted ? 0 : 0.8;
				master.connect(context.destination);
				chain = createChain(context, master);
			}
			if (context.state === "suspended") void context.resume();
		},
		play(cue, voice, delay = 0) {
			if (!context || !chain || muted || context.state !== "running") return;
			const now = context.currentTime;
			pending = pending.filter((event) => event.start + event.length > now);
			// Nicht durcheinanderreden: Spricht Mochipo schon, entfällt die neue Silbe
			const speaks = CUES[cue].some((note) => note.kind === "voice");
			if (speaks && mouthLevel(pending, now + delay + 0.02) > 0) return;
			const events = resolveCue(
				CUES[cue],
				voice,
				now + 0.02 + delay,
				Math.random,
			);
			renderEvents(context, chain, events);
			pending.push(...events);
		},
		level() {
			if (!context || muted) return 0;
			return mouthLevel(pending, context.currentTime);
		},
		setMuted(next) {
			muted = next;
			if (context && master)
				master.gain.setTargetAtTime(next ? 0 : 0.8, context.currentTime, 0.03);
		},
	};
}
