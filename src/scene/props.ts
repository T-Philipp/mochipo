/**
 * Gegenstände auf der Bühne (M2.4, Philipp 2026-12-17): Schale, Snack, Medizin, Schwamm,
 * Bälle und Häufchen fallen, prallen auf, rollen und werfen einen Schatten. Rein: keine
 * Zeichnung, kein Dokument, keine Uhr – die Bühne ruft `stepProp` je Bild.
 *
 * Maß ist die Welt der Figur: 1 = so breit wie das Bild einer Figur in Originalgröße
 * (Blender: 2,9 m; Mochipo ist rund 0,43 breit). `x` von der Mitte der Szene nach rechts,
 * `z` vom Boden unter Mochipo nach vorn (im Bild nach unten), `h` die Höhe über dem Boden.
 * Gezeichnet wird ein Gegenstand bei (`x`, `h − z`).
 *
 * Blüten (M2.6, Minispiel „Blüten fangen“) fallen nicht, sie trudeln: langsam, pendelnd,
 * ohne Schwerkraft. Berühren sie die Kuppel, sind sie gefangen; am Boden sind sie verloren.
 * Beides meldet `stepProp`, danach verschwindet die Blüte. Seifenblasen (M2.15 a3) steigen
 * ebenso schaukelnd auf; oben entwischen sie.
 *
 * Mochipo selbst ist für Bälle eine Kuppel: die obere Hälfte einer Ellipse, die auf dem
 * Boden steht. Dass ein Ball weiter vorn liegt (`z`), zählt beim Zusammenstoß nicht – so
 * trifft ein rollender Ball, statt vorbeizurollen.
 */
import { type Spring, stepSpring } from "./deform";

/** Ein Gegenstand in einem der Bilder der Gegenstände (`gegenstaende.json` aus Blender). */
export interface PropSprite {
	readonly id: string;
	/** In welchem Bild er liegt (`PropSheet.id`) und in welchem Feld, zeilenweise ab 0. */
	readonly sheet: string;
	readonly cell: number;
	/** Kantenlänge des quadratischen Bildes in der Welt. */
	readonly size: number;
	/** Standpunkt im Bild (Mitte der Standfläche, bei Bällen die Mitte), 0..1, Ursprung unten links. */
	readonly anchor: readonly [number, number];
	/** Was der Gegenstand im Bild einnimmt: links, unten, rechts, oben, 0..1. */
	readonly box: readonly [number, number, number, number];
	/** Nur Bälle: Radius in der Welt. */
	readonly radius?: number | undefined;
	/**
	 * In echter Größe zeigen, nicht vergrößert wie die übrigen Gegenstände (Schalenhälften,
	 * die genau zum Ei passen müssen).
	 */
	readonly trueSize?: boolean | undefined;
	/** Höhe über dem Boden, auf der das Teil im Ganzen sitzt (obere Schalenhälfte). */
	readonly seat?: number | undefined;
}

/**
 * Ein Bild der Gegenstände (seit M3.21 vier nach Anlass, CM4): `basic` ist immer da, die
 * übrigen kommen erst in den Grafikspeicher, wenn etwas darauf gezeigt wird.
 */
export interface PropSheet {
	readonly id: string;
	readonly image: string;
	readonly rows: number;
}

/** Das Bild, das immer gebraucht wird. */
export const BASIC_SHEET = "basic";

/**
 * Kleine Bilder einiger Gegenstände für die Oberfläche (M3.21, CM1): Gedankenblasen, Wünsche
 * und Zähler. Ein eigenes Bild mit 160 px je Feld, zeilenweise in der Reihenfolge von `ids`.
 */
export interface PropSymbols {
	readonly image: string;
	readonly columns: number;
	readonly rows: number;
	readonly ids: readonly string[];
}

export interface PropAtlas {
	readonly columns: number;
	readonly sheets: readonly PropSheet[];
	readonly symbols?: PropSymbols | undefined;
	readonly sprites: readonly PropSprite[];
}

/** Liest die Symbole aus `gegenstaende.json`; fehlen sie oder sind kaputt, `undefined`. */
export function parseSymbols(input: unknown): PropSymbols | undefined {
	if (typeof input !== "object" || input === null) return undefined;
	const { image, columns, rows, ids } = input as Record<string, unknown>;
	if (
		typeof image !== "string" ||
		!isNumber(columns) ||
		!isNumber(rows) ||
		columns < 1 ||
		!Array.isArray(ids) ||
		!ids.every((id) => typeof id === "string") ||
		ids.length > columns * rows
	)
		return undefined;
	return { image, columns, rows, ids: ids as string[] };
}

/** Ausschnitt eines Symbols als CSS-Hintergrund: Größe und Lage in Prozent, oder `undefined`. */
export function symbolBackground(
	symbols: PropSymbols,
	id: string,
): { readonly size: string; readonly position: string } | undefined {
	const cell = symbols.ids.indexOf(id);
	if (cell < 0) return undefined;
	const column = cell % symbols.columns;
	const row = Math.floor(cell / symbols.columns);
	// Bei `background-position` in Prozent liegt 0 % am Anfang und 100 % am Ende
	const at = (index: number, count: number) =>
		count > 1 ? `${(index / (count - 1)) * 100}%` : "0%";
	return {
		size: `${symbols.columns * 100}% ${symbols.rows * 100}%`,
		position: `${at(column, symbols.columns)} ${at(row, symbols.rows)}`,
	};
}

const isNumber = (value: unknown): value is number =>
	typeof value === "number" && Number.isFinite(value);
const numbers = (value: unknown, length: number): number[] | undefined =>
	Array.isArray(value) && value.length === length && value.every(isNumber)
		? (value as number[])
		: undefined;

/** Liest `gegenstaende.json`; unbekannte Felder stören nicht, kaputte Bilder fallen weg. */
export function parseProps(input: unknown): PropAtlas {
	if (typeof input !== "object" || input === null)
		throw new Error("Gegenstände: keine Beschreibung");
	const raw = input as Record<string, unknown>;
	if (raw.version !== 2) throw new Error("Gegenstände: unbekannte Version");
	const { columns } = raw;
	if (!isNumber(columns) || columns < 1)
		throw new Error("Gegenstände: Raster fehlt");
	const sheets: PropSheet[] = [];
	for (const entry of Array.isArray(raw.sheets) ? raw.sheets : []) {
		if (typeof entry !== "object" || entry === null) continue;
		const { id, image, rows } = entry as Record<string, unknown>;
		if (typeof id !== "string" || typeof image !== "string" || !isNumber(rows))
			continue;
		sheets.push({ id, image, rows });
	}
	if (sheets.length === 0) throw new Error("Gegenstände: Bilder fehlen");
	const rowsOf = new Map(sheets.map((sheet) => [sheet.id, sheet.rows]));
	const sprites: PropSprite[] = [];
	for (const entry of Array.isArray(raw.sprites) ? raw.sprites : []) {
		if (typeof entry !== "object" || entry === null) continue;
		const sprite = entry as Record<string, unknown>;
		const anchor = numbers(sprite.anchor, 2);
		const box = numbers(sprite.box, 4);
		const rows =
			typeof sprite.sheet === "string" ? rowsOf.get(sprite.sheet) : undefined;
		if (
			typeof sprite.id !== "string" ||
			rows === undefined ||
			!isNumber(sprite.cell) ||
			sprite.cell < 0 ||
			sprite.cell >= rows * columns ||
			!isNumber(sprite.size) ||
			!anchor ||
			!box
		)
			continue;
		sprites.push({
			id: sprite.id,
			sheet: sprite.sheet as string,
			cell: sprite.cell,
			size: sprite.size,
			anchor: anchor as [number, number],
			box: box as [number, number, number, number],
			radius: isNumber(sprite.radius) ? sprite.radius : undefined,
			trueSize: sprite.trueSize === true ? true : undefined,
			seat: isNumber(sprite.seat) ? sprite.seat : undefined,
		});
	}
	return { columns, sheets, symbols: parseSymbols(raw.symbols), sprites };
}

/** Bildausschnitt eines Felds im Raster eines Bilds: links, unten, rechts, oben (Ursprung unten links). */
export function spriteUvs(
	atlas: { readonly columns: number; readonly rows: number },
	index: number,
): [number, number, number, number] {
	const column = index % atlas.columns;
	const row = Math.floor(index / atlas.columns);
	return [
		column / atlas.columns,
		1 - (row + 1) / atlas.rows,
		(column + 1) / atlas.columns,
		1 - row / atlas.rows,
	];
}

/** Wie sich ein Gegenstand bewegt (Platzhalter, nach Gefühl). */
export interface Material {
	/** Anteil der Geschwindigkeit, der beim Aufprall zurückkommt. */
	readonly bounce: number;
	/** Bremsen am Boden je Sekunde (Rollen bei Bällen, Rutschen bei allem anderen). */
	readonly friction: number;
	/** Wie weit der Gegenstand beim Aufprall staucht. */
	readonly squash: number;
}

export const MATERIALS = {
	ball: { bounce: 0.62, friction: 0.7, squash: 0.35 },
	thing: { bounce: 0.22, friction: 9, squash: 0.25 },
	petal: { bounce: 0, friction: 20, squash: 0 },
	/** Seifenblase (M2.15 a3): steigt schaukelnd auf, berührt nichts. */
	bubble: { bounce: 0, friction: 0, squash: 0 },
	/**
	 * Vogel, Schmetterling (M2.17): schwebt ohne Schwerkraft an seinem Platz und fliegt auf
	 * Anweisung (`glideTo`) im Bogen an einen anderen.
	 */
	flyer: { bounce: 0, friction: 0, squash: 0 },
	/** Hängt fest an seinem Platz in der Höhe (M3.23): das Wandbrett und was darauf steht. */
	fixed: { bounce: 0, friction: 0, squash: 0 },
} as const satisfies Record<string, Material>;

export type PropKind = keyof typeof MATERIALS;

export const PHYSICS = {
	/** Erdanziehung in Welt je Sekunde². Mochipo-Welt: etwas kräftiger als echt, damit es knackig wirkt. */
	gravity: 5.2,
	/** Schnellster Wurf, Welt je Sekunde. */
	maxSpeed: 5,
	/** Wie straff ein gehaltener Gegenstand dem Finger folgt (je Sekunde). */
	follow: 28,
	/** Darunter gilt ein Aufprall als Liegenbleiben. */
	restSpeed: 0.12,
	/** Darunter ist ein Aufprall nicht zu hören (Platzhalter). */
	thudSpeed: 0.4,
	/** So lange schrumpft ein gegessener Gegenstand in den Mund. */
	consumeSeconds: 0.18,
	/** So lange, bis Nachschub erscheint. */
	respawnSeconds: 0.7,
	/** Blüten: Sinken in Welt je Sekunde (ohne Angabe der Bühne), Pendeln zur Seite (Welt) und wie oft je Sekunde. */
	petalFall: 0.55,
	petalSway: 0.1,
	petalSwayHz: 0.55,
	/** Blüten: Radius für das Fangen, in der Welt. */
	petalRadius: 0.035,
	/** Seifenblasen: wie weit und wie oft sie zur Seite schaukeln. */
	bubbleSway: 0.06,
	bubbleSwayHz: 0.7,
	/** Fliegende (M2.17): Bogen nach oben unterwegs, Flattern unterwegs, Wippen am Platz (Welt). */
	flyerArc: 0.08,
	flyerFlutter: 0.012,
	flyerBob: 0.004,
} as const;

/** Mochipo für Zusammenstöße: obere Hälfte einer Ellipse auf dem Boden. */
export interface Dome {
	readonly x: number;
	readonly halfWidth: number;
	readonly height: number;
}

export interface World {
	/** Ränder der Szene in der Welt, links und rechts. */
	readonly left: number;
	readonly right: number;
	readonly dome?: Dome | undefined;
}

export interface Prop {
	readonly kind: PropKind;
	homeX: number;
	homeZ: number;
	x: number;
	z: number;
	h: number;
	vx: number;
	vh: number;
	/** Drehung im Bild (Bogenmaß, gegen den Uhrzeiger). Bälle rollen, Dinge neigen sich. */
	angle: number;
	spin: number;
	readonly squash: Spring;
	/** Größe beim Erscheinen und Verschwinden, 0 bis 1 (mit Überschwingen). */
	readonly shown: Spring;
	/** Wohin der Finger den Gegenstand zieht (`x`, `h`); solange gesetzt, fällt nichts. */
	grip: { x: number; h: number } | undefined;
	/** Fliegt auf ein Ziel zu (Antippen): dann kein Zusammenstoß mit dem Boden, bis es ankommt. */
	flight: { until: number } | undefined;
	/** Wird gegessen: schrumpft zu diesem Punkt (`x`, Bildhöhe) und kommt später wieder. */
	consumed: { x: number; y: number; age: number } | undefined;
	/** Wird weggeräumt: schrumpft und verschwindet. */
	leaving: boolean;
	/** Ruht am Boden. */
	resting: boolean;
	/** Blüten: Sekunden seit dem Erscheinen, für das Pendeln. */
	age: number;
	/** Blüten: Sinken in Welt je Sekunde; Seifenblasen: Steigen (negativ). */
	sink: number;
	/** Seifenblasen: In dieser Höhe sind sie oben entwischt. */
	top: number;
	/**
	 * Lag beim Loslassen in Mochipo (vor ihm abgelegt): fällt einfach auf den Boden davor und
	 * stößt erst wieder an, wenn er draußen ist. Sonst würde er herausgeschleudert (M2.17).
	 */
	passing: boolean;
	/** Fliegende (M2.17): Höhe des Platzes, an dem sie schweben. */
	perch: number;
	/** Fliegende: unterwegs von einem Platz zum anderen. */
	glide:
		| {
				readonly fromX: number;
				readonly fromH: number;
				readonly toX: number;
				readonly toH: number;
				readonly seconds: number;
				t: number;
		  }
		| undefined;
}

/**
 * Klingt dieser Aufprall (M4.1)? Ein liegender oder rollender Ball meldet bei langen Bildern in
 * jedem Bild ein Aufkommen, weil ihm die Schwerkraft je Bild mehr Tempo gibt, als das
 * Liegenbleiben erlaubt (ab rund 23 ms). Zu hören ist deshalb nur, was deutlich schneller ist als
 * dieser Zuwachs und als ein kleiner Hüpfer.
 */
export function thuds(speed: number, seconds: number): boolean {
	return speed > Math.max(PHYSICS.thudSpeed, PHYSICS.gravity * seconds * 2);
}

export type PropEvent =
	| { readonly kind: "landed"; readonly speed: number }
	| {
			readonly kind: "hit";
			readonly speed: number;
			readonly x: number;
			readonly y: number;
	  }
	| { readonly kind: "arrived" }
	/**
	 * Eine Blüte hat Mochipo berührt (gefangen) oder den Boden (verloren); eine Seifenblase
	 * ist oben entwischt (auch `missed`).
	 */
	| { readonly kind: "caught" }
	| { readonly kind: "missed" }
	| { readonly kind: "respawned" }
	| { readonly kind: "gone" };

/** `h`: Höhe beim Erscheinen; eine Blüte beginnt oben am Himmel. */
export function createProp(kind: PropKind, x: number, z: number, h = 0): Prop {
	return {
		kind,
		homeX: x,
		homeZ: z,
		x,
		z,
		h,
		vx: 0,
		vh: 0,
		angle: 0,
		spin: 0,
		squash: { value: 1, velocity: 0 },
		shown: { value: 0, velocity: 0 },
		grip: undefined,
		flight: undefined,
		consumed: undefined,
		leaving: false,
		resting: h <= 0,
		age: 0,
		sink: PHYSICS.petalFall,
		top: Number.POSITIVE_INFINITY,
		perch: h,
		glide: undefined,
		passing: false,
	};
}

/** Hat die Feder ihr Ziel 1 erreicht und schwingt nicht mehr sichtbar? */
const settled = (spring: Spring) =>
	Math.abs(spring.value - 1) < 0.01 && Math.abs(spring.velocity) < 0.05;

/**
 * Bewegt sich der Gegenstand so, dass er jedes Bild des Bildschirms braucht (`pace.ts`)? Alles
 * außer dem, was ruhig an seinem Platz liegt, hängt oder sitzt – ein Vogel am Platz wippt nur
 * sacht.
 */
export function isMoving(prop: Prop): boolean {
	if (prop.grip || prop.glide || prop.consumed || prop.leaving) return true;
	if (!settled(prop.shown) || !settled(prop.squash)) return true;
	if (prop.kind === "flyer" || prop.kind === "fixed") return false;
	return !prop.resting;
}

/** Steckt ein Ball gerade in Mochipo (der Kuppel samt seinem Radius)? */
export function insideDome(prop: Prop, radius: number, dome: Dome): boolean {
	const nx = (prop.x - dome.x) / (dome.halfWidth + radius);
	const ny = Math.max(0, prop.h + radius) / (dome.height + radius);
	return Math.hypot(nx, ny) < 1;
}

/**
 * Vor Mochipo abgelegt? Der Ball steckt in der Kuppel, aber mit der Mitte in ihrer unteren
 * Hälfte: Er liegt dann vor Mochipo am Boden. Wer ihn auf den Kopf fallen lässt, soll ihn
 * dagegen abprallen sehen.
 */
export const putDownBefore = (
	prop: Prop,
	radius: number,
	dome: Dome,
): boolean =>
	insideDome(prop, radius, dome) && prop.h + radius < dome.height / 2;

/** Ein Fliegender macht sich auf den Weg zu (`x`, `h`) und braucht dafür `seconds`. */
export function glideTo(
	prop: Prop,
	target: { x: number; h: number },
	seconds: number,
): void {
	prop.glide = {
		fromX: prop.x,
		fromH: prop.h,
		toX: target.x,
		toH: target.h,
		seconds: Math.max(0.1, seconds),
		t: 0,
	};
}

/** Mitte eines Balls über dem Boden; Dinge zählen ab der Standfläche. */
const lift = (sprite: Pick<PropSprite, "radius">) => sprite.radius ?? 0;

/**
 * Wirft einen Gegenstand so, dass er nach `seconds` den Punkt (`x`, Bildhöhe `y`) erreicht –
 * im Bogen, mit derselben Schwerkraft wie sonst.
 */
export function launch(
	prop: Prop,
	sprite: Pick<PropSprite, "radius">,
	target: { x: number; y: number },
	seconds: number,
): void {
	const t = Math.max(0.1, seconds);
	// Gezielt wird mit der Mitte des Gegenstands; gezeichnet bei h − z
	const fromY = prop.h - prop.z + lift(sprite);
	prop.grip = undefined;
	prop.vx = (target.x - prop.x) / t;
	prop.vh = (target.y - fromY) / t + 0.5 * PHYSICS.gravity * t;
	prop.flight = { until: t };
	prop.resting = false;
	if (prop.kind === "ball") prop.spin = -prop.vx / (sprite.radius ?? 0.05);
}

/** Ein Stups am Boden (Ball im Zimmer). */
export function nudge(prop: Prop, direction: number): void {
	prop.vx += Math.sign(direction || 1) * 1.1;
	prop.vh += 0.9;
	prop.resting = false;
}

/** Ein Schritt der Bewegung. Gibt zurück, was dabei passiert ist. */
export function stepProp(
	prop: Prop,
	sprite: Pick<PropSprite, "radius" | "size" | "box">,
	world: World,
	seconds: number,
): PropEvent[] {
	const events: PropEvent[] = [];
	const material: Material = MATERIALS[prop.kind];

	// Erscheinen, Schrumpfen, Wegräumen
	if (prop.consumed) {
		const consumed = prop.consumed;
		consumed.age += seconds;
		const t = Math.min(1, consumed.age / PHYSICS.consumeSeconds);
		prop.x += (consumed.x - prop.x) * Math.min(1, t * 1.5);
		const y = prop.h - prop.z;
		prop.h += (consumed.y - y) * Math.min(1, t * 1.5);
		prop.shown.value = Math.max(0, 1 - t);
		prop.shown.velocity = 0;
		if (consumed.age >= PHYSICS.consumeSeconds + PHYSICS.respawnSeconds) {
			// Nachschub steht wieder an seinem Platz und ploppt auf
			Object.assign(prop, {
				x: prop.homeX,
				z: prop.homeZ,
				h: 0,
				vx: 0,
				vh: 0,
				angle: 0,
				spin: 0,
				consumed: undefined,
				flight: undefined,
				resting: true,
			});
			prop.shown.value = 0;
			events.push({ kind: "respawned" });
		}
		return events;
	}
	stepSpring(prop.shown, prop.leaving ? 0 : 1, 260, 14, seconds);
	if (prop.leaving && prop.shown.value < 0.03) {
		events.push({ kind: "gone" });
		return events;
	}
	stepSpring(prop.squash, 1, 420, 13, seconds);

	if (prop.grip) {
		// Gehalten: folgt dem Finger straff; die Geschwindigkeit bleibt für den Wurf
		const follow = 1 - Math.exp(-PHYSICS.follow * seconds);
		const nextX = prop.x + (prop.grip.x - prop.x) * follow;
		const nextH = Math.max(0, prop.h + (prop.grip.h - prop.h) * follow);
		if (seconds > 0) {
			const blend = 1 - Math.exp(-20 * seconds);
			prop.vx += ((nextX - prop.x) / seconds - prop.vx) * blend;
			prop.vh += ((nextH - prop.h) / seconds - prop.vh) * blend;
		}
		prop.x = nextX;
		prop.h = nextH;
		prop.resting = false;
		prop.flight = undefined;
		if (prop.kind === "thing") {
			// Neigt sich in die Bewegung, wie etwas, das man am Rand hält
			const target = Math.max(-0.45, Math.min(0.45, -prop.vx * 0.12));
			prop.angle += (target - prop.angle) * (1 - Math.exp(-10 * seconds));
		} else prop.angle += prop.spin * seconds;
		return events;
	}

	if (prop.kind === "fixed") {
		prop.x = prop.homeX;
		prop.h = prop.perch;
		return events;
	}
	if (prop.kind === "bubble") return float(prop, world, seconds, events);
	if (prop.kind === "flyer") return hover(prop, seconds, events);

	if (prop.resting) {
		prop.angle *= Math.exp(-8 * seconds);
		return events;
	}

	if (prop.kind === "petal") return trundle(prop, world, seconds, events);

	// Fliegen und Fallen
	const speed = Math.hypot(prop.vx, prop.vh);
	if (speed > PHYSICS.maxSpeed) {
		prop.vx *= PHYSICS.maxSpeed / speed;
		prop.vh *= PHYSICS.maxSpeed / speed;
	}
	prop.vh -= PHYSICS.gravity * seconds;
	prop.x += prop.vx * seconds;
	prop.h += prop.vh * seconds;
	if (prop.flight) {
		prop.flight.until -= seconds;
		if (prop.flight.until <= 0) {
			prop.flight = undefined;
			events.push({ kind: "arrived" });
		}
	}

	// Ränder der Szene
	const [left, , right] = sprite.box;
	const halfWidth = ((right - left) * sprite.size) / 2;
	if (prop.x < world.left + halfWidth && prop.vx < 0) {
		prop.x = world.left + halfWidth;
		prop.vx = -prop.vx * material.bounce;
		prop.spin = -prop.spin;
	} else if (prop.x > world.right - halfWidth && prop.vx > 0) {
		prop.x = world.right - halfWidth;
		prop.vx = -prop.vx * material.bounce;
		prop.spin = -prop.spin;
	}

	// Bälle stoßen an Mochipo; ein vor ihm abgelegter rollt erst einmal hinaus
	if (prop.kind === "ball" && world.dome && sprite.radius) {
		if (prop.passing)
			prop.passing = insideDome(prop, sprite.radius, world.dome);
		else {
			const hit = bounceOffDome(
				prop,
				sprite.radius,
				world.dome,
				material.bounce,
			);
			if (hit) events.push(hit);
		}
	}

	// Boden
	if (prop.h <= 0 && !prop.flight) {
		prop.h = 0;
		const impact = -prop.vh;
		if (impact > PHYSICS.restSpeed) {
			events.push({ kind: "landed", speed: impact });
			prop.squash.velocity -= Math.min(6, impact * 3.5) * material.squash * 4;
			prop.vh = impact * material.bounce;
			if (prop.vh < PHYSICS.restSpeed * 2) prop.vh = 0;
		} else prop.vh = 0;
		prop.vx *= Math.exp(-material.friction * seconds);
		if (prop.kind === "ball") {
			// Rollen: Ein Ball dreht sich so weit, wie er rollt (im Uhrzeigersinn nach rechts)
			prop.spin = -prop.vx / (sprite.radius ?? 0.05);
		} else {
			prop.spin = 0;
			prop.angle *= Math.exp(-10 * seconds);
		}
		if (prop.vh === 0 && Math.abs(prop.vx) < 0.02) {
			prop.vx = 0;
			prop.spin = 0;
			prop.resting = true;
		}
	}
	prop.angle += prop.spin * seconds;
	return events;
}

/**
 * Ein Fliegender: unterwegs im Bogen, leicht flatternd, in die Flugrichtung geneigt; am
 * Platz wippt er sacht. Angekommen meldet er `arrived`.
 */
function hover(prop: Prop, seconds: number, events: PropEvent[]): PropEvent[] {
	prop.age += seconds;
	const glide = prop.glide;
	if (glide) {
		glide.t += seconds;
		const p = Math.min(1, glide.t / glide.seconds);
		const eased = 0.5 - 0.5 * Math.cos(Math.PI * p);
		const arc = Math.sin(Math.PI * p) * PHYSICS.flyerArc;
		prop.x = glide.fromX + (glide.toX - glide.fromX) * eased;
		prop.h =
			glide.fromH +
			(glide.toH - glide.fromH) * eased +
			arc +
			Math.sin(prop.age * 9) * PHYSICS.flyerFlutter * Math.sin(Math.PI * p);
		const lean = Math.max(-0.3, Math.min(0.3, (glide.fromX - glide.toX) * 0.6));
		prop.angle +=
			(lean * Math.sin(Math.PI * p) - prop.angle) *
			(1 - Math.exp(-8 * seconds));
		if (p >= 1) {
			prop.glide = undefined;
			prop.homeX = glide.toX;
			prop.perch = glide.toH;
			events.push({ kind: "arrived" });
		}
		return events;
	}
	prop.angle *= Math.exp(-6 * seconds);
	prop.x = prop.homeX;
	prop.h = prop.perch + Math.sin(prop.age * 2.4) * PHYSICS.flyerBob;
	return events;
}

/** Eine Blüte trudelt: sinkt gleichmäßig, pendelt zur Seite, wird gefangen oder landet. */
function trundle(
	prop: Prop,
	world: World,
	seconds: number,
	events: PropEvent[],
): PropEvent[] {
	if (prop.leaving) return events;
	prop.age += seconds;
	const swing = Math.sin(prop.age * PHYSICS.petalSwayHz * 2 * Math.PI);
	prop.h = Math.max(0, prop.h - prop.sink * seconds);
	prop.x = Math.min(
		world.right - PHYSICS.petalRadius,
		Math.max(
			world.left + PHYSICS.petalRadius,
			prop.homeX + swing * PHYSICS.petalSway,
		),
	);
	prop.angle = swing * 0.6;
	const { dome } = world;
	if (dome) {
		const r = PHYSICS.petalRadius;
		const nx = (prop.x - dome.x) / (dome.halfWidth + r);
		const ny = prop.h / (dome.height + r);
		if (nx * nx + ny * ny < 1) {
			prop.leaving = true;
			events.push({ kind: "caught" });
			return events;
		}
	}
	if (prop.h <= 0) {
		prop.leaving = true;
		prop.resting = true;
		events.push({ kind: "missed" });
	}
	return events;
}

/**
 * Eine Seifenblase steigt schaukelnd auf (M2.15 a3). Oben entwischt sie (`missed`); wer
 * sie vorher antippt, lässt sie platzen – das nimmt das Spiel aus der Liste.
 */
function float(
	prop: Prop,
	world: World,
	seconds: number,
	events: PropEvent[],
): PropEvent[] {
	if (prop.leaving) return events;
	prop.age += seconds;
	const swing = Math.sin(prop.age * PHYSICS.bubbleSwayHz * 2 * Math.PI);
	prop.h -= prop.sink * seconds;
	prop.resting = false;
	prop.x = Math.min(
		world.right - PHYSICS.petalRadius,
		Math.max(
			world.left + PHYSICS.petalRadius,
			prop.homeX + swing * PHYSICS.bubbleSway,
		),
	);
	prop.angle = swing * 0.2;
	if (prop.h >= prop.top) {
		prop.leaving = true;
		events.push({ kind: "missed" });
	}
	return events;
}

/** Stößt einen Ball von der Kuppel ab; gibt den Treffer zurück, wenn er spürbar war. */
function bounceOffDome(
	prop: Prop,
	radius: number,
	dome: Dome,
	bounce: number,
): PropEvent | undefined {
	const cx = prop.x;
	const cy = prop.h + radius;
	const rx = dome.halfWidth + radius;
	const ry = dome.height + radius;
	const nx = (cx - dome.x) / rx;
	const ny = Math.max(0, cy) / ry;
	const distance = Math.hypot(nx, ny);
	if (distance >= 1 || distance === 0) return undefined;
	// Hinaus auf den Rand, Richtung der Ellipse an dieser Stelle
	prop.x = dome.x + (nx / distance) * rx;
	prop.h = Math.max(0, (ny / distance) * ry - radius);
	let normalX = nx / rx;
	let normalY = ny / ry;
	const length = Math.hypot(normalX, normalY);
	normalX /= length;
	normalY /= length;
	const along = prop.vx * normalX + prop.vh * normalY;
	if (along >= 0) return undefined;
	prop.vx -= (1 + bounce) * along * normalX;
	prop.vh -= (1 + bounce) * along * normalY;
	prop.spin = -prop.vx / radius;
	prop.flight = undefined;
	prop.resting = false;
	if (-along < 0.25) return undefined;
	return {
		kind: "hit",
		speed: -along,
		x: dome.x + (nx / distance) * dome.halfWidth,
		y: (ny / distance) * dome.height,
	};
}
