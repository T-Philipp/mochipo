/**
 * Große Momente (M3.19, CC): der Ablauf einer Entwicklung mit Ankündigung, Aufbau, Höhepunkt
 * und Enthüllung, dazu die Lichtpünktchen, die zu Mochipo ziehen, um es kreisen und am
 * Höhepunkt als Funkenregen auseinanderstieben. Reine Funktionen, ohne Browser; die Bühne
 * (`stage.ts`) zeichnet, die Regie (`director.ts`) dimmt den Raum und spielt die Musik.
 *
 * Alle Zahlen sind Platzhalter (CC2, CC5).
 */

/**
 * Art des Wechsels: eine neue Form („evolve“), die Reifeform mit Blüten statt Funken
 * („bloom“), das Altwerden kurz und ruhig („age“).
 */
export type ChangeStyle = "evolve" | "bloom" | "age";

/** Dauer der Abschnitte in Sekunden. */
export interface ChangeTiming {
	/** Ankündigung: Licht dimmt, Mochipo hält inne und schaut auf, Pünktchen ziehen heran. */
	readonly announce: number;
	/** Aufbau: Mochipo wird zur hellen Silhouette und wabbelt immer schneller. */
	readonly build: number;
	/** So hell wird es auf dem Höhepunkt (1 = weiß). */
	readonly peak: number;
	/** Enthüllung: Die Farbe kehrt zurück. */
	readonly fall: number;
	/** Lichtpünktchen; 0 ohne. */
	readonly motes: number;
}

export const CHANGES: Readonly<Record<ChangeStyle, ChangeTiming>> = {
	evolve: { announce: 3, build: 5, peak: 1, fall: 1.4, motes: 18 },
	bloom: { announce: 3, build: 5, peak: 1, fall: 1.4, motes: 18 },
	age: { announce: 0, build: 0.45, peak: 0.55, fall: 0.55, motes: 0 },
};

/** Zeitpunkt des Tauschs (Höhepunkt), in Sekunden ab dem Beginn. */
export const swapAt = (timing: ChangeTiming) => timing.announce + timing.build;

/** Ende des ganzen Ablaufs auf der Bühne, in Sekunden ab dem Beginn. */
export const changeEnds = (timing: ChangeTiming) =>
	swapAt(timing) + timing.fall;

/** Ein Bild der Entwicklung. */
export interface ChangeFrame {
	/** Aufhellen, 0..`peak`. */
	readonly bright: number;
	/** Wabbeln: 0 ruhig, 1 am schnellsten und kräftigsten. */
	readonly wobble: number;
	/** Mochipo schaut nach oben, 0..1. */
	readonly gazeUp: number;
}

const smoothstep = (t: number) => {
	const x = Math.min(1, Math.max(0, t));
	return x * x * (3 - 2 * x);
};

/** Die Entwicklung `age` Sekunden nach dem Beginn. */
export function changeFrame(timing: ChangeTiming, age: number): ChangeFrame {
	const swap = swapAt(timing);
	if (age < timing.announce) {
		const t = age / timing.announce;
		// Leuchtet von innen schon etwas, schaut zu den Pünktchen hinauf
		return {
			bright: 0.15 * smoothstep(t) * timing.peak,
			wobble: 0,
			gazeUp: smoothstep(t * 2),
		};
	}
	if (age < swap) {
		const t = (age - timing.announce) / timing.build;
		return {
			bright: (0.15 + 0.85 * smoothstep(t)) * timing.peak,
			wobble: timing.announce > 0 ? t : 0,
			gazeUp: 1 - smoothstep(t * 3),
		};
	}
	const t = (age - swap) / timing.fall;
	return { bright: timing.peak * (1 - smoothstep(t)), wobble: 0, gazeUp: 0 };
}

/** Ein Lichtpünktchen: Lage relativ zu Mochipo und wie es aussieht. */
export interface Mote {
	/** Waagrecht von der Mitte, in halben Körperbreiten. */
	readonly x: number;
	/** Senkrecht von der Körpermitte, in Körperhöhen. */
	readonly y: number;
	/** Größe in Körperbreiten. */
	readonly size: number;
	readonly alpha: number;
	/** Auf der hinteren Hälfte der Bahn: hinter Mochipo gezeichnet. */
	readonly behind: boolean;
}

/** Feste Zufallszahl 0..1 je Pünktchen und Zweck: Jeder Ablauf sieht gleich aus. */
function hash(index: number, salt: number): number {
	const x = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
	return x - Math.floor(x);
}

/** So lange stieben die Pünktchen nach dem Höhepunkt, in Sekunden. */
export const SCATTER_SECONDS = 2;

/**
 * Pünktchen `index` von `count`, `age` Sekunden nach dem Beginn; `undefined`, solange es noch
 * nicht da ist oder schon verglüht. Sie ziehen in der Ankündigung nacheinander heran, kreisen im
 * Aufbau immer enger und schneller und stieben am Höhepunkt nach außen und fallen.
 * `calm`: bei „Bewegung reduzieren“ kreisen sie langsam und gleichmäßig.
 */
export function moteAt(
	timing: ChangeTiming,
	index: number,
	count: number,
	age: number,
	calm = false,
): Mote | undefined {
	const swap = swapAt(timing);
	const start = (index / count) * timing.announce * 0.6;
	if (age < start) return undefined;
	const angle0 = 2 * Math.PI * hash(index, 1);
	const far = 1.9 + 0.8 * hash(index, 2);
	const orbit = 1.35 + 0.25 * hash(index, 3);
	const size = 0.05 + 0.04 * hash(index, 4);
	// Winkel: langsam beim Heranziehen, im Aufbau immer schneller
	const spinUp = calm ? 0.8 : 1;
	const spinTo = calm ? 1.2 : 7;
	let angle: number;
	let radius: number;
	let alpha: number;
	if (age < timing.announce) {
		const t = smoothstep((age - start) / (timing.announce - start));
		angle = angle0 + (age - start) * spinUp;
		radius = far + (orbit - far) * t;
		alpha = Math.min(1, (age - start) / 0.4);
	} else if (age < swap) {
		const t = (age - timing.announce) / timing.build;
		const before = (timing.announce - start) * spinUp;
		// Winkelgeschwindigkeit steigt gleichmäßig von `spinUp` auf `spinTo`
		const during =
			timing.build * (spinUp * t + ((spinTo - spinUp) * t * t) / 2);
		angle = angle0 + before + during;
		radius = orbit * (1 - 0.6 * smoothstep(t));
		alpha = 1;
	} else {
		const t = age - swap;
		if (t >= SCATTER_SECONDS) return undefined;
		// Auseinander und nach unten: ein Funkenregen
		const speed = 2.2 + 1.4 * hash(index, 5);
		angle = angle0;
		radius = orbit * 0.4 + speed * t;
		const x = Math.cos(angle) * radius;
		const y = (Math.sin(angle) * radius) / 2 + 0.6 * t - 0.9 * t * t;
		return { x, y, size, alpha: 1 - t / SCATTER_SECONDS, behind: false };
	}
	// Kreise etwas flacher als hoch, wie um Mochipo herum
	return {
		x: Math.cos(angle) * radius,
		y: (Math.sin(angle) * radius) / 2.4,
		size: size * (0.85 + 0.15 * Math.sin(age * 5 + index)),
		alpha,
		behind: Math.sin(angle) > 0,
	};
}
