/**
 * Was auf der Bühne liegt, rein gerechnet: die Gegenstände des Orts, im Zimmer die Häufchen,
 * die Fundstücke und das Wandbrett. Die Bühne zeichnet sie (`src/scene/props.ts`); die Felder
 * der Spiele und Ereignisse bringen ihre eigenen mit.
 */
import type { PetState, StageId } from "../../core/types";
import type { PropPlacement } from "../../scene/stage";
import {
	FINDS,
	type Find,
	findSpot,
	isLate,
	SHELF,
	shelfHere,
	shelfSpot,
} from "./finds";
import { dishesOf } from "./meals";
import {
	ITEMS,
	type Item,
	type ItemName,
	itemsAt,
	PLACES,
	type PlaceName,
} from "./places";

/**
 * Plätze der Häufchen im Zimmer: Abstand von der Mitte und Reihe nach vorn, in
 * Szenen-Einheiten. Vorn am Boden links und rechts von Mochipo, außerhalb des Körpers (sonst
 * nähmen sie dem Streicheln einen Tipp weg), nicht auf der Turnmatte (x −0,3, weiter hinten),
 * nicht unter der Lampe (x 0,38) oder dem Ball (x −0,36) und nicht bei den Fundstücken ganz
 * vorn: Sonst trifft ein Tipp die Matte statt des Häufchens. Ihre Knöpfe stehen im Dokument
 * nach denen der Gegenstände und gehen deshalb vor, auch wenn der Ball dazurollt.
 */
export const POOP_SPOTS = [
	{ x: 0.22, row: 0.2 },
	{ x: -0.2, row: 0.22 },
	{ x: 0.16, row: 0.3 },
	{ x: -0.14, row: 0.31 },
] as const;

/** Das Gericht auf diesem Teller; `undefined`, wenn es kein Teller ist. Die zwei Gerichte wechseln. */
export function dishOn(name: ItemName, eaten: number): string | undefined {
	const [right, left] = dishesOf(eaten);
	if (name === "meal") return right;
	if (name === "meal-2") return left;
	return undefined;
}

/** Die Gegenstände des Orts mit ihrem Bild; die Lampe hat eines für Licht aus. */
export function itemProps(
	here: PlaceName,
	state: PetState,
	playing: boolean,
): PropPlacement[] {
	const placed: PropPlacement[] = [];
	for (const name of itemsAt(here, state, playing)) {
		const { prop, x, y }: Item = ITEMS[name];
		const dish = dishOn(name, state.style.meals);
		const sprite =
			dish !== undefined
				? dish
				: !state.lightOn && prop?.dark
					? prop.dark
					: prop?.sprite;
		if (prop && sprite) placed.push({ name, sprite, kind: prop.kind, x, z: y });
	}
	return placed;
}

/** Die Häufchen, nur an einem Ort mit Häufchen (dem Zimmer). */
export function poopProps(here: PlaceName, poops: number): PropPlacement[] {
	if (!PLACES[here].poops) return [];
	return POOP_SPOTS.slice(0, poops).map((spot, index) => ({
		name: `poop-${index}`,
		sprite: "poop",
		kind: "thing",
		x: spot.x,
		z: spot.row,
	}));
}

/**
 * Fundstücke im Zimmer: die frühen vorn am Boden, die späten auf dem Wandbrett, das ab der
 * Erwachsenenzeit an der Wand hängt. `reach`: halbe Breite der Bühne in Szenen-Einheiten.
 * Unbekannte Namen fallen heraus.
 */
export function findProps(
	finds: readonly string[],
	stage: StageId,
	reach: number,
): PropPlacement[] {
	const placed: PropPlacement[] = [];
	if (shelfHere(stage))
		placed.push({
			name: "shelf",
			sprite: "shelf",
			kind: "fixed",
			x: SHELF.x * reach,
			z: SHELF.z,
			h: SHELF.h,
		});
	for (const find of finds) {
		if (!(FINDS as readonly string[]).includes(find)) continue;
		if (isLate(find)) {
			placed.push({
				name: find,
				sprite: find,
				kind: "fixed",
				...shelfSpot(find, reach),
			});
			continue;
		}
		const spot = findSpot(find as Find, reach);
		placed.push({
			name: find,
			sprite: find,
			kind: "thing",
			x: spot.x,
			z: spot.z,
		});
	}
	return placed;
}
