/**
 * Umrechnungen der Bühne zwischen drei Maßen. Reine Funktionen, ohne Browser.
 *
 * - Fenster: Pixel wie `clientX` und `clientY` (`ScreenPoint`).
 * - Welt: das Maß der Gegenstände (`props.ts`). 1 = Bildbreite einer Figur in Originalgröße,
 *   Ursprung am Boden in der Mitte der Bühne, y nach oben.
 * - Figur: Bildkoordinaten der gezeigten Figur (0..1, Ursprung unten links), in denen sie
 *   verformt und gezeichnet wird. Sie steht um `standX` (Welt) zur Seite versetzt und ist um
 *   `scale` vergrößert.
 *
 * Die Szenen-Einheit der Oberfläche (`--unit` in CSS) ist um `FIGURE_SCALE` größer als die Welt.
 */
import { clamp } from "../core/math";
import { FIGURE_PER_HEIGHT, FIGURE_SCALE, GROUND } from "./layout";
import type { Dome } from "./props";
import type { ScreenPoint } from "./stage-api";

/** Die Zeichenfläche im Fenster, in Pixeln (`getBoundingClientRect()` passt). */
export interface Area {
	readonly left: number;
	readonly top: number;
	readonly width: number;
	readonly height: number;
}

/** Wo die gezeigte Figur steht. */
export interface Placement {
	/** Vergrößerung der Figur (`Look.scale`). */
	readonly scale: number;
	/** Versatz zur Seite, in der Welt. */
	readonly standX: number;
	/** Boden im Bild der Figur (`Rig.groundY`). */
	readonly groundY: number;
}

/** Ein Punkt in der Welt oder im Bild der Figur. */
export interface Vec {
	readonly x: number;
	readonly y: number;
}

/** So weit über dem oberen Rand der Bühne erscheint, was vom Himmel fällt (Welt). */
const SKY_MARGIN = 0.15;

/** Bildbreite einer Figur in Originalgröße, in Pixeln: eine Welt-Einheit. */
export const figureSize = (width: number, height: number) =>
	Math.min(width, height * FIGURE_PER_HEIGHT) * FIGURE_SCALE;

/** Fenster → Bild der Figur. */
export function screenToFigure(
	area: Area,
	at: Placement,
	point: ScreenPoint,
): Vec {
	const size = figureSize(area.width, area.height) * at.scale;
	return {
		x:
			0.5 -
			at.standX / at.scale +
			(point.x - area.left - area.width / 2) / size,
		y: at.groundY + (area.height * GROUND - (point.y - area.top)) / size,
	};
}

/** Bild der Figur → Fenster. */
export function figureToScreen(
	area: Area,
	at: Placement,
	x: number,
	y: number,
): ScreenPoint {
	const size = figureSize(area.width, area.height) * at.scale;
	return {
		x: area.left + area.width / 2 + (x + at.standX / at.scale - 0.5) * size,
		y: area.top + area.height * GROUND - (y - at.groundY) * size,
	};
}

/** Fenster → Welt. */
export function screenToWorld(area: Area, point: ScreenPoint): Vec {
	const unit = figureSize(area.width, area.height);
	return {
		x: (point.x - area.left - area.width / 2) / unit,
		y: (area.height * GROUND - (point.y - area.top)) / unit,
	};
}

/** Welt → Fenster. */
export function worldToScreen(area: Area, x: number, y: number): ScreenPoint {
	const unit = figureSize(area.width, area.height);
	return {
		x: area.left + area.width / 2 + x * unit,
		y: area.top + area.height * GROUND - y * unit,
	};
}

/** Welt → Bild der Figur, waagrecht. Gezeichnet wird alles im Bild der Figur. */
export const worldToFigureX = (at: Placement, x: number) => 0.5 + x / at.scale;
/** Welt → Bild der Figur, senkrecht. */
export const worldToFigureY = (at: Placement, y: number) =>
	at.groundY + y / at.scale;

/** Halbe Breite der Bühne in der Welt. */
export const stageHalfWidth = (width: number, height: number) =>
	width / 2 / figureSize(width, height);

/** Höhe knapp über dem oberen Rand der Bühne, in der Welt: Dort erscheint, was vom Himmel fällt. */
export const skyHeight = (width: number, height: number) =>
	(height * GROUND) / figureSize(width, height) + SKY_MARGIN;

/** Die Figur als Kuppel in der Welt, für Zusammenstöße mit Gegenständen. */
export function domeOf(
	rig: { groundX: number; width: number; height: number },
	at: Pick<Placement, "scale" | "standX">,
): Dome {
	return {
		x: (rig.groundX - 0.5) * at.scale + at.standX,
		halfWidth: (rig.width / 2) * at.scale,
		height: rig.height * at.scale,
	};
}

/**
 * Stelle für Mochipo in Szenen-Einheiten → Welt, begrenzt auf die Bühne. `bodyWidth`: Breite des
 * Körpers im Bild der Figur, `right`: rechter Rand der Bühne in der Welt.
 */
export function standWithin(
	x: number,
	bodyWidth: number,
	scale: number,
	right: number,
): number {
	const half = bodyWidth * scale * 0.5;
	const limit = Math.max(0, right - half);
	return clamp(x / FIGURE_SCALE, -limit, limit);
}

/**
 * Abbildung des Bilds der Figur auf die Zeichenfläche (−1..1): Maßstab und Versatz für
 * `Painter.begin`. `shiftX`: Versatz, wenn die Figur selbst an ihrem Platz gezeichnet wird.
 */
export function projection(
	width: number,
	height: number,
	at: Placement,
): {
	scaleX: number;
	scaleY: number;
	baseX: number;
	baseY: number;
	shiftX: number;
} {
	const size = figureSize(width, height) * at.scale;
	const scaleX = (2 * size) / width;
	const scaleY = (2 * size) / height;
	const baseX = -0.5 * scaleX;
	const baseY = 1 - 2 * GROUND - at.groundY * scaleY;
	return {
		scaleX,
		scaleY,
		baseX,
		baseY,
		shiftX: baseX + (at.standX / at.scale) * scaleX,
	};
}
