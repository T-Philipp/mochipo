/**
 * Effekt-Elemente im Ausdrucks-Baukasten: kleine Bilder mit eigener Bewegung.
 * Reine Funktionen, ohne Browser. Jedes Teilchen ergibt sich allein aus der Zeit –
 * ohne gespeicherten Zustand und ohne Zufallsgenerator.
 */

/** Bilder in der Reihenfolge der Spalten im Effekt-Bild unter `public/figuren/` (`effekte.json` nennt die Datei). */
export const EFFECT_SPRITES = [
	"heart",
	"drop",
	"sparkle",
	"bubble",
	"puff",
	"star",
	"sweat",
	"foam",
	"bite",
] as const;
export type EffectSprite = (typeof EFFECT_SPRITES)[number];

/**
 * Beschreibung eines Effekts. Orte sind auf den Körper bezogen:
 * x in Körperbreiten ab der Mitte (rechts positiv), y in Körperhöhen ab dem Boden.
 */
export interface EffectDef {
	readonly sprite: EffectSprite;
	/** Ankerpunkt, an dem die Teilchen entstehen. Er wandert mit dem verformten Körper mit. */
	readonly anchor: { readonly x: number; readonly y: number };
	/**
	 * Benannter Ankerpunkt der Figur (etwa „tear“ unter dem Auge). Kennt die Figur ihn,
	 * gilt er statt `anchor` – so sitzt die Träne bei jeder Form am Auge. Mehrere Namen
	 * wechseln sich reihum je Teilchen ab (Tränen an beiden Augen).
	 */
	readonly anchorName?: string | readonly string[];
	/** Versatz zum benannten Ankerpunkt, in Körpermaßen; bei `mirror` gespiegelt. */
	readonly offset?: { readonly x: number; readonly y: number };
	/** Jedes zweite Teilchen entsteht gespiegelt auf der anderen Seite. */
	readonly mirror?: boolean;
	/** Sekunden zwischen zwei Teilchen. */
	readonly every: number;
	/** Lebensdauer eines Teilchens in Sekunden. */
	readonly life: number;
	/** Größe am Anfang und am Ende, in Körperbreiten. */
	readonly size: readonly [number, number];
	/** „pop“: wächst auf die Endgröße und schrumpft wieder (Funkeln). */
	readonly pop?: boolean;
	/** Geschwindigkeit je Sekunde. */
	readonly velocity: { readonly x: number; readonly y: number };
	/** Beschleunigung nach oben je Sekunde², negativ fällt. */
	readonly gravity?: number;
	/** Seitliches Pendeln. */
	readonly sway?: { readonly amount: number; readonly speed: number };
	/** Zufällige Streuung des Startpunkts. */
	readonly spread?: { readonly x: number; readonly y: number };
	/** Anteil der Lebensdauer zum Ein- und Ausblenden. */
	readonly fade: { readonly in: number; readonly out: number };
	/** Drehung in Bogenmaß je Sekunde. */
	readonly spin?: number;
}

export const EFFECTS = {
	/** Schlaf-Bläschen steigen vom Kopf auf, neben dem Blättchen (am Ankerpunkt `crown`). */
	sleep: {
		sprite: "bubble",
		anchor: { x: 0.26, y: 0.96 },
		anchorName: "crown",
		offset: { x: 0.26, y: -0.12 },
		every: 1.1,
		life: 2.6,
		size: [0.06, 0.17],
		velocity: { x: 0.03, y: 0.24 },
		sway: { amount: 0.035, speed: 2.4 },
		fade: { in: 0.15, out: 0.3 },
	},
	/** Schweißtropfen rutscht an der Stirn herunter (am Ankerpunkt `brow`). */
	sweat: {
		sprite: "sweat",
		anchor: { x: 0.33, y: 0.86 },
		anchorName: "brow",
		every: 1.7,
		life: 1.6,
		size: [0.17, 0.18],
		velocity: { x: 0.02, y: -0.1 },
		fade: { in: 0.15, out: 0.25 },
	},
	/** Träne wächst unter dem Auge und kullert herunter, abwechselnd links und rechts. */
	tear: {
		sprite: "drop",
		anchor: { x: -0.24, y: 0.33 },
		anchorName: ["tear", "tear-right"],
		mirror: true,
		every: 2.2,
		life: 1.9,
		size: [0.06, 0.12],
		velocity: { x: -0.01, y: -0.02 },
		gravity: -0.12,
		fade: { in: 0.2, out: 0.2 },
	},
	/**
	 * Kullertränen: so dicht, dass in jedem Moment welche zu sehen sind (Spiegelspiel, wo ein
	 * Gesicht nur kurz zu sehen ist). Die einzelne Träne oben kommt dafür zu selten.
	 */
	weep: {
		sprite: "drop",
		anchor: { x: -0.24, y: 0.33 },
		anchorName: ["tear", "tear-right"],
		mirror: true,
		every: 0.4,
		life: 1,
		size: [0.07, 0.12],
		velocity: { x: -0.01, y: -0.05 },
		gravity: -0.16,
		fade: { in: 0.15, out: 0.2 },
	},
	/** Herzen steigen über dem Kopf auf, über dem Blättchen (`crown`). */
	hearts: {
		sprite: "heart",
		anchor: { x: 0, y: 1.02 },
		anchorName: "crown",
		every: 0.65,
		life: 1.8,
		size: [0.08, 0.17],
		velocity: { x: 0, y: 0.3 },
		sway: { amount: 0.05, speed: 3 },
		spread: { x: 0.6, y: 0.06 },
		fade: { in: 0.15, out: 0.35 },
	},
	/** Lobesterne steigen beim Loben über dem Kopf auf. */
	stars: {
		sprite: "star",
		anchor: { x: 0, y: 1.05 },
		anchorName: "crown",
		every: 0.16,
		life: 1.6,
		size: [0.14, 0.24],
		velocity: { x: 0, y: 0.34 },
		sway: { amount: 0.06, speed: 2.6 },
		spread: { x: 0.8, y: 0.08 },
		fade: { in: 0.1, out: 0.4 },
		spin: 1.4,
	},
	/**
	 * Einzelne Lobesterne steigen neben dem Kopf auf: Ein Faktor der Erziehung hat gezählt.
	 * Weniger und ruhiger als die Sterne beim Loben.
	 * Die Uhr der Effekte läuft durch, darum kommen während einer Reaktion zwei, drei davon.
	 */
	star: {
		sprite: "star",
		anchor: { x: 0.34, y: 1.0 },
		anchorName: "crown",
		offset: { x: 0.34, y: -0.1 },
		every: 0.6,
		life: 1.4,
		size: [0.12, 0.2],
		velocity: { x: 0.02, y: 0.26 },
		fade: { in: 0.15, out: 0.4 },
		spin: 0.9,
	},
	/** Nasser Glanz (Wasserratte): vereinzelt blitzt ein Lichtpunkt auf dem Gelee auf. */
	glisten: {
		sprite: "sparkle",
		anchor: { x: 0, y: 0.55 },
		every: 1.3,
		life: 0.7,
		size: [0.02, 0.07],
		pop: true,
		velocity: { x: 0, y: 0 },
		spread: { x: 1.2, y: 0.8 },
		fade: { in: 0.2, out: 0.3 },
		spin: 0.6,
	},
	/** Ein Tröpfchen rinnt am Gelee herab (Wasserratte). */
	drip: {
		sprite: "drop",
		anchor: { x: 0.36, y: 0.5 },
		mirror: true,
		every: 2.6,
		life: 1.6,
		size: [0.05, 0.07],
		velocity: { x: 0.01, y: -0.06 },
		gravity: -0.1,
		spread: { x: 0.1, y: 0.3 },
		fade: { in: 0.25, out: 0.3 },
	},
	/** Funkeln blitzt rund um den Körper auf. */
	sparkles: {
		sprite: "sparkle",
		anchor: { x: 0, y: 0.62 },
		every: 0.3,
		life: 0.9,
		size: [0.02, 0.15],
		pop: true,
		velocity: { x: 0, y: 0.03 },
		spread: { x: 1.5, y: 1.3 },
		fade: { in: 0.2, out: 0.3 },
		spin: 0.8,
	},
	/** Dampfwölkchen puffen links und rechts aus dem Kopf, neben dem Blättchen (`crown`). */
	steam: {
		sprite: "puff",
		anchor: { x: 0.3, y: 0.97 },
		anchorName: "crown",
		offset: { x: 0.3, y: -0.12 },
		mirror: true,
		every: 0.4,
		life: 1.1,
		size: [0.07, 0.19],
		velocity: { x: 0.2, y: 0.32 },
		fade: { in: 0.15, out: 0.45 },
	},
} as const satisfies Record<string, EffectDef>;

export type EffectName = keyof typeof EFFECTS;

/** Ein sichtbares Teilchen, Ort relativ zum Ankerpunkt (gleiche Einheiten wie `EffectDef`). */
export interface Particle {
	readonly sprite: EffectSprite;
	/** Ankerpunkt dieses Teilchens (bei `mirror` wechselt die Seite). */
	readonly anchorX: number;
	readonly anchorY: number;
	/** Benannter Ankerpunkt der Figur, falls der Effekt einen nennt. */
	readonly anchorName: string | undefined;
	/** Versatz zum benannten Ankerpunkt (bei `mirror` gespiegelt). */
	readonly offsetX: number;
	readonly offsetY: number;
	readonly x: number;
	readonly y: number;
	readonly size: number;
	readonly alpha: number;
	readonly rotation: number;
}

/** Fester Pseudozufall 0..1 aus Teilchen-Nummer und Kanal. */
export function noise(index: number, channel: number): number {
	let h = Math.imul(index + 1, 0x9e3779b1) ^ Math.imul(channel + 1, 0x85ebca6b);
	h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
	h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
	return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/** Alle Teilchen eines Effekts, die zum Zeitpunkt `time` (Sekunden) leben. */
export function sampleEffect(effect: EffectDef, time: number): Particle[] {
	const particles: Particle[] = [];
	// Unsinnige Daten dürfen weder eine Endlosschleife noch ungültige Zahlen erzeugen
	if (!(effect.every > 0) || !(effect.life > 0)) return particles;
	const newest = Math.floor(time / effect.every);
	const oldest = Math.max(0, Math.ceil((time - effect.life) / effect.every));
	for (let index = oldest; index <= newest; index++) {
		const age = time - index * effect.every;
		if (age < 0 || age >= effect.life) continue;
		const progress = age / effect.life;
		const side = effect.mirror && index % 2 === 1 ? -1 : 1;

		const startX = (effect.spread?.x ?? 0) * (noise(index, 0) - 0.5);
		const startY = (effect.spread?.y ?? 0) * (noise(index, 1) - 0.5);
		const sway = effect.sway
			? effect.sway.amount *
				Math.sin(age * effect.sway.speed + noise(index, 2) * 6.283)
			: 0;

		const [from, to] = effect.size;
		const size = effect.pop
			? from + (to - from) * Math.sin(Math.PI * progress)
			: from + (to - from) * (1 - (1 - progress) ** 2);
		const alpha = Math.min(
			1,
			progress / Math.max(1e-6, effect.fade.in),
			(1 - progress) / Math.max(1e-6, effect.fade.out),
		);

		particles.push({
			sprite: effect.sprite,
			anchorX: effect.anchor.x * side,
			anchorY: effect.anchor.y,
			anchorName:
				typeof effect.anchorName === "string" || !effect.anchorName
					? effect.anchorName
					: effect.anchorName[index % effect.anchorName.length],
			offsetX: (effect.offset?.x ?? 0) * side,
			offsetY: effect.offset?.y ?? 0,
			x: (startX + effect.velocity.x * age) * side + sway,
			y:
				startY +
				effect.velocity.y * age +
				0.5 * (effect.gravity ?? 0) * age * age,
			size,
			alpha: Math.max(0, alpha),
			rotation: (effect.spin ?? 0) * age * (noise(index, 3) < 0.5 ? -1 : 1),
		});
	}
	return particles;
}
