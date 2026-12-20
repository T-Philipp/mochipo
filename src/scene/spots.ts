/**
 * Flecken auf dem Gelee: wo sie sitzen und welcher unter dem Finger oder dem Schwamm liegt.
 * Reine Daten und Funktionen, ohne Browser. Die Bühne zeichnet sie (`stage.ts`).
 *
 * Maße wie beim Körper: `x` in Körperbreiten von der Mitte, `y` in Körperhöhen vom Boden.
 */

/**
 * Plätze der Flecken und ihr Bild: erst Matsch, dann Gras, dann Krümel – unten an den Seiten,
 * weg vom Gesicht. `size` in Körperbreiten. Platzhalter.
 */
export const SPOTS = [
	{ sprite: "spot-mud", x: -0.3, y: 0.16, size: 0.24, angle: 0.3 },
	{ sprite: "spot-grass", x: 0.31, y: 0.22, size: 0.24, angle: -0.5 },
	{ sprite: "spot-crumbs", x: -0.02, y: 0.07, size: 0.2, angle: 0 },
] as const;

/**
 * Ein Tipp trifft einen Fleck, wenn er höchstens so weit neben seiner Mitte liegt (Anteil
 * seiner Größe): etwas mehr als der Fleck selbst, ein Kinderfinger zielt nicht genau.
 */
const TAP_REACH = 0.75;

/** Abstand eines Punkts zur Mitte eines Flecks, in Körperbreiten. `aspect`: Höhe durch Breite des Körpers. */
const distanceTo = (
	spot: (typeof SPOTS)[number],
	x: number,
	y: number,
	aspect: number,
) => Math.hypot(x - spot.x, (y - spot.y) * aspect);

/**
 * Der nächste belegte Fleck zu diesem Punkt, oder `undefined`, wenn keiner belegt ist.
 * `on`: welche Plätze belegt sind, in der Reihenfolge von `SPOTS`.
 */
export function nearestSpot(
	x: number,
	y: number,
	on: readonly boolean[],
	aspect: number,
): number | undefined {
	let nearest: number | undefined;
	let least = Number.POSITIVE_INFINITY;
	for (const [index, spot] of SPOTS.entries()) {
		if (!on[index]) continue;
		const distance = distanceTo(spot, x, y, aspect);
		if (distance < least) {
			least = distance;
			nearest = index;
		}
	}
	return nearest;
}

/**
 * Welcher belegte Fleck liegt unter dem Finger? `least`: So weit daneben (in Körperbreiten)
 * zählt ein Tipp mindestens noch – bei einem kleinen Mochipo sind die Flecken sonst kaum zu
 * treffen.
 */
export function spotAt(
	x: number,
	y: number,
	on: readonly boolean[],
	aspect: number,
	least = 0,
): number | undefined {
	const index = nearestSpot(x, y, on, aspect);
	const spot = index === undefined ? undefined : SPOTS[index];
	if (!spot) return undefined;
	const reach = Math.max(spot.size * TAP_REACH, least);
	return distanceTo(spot, x, y, aspect) <= reach ? index : undefined;
}

/**
 * Belegt die Plätze neu, wenn sich die Zahl der Flecken ändert. Weniger: zuerst geht der Fleck,
 * an dem gerade geschrubbt wird oder der angetippt wurde (`target`), sonst der letzte. Mehr:
 * die freien Plätze von vorn.
 */
export function placeSpots(
	on: readonly boolean[],
	count: number,
	target: number | undefined,
): boolean[] {
	const next = SPOTS.map((_, index) => on[index] ?? false);
	const wanted = Math.max(0, Math.min(SPOTS.length, Math.round(count) || 0));
	let have = next.filter(Boolean).length;
	let first = target;
	while (have > wanted) {
		const index =
			first !== undefined && next[first] ? first : next.lastIndexOf(true);
		next[index] = false;
		first = undefined;
		have--;
	}
	while (have < wanted) {
		next[next.indexOf(false)] = true;
		have++;
	}
	return next;
}
