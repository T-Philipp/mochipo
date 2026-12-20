/**
 * Klangerzeugung mit Web Audio – ohne Tondateien.
 *
 * Gegen den Eindruck von „MIDI-Gepiepe“: weiche Wellenformen, gleitende Tonhöhen,
 * leichte Verstimmung bei jedem Laut. Kein Hall.
 */
import { clamp } from "../core/math";
import { pickOther } from "./math";
import {
	frequencyOf,
	type Instrument,
	instrumentOf,
	type MusicNote,
	type PieceName,
	piece,
	type WorldSound,
} from "./music";
import {
	BIRD_CUE,
	BIRD_VOICE,
	type CueName,
	mouthLevel,
	type Phrase,
	phraseOf,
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
	/** Der Vogelruf, mit der Stimme des Vogels. */
	chirp(): void;
	/**
	 * Musik eines großen Moments. `seconds`: Länge des Aufbaus („rise“). Redet nicht in Laute
	 * hinein und wird von ihnen nicht verdrängt.
	 */
	music(name: PieceName, seconds?: number, delay?: number): void;
	/**
	 * Geräusch eines Dings der Welt: Lichtschalter, Ball am Boden, Rubbeln.
	 * `strength`: 0..1, etwa wie hart der Ball aufkommt.
	 */
	world(name: WorldSound, strength?: number): void;
	/** Wie weit der Mund gerade vom Sprechen offen steht, 0..1. */
	level(): number;
	setMuted(muted: boolean): void;
	/** Lautstärke 0..1; 0 ist so still wie stumm. */
	setVolume(volume: number): void;
	/** Bricht alle laufenden und geplanten Laute ab, etwa die Musik eines Moments, der endet. */
	hush(): void;
}

/**
 * Baut die Kette hinter allen Lauten: Höhen absenken, dazu ein Begrenzer, der nur im
 * Notfall eingreift. Bewusst ohne Hall: Eine kurze Hallfahne klang wie eine zweite, leicht
 * verzögerte Tonspur.
 * Gibt den Eingang zurück, an den die Laute angeschlossen werden.
 */
function createChain(context: BaseAudioContext, output: AudioNode): AudioNode {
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

/** Ein Ton in der Uhr des Kontexts: Beginn und Länge in Sekunden. */
interface Span {
	readonly start: number;
	readonly length: number;
}

/**
 * Startet Quellen zu Beginn des Tons und hält sie `tail` Sekunden nach seinem Ende an. Der
 * Nachlauf ist je Klang verschieden; er muss nur länger sein als das Ausklingen.
 */
function run(
	nodes: readonly AudioScheduledSourceNode[],
	span: Span,
	tail: number,
) {
	for (const node of nodes) {
		node.start(span.start);
		node.stop(span.start + span.length + tail);
	}
}

/** Hüllkurve: weich an, halten, weich aus. */
function envelope(
	context: BaseAudioContext,
	span: Span,
	peak: number,
	attack: number,
	release: number,
): GainNode {
	const gain = context.createGain();
	const end = span.start + span.length;
	gain.gain.setValueAtTime(0, span.start);
	gain.gain.linearRampToValueAtTime(peak, span.start + attack);
	gain.gain.setValueAtTime(peak, Math.max(span.start + attack, end - release));
	gain.gain.linearRampToValueAtTime(0, end);
	return gain;
}

/** Hüllkurve eines Anschlags: schnell an, dann exponentiell aus bis `end`. */
function ping(
	context: BaseAudioContext,
	start: number,
	end: number,
	peak: number,
	attack: number,
): GainNode {
	const amp = context.createGain();
	amp.gain.setValueAtTime(0, start);
	amp.gain.linearRampToValueAtTime(peak, start + attack);
	amp.gain.exponentialRampToValueAtTime(0.0008, end);
	return amp;
}

/** Schwingung mit fester Tonhöhe; ohne `type` ein Sinus. */
function oscillator(
	context: BaseAudioContext,
	hz: number,
	type: OscillatorType = "sine",
): OscillatorNode {
	const node = context.createOscillator();
	node.type = type;
	node.frequency.value = hz;
	return node;
}

/** Lässt eine Tonhöhe ab `start` in `seconds` Sekunden von `fromHz` nach `toHz` gleiten. */
function glide(
	param: AudioParam,
	fromHz: number,
	toHz: number,
	start: number,
	seconds: number,
) {
	param.setValueAtTime(fromHz, start);
	param.exponentialRampToValueAtTime(toHz, start + seconds);
}

/**
 * Sinus der Laute, der von `fromHz` nach `toHz` gleitet. Bis zum Beginn steht die Frequenz
 * auf dem Vorgabewert der Schwingung; `sweepFrom` setzt sie vorab auf `fromHz`. Das ändert
 * die erste Schwingung um einen Hauch, deshalb gibt es beide Fassungen.
 */
function sweep(
	context: BaseAudioContext,
	fromHz: number,
	toHz: number,
	start: number,
	seconds: number,
): OscillatorNode {
	const node = context.createOscillator();
	node.type = "sine";
	glide(node.frequency, fromHz, toHz, start, seconds);
	return node;
}

/** Sinus der Musik und Geräusche: steht auf `fromHz` und gleitet ab `start` nach `toHz`. */
function sweepFrom(
	context: BaseAudioContext,
	fromHz: number,
	toHz: number,
	start: number,
	seconds: number,
): OscillatorNode {
	const node = oscillator(context, fromHz);
	glide(node.frequency, fromHz, toHz, start, seconds);
	return node;
}

/** Teilton einer Silbe, der mit ihr gleitet; `factor` wählt den Teilton. Nie unter 20 Hz. */
function partial(
	context: BaseAudioContext,
	event: SoundEvent,
	factor: number,
): OscillatorNode {
	const node = sweep(
		context,
		Math.max(20, event.fromHz * factor),
		Math.max(20, event.toHz * factor),
		event.start,
		event.length,
	);
	run([node], event, 0.05);
	return node;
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
	const vibrato = oscillator(context, 5.6);
	const depth = context.createGain();
	depth.gain.value = cents * event.vibrato;
	vibrato.connect(depth);
	for (const node of oscillators) depth.connect(node.detune);
	run([vibrato], event, 0.05);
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

/**
 * Rauschen hinter einem Bandpass um `hz`, gestartet zum Ton und `tail` Sekunden nach ihm
 * angehalten. `loop` für Geräusche, die länger dauern als die Sekunde Rauschen trägt. Gibt
 * den Filter zurück: An ihm hängt die Hüllkurve, und er lässt sich noch verstimmen.
 */
function noiseBand(
	context: BaseAudioContext,
	span: Span,
	hz: number,
	q: number,
	loop: boolean,
	tail: number,
): BiquadFilterNode {
	const noise = context.createBufferSource();
	noise.buffer = noiseOf(context);
	noise.loop = loop;
	const band = context.createBiquadFilter();
	band.type = "bandpass";
	band.frequency.value = hz;
	band.Q.value = q;
	noise.connect(band);
	run([noise], span, tail);
	return band;
}

/** Die Stimme: fast nur der Grundton, wie eine Okarina, mit sehr weichem Einsatz. */
function playVoice(
	context: BaseAudioContext,
	out: AudioNode,
	event: SoundEvent,
) {
	const body = partial(context, event, 1);
	const shine = partial(context, event, 2);
	addVibrato(context, event, 12, [body, shine]);
	const source = context.createGain();
	body.connect(source);
	// Die Oktave nur als Hauch
	const faint = context.createGain();
	faint.gain.value = 0.06;
	shine.connect(faint).connect(source);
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

/** Wassertropfen: ein Sinus, der schnell nach oben gleitet und sofort ausklingt. */
function playBlub(
	context: BaseAudioContext,
	out: AudioNode,
	event: SoundEvent,
) {
	const end = event.start + event.length;
	const drop = sweep(
		context,
		event.fromHz,
		event.toHz,
		event.start,
		event.length * 0.6,
	);
	drop
		.connect(ping(context, event.start, end, event.gain * 0.6, 0.004))
		.connect(out);
	run([drop], event, 0.02);
}

/**
 * Vogelruf: ein weicher Sinuston, der schnell gleitet, mit kurzem Einsatz und einem feinen
 * Flattern der Lautstärke, damit er nicht wie ein Pfeifton klingt.
 */
function playChirp(
	context: BaseAudioContext,
	out: AudioNode,
	event: SoundEvent,
) {
	const end = event.start + event.length;
	const note = sweep(
		context,
		event.fromHz,
		event.toHz,
		event.start,
		event.length,
	);
	// Erst flattern, dann die Hüllkurve: So geht der Ton am Ende sicher auf null, ohne Knacksen
	const trem = context.createGain();
	trem.gain.value = 1;
	const flutter = oscillator(context, 38);
	const depth = context.createGain();
	depth.gain.value = 0.25;
	flutter.connect(depth).connect(trem.gain);
	const amp = context.createGain();
	amp.gain.setValueAtTime(0, event.start);
	amp.gain.linearRampToValueAtTime(event.gain * 0.5, event.start + 0.008);
	amp.gain.setValueAtTime(event.gain * 0.5, end - event.length * 0.35);
	amp.gain.exponentialRampToValueAtTime(0.0008, end);
	amp.gain.linearRampToValueAtTime(0, end + 0.01);
	note.connect(trem).connect(amp).connect(out);
	run([note, flutter], event, 0.03);
}

/** Federnder Gelee-Ton: gleitet hoch und wabbelt aus. */
function playBoing(
	context: BaseAudioContext,
	out: AudioNode,
	event: SoundEvent,
) {
	const end = event.start + event.length;
	const note = sweep(
		context,
		event.fromHz,
		event.toHz,
		event.start,
		event.length * 0.4,
	);
	const wobble = oscillator(context, 13);
	const depth = context.createGain();
	depth.gain.setValueAtTime(0, event.start);
	depth.gain.linearRampToValueAtTime(
		event.toHz * 0.09,
		event.start + event.length * 0.4,
	);
	depth.gain.linearRampToValueAtTime(0, end);
	wobble.connect(depth).connect(note.frequency);
	note
		.connect(ping(context, event.start, end, event.gain * 0.55, 0.012))
		.connect(out);
	run([note, wobble], event, 0.02);
}

/** Atemgeräusch: gefiltertes Rauschen, das langsam an- und abschwillt. */
function playBreath(
	context: BaseAudioContext,
	out: AudioNode,
	event: SoundEvent,
) {
	noiseBand(context, event, 600, 0.8, true, 0.02)
		.connect(
			envelope(
				context,
				event,
				event.gain * 0.25,
				event.length * 0.4,
				event.length * 0.5,
			),
		)
		.connect(out);
}

/** Klangerzeugung je Art eines Tons der Laute. */
const PLAYERS: Readonly<
	Record<
		SoundEvent["kind"],
		(context: BaseAudioContext, out: AudioNode, event: SoundEvent) => void
	>
> = {
	voice: playVoice,
	blub: playBlub,
	boing: playBoing,
	chirp: playChirp,
	breath: playBreath,
};

/** Ein Ton der Musik mit Beginn in der Uhr des Kontexts. */
interface Played extends Span {
	readonly hz: number;
	readonly gain: number;
}

/** Lautstärke, die sofort ansetzt und abklingt: angeschlagene Instrumente. */
function struck(
	context: BaseAudioContext,
	note: Played,
	peak: number,
	decay: number,
): GainNode {
	const amp = context.createGain();
	const end = note.start + note.length;
	amp.gain.setValueAtTime(0, note.start);
	amp.gain.linearRampToValueAtTime(peak, note.start + 0.004);
	amp.gain.setTargetAtTime(0, note.start + 0.004, decay);
	amp.gain.setValueAtTime(0, end + 0.05);
	return amp;
}

/** Spieluhr: gezupfte Metallzunge, zwei leicht verstimmte Töne, kurz und zart. */
function playMusicbox(context: BaseAudioContext, out: AudioNode, note: Played) {
	const first = oscillator(context, note.hz);
	const second = oscillator(context, note.hz * 1.003);
	const octave = oscillator(context, note.hz * 2);
	const decay = Math.min(0.5, note.length / 3);
	first.connect(struck(context, note, note.gain * 0.32, decay)).connect(out);
	second
		.connect(struck(context, note, note.gain * 0.22, decay * 1.4))
		.connect(out);
	octave
		.connect(struck(context, note, note.gain * 0.1, decay / 3))
		.connect(out);
	run([first, second, octave], note, 0.1);
}

/**
 * Klangteppich: drei leicht verstimmte Schwingungen hinter einem Filter, der sich langsam
 * öffnet. Schwillt weich an und aus, ohne Anschlag.
 */
function playPad(context: BaseAudioContext, out: AudioNode, note: Played) {
	const end = note.start + note.length;
	const nodes = [-7, 7].map((cents) => {
		const saw = oscillator(context, note.hz, "sawtooth");
		saw.detune.value = cents;
		return saw;
	});
	nodes.push(oscillator(context, note.hz, "triangle"));
	const filter = context.createBiquadFilter();
	filter.type = "lowpass";
	filter.Q.value = 0.4;
	filter.frequency.setValueAtTime(380, note.start);
	filter.frequency.linearRampToValueAtTime(1300, end);
	const amp = envelope(
		context,
		note,
		note.gain * 0.12,
		Math.min(1.2, note.length * 0.4),
		Math.min(0.7, note.length * 0.3),
	);
	for (const node of nodes) node.connect(filter);
	filter.connect(amp).connect(out);
	run(nodes, note, 0.1);
}

/** Knacken: ein kurzes, helles Rauschen und ein kleiner, tiefer Rumpler. */
function playCrack(context: BaseAudioContext, out: AudioNode, note: Played) {
	noiseBand(context, note, 1700, 1.2, false, 0.05)
		.connect(struck(context, note, note.gain * 0.9, 0.018))
		.connect(out);
	const thump = sweepFrom(context, 140, 70, note.start, 0.08);
	thump.connect(struck(context, note, note.gain * 0.5, 0.03)).connect(out);
	run([thump], note, 0.1);
}

/** Klopfen auf die Schale: ein kurzer, hohler Ton. */
function playKnock(context: BaseAudioContext, out: AudioNode, note: Played) {
	const knock = sweepFrom(
		context,
		note.hz,
		note.hz * 0.7,
		note.start,
		note.length,
	);
	knock.connect(struck(context, note, note.gain * 0.6, 0.025)).connect(out);
	run([knock], note, 0.1);
}

/** Lichtschalter: ein kurzes, gedämpftes Klicken – wenig Rauschen und ein kleiner Stoß. */
function playClick(context: BaseAudioContext, out: AudioNode, note: Played) {
	noiseBand(context, note, 900, 1.5, false, 0.05)
		.connect(struck(context, note, note.gain * 1.4, 0.008))
		.connect(out);
	const body = sweepFrom(context, 320, 200, note.start, 0.03);
	body.connect(struck(context, note, note.gain * 0.65, 0.012)).connect(out);
	run([body], note, 0.1);
}

/** Ball am Boden: ein Gummiball – der Aufprall mit einem kurzen, federnden Oberton. */
function playBounce(context: BaseAudioContext, out: AudioNode, note: Played) {
	const thump = sweepFrom(context, note.hz * 1.4, note.hz, note.start, 0.06);
	thump.connect(struck(context, note, note.gain * 0.8, 0.03)).connect(out);
	const spring = sweepFrom(
		context,
		note.hz * 2,
		note.hz * 2.7,
		note.start,
		0.1,
	);
	spring.connect(struck(context, note, note.gain * 0.3, 0.04)).connect(out);
	run([thump, spring], note, 0.1);
}

/** Rubbeln: weiches Wischen – gefiltertes Rauschen, das an- und abschwillt. */
function playSwish(context: BaseAudioContext, out: AudioNode, note: Played) {
	const band = noiseBand(context, note, 480, 1.4, true, 0.02);
	band.frequency.setValueAtTime(480, note.start);
	band.frequency.linearRampToValueAtTime(820, note.start + note.length);
	const attack = note.length * 0.35;
	band
		.connect(
			envelope(context, note, note.gain * 1.6, attack, note.length - attack),
		)
		.connect(out);
}

const INSTRUMENTS: Readonly<
	Record<
		Instrument,
		(context: BaseAudioContext, out: AudioNode, note: Played) => void
	>
> = {
	musicbox: playMusicbox,
	pad: playPad,
	crack: playCrack,
	knock: playKnock,
	click: playClick,
	bounce: playBounce,
	swish: playSwish,
};

/** Schließt die Töne eines Stücks an `out` an; `start` in der Uhr des Kontexts. */
function renderMusic(
	context: BaseAudioContext,
	out: AudioNode,
	notes: readonly MusicNote[],
	start: number,
): void {
	for (const note of notes)
		INSTRUMENTS[instrumentOf(note)](context, out, {
			start: start + note.at,
			length: note.length,
			hz: frequencyOf(note.note),
			gain: note.gain,
		});
}

/** Schließt die Töne eines Lauts an `out` an. Zeiten gelten in der Uhr des Kontexts. */
function renderEvents(
	context: BaseAudioContext,
	out: AudioNode,
	events: readonly SoundEvent[],
): void {
	for (const event of events) PLAYERS[event.kind](context, out, event);
}

/** Verstärkung bei voller Lautstärke: Lauter ist der Klang nie. */
const MAX_GAIN = 0.8;
/** Vorlauf in Sekunden, damit nichts in der Vergangenheit beginnt. */
const LEAD = 0.02;
/** Kürzerer Vorlauf für Geräusche der Welt: Sie sollen sofort auf die Berührung folgen. */
const WORLD_LEAD = 0.01;

export function createSound(): Sound {
	let context: AudioContext | undefined;
	let chain: AudioNode | undefined;
	let master: GainNode | undefined;
	let muted = false;
	let volume = 1;
	const gainNow = () => (muted ? 0 : MAX_GAIN * volume);
	const silent = () => muted || volume <= 0;
	/**
	 * Darf jetzt etwas erklingen? Nicht stumm, der Browser lässt Ton zu, und die Seite ist zu sehen:
	 * Ein verdeckter Tab bleibt still – Stimmung, Einfälle und Musik, denn dort sieht niemand, wem
	 * die Stimme gehört. Was schon klingt, klingt aus.
	 */
	const audible = () =>
		!silent() &&
		context?.state === "running" &&
		document.visibilityState !== "hidden";
	/** Geplante und laufende Töne, für die Mundbewegung. */
	let pending: SoundEvent[] = [];
	/** Sprechspannen der laufenden und geplanten Laute. */
	let phrases: Phrase[] = [];
	/** Sammelschiene der Laute; `hush` ersetzt sie, damit Altes verstummt. */
	let bus: GainNode | undefined;
	/** Zuletzt gespielte Fassung je Laut: nie zweimal hintereinander dieselbe. */
	const lastVariant = new Map<CueName, number>();
	/** Kontext und Sammelschiene, wenn jetzt etwas erklingen darf. */
	const ready = () =>
		context && bus && audible() ? { context, bus } : undefined;
	/** Neue Sammelschiene hinter der Kette. */
	const freshBus = (into: AudioContext, input: AudioNode) => {
		const next = into.createGain();
		next.connect(input);
		return next;
	};
	/** Gleitet zur Verstärkung, die Stummschaltung und Lautstärke verlangen. */
	const applyGain = () => {
		if (context && master)
			master.gain.setTargetAtTime(gainNow(), context.currentTime, 0.03);
	};

	return {
		unlock() {
			if (!context) {
				context = new AudioContext();
				master = context.createGain();
				master.gain.value = gainNow();
				master.connect(context.destination);
				chain = createChain(context, master);
				bus = freshBus(context, chain);
			}
			if (context.state === "suspended") void context.resume();
		},
		play(cue, voice, delay = 0) {
			const live = ready();
			if (!live) return;
			const now = live.context.currentTime;
			pending = pending.filter((event) => event.start + event.length > now);
			phrases = phrases.filter((phrase) => phrase.end > now);
			// Häufige Laute haben mehrere Fassungen
			const variants = variantsOf(cue);
			const index = pickOther(
				variants.length,
				lastVariant.get(cue),
				Math.random(),
			);
			const events = resolveCue(
				variants[index] ?? variants[0],
				voice,
				now + LEAD + delay,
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
			renderEvents(live.context, live.bus, events);
			pending.push(...events);
		},
		chirp() {
			const live = ready();
			if (!live) return;
			const events = resolveCue(
				BIRD_CUE,
				BIRD_VOICE,
				live.context.currentTime + LEAD,
				Math.random,
			);
			renderEvents(live.context, live.bus, events);
		},
		music(name, seconds, delay = 0) {
			const live = ready();
			if (!live) return;
			renderMusic(
				live.context,
				live.bus,
				piece(name, seconds),
				live.context.currentTime + LEAD + delay,
			);
		},
		world(name, strength = 1) {
			const live = ready();
			if (!live) return;
			const loud = clamp(strength, 0, 1);
			renderMusic(
				live.context,
				live.bus,
				piece(name).map((note) => ({ ...note, gain: note.gain * loud })),
				live.context.currentTime + WORLD_LEAD,
			);
		},
		level() {
			if (!context || silent()) return 0;
			return mouthLevel(pending, context.currentTime);
		},
		setMuted(next) {
			muted = next;
			applyGain();
		},
		setVolume(next) {
			volume = clamp(next, 0, 1);
			applyGain();
		},
		hush() {
			if (!context || !chain) return;
			bus?.gain.setTargetAtTime(0, context.currentTime, 0.012);
			bus = freshBus(context, chain);
			pending = [];
			phrases = [];
		},
	};
}
