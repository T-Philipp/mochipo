/**
 * Bühne der Szene: lädt Figuren im Ebenen-Format, rechnet je Bild Haltung und Ausdruck aus und
 * zeichnet mit WebGL 2 – Schatten, die Ebenen der Figur in ihrer Reihenfolge (verformte Gitter,
 * starre Bilder, Augen, gezeichneter Mund), was auf dem Körper liegt, Effekte, Gegenstände und
 * die großen Momente.
 *
 * Es gibt eine Zeichenfläche für alle Figuren. Eine Figur lädt, sobald sie gezeigt werden soll,
 * und bleibt, bis die Oberfläche sie freigibt (`keepFigures`). Geht der Grafik-Kontext verloren,
 * baut die Bühne Gitter und Texturen aus den Bildern im Speicher neu auf.
 *
 * Die Schnittstelle steht in `stage-api.ts`. Was sich ohne Zustand der Bühne rechnen lässt, steht
 * in reinen Modulen daneben: Umrechnungen (`view.ts`), Gefühl der Bewegung (`feel.ts`), was auf
 * dem Körper liegt (`marks.ts`, `spots.ts`), Ei und Momente (`egg.ts`, `moments.ts`).
 */
import { clamp } from "../core/math";
import {
	CHARACTERS,
	type Character,
	fingerprint,
	pickIdleAct,
	TOUCHES,
	type TouchZone,
	touchZone,
} from "./character";
import {
	CLIPS,
	type Clip,
	type ClipName,
	overlayClip,
	sampleClip,
} from "./clips";
import {
	type Color,
	combined,
	diagonal,
	shaded,
	type Tint,
	times,
	tintColor,
	tintMatrix,
} from "./color";
import {
	bodyBox,
	deformPoint,
	type Grab,
	girthScale,
	halt,
	type Place,
	type Pose,
	REST_POSE,
	type Rig,
	type Ripple,
	rigidQuad,
	type Spring,
	spinPoint,
	stepSpring,
	touches,
} from "./deform";
import { EFFECTS, type EffectName, sampleEffect } from "./effects";
import {
	crackStage,
	EGG,
	EGG_FIGURE,
	HATCH,
	HATCH_BURST,
	HATCHED_STEPS,
	hatchFrame,
	type Inside,
	insideOf,
	rockDelay,
	rockKick,
	SHARD_Z,
	SHELL,
	shardThrow,
	tapKick,
} from "./egg";
import {
	cutUvs,
	type EyeMotion,
	eyeFrame,
	eyeOpening,
	framePoint,
	frameQuad,
	lidOf,
	rigidFrame,
	shimmer,
	stepEyes,
} from "./eyes";
import {
	buildMouth,
	buildStroke,
	MOUTHS,
	type MouthShape,
	mixMouth,
} from "./face";
import { FEEL } from "./feel";
import {
	eyeRow,
	type Figure,
	glintRow,
	NONE,
	optionOf,
	releasable,
} from "./figure";
import { createPainter, type Mesh, QUAD_INDICES } from "./gl";
import { HEFT, roundOf, slowness } from "./heft";
import { FIGURE_SCALE } from "./layout";
import {
	createSheetLoader,
	type Loaded,
	loadEffects,
	loadFigure,
	loadImage,
	loadPropAtlas,
} from "./load";
import type { Look } from "./looks";
import {
	BITE,
	type Bite,
	BLANKET,
	biteColor,
	biteMark,
	blanketPoint,
	causticColor,
	type Foam,
	foamMark,
	KEEPSAKE_SLOTS,
	keepsakeMark,
	type Mark,
	type Patch,
	shadowOf,
	spawnFoam,
	stepFoams,
} from "./marks";
import { catchUp, smooth } from "./math";
import {
	AWAY,
	awayBright,
	CHANGES,
	type ChangeStyle,
	changeEnds,
	changeFrame,
	GLOW,
	type Glow,
	glowShine,
	lightShine,
	MOTE_GOLD,
	MOTE_LOOK,
	MOTE_PINK,
	moteAt,
	SCATTER_SECONDS,
	type Shine,
	swapAt,
	wobblePush,
} from "./moments";
import { MOODS, type Mood } from "./moods";
import { calm, dampingFor, MOTIONS, type Motion } from "./motion";
import {
	buildParts,
	EFFECT_UVS,
	type EyesPart,
	FULL,
	type GridPart,
	type Part,
	quadUvs,
	tileGrid,
} from "./parts";
import {
	BASIC_SHEET,
	type PropAtlas,
	type PropSprite,
	scaledSprite,
	spriteUvs,
} from "./prop-atlas";
import {
	centerOf,
	createProp,
	glideTo,
	launch,
	nudge,
	type Prop,
	putDownBefore,
	shownSpriteOf,
	slideTo,
	speedOf,
	standY,
	stepProp,
	thuds,
	topOf,
	type World,
} from "./props";
import { NO_QUIRKS, pickQuirkAct, type StageQuirks } from "./quirks";
import type { Reaction } from "./reactions";
import { CLIP_CUES, type CueName, voiceFor } from "./sounds";
import {
	nearestSpot,
	placeSpots,
	SPOT_TAP_PX,
	SPOTS,
	spotAt,
	spotMark,
} from "./spots";
import type { ScreenPoint, Stage, StageOptions } from "./stage-api";
import {
	domeOf,
	figureSize,
	figureToScreen,
	type Placement,
	projection,
	screenToFigure,
	screenToWorld,
	skyHeight,
	stageHalfWidth,
	standWithin,
	type Vec,
	worldToFigureX,
	worldToFigureY,
	worldToScreen,
} from "./view";

export type {
	Located,
	PropPlacement,
	ScreenPoint,
	Stage,
	StageOptions,
} from "./stage-api";

/**
 * Mehr Pixel je CSS-Pixel zeichnet die Bühne nicht: Bei dreifacher Dichte wären es gut doppelt
 * so viele wie bei zweifacher, und im Bildvergleich ist kaum ein Unterschied zu sehen.
 */
const MAX_PIXEL_RATIO = 2;
/** Ein Schritt rechnet höchstens so viele Sekunden nach, auch nach einem ausgelassenen Bild. */
const MAX_STEP_SECONDS = 0.05;
/** Darunter ist etwas nicht zu sehen: nicht rechnen, nicht zeichnen. */
const FAINT = 0.01;
/** Gegenstände, die kaum noch zu sehen sind (beim Erscheinen und Verschwinden), zeichnet die Bühne nicht. */
const PROP_FAINT = 0.02;
/** Die Färbung der Figur wird erst neu gerechnet, wenn sich die Blässe um so viel geändert hat. */
const PALE_STEP = 0.001;
/** Ab dieser Geschwindigkeit klingt der Ball am Boden so laut, wie er kann (Welt je Sekunde). */
const BALL_LOUD_SPEED = 3.2;
/** Die Jubelmelodie kommt, wenn die neue Form zu sehen ist: nach diesem Anteil der Enthüllung. */
const FANFARE_AFTER = 0.7;
/** Funkeln nach einer neuen Form und bei den Vorboten einer Entwicklung. */
const EVOLVED: Reaction = { seconds: 1.6, effects: ["sparkles"] };
const ANTICIPATED: Reaction = {
	seconds: FEEL.anticipation.sparkle,
	effects: ["sparkles"],
};
/** Das Blättchen schimmert bei den Vorboten einer Entwicklung so hell, im Takt (Bogenmaß je Sekunde). */
const SPROUT_SHIMMER = { bright: 0.24, rate: 2.4 } as const;
/**
 * Der gezeichnete Mund: Strichstärke in Bildkoordinaten, passend zur Kontur aus Blender, und wie
 * stark sie mit der Größe der Figur wächst. Das Innere ist die abgedunkelte Kontur (Anteile je
 * Kanal), die Zunge rosa (0..255). Beim Sprechen geht er so weit auf, wie der Laut gerade laut ist.
 */
const MOUTH = {
	thickness: 0.0115,
	grows: 0.5,
	inside: [0.417, 0.435, 0.52],
	tongue: [240, 142, 164],
	speaking: 0.75,
} as const;
/**
 * Lid: Stärke des Lidstrichs in Bildkoordinaten (etwa wie die Kontur der Augen) und wie viele
 * Abschnitte er hat; so folgt er dem verformten Gelee.
 */
const LID = { thickness: 0.0045, points: 6 } as const;
/** So weit zittern die Glanzpunkte feuchter Augen, in Bildkoordinaten. */
const GLINT_SHIMMER = 0.0022;
/** Beide Augen ganz offen: ohne „ein Auge auf“. */
const OPEN_LIDS = [1, 1] as const;
/** Farbe der Gegenstände bei ausgeschaltetem Licht: dunkler und bläulich wie der Raum (Platzhalter). */
const NIGHT_SHADE: Color = [0.5, 0.55, 0.8];
/**
 * Farbe der Gegenstände, wenn ein großer Moment den Raum dimmt: ungefähr so dunkel wie der
 * Schleier über dem Hintergrund (`.scene-dim` in `scene.css`).
 */
const DIM_SHADE: Color = [0.5, 0.48, 0.58];
/**
 * Kontaktschatten der Gegenstände: ganz gehoben in dieser Höhe (Welt), so breit wie der
 * Gegenstand mal `width`, gehoben um `shrink` schmaler, so flach, so deckend, gehoben um `fade`
 * blasser, gedimmt um `dimmed` blasser.
 */
const PROP_SHADOW = {
	lift: 0.35,
	width: 0.95,
	shrink: 0.45,
	flat: 0.24,
	alpha: 0.5,
	fade: 0.6,
	dimmed: 0.5,
} as const;
/** So weit staucht ein Gegenstand höchstens, beim Zeichnen. */
const SPRITE_SQUASH_LEAST = 0.3;
/** Knöpfe über den Gegenständen: mindestens so groß (CSS-Pixel), sonst etwas größer als ihr Bild. */
const BUTTON = { least: 48, margin: 1.15 } as const;
/** Seifenblasen beginnen knapp über dem Boden (Welt). */
const BUBBLE_START = 0.12;
/** Blassrosa Blüte zu Gold: Blau fast heraus, die Kontur wird warm. */
const GOLDEN: Tint = diagonal([1.08, 0.92, 0.34]);
/** Schein hinter Goldenem: halbe Breite in Bildgrößen, Deckung, Farbe. */
const HALO = {
	size: 1.15,
	alpha: 0.7,
	tint: diagonal([1, 0.86, 0.42]),
} as const;
/** Ein Gegenstand wackelt kurz: Stoß auf seine Feder und Neigung (Bogenmaß). */
const WIGGLE = { kick: 5, tilt: 0.12 } as const;
/** Ein Fliegender, der eben erst gesetzt wurde, wartet höchstens so viele Bilder auf seinen Platz. */
const FLY_TRIES = 30;
/**
 * So lange nach dem Bild der Grundausstattung lädt die Bühne die übrigen Bilder der Gegenstände
 * still vor: nur die Dateien, in den Grafikspeicher erst bei Bedarf.
 */
const PREFETCH_AFTER_MS = 5000;
/** Bild der Gegenstände mit Schale und Splittern des Eis (`ITEM_SHEETS` in Blender). */
const MOMENTS_SHEET = "moments";
/** Gegenstände, die zum Moment gehören, bleiben hell: Splitter und Schale beim Schlüpfen. */
const UNDIMMED = /^(shard-|shell-)/;
/** Maße eines Gegenstands, solange sein Bild fehlt: Der Knopf steht trotzdem richtig. */
const FALLBACK_SPRITE: PropSprite = {
	id: "",
	sheet: "",
	cell: 0,
	size: 0.2,
	anchor: [0.5, 0.2],
	box: [0.15, 0.2, 0.85, 0.75],
};
const EFFECT_NAMES = Object.keys(EFFECTS) as EffectName[];

/** Schatten: weiß, die Bühne färbt ihn nach dem Boden ein (`setGround`) und für den Schimmer. */
const SHADOW_STOPS = [
	[0, "rgb(255 255 255 / 0.5)"],
	[1, "rgb(255 255 255 / 0)"],
] as const;
/** Weißer Schein mit warmem Rand: Schlüpfen, Entwicklung, Abschied, Lichtpünktchen. */
const GLOW_STOPS = [
	[0, "rgb(255 255 250 / 1)"],
	[0.35, "rgb(255 250 235 / 0.85)"],
	[1, "rgb(255 236 210 / 0)"],
] as const;

/** Eine weiche, runde Fläche mit Farbverlauf von der Mitte nach außen, als Bild für eine Textur. */
function radialCanvas(
	stops: readonly (readonly [number, string])[],
): HTMLCanvasElement {
	const canvas = document.createElement("canvas");
	canvas.width = 128;
	canvas.height = 128;
	const context = canvas.getContext("2d");
	if (context) {
		const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
		for (const [at, color] of stops) gradient.addColorStop(at, color);
		context.fillStyle = gradient;
		context.fillRect(0, 0, 128, 128);
	}
	return canvas;
}

/** Ein Gegenstand auf der Bühne. */
interface PropEntry {
	readonly prop: Prop;
	/** Bild aus `gegenstaende.json`; die Lampe wechselt es am selben Platz. */
	spriteId: string;
	/** Wo der Finger den Gegenstand gepackt hat, gemessen vom Standpunkt. */
	grab: { x: number; y: number } | undefined;
	/** Splitter und Schalenhälften: gehören keinem Ort und räumen sich zu dieser Zeit selbst weg. */
	readonly until?: number;
	/** Fliegende: Bild unterwegs und Flügelschlag. */
	flying?: string | undefined;
	flap?: string | undefined;
	readonly quiet?: boolean | undefined;
	/** Um so viel größer als sein Bild. */
	readonly size?: number | undefined;
	readonly golden?: boolean | undefined;
}

export function createStage(options: StageOptions): Stage {
	const { canvas, base, sound } = options;
	const painter = createPainter(canvas);
	let destroyed = false;
	/** Der Grafik-Kontext ist verloren: Bis er zurück ist, legt die Bühne nichts an und zeichnet nicht. */
	let lost = false;

	// --- Geladenes ---
	const loading = new Map<string, Promise<Loaded>>();
	const loaded = new Map<string, Loaded>();
	let effectsImage: HTMLImageElement | undefined;
	let effectsLoading: Promise<void> | undefined;
	let propsAtlas: PropAtlas | undefined;
	/** Gegenstände nach ihrem Namen, aus `propsAtlas`. */
	let spriteIndex = new Map<string, PropSprite>();
	let propsLoading: Promise<void> | undefined;
	let prefetchTimer: number | undefined;
	/** Wunsch zum Freigeben, der auf das Ende eines Moments wartet. */
	let keepAfterMoment: readonly string[] | undefined;
	// Laden läuft auch ohne Bilder der Bühne: Fehlversuche merkt sich der Lader in der Uhr des Browsers
	const sheets = createSheetLoader({
		sheet: (id) => propsAtlas?.sheets.find((entry) => entry.id === id),
		decode: (sheet) => loadImage(base + sheet.image),
		onImage: (id) => {
			if (!destroyed && !lost) buildSheet(id);
		},
		now: () => performance.now(),
		report: (error) => console.error(error),
	});

	// --- Am Grafik-Kontext: entsteht neu, wenn er verloren ging ---
	const parts = new Map<string, readonly Part[]>();
	/** Je Figur ihre Texturen und Gitter, damit sie sich freigeben lässt. */
	const resources = new Map<
		string,
		{
			readonly textures: readonly WebGLTexture[];
			readonly meshes: readonly Mesh[];
		}
	>();
	let shadowTexture: WebGLTexture | undefined;
	let glowTexture: WebGLTexture | undefined;
	let effectsTexture: WebGLTexture | undefined;
	/** Je Bild der Gegenstände seine Textur, sobald etwas darauf gebraucht wird. */
	const sheetTextures = new Map<string, WebGLTexture>();
	/** Je Gegenstand ein Viereck mit seinem Ausschnitt. */
	const propMeshes = new Map<string, Mesh>();
	/** Gitter der Decke: ihr sichtbarer Ausschnitt, gelegt auf den Körper. */
	let blanketMesh: Mesh | undefined;
	let unitQuad: Mesh;
	let effectMesh: Mesh;
	// Puffer, je Bild neu gefüllt
	const quadPositions = new Float32Array(8);
	const blanketPositions = new Float32Array(
		(BLANKET.columns + 1) * (BLANKET.rows + 1) * 2,
	);
	/** Abgeschnittener Bildausschnitt eines Auges. */
	const cutBuffer = new Float32Array(8);
	const lidPoints: number[] = [];
	/** Ankerpunkt eines Teilchens auf dem verformten Körper. */
	const anchorPoint = [0, 0];

	// --- Die gezeigte Figur ---
	let wanted: Look | undefined;
	let shown: Loaded | undefined;
	let shownName: string | undefined;
	let tint: Tint = tintMatrix(0, 1);
	/** Größe der gezeigten Figur, 1 = wie gerendert. */
	let scale = 1;
	/** Gewählte Fassung je Auswahl-Ebene (Blättchen). */
	let choices: Readonly<Record<string, string>> = {};
	/** Farbton und Sättigung der Figur ohne Blässe. */
	let lookHue = 0;
	let lookSaturation = 1;
	/**
	 * Figur, die nicht gezeichnet wird, bis eine andere erscheint: das Ei nach dem Aufspringen der
	 * Schale, Mochipo nach dem Abschied.
	 */
	let unseenFigure: string | undefined;
	/**
	 * Nach dem Abschied: welche Figur fort ist. `true`, solange ihr Bild noch nicht geladen ist –
	 * nach einem Neuladen kommt der Abschied vor der Figur. Sie bleibt unsichtbar und stumm, bis
	 * eine andere erscheint (das neue Ei) oder `restore` sie zurückholt (Vorführung).
	 */
	let departed: string | true | undefined;
	/** Mochipo ist ausgeblendet (Verstecken). */
	let hiddenFigure = false;
	/** Duckt sich im Versteck (`setDucked`). */
	let ducked = false;
	/** Mochipo steht hinter diesem Gegenstand (`setBehind`). */
	let behind: string | undefined;

	// --- Charakter und Stimmung ---
	let mood: Mood = MOODS.content;
	let isContent = true;
	let character: Character = CHARACTERS.calm;
	let quirks: StageQuirks = NO_QUIRKS;
	let print = fingerprint(character.seed);
	let motion: Motion = MOTIONS.full;
	/** Blässe (krank, kritisch): Ziel aus der Stimmung, der gezeigte Wert folgt ihm sanft. */
	let pale = 0;
	/** Gewicht: Ziel aus `setHeft` und der gezeigte Wert, der ihm sanft folgt. */
	let heftTarget = 0;
	let heft = 0;
	/** Der erste Wert gilt sofort: Beim Öffnen soll sich Mochipo nicht erst aufblähen. */
	let heftKnown = false;
	let time = 0;
	/** Laut der Stimmung, der bei jedem Durchlauf der Haltung wiederkehrt (Schlaf-Atem). */
	let repeating: CueName | undefined;
	let loopsHeard = 0;
	/** Laufende einmalige Animation (Hüpfer, Wackeln); danach geht es mit der Stimmung weiter. */
	let once: { clip: ClipName; time: number; pace: number } | undefined;
	let clipTime = 0;
	let reaction: (Reaction & { until: number }) | undefined;
	let idleIn = 4;
	/** Bis hierhin keine Einfälle: Das frisch geschlüpfte Baby gibt erst seinen ersten Laut. */
	let calmUntil = 0;
	/** Bis hierhin beschäftigt sich jemand mit Mochipo; dann kommen Einfälle öfter. */
	let attentiveUntil = 0;
	/** Vorboten einer Entwicklung. */
	let anticipating = false;
	let anticipateIn = 4;

	// --- Körper ---
	const squash: Spring = { value: 1, velocity: 0 };
	const lean: Spring = { value: 0, velocity: 0 };
	let melt = 0;
	let puff = 0;
	let jump = 0;
	let spin = 0;
	/** Delle unter dem Finger. */
	const grabX: Spring = { value: 0, velocity: 0 };
	const grabY: Spring = { value: 0, velocity: 0 };
	let ripples: Ripple[] = [];
	/** Wo Mochipo steht und wohin es will, in der Welt von der Mitte aus. */
	let standX = 0;
	let standTarget = 0;

	// --- Gesicht ---
	let lids = 1;
	/** Je Auge (links, rechts) ein Faktor auf die Öffnung, etwa „ein Auge auf“. */
	let winkLeft = 1;
	let winkRight = 1;
	let blinkIn = 2;
	let blink = 0;
	let eyes: EyeMotion = { shown: "open", swap: 0 };
	let mouth: MouthShape = MOUTHS.smile;
	/** Wie stark der Mund mit dem Atem auf- und zugeht; blendet weich ein und aus. */
	let breathe = 0;
	/** Herangetragenes in Bildkoordinaten der Figur (`watch`) und im Fenster. */
	let watched: Vec | undefined;
	let watchedScreen: ScreenPoint | undefined;
	/** Wie weit der Mund dem Herangetragenen entgegen offen steht, 0 bis 1. */
	let expecting = 0;
	let gazeX = 0;
	let gazeY = 0;
	/** Mochipo schaut zur Seite, bis hierhin (−1 links, 1 rechts). */
	let lookUntil = 0;
	let lookSide = 1;
	/** Mochipo schaut in der Ankündigung einer Entwicklung zu den Pünktchen hinauf, 0..1. */
	let gazeLift = 0;
	const effectLevels = new Map<EffectName, number>();

	// --- Auf dem Körper ---
	/** Flecken auf dem Gelee: welche Plätze belegt sind (`SPOTS`). */
	let spotsOn: readonly boolean[] = SPOTS.map(() => false);
	/** Der Fleck, an dem geschrubbt wird oder der angetippt wurde: Er geht als nächster ab. */
	let spotTarget: number | undefined;
	/** So weit ist `spotTarget` abgeschrubbt, 0 bis 1. */
	let scrubbed = 0;
	/** Wie weit jeder Fleck eingeblendet ist und wie weit abgerieben (er verblasst), je 0 bis 1. */
	const spotLevels = SPOTS.map(() => 0);
	const spotWear = SPOTS.map(() => 0);
	let keepsakes: readonly string[] = [];
	const foams: Foam[] = [];
	let bite: Bite | undefined;
	let blanket = 0;
	let blanketTarget = 0;

	// --- Raum ---
	/** Wie dunkel der Raum ist, 0 bis 1; blendet so weich wie der Hintergrund über. */
	let darkness = 0;
	let darkTarget = 0;
	let propTint: Tint = diagonal([1, 1, 1]);
	/** Wie stark ein großer Moment die Gegenstände dimmt, 0 bis 1; blendet wie `.scene-dim`. */
	let dimness = 0;
	let dimTarget = 0;
	let dimTint: Tint = propTint;
	/**
	 * Farbe des Schattens nach dem Boden: Ziel, laufender Wert (blendet wie der Hintergrund weich
	 * über) und als Farbmatrix. Bis `setGround` sie setzt, gilt ein dunkles Grün.
	 */
	let groundTarget: Color = [0.08, 0.24, 0.16];
	const groundColor: [number, number, number] = [0.08, 0.24, 0.16];
	/** Die erste Farbe gilt sofort, erst Wechsel blenden über. */
	let groundSet = false;
	let groundTint: Tint = diagonal(groundColor);

	// --- Große Momente ---
	/**
	 * Laufende Entwicklung. Sie bleibt, bis die Pünktchen verglüht sind; `resolved`: das
	 * Versprechen ist schon erfüllt.
	 */
	let change:
		| {
				age: number;
				style: ChangeStyle;
				swapped: boolean;
				resolved: boolean;
				swap: () => void;
				done: () => void;
		  }
		| undefined;
	/** So weit hellt Mochipo zu Weiß auf, 0 bis 1 (Entwicklung, Schlüpfen, Abschied). */
	let bright = 0;
	/** Heller Schein (`flash`), in der Welt. */
	let glow: Glow | undefined;
	/** Funken beim Aufspringen der Schale, Sekunden seit dem Aufspringen. */
	let sparks: number | undefined;
	/** Laufender Abschied und das aufsteigende Licht, in der Welt. */
	let away: { age: number; sung: boolean; done: () => void } | undefined;
	let light: Glow | undefined;

	// --- Das Ei: Kippeln, das Baby darin, Rissstufe, Licht in den Rissen, Schlüpfen ---
	const rock: Spring = { value: 0, velocity: 0 };
	let rockIn = 3;
	let pushIn = 2;
	let peekUntil = 0;
	let pushUntil = 0;
	/** Rissstufe des gezeigten Eis; `undefined`, solange kein Ei zu sehen war. */
	let eggCracks: number | undefined;
	let eggInside: Inside = "asleep";
	let eggLight = 0;
	let hatching:
		| { age: number; swap: () => void; done: () => void; shards: number }
		| undefined;
	let shardCount = 0;

	// --- Gegenstände ---
	/** Gegenstände auf der Bühne, in der Reihenfolge von `setProps`. */
	const props = new Map<string, PropEntry>();
	/** Knöpfe über den Gegenständen, nach Namen; dürfen vor dem Gegenstand ankommen. */
	const elements = new Map<string, HTMLElement>();

	// --- Finger ---
	let grabOrigin: Vec | undefined;
	let finger: Vec | undefined;
	/** Nur ein Finger greift: Alle anderen Zeiger werden ignoriert. */
	let activePointer: number | undefined;
	let fingerMoved = 0;

	// --- Größe der Fläche ---
	let cssWidth = 1;
	let cssHeight = 1;

	// --- Schleife ---
	let handle = 0;
	let last = performance.now();

	// --- Kleine Helfer ---
	const tempoAt = (weight: number) =>
		(character.tempo * print.tempo * quirks.tempo) / slowness(weight);
	// Die Laute der Animationen laufen im selben Takt wie der Körper, auch rundlich
	const voiceNow = () =>
		voiceFor(
			(shown?.unit ?? 1) * scale,
			character.voice,
			tempoAt(heftTarget),
			print.voice,
		);
	let voice = voiceNow();

	/** Ist die gezeigte Figur zu sehen? Nicht nach dem Aufspringen der Schale, nach dem Abschied und versteckt. */
	const figureVisible = () => shownName !== unseenFigure && !hiddenFigure;
	/** Läuft ein großer Moment? Dann braucht die Bühne die alte oder die nächste Figur noch. */
	const inMoment = () => Boolean(change || hatching || away);
	/** Zufällig links (−1) oder rechts (1). */
	const randomSide = () => (Math.random() < 0.5 ? -1 : 1);
	/** Maße eines Gegenstands, auch solange sein Bild fehlt. */
	const sizedSprite = (id: string) => spriteIndex.get(id) ?? FALLBACK_SPRITE;
	/** Maße dieses Gegenstands auf der Bühne, samt eigener Vergrößerung (`PropPlacement.size`). */
	const spriteOf = (entry: PropEntry) =>
		scaledSprite(sizedSprite(entry.spriteId), entry.size);

	/** Jemand beschäftigt sich mit Mochipo: Eine Weile kommen Einfälle öfter. */
	function attend() {
		attentiveUntil = time + FEEL.attentionSeconds;
	}

	/** Mochipo schaut so lange zur Seite (−1 links, 1 rechts). */
	function glance(side: number, seconds: number) {
		lookUntil = time + seconds;
		lookSide = side < 0 ? -1 : 1;
	}

	/** Ein Stups mit „blub“: Mochipo staucht sich. */
	function jolt(strength: number) {
		squash.velocity -= strength * motion.sway;
		sound.play("blub", voice);
	}

	/** Eine Welle über den Körper, von diesem Punkt im Bild der Figur aus. */
	function ripple(x: number, y: number, strength: number) {
		if (motion.ripples) ripples.push({ x, y, age: 0, strength });
	}

	/** Eine Feder einen Schritt weiter; ohne Nachwabbeln (ruhige Bewegung) gedämpft. */
	function springTo(
		which: Spring,
		target: number,
		stiffness: number,
		damping: number,
		seconds: number,
	) {
		stepSpring(
			which,
			target,
			stiffness,
			dampingFor(motion, stiffness, damping),
			seconds,
		);
	}

	/** Die gezeigte Figur ist fort (Abschied): unsichtbar und stumm, bis eine andere erscheint. */
	function depart() {
		departed = shownName ?? true;
		unseenFigure = shownName;
	}

	/** Lässt den Finger los, den die Zeichenfläche festhält. */
	function releaseFinger() {
		if (activePointer !== undefined && canvas.hasPointerCapture(activePointer))
			canvas.releasePointerCapture(activePointer);
		activePointer = undefined;
		finger = undefined;
		grabOrigin = undefined;
	}

	function playOnce(clip: ClipName, pace = 1) {
		// Läuft dieselbe Animation schon, nicht neu starten: Sonst bricht ein Hüpfer mitten im Sprung ab
		if (once?.clip === clip) return;
		for (const { cue, at } of CLIP_CUES[clip] ?? [])
			sound.play(cue, voice, at / (voice.tempo * pace));
		once = { clip, time: 0, pace };
	}

	function react(next: Reaction) {
		reaction = { ...next, until: time + next.seconds };
		// Ein Auge auf: gleich setzen, sonst blitzt das zufallende Auge kurz auf
		if (next.lids) [winkLeft, winkRight] = next.lids;
		if (next.sound) sound.play(next.sound, voice, FEEL.cueDelay.reaction);
		if (next.clip) playOnce(next.clip, next.pace);
	}

	/**
	 * Hat gerade keine Stimme für Stimmungen: das Ei (es klopft und knackt nur), und ein Mochipo,
	 * das nicht zu sehen ist oder gerade geht – nach dem Abschied schnarchte es sonst unsichtbar
	 * weiter.
	 */
	const voiceless = () =>
		shownName === EGG_FIGURE || !figureVisible() || away !== undefined;

	// --- Größe und Umrechnung (`view.ts`) ---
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

	/** Wo die gezeigte Figur steht. */
	const figureAt = (): Placement => ({
		scale,
		standX,
		groundY: shown?.rig.groundY ?? 0,
	});
	/** Fenster → Bildkoordinaten der gezeigten Figur. */
	const toFigure = (point: ScreenPoint) =>
		screenToFigure(canvas.getBoundingClientRect(), figureAt(), point);
	/** Bildkoordinaten der gezeigten Figur → Fenster. */
	const toScreen = (x: number, y: number) =>
		figureToScreen(canvas.getBoundingClientRect(), figureAt(), x, y);
	/** Fenster → Welt der Gegenstände. */
	const worldOf = (point: ScreenPoint) =>
		screenToWorld(canvas.getBoundingClientRect(), point);
	/** Welt → Fenster. */
	const screenOfWorld = (x: number, y: number) =>
		worldToScreen(canvas.getBoundingClientRect(), x, y);
	/** Welt → Bildkoordinaten der gezeigten Figur, in denen gezeichnet wird. */
	const figureX = (x: number) => worldToFigureX(figureAt(), x);
	const figureY = (y: number) => worldToFigureY(figureAt(), y);

	/** Die Bühne für die Gegenstände: Ränder und Mochipo als Kuppel. */
	function worldNow(): World {
		const half = stageHalfWidth(cssWidth, cssHeight);
		if (!shown) return { left: -half, right: half };
		return {
			left: -half,
			right: half,
			dome: domeOf(shown.rig, { scale, standX }),
		};
	}

	/** Stelle für Mochipo in Szenen-Einheiten → Welt, begrenzt auf die Bühne. */
	const standAt = (x: number) =>
		standWithin(x, shown?.rig.width ?? 0.4, scale, worldNow().right);

	// --- Laden ---
	async function loadProps(): Promise<void> {
		propsAtlas = await loadPropAtlas(base);
		spriteIndex = new Map(
			propsAtlas.sprites.map((sprite) => [sprite.id, sprite]),
		);
		await sheets.load(BASIC_SHEET);
		// Die übrigen Bilder still vorladen, damit ein Vogel nicht auf sein Bild warten muss
		window.clearTimeout(prefetchTimer);
		prefetchTimer = window.setTimeout(() => {
			for (const sheet of propsAtlas?.sheets ?? [])
				if (!sheets.started(sheet.id))
					void fetch(base + sheet.image).catch(() => undefined);
		}, PREFETCH_AFTER_MS);
	}

	/**
	 * Textur für einen Gegenstand, oder `undefined`, solange sein Bild noch nicht im
	 * Grafikspeicher liegt; dann wird es geladen.
	 */
	function propTexture(id: string): WebGLTexture | undefined {
		const sprite = spriteIndex.get(id);
		if (!sprite) return undefined;
		const texture = sheetTextures.get(sprite.sheet);
		if (!texture && !lost) sheets.request(sprite.sheet);
		return texture;
	}

	async function prepare(figures: readonly string[]): Promise<void> {
		// Effekte sind Beiwerk: Fehlen sie, steht die Figur trotzdem da. Der nächste Aufruf versucht es neu
		effectsLoading ??= loadEffects(base).then(
			(image) => {
				effectsImage = image;
			},
			(error: unknown) => {
				effectsLoading = undefined;
				console.error(error);
			},
		);
		const effects = effectsLoading.then(() => {
			if (destroyed || lost || effectsTexture || !effectsImage) return;
			effectsTexture = painter.createTexture(effectsImage);
		});
		// Gegenstände ebenso: Fehlen sie, bleiben die Knöpfe mit ihren Ersatzbildern
		propsLoading ??= loadProps().catch((error: unknown) => {
			propsLoading = undefined;
			console.error(error);
		});
		const pending = figures.map((name) => {
			let figure = loading.get(name);
			if (!figure) {
				figure = loadFigure(base, name);
				loading.set(name, figure);
				// Ein gescheiterter Versuch soll den nächsten nicht blockieren
				figure.catch(() => loading.delete(name));
			}
			return figure.then((ready) => {
				if (destroyed || loaded.has(name)) return;
				loaded.set(name, ready);
				if (!lost) addParts(name, ready);
			});
		});
		// Was geladen ist, wird gezeigt – auch wenn eine andere Figur gescheitert ist
		const results = await Promise.allSettled([
			effects,
			propsLoading,
			...pending,
		]);
		applyLook();
		for (const result of results)
			if (result.status === "rejected") throw result.reason;
	}

	function keepFigures(keep: readonly string[]) {
		// Während eines Moments braucht die Bühne noch die alte oder die nächste Figur: Sie
		// holt das Freigeben nach, sobald er vorbei ist (`step`)
		if (inMoment()) {
			keepAfterMoment = keep;
			return;
		}
		keepAfterMoment = undefined;
		for (const name of releasable(loaded.keys(), [
			...keep,
			wanted?.figure,
			shownName,
		])) {
			const held = resources.get(name);
			if (held && !lost) {
				for (const texture of held.textures) painter.deleteTexture(texture);
				for (const mesh of held.meshes) painter.deleteMesh(mesh);
			}
			resources.delete(name);
			parts.delete(name);
			loaded.delete(name);
			loading.delete(name);
		}
	}

	// --- Grafikspeicher ---
	/** Baut die Teile einer Figur und merkt sich, was im Grafikspeicher liegt. */
	function addParts(name: string, ready: Loaded) {
		const textures = new Map<string, WebGLTexture>();
		const meshes: Mesh[] = [];
		parts.set(name, buildParts(painter, ready, textures, meshes));
		resources.set(name, { textures: [...textures.values()], meshes });
	}

	/** Legt alles an, was am Grafik-Kontext hängt – beim Start und nach einem Verlust. */
	function build() {
		// Nach einem Verlust gehört nichts mehr dem neuen Kontext: nur vergessen, nicht löschen
		parts.clear();
		resources.clear();
		unitQuad = painter.createMesh(FULL, QUAD_INDICES);
		effectMesh = painter.createMesh(FULL, QUAD_INDICES);
		shadowTexture = painter.createTexture(radialCanvas(SHADOW_STOPS));
		glowTexture = painter.createTexture(radialCanvas(GLOW_STOPS));
		effectsTexture = effectsImage && painter.createTexture(effectsImage);
		buildProps();
		for (const [name, figure] of loaded) addParts(name, figure);
	}

	/** Nach einem Verlust des Kontexts: alle schon geladenen Bilder der Gegenstände neu anlegen. */
	function buildProps() {
		propMeshes.clear();
		sheetTextures.clear();
		blanketMesh = undefined;
		for (const id of sheets.images.keys()) buildSheet(id);
	}

	/** Textur und Vierecke für ein geladenes Bild der Gegenstände. */
	function buildSheet(id: string) {
		const image = sheets.images.get(id);
		const atlas = propsAtlas;
		const sheet = atlas?.sheets.find((entry) => entry.id === id);
		if (!image || !atlas || !sheet || sheetTextures.has(id)) return;
		sheetTextures.set(id, painter.createTexture(image));
		const grid = { columns: atlas.columns, rows: sheet.rows };
		for (const sprite of atlas.sprites) {
			if (sprite.sheet !== id) continue;
			const uvs = spriteUvs(grid, sprite.cell);
			propMeshes.set(sprite.id, painter.createMesh(quadUvs(uvs), QUAD_INDICES));
			if (sprite.id === "blanket")
				blanketMesh = tileGrid(
					painter,
					uvs,
					sprite.box,
					BLANKET.columns,
					BLANKET.rows,
				);
		}
	}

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

	// --- Aussehen ---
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
		// Splitter und Schale liegen im Bild „Momente“: schon da, wenn der erste Riss kommt
		if (wanted.figure === EGG_FIGURE && !sheetTextures.has(MOMENTS_SHEET))
			sheets.request(MOMENTS_SHEET);
		// Ein neuer Riss im Ei, während es zu sehen ist: Ruck, Splitter, Knacken
		const cracks =
			wanted.figure === EGG_FIGURE
				? crackStage(wanted.choices.cracks)
				: undefined;
		if (
			cracks !== undefined &&
			eggCracks !== undefined &&
			cracks > eggCracks &&
			shownName === EGG_FIGURE &&
			!hatching
		)
			crackNow();
		eggCracks = cracks;
		lookHue = wanted.hue;
		lookSaturation = wanted.saturation;
		tint = tintMatrix(lookHue, lookSaturation * (1 - pale));
		choices = wanted.choices;
		if (shown === next && scale === wanted.scale) return;
		scale = wanted.scale;
		if (shown !== next) {
			shown = next;
			shownName = wanted.figure;
			// Wer fort ist, bleibt es, auch wenn sein Bild erst jetzt geladen ist
			if (departed === true) departed = wanted.figure;
			if (departed !== wanted.figure) departed = undefined;
			unseenFigure = departed;
			// Die Delle gehört zur alten Figur
			releaseFinger();
			ripples = [];
		}
		// Eine kleinere Figur klingt höher
		voice = voiceNow();
	}

	// --- Finger ---
	function onPointerDown(event: PointerEvent) {
		if (
			!shown ||
			!figureVisible() ||
			activePointer !== undefined ||
			event.button !== 0
		)
			return;
		const at = toFigure({ x: event.clientX, y: event.clientY });
		// Rundlich ist Mochipo breiter und niedriger: Die Tippfläche geht mit
		if (!touches(shown.rig, heft, at.x, at.y)) return;
		canvas.setPointerCapture(event.pointerId);
		activePointer = event.pointerId;
		attend();
		grabOrigin = at;
		finger = at;
		fingerMoved = 0;
		halt(grabX);
		halt(grabY);
	}

	function onPointerMove(event: PointerEvent) {
		if (event.pointerId !== activePointer || !shown) return;
		if (!finger || !grabOrigin) return;
		const at = toFigure({ x: event.clientX, y: event.clientY });
		fingerMoved += Math.hypot(at.x - finger.x, at.y - finger.y);
		finger = at;
	}

	function onPointerUp(event: PointerEvent) {
		if (event.pointerId !== activePointer) return;
		activePointer = undefined;
		if (!finger || !grabOrigin || !shown) return;
		if (event.type === "pointerup" && fingerMoved < FEEL.tapSlop) {
			// Ein Fleck unter dem Finger: Wer ihn antippt, will ihn weghaben
			if (tapsSpot({ x: event.clientX, y: event.clientY }, finger, shown.rig)) {
				finger = undefined;
				return;
			}
			// Antippen = Streicheln: Welle vom Finger aus, ein kleiner Stups, Reaktion nach Charakter
			ripple(finger.x, finger.y, FEEL.ripples.tap * shown.unit);
			const { rig } = shown;
			const zone = touchZone(
				(finger.x - rig.groundX) / (rig.width / 2),
				(finger.y - rig.groundY) / rig.height,
			);
			tapped(zone, finger.x - rig.groundX);
		}
		finger = undefined;
	}

	/**
	 * Liegt unter dem Finger ein Fleck, und nimmt jemand den Tipp an (`onSpot`)? Dann geht dieser
	 * Fleck als nächster ab. `at`: der Finger im Fenster, `point`: in Bildkoordinaten der Figur.
	 */
	function tapsSpot(at: ScreenPoint, point: Vec, rig: Rig): boolean {
		if (!options.onSpot) return false;
		const bodyPixels = figureSize(cssWidth, cssHeight) * scale * rig.width;
		const index = spotAt(
			(point.x - rig.groundX) / rig.width,
			(point.y - rig.groundY) / rig.height,
			spotsOn,
			rig.height / rig.width,
			SPOT_TAP_PX / bodyPixels,
		);
		if (index === undefined) return false;
		const before = spotTarget;
		spotTarget = index;
		if (options.onSpot(at)) return true;
		spotTarget = before;
		return false;
	}

	/**
	 * Ein Tipp auf die Figur an der Stelle `zone`; `aside`: wie weit neben der Mitte (im Maß der
	 * Figur), für die Richtung beim Ei und an der Seite. Auch ohne Finger, über `pet` (Tastatur,
	 * Vorlesehilfe).
	 */
	function tapped(zone: TouchZone, aside: number) {
		// Das Ei kippelt weg von der Hand, das Baby schaut kurz heraus
		if (shownName === EGG_FIGURE) {
			if (!hatching) {
				rock.velocity += tapKick(aside) * motion.sway;
				peekUntil = time + EGG.peekSeconds;
				sound.music("knock");
			}
			options.onPet?.(zone);
			return;
		}
		jolt(FEEL.nudges.tap);
		// An der Seite weicht Mochipo vom Finger weg
		if (zone === "side")
			lean.velocity -= Math.sign(aside) * FEEL.nudges.side * motion.sway;
		if (options.onPet?.(zone) ?? true)
			react(zone === "head" ? character.onPet : TOUCHES[zone]);
	}

	// --- Rechnen: Raum und Gegenstände ---
	/** Licht, Dimmen und Boden blenden über; Schaum, Bissen und Decke laufen weiter. */
	function stepRoom(seconds: number) {
		darkness = smooth(darkness, darkTarget, FEEL.rates.dark, seconds);
		const night = shaded(NIGHT_SHADE, darkness);
		propTint = diagonal(night);
		dimness = smooth(
			dimness,
			dimTarget,
			dimTarget > dimness ? FEEL.rates.dimIn : FEEL.rates.dimOut,
			seconds,
		);
		dimTint = diagonal(times(night, shaded(DIM_SHADE, dimness)));
		for (let channel = 0; channel < 3; channel++)
			groundColor[channel] = smooth(
				groundColor[channel] ?? 0,
				groundTarget[channel] ?? 0,
				FEEL.rates.ground,
				seconds,
			);
		groundTint = diagonal(groundColor);
		stepFoams(foams, seconds);
		if (bite) {
			bite.age += seconds;
			if (bite.age > BITE.seconds) bite = undefined;
		}
		blanket = smooth(blanket, blanketTarget, BLANKET.rate, seconds);
	}

	/** Bewegt alle Gegenstände um einen Schritt; Treffer bringen Mochipo ins Wackeln. */
	function stepProps(seconds: number) {
		if (props.size === 0) return;
		const world = worldNow();
		for (const [name, entry] of props) {
			if (entry.until !== undefined && time > entry.until)
				entry.prop.leaving = true;
			const sprite = spriteOf(entry);
			for (const event of stepProp(entry.prop, sprite, world, seconds)) {
				if (event.kind === "gone") props.delete(name);
				if (event.kind === "caught" || event.kind === "missed") {
					if (event.kind === "caught" && !entry.quiet) jolt(FEEL.nudges.catch);
					options.onPetal?.(name, event.kind === "caught");
					continue;
				}
				// Der Ball kommt am Boden auf: je härter, desto lauter
				if (
					event.kind === "landed" &&
					entry.prop.kind === "ball" &&
					thuds(event.speed, seconds)
				)
					sound.world("ball", event.speed / BALL_LOUD_SPEED);
				if (event.kind !== "hit" || !shown || !world.dome) continue;
				// Getroffen: eine Welle an der Stelle, Mochipo wankt vom Ball weg und staucht sich
				const strength = Math.min(1, event.speed / FEEL.nudges.hitSpeed);
				ripple(
					figureX(event.x),
					figureY(event.y),
					FEEL.ripples.hit * shown.unit * strength,
				);
				lean.velocity -=
					Math.sign(event.x - world.dome.x) *
					FEEL.nudges.hitLean *
					strength *
					motion.sway;
				jolt(FEEL.nudges.hit * strength);
				attend();
				options.onPropHit?.(name);
			}
		}
	}

	/** Wirft ein Bruchstück des Eis (Splitter, Schalenhälfte); es räumt sich nach `seconds` selbst weg. */
	function toss(
		name: string,
		spriteId: string,
		at: { x: number; z: number; h: number },
		velocity: { vx: number; vh: number; spin: number },
		seconds: number,
	) {
		const prop = createProp("thing", at.x, at.z, at.h);
		prop.shown.value = 1;
		prop.vx = velocity.vx;
		prop.vh = velocity.vh;
		prop.spin = velocity.spin;
		prop.resting = false;
		props.set(name, { prop, spriteId, grab: undefined, until: time + seconds });
	}

	/** Ein Gegenstand, der gerade fliegt, rollt oder gehalten wird: Mochipo schaut hin. */
	function movingProp(): Vec | undefined {
		let best: Vec | undefined;
		let fastest: number = FEEL.followSpeed;
		for (const { prop, spriteId } of props.values()) {
			const sprite = spriteIndex.get(spriteId);
			if (!sprite || prop.consumed || prop.leaving) continue;
			// Fliegende zählen, solange sie unterwegs sind: Mochipo folgt ihnen mit den Augen
			const speed = speedOf(prop);
			if (speed <= fastest) continue;
			fastest = speed;
			const center = centerOf(prop, sprite);
			best = { x: figureX(center.x), y: figureY(center.y) };
		}
		return best;
	}

	// --- Rechnen: große Momente und das Ei ---
	/** Schein an Mochipos Stelle: wächst und verblasst (Schlüpfen, Entwicklung). `size`: Faktor. */
	function flash(size = 1) {
		const dome = worldNow().dome;
		if (dome)
			glow = {
				x: dome.x,
				y: dome.height / 2,
				age: 0,
				size: dome.height * size,
			};
	}

	/** Ein Schritt der Entwicklung: Ankündigung, Aufbau, Tausch, Farbe kehrt zurück. */
	function stepChange(seconds: number) {
		if (!change) return;
		change.age += seconds;
		const timing = CHANGES[change.style];
		const current = changeFrame(timing, change.age);
		bright = current.bright;
		gazeLift = current.gazeUp;
		// Wabbelt immer schneller und kräftiger
		if (current.wobble > 0)
			squash.velocity +=
				wobblePush(change.age, current.wobble) * seconds * motion.sway;
		if (!change.swapped && change.age >= swapAt(timing)) {
			change.swapped = true;
			change.swap();
			if (change.style === "age") flash();
			else {
				flash(GLOW.big);
				sound.music("climax");
				sound.music("fanfare", undefined, timing.fall * FANFARE_AFTER);
				if (change.style === "evolve") react(EVOLVED);
			}
		}
		if (
			change.swapped &&
			!change.resolved &&
			change.age >= changeEnds(timing)
		) {
			change.resolved = true;
			bright = 0;
			gazeLift = 0;
			change.done();
		}
		// Die Pünktchen stieben noch, wenn die Farbe schon zurück ist
		const until =
			timing.motes > 0
				? Math.max(changeEnds(timing), swapAt(timing) + SCATTER_SECONDS)
				: changeEnds(timing);
		if (change.resolved && change.age >= until) change = undefined;
	}

	/** Ein Schritt des Eis: kippelt von selbst und beim Antippen, das Baby, das Schlüpfen. */
	function stepEgg(seconds: number) {
		const stage = eggCracks ?? 0;
		if (hatching) {
			hatching.age += seconds;
			const current = hatchFrame(hatching.age, motion.sway);
			halt(rock, current.rock);
			eggLight = current.light;
			bright = current.bright;
			eggInside = current.inside;
			const nextShards = HATCH.shardsAt[hatching.shards];
			if (nextShards !== undefined && hatching.age >= nextShards) {
				hatching.shards++;
				shardsFly(HATCH.shards);
				sound.music("crack");
			}
			if (hatching.age >= HATCH_BURST) burstNow();
			return;
		}
		eggLight = smooth(eggLight, 0, EGG.lightFade, seconds);
		rockIn -= seconds;
		if (rockIn <= 0) {
			rockIn = rockDelay(stage, Math.random());
			rock.velocity += rockKick(stage, Math.random()) * motion.sway;
		}
		// Wach drückt das Baby ab und zu gegen die Schale, das Ei kippelt dabei
		if (stage >= EGG.awakeFrom) {
			pushIn -= seconds;
			if (pushIn <= 0) {
				pushIn = rockDelay(stage, Math.random()) * EGG.pushSlower;
				pushUntil = time + EGG.pushSeconds;
				rock.velocity +=
					rockKick(stage, Math.random()) * EGG.pushKick * motion.sway;
			}
		}
		springTo(rock, 0, EGG.stiffness, EGG.damping, seconds);
		rock.value = clamp(rock.value, -EGG.maxRock, EGG.maxRock);
		eggInside = insideOf(stage, time, peekUntil, pushUntil);
	}

	/** Ein neuer Riss: Ruck, das Baby drückt, Splitter rieseln, es knackt. */
	function crackNow() {
		rock.velocity += randomSide() * EGG.crackKick * motion.sway;
		pushUntil = time + EGG.pushSeconds;
		shardsFly(EGG.shards);
		sound.music("crack");
	}

	/** Splitter springen an den Rissen ab, fallen und bleiben kurz liegen. */
	function shardsFly(count: number) {
		if (!shown) return;
		const at = shown.figure.anchors.crack ?? shown.figure.anchors.top;
		if (!at) return;
		const x = (at[0] - 0.5) * scale + standX;
		const h = (at[1] - shown.rig.groundY) * scale;
		for (let i = 0; i < count; i++) {
			const id = i % 2 === 0 ? "shard-a" : "shard-b";
			if (!spriteIndex.has(id)) continue;
			const side = randomSide();
			toss(
				`burst-shard-${shardCount++}`,
				id,
				{ x, z: SHARD_Z, h },
				shardThrow(
					side,
					Math.random(),
					Math.random(),
					Math.random(),
					motion.sway,
				),
				EGG.shardSeconds,
			);
		}
	}

	/**
	 * Die Schale springt auf: heller Schein, Funken, die Hälften fliegen auseinander; die Regie
	 * zeigt das Baby (`swap`).
	 */
	function burstNow() {
		const run = hatching;
		if (!run) return;
		hatching = undefined;
		bright = 0;
		eggLight = 0;
		calmUntil = time + HATCHED_STEPS.calm;
		halt(rock);
		const dome = worldNow().dome;
		if (dome && shown) {
			unseenFigure = shownName;
			flash(GLOW.big);
			sparks = 0;
			const side = randomSide();
			const strength = motion.sway;
			for (const half of SHELL.halves) {
				const sprite = spriteIndex.get(half.id);
				if (!sprite) continue;
				toss(
					`burst-${half.id}`,
					half.id,
					{ x: dome.x, z: SHELL.z, h: sprite.seat ?? 0 },
					{
						vx: half.vx * side * strength,
						vh: half.vh * strength,
						spin: half.spin * side * strength,
					},
					SHELL.seconds,
				);
			}
		}
		sound.music("climax");
		// Die Willkommensmelodie, wenn das Baby sich freut (die Regie, `HATCHED_STEPS`)
		sound.music("welcome", undefined, HATCHED_STEPS.joy);
		run.swap();
		run.done();
	}

	/** Ein Schritt des Abschieds: aufhellen, dann statt der Figur ein Licht, das aufsteigt. */
	function stepAway(seconds: number) {
		if (light) light.age += seconds;
		if (!away) return;
		// Das Wiegenlied vom Schlüpfen kehrt leise wieder – mit dem ersten Bild des Abschieds,
		// nicht schon, wenn er in einem verdeckten Tab ansteht
		if (!away.sung) {
			away.sung = true;
			sound.music("farewell");
		}
		away.age += seconds;
		if (away.age < AWAY.rise) {
			bright = awayBright(away.age);
			return;
		}
		if (!light) {
			const dome = worldNow().dome;
			depart();
			bright = 0;
			flash();
			if (dome)
				light = {
					x: dome.x,
					y: dome.height / 2,
					age: 0,
					size: dome.height * AWAY.size,
				};
		}
		if (away.age < AWAY.rise + AWAY.float) return;
		const { done } = away;
		away = undefined;
		light = undefined;
		done();
	}

	// --- Rechnen: Mochipo, in dieser Reihenfolge je Bild ---
	/**
	 * Rechnet Mochipo einen Schritt weiter. Die Reihenfolge der Schritte zählt: Spätere lesen, was
	 * frühere im selben Bild geschrieben haben (Reaktion, einmalige Animation, Haltung).
	 */
	function update(seconds: number, rig: Rig, unit: number) {
		time += seconds;
		// Das Ei atmet nicht und hat keine Einfälle: Es kippelt
		const egg = shownName === EGG_FIGURE;
		const tempo = stepTempo(seconds);
		stepRepeatingCue();
		stepIdeas(seconds, egg);
		stepAnticipation(seconds, egg);
		stepWalk(seconds);
		stepPose(seconds, rig, tempo, egg);
		stepGrab(seconds, rig);
		stepEyesAndBlink(seconds);
		stepMouth(seconds, rig);
		stepSpots(seconds);
		stepEffects(seconds, egg);
		stepGaze(seconds, rig, unit);
	}

	/** Gewicht, Takt der Haltung, Blässe und das Ende einer Reaktion. Gibt den Takt zurück. */
	function stepTempo(seconds: number): number {
		heft = smooth(heft, heftTarget, FEEL.rates.heft, seconds);
		const tempo = tempoAt(heft);
		clipTime += seconds * tempo;
		// Blass bei krank und kritisch: Die Sättigung gleitet zum Ziel
		const paleNow = smooth(pale, mood.pale ?? 0, FEEL.rates.pale, seconds);
		if (Math.abs(paleNow - pale) > PALE_STEP) {
			pale = paleNow;
			tint = tintMatrix(lookHue, lookSaturation * (1 - pale));
		}
		if (reaction && time >= reaction.until) reaction = undefined;
		return tempo;
	}

	/** Wiederkehrender Laut der Stimmung: einmal je Durchlauf der Haltung. */
	function stepRepeatingCue() {
		const loops = Math.floor(clipTime / CLIPS[mood.clip].duration);
		if (loops > loopsHeard) {
			loopsHeard = loops;
			if (repeating && !voiceless()) sound.play(repeating, voice);
		}
	}

	/**
	 * Einfälle: nur wenn Mochipo zufrieden ist und gerade nichts anderes passiert – auch nicht,
	 * während jemand etwas heranträgt, ein Moment läuft oder Mochipo versteckt ist. Einfälle der
	 * Vorlieben haben Laute und Effekte.
	 */
	function stepIdeas(seconds: number, egg: boolean) {
		if (
			!isContent ||
			finger ||
			once ||
			reaction ||
			watchedScreen ||
			change ||
			hiddenFigure ||
			ducked ||
			egg ||
			time < calmUntil
		)
			return;
		// Schaut jemand zu und beschäftigt sich, kommen Einfälle doppelt so oft
		idleIn -= time < attentiveUntil ? seconds * 2 : seconds;
		if (idleIn > 0) return;
		const [from, to] = character.idleEvery;
		idleIn = (from + Math.random() * (to - from)) * quirks.idleEvery;
		// Ein Einfall der Vorlieben, sonst einer des Bewegungs-Charakters
		const quirk = pickQuirkAct(quirks, Math.random());
		const picked = pickIdleAct(character, Math.random());
		const act = motion.instead[picked] ?? picked;
		if (quirk) react(quirk);
		else if (act === "look") glance(randomSide(), FEEL.glanceSeconds);
		else playOnce(act);
	}

	/** Vorboten einer Entwicklung: ab und zu funkelt es oder Mochipo zappelt, nur wach. */
	function stepAnticipation(seconds: number, egg: boolean) {
		if (
			!anticipating ||
			egg ||
			mood === MOODS.asleep ||
			finger ||
			once ||
			reaction ||
			change ||
			hiddenFigure ||
			ducked
		)
			return;
		anticipateIn -= seconds;
		if (anticipateIn > 0) return;
		const [from, spread] = FEEL.anticipation.every;
		anticipateIn = from + Math.random() * spread;
		const wiggle = !motion.instead.wiggle && Math.random() < 0.5;
		if (wiggle) playOnce("wiggle");
		else if (!motion.skips.includes("sparkles")) react(ANTICIPATED);
		else glance(randomSide(), FEEL.glanceSeconds);
	}

	/** Zur Seite: Mochipo hüpft hin, so schnell, dass es die Bühne in `crossSeconds` quert. */
	function stepWalk(seconds: number) {
		const toGo = standTarget - standX;
		if (Math.abs(toGo) <= FEEL.arrived) return;
		const world = worldNow();
		const speed =
			(world.right - world.left) / (FEEL.crossSeconds * slowness(heft));
		standX += Math.sign(toGo) * Math.min(Math.abs(toGo), speed * seconds);
		if (once?.clip !== "hop") playOnce("hop");
		attend();
	}

	/** Haltung: Die einmalige Animation überschreibt nur ihre eigenen Größen der Stimmung. */
	function stepPose(seconds: number, rig: Rig, tempo: number, egg: boolean) {
		const bounce = character.bounce * quirks.bounce;
		const softness = character.softness * quirks.softness;
		let targets = sampleClip(CLIPS[mood.clip], clipTime);
		if (once) {
			once.time += seconds * tempo * once.pace;
			const clip = CLIPS[once.clip];
			if (once.time >= clip.duration) once = undefined;
			else targets = overlayClip(targets, clip, once.time);
		}
		targets = calm(targets, motion);
		if (ducked) targets = { ...targets, ...FEEL.duck, jump: 0, spin: 0 };
		if (egg) {
			once = undefined;
			targets = {
				...targets,
				squash: 1,
				lean: 0,
				melt: 0,
				puff: 0,
				jump: 0,
				spin: 0,
			};
		}

		const leanIn =
			character.leansIntoTouch && finger
				? clamp(
						((finger.x - rig.groundX) / rig.width) * FEEL.leanIn.share,
						-FEEL.leanIn.most,
						FEEL.leanIn.most,
					)
				: 0;
		// Rundlich schwingt das Wackeln langsamer und länger nach
		const heavy = 1 - HEFT.heavierWobble * roundOf(heft);
		const springs = FEEL.springs;
		springTo(
			squash,
			ducked
				? targets.squash
				: 1 + (targets.squash - 1) * bounce + quirks.upright,
			(springs.squash.stiffness * heavy) / softness,
			(springs.squash.damping * heavy) / softness,
			seconds,
		);
		springTo(
			lean,
			targets.lean * bounce + print.tilt + leanIn,
			springs.lean.stiffness / softness,
			springs.lean.damping / softness,
			seconds,
		);
		melt = smooth(melt, targets.melt, FEEL.rates.melt, seconds);
		puff = smooth(puff, targets.puff, FEEL.rates.puff, seconds);
		const hops = bounce * (1 - HEFT.lowerJump * roundOf(heft));
		jump = smooth(jump, targets.jump * hops, FEEL.rates.jump, seconds);
		// Die Drehung folgt einer drehenden Animation genau, sonst schliefe ein Purzelbaum ab.
		// Wird sie unterbrochen, rollt Mochipo zur nächsten ganzen Umdrehung aus, statt zu springen
		const turning =
			once !== undefined &&
			(CLIPS[once.clip] as Clip).keys.some(
				(key) => key.values.spin !== undefined,
			);
		if (turning) spin = targets.spin + Math.round(spin - targets.spin);
		else {
			spin = smooth(spin, Math.round(spin), FEEL.rates.spin, seconds);
			if (Math.abs(spin - Math.round(spin)) < FEEL.arrived) spin = 0;
		}
		lids = smooth(lids, targets.eyes, FEEL.rates.lids, seconds);
		const [wantLeft, wantRight] = reaction?.lids ?? OPEN_LIDS;
		winkLeft = smooth(winkLeft, wantLeft, FEEL.rates.wink, seconds);
		winkRight = smooth(winkRight, wantRight, FEEL.rates.wink, seconds);
		if (egg) stepEgg(seconds);
		else {
			halt(rock);
			eggLight = 0;
		}
	}

	/** Delle: folgt dem Finger straff, schwingt nach dem Loslassen aus; Wellen klingen ab. */
	function stepGrab(seconds: number, rig: Rig) {
		const softness = character.softness * quirks.softness;
		let targetX = 0;
		let targetY = 0;
		if (finger && grabOrigin) {
			targetX = finger.x - grabOrigin.x;
			targetY = finger.y - grabOrigin.y;
			const length = Math.hypot(targetX, targetY);
			const limit = FEEL.grab.most * rig.width;
			if (length > limit) {
				targetX *= limit / length;
				targetY *= limit / length;
			}
		}
		const { held, loose } = FEEL.springs;
		const holding = finger !== undefined;
		const stiffness = holding ? held.stiffness : loose.stiffness / softness;
		const damping = holding ? held.damping : loose.damping / softness;
		springTo(grabX, targetX, stiffness, damping, seconds);
		springTo(grabY, targetY, stiffness, damping, seconds);

		ripples = ripples
			.map((each) => ({ ...each, age: each.age + seconds }))
			.filter((each) => each.age < FEEL.ripples.seconds);
	}

	/** Augen: Wechsel des Zustands wie ein Blinzeln – zu, tauschen, auf; dazu Blinzeln in unregelmäßigen Abständen. */
	function stepEyesAndBlink(seconds: number) {
		eyes = stepEyes(eyes, reaction?.eyes ?? mood.eyes, seconds);
		blinkIn -= seconds;
		if (blinkIn <= 0) {
			const [from, spread] = FEEL.blink.spread;
			blink = FEEL.blink.seconds;
			blinkIn =
				print.blinkEvery * quirks.blinkEvery * (from + Math.random() * spread);
		}
		blink = Math.max(0, blink - seconds);
	}

	/** Mund: geht dem Herangetragenen entgegen auf, gleitet zur gewünschten Form, atmet bei Bedarf mit. */
	function stepMouth(seconds: number, rig: Rig) {
		if (watchedScreen) watched = toFigure(watchedScreen);
		let near = 0;
		if (watched && shown && !reaction) {
			const mouthAt = shown.mouth;
			const distance = Math.hypot(watched.x - mouthAt.x, watched.y - mouthAt.y);
			near = clamp(
				FEEL.watch.open - distance / (rig.width * FEEL.watch.reach),
				0,
				1,
			);
		}
		expecting = smooth(expecting, near, FEEL.rates.expecting, seconds);
		const restingMouth = MOUTHS[reaction?.mouth ?? mood.mouth];
		const wantedMouth =
			expecting > FAINT
				? mixMouth(restingMouth, FEEL.expectingMouth, expecting)
				: restingMouth;
		mouth = mixMouth(mouth, wantedMouth, catchUp(FEEL.rates.mouth, seconds));
		breathe = smooth(
			breathe,
			reaction ? 0 : (mood.breathe ?? 0),
			FEEL.rates.breathe,
			seconds,
		);
	}

	/**
	 * Flecken blenden weich ein und aus; der geschrubbte verblasst mit dem Schwamm. Ist er ab,
	 * bleibt er so blass, bis er ganz verschwunden ist.
	 */
	function stepSpots(seconds: number) {
		SPOTS.forEach((_, index) => {
			const there = spotsOn[index] ?? false;
			const level = smooth(
				spotLevels[index] ?? 0,
				there ? 1 : 0,
				FEEL.rates.spots,
				seconds,
			);
			spotLevels[index] = level;
			if (there)
				spotWear[index] = smooth(
					spotWear[index] ?? 0,
					index === spotTarget ? scrubbed : 0,
					FEEL.rates.wear,
					seconds,
				);
			else if (level < FAINT) spotWear[index] = 0;
		});
	}

	/** Effekte blenden weich ein und aus; Merkmale der Vorlieben laufen leise mit, nur wach. */
	function stepEffects(seconds: number, egg: boolean) {
		for (const name of EFFECT_NAMES) {
			const skipped = motion.skips.includes(name);
			// Im Versteck funkelt und dampft nichts: Es verriete den richtigen Busch
			const on =
				!skipped &&
				!egg &&
				!ducked &&
				((!reaction?.alone && mood.effects.includes(name)) ||
					(reaction?.effects?.includes(name) ?? false));
			const quiet =
				skipped || egg || ducked || mood === MOODS.asleep
					? 0
					: FEEL.quietEffects * (quirks.effects[name] ?? 0);
			effectLevels.set(
				name,
				smooth(
					effectLevels.get(name) ?? 0,
					on ? 1 : quiet,
					FEEL.rates.effects,
					seconds,
				),
			);
		}
	}

	/**
	 * Blick: zum Finger, zum Herangetragenen oder einem bewegten Gegenstand, bei einem Einfall zur
	 * Seite, sonst geradeaus. In der Ankündigung einer Entwicklung zu den Pünktchen hinauf.
	 */
	function stepGaze(seconds: number, rig: Rig, unit: number) {
		const { gaze } = FEEL;
		let lookX = 0;
		let lookY = 0;
		const target = finger ?? watched ?? movingProp();
		if (target) {
			lookX = (target.x - rig.groundX) * gaze.follow;
			lookY = (target.y - (rig.groundY + rig.height / 2)) * gaze.follow;
		} else if (time < lookUntil) lookX = lookSide * gaze.aside * unit;
		if (gazeLift > 0) lookY = gazeLift * gaze.up * unit;
		const mostX = gaze.mostX * unit;
		const mostY = gaze.mostY * unit;
		gazeX = smooth(
			gazeX,
			clamp(lookX, -mostX, mostX),
			FEEL.rates.gaze,
			seconds,
		);
		gazeY = smooth(
			gazeY,
			clamp(lookY, -mostY, mostY),
			FEEL.rates.gaze,
			seconds,
		);
	}

	// --- Zeichnen: Vierecke ---
	/** Aufrechtes Viereck von (`left`, `bottom`) bis (`right`, `top`) nach `quadPositions`. */
	function boxQuad(left: number, bottom: number, right: number, top: number) {
		quadPositions.set([left, bottom, right, bottom, left, top, right, top]);
	}

	/** Aufrechtes Viereck um einen Punkt der Welt, gezeichnet im Bild der Figur. */
	function worldQuad(
		x: number,
		y: number,
		halfWidth: number,
		halfHeight: number,
	) {
		boxQuad(
			figureX(x - halfWidth),
			figureY(y - halfHeight),
			figureX(x + halfWidth),
			figureY(y + halfHeight),
		);
	}

	/** Ein Rechteck in Bildkoordinaten der Figur, um seine Mitte. */
	function patchQuad(patch: Patch) {
		boxQuad(
			patch.x - patch.halfWidth,
			patch.y - patch.halfHeight,
			patch.x + patch.halfWidth,
			patch.y + patch.halfHeight,
		);
	}

	/**
	 * Quadrat um (`x`, `y`) mit halber Kantenlänge `half`, um `angle` gedreht, nach
	 * `quadPositions`; `place` bringt jede Ecke an ihre Stelle.
	 */
	function turnedQuad(
		place: Place | undefined,
		x: number,
		y: number,
		half: number,
		angle: number,
	) {
		const cos = Math.cos(angle) * half;
		const sin = Math.sin(angle) * half;
		let n = 0;
		for (const sy of [-1, 1]) {
			for (const sx of [-1, 1]) {
				const cornerX = x + sx * cos - sy * sin;
				const cornerY = y + sx * sin + sy * cos;
				if (place) place(cornerX, cornerY, quadPositions, n);
				else {
					quadPositions[n] = cornerX;
					quadPositions[n + 1] = cornerY;
				}
				n += 2;
			}
		}
	}

	/** Quadrat um einen Punkt, gedreht, ohne Verformung. */
	const squareQuad = (x: number, y: number, half: number, angle: number) =>
		turnedQuad(undefined, x, y, half, angle);

	/**
	 * Ein Bild, das auf dem Körper klebt (Flecken, Andenken, Schaum, Bissen): jede Ecke wandert mit
	 * dem Gelee, so neigt und dreht es sich mit (auch beim Salto). Ort in Bildkoordinaten der Figur.
	 */
	const markQuad = (place: Place, mark: Mark) =>
		turnedQuad(place, mark.x, mark.y, mark.half, mark.angle);

	// --- Zeichnen: Gegenstände ---
	/** Kontaktschatten der Gegenstände: kleiner und blasser, je höher sie sind. */
	function drawPropShadows() {
		if (!shadowTexture) return;
		for (const { prop, spriteId, size } of props.values()) {
			const known = spriteIndex.get(spriteId);
			const sprite = known && scaledSprite(known, size);
			// Wer fliegt oder irgendwo sitzt, wirft keinen Schatten auf den Boden
			if (!sprite || prop.kind === "flyer" || prop.kind === "fixed") continue;
			const height = Math.min(1, prop.h / PROP_SHADOW.lift);
			const visible = prop.shown.value;
			if (visible < PROP_FAINT) continue;
			const [left, , right] = sprite.box;
			const halfWidth =
				(((right - left) * sprite.size) / 2) *
				PROP_SHADOW.width *
				(1 - PROP_SHADOW.shrink * height) *
				visible;
			worldQuad(
				centerOf(prop, sprite).x,
				-prop.z,
				halfWidth,
				halfWidth * PROP_SHADOW.flat,
			);
			painter.draw(
				unitQuad,
				quadPositions,
				shadowTexture,
				PROP_SHADOW.alpha *
					(1 - PROP_SHADOW.fade * height) *
					Math.min(1, visible) *
					(1 - PROP_SHADOW.dimmed * dimness),
				groundTint,
			);
		}
	}

	/** Ein Bild eines Gegenstands: gedreht um den Standpunkt, gestaucht über dem Boden. */
	function drawSprite(
		prop: Prop,
		sprite: PropSprite,
		mesh: Mesh,
		texture: WebGLTexture,
		size: number,
		angle: number,
		tint?: Tint,
	) {
		const room = UNDIMMED.test(sprite.id) ? propTint : dimTint;
		const shade = tint ? combined(room, tint) : room;
		const [u, v] = sprite.anchor;
		const radius = sprite.radius ?? 0;
		const ax = prop.x;
		const ay = standY(prop, sprite);
		// Stauchen über dem Aufsetzpunkt: bei Bällen die Unterseite
		const pivot = ay - radius;
		const squashY = prop.squash.value;
		const squashX = 1 / Math.sqrt(Math.max(SPRITE_SQUASH_LEAST, squashY));
		const grow = Math.max(0, prop.shown.value);
		const cos = Math.cos(angle);
		const sin = Math.sin(angle);
		let n = 0;
		for (const sy of [-v, 1 - v]) {
			for (const sx of [-u, 1 - u]) {
				const lx = sx * size * grow;
				const ly = sy * size * grow;
				const rx = ax + lx * cos - ly * sin;
				const ry = ay + lx * sin + ly * cos;
				quadPositions[n++] = figureX(ax + (rx - ax) * squashX);
				quadPositions[n++] = figureY(pivot + (ry - pivot) * squashY);
			}
		}
		painter.draw(mesh, quadPositions, texture, 1, shade);
	}

	/** Warmer Schein hinter einer goldenen Blüte: So fällt sie auch im Augenwinkel auf. */
	function drawHalo(prop: Prop, sprite: PropSprite) {
		if (!glowTexture) return;
		const center = centerOf(prop, sprite);
		const half = sprite.size * HALO.size * Math.max(0, prop.shown.value);
		worldQuad(center.x, center.y, half, half);
		painter.draw(unitQuad, quadPositions, glowTexture, HALO.alpha, HALO.tint);
	}

	/** Gegenstände vor oder hinter Mochipo, je nachdem, wo sie liegen. */
	function drawProps(front: boolean) {
		const shine = spriteIndex.get("shine");
		const shineMesh = propMeshes.get("shine");
		let shineTexture: WebGLTexture | undefined;
		const cover = behind === undefined ? undefined : props.get(behind);
		const order = [...props.values()]
			.filter(
				(entry) =>
					(entry.prop.z >= 0 ||
						entry.prop.grip !== undefined ||
						entry === cover) === front,
			)
			.sort((a, b) => a.prop.z - b.prop.z);
		for (const entry of order) {
			const { prop } = entry;
			const id = shownSpriteOf(prop, entry, !motion.wobble);
			const known = spriteIndex.get(id);
			const sprite = known && scaledSprite(known, entry.size);
			const texture = propTexture(id);
			const mesh = propMeshes.get(id);
			if (!sprite || !mesh || !texture || prop.shown.value < PROP_FAINT)
				continue;
			if (entry.golden) drawHalo(prop, sprite);
			drawSprite(
				prop,
				sprite,
				mesh,
				texture,
				sprite.size,
				prop.angle,
				entry.golden ? GOLDEN : undefined,
			);
			// Bälle: Der Glanz dreht sich nicht mit, das Licht bleibt, wo es ist
			shineTexture ??= propTexture("shine");
			if (sprite.radius && shine?.radius && shineMesh && shineTexture)
				drawSprite(
					prop,
					sprite,
					shineMesh,
					shineTexture,
					shine.size * (sprite.radius / shine.radius),
					0,
				);
		}
	}

	/** Knöpfe über den Gegenständen: wandern mit und decken mindestens 48 × 48 px ab. */
	function placeElements() {
		let rect: DOMRect | undefined;
		for (const [name, element] of elements) {
			const entry = props.get(name);
			if (!entry || entry.prop.leaving) continue;
			const { prop, spriteId, size } = entry;
			if (element.dataset.placed === undefined) element.dataset.placed = "";
			const known = spriteIndex.get(spriteId);
			const sprite = scaledSprite(known ?? FALLBACK_SPRITE, size);
			rect ??= canvas.getBoundingClientRect();
			const unit = figureSize(rect.width, rect.height);
			const center = centerOf(prop, sprite);
			const at = worldToScreen(rect, center.x, center.y);
			const [left, bottom, right, top] = sprite.box;
			const width = Math.max(
				BUTTON.least,
				(right - left) * sprite.size * unit * BUTTON.margin,
			);
			const height = Math.max(
				BUTTON.least,
				(top - bottom) * sprite.size * unit * BUTTON.margin,
			);
			const parent = element.offsetParent?.getBoundingClientRect();
			const x = Math.round(at.x - width / 2 - (parent?.left ?? 0));
			const y = Math.round(at.y - height / 2 - (parent?.top ?? 0));
			const style = `translate(${x}px, ${y}px)`;
			if (element.style.transform !== style) element.style.transform = style;
			const w = `${Math.round(width)}px`;
			const h = `${Math.round(height)}px`;
			if (element.style.width !== w) element.style.width = w;
			if (element.style.height !== h) element.style.height = h;
			const drawn = known && propTexture(spriteId) ? "true" : "false";
			if (element.dataset.drawn !== drawn) element.dataset.drawn = drawn;
		}
	}

	// --- Zeichnen: große Momente ---
	/**
	 * Lichtpünktchen einer Entwicklung oder die Funken beim Aufspringen der Schale. Bei der
	 * Reifeform rosa, und am Höhepunkt stieben Blüten statt Funken. Erst die hinter Mochipo
	 * (`front` falsch), nach der Figur die davor.
	 */
	function drawMotes(front: boolean) {
		if (!glowTexture) return;
		let style: ChangeStyle | undefined;
		let age = 0;
		if (change && CHANGES[change.style].motes > 0) {
			style = change.style;
			age = change.age;
		} else if (sparks !== undefined) {
			style = "evolve";
			age = swapAt(CHANGES.evolve) + sparks;
		}
		if (!style) return;
		const dome = worldNow().dome;
		if (!dome) return;
		const timing = CHANGES[style];
		const count = motion.wobble ? timing.motes : Math.ceil(timing.motes / 2);
		const petal = style === "bloom" ? propMeshes.get("petal") : undefined;
		const petalTexture = petal && propTexture("petal");
		const scattering = age >= swapAt(timing);
		for (let i = 0; i < count; i++) {
			const mote = moteAt(timing, i, count, age, !motion.wobble);
			if (!mote || mote.behind === front) continue;
			const x = figureX(dome.x + mote.x * dome.halfWidth);
			const y = figureY(dome.height * 0.5 + mote.y * dome.height);
			const small = change ? 1 : MOTE_LOOK.spark;
			const half = (mote.size * small * dome.halfWidth * 2) / scale;
			if (petal && petalTexture && scattering) {
				squareQuad(x, y, half * MOTE_LOOK.petal, age * MOTE_LOOK.petalTurn + i);
				painter.draw(petal, quadPositions, petalTexture, mote.alpha);
				continue;
			}
			squareQuad(x, y, half * MOTE_LOOK.glow, 0);
			painter.draw(
				unitQuad,
				quadPositions,
				glowTexture,
				mote.alpha,
				style === "bloom" ? MOTE_PINK : MOTE_GOLD,
			);
		}
	}

	/** Ein leuchtendes Viereck in der Welt (Schein, Licht des Abschieds). */
	function drawShine(shine: Shine, texture: WebGLTexture) {
		worldQuad(shine.x, shine.y, shine.half, shine.half);
		painter.draw(unitQuad, quadPositions, texture, shine.alpha);
	}

	/** Das Licht beim Abschied: steigt, wird kleiner, pulsiert leicht, verblasst am Ende. */
	function drawLight() {
		if (light && glowTexture)
			drawShine(lightShine(light, motion.sway), glowTexture);
	}

	/** Heller Schein (`flash`): wächst und verblasst. */
	function drawGlow() {
		if (!glow || !glowTexture) return;
		const shine = glowShine(glow);
		if (!shine) {
			glow = undefined;
			return;
		}
		drawShine(shine, glowTexture);
	}

	// --- Zeichnen: Mochipo ---
	/** Schatten am Boden, darin ein Schimmer in Mochipos Farbe: Licht fällt durch das Gelee. */
	function drawShadow(rig: Rig, unit: number, line: Color) {
		if (!shadowTexture) return;
		const { shadow, caustic } = shadowOf(
			rig,
			unit,
			{ squash: squash.value, melt, puff, jump },
			girthScale(heft, 0).width,
			darkness,
		);
		patchQuad(shadow);
		painter.draw(
			unitQuad,
			quadPositions,
			shadowTexture,
			shadow.alpha,
			groundTint,
		);
		patchQuad(caustic);
		painter.draw(
			unitQuad,
			quadPositions,
			shadowTexture,
			caustic.alpha,
			diagonal(causticColor(line)),
		);
	}

	/** Bissen im Gelee: sinkt vom Mund nach unten und löst sich auf. */
	function drawBite(place: Place, rig: Rig) {
		if (!bite || !effectsTexture) return;
		const mark = biteMark(bite, rig);
		markQuad(place, mark);
		painter.setUvs(effectMesh, EFFECT_UVS.bite);
		painter.draw(
			effectMesh,
			quadPositions,
			effectsTexture,
			mark.alpha,
			diagonal(bite.color),
		);
	}

	/**
	 * Decke im Urlaubs-Modus: Ihr sichtbarer Ausschnitt deckt die untere Körperhälfte, oben
	 * schmaler wie der Körper; jeder Gitterpunkt wandert mit dem Atem.
	 */
	function drawBlanket(place: Place, rig: Rig) {
		if (blanket < FAINT) return;
		const texture = propTexture("blanket");
		if (!texture || !blanketMesh) return;
		const { columns, rows } = BLANKET;
		for (let row = 0; row <= rows; row++)
			for (let column = 0; column <= columns; column++) {
				const at = blanketPoint(rig, row, column);
				place(at.x, at.y, blanketPositions, (row * (columns + 1) + column) * 2);
			}
		painter.draw(blanketMesh, blanketPositions, texture, blanket, propTint);
	}

	/**
	 * Die Augen, mit Lid und eigenen Glanzpunkten. Sie sitzen auf dem Gelee, verzerren sich aber
	 * nur zum Teil mit. Zustände mit Lid werden von oben abgedeckt, die übrigen beim Wechsel
	 * gestaucht. Verzerrt wird am aufrechten Körper, gedreht dann ganz (Purzelbaum). Die Augen
	 * bleiben ungefärbt: `lidColor` ist die Kontur, wie sie gerendert wurde.
	 */
	function drawEyes(
		part: EyesPart,
		upright: Place,
		rig: Rig,
		pose: Pose,
		lidColor: Color,
	) {
		const row = eyeRow(part.layer, eyes.shown);
		const blinks = part.layer.states[row]?.blinks ?? false;
		const glint = part.glints ? glintRow(part.layer, eyes.shown) : -1;
		const shimmering = eyes.shown === "wet" && motion.wobble;
		const spinAll = (positions: Float32Array | number[]) => {
			for (let corner = 0; corner < positions.length; corner += 2)
				spinPoint(rig, pose, positions, corner);
		};
		for (const [index, eye] of part.eyes.entries()) {
			const wink = index === 0 ? winkLeft : winkRight;
			const open = eyeOpening(eyes, blinks, lids * wink, blink > 0);
			const placed = eyeFrame(upright, eye, gazeX, gazeY);
			const outline = eye.outlines[row];
			const uvs = eye.uvs[row];
			if (!uvs) continue;
			if (!blinks || !outline) {
				// Ohne Lid: beim Wechsel um die Mitte gestaucht; Glanzpunkte gibt es hier nicht
				painter.setUvs(eye.mesh, uvs);
				frameQuad(
					placed,
					eye.left,
					eye.right,
					eye.bottom * open,
					eye.top * open,
					quadPositions,
				);
				spinAll(quadPositions);
				painter.draw(eye.mesh, quadPositions, part.texture, 1);
				continue;
			}
			// Das Lid deckt das Auge von oben ab: Ausschnitt und Bild oben gekürzt
			const lid = lidOf(eye, outline, open, LID.thickness);
			cutUvs(uvs, eye, lid.top, cutBuffer);
			painter.setUvs(eye.mesh, cutBuffer);
			frameQuad(
				placed,
				eye.left,
				eye.right,
				eye.bottom,
				lid.top,
				quadPositions,
			);
			spinAll(quadPositions);
			painter.draw(eye.mesh, quadPositions, part.texture, 1);

			// Glanzpunkte: starr, gleich groß, enden an der Unterkante des Lidstrichs; feucht
			// zittern sie. Der Strich liegt im verformten Rahmen, der Glanz im starren
			const glintUvs = eye.glintUvs[glint];
			if (part.glints && glintUvs) {
				let dx = 0;
				let dy = 0;
				if (shimmering) [dx, dy] = shimmer(time, index, GLINT_SHIMMER);
				const still = rigidFrame(placed);
				const glintTop = lid.line
					? (placed.by * (lid.line.y - LID.thickness / 2) - dy) / still.by
					: eye.top;
				const top = clamp(glintTop, eye.bottom, eye.top);
				cutUvs(glintUvs, eye, top, cutBuffer);
				painter.setUvs(eye.glintMesh, cutBuffer);
				frameQuad(
					{ ...still, x: still.x + dx, y: still.y + dy },
					eye.left,
					eye.right,
					eye.bottom,
					top,
					quadPositions,
				);
				spinAll(quadPositions);
				painter.draw(eye.glintMesh, quadPositions, part.glints, 1);
			}

			// Der Lidstrich zuletzt: Er deckt die Schnittkanten von Auge und Glanz
			if (lid.line) {
				const { x, y, half } = lid.line;
				lidPoints.length = 0;
				for (let k = 0; k <= LID.points; k++)
					framePoint(
						placed,
						x - half + (2 * half * k) / LID.points,
						y,
						lidPoints,
						k * 2,
					);
				spinAll(lidPoints);
				const stroke = buildStroke(lidPoints, LID.thickness);
				painter.fill(stroke.triangles, stroke.edges, lidColor);
			}
		}
	}

	/** Was das Ei selbst wählt: das Baby und das Licht in den Rissen. */
	function eggChoice(id: string): string | undefined {
		if (shownName !== EGG_FIGURE) return undefined;
		if (id === "inside") return eggInside;
		if (id === "light") return eggLight > FAINT ? "on" : NONE;
		return undefined;
	}

	/** Ein Fleck auf dem Körper, verblasst, so weit er abgeschrubbt ist. */
	function drawSpot(index: number, place: Place, rig: Rig) {
		const level = spotLevels[index] ?? 0;
		if (level < FAINT) return;
		const mark = spotMark(index, level, spotWear[index] ?? 0, rig);
		if (!mark) return;
		const texture = propTexture(mark.sprite);
		const mesh = propMeshes.get(mark.sprite);
		if (!texture || !mesh) return;
		markQuad(place, mark);
		painter.draw(mesh, quadPositions, texture, mark.alpha);
	}

	/** Mochipo: Schatten, Ebenen, was auf dem Körper liegt, Effekte. */
	function draw(loadedFigure: Loaded, layers: readonly Part[]) {
		const { figure, rig, unit } = loadedFigure;
		const pose: Pose = {
			squash: squash.value,
			lean: lean.value,
			melt,
			puff,
			jump,
			spin,
			girth: heft,
			rock: rock.value,
		};
		const grab: Grab | undefined = grabOrigin
			? {
					x: grabOrigin.x,
					y: grabOrigin.y,
					dx: grabX.value,
					dy: grabY.value,
					radius: FEEL.grab.radius * rig.width,
				}
			: undefined;
		const place: Place = (x, y, out, offset = 0) =>
			deformPoint(rig, pose, grab, ripples, x, y, out, offset);
		const uprightPose: Pose = { ...pose, spin: 0 };
		const upright: Place = (x, y, out) =>
			deformPoint(rig, uprightPose, grab, ripples, x, y, out);

		const line = tintColor(tint, figure.line);
		drawShadow(rig, unit, line);
		drawLayers(layers, place, upright, loadedFigure, pose, line);
		drawSpotsAndFoam(place, rig);
		drawKeepsakes(place, figure, rig);
		drawEffects(place, figure, rig);
	}

	/** Die Ebenen der Figur in ihrer Reihenfolge. `line`: die umgefärbte Kontur. */
	function drawLayers(
		layers: readonly Part[],
		place: Place,
		upright: Place,
		{ figure, rig, unit }: Loaded,
		pose: Pose,
		line: Color,
	) {
		const drawGrid = (part: GridPart, alpha = 1) => {
			for (let i = 0; i < part.rest.length; i += 2)
				place(part.rest[i] ?? 0, part.rest[i + 1] ?? 0, part.positions, i);
			painter.draw(part.mesh, part.positions, part.texture, alpha, tint);
			// Rosigere Bäckchen beim Genießer: die Ebene ein zweites Mal, durchscheinend
			if (part.id === "face" && quirks.blush > FAINT)
				painter.draw(
					part.mesh,
					part.positions,
					part.texture,
					quirks.blush,
					tint,
				);
		};
		for (const part of layers) {
			switch (part.kind) {
				case "grid":
					drawGrid(part);
					// Der Bissen liegt im Gelee: über dem Körper, unter dem Gesicht, durchscheinend
					if (part.id === "body") drawBite(place, rig);
					break;
				case "choice": {
					// „none“: keine Fassung zeigen (das Ei ohne Risse)
					const picked = eggChoice(part.id) ?? choices[part.id];
					if (picked === NONE) break;
					const option = part.options.get(picked ?? "") ?? part.first;
					// Vorboten: Das Blättchen schimmert im Takt
					if (part.id === "sprout" && anticipating) {
						painter.brighten(
							Math.max(
								bright,
								SPROUT_SHIMMER.bright *
									(0.5 + 0.5 * Math.sin(time * SPROUT_SHIMMER.rate)),
							),
						);
						drawGrid(option);
						painter.brighten(bright);
						break;
					}
					// Licht in den Rissen: blendet ein
					drawGrid(option, part.id === "light" ? Math.min(1, eggLight) : 1);
					break;
				}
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
					const opening = breath + sound.level() * MOUTH.speaking;
					const geometry = buildMouth(
						opening > 0.001 ? { ...mouth, open: mouth.open + opening } : mouth,
						part.anchor,
						MOUTH.thickness * (1 - MOUTH.grows + MOUTH.grows * unit),
						place,
					);
					painter.fill(geometry.interior, undefined, times(line, MOUTH.inside));
					painter.fill(geometry.tongue, geometry.tongueEdges, MOUTH.tongue);
					painter.fill(geometry.outline, geometry.outlineEdges, line);
					break;
				}
				case "eyes":
					drawEyes(part, upright, rig, pose, figure.line);
					break;
			}
		}
	}

	/**
	 * Flecken sitzen auf dem Körper und wackeln mit, darüber der Schaum: wächst, wandert mit dem
	 * Körper und zerplatzt beim Abspülen. Der Fleck, an dem geschrubbt wird, liegt über dem
	 * Schaum: Sonst deckte der Schaum zu, wie er verblasst. Dazwischen die Decke.
	 */
	function drawSpotsAndFoam(place: Place, rig: Rig) {
		const scrubbing =
			spotTarget !== undefined && (spotWear[spotTarget] ?? 0) > FAINT
				? spotTarget
				: undefined;
		for (const index of SPOTS.keys())
			if (index !== scrubbing) drawSpot(index, place, rig);

		drawBlanket(place, rig);

		if (effectsTexture && foams.length > 0) {
			painter.setUvs(effectMesh, EFFECT_UVS.foam);
			for (const foam of foams) {
				const mark = foamMark(foam, rig);
				if (mark.alpha < FAINT) continue;
				markQuad(place, mark);
				painter.draw(effectMesh, quadPositions, effectsTexture, mark.alpha);
			}
		}
		if (scrubbing !== undefined) drawSpot(scrubbing, place, rig);
	}

	/** Andenken an ihren Plätzen: wandern, neigen und drehen sich mit dem Körper. */
	function drawKeepsakes(place: Place, figure: Figure, rig: Rig) {
		for (const [index, preference] of keepsakes.entries()) {
			const texture = propTexture(`keep-${preference}`);
			const mesh = propMeshes.get(`keep-${preference}`);
			const mark = keepsakeMark(index, figure.anchors, rig);
			if (!texture || !mesh || !mark) continue;
			markQuad(place, mark);
			painter.draw(mesh, quadPositions, texture, mark.alpha);
		}
	}

	/** Effekt-Elemente: Der Ankerpunkt wandert mit dem Körper, die Bahn ist frei. */
	function drawEffects(place: Place, figure: Figure, rig: Rig) {
		if (!effectsTexture) return;
		for (const name of EFFECT_NAMES) {
			const level = effectLevels.get(name) ?? 0;
			if (level < FAINT) continue;
			for (const particle of sampleEffect(EFFECTS[name], time)) {
				// Benannter Ankerpunkt der Figur, sonst der Ort relativ zum Körper
				const named = particle.anchorName
					? figure.anchors[particle.anchorName]
					: undefined;
				place(
					named
						? named[0] + particle.offsetX * rig.width
						: rig.groundX + particle.anchorX * rig.width,
					named
						? named[1] + particle.offsetY * rig.height
						: rig.groundY + particle.anchorY * rig.height,
					anchorPoint,
				);
				squareQuad(
					(anchorPoint[0] ?? 0) + particle.x * rig.width,
					(anchorPoint[1] ?? 0) + particle.y * rig.height,
					(particle.size * rig.width) / 2,
					particle.rotation,
				);
				painter.setUvs(effectMesh, EFFECT_UVS[particle.sprite]);
				painter.draw(
					effectMesh,
					quadPositions,
					effectsTexture,
					particle.alpha * level,
				);
			}
		}
	}

	/** Alles in einem Bild: Gegenstände hinten, Mochipo an seinem Platz, Gegenstände vorn, Momente. */
	function drawScene(layers: readonly Part[] | undefined) {
		const map = projection(cssWidth, cssHeight, figureAt());
		painter.begin(map.scaleX, map.scaleY, map.baseX, map.baseY);
		drawPropShadows();
		drawProps(false);
		drawMotes(false);
		painter.shift(map.shiftX, map.baseY);
		painter.brighten(bright);
		if (shown && layers && figureVisible()) draw(shown, layers);
		painter.brighten(0);
		painter.shift(map.baseX, map.baseY);
		drawProps(true);
		drawGlow();
		drawMotes(true);
		drawLight();
	}

	// --- Schleife ---
	/** Rechnet und zeichnet ein Bild. */
	function step(now: number) {
		const seconds = Math.min(
			MAX_STEP_SECONDS,
			Math.max(0, (now - last) / 1000),
		);
		last = now;

		resize();
		stepRoom(seconds);
		stepProps(seconds);
		stepChange(seconds);
		stepAway(seconds);
		if (keepAfterMoment && !inMoment()) keepFigures(keepAfterMoment);
		if (glow) glow.age += seconds;
		if (sparks !== undefined) {
			sparks += seconds;
			if (sparks > SCATTER_SECONDS) sparks = undefined;
		}
		if (shown) update(seconds, shown.rig, shown.unit);
		const layers = shownName === undefined ? undefined : parts.get(shownName);
		placeElements();
		if (!lost) drawScene(layers);
	}

	function frame(now: number) {
		step(now);
		// Endet die Bühne während dieses Bildes (aus einem Rückruf), keine weitere Runde
		if (!destroyed) handle = requestAnimationFrame(frame);
	}

	build();
	canvas.addEventListener("webglcontextlost", onContextLost);
	canvas.addEventListener("webglcontextrestored", onContextRestored);
	canvas.addEventListener("pointerdown", onPointerDown);
	canvas.addEventListener("pointermove", onPointerMove);
	canvas.addEventListener("pointerup", onPointerUp);
	canvas.addEventListener("pointercancel", onPointerUp);
	handle = requestAnimationFrame(frame);

	return {
		// --- Laden ---
		prepare,
		keepFigures,

		// --- Aussehen und Ausdruck ---
		setLook(look) {
			wanted = look;
			applyLook();
			if (look && !loaded.has(look.figure))
				void prepare([look.figure]).catch((error: unknown) => {
					console.error(error);
				});
		},
		setMood(name, quiet = false) {
			mood = MOODS[name];
			repeating = mood.repeat ? mood.cue : undefined;
			loopsHeard = 0;
			if (!quiet && !voiceless())
				sound.play(mood.cue, voice, FEEL.cueDelay.mood);
			isContent = name === "content";
			clipTime = 0;
			lookUntil = 0;
			once = undefined;
			reaction = undefined;
		},
		setCharacter(name) {
			character = CHARACTERS[name];
			print = fingerprint(character.seed);
			voice = voiceNow();
			idleIn = FEEL.firstIdea;
		},
		setQuirks(next) {
			quirks = next;
			voice = voiceNow();
		},
		setHeft(next, instant = false) {
			heftTarget = Number.isFinite(next) ? clamp(next, -1, 1) : 0;
			if (!heftKnown || instant) heft = heftTarget;
			heftKnown = true;
			voice = voiceNow();
		},
		setAnticipation(on) {
			anticipating = on;
		},
		setKeepsakes(preferences) {
			keepsakes = preferences.slice(0, KEEPSAKE_SLOTS.length);
		},
		react,
		setMotion(name) {
			motion = MOTIONS[name];
			if (!motion.ripples) ripples = [];
		},

		// --- Lage und Zuwendung ---
		locate() {
			if (!shown) return undefined;
			const { rig } = shown;
			// Mund und Körperrahmen mit der Gestalt nach Gewicht
			const shaped = { ...REST_POSE, girth: heft };
			const at = shown.mouth;
			const mouthPoint = [0, 0];
			deformPoint(rig, shaped, undefined, [], at.x, at.y, mouthPoint);
			const mouthAt = { x: mouthPoint[0] ?? at.x, y: mouthPoint[1] ?? at.y };
			const box = bodyBox(rig, heft);
			const topLeft = toScreen(box.left, box.top);
			const bottomRight = toScreen(box.right, box.bottom);
			// Höchste Ebene in der gewählten Fassung: Blüte und Pusteblume ragen über den Körper
			let highest = rig.groundY + rig.height;
			for (const layer of shown.figure.layers) {
				if (layer.kind === "grid") highest = Math.max(highest, layer.box[3]);
				if (layer.kind === "choice") {
					const picked = choices[layer.id];
					if (picked !== NONE)
						highest = Math.max(highest, optionOf(layer, picked).box[3]);
				}
			}
			highest = rig.groundY + (highest - rig.groundY) * box.tall;
			return {
				top: toScreen(rig.groundX, highest).y,
				mouth: toScreen(mouthAt.x, mouthAt.y),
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
			attend();
		},
		attend,
		pet(zone) {
			if (!shown || !figureVisible()) return;
			// Wie beim Antippen: Eine Weile kommen Einfälle öfter
			attend();
			tapped(zone, shown.rig.width * FEEL.petAside);
		},
		glance,

		// --- Platz auf der Bühne ---
		moveTo(x) {
			standTarget = standAt(x);
		},
		standing: () => standX * FIGURE_SCALE,
		placeAt(x) {
			standTarget = standAt(x);
			standX = standTarget;
		},
		setHidden(hidden) {
			hiddenFigure = hidden;
		},
		setDucked(on) {
			ducked = on;
		},
		setBehind(name) {
			behind = name;
		},
		reach: () => worldNow().right * FIGURE_SCALE,
		sceneX: (clientX) => worldOf({ x: clientX, y: 0 }).x * FIGURE_SCALE,

		// --- Gegenstände ---
		setProps(list) {
			const names = new Set(list.map((placement) => placement.name));
			for (const [name, entry] of props)
				if (!names.has(name) && entry.until === undefined) {
					entry.prop.leaving = true;
					entry.prop.grip = undefined;
				}
			for (const placement of list) {
				const x = placement.x / FIGURE_SCALE;
				const z = placement.z / FIGURE_SCALE;
				const entry = props.get(placement.name);
				if (entry && !entry.prop.leaving) {
					// Fliegende bestimmen ihren Platz selbst (`flyProp`)
					if (entry.prop.kind !== "flyer") {
						entry.prop.homeX = x;
						entry.prop.homeZ = z;
					}
					// Anderes Bild am selben Platz: die Lampe an und aus
					entry.spriteId = placement.sprite;
					entry.flying = placement.flying;
					entry.flap = placement.flap;
					continue;
				}
				props.delete(placement.name);
				const sky = skyHeight(cssWidth, cssHeight);
				// Blüten fallen vom Himmel
				const prop = createProp(
					placement.kind,
					x,
					z,
					placement.h !== undefined
						? placement.h / FIGURE_SCALE
						: placement.fall
							? sky
							: 0,
				);
				if (placement.fall) prop.sink = sky / placement.fall;
				// Seifenblasen: vom Boden bis über den oberen Rand
				if (placement.rise) {
					prop.h =
						placement.h !== undefined
							? placement.h / FIGURE_SCALE
							: BUBBLE_START;
					prop.top = sky;
					prop.sink = -(sky - prop.h) / placement.rise;
				}
				props.set(placement.name, {
					prop,
					spriteId: placement.sprite,
					grab: undefined,
					flying: placement.flying,
					flap: placement.flap,
					quiet: placement.quiet,
					size: placement.size,
					golden: placement.golden,
				});
			}
		},
		bindProp(name, element) {
			elements.set(name, element);
			// Tauschen zwei Elemente ihre Namen, gehört dieser vielleicht schon dem anderen
			return () => {
				if (elements.get(name) === element) elements.delete(name);
			};
		},
		holdProp(name, at) {
			const entry = props.get(name);
			if (!entry || entry.prop.consumed) return;
			const { prop } = entry;
			if (!at) {
				prop.grip = undefined;
				prop.resting = false;
				entry.grab = undefined;
				// Vor Mochipo abgelegt: fällt davor auf den Boden, statt herausgeschleudert zu werden
				const sprite = spriteIndex.get(entry.spriteId);
				const dome = worldNow().dome;
				prop.passing = Boolean(
					sprite?.radius && dome && putDownBefore(prop, sprite.radius, dome),
				);
				return;
			}
			const world = worldOf(at);
			const sprite = sizedSprite(entry.spriteId);
			// Der Gegenstand hängt dort am Finger, wo man ihn gepackt hat
			entry.grab ??= { x: world.x - prop.x, y: world.y - standY(prop, sprite) };
			prop.grip = {
				x: world.x - entry.grab.x,
				h: world.y - entry.grab.y + prop.z - (sprite.radius ?? 0),
			};
			prop.resting = false;
			attend();
		},
		launchProp(name, target, seconds) {
			const entry = props.get(name);
			if (!entry || entry.prop.consumed) return;
			const sprite = sizedSprite(entry.spriteId);
			const world = worldOf(target);
			// Gezielt wird mit der sichtbaren Mitte; ein Ball zählt ab seiner Mitte
			const center = centerOf(entry.prop, sprite);
			const offset = center.y - standY(entry.prop, sprite);
			entry.grab = undefined;
			launch(
				entry.prop,
				sprite,
				{ x: world.x - (center.x - entry.prop.x), y: world.y - offset },
				seconds,
			);
		},
		nudgeProp(name, direction) {
			const entry = props.get(name);
			if (entry) nudge(entry.prop, direction);
		},
		slideProp(name, x, bow, seconds) {
			const entry = props.get(name);
			if (entry)
				slideTo(entry.prop, x / FIGURE_SCALE, bow / FIGURE_SCALE, seconds);
		},
		consumeProp(name, at) {
			const entry = props.get(name);
			if (!entry || entry.prop.consumed) return;
			const world = worldOf(at);
			entry.grab = undefined;
			entry.prop.grip = undefined;
			entry.prop.flight = undefined;
			entry.prop.consumed = { x: world.x, y: world.y, age: 0 };
			// Der Bissen wandert durchs Gelee
			if (shown) {
				const start = toFigure(at);
				bite = {
					x: start.x,
					y: start.y,
					age: 0,
					color: biteColor(entry.spriteId),
				};
			}
		},
		propAt(name) {
			const entry = props.get(name);
			if (!entry) return undefined;
			const center = centerOf(entry.prop, spriteOf(entry));
			return screenOfWorld(center.x, center.y);
		},
		propSpot(name) {
			const entry = props.get(name);
			if (!entry) return undefined;
			const center = centerOf(entry.prop, spriteOf(entry));
			return { x: center.x * FIGURE_SCALE, h: center.y * FIGURE_SCALE };
		},
		propTop(name) {
			const entry = props.get(name);
			const sprite = entry ? spriteIndex.get(entry.spriteId) : undefined;
			if (!entry || !sprite) return undefined;
			const top = topOf(entry.prop, sprite);
			return screenOfWorld(top.x, top.y);
		},
		flyProp(name, target, seconds) {
			// Eben erst gesetzt: Der Gast steht vielleicht erst im nächsten Bild auf der Bühne
			let tries = 0;
			const go = () => {
				const entry = props.get(name);
				if (!entry) {
					if (++tries < FLY_TRIES) requestAnimationFrame(go);
					return;
				}
				if (entry.prop.kind !== "flyer") return;
				const world = worldOf(target);
				glideTo(entry.prop, { x: world.x, h: world.y + entry.prop.z }, seconds);
			};
			go();
		},
		wiggleProp(name) {
			const entry = props.get(name);
			if (!entry) return;
			entry.prop.squash.velocity -= WIGGLE.kick;
			entry.prop.angle = WIGGLE.tilt;
		},

		// --- Raum ---
		setDark(dark) {
			darkTarget = dark ? 1 : 0;
		},
		setDimmed(dimmed) {
			dimTarget = dimmed ? 1 : 0;
		},
		setGround(shade) {
			groundTarget = shade;
			if (!groundSet) groundColor.splice(0, 3, ...shade);
			groundSet = true;
		},

		// --- Auf dem Körper ---
		setSpots(count) {
			spotsOn = placeSpots(spotsOn, count, spotTarget);
			if (spotTarget !== undefined && !spotsOn[spotTarget])
				spotTarget = undefined;
		},
		scrubSpot(progress, at) {
			scrubbed = clamp(progress, 0, 1);
			if (scrubbed === 0 || !shown) return;
			// Gemeint ist der Fleck, der dem Schwamm jetzt am nächsten ist; ohne Ort der bisherige
			if (!at && spotTarget !== undefined && spotsOn[spotTarget]) return;
			const { rig } = shown;
			const rubbed = at && toFigure(at);
			spotTarget = rubbed
				? nearestSpot(
						(rubbed.x - rig.groundX) / rig.width,
						(rubbed.y - rig.groundY) / rig.height,
						spotsOn,
						rig.height / rig.width,
					)
				: spotsOn.lastIndexOf(true);
			if (spotTarget === -1) spotTarget = undefined;
		},
		addFoam(at) {
			const rig = shown?.rig;
			if (!rig) return;
			const on = toFigure(at);
			spawnFoam(
				foams,
				(on.x - rig.groundX) / rig.width,
				(on.y - rig.groundY) / rig.height,
				Math.random(),
			);
		},
		rinseFoam() {
			for (const foam of foams) foam.rinse ??= 0;
		},
		setBlanket(on) {
			blanketTarget = on ? 1 : 0;
		},

		// --- Große Momente ---
		hatch(swap) {
			if (hatching) burstNow();
			return new Promise<void>((resolve) => {
				if (shownName !== EGG_FIGURE || !shown) {
					swap();
					resolve();
					return;
				}
				hatching = { age: 0, swap, done: resolve, shards: 0 };
				sound.music("rise", HATCH.rattle);
			});
		},
		transform(swap, style) {
			// Läuft noch eine, endet sie sofort, samt ihrer schon geplanten Musik
			if (change) {
				if (!change.swapped) change.swap();
				change.done();
				sound.hush();
			}
			return new Promise<void>((resolve) => {
				change = {
					age: 0,
					style,
					swapped: false,
					resolved: false,
					swap,
					done: resolve,
				};
				if (style === "age") sound.music("calm");
				else sound.music("rise", swapAt(CHANGES[style]));
			});
		},
		fadeAway(animated) {
			if (!animated || !shown) {
				depart();
				return Promise.resolve();
			}
			away?.done();
			return new Promise<void>((resolve) => {
				away = { age: 0, sung: false, done: resolve };
			});
		},
		restore() {
			away?.done();
			away = undefined;
			light = undefined;
			bright = 0;
			departed = undefined;
			unseenFigure = undefined;
		},

		destroy() {
			destroyed = true;
			// Schon geplante Musik eines Moments verstummt mit der Bühne
			sound.hush();
			change?.done();
			change = undefined;
			hatching?.done();
			hatching = undefined;
			away?.done();
			away = undefined;
			cancelAnimationFrame(handle);
			window.clearTimeout(prefetchTimer);
			canvas.removeEventListener("pointerdown", onPointerDown);
			canvas.removeEventListener("pointermove", onPointerMove);
			canvas.removeEventListener("pointerup", onPointerUp);
			canvas.removeEventListener("pointercancel", onPointerUp);
			canvas.removeEventListener("webglcontextlost", onContextLost);
			canvas.removeEventListener("webglcontextrestored", onContextRestored);
			painter.release();
		},
	};
}
