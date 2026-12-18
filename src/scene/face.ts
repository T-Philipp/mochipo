/**
 * Gesicht im Ausdrucks-Baukasten (M0.6, seit M2.3 in der Szene): Augenzustände und der gezeichnete Mund.
 * Reine Funktionen, ohne Browser.
 */

/**
 * Augenzustände, die der Baukasten kennt. Welche Zeile im Bild zu welchem gehört, sagt `figur.json`.
 * Seit M3.17 (BT): `wet` groß-feucht (traurig, gerührt, Bettelblick), `squint` zusammengekniffen
 * (trotzig, angestrengt, Seife). „Halb zu“ ist kein Bild, sondern das Lid über `open` und `wet`.
 */
export const EYE_STATES = [
	"open",
	"happy",
	"closed",
	"spiral",
	"wet",
	"squint",
] as const;
export type EyeState = (typeof EYE_STATES)[number];

/** Form des Mundes. Zwischen zwei Formen lässt sich stufenlos überblenden. */
export interface MouthShape {
	/** Breite relativ zum Ruhemund. */
	readonly width: number;
	/** Krümmung: positiv lächelt, negativ schmollt. */
	readonly curve: number;
	/** Öffnung: 0 ist ein Strich, ab etwa 1 ein weit offener Mund. */
	readonly open: number;
	/** Welle im Strich, für mulmig oder verlegen. */
	readonly wave: number;
}

export const MOUTHS = {
	smile: { width: 1, curve: 0.5, open: 0, wave: 0 },
	grin: { width: 1.25, curve: 0.55, open: 0.75, wave: 0 },
	flat: { width: 0.8, curve: 0.04, open: 0, wave: 0 },
	frown: { width: 0.9, curve: -0.45, open: 0, wave: 0 },
	round: { width: 0.42, curve: 0, open: 1.5, wave: 0 },
	tiny: { width: 0.34, curve: 0.1, open: 0.5, wave: 0 },
	wavy: { width: 1.15, curve: -0.05, open: 0, wave: 1 },
} as const satisfies Record<string, MouthShape>;

export type MouthName = keyof typeof MOUTHS;

/** Nähert `from` um den Anteil `amount` (0..1) an `to` an. */
export function mixMouth(
	from: MouthShape,
	to: MouthShape,
	amount: number,
): MouthShape {
	const mix = (a: number, b: number) => a + (b - a) * amount;
	return {
		width: mix(from.width, to.width),
		curve: mix(from.curve, to.curve),
		open: mix(from.open, to.open),
		wave: mix(from.wave, to.wave),
	};
}

/** Lage des Ruhemundes im Bild der Ebenen. */
export interface MouthAnchor {
	readonly x: number;
	readonly y: number;
	readonly halfWidth: number;
}

export function mouthAnchorFromBox(box: readonly number[]): MouthAnchor {
	const [left = 0, bottom = 0, right = 1, top = 1] = box;
	return {
		x: (left + right) / 2,
		y: (bottom + top) / 2,
		halfWidth: (right - left) / 2,
	};
}

/**
 * Dreiecke des Mundes, schon an ihre Stelle in der verformten Figur gebracht: x und y je
 * Ecke. Zu Zunge und Lippenlinie gehört je Ecke ein Randwert für die Kantenglättung im
 * Shader: 0 in der Mitte der Fläche, 1 oder −1 an ihrem Rand. Das Innere braucht keinen –
 * seinen Rand deckt die Lippenlinie.
 */
export interface MouthGeometry {
	/** Dunkles Inneres des offenen Mundes. */
	readonly interior: number[];
	readonly tongue: number[];
	readonly tongueEdges: number[];
	/** Lippenlinie in Konturfarbe. */
	readonly outline: number[];
	readonly outlineEdges: number[];
}

/** Bringt einen Punkt der Ruheform an seine Stelle in der verformten Figur. */
export type Transform = (
	x: number,
	y: number,
	out: number[],
	offset: number,
) => void;

const SEGMENTS = 14;
const DISC = 8;
const smoothstep = (from: number, to: number, value: number) => {
	const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
	return t * t * (3 - 2 * t);
};

/** Ober- und Unterlippe als Punktlisten (x, y abwechselnd), in Bildkoordinaten der Ruheform. */
export function mouthCurves(
	shape: MouthShape,
	anchor: MouthAnchor,
): { upper: number[]; lower: number[] } {
	const half = anchor.halfWidth * shape.width;
	const upper: number[] = [];
	const lower: number[] = [];
	for (let i = 0; i <= SEGMENTS; i++) {
		const s = (i / SEGMENTS) * 2 - 1;
		const dome = 1 - s * s;
		// Mittellinie: Die Mitte hängt beim Lächeln durch, die Höhe der Mitte bleibt etwa gleich
		const middle =
			anchor.y +
			shape.curve * half * (0.5 - dome) +
			shape.wave * half * 0.2 * Math.sin(2.5 * Math.PI * s);
		const gap = shape.open * half * 0.62 * Math.sqrt(Math.max(0, dome));
		const x = anchor.x + s * half;
		upper.push(x, middle + gap * 0.45);
		lower.push(x, middle - gap);
	}
	return { upper, lower };
}

function pushTriangle(
	out: number[],
	ax: number,
	ay: number,
	bx: number,
	by: number,
	cx: number,
	cy: number,
) {
	out.push(ax, ay, bx, by, cx, cy);
}

/**
 * Linie mit runden Ecken und Enden: ein Viereck je Abschnitt, eine Scheibe je Punkt.
 * `edges` bekommt je Ecke den Randwert: 0 auf der Mittellinie, ±1 am Rand des Strichs.
 */
function stroke(
	points: readonly number[],
	radius: number,
	out: number[],
	edges: number[],
) {
	for (let i = 0; i + 1 < points.length; i += 2) {
		const x = points[i] ?? 0;
		const y = points[i + 1] ?? 0;
		for (let k = 0; k < DISC; k++) {
			const a = (k / DISC) * 2 * Math.PI;
			const b = ((k + 1) / DISC) * 2 * Math.PI;
			pushTriangle(
				out,
				x,
				y,
				x + Math.cos(a) * radius,
				y + Math.sin(a) * radius,
				x + Math.cos(b) * radius,
				y + Math.sin(b) * radius,
			);
			edges.push(0, 1, 1);
		}
		const nextX = points[i + 2];
		const nextY = points[i + 3];
		if (nextX === undefined || nextY === undefined) continue;
		const length = Math.hypot(nextX - x, nextY - y);
		if (length < 1e-9) continue;
		const nx = (-(nextY - y) / length) * radius;
		const ny = ((nextX - x) / length) * radius;
		pushTriangle(out, x + nx, y + ny, x - nx, y - ny, nextX + nx, nextY + ny);
		edges.push(1, -1, 1);
		pushTriangle(
			out,
			x - nx,
			y - ny,
			nextX - nx,
			nextY - ny,
			nextX + nx,
			nextY + ny,
		);
		edges.push(-1, -1, 1);
	}
}

/** Eine Linie als Dreiecke samt Randwerten, etwa der Lidstrich (M3.17). */
export function buildStroke(
	points: readonly number[],
	thickness: number,
): { readonly triangles: number[]; readonly edges: number[] } {
	const triangles: number[] = [];
	const edges: number[] = [];
	stroke(points, thickness / 2, triangles, edges);
	return { triangles, edges };
}

/**
 * Baut den Mund als Dreiecke. `thickness` ist die Strichstärke in Bildkoordinaten,
 * `transform` verformt jeden Punkt mit dem Körper.
 */
export function buildMouth(
	shape: MouthShape,
	anchor: MouthAnchor,
	thickness: number,
	transform: Transform,
): MouthGeometry {
	const rest = mouthCurves(shape, anchor);
	const upper: number[] = [];
	const lower: number[] = [];
	for (let i = 0; i < rest.upper.length; i += 2) {
		transform(rest.upper[i] ?? 0, rest.upper[i + 1] ?? 0, upper, i);
		transform(rest.lower[i] ?? 0, rest.lower[i + 1] ?? 0, lower, i);
	}

	const interior: number[] = [];
	const tongue: number[] = [];
	const tongueEdges: number[] = [];
	const outline: number[] = [];
	const outlineEdges: number[] = [];
	const isOpen = shape.open > 0.02;

	if (isOpen) {
		for (let i = 0; i + 3 < upper.length; i += 2) {
			const [ux = 0, uy = 0, ux2 = 0, uy2 = 0] = upper.slice(i, i + 4);
			const [lx = 0, ly = 0, lx2 = 0, ly2 = 0] = lower.slice(i, i + 4);
			pushTriangle(interior, ux, uy, lx, ly, ux2, uy2);
			pushTriangle(interior, lx, ly, lx2, ly2, ux2, uy2);
		}

		// Zunge: wächst mit der Öffnung, liegt unten im Mund
		const grow = smoothstep(0.3, 0.7, shape.open);
		if (grow > 0) {
			const half = anchor.halfWidth * shape.width;
			const gap = shape.open * half * 0.62;
			const centerY =
				anchor.y - shape.curve * half * 0.5 - gap + gap * 0.42 * grow;
			const center: number[] = [];
			transform(anchor.x, centerY, center, 0);
			const rim: number[] = [];
			for (let k = 0; k <= 12; k++) {
				const a = (k / 12) * 2 * Math.PI;
				transform(
					anchor.x + Math.cos(a) * half * 0.42 * grow,
					centerY + Math.sin(a) * gap * 0.36 * grow,
					rim,
					k * 2,
				);
			}
			for (let k = 0; k < 12; k++) {
				pushTriangle(
					tongue,
					center[0] ?? 0,
					center[1] ?? 0,
					rim[k * 2] ?? 0,
					rim[k * 2 + 1] ?? 0,
					rim[k * 2 + 2] ?? 0,
					rim[k * 2 + 3] ?? 0,
				);
				tongueEdges.push(0, 1, 1);
			}
		}
	}

	// Lippenlinie: offen als geschlossener Ring, sonst nur die Mittellinie
	const radius = thickness / 2;
	stroke(upper, radius, outline, outlineEdges);
	if (isOpen) stroke(lower, radius, outline, outlineEdges);

	return { interior, tongue, tongueEdges, outline, outlineEdges };
}
