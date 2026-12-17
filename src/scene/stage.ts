/**
 * Bühne der Szene (M0.8, M0.6, seit M2.3 für Spiel und Werkbank): lädt Figuren im
 * Ebenen-Format, rechnet je Bild Haltung und Ausdruck aus und zeichnet mit WebGL 2 –
 * Schatten, die Ebenen der Figur in ihrer Reihenfolge (verformte Gitter, starre Bilder,
 * Augen, gezeichneter Mund) und Effekt-Elemente.
 *
 * Es gibt eine Zeichenfläche für alle Figuren. Was geladen ist, bleibt geladen: Ein
 * Wechsel der Figur lädt nichts nach. Geht der Grafik-Kontext verloren, baut die Bühne
 * Gitter und Texturen aus den Bildern im Speicher neu auf.
 */
import type { Sound } from "./audio";
import {
	CHARACTERS,
	type Character,
	type CharacterName,
	fingerprint,
	pickIdleAct,
	type Reaction,
	TOUCHES,
	type TouchZone,
	touchZone,
} from "./character";
import { CLIPS, type ClipName, overlayClip, sampleClip } from "./clips";
import {
	deformPoint,
	type Grab,
	type Pose,
	REFERENCE_WIDTH,
	type Rig,
	type Ripple,
	rigFromBox,
	rigidQuad,
	type Spring,
	stepSpring,
} from "./deform";
import {
	EFFECT_SPRITES,
	EFFECTS,
	type EffectName,
	sampleEffect,
} from "./effects";
import {
	type EyeMotion,
	type EyeRest,
	eyeOpening,
	eyeQuad,
	stepEyes,
} from "./eyes";
import {
	buildMouth,
	MOUTHS,
	type MouthAnchor,
	type MouthShape,
	mixMouth,
	mouthAnchorFromBox,
} from "./face";
import {
	type Box,
	type EyesLayer,
	eyeRow,
	eyeUvs,
	type Figure,
	type FigureLayer,
	imagesOf,
	optionOf,
	type Point,
	parseFigure,
} from "./figure";
import {
	createPainter,
	gridGeometry,
	loadImage,
	type Mesh,
	QUAD_INDICES,
	type Tint,
} from "./gl";
import { FIGURE_PER_HEIGHT, FIGURE_SCALE, GROUND } from "./layout";
import { type Look, tintColor, tintMatrix } from "./looks";
import { MOODS, type Mood, type MoodName, randomMood } from "./moods";
import {
	calm,
	dampingFor,
	MOTIONS,
	type Motion,
	type MotionName,
} from "./motion";
import { CLIP_CUES, CUES, type CueName, MOOD_CUES, voiceFor } from "./sounds";

export interface Stats {
	/** Gezeichnete Bilder pro Sekunde. */
	readonly fps: number;
	/** Mittlere Rechenzeit je Bild in Millisekunden (Skript, ohne Grafikkarte). */
	readonly frameMs: number;
	/** Geladene Bilddaten in Kilobyte, alle Figuren zusammen. */
	readonly kilobytes: number;
	readonly width: number;
	readonly height: number;
}

export interface StageOptions {
	readonly canvas: HTMLCanvasElement;
	/** Adresse des Ordners mit den Figuren, mit „/“ am Ende. */
	readonly base: string;
	/** Ohne Angabe bleibt die Bühne stumm. */
	readonly sound?: Sound | undefined;
	/** Messwerte einmal je Sekunde, für die Werkbank. */
	readonly onStats?: ((stats: Stats) => void) | undefined;
	/**
	 * Antippen ist Streicheln; `false` heißt abgelehnt, dann keine Freude. `zone` sagt,
	 * wo der Finger traf.
	 */
	readonly onPet?: ((zone: TouchZone) => boolean) | undefined;
}

/** Ein Punkt in Pixeln des Fensters (wie `clientX`, `clientY`). */
export interface ScreenPoint {
	readonly x: number;
	readonly y: number;
}

/** Wo die Figur gerade auf dem Bildschirm steht, in Pixeln des Fensters. */
export interface Located {
	/** Mitte des Mundes in Ruhe. */
	readonly mouth: ScreenPoint;
	/** Umriss des Körpers. */
	readonly body: {
		readonly left: number;
		readonly top: number;
		readonly right: number;
		readonly bottom: number;
	};
}

export interface Stage {
	/**
	 * Lädt Figuren (Ordnernamen) und die Effekt-Bilder. Danach wechselt `setLook`
	 * zwischen ihnen, ohne etwas nachzuladen.
	 */
	prepare(figures: readonly string[]): Promise<void>;
	/**
	 * Zeigt eine Figur in einer Färbung, oder keine (`undefined`). Ist die Figur noch
	 * nicht geladen, bleibt die bisherige stehen, bis sie da ist.
	 */
	setLook(look: Look | undefined): void;
	/** `quiet`: ohne den Laut der Stimmung, wenn gleich eine Reaktion mit eigenem Laut folgt. */
	setMood(name: MoodName, quiet?: boolean): void;
	/** Würfelt eine beliebige Kombination aus dem Baukasten. */
	shuffle(): void;
	setCharacter(name: CharacterName): void;
	/** Kurze Reaktion über der aktuellen Stimmung: Ausdruck, Animation, Laut. */
	react(reaction: Reaction): void;
	/** Volle Bewegung oder die ruhige Fassung (`prefers-reduced-motion`). */
	setMotion(name: MotionName): void;
	/** Lage von Mund und Körper auf dem Bildschirm; `undefined` ohne Figur. */
	locate(): Located | undefined;
	/**
	 * Etwas wird herangetragen (Futter, Medizin): Mochipo schaut hin und öffnet den Mund,
	 * je näher es dem Mund kommt. `undefined` beendet das.
	 */
	watch(point: ScreenPoint | undefined): void;
	/** Jemand beschäftigt sich mit Mochipo: Eine Weile kommen Einfälle öfter. */
	attend(): void;
	/** Spielt drei Laute nacheinander, um ein Klangbild zu beurteilen. */
	demo(): void;
	destroy(): void;
}

const MAX_PIXEL_RATIO = 3;
/** Mund, der sich dem Herangetragenen öffnet: weiter als `round` (Platzhalter). */
const EXPECTING_MOUTH = { width: 0.6, curve: 0, open: 2.4, wave: 0 } as const;
/** So lange nach der letzten Beschäftigung kommen Einfälle öfter (Platzhalter). */
const ATTENTION_SECONDS = 25;
/** Größte Auslenkung der Delle und ihr Radius, in Körperbreiten. */
const MAX_GRAB = 0.2;
const GRAB_RADIUS = 0.29;
/** Zellen des Gitters je Bildbreite der Figur; der Körper bekommt damit rund 24. */
const CELLS_PER_UNIT = 34;
/** Strichstärke des Mundes in Bildkoordinaten, passend zur Kontur aus Blender. */
const MOUTH_THICKNESS = 0.0115;
/** Das Mundinnere ist die abgedunkelte Kontur; die Anteile ergeben bei Testrender 04 das frühere Dunkelblau. */
const MOUTH_INSIDE = [0.417, 0.435, 0.52] as const;
const TONGUE = [240, 142, 164] as const;
const EFFECT_NAMES = Object.keys(EFFECTS) as EffectName[];

const figureSize = (width: number, height: number) =>
	Math.min(width, height * FIGURE_PER_HEIGHT) * FIGURE_SCALE;
const smooth = (from: number, to: number, rate: number, seconds: number) =>
	from + (to - from) * (1 - Math.exp(-rate * seconds));
const clamp = (value: number, limit: number) =>
	Math.max(-limit, Math.min(limit, value));

/** Stumm: für eine Bühne ohne Klang. */
const SILENT: Pick<Sound, "play" | "level" | "hush"> = {
	play() {},
	level: () => 0,
	hush() {},
};

function shadowCanvas(): HTMLCanvasElement {
	const canvas = document.createElement("canvas");
	canvas.width = 128;
	canvas.height = 128;
	const context = canvas.getContext("2d");
	if (context) {
		const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
		gradient.addColorStop(0, "rgb(20 60 40 / 0.5)");
		gradient.addColorStop(1, "rgb(20 60 40 / 0)");
		context.fillStyle = gradient;
		context.fillRect(0, 0, 128, 128);
	}
	return canvas;
}

function loadedBytes(url: string): number {
	const entry = performance
		.getEntriesByName(new URL(url, location.href).href)
		.at(-1);
	// Ältere Browser kennen die Größe nicht: dann 0 statt einer ungültigen Zahl
	return entry instanceof PerformanceResourceTiming
		? entry.encodedBodySize || 0
		: 0;
}

const quadUvs = (box: readonly number[]) => {
	const [left = 0, bottom = 0, right = 1, top = 1] = box;
	return new Float32Array([left, bottom, right, bottom, left, top, right, top]);
};
const FULL = quadUvs([0, 0, 1, 1]);

/** Eine geladene Figur: Beschreibung und Bilder. Hängt nicht am Grafik-Kontext. */
interface Loaded {
	readonly figure: Figure;
	readonly images: ReadonlyMap<string, HTMLImageElement>;
	readonly rig: Rig;
	/** Größe im Verhältnis zur Figur aus Testrender 04. */
	readonly unit: number;
	readonly bytes: number;
}

/** Ein verformtes Bild, fertig zum Zeichnen. Hängt am Grafik-Kontext. */
interface GridPart {
	readonly kind: "grid";
	readonly mesh: Mesh;
	readonly texture: WebGLTexture;
	/** Ecken des Gitters in Ruhe. */
	readonly rest: Float32Array;
	readonly positions: Float32Array;
}

/** Eine Ebene, fertig zum Zeichnen. Hängt am Grafik-Kontext. */
type Part =
	| GridPart
	| {
			readonly kind: "choice";
			readonly id: string;
			/** Je Fassung ein Gitter; gezeigt wird eine. */
			readonly options: ReadonlyMap<string, GridPart>;
			readonly first: GridPart;
	  }
	| {
			readonly kind: "rigid";
			readonly mesh: Mesh;
			readonly texture: WebGLTexture;
			readonly anchor: Point;
			readonly box: Box;
	  }
	| {
			readonly kind: "eyes";
			readonly layer: EyesLayer;
			readonly texture: WebGLTexture;
			readonly eyes: readonly (EyeRest & {
				readonly mesh: Mesh;
				/** Bildausschnitt je Zustand. */
				readonly uvs: readonly Float32Array[];
			})[];
	  }
	| { readonly kind: "mouth"; readonly anchor: MouthAnchor };

export function createStage(options: StageOptions): Stage {
	const { canvas, base } = options;
	const sound = options.sound ?? SILENT;
	const painter = createPainter(canvas);

	// --- Geladenes ---
	const loading = new Map<string, Promise<Loaded>>();
	const loaded = new Map<string, Loaded>();
	let effectsImage: HTMLImageElement | undefined;
	let effectsBytes = 0;
	let effectsLoading: Promise<void> | undefined;
	let destroyed = false;

	async function loadFigure(name: string): Promise<Loaded> {
		const folder = `${base}${name}/`;
		const figure = parseFigure(
			await fetch(`${folder}figur.json`).then((response) => {
				if (!response.ok) throw new Error(`Figur „${name}“ fehlt`);
				return response.json() as Promise<unknown>;
			}),
		);
		for (const skipped of figure.skipped)
			console.warn(`Figur ${figure.id}: Ebene „${skipped}“ übersprungen`);
		const names = imagesOf(figure);
		const images = await Promise.all(
			names.map((image) => loadImage(folder + image)),
		);
		const rig = rigFromBox(figure.body);
		return {
			figure,
			images: new Map(
				names.map((image, i) => [image, images[i] as HTMLImageElement]),
			),
			rig,
			unit: rig.width / REFERENCE_WIDTH,
			bytes: names.reduce((sum, image) => sum + loadedBytes(folder + image), 0),
		};
	}

	async function loadEffects(): Promise<void> {
		const meta = (await fetch(`${base}effekte.json`).then((response) => {
			if (!response.ok) throw new Error("Effekt-Beschreibung fehlt");
			return response.json();
		})) as { image?: unknown };
		if (typeof meta.image !== "string") throw new Error("Effekt-Bilder fehlen");
		effectsImage = await loadImage(base + meta.image);
		effectsBytes = loadedBytes(base + meta.image);
	}

	// --- Am Grafik-Kontext: entsteht neu, wenn er verloren ging ---
	let lost = false;
	const parts = new Map<string, readonly Part[]>();
	let shadowTexture: WebGLTexture | undefined;
	let effectsTexture: WebGLTexture | undefined;
	let unitQuad: Mesh;
	let effectMesh: Mesh;
	const quadPositions = new Float32Array(8);
	const effectUvs = EFFECT_SPRITES.map((_, column) =>
		quadUvs([
			column / EFFECT_SPRITES.length,
			0,
			(column + 1) / EFFECT_SPRITES.length,
			1,
		]),
	);

	function buildParts({ figure, images }: Loaded): Part[] {
		const textures = new Map<string, WebGLTexture>();
		const textureOf = (image: string) => {
			let texture = textures.get(image);
			if (!texture) {
				texture = painter.createTexture(images.get(image) as HTMLImageElement);
				textures.set(image, texture);
			}
			return texture;
		};
		function gridPart(image: string, box: Box): GridPart {
			// Das Gitter liegt über dem Ausschnitt der Ebene, nicht über dem ganzen Bild
			const [left, bottom, right, top] = box;
			const cells = (size: number) =>
				Math.max(2, Math.min(40, Math.ceil(size * CELLS_PER_UNIT)));
			const grid = gridGeometry(cells(right - left), cells(top - bottom));
			const rest = new Float32Array(grid.uvs.length);
			for (let i = 0; i < grid.uvs.length; i += 2) {
				rest[i] = left + (grid.uvs[i] ?? 0) * (right - left);
				rest[i + 1] = bottom + (grid.uvs[i + 1] ?? 0) * (top - bottom);
			}
			return {
				kind: "grid",
				mesh: painter.createMesh(grid.uvs, grid.indices),
				texture: textureOf(image),
				rest,
				positions: new Float32Array(rest.length),
			};
		}
		function partOf(layer: FigureLayer): Part {
			switch (layer.kind) {
				case "grid":
					return gridPart(layer.image, layer.box);
				case "choice": {
					const options = new Map(
						layer.options.map((option) => [
							option.id,
							gridPart(option.image, option.box),
						]),
					);
					const first = optionOf(layer, undefined);
					return {
						kind: "choice",
						id: layer.id,
						options,
						first: options.get(first.id) as GridPart,
					};
				}
				case "rigid":
					return {
						kind: "rigid",
						mesh: painter.createMesh(FULL, QUAD_INDICES),
						texture: textureOf(layer.image),
						anchor: figure.anchors[layer.anchor] ?? [0.5, 0.5],
						box: layer.box,
					};
				case "eyes":
					return {
						kind: "eyes",
						layer,
						texture: textureOf(layer.image),
						// Das Bild zeigt je Zeile einen Zustand; welcher Teil zu welchem Auge gehört, sagt die Figur
						eyes: layer.centers.map(([x, y], index) => {
							const [left, bottom, right, top] =
								layer.boxes[index] ?? layer.region;
							return {
								x,
								y,
								left: left - x,
								right: right - x,
								bottom: bottom - y,
								top: top - y,
								mesh: painter.createMesh(FULL, QUAD_INDICES),
								uvs: layer.states.map((_, row) =>
									quadUvs(eyeUvs(layer, index, row)),
								),
							};
						}),
					};
				case "mouth":
					return { kind: "mouth", anchor: mouthAnchorFromBox(layer.box) };
			}
		}
		return figure.layers.map(partOf);
	}

	/** Legt alles an, was am Grafik-Kontext hängt – beim Start und nach einem Verlust. */
	function build() {
		parts.clear();
		unitQuad = painter.createMesh(FULL, QUAD_INDICES);
		effectMesh = painter.createMesh(FULL, QUAD_INDICES);
		shadowTexture = painter.createTexture(shadowCanvas());
		effectsTexture = effectsImage && painter.createTexture(effectsImage);
		for (const [name, figure] of loaded) parts.set(name, buildParts(figure));
	}
	build();

	function onContextLost(event: Event) {
		// Ohne das stellt der Browser den Kontext nicht wieder her
		event.preventDefault();
		lost = true;
	}
	function onContextRestored() {
		painter.reset();
		build();
		lost = false;
	}
	canvas.addEventListener("webglcontextlost", onContextLost);
	canvas.addEventListener("webglcontextrestored", onContextRestored);

	// --- Was zu sehen ist ---
	let wanted: Look | undefined;
	let shown: Loaded | undefined;
	let shownName: string | undefined;
	let tint: Tint = tintMatrix(0, 1);
	/** Größe der gezeigten Figur, 1 = wie gerendert. */
	let scale = 1;
	/** Gewählte Fassung je Auswahl-Ebene (Blättchen). */
	let choices: Readonly<Record<string, string>> = {};

	// --- Zustand ---
	let mood: Mood = MOODS.content;
	let isContent = true;
	let character: Character = CHARACTERS.calm;
	let print = fingerprint(character.seed);
	let motion: Motion = MOTIONS.full;
	const voiceNow = () =>
		voiceFor(
			(shown?.unit ?? 1) * scale,
			character.voice,
			character.tempo * print.tempo,
			print.voice,
		);
	let voice = voiceNow();
	/** Laut der Stimmung, der bei jedem Durchlauf der Haltung wiederkehrt (Schlaf-Atem). */
	let repeating: CueName | undefined;
	let loopsHeard = 0;
	let time = 0;

	/** Laufende einmalige Animation (Hüpfer, Wackeln); danach geht es mit der Stimmung weiter. */
	let once: { clip: ClipName; time: number } | undefined;
	let clipTime = 0;
	let reaction: (Reaction & { until: number }) | undefined;
	let idleIn = 4;
	/** Bis hierhin beschäftigt sich jemand mit Mochipo; dann kommen Einfälle öfter. */
	let attentiveUntil = 0;
	/** Herangetragenes in Bildkoordinaten der Figur (`watch`). */
	let watched: { x: number; y: number } | undefined;
	let watchedScreen: ScreenPoint | undefined;
	/** Wie weit der Mund dem Herangetragenen entgegen offen steht, 0 bis 1. */
	let expecting = 0;
	let lookUntil = 0;
	let lookSide = 1;

	const squash: Spring = { value: 1, velocity: 0 };
	const lean: Spring = { value: 0, velocity: 0 };
	let melt = 0;
	let puff = 0;
	let jump = 0;
	let lids = 1;
	let blinkIn = 2;
	let blink = 0;
	let eyes: EyeMotion = { shown: "open", swap: 0 };
	let mouth: MouthShape = MOUTHS.smile;
	/** Wie stark der Mund mit dem Atem auf- und zugeht; blendet weich ein und aus. */
	let breathe = 0;
	const effectLevels = new Map<EffectName, number>();

	const grabX: Spring = { value: 0, velocity: 0 };
	const grabY: Spring = { value: 0, velocity: 0 };
	let grabOrigin: { x: number; y: number } | undefined;
	let finger: { x: number; y: number } | undefined;
	/** Nur ein Finger greift: Alle anderen Zeiger werden ignoriert. */
	let activePointer: number | undefined;
	let fingerMoved = 0;
	let ripples: Ripple[] = [];
	let gazeX = 0;
	let gazeY = 0;

	/** Nimmt die gewünschte Figur, sobald sie geladen ist. */
	function applyLook() {
		if (!wanted) {
			shown = undefined;
			shownName = undefined;
			releaseFinger();
			return;
		}
		const next = loaded.get(wanted.figure);
		if (!next) return;
		tint = tintMatrix(wanted.hue, wanted.saturation);
		choices = wanted.choices;
		if (shown === next && scale === wanted.scale) return;
		// Eine kleinere Figur klingt höher
		scale = wanted.scale;
		voice = voiceNow();
		if (shown === next) return;
		shown = next;
		shownName = wanted.figure;
		voice = voiceNow();
		// Die Delle gehört zur alten Figur
		releaseFinger();
		ripples = [];
	}

	function releaseFinger() {
		if (activePointer !== undefined && canvas.hasPointerCapture(activePointer))
			canvas.releasePointerCapture(activePointer);
		activePointer = undefined;
		finger = undefined;
		grabOrigin = undefined;
	}

	// --- Größe und Umrechnung ---
	let cssWidth = 1;
	let cssHeight = 1;
	function resize() {
		const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
		cssWidth = canvas.clientWidth || 1;
		cssHeight = canvas.clientHeight || 1;
		const width = Math.round(cssWidth * ratio);
		const height = Math.round(cssHeight * ratio);
		if (canvas.width !== width || canvas.height !== height) {
			canvas.width = width;
			canvas.height = height;
		}
	}

	/** Punkt in Pixeln des Fensters → Bildkoordinaten der Figur. */
	function toFigure(event: { clientX: number; clientY: number }, rig: Rig) {
		const rect = canvas.getBoundingClientRect();
		const size = figureSize(rect.width, rect.height) * scale;
		return {
			x: 0.5 + (event.clientX - rect.left - rect.width / 2) / size,
			y:
				rig.groundY +
				(rect.height * GROUND - (event.clientY - rect.top)) / size,
		};
	}

	/** Bildkoordinaten der Figur → Pixel des Fensters. */
	function toScreen(x: number, y: number, rig: Rig): ScreenPoint {
		const rect = canvas.getBoundingClientRect();
		const size = figureSize(rect.width, rect.height) * scale;
		return {
			x: rect.left + rect.width / 2 + (x - 0.5) * size,
			y: rect.top + rect.height * GROUND - (y - rig.groundY) * size,
		};
	}

	/** Mund in Ruhe, in Bildkoordinaten; ohne Mund-Ebene etwas über der Körpermitte. */
	function mouthOf(loaded: Loaded): { x: number; y: number } {
		const layers = shownName === undefined ? undefined : parts.get(shownName);
		const mouthPart = layers?.find((part) => part.kind === "mouth");
		if (mouthPart?.kind === "mouth")
			return { x: mouthPart.anchor.x, y: mouthPart.anchor.y };
		return {
			x: loaded.rig.groundX,
			y: loaded.rig.groundY + loaded.rig.height * 0.45,
		};
	}

	function playOnce(clip: ClipName) {
		// Läuft dieselbe Animation schon, nicht neu starten: Sonst bricht ein Hüpfer mitten im Sprung ab
		if (once?.clip === clip) return;
		for (const { cue, at } of CLIP_CUES[clip] ?? [])
			sound.play(cue, voice, at / voice.tempo);
		once = { clip, time: 0 };
	}

	function react(next: Reaction) {
		reaction = { ...next, until: time + next.seconds };
		if (next.sound) sound.play(next.sound, voice, 0.05);
		if (next.clip) playOnce(next.clip);
	}

	function onPointerDown(event: PointerEvent) {
		if (!shown || activePointer !== undefined || event.button !== 0) return;
		const { rig } = shown;
		const point = toFigure(event, rig);
		const dx = (point.x - rig.groundX) / (rig.width * 0.52);
		const dy = (point.y - (rig.groundY + rig.height / 2)) / (rig.height * 0.55);
		if (dx * dx + dy * dy > 1) return;
		canvas.setPointerCapture(event.pointerId);
		activePointer = event.pointerId;
		attentiveUntil = time + ATTENTION_SECONDS;
		grabOrigin = point;
		finger = point;
		fingerMoved = 0;
		grabX.value = 0;
		grabY.value = 0;
		grabX.velocity = 0;
		grabY.velocity = 0;
	}

	function onPointerMove(event: PointerEvent) {
		if (event.pointerId !== activePointer || !shown) return;
		if (!finger || !grabOrigin) return;
		const point = toFigure(event, shown.rig);
		fingerMoved += Math.hypot(point.x - finger.x, point.y - finger.y);
		finger = point;
	}

	function onPointerUp(event: PointerEvent) {
		if (event.pointerId !== activePointer) return;
		activePointer = undefined;
		if (!finger || !grabOrigin || !shown) return;
		if (event.type === "pointerup" && fingerMoved < 0.02) {
			// Antippen = Streicheln: Welle vom Finger aus, ein kleiner Stups, Reaktion nach Charakter
			if (motion.ripples)
				ripples.push({
					x: finger.x,
					y: finger.y,
					age: 0,
					strength: 0.022 * shown.unit,
				});
			squash.velocity -= 1.6 * motion.sway;
			sound.play("blub", voice);
			const { rig } = shown;
			const zone = touchZone(
				(finger.x - rig.groundX) / (rig.width / 2),
				(finger.y - rig.groundY) / rig.height,
			);
			// An der Seite weicht Mochipo vom Finger weg
			if (zone === "side")
				lean.velocity -= Math.sign(finger.x - rig.groundX) * 2.2 * motion.sway;
			if (options.onPet?.(zone) ?? true)
				react(zone === "head" ? character.onPet : TOUCHES[zone]);
		}
		finger = undefined;
	}

	canvas.addEventListener("pointerdown", onPointerDown);
	canvas.addEventListener("pointermove", onPointerMove);
	canvas.addEventListener("pointerup", onPointerUp);
	canvas.addEventListener("pointercancel", onPointerUp);

	// --- Rechnen ---
	function update(seconds: number, rig: Rig, unit: number) {
		time += seconds;
		const tempo = character.tempo * print.tempo;
		clipTime += seconds * tempo;
		if (reaction && time >= reaction.until) reaction = undefined;

		// Wiederkehrender Laut: einmal je Durchlauf der Haltung
		const loops = Math.floor(clipTime / CLIPS[mood.clip].duration);
		if (loops > loopsHeard) {
			loopsHeard = loops;
			if (repeating) sound.play(repeating, voice);
		}

		// Einfälle: nur wenn Mochipo zufrieden ist und gerade nichts anderes passiert
		if (isContent && !finger && !once && !reaction) {
			// Schaut jemand zu und beschäftigt sich, kommen Einfälle doppelt so oft
			idleIn -= time < attentiveUntil ? seconds * 2 : seconds;
			if (idleIn <= 0) {
				const [from, to] = character.idleEvery;
				idleIn = from + Math.random() * (to - from);
				const picked = pickIdleAct(character, Math.random());
				const act = motion.instead[picked] ?? picked;
				if (act === "look") {
					lookUntil = time + 1.4;
					lookSide = Math.random() < 0.5 ? -1 : 1;
				} else playOnce(act);
			}
		}

		// Haltung: Die einmalige Animation überschreibt nur ihre eigenen Größen der Stimmung
		let targets = sampleClip(CLIPS[mood.clip], clipTime);
		if (once) {
			once.time += seconds * tempo;
			const clip = CLIPS[once.clip];
			if (once.time >= clip.duration) once = undefined;
			else targets = overlayClip(targets, clip, once.time);
		}
		targets = calm(targets, motion);

		const leanIn =
			character.leansIntoTouch && finger
				? clamp(((finger.x - rig.groundX) / rig.width) * 0.24, 0.06)
				: 0;
		const spring = (
			which: Spring,
			target: number,
			stiffness: number,
			damping: number,
		) =>
			stepSpring(
				which,
				target,
				stiffness,
				dampingFor(motion, stiffness, damping),
				seconds,
			);
		spring(
			squash,
			1 + (targets.squash - 1) * character.bounce,
			520 / character.softness,
			17 / character.softness,
		);
		spring(
			lean,
			targets.lean * character.bounce + print.tilt + leanIn,
			300 / character.softness,
			10 / character.softness,
		);
		melt = smooth(melt, targets.melt, 6, seconds);
		puff = smooth(puff, targets.puff, 10, seconds);
		jump = smooth(jump, targets.jump * character.bounce, 70, seconds);
		lids = smooth(lids, targets.eyes, 10, seconds);

		// Delle: folgt dem Finger straff, schwingt nach dem Loslassen aus
		let targetX = 0;
		let targetY = 0;
		if (finger && grabOrigin) {
			targetX = finger.x - grabOrigin.x;
			targetY = finger.y - grabOrigin.y;
			const length = Math.hypot(targetX, targetY);
			const limit = MAX_GRAB * rig.width;
			if (length > limit) {
				targetX *= limit / length;
				targetY *= limit / length;
			}
		}
		const held = finger !== undefined;
		const stiffness = held ? 900 : 380 / character.softness;
		const damping = held ? 45 : 8 / character.softness;
		spring(grabX, targetX, stiffness, damping);
		spring(grabY, targetY, stiffness, damping);

		ripples = ripples
			.map((ripple) => ({ ...ripple, age: ripple.age + seconds }))
			.filter((ripple) => ripple.age < 1.5);

		// Augen: Wechsel des Zustands wie ein Blinzeln – zu, tauschen, auf
		eyes = stepEyes(eyes, reaction?.eyes ?? mood.eyes, seconds);

		// Blinzeln in unregelmäßigen Abständen
		blinkIn -= seconds;
		if (blinkIn <= 0) {
			blink = 0.16;
			blinkIn = print.blinkEvery * (0.6 + Math.random() * 0.8);
		}
		blink = Math.max(0, blink - seconds);

		// Herangetragenes: Je näher es dem Mund kommt, desto weiter geht er auf
		if (watchedScreen)
			watched = toFigure(
				{ clientX: watchedScreen.x, clientY: watchedScreen.y },
				rig,
			);
		let near = 0;
		if (watched && shown && !reaction) {
			const mouthAt = mouthOf(shown);
			const distance = Math.hypot(watched.x - mouthAt.x, watched.y - mouthAt.y);
			near = Math.max(0, Math.min(1, 1.25 - distance / (rig.width * 0.9)));
		}
		expecting = smooth(expecting, near, 10, seconds);

		// Mund: gleitet zur gewünschten Form, atmet bei Bedarf mit
		const restingMouth = MOUTHS[reaction?.mouth ?? mood.mouth];
		const wantedMouth =
			expecting > 0.01
				? mixMouth(restingMouth, EXPECTING_MOUTH, expecting)
				: restingMouth;
		mouth = mixMouth(mouth, wantedMouth, 1 - Math.exp(-12 * seconds));
		breathe = smooth(breathe, reaction ? 0 : (mood.breathe ?? 0), 6, seconds);

		// Effekte blenden weich ein und aus
		for (const name of EFFECT_NAMES) {
			const on =
				!motion.skips.includes(name) &&
				(mood.effects.includes(name) ||
					(reaction?.effects?.includes(name) ?? false));
			effectLevels.set(
				name,
				smooth(effectLevels.get(name) ?? 0, on ? 1 : 0, 5, seconds),
			);
		}

		// Blick: zum Finger, bei einem Einfall zur Seite, sonst geradeaus
		let lookX = 0;
		let lookY = 0;
		const target = finger ?? watched;
		if (target) {
			lookX = (target.x - rig.groundX) * 0.06;
			lookY = (target.y - (rig.groundY + rig.height / 2)) * 0.06;
		} else if (time < lookUntil) lookX = lookSide * 0.012 * unit;
		gazeX = smooth(gazeX, clamp(lookX, 0.012 * unit), 8, seconds);
		gazeY = smooth(gazeY, clamp(lookY, 0.01 * unit), 8, seconds);
	}

	// --- Zeichnen ---
	const point = [0, 0];

	function drawShadow(
		rig: Rig,
		unit: number,
		widthFactor: number,
		lift: number,
	) {
		if (!shadowTexture) return;
		const halfWidth = rig.width * 0.56 * widthFactor * (1 - 0.3 * lift);
		const halfHeight = 0.03 * unit * (1 - 0.3 * lift);
		const y = rig.groundY + 0.004;
		quadPositions.set([
			rig.groundX - halfWidth,
			y - halfHeight,
			rig.groundX + halfWidth,
			y - halfHeight,
			rig.groundX - halfWidth,
			y + halfHeight,
			rig.groundX + halfWidth,
			y + halfHeight,
		]);
		painter.draw(unitQuad, quadPositions, shadowTexture, 0.55 - 0.25 * lift);
	}

	function draw({ figure, rig, unit }: Loaded, layers: readonly Part[]) {
		const pose: Pose = {
			squash: squash.value,
			lean: lean.value,
			melt,
			puff,
			jump,
		};
		const grab: Grab | undefined = grabOrigin
			? {
					x: grabOrigin.x,
					y: grabOrigin.y,
					dx: grabX.value,
					dy: grabY.value,
					radius: GRAB_RADIUS * rig.width,
				}
			: undefined;
		const place = (
			x: number,
			y: number,
			out: Float32Array | number[],
			offset = 0,
		) => deformPoint(rig, pose, grab, ripples, x, y, out, offset);

		drawShadow(
			rig,
			unit,
			(1 / Math.sqrt(Math.max(0.2, pose.squash))) * (1 + 0.42 * melt),
			Math.min(1, Math.max(0, jump) / 0.42),
		);

		const line = tintColor(tint, figure.line);
		const drawGrid = (part: GridPart) => {
			for (let i = 0; i < part.rest.length; i += 2)
				place(part.rest[i] ?? 0, part.rest[i + 1] ?? 0, part.positions, i);
			painter.draw(part.mesh, part.positions, part.texture, 1, tint);
		};
		for (const part of layers) {
			switch (part.kind) {
				case "grid":
					drawGrid(part);
					break;
				case "choice":
					drawGrid(part.options.get(choices[part.id] ?? "") ?? part.first);
					break;
				case "rigid":
					rigidQuad(place, part.anchor, part.box, quadPositions);
					painter.draw(part.mesh, quadPositions, part.texture, 1, tint);
					break;
				case "mouth": {
					// Gezeichnete Kurve, jeder Punkt wandert mit dem Körper. Der Mund atmet im Takt
					// der Haltung: am weitesten offen in der Mitte der Schleife
					const phase = (clipTime / CLIPS[mood.clip].duration) * 2 * Math.PI;
					const breath = breathe * (0.5 - 0.5 * Math.cos(phase));
					// Beim Sprechen geht der Mund im Takt der Silben auf
					const opening = breath + sound.level() * 0.75;
					const geometry = buildMouth(
						opening > 0.001 ? { ...mouth, open: mouth.open + opening } : mouth,
						part.anchor,
						MOUTH_THICKNESS * (0.5 + 0.5 * unit),
						place,
					);
					painter.fill(
						geometry.interior,
						undefined,
						[
							line[0] * MOUTH_INSIDE[0],
							line[1] * MOUTH_INSIDE[1],
							line[2] * MOUTH_INSIDE[2],
						],
						1,
					);
					painter.fill(geometry.tongue, geometry.tongueEdges, TONGUE, 1);
					painter.fill(geometry.outline, geometry.outlineEdges, line, 1);
					break;
				}
				case "eyes": {
					// Die Augen sitzen auf dem Gelee, verzerren sich aber nur zum Teil mit
					const row = eyeRow(part.layer, eyes.shown);
					const blinks = part.layer.states[row]?.blinks ?? false;
					const open = eyeOpening(eyes, blinks, lids, blink > 0);
					for (const eye of part.eyes) {
						eyeQuad(place, eye, open, gazeX, gazeY, quadPositions);
						const uvs = eye.uvs[row];
						if (uvs) painter.setUvs(eye.mesh, uvs);
						painter.draw(eye.mesh, quadPositions, part.texture, 1);
					}
					break;
				}
			}
		}

		// Effekt-Elemente: Der Ankerpunkt wandert mit dem Körper, die Bahn ist frei
		if (!effectsTexture) return;
		for (const name of EFFECT_NAMES) {
			const level = effectLevels.get(name) ?? 0;
			if (level < 0.01) continue;
			for (const particle of sampleEffect(EFFECTS[name], time)) {
				// Benannter Ankerpunkt der Figur, sonst der Ort relativ zum Körper
				const named = particle.anchorName
					? figure.anchors[particle.anchorName]
					: undefined;
				place(
					named ? named[0] : rig.groundX + particle.anchorX * rig.width,
					named ? named[1] : rig.groundY + particle.anchorY * rig.height,
					point,
				);
				const x = (point[0] ?? 0) + particle.x * rig.width;
				const y = (point[1] ?? 0) + particle.y * rig.height;
				const half = (particle.size * rig.width) / 2;
				const cos = Math.cos(particle.rotation) * half;
				const sin = Math.sin(particle.rotation) * half;
				let n = 0;
				for (const sy of [-1, 1]) {
					for (const sx of [-1, 1]) {
						quadPositions[n++] = x + sx * cos - sy * sin;
						quadPositions[n++] = y + sx * sin + sy * cos;
					}
				}
				const uvs = effectUvs[EFFECT_SPRITES.indexOf(particle.sprite)];
				if (uvs) painter.setUvs(effectMesh, uvs);
				painter.draw(
					effectMesh,
					quadPositions,
					effectsTexture,
					particle.alpha * level,
				);
			}
		}
	}

	// --- Schleife und Messung ---
	let handle = 0;
	let last = performance.now();
	let windowStart = last;
	let frames = 0;
	let scriptMs = 0;

	function frame(now: number) {
		const started = performance.now();
		const seconds = Math.min(0.05, Math.max(0, (now - last) / 1000));
		last = now;

		resize();
		if (shown) update(seconds, shown.rig, shown.unit);
		const layers = shownName === undefined ? undefined : parts.get(shownName);
		if (!lost) {
			const size = figureSize(cssWidth, cssHeight) * scale;
			const scaleX = (2 * size) / cssWidth;
			const scaleY = (2 * size) / cssHeight;
			painter.begin(
				scaleX,
				scaleY,
				-0.5 * scaleX,
				1 - 2 * GROUND - (shown?.rig.groundY ?? 0) * scaleY,
			);
			if (shown && layers) draw(shown, layers);
		}

		frames++;
		scriptMs += performance.now() - started;
		if (now - windowStart >= 1000) {
			let bytes = effectsBytes;
			for (const figure of loaded.values()) bytes += figure.bytes;
			options.onStats?.({
				fps: Math.round((frames * 1000) / (now - windowStart)),
				frameMs: Math.round((scriptMs / frames) * 10) / 10,
				kilobytes: Math.round(bytes / 1000),
				width: canvas.width,
				height: canvas.height,
			});
			windowStart = now;
			frames = 0;
			scriptMs = 0;
		}
		handle = requestAnimationFrame(frame);
	}
	handle = requestAnimationFrame(frame);

	function show(
		next: Mood,
		content: boolean,
		cue: CueName,
		repeat = false,
		quiet = false,
	) {
		mood = next;
		repeating = repeat ? cue : undefined;
		loopsHeard = 0;
		if (!quiet) sound.play(cue, voice, 0.12);
		isContent = content;
		clipTime = 0;
		lookUntil = 0;
		once = undefined;
		reaction = undefined;
	}

	async function prepare(figures: readonly string[]): Promise<void> {
		// Effekte sind Beiwerk: Fehlen sie, steht die Figur trotzdem da. Der nächste Aufruf versucht es neu
		effectsLoading ??= loadEffects().catch((error: unknown) => {
			effectsLoading = undefined;
			console.error(error);
		});
		const effects = effectsLoading.then(() => {
			if (destroyed || lost || effectsTexture || !effectsImage) return;
			effectsTexture = painter.createTexture(effectsImage);
		});
		const pending = figures.map((name) => {
			let figure = loading.get(name);
			if (!figure) {
				figure = loadFigure(name);
				loading.set(name, figure);
				// Ein gescheiterter Versuch soll den nächsten nicht blockieren
				figure.catch(() => loading.delete(name));
			}
			return figure.then((ready) => {
				if (destroyed || loaded.has(name)) return;
				loaded.set(name, ready);
				if (!lost) parts.set(name, buildParts(ready));
			});
		});
		// Was geladen ist, wird gezeigt – auch wenn eine andere Figur gescheitert ist
		const results = await Promise.allSettled([effects, ...pending]);
		applyLook();
		for (const result of results)
			if (result.status === "rejected") throw result.reason;
	}

	return {
		prepare,
		setLook(look) {
			wanted = look;
			applyLook();
			if (look && !loaded.has(look.figure))
				void prepare([look.figure]).catch((error: unknown) => {
					console.error(error);
				});
		},
		setMood(name, quiet = false) {
			const { cue, repeat } = MOOD_CUES[name];
			show(MOODS[name], name === "content", cue, repeat, quiet);
		},
		shuffle() {
			const cues = (Object.keys(CUES) as CueName[]).filter((name) =>
				CUES[name].some((note) => note.kind === "voice"),
			);
			const cue = cues[Math.floor(Math.random() * cues.length)] ?? "hum";
			show(randomMood(Math.random), false, cue);
		},
		react,
		setMotion(name) {
			motion = MOTIONS[name];
			if (!motion.ripples) ripples = [];
		},
		locate() {
			if (!shown) return undefined;
			const { rig } = shown;
			const mouthAt = mouthOf(shown);
			const topLeft = toScreen(
				rig.groundX - rig.width / 2,
				rig.groundY + rig.height,
				rig,
			);
			const bottomRight = toScreen(
				rig.groundX + rig.width / 2,
				rig.groundY,
				rig,
			);
			return {
				mouth: toScreen(mouthAt.x, mouthAt.y, rig),
				body: {
					left: topLeft.x,
					top: topLeft.y,
					right: bottomRight.x,
					bottom: bottomRight.y,
				},
			};
		},
		watch(point) {
			watchedScreen = point;
			if (!point) watched = undefined;
			attentiveUntil = time + ATTENTION_SECONDS;
		},
		attend() {
			attentiveUntil = time + ATTENTION_SECONDS;
		},
		demo() {
			// Altes verstummen lassen, damit sich zwei Hörproben nicht mischen
			sound.hush();
			sound.play("hum", voice, 0);
			sound.play("giggle", voice, 0.55);
			sound.play("coo", voice, 1.3);
		},
		setCharacter(name) {
			character = CHARACTERS[name];
			print = fingerprint(character.seed);
			voice = voiceNow();
			idleIn = 1.5;
		},
		destroy() {
			destroyed = true;
			cancelAnimationFrame(handle);
			canvas.removeEventListener("pointerdown", onPointerDown);
			canvas.removeEventListener("pointermove", onPointerMove);
			canvas.removeEventListener("pointerup", onPointerUp);
			canvas.removeEventListener("pointercancel", onPointerUp);
			canvas.removeEventListener("webglcontextlost", onContextLost);
			canvas.removeEventListener("webglcontextrestored", onContextRestored);
			// Grafikspeicher sofort freigeben, nicht erst beim Aufräumen des Browsers
			painter.gl.getExtension("WEBGL_lose_context")?.loseContext();
		},
	};
}
