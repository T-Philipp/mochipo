import { describe, expect, it } from "vitest";
import { FIGURE_SCALE, GROUND } from "./layout";
import {
	domeOf,
	figureSize,
	figureToScreen,
	projection,
	screenToFigure,
	screenToWorld,
	skyHeight,
	stageHalfWidth,
	standWithin,
	worldToFigureX,
	worldToFigureY,
	worldToScreen,
} from "./view";

/** Ein Handy im Hochformat, die Zeichenfläche etwas unter dem oberen Rand. */
const area = { left: 0, top: 20, width: 360, height: 730 };
const at = { scale: 1, standX: 0.1, groundY: 0.12 };

describe("Umrechnungen der Bühne", () => {
	it("nimmt die Breite, im Querformat höchstens 9/16 der Höhe", () => {
		expect(figureSize(360, 730)).toBeCloseTo(360 * FIGURE_SCALE);
		expect(figureSize(1600, 900)).toBeCloseTo(900 * (9 / 16) * FIGURE_SCALE);
	});

	it("rechnet Fenster und Figur hin und zurück", () => {
		const point = { x: 200, y: 400 };
		const figure = screenToFigure(area, at, point);
		const back = figureToScreen(area, at, figure.x, figure.y);
		expect(back.x).toBeCloseTo(point.x);
		expect(back.y).toBeCloseTo(point.y);
		for (const scale of [0.8, 1.3]) {
			const scaled = { ...at, scale };
			const there = screenToFigure(area, scaled, point);
			const again = figureToScreen(area, scaled, there.x, there.y);
			expect(again.x).toBeCloseTo(point.x);
		}
	});

	it("legt den Boden der Figur auf den Boden der Szene, ihre Mitte an ihren Platz", () => {
		const ground = figureToScreen(area, at, 0.5, at.groundY);
		expect(ground.y).toBeCloseTo(area.top + area.height * GROUND);
		expect(ground.x).toBeCloseTo(
			area.width / 2 + at.standX * figureSize(area.width, area.height),
		);
	});

	it("rechnet Fenster und Welt hin und zurück, und Welt in die Figur wie das Fenster", () => {
		const point = { x: 90, y: 300 };
		const world = screenToWorld(area, point);
		const back = worldToScreen(area, world.x, world.y);
		expect(back.x).toBeCloseTo(point.x);
		expect(back.y).toBeCloseTo(point.y);
		const still = { ...at, standX: 0 };
		const figure = screenToFigure(area, still, point);
		expect(worldToFigureX(still, world.x)).toBeCloseTo(figure.x);
		expect(worldToFigureY(still, world.y)).toBeCloseTo(figure.y);
	});

	it("kennt Ränder und Himmel der Bühne", () => {
		const unit = figureSize(360, 730);
		expect(stageHalfWidth(360, 730)).toBeCloseTo(180 / unit);
		expect(skyHeight(360, 730)).toBeGreaterThan((730 * GROUND) / unit);
	});

	it("stellt die Figur als Kuppel an ihren Platz", () => {
		const rig = { groundX: 0.5, width: 0.4, height: 0.3 };
		expect(domeOf(rig, { scale: 1, standX: 0.2 })).toEqual({
			x: 0.2,
			halfWidth: 0.2,
			height: 0.3,
		});
	});

	it("lässt Mochipo nicht über den Rand der Bühne hüpfen", () => {
		const right = 0.69;
		expect(standWithin(0.1, 0.4, 1, right)).toBeCloseTo(0.1 / FIGURE_SCALE);
		expect(standWithin(5, 0.4, 1, right)).toBeCloseTo(right - 0.2);
		expect(standWithin(-5, 0.4, 1, right)).toBeCloseTo(-(right - 0.2));
		expect(standWithin(1, 4, 1, right)).toBe(0);
	});

	it("bildet die Figur so auf die Zeichenfläche ab wie aufs Fenster", () => {
		const map = projection(area.width, area.height, at);
		const x = 0.7;
		const y = 0.4;
		const screen = figureToScreen(area, at, x, y);
		// Zeichenfläche −1..1, y nach oben; die Figur an ihrem Platz mit `shiftX`
		expect(x * map.scaleX + map.shiftX).toBeCloseTo(
			((screen.x - area.left) / area.width) * 2 - 1,
		);
		expect(y * map.scaleY + map.baseY).toBeCloseTo(
			1 - ((screen.y - area.top) / area.height) * 2,
		);
	});
});
