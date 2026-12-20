import { describe, expect, it } from "vitest";
import {
	createProp,
	glideTo,
	insideDome,
	isMoving,
	launch,
	nudge,
	PHYSICS,
	type Prop,
	type PropEvent,
	parseProps,
	parseSymbols,
	spriteUvs,
	stepProp,
	symbolBackground,
	thuds,
	type World,
} from "./props";

const bowl = {
	size: 0.25,
	box: [0.1, 0.2, 0.9, 0.7],
	radius: undefined,
} as const;
const ball = {
	size: 0.16,
	box: [0.07, 0.07, 0.93, 0.93],
	radius: 0.07,
} as const;
const open: World = { left: -2, right: 2 };
const withMochipo: World = {
	...open,
	dome: { x: 0, halfWidth: 0.21, height: 0.37 },
};

function run(
	prop: Prop,
	sprite: Parameters<typeof stepProp>[1],
	world: World,
	seconds: number,
): PropEvent[] {
	const events: PropEvent[] = [];
	for (let t = 0; t < seconds; t += 1 / 120)
		events.push(...stepProp(prop, sprite, world, 1 / 120));
	return events;
}

describe("Beschreibung aus Blender", () => {
	it("liest Bilder und Gegenstände und lässt kaputte weg", () => {
		const atlas = parseProps({
			version: 2,
			columns: 4,
			sheets: [
				{ id: "basic", image: "gegenstaende-grund.abc.webp", rows: 2 },
				{ id: "events", image: "gegenstaende-ereignisse.def.webp", rows: 1 },
				{ id: "kaputt", rows: 1 },
			],
			sprites: [
				{
					id: "meal",
					sheet: "basic",
					cell: 0,
					size: 0.25,
					anchor: [0.5, 0.3],
					box: [0.1, 0.2, 0.9, 0.7],
				},
				{
					id: "ball",
					sheet: "basic",
					cell: 5,
					size: 0.16,
					anchor: [0.5, 0.5],
					box: [0, 0, 1, 1],
					radius: 0.07,
				},
				{
					id: "bird",
					sheet: "events",
					cell: 3,
					size: 0.2,
					anchor: [0.5, 0.5],
					box: [0, 0, 1, 1],
				},
				{ id: "kaputt", size: "groß" },
				// Feld außerhalb des Bildes, Bild unbekannt
				{
					id: "zu-weit",
					sheet: "events",
					cell: 4,
					size: 0.2,
					anchor: [0.5, 0.5],
					box: [0, 0, 1, 1],
				},
				{
					id: "ohne-bild",
					sheet: "fehlt",
					cell: 0,
					size: 0.2,
					anchor: [0.5, 0.5],
					box: [0, 0, 1, 1],
				},
			],
		});
		expect(atlas.sheets.map((sheet) => sheet.id)).toEqual(["basic", "events"]);
		expect(atlas.sprites.map((sprite) => sprite.id)).toEqual([
			"meal",
			"ball",
			"bird",
		]);
		expect(atlas.sprites[1]).toMatchObject({
			sheet: "basic",
			cell: 5,
			radius: 0.07,
		});
		expect(() => parseProps({ version: 1, columns: 4, sheets: [] })).toThrow();
		expect(() => parseProps({ version: 2, columns: 4, sheets: [] })).toThrow();
	});

	it("liest die Symbole und findet ihren Ausschnitt als CSS-Hintergrund", () => {
		const symbols = parseSymbols({
			image: "gegenstaende-symbole.abc.webp",
			columns: 4,
			rows: 3,
			ids: ["ball", "snack", "petal", "bush", "bubble"],
		});
		expect(symbols?.ids).toHaveLength(5);
		if (!symbols) return;
		expect(symbolBackground(symbols, "ball")).toEqual({
			size: "400% 300%",
			position: "0% 0%",
		});
		expect(symbolBackground(symbols, "bush")).toEqual({
			size: "400% 300%",
			position: "100% 0%",
		});
		expect(symbolBackground(symbols, "bubble")?.position).toBe("0% 50%");
		expect(symbolBackground(symbols, "unbekannt")).toBeUndefined();
		expect(
			parseSymbols({
				image: "x.webp",
				columns: 4,
				rows: 1,
				ids: ["a", "b", "c", "d", "e"],
			}),
		).toBeUndefined();
	});

	it("findet jedes Bild im Raster, die erste Zeile oben", () => {
		expect(spriteUvs({ columns: 4, rows: 2 }, 0)).toEqual([0, 0.5, 0.25, 1]);
		expect(spriteUvs({ columns: 4, rows: 2 }, 5)).toEqual([0.25, 0, 0.5, 0.5]);
	});
});

describe("Schwerkraft", () => {
	it("Losgelassen fällt eine Schale, prallt kaum auf und bleibt liegen", () => {
		const prop = createProp("thing", 0.3, 0.05);
		prop.h = 0.4;
		prop.resting = false;
		const events = run(prop, bowl, open, 2);
		expect(prop.h).toBe(0);
		expect(prop.resting).toBe(true);
		const landings = events.filter((event) => event.kind === "landed");
		expect(landings.length).toBeGreaterThanOrEqual(1);
		expect(landings.length).toBeLessThanOrEqual(2);
		// Beim Aufprall staucht sie sich
		expect(prop.x).toBeCloseTo(0.3);
	});

	it("Ein Ball springt mehrmals und rollt mit Drehung", () => {
		const prop = createProp("ball", -0.5, 0.1);
		prop.h = 0.5;
		prop.vx = 0.8;
		prop.resting = false;
		const events = run(prop, ball, open, 1.5);
		expect(
			events.filter((event) => event.kind === "landed").length,
		).toBeGreaterThanOrEqual(2);
		// Nach rechts rollen heißt im Uhrzeigersinn drehen
		expect(prop.angle).toBeLessThan(0);
		run(prop, ball, open, 6);
		expect(prop.resting).toBe(true);
	});

	it("Am Rand der Szene prallt alles ab", () => {
		const prop = createProp("ball", 1.8, 0.1);
		prop.vx = 3;
		prop.resting = false;
		run(prop, ball, open, 0.5);
		expect(prop.x).toBeLessThan(2);
		expect(prop.vx).toBeLessThan(0);
	});
});

describe("Werfen und Halten", () => {
	it("Antippen wirft im Bogen genau auf den Mund", () => {
		const prop = createProp("thing", 0.3, 0.05);
		const mouth = { x: 0, y: 0.12 };
		launch(prop, bowl, mouth, 0.5);
		let arrived = false;
		let highest = 0;
		for (let t = 0; t < 0.5 + 1e-9 && !arrived; t += 1 / 240) {
			const events = stepProp(prop, bowl, open, 1 / 240);
			highest = Math.max(highest, prop.h - prop.z);
			arrived = events.some((event) => event.kind === "arrived");
		}
		expect(arrived).toBe(true);
		expect(prop.x).toBeCloseTo(mouth.x, 2);
		expect(prop.h - prop.z).toBeCloseTo(mouth.y, 1);
		// Ein Bogen, keine gerade Linie
		expect(highest).toBeGreaterThan(mouth.y + 0.05);
	});

	it("Ein gehaltener Gegenstand folgt dem Finger und fliegt mit dessen Schwung weiter", () => {
		const prop = createProp("thing", 0, 0.05);
		for (let i = 0; i < 30; i++) {
			prop.grip = { x: i * 0.02, h: 0.3 };
			stepProp(prop, bowl, open, 1 / 60);
		}
		expect(prop.x).toBeGreaterThan(0.5);
		// Neigt sich in die Bewegung
		expect(prop.angle).toBeLessThan(0);
		prop.grip = undefined;
		const before = prop.x;
		stepProp(prop, bowl, open, 1 / 60);
		expect(prop.vx).toBeGreaterThan(0.5);
		expect(prop.x).toBeGreaterThan(before);
	});
});

describe("Mochipo im Weg", () => {
	it("Ein Ball prallt von Mochipo ab und meldet den Treffer", () => {
		const prop = createProp("ball", -0.6, 0.1);
		launch(prop, ball, { x: 0, y: 0.18 }, 0.45);
		const events = run(prop, ball, withMochipo, 0.6);
		const hit = events.find((event) => event.kind === "hit");
		expect(hit).toBeDefined();
		// Er fliegt zurück, nicht durch Mochipo hindurch
		expect(prop.x).toBeLessThan(-0.2);
	});

	it("Ein rollender Ball stößt an, statt vorbeizurollen", () => {
		const prop = createProp("ball", -0.6, 0.2);
		prop.vx = 1.5;
		prop.resting = false;
		const events = run(prop, ball, withMochipo, 1);
		expect(events.some((event) => event.kind === "hit")).toBe(true);
		expect(prop.x).toBeLessThan(-0.2);
	});

	it("Futter fliegt durch, es soll ja in den Mund", () => {
		const prop = createProp("thing", -0.4, 0.05);
		launch(prop, bowl, { x: 0, y: 0.12 }, 0.4);
		const events = run(prop, bowl, withMochipo, 0.4);
		expect(events.some((event) => event.kind === "hit")).toBe(false);
	});

	it("Ein Stups bringt den Ball im Zimmer ins Rollen", () => {
		const prop = createProp("ball", -0.5, 0.25);
		nudge(prop, 1);
		run(prop, ball, open, 0.3);
		expect(prop.x).toBeGreaterThan(-0.5);
	});
});

describe("Essen und Wegräumen", () => {
	it("Gegessenes schrumpft in den Mund und kommt an seinem Platz wieder", () => {
		const prop = createProp("thing", 0.3, 0.05);
		prop.shown.value = 1;
		prop.consumed = { x: 0, y: 0.12, age: 0 };
		run(prop, bowl, open, PHYSICS.consumeSeconds + 0.01);
		expect(prop.shown.value).toBeLessThan(0.1);
		const events = run(prop, bowl, open, PHYSICS.respawnSeconds);
		expect(events.some((event) => event.kind === "respawned")).toBe(true);
		expect(prop.x).toBe(0.3);
		run(prop, bowl, open, 0.6);
		expect(prop.shown.value).toBeCloseTo(1, 1);
	});

	it("Weggeräumtes verschwindet", () => {
		const prop = createProp("thing", 0.3, 0.05);
		prop.shown.value = 1;
		prop.leaving = true;
		const events = run(prop, bowl, open, 1);
		expect(events.some((event) => event.kind === "gone")).toBe(true);
	});
});

describe("Blüten", () => {
	const petal = {
		size: 0.08,
		box: [0.2, 0.2, 0.8, 0.8],
		radius: undefined,
	} as const;

	it("trudelt langsam und pendelt, statt zu fallen", () => {
		const prop = createProp("petal", 1, 0, 1);
		expect(prop.resting).toBe(false);
		const xs: number[] = [];
		for (let i = 0; i < 4; i++) {
			run(prop, petal, open, 0.25);
			xs.push(prop.x);
		}
		// Nach einer Sekunde erst um das Sinken gesunken, nicht frei gefallen
		expect(prop.h).toBeCloseTo(1 - PHYSICS.petalFall, 1);
		expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.02);
		expect(Math.max(...xs.map((x) => Math.abs(x - 1)))).toBeLessThanOrEqual(
			PHYSICS.petalSway + 1e-9,
		);
	});

	it("über Mochipo ist sie gefangen", () => {
		const prop = createProp("petal", 0.02, 0, 0.6);
		const events = run(prop, petal, withMochipo, 2);
		expect(events.filter((event) => event.kind === "caught")).toHaveLength(1);
		expect(events.some((event) => event.kind === "missed")).toBe(false);
		expect(prop.leaving).toBe(true);
	});

	it("neben Mochipo landet sie am Boden und ist verloren", () => {
		const prop = createProp("petal", 1.2, 0, 0.6);
		const events = run(prop, petal, withMochipo, 2);
		expect(events.filter((event) => event.kind === "missed")).toHaveLength(1);
		expect(events.some((event) => event.kind === "caught")).toBe(false);
		expect(events.some((event) => event.kind === "gone")).toBe(true);
	});
});

describe("Fliegende (M2.17: Vogel, Schmetterling)", () => {
	it("schweben ohne Schwerkraft an ihrem Platz und wippen nur sacht", () => {
		const bird = createProp("flyer", 0.3, -0.02, 0.5);
		run(bird, bowl, open, 3);
		expect(bird.h).toBeGreaterThan(0.49);
		expect(bird.h).toBeLessThan(0.51);
		expect(bird.x).toBeCloseTo(0.3);
	});

	it("fliegen im Bogen ans Ziel, melden die Ankunft und bleiben dort", () => {
		const bird = createProp("flyer", 1.2, -0.02, 0.7);
		glideTo(bird, { x: 0.4, h: 0.3 }, 1.5);
		const events = run(bird, bowl, open, 0.75);
		// Unterwegs über der geraden Linie: im Bogen
		expect(bird.h).toBeGreaterThan(0.5);
		events.push(...run(bird, bowl, open, 1));
		expect(events.filter((event) => event.kind === "arrived")).toHaveLength(1);
		expect(bird.x).toBeCloseTo(0.4);
		expect(bird.h).toBeCloseTo(0.3, 2);
		run(bird, bowl, open, 2);
		expect(bird.x).toBeCloseTo(0.4);
		expect(bird.h).toBeCloseTo(0.3, 2);
	});
});

describe("Ball vor Mochipo abgelegt (M2.17)", () => {
	it("fällt vor ihm auf den Boden, statt herausgeschleudert zu werden", () => {
		const dome = withMochipo.dome;
		if (!dome) throw new Error("Kuppel fehlt");
		// Mitten in Mochipo losgelassen, knapp über dem Boden
		const toy = createProp("ball", 0.02, 0.2, 0.05);
		toy.passing = insideDome(toy, ball.radius, dome);
		expect(toy.passing).toBe(true);
		run(toy, ball, withMochipo, 2);
		expect(toy.h).toBeCloseTo(0);
		expect(Math.abs(toy.x - 0.02)).toBeLessThan(0.02);
	});

	it("stößt ohne diese Ausnahme an, wie bisher", () => {
		const toy = createProp("ball", 0.02, 0.2, 0.05);
		run(toy, ball, withMochipo, 0.1);
		// Aus der Kuppel geschoben
		expect(Math.abs(toy.x) + toy.h).toBeGreaterThan(0.15);
	});

	it("stößt wieder an, sobald er draußen ist", () => {
		const dome = withMochipo.dome;
		if (!dome) throw new Error("Kuppel fehlt");
		// Draußen und in Bewegung (ein ruhender Ball rechnet gar nicht)
		const toy = createProp("ball", 0.6, 0.2, 0.2);
		toy.passing = true;
		run(toy, ball, withMochipo, 0.05);
		expect(toy.passing).toBe(false);
	});
});

describe("Aufprall zu hören (M4.1)", () => {
	it("ist ein echter Aufprall, kein Liegen oder Rollen", () => {
		// Ein Wurf kommt mit ein bis drei Welt je Sekunde auf
		expect(thuds(1.2, 1 / 60)).toBe(true);
		expect(thuds(0.45, 1 / 60)).toBe(true);
		// Der letzte kleine Hüpfer bleibt still
		expect(thuds(0.3, 1 / 60)).toBe(false);
	});

	it("bleibt still, wenn ein liegender Ball bei langen Bildern jedes Bild „aufkommt“", () => {
		for (const seconds of [1 / 30, 1 / 20, 0.05]) {
			// So viel Tempo gibt die Schwerkraft in einem Bild
			const resting = PHYSICS.gravity * seconds;
			expect(resting).toBeGreaterThan(PHYSICS.restSpeed);
			expect(thuds(resting, seconds), String(seconds)).toBe(false);
		}
	});
});

describe("Bewegt sich etwas? (Takt der Bühne)", () => {
	it("ruht, was liegt, hängt oder am Platz sitzt", () => {
		const lying = createProp("thing", 0, 0);
		run(lying, bowl, open, 2);
		expect(isMoving(lying)).toBe(false);
		const rolled = createProp("ball", 0, 0, 0.5);
		run(rolled, ball, open, 6);
		expect(rolled.resting).toBe(true);
		expect(isMoving(rolled)).toBe(false);
		const shelf = createProp("fixed", 0, 0, 0.6);
		run(shelf, bowl, open, 2);
		expect(isMoving(shelf)).toBe(false);
		const bird = createProp("flyer", 0, 0, 0.5);
		run(bird, bowl, open, 2);
		expect(isMoving(bird)).toBe(false);
	});

	it("bewegt sich, was erscheint, fällt, rollt, fliegt, gehalten oder gegessen wird", () => {
		// Eben aufgetaucht: ploppt noch auf
		expect(isMoving(createProp("thing", 0, 0))).toBe(true);
		const falling = createProp("ball", 0, 0, 0.5);
		run(falling, ball, open, 0.1);
		expect(isMoving(falling)).toBe(true);
		const held = createProp("thing", 0, 0);
		run(held, bowl, open, 2);
		held.grip = { x: 0.2, h: 0.3 };
		expect(isMoving(held)).toBe(true);
		const eaten = createProp("thing", 0, 0);
		run(eaten, bowl, open, 2);
		eaten.consumed = { x: 0, y: 0.3, age: 0 };
		expect(isMoving(eaten)).toBe(true);
		const leaving = createProp("thing", 0, 0);
		run(leaving, bowl, open, 2);
		leaving.leaving = true;
		expect(isMoving(leaving)).toBe(true);
		const bird = createProp("flyer", 0, 0, 0.5);
		run(bird, bowl, open, 2);
		glideTo(bird, { x: 0.4, h: 0.6 }, 1);
		expect(isMoving(bird)).toBe(true);
		const blossom = createProp("petal", 0, 0, 1);
		run(blossom, bowl, open, 1);
		expect(isMoving(blossom)).toBe(true);
		const bubble = createProp("bubble", 0, 0);
		run(bubble, bowl, open, 1);
		expect(isMoving(bubble)).toBe(true);
	});

	it("bewegt sich nach einem Stups, bis der Ball wieder liegt", () => {
		const prop = createProp("ball", 0, 0);
		run(prop, ball, open, 2);
		expect(isMoving(prop)).toBe(false);
		nudge(prop, 1);
		expect(isMoving(prop)).toBe(true);
		run(prop, ball, open, 8);
		expect(isMoving(prop)).toBe(false);
	});
});
