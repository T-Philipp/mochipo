/**
 * Bühne der Werkbank (M0.8, M0.6): lädt die Ebenen, rechnet je Bild Haltung und Ausdruck
 * aus und zeichnet sie mit WebGL – Körper und Gesicht als verformtes Gitter, Augen an
 * Ankerpunkten, Mund als gezeichnete Kurve, Effekt-Elemente als kleine Bilder.
 */
import type { Sound } from "./audio";
import {
	CHARACTERS,
	type Character,
	type CharacterName,
	fingerprint,
	pickIdleAct,
	type Reaction,
} from "./character";
import { CLIPS, type ClipName, overlayClip, sampleClip } from "./clips";
import {
	deformPoint,
	type Grab,
	type Pose,
	REFERENCE_WIDTH,
	type Ripple,
	rigFromBox,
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
	buildMouth,
	type EyeState,
	MOUTHS,
	type MouthShape,
	mixMouth,
	mouthAnchorFromBox,
} from "./face";
import { eyeRow, eyeUvs, type FormName, parseFigure } from "./figure";
import { createPainter, gridGeometry, QUAD_INDICES } from "./gl";
import { MOODS, type Mood, type MoodName, randomMood } from "./moods";
import { CLIP_CUES, CUES, type CueName, MOOD_CUES, voiceFor } from "./sounds";

export interface Stats {
	/** Gezeichnete Bilder pro Sekunde. */
	readonly fps: number;
	/** Mittlere Rechenzeit je Bild in Millisekunden (Skript, ohne Grafikkarte). */
	readonly frameMs: number;
	/** Geladene Bilddaten in Kilobyte. */
	readonly kilobytes: number;
	readonly width: number;
	readonly height: number;
}

export interface Stage {
	/** `quiet`: ohne den Laut der Stimmung, wenn gleich eine Reaktion mit eigenem Laut folgt. */
	setMood(name: MoodName, quiet?: boolean): void;
	/** Würfelt eine beliebige Kombination aus dem Baukasten. */
	shuffle(): void;
	setCharacter(name: CharacterName): void;
	/** Kurze Reaktion über der aktuellen Stimmung: Ausdruck, Animation, Laut. */
	react(reaction: Reaction): void;
	/** Spielt drei Laute nacheinander, um ein Klangbild zu beurteilen. */
	demo(): void;
	destroy(): void;
}

const GRID_CELLS = 24;
/** Boden der Figur: Anteil der Höhe von oben. */
const GROUND = 0.62;
const MAX_PIXEL_RATIO = 3;
/** Größte Auslenkung der Delle und ihr Radius, in Körperbreiten. */
const MAX_GRAB = 0.2;
const GRAB_RADIUS = 0.29;
/** Die Figur ist so breit wie die Szene, höchstens aber 9/16 ihrer Höhe (Querformat, Desktop). */
const FIGURE_PER_HEIGHT = 9 / 16;
/** Strichstärke des Mundes in Bildkoordinaten, passend zur Kontur aus Blender. */
const MOUTH_THICKNESS = 0.0115;
/** Das Mundinnere ist die abgedunkelte Kontur; die Anteile ergeben bei Testrender 04 das frühere Dunkelblau. */
const MOUTH_INSIDE = [0.417, 0.435, 0.52] as const;
const TONGUE = [240, 142, 164] as const;
/** Dauer des Wechsels zwischen zwei Augenzuständen: zu, tauschen, auf. */
const EYE_SWAP = 0.16;

/**
 * Anteil der Szene, den das Bild der Figur einnimmt. Vorläufig: Die endgültige Größe
 * entscheidet der Entwurf von UI und UX.
 */
const FIGURE_SCALE = 0.72;
const figureSize = (width: number, height: number) =>
	Math.min(width, height * FIGURE_PER_HEIGHT) * FIGURE_SCALE;
const smooth = (from: number, to: number, rate: number, seconds: number) =>
	from + (to - from) * (1 - Math.exp(-rate * seconds));
const clamp = (value: number, limit: number) =>
	Math.max(-limit, Math.min(limit, value));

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

export async function createStage(
	canvas: HTMLCanvasElement,
	form: FormName,
	sound: Sound,
	onStats: (stats: Stats) => void,
	/** Antippen ist Streicheln; `false` heißt abgelehnt, dann keine Freude. */
	onPet: () => boolean = () => true,
): Promise<Stage> {
	const base = `${import.meta.env.BASE_URL}durchstich/`;
	const folder = `${base}figuren/${form}/`;
	const painter = createPainter(canvas);

	// Die Beschreibung der Figur sagt, welche Bilder es gibt; nichts davon ist fest verdrahtet
	const load = async () => {
		const described = parseFigure(
			await fetch(`${folder}figur.json`).then(
				(r) => r.json() as Promise<unknown>,
			),
		);
		const textures = await Promise.all([
			Promise.all(
				described.layers.map((layer) =>
					painter.loadTexture(folder + layer.image),
				),
			),
			painter.loadTexture(folder + described.eyes.image),
			painter.loadTexture(`${base}effekte.webp`),
		]);
		return [described, ...textures] as const;
	};
	const [figure, layerTextures, eyesTexture, effectsTexture] =
		await load().catch((error: unknown) => {
			// Scheitert das Laden, den Grafik-Kontext nicht liegen lassen
			painter.gl.getExtension("WEBGL_lose_context")?.loseContext();
			throw error;
		});
	for (const skipped of figure.skipped)
		console.warn(`Figur ${figure.id}: Ebene „${skipped}“ übersprungen`);
	const shadowTexture = painter.textureFromCanvas(shadowCanvas());
	const kilobytes = Math.round(
		[
			...figure.layers.map((layer) => folder + layer.image),
			folder + figure.eyes.image,
			`${base}effekte.webp`,
		].reduce((sum, image) => sum + loadedBytes(image), 0) / 1000,
	);

	const rig = rigFromBox(figure.body);
	const mouthAnchor = mouthAnchorFromBox(figure.mouth);
	/** Größe der Figur im Verhältnis zur Figur aus Testrender 04. */
	const unit = rig.width / REFERENCE_WIDTH;
	const mouthThickness = MOUTH_THICKNESS * (0.5 + 0.5 * unit);
	const mouthInside = [
		figure.line[0] * MOUTH_INSIDE[0],
		figure.line[1] * MOUTH_INSIDE[1],
		figure.line[2] * MOUTH_INSIDE[2],
	] as const;

	// --- Geometrie ---
	const grid = gridGeometry(GRID_CELLS);
	const gridMesh = painter.createMesh(grid.uvs, grid.indices);
	const gridPositions = new Float32Array(grid.uvs.length);
	const unitQuad = painter.createMesh(quadUvs([0, 0, 1, 1]), QUAD_INDICES);
	const quadPositions = new Float32Array(8);

	// Augen: Das Bild zeigt je Zeile einen Zustand; welcher Teil zu welchem Auge gehört, sagt die Figur
	const eyes = figure.eyes.centers.map(([x, y], index) => {
		const [left, bottom, right, top] =
			figure.eyes.boxes[index] ?? figure.eyes.region;
		return {
			x,
			y,
			// Ecken des Bildausschnitts relativ zur Augenmitte
			left: left - x,
			right: right - x,
			bottom: bottom - y,
			top: top - y,
			mesh: painter.createMesh(quadUvs([0, 0, 1, 1]), QUAD_INDICES),
			uvs: figure.eyes.states.map((_, row) =>
				quadUvs(eyeUvs(figure, index, row)),
			),
		};
	});

	// Effekt-Elemente: ein Bild je Spalte
	const effectMesh = painter.createMesh(quadUvs([0, 0, 1, 1]), QUAD_INDICES);
	const effectUvs = EFFECT_SPRITES.map((_, column) =>
		quadUvs([
			column / EFFECT_SPRITES.length,
			0,
			(column + 1) / EFFECT_SPRITES.length,
			1,
		]),
	);
	const effectNames = Object.keys(EFFECTS) as EffectName[];

	// --- Zustand ---
	let mood: Mood = MOODS.content;
	let isContent = true;
	let character: Character = CHARACTERS.calm;
	let print = fingerprint(character.seed);
	const voiceNow = () =>
		voiceFor(unit, character.voice, character.tempo * print.tempo, print.voice);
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
	let lookUntil = 0;
	let lookSide = 1;

	const squash: Spring = { value: 1, velocity: 0 };
	const lean: Spring = { value: 0, velocity: 0 };
	let melt = 0;
	let puff = 0;
	let jump = 0;
	let eyesOpen = 1;
	let blinkIn = 2;
	let blink = 0;
	let shownEyes: EyeState = "open";
	let eyeSwap = 0;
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

	/** Zeiger-Position in Bildkoordinaten der Ebenen. */
	function toFigure(event: PointerEvent) {
		const rect = canvas.getBoundingClientRect();
		const size = figureSize(rect.width, rect.height);
		return {
			x: 0.5 + (event.clientX - rect.left - rect.width / 2) / size,
			y:
				rig.groundY +
				(rect.height * GROUND - (event.clientY - rect.top)) / size,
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
		if (activePointer !== undefined || event.button !== 0) return;
		const point = toFigure(event);
		const dx = (point.x - rig.groundX) / (rig.width * 0.52);
		const dy = (point.y - (rig.groundY + rig.height / 2)) / (rig.height * 0.55);
		if (dx * dx + dy * dy > 1) return;
		canvas.setPointerCapture(event.pointerId);
		activePointer = event.pointerId;
		grabOrigin = point;
		finger = point;
		fingerMoved = 0;
		grabX.value = 0;
		grabY.value = 0;
		grabX.velocity = 0;
		grabY.velocity = 0;
	}

	function onPointerMove(event: PointerEvent) {
		if (event.pointerId !== activePointer || !finger || !grabOrigin) return;
		const point = toFigure(event);
		fingerMoved += Math.hypot(point.x - finger.x, point.y - finger.y);
		finger = point;
	}

	function onPointerUp(event: PointerEvent) {
		if (event.pointerId !== activePointer) return;
		activePointer = undefined;
		if (!finger || !grabOrigin) return;
		if (event.type === "pointerup" && fingerMoved < 0.02) {
			// Antippen = Streicheln: Welle vom Finger aus, ein kleiner Stups, Reaktion nach Charakter
			ripples.push({
				x: finger.x,
				y: finger.y,
				age: 0,
				strength: 0.022 * unit,
			});
			squash.velocity -= 1.6;
			sound.play("blub", voice);
			if (onPet()) react(character.onPet);
		}
		finger = undefined;
	}

	canvas.addEventListener("pointerdown", onPointerDown);
	canvas.addEventListener("pointermove", onPointerMove);
	canvas.addEventListener("pointerup", onPointerUp);
	canvas.addEventListener("pointercancel", onPointerUp);

	// --- Rechnen ---
	function update(seconds: number) {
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
			idleIn -= seconds;
			if (idleIn <= 0) {
				const [from, to] = character.idleEvery;
				idleIn = from + Math.random() * (to - from);
				const act = pickIdleAct(character, Math.random());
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

		const leanIn =
			character.leansIntoTouch && finger
				? clamp(((finger.x - rig.groundX) / rig.width) * 0.24, 0.06)
				: 0;
		stepSpring(
			squash,
			1 + (targets.squash - 1) * character.bounce,
			520 / character.softness,
			17 / character.softness,
			seconds,
		);
		stepSpring(
			lean,
			targets.lean * character.bounce + print.tilt + leanIn,
			300 / character.softness,
			10 / character.softness,
			seconds,
		);
		melt = smooth(melt, targets.melt, 6, seconds);
		puff = smooth(puff, targets.puff, 10, seconds);
		jump = smooth(jump, targets.jump * character.bounce, 70, seconds);
		eyesOpen = smooth(eyesOpen, targets.eyes, 10, seconds);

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
		stepSpring(grabX, targetX, stiffness, damping, seconds);
		stepSpring(grabY, targetY, stiffness, damping, seconds);

		ripples = ripples
			.map((ripple) => ({ ...ripple, age: ripple.age + seconds }))
			.filter((ripple) => ripple.age < 1.5);

		// Augen: Wechsel des Zustands wie ein Blinzeln – zu, tauschen, auf
		const wantedEyes = reaction?.eyes ?? mood.eyes;
		if (eyeSwap > 0) {
			const before = eyeSwap;
			eyeSwap = Math.max(0, eyeSwap - seconds);
			if (before > EYE_SWAP / 2 && eyeSwap <= EYE_SWAP / 2)
				shownEyes = wantedEyes;
		} else if (shownEyes !== wantedEyes) eyeSwap = EYE_SWAP;

		// Blinzeln in unregelmäßigen Abständen, nur mit offenen Augen
		blinkIn -= seconds;
		if (blinkIn <= 0) {
			blink = 0.16;
			blinkIn = print.blinkEvery * (0.6 + Math.random() * 0.8);
		}
		blink = Math.max(0, blink - seconds);

		// Mund: gleitet zur gewünschten Form, atmet bei Bedarf mit
		const wantedMouth = MOUTHS[reaction?.mouth ?? mood.mouth];
		mouth = mixMouth(mouth, wantedMouth, 1 - Math.exp(-12 * seconds));
		breathe = smooth(breathe, reaction ? 0 : (mood.breathe ?? 0), 6, seconds);

		// Effekte blenden weich ein und aus
		const wantedEffects = new Set<EffectName>([
			...mood.effects,
			...(reaction?.effects ?? []),
		]);
		for (const name of effectNames) {
			const level = smooth(
				effectLevels.get(name) ?? 0,
				wantedEffects.has(name) ? 1 : 0,
				5,
				seconds,
			);
			effectLevels.set(name, level);
		}

		// Blick: zum Finger, bei einem Einfall zur Seite, sonst geradeaus
		let lookX = 0;
		let lookY = 0;
		if (finger) {
			lookX = (finger.x - rig.groundX) * 0.06;
			lookY = (finger.y - (rig.groundY + rig.height / 2)) * 0.06;
		} else if (time < lookUntil) lookX = lookSide * 0.012 * unit;
		gazeX = smooth(gazeX, clamp(lookX, 0.012 * unit), 8, seconds);
		gazeY = smooth(gazeY, clamp(lookY, 0.01 * unit), 8, seconds);
	}

	// --- Zeichnen ---
	const point = [0, 0];
	const pointX = [0, 0];
	const pointY = [0, 0];

	function drawShadow(widthFactor: number, lift: number) {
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

	function draw() {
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
		const transform = (
			x: number,
			y: number,
			out: Float32Array | number[],
			offset = 0,
		) => deformPoint(rig, pose, grab, ripples, x, y, out, offset);

		drawShadow(
			(1 / Math.sqrt(Math.max(0.2, pose.squash))) * (1 + 0.42 * melt),
			Math.min(1, Math.max(0, jump) / 0.42),
		);

		// Alle Ebenen der Figur: dasselbe verformte Gitter, in der Reihenfolge der Beschreibung
		for (let i = 0; i < grid.uvs.length; i += 2)
			transform(grid.uvs[i] ?? 0, grid.uvs[i + 1] ?? 0, gridPositions, i);
		for (const texture of layerTextures)
			painter.draw(gridMesh, gridPositions, texture, 1);

		// Mund: gezeichnete Kurve, jeder Punkt wandert mit dem Körper
		// Der Mund atmet im Takt der Haltung: am weitesten offen in der Mitte der Schleife
		const phase = (clipTime / CLIPS[mood.clip].duration) * 2 * Math.PI;
		const breath = breathe * (0.5 - 0.5 * Math.cos(phase));
		// Beim Sprechen geht der Mund im Takt der Silben auf
		const opening = breath + sound.level() * 0.75;
		const geometry = buildMouth(
			opening > 0.001 ? { ...mouth, open: mouth.open + opening } : mouth,
			mouthAnchor,
			mouthThickness,
			transform,
		);
		painter.fill(geometry.interior, mouthInside, 1);
		painter.fill(geometry.tongue, TONGUE, 1);
		painter.fill(geometry.outline, figure.line, 1);

		// Augen: sitzen auf dem Gelee, verzerren sich aber nur zum Teil mit
		const step = 0.01;
		const follow = 0.6;
		const swap = eyeSwap > 0 ? Math.abs(1 - (2 * eyeSwap) / EYE_SWAP) : 1;
		const lid = shownEyes === "open" ? eyesOpen * (blink > 0 ? 0.06 : 1) : 1;
		const open = Math.max(0.06, lid * swap);
		const row = eyeRow(figure, shownEyes);
		for (const eye of eyes) {
			transform(eye.x, eye.y, point);
			transform(eye.x + step, eye.y, pointX);
			transform(eye.x, eye.y + step, pointY);
			const [cx = 0, cy = 0] = point;
			const ax = 1 + (((pointX[0] ?? 0) - cx) / step - 1) * follow;
			const ay = (((pointX[1] ?? 0) - cy) / step) * follow;
			const bx = (((pointY[0] ?? 0) - cx) / step) * follow;
			const by = 1 + (((pointY[1] ?? 0) - cy) / step - 1) * follow;
			let n = 0;
			for (const oy of [eye.bottom * open, eye.top * open]) {
				for (const ox of [eye.left, eye.right]) {
					quadPositions[n++] = cx + gazeX + ax * ox + bx * oy;
					quadPositions[n++] = cy + gazeY + ay * ox + by * oy;
				}
			}
			const uvs = eye.uvs[row];
			if (uvs) painter.setUvs(eye.mesh, uvs);
			painter.draw(eye.mesh, quadPositions, eyesTexture, 1);
		}

		// Effekt-Elemente: Der Ankerpunkt wandert mit dem Körper, die Bahn ist frei
		for (const name of effectNames) {
			const level = effectLevels.get(name) ?? 0;
			if (level < 0.01) continue;
			for (const particle of sampleEffect(EFFECTS[name], time)) {
				// Benannter Ankerpunkt der Figur, sonst der Ort relativ zum Körper
				const named = particle.anchorName
					? figure.anchors[particle.anchorName]
					: undefined;
				transform(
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
		update(seconds);
		const size = figureSize(cssWidth, cssHeight);
		const scaleX = (2 * size) / cssWidth;
		const scaleY = (2 * size) / cssHeight;
		painter.begin(
			scaleX,
			scaleY,
			-0.5 * scaleX,
			1 - 2 * GROUND - rig.groundY * scaleY,
		);
		draw();

		frames++;
		scriptMs += performance.now() - started;
		if (now - windowStart >= 1000) {
			onStats({
				fps: Math.round((frames * 1000) / (now - windowStart)),
				frameMs: Math.round((scriptMs / frames) * 10) / 10,
				kilobytes,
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

	return {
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
			cancelAnimationFrame(handle);
			canvas.removeEventListener("pointerdown", onPointerDown);
			canvas.removeEventListener("pointermove", onPointerMove);
			canvas.removeEventListener("pointerup", onPointerUp);
			canvas.removeEventListener("pointercancel", onPointerUp);
			// Grafikspeicher sofort freigeben, nicht erst beim Aufräumen des Browsers
			painter.gl.getExtension("WEBGL_lose_context")?.loseContext();
		},
	};
}
