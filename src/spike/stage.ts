/**
 * Bühne des Grafik-Durchstichs (M0.8): lädt die Ebenen, rechnet je Bild die Haltung aus
 * und zeichnet sie mit WebGL. Zum Vergleich spielt sie dieselbe Figur als vorgerenderte
 * Bildfolge ab (alter Plan).
 */
import { CLIPS, type ClipName, sampleClip } from "./clips";
import {
	deformPoint,
	type Grab,
	type Pose,
	type Ripple,
	rigFromBox,
	type Spring,
	stepSpring,
} from "./deform";
import { createPainter, gridGeometry, QUAD_INDICES } from "./gl";

export type Mode = "layers" | "sprite";

export interface Stats {
	/** Gezeichnete Bilder pro Sekunde. */
	readonly fps: number;
	/** Mittlere Rechenzeit je Bild in Millisekunden (Skript, ohne Grafikkarte). */
	readonly frameMs: number;
	/** Geladene Bilddaten der aktuellen Darstellung in Kilobyte. */
	readonly kilobytes: number;
	readonly width: number;
	readonly height: number;
}

export interface Stage {
	setClip(name: ClipName): void;
	setMode(mode: Mode): void;
	destroy(): void;
}

/** Aus `blender/durchstich.py`: Lage von Körper und Augen in den Bildern. */
interface Meta {
	readonly body: readonly number[];
	readonly eyes: readonly (readonly number[])[];
	readonly sprite: {
		readonly columns: number;
		readonly count: number;
		readonly fps: number;
		readonly body: readonly number[];
	};
}

const GRID_CELLS = 24;
/** Boden der Figur: Anteil der Höhe von oben. */
const GROUND = 0.62;
const MAX_PIXEL_RATIO = 3;
/** Die Figur ist so breit wie die Szene, höchstens aber 9/16 ihrer Höhe (Querformat, Desktop). */
const FIGURE_PER_HEIGHT = 9 / 16;
const figureSize = (width: number, height: number) =>
	Math.min(width, height * FIGURE_PER_HEIGHT);
const MAX_GRAB = 0.14;

const smooth = (from: number, to: number, rate: number, seconds: number) =>
	from + (to - from) * (1 - Math.exp(-rate * seconds));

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

export async function createStage(
	canvas: HTMLCanvasElement,
	onStats: (stats: Stats) => void,
	/** Meldet, wenn die Bühne von selbst die Animation wechselt (Ende einer einmaligen). */
	onClip: (name: ClipName) => void,
): Promise<Stage> {
	const base = `${import.meta.env.BASE_URL}durchstich/`;
	const url = (name: string) => `${base}${name}`;
	const painter = createPainter(canvas);

	const [meta, bodyTexture, faceTexture, eyesTexture, spriteTexture] =
		await Promise.all([
			fetch(url("ebenen.json")).then((r) => r.json() as Promise<Meta>),
			painter.loadTexture(url("koerper.webp")),
			painter.loadTexture(url("gesicht.webp")),
			painter.loadTexture(url("augen.webp")),
			painter.loadTexture(url("huepfen.webp")),
		]);
	const shadowTexture = painter.textureFromCanvas(shadowCanvas());
	const bytes: Record<Mode, number> = {
		layers:
			loadedBytes(url("koerper.webp")) +
			loadedBytes(url("gesicht.webp")) +
			loadedBytes(url("augen.webp")),
		sprite: loadedBytes(url("huepfen.webp")),
	};

	const rig = rigFromBox(meta.body);

	// --- Geometrie ---
	const grid = gridGeometry(GRID_CELLS);
	const gridMesh = painter.createMesh(grid.uvs, grid.indices);
	const gridPositions = new Float32Array(grid.uvs.length);

	const quadUvs = (box: readonly number[]) => {
		const [left = 0, bottom = 0, right = 1, top = 1] = box;
		return new Float32Array([
			left,
			bottom,
			right,
			bottom,
			left,
			top,
			right,
			top,
		]);
	};
	const eyes = meta.eyes.map((box) => {
		const [left = 0, bottom = 0, right = 1, top = 1] = box;
		return {
			x: (left + right) / 2,
			y: (bottom + top) / 2,
			halfWidth: (right - left) / 2,
			halfHeight: (top - bottom) / 2,
			mesh: painter.createMesh(quadUvs(box), QUAD_INDICES),
		};
	});
	const unitQuad = painter.createMesh(quadUvs([0, 0, 1, 1]), QUAD_INDICES);
	const spriteMesh = painter.createMesh(quadUvs([0, 0, 1, 1]), QUAD_INDICES);
	const quadPositions = new Float32Array(8);

	// Bildfolge so legen, dass ihr Körper genau auf dem Körper der Ebenen steht
	const spriteRig = rigFromBox(meta.sprite.body);
	const spriteScale = rig.width / spriteRig.width;
	const spritePositions = new Float32Array(8);
	for (const [i, [u, v]] of (
		[
			[0, 0],
			[1, 0],
			[0, 1],
			[1, 1],
		] as const
	).entries()) {
		spritePositions[i * 2] =
			rig.groundX + (u - spriteRig.groundX) * spriteScale;
		spritePositions[i * 2 + 1] =
			rig.groundY + (v - spriteRig.groundY) * spriteScale;
	}
	const spriteRows = Math.ceil(meta.sprite.count / meta.sprite.columns);

	// --- Zustand ---
	let mode: Mode = "layers";
	let clipName: ClipName = "idle";
	let clipTime = 0;
	let spriteTime = 0;
	const squash: Spring = { value: 1, velocity: 0 };
	const lean: Spring = { value: 0, velocity: 0 };
	let melt = 0;
	let puff = 0;
	let jump = 0;
	let eyesOpen = 1;
	let blinkIn = 2;
	let blink = 0;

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

	function onPointerDown(event: PointerEvent) {
		if (mode !== "layers" || activePointer !== undefined) return;
		if (event.button !== 0) return;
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
			// Antippen = Streicheln: Welle vom Finger aus, dazu ein kleiner Stups
			ripples.push({ x: finger.x, y: finger.y, age: 0, strength: 0.022 });
			squash.velocity -= 1.6;
		}
		finger = undefined;
	}

	canvas.addEventListener("pointerdown", onPointerDown);
	canvas.addEventListener("pointermove", onPointerMove);
	canvas.addEventListener("pointerup", onPointerUp);
	canvas.addEventListener("pointercancel", onPointerUp);

	// --- Rechnen ---
	function update(seconds: number) {
		clipTime += seconds;
		spriteTime += seconds;
		const clip = CLIPS[clipName];
		if (!clip.loop && clipTime >= clip.duration) {
			clipName = "idle";
			clipTime = 0;
			onClip(clipName);
		}
		const targets = sampleClip(CLIPS[clipName], clipTime);

		stepSpring(squash, targets.squash, 520, 17, seconds);
		stepSpring(lean, targets.lean, 300, 10, seconds);
		melt = smooth(melt, targets.melt, 6, seconds);
		puff = smooth(puff, targets.puff, 10, seconds);
		jump = smooth(jump, targets.jump, 70, seconds);
		eyesOpen = smooth(eyesOpen, targets.eyes, 10, seconds);

		// Delle: folgt dem Finger straff, schwingt nach dem Loslassen aus
		let targetX = 0;
		let targetY = 0;
		if (finger && grabOrigin) {
			targetX = finger.x - grabOrigin.x;
			targetY = finger.y - grabOrigin.y;
			const length = Math.hypot(targetX, targetY);
			if (length > MAX_GRAB) {
				targetX *= MAX_GRAB / length;
				targetY *= MAX_GRAB / length;
			}
		}
		const held = finger !== undefined;
		stepSpring(grabX, targetX, held ? 900 : 380, held ? 45 : 8, seconds);
		stepSpring(grabY, targetY, held ? 900 : 380, held ? 45 : 8, seconds);

		ripples = ripples
			.map((ripple) => ({ ...ripple, age: ripple.age + seconds }))
			.filter((ripple) => ripple.age < 1.5);

		// Blinzeln in unregelmäßigen Abständen
		blinkIn -= seconds;
		if (blinkIn <= 0) {
			blink = 0.16;
			blinkIn = 2.5 + Math.random() * 3.5;
		}
		blink = Math.max(0, blink - seconds);

		// Blick: zum Finger, sonst ruhig wandernd
		const lookX = finger ? (finger.x - rig.groundX) * 0.06 : 0;
		const lookY = finger
			? (finger.y - (rig.groundY + rig.height / 2)) * 0.06
			: 0;
		gazeX = smooth(gazeX, Math.max(-0.012, Math.min(0.012, lookX)), 8, seconds);
		gazeY = smooth(gazeY, Math.max(-0.01, Math.min(0.01, lookY)), 8, seconds);
	}

	// --- Zeichnen ---
	const point = [0, 0];
	const pointX = [0, 0];
	const pointY = [0, 0];

	function setQuad(
		centerX: number,
		centerY: number,
		halfWidth: number,
		halfHeight: number,
	) {
		quadPositions.set([
			centerX - halfWidth,
			centerY - halfHeight,
			centerX + halfWidth,
			centerY - halfHeight,
			centerX - halfWidth,
			centerY + halfHeight,
			centerX + halfWidth,
			centerY + halfHeight,
		]);
	}

	function drawShadow(widthFactor: number, lift: number) {
		setQuad(
			rig.groundX,
			rig.groundY + 0.004,
			rig.width * 0.56 * widthFactor * (1 - 0.3 * lift),
			0.03 * (1 - 0.3 * lift),
		);
		painter.draw(unitQuad, quadPositions, shadowTexture, 0.55 - 0.25 * lift);
	}

	function drawLayers() {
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
					radius: 0.2,
				}
			: undefined;

		drawShadow(
			(1 / Math.sqrt(Math.max(0.2, pose.squash))) * (1 + 0.42 * melt),
			Math.min(1, jump / 0.42),
		);

		for (let i = 0; i < grid.uvs.length; i += 2) {
			deformPoint(
				rig,
				pose,
				grab,
				ripples,
				grid.uvs[i] ?? 0,
				grid.uvs[i + 1] ?? 0,
				gridPositions,
				i,
			);
		}
		painter.draw(gridMesh, gridPositions, bodyTexture, 1);
		painter.draw(gridMesh, gridPositions, faceTexture, 1);

		// Augen: sitzen auf dem Gelee, verzerren sich aber nur zum Teil mit
		const step = 0.01;
		const follow = 0.6;
		const open = Math.max(0.06, eyesOpen * (blink > 0 ? 0.06 : 1));
		for (const eye of eyes) {
			deformPoint(rig, pose, grab, ripples, eye.x, eye.y, point);
			deformPoint(rig, pose, grab, ripples, eye.x + step, eye.y, pointX);
			deformPoint(rig, pose, grab, ripples, eye.x, eye.y + step, pointY);
			const [cx = 0, cy = 0] = point;
			const ax = 1 + (((pointX[0] ?? 0) - cx) / step - 1) * follow;
			const ay = (((pointX[1] ?? 0) - cy) / step) * follow;
			const bx = (((pointY[0] ?? 0) - cx) / step) * follow;
			const by = 1 + (((pointY[1] ?? 0) - cy) / step - 1) * follow;
			let n = 0;
			for (const sy of [-1, 1]) {
				for (const sx of [-1, 1]) {
					const ox = sx * eye.halfWidth;
					const oy = sy * eye.halfHeight * open;
					quadPositions[n++] = cx + gazeX + ax * ox + bx * oy;
					quadPositions[n++] = cy + gazeY + ay * ox + by * oy;
				}
			}
			painter.draw(eye.mesh, quadPositions, eyesTexture, 1);
		}
	}

	function drawSprite() {
		drawShadow(1, 0);
		const frame = Math.floor(spriteTime * meta.sprite.fps) % meta.sprite.count;
		const column = frame % meta.sprite.columns;
		const row = Math.floor(frame / meta.sprite.columns);
		painter.setUvs(
			spriteMesh,
			quadUvs([
				column / meta.sprite.columns,
				1 - (row + 1) / spriteRows,
				(column + 1) / meta.sprite.columns,
				1 - row / spriteRows,
			]),
		);
		painter.draw(spriteMesh, spritePositions, spriteTexture, 1);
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
		if (mode === "layers") drawLayers();
		else drawSprite();

		frames++;
		scriptMs += performance.now() - started;
		if (now - windowStart >= 1000) {
			onStats({
				fps: Math.round((frames * 1000) / (now - windowStart)),
				frameMs: Math.round((scriptMs / frames) * 10) / 10,
				kilobytes: Math.round(bytes[mode] / 1024),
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

	return {
		setClip(name) {
			clipName = name;
			clipTime = 0;
		},
		setMode(next) {
			mode = next;
			spriteTime = 0;
			finger = undefined;
			activePointer = undefined;
		},
		destroy() {
			cancelAnimationFrame(handle);
			canvas.removeEventListener("pointerdown", onPointerDown);
			canvas.removeEventListener("pointermove", onPointerMove);
			canvas.removeEventListener("pointerup", onPointerUp);
			canvas.removeEventListener("pointercancel", onPointerUp);
		},
	};
}
