/**
 * Bühne der Szene: lädt Figuren im Ebenen-Format, rechnet je Bild Haltung und Ausdruck aus und zeichnet mit WebGL 2 –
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
	deformPoint,
	type Grab,
	girthScale,
	type Pose,
	REFERENCE_WIDTH,
	REST_POSE,
	type Rig,
	type Ripple,
	rigFromBox,
	rigidQuad,
	type Spring,
	spinPoint,
	stepSpring,
} from "./deform";
import {
	EFFECT_SPRITES,
	EFFECTS,
	type EffectName,
	sampleEffect,
} from "./effects";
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
	tapKick,
} from "./egg";
import {
	cutUvs,
	type EyeMotion,
	type EyeRest,
	eyeFrame,
	eyeOpening,
	framePoint,
	frameQuad,
	lidOf,
	type Outline,
	type Place,
	rigidFrame,
	shimmer,
	stepEyes,
} from "./eyes";
import {
	buildMouth,
	buildStroke,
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
	glintRow,
	imagesOf,
	optionOf,
	type Point,
	parseFigure,
	releasable,
} from "./figure";
import {
	createPainter,
	gridGeometry,
	loadImage,
	type Mesh,
	QUAD_INDICES,
	type Tint,
} from "./gl";
import { HEFT, roundOf, slowness } from "./heft";
import { FIGURE_PER_HEIGHT, FIGURE_SCALE, GROUND, PROP_SCALE } from "./layout";
import { type Look, tintColor, tintMatrix } from "./looks";
import {
	CHANGES,
	type ChangeStyle,
	changeEnds,
	changeFrame,
	moteAt,
	SCATTER_SECONDS,
	swapAt,
} from "./moments";
import { MOODS, type Mood, type MoodName } from "./moods";
import {
	calm,
	dampingFor,
	MOTIONS,
	type Motion,
	type MotionName,
} from "./motion";
import { createPace, isDue } from "./pace";
import {
	BASIC_SHEET,
	createProp,
	glideTo,
	isMoving,
	launch,
	nudge,
	type Prop,
	type PropAtlas,
	type PropKind,
	type PropSprite,
	parseProps,
	putDownBefore,
	spriteUvs,
	stepProp,
	thuds,
	type World,
} from "./props";
import { NO_QUIRKS, pickQuirkAct, type StageQuirks } from "./quirks";
import type { Reaction } from "./reactions";
import { CLIP_CUES, type CueName, MOOD_CUES, voiceFor } from "./sounds";
import { nearestSpot, placeSpots, SPOTS, spotAt } from "./spots";

export interface StageOptions {
	readonly canvas: HTMLCanvasElement;
	/** Adresse des Ordners mit den Figuren, mit „/“ am Ende. */
	readonly base: string;
	/** Ohne Angabe bleibt die Bühne stumm. */
	readonly sound?: Sound | undefined;
	/**
	 * Antippen ist Streicheln; `false` heißt abgelehnt, dann keine Freude. `zone` sagt,
	 * wo der Finger traf.
	 */
	readonly onPet?: ((zone: TouchZone) => boolean) | undefined;
	/**
	 * Ein Fleck wurde angetippt, an dieser Stelle. `true` heißt: Der Tipp ist damit erledigt (er
	 * wird gewaschen oder Mochipo wehrt sich), sonst zählt er als Streicheln.
	 */
	readonly onSpot?: ((at: ScreenPoint) => boolean) | undefined;
	/** Ein Ball hat Mochipo getroffen (`name` aus `setProps`). */
	readonly onPropHit?: ((name: string) => void) | undefined;
	/**
	 * Eine Blüte ist gefangen (`true`) oder am Boden gelandet (`false`); `false` auch für eine
	 * Seifenblase, die oben entwischt ist.
	 */
	readonly onPetal?: ((name: string, caught: boolean) => void) | undefined;
}

/**
 * Ein Gegenstand auf der Bühne (`props.ts`). `x` und `z` in Szenen-Einheiten wie `--unit`
 * in CSS: `x` von der Mitte, `z` vom Boden unter Mochipo nach vorn.
 */
export interface PropPlacement {
	readonly name: string;
	/** Bild aus `gegenstaende.json`. */
	readonly sprite: string;
	readonly kind: PropKind;
	readonly x: number;
	readonly z: number;
	/** Erscheint oben über dem Bildschirmrand und braucht so viele Sekunden bis zum Boden (Blüten). */
	readonly fall?: number;
	/** Steigt vom Boden auf und braucht so viele Sekunden bis über den oberen Rand (Seifenblasen). */
	readonly rise?: number;
	/** Fliegende (M2.17): Höhe über dem Boden beim Erscheinen, in Szenen-Einheiten. */
	readonly h?: number;
	/** Fliegende: Bild, solange sie unterwegs sind (der Vogel im Flug). */
	readonly flying?: string;
	/** Fliegende: zweites Bild im Wechsel (Flügelschlag), schnell unterwegs, langsam am Platz. */
	readonly flap?: string;
	/** Trifft Mochipo ohne Laut und ohne Stauchen (Schneeflocken, M2.17). */
	readonly quiet?: boolean;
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
	/** Oberkante dessen, was zu sehen ist, samt Blättchen oder Blüte (M2.7 b). */
	readonly top: number;
}

export interface Stage {
	/**
	 * Lädt Figuren (Ordnernamen) und die Effekt-Bilder. Danach wechselt `setLook`
	 * zwischen ihnen, ohne etwas nachzuladen.
	 */
	prepare(figures: readonly string[]): Promise<void>;
	/**
	 * Gibt alle geladenen Figuren außer diesen frei, samt Texturen im Grafikspeicher
	 * (M3.21, CM2); die gezeigte und die gewünschte bleiben immer. Während eines großen
	 * Moments geschieht nichts. Gebraucht wird eine freigegebene Figur später neu geladen.
	 */
	keepFigures(figures: readonly string[]): void;
	/**
	 * Zeigt eine Figur in einer Färbung, oder keine (`undefined`). Ist die Figur noch
	 * nicht geladen, bleibt die bisherige stehen, bis sie da ist.
	 */
	setLook(look: Look | undefined): void;
	/** `quiet`: ohne den Laut der Stimmung, wenn gleich eine Reaktion mit eigenem Laut folgt. */
	setMood(name: MoodName, quiet?: boolean): void;
	setCharacter(name: CharacterName): void;
	/**
	 * Eigenheiten (M3.16, BN): Einfälle und Merkmale der Vorlieben, ruhigerer Senior. Kommen
	 * zum Bewegungs-Charakter dazu (`quirksOf` in `quirks.ts`).
	 */
	setQuirks(quirks: StageQuirks): void;
	/**
	 * Gewicht (M2.18, AS2, AS3), von −1 (leicht) bis 1 (rundlich), aus `heftOf`: Gestalt,
	 * Tempo, Sprunghöhe und Wackeln. Die Gestalt gleitet sanft zum neuen Wert; `instant`
	 * (ein neues Tier) setzt ihn sofort.
	 */
	setHeft(heft: number, instant?: boolean): void;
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
	/**
	 * Antippen ohne Finger (Tastatur, Vorlesehilfe; M4.2): wirkt wie ein Tipp an dieser Stelle,
	 * samt Tropfen, Reaktion und – beim Ei – Kippeln und Klopfen.
	 */
	pet(zone: TouchZone): void;
	/**
	 * Gegenstände dieses Orts. Neue ploppen auf, fehlende schrumpfen weg; wer bleibt, behält,
	 * wo er liegt.
	 */
	setProps(props: readonly PropPlacement[]): void;
	/**
	 * Ein Element (Knopf für Finger, Tastatur und Vorlesehilfe) wandert mit dem Gegenstand
	 * mit und bekommt dessen Größe; `data-drawn` sagt, dass die Bühne ihn zeichnet.
	 */
	bindProp(name: string, element: HTMLElement | undefined): void;
	/** Der Finger hält den Gegenstand an dieser Stelle; `undefined` lässt los – mit Schwung. */
	holdProp(name: string, point: ScreenPoint | undefined): void;
	/** Wirft den Gegenstand im Bogen, sodass seine Mitte nach `seconds` bei `target` ist. */
	launchProp(name: string, target: ScreenPoint, seconds: number): void;
	/** Ein Stups: Der Gegenstand hüpft und rollt in diese Richtung (−1 links, 1 rechts). */
	nudgeProp(name: string, direction: number): void;
	/** Der Gegenstand schrumpft in diesen Punkt (Mund) und erscheint später an seinem Platz neu. */
	consumeProp(name: string, at: ScreenPoint): void;
	/** Mitte des Gegenstands auf dem Bildschirm. */
	propAt(name: string): ScreenPoint | undefined;
	/** Oberkante des Gegenstands auf dem Bildschirm, Mitte (etwa der Lampenschirm, M2.17). */
	propTop(name: string): ScreenPoint | undefined;
	/** Ein Fliegender fliegt so, dass er nach `seconds` mit den Füßen auf `target` steht (M2.17). */
	flyProp(name: string, target: ScreenPoint, seconds: number): void;
	/**
	 * Licht aus: Gegenstände dunkeln mit dem Raum ab (Philipp, 2026-12-17, J14). Mochipo
	 * bleibt hell, damit das Gelee nicht trüb wirkt.
	 */
	setDark(dark: boolean): void;
	/**
	 * Ein großer Moment dimmt den Raum (M3.19, CC2); die Gegenstände dimmen mit (CH,
	 * 2026-12-19), Mochipo, Splitter und Schale bleiben hell.
	 */
	setDimmed(dimmed: boolean): void;
	/**
	 * So viele Flecken sitzen auf Mochipo; sie blenden weich ein und aus. Wird es einer weniger,
	 * geht der, an dem zuletzt geschrubbt oder der angetippt wurde.
	 */
	setSpots(count: number): void;
	/**
	 * So weit ist ein Fleck abgeschrubbt, 0 bis 1: Er verblasst. `at`: wo der Schwamm reibt –
	 * gemeint ist der Fleck, der dort am nächsten sitzt. 0 lässt ihn wieder erscheinen.
	 */
	scrubSpot(progress: number, at?: ScreenPoint): void;
	/**
	 * Farbe des Bodens für Mochipos Schatten (M3.20, CG4), 0..1; darin schimmert Mochipos
	 * eigene Farbe wie Licht, das durch Gelee fällt.
	 */
	setGround(shade: readonly [number, number, number]): void;
	/** Schaum beim Rubbeln (M3.20, CG5): ein Häufchen an dieser Stelle des Körpers. */
	addFoam(at: ScreenPoint): void;
	/** Abspülen: Der Schaum zerplatzt. */
	rinseFoam(): void;
	/** Decke im Urlaubs-Modus (M3.20, CG6, Y3): liegt über der unteren Körperhälfte und atmet mit. */
	setBlanket(on: boolean): void;
	/**
	 * Andenken an Mochipo (M3.18, BV): je Stufe die stärkste Vorliebe, in der Reihenfolge der
	 * Stufen, als kleine Anhängsel an Kopf und Wangen. Bild `keep-<vorliebe>` aus den Gegenständen.
	 */
	setKeepsakes(preferences: readonly string[]): void;
	/**
	 * Mochipo hüpft an diese Stelle, in Szenen-Einheiten von der Mitte (Minispiel, M2.6).
	 * Es bleibt auf der Bühne; 0 ist sein Platz in der Mitte.
	 */
	moveTo(x: number): void;
	/** Wo Mochipo gerade steht, in Szenen-Einheiten von der Mitte. */
	standing(): number;
	/** Setzt Mochipo sofort an diese Stelle, ohne zu hüpfen (Verstecken, M2.15 a2). */
	placeAt(x: number): void;
	/** Blendet Mochipo aus oder wieder ein (Verstecken: während der Blätterregen die Sicht nimmt). */
	setHidden(hidden: boolean): void;
	/** Halbe Breite der Bühne in Szenen-Einheiten: So weit kann Mochipo zur Seite. */
	reach(): number;
	/** Waagrechte Stelle im Fenster (`clientX`) in Szenen-Einheiten von der Mitte. */
	sceneX(clientX: number): number;
	/** Der Gegenstand wackelt kurz (der Blütenbaum, wenn das Spiel beginnt). */
	wiggleProp(name: string): void;
	/**
	 * Das Ei schlüpft (M2.7, seit M3.19 groß, CC3): Es rüttelt immer heftiger, Licht dringt durch
	 * die Risse, einen Moment ist es still, dann springt die Schale mit hellem Schein und Funken
	 * auf, ihre Hälften fliegen auseinander. Dort ruft die Bühne `swap` (die Regie zeigt das Baby)
	 * und erfüllt sich. Zeigt die Bühne gerade kein Ei, gleich.
	 */
	hatch(swap: () => void): Promise<void>;
	/**
	 * Entwicklung (M2.7, seit M3.19 groß, CC2): Ankündigung mit Lichtpünktchen, die heranziehen,
	 * dann wird Mochipo zur hellen Silhouette, wabbelt immer schneller, die Pünktchen kreisen;
	 * auf dem Höhepunkt ruft die Bühne `swap` (dort wechselt die Figur), Schein und Funkenregen,
	 * und es wird wieder farbig. „bloom“ mit Blüten statt Funken, „age“ kurz und ruhig. Dazu die
	 * Musik. Erfüllt sich, wenn die Farbe zurück ist. Den Raum dimmt die Regie.
	 */
	transform(swap: () => void, style: ChangeStyle): Promise<void>;
	/**
	 * Vorboten einer Entwicklung (M3.19, CC1): Das Blättchen schimmert, ab und zu funkelt es,
	 * und Mochipo ist zappelig.
	 */
	setAnticipation(on: boolean): void;
	/** Mochipo schaut so lange zur Seite (−1 links, 1 rechts), etwa nach dem Schlüpfen. */
	glance(side: number, seconds: number): void;
	/**
	 * Abschied (M2.7 c): Mochipo wird hell und steigt als kleines Licht auf; danach ist keine
	 * Figur mehr zu sehen. `animated: false` nimmt sie ohne Ablauf weg (Abschied schon gesehen).
	 */
	fadeAway(animated: boolean): Promise<void>;
	/** Nach dem Abschied oder einer Vorführung: Die Figur ist wieder zu sehen. */
	restore(): void;
	destroy(): void;
}

/**
 * Mehr Pixel je CSS-Pixel zeichnet die Bühne nicht: Bei dreifacher Dichte wären es gut doppelt
 * so viele wie bei zweifacher, und im Bildvergleich ist kaum ein Unterschied zu sehen.
 */
const MAX_PIXEL_RATIO = 2;
/** Das Ei steht still: Ausschlag (Bogenmaß) und Tempo des Kippelns liegen darunter. */
const ROCK_STILL = { value: 0.003, velocity: 0.02 } as const;
/** Schlüpfen: so lange leuchtet der Schein, so lange liegen die Schalenhälften. */
const GLOW_SECONDS = 0.9;
const BURST_SECONDS = 2.4;
/** Ab dieser Geschwindigkeit klingt der Ball am Boden so laut, wie er kann (Welt je Sekunde, Platzhalter). */
const BALL_LOUD_SPEED = 2.5;
/** Abschied: so lange hellt Mochipo auf, so lange schwebt das Licht. Platzhalter. */
const AWAY = { rise: 1.6, float: 2.6 } as const;
/** Lichtpünktchen und Funken schimmern golden (CC2); bei der Reifeform rosa (CC5). */
const GOLD = [1, 0, 0, 0, 0.9, 0, 0, 0, 0.62];
const PINK = [1, 0, 0, 0, 0.74, 0, 0, 0, 0.86];
/** Funken beim Aufspringen der Schale: kleiner als die Pünktchen einer Entwicklung. */
const SPARK_SIZE = 0.6;
/** So hell schimmert das Blättchen bei den Vorboten einer Entwicklung, im Takt (CC1). */
const SHIMMER_BRIGHT = 0.24;
/** Wahl einer Auswahl-Ebene, die keine Fassung zeigt. */
export const NONE = "none";
/** So lange braucht Mochipo, um einmal quer über die Bühne zu hüpfen (Platzhalter, M2.6). */
const MOVE_SECONDS = 0.8;
/** Mund, der sich dem Herangetragenen öffnet: weiter als `round` (Platzhalter). */
const EXPECTING_MOUTH = { width: 0.6, curve: 0, open: 2.4, wave: 0 } as const;
/** So lange nach der letzten Beschäftigung kommen Einfälle öfter (Platzhalter). */
const ATTENTION_SECONDS = 25;
/** Merkmale der Vorlieben (M3.16) laufen leise mit: so stark wie ein Effekt der Stimmung. */
const QUIET_EFFECTS = 0.6;
/** Größte Auslenkung der Delle und ihr Radius, in Körperbreiten. */
const MAX_GRAB = 0.2;
const GRAB_RADIUS = 0.29;
/** Zellen des Gitters je Bildbreite der Figur; der Körper bekommt damit rund 24. */
const CELLS_PER_UNIT = 34;
/** Strichstärke des Mundes in Bildkoordinaten, passend zur Kontur aus Blender. */
const MOUTH_THICKNESS = 0.0115;
/** Stärke des Lidstrichs in Bildkoordinaten (M3.17): etwa wie die Kontur der Augen. */
const LID_THICKNESS = 0.0045;
/** So viele Abschnitte hat der Lidstrich: Er folgt dem verformten Gelee. */
const LID_POINTS = 6;
/** So weit zittern die Glanzpunkte feuchter Augen, in Bildkoordinaten. */
const SHIMMER = 0.0022;
/** Abgeschnittener Bildausschnitt eines Auges, je Bild neu gefüllt. */
const cutBuffer = new Float32Array(8);
const lidPoints: number[] = [];
/** Beide Augen ganz offen: ohne „ein Auge auf“. */
const OPEN_LIDS = [1, 1] as const;
/** Das Mundinnere ist die abgedunkelte Kontur; die Anteile ergeben bei Testrender 04 das frühere Dunkelblau. */
const MOUTH_INSIDE = [0.417, 0.435, 0.52] as const;
const TONGUE = [240, 142, 164] as const;
const EFFECT_NAMES = Object.keys(EFFECTS) as EffectName[];
/** Farbe der Gegenstände bei ausgeschaltetem Licht: dunkler und bläulich wie der Raum (Platzhalter). */
const NIGHT_SHADE = [0.5, 0.55, 0.8] as const;
/**
 * Farbe der Gegenstände, wenn ein großer Moment den Raum dimmt (CH, 2026-12-19): ungefähr
 * so dunkel wie der Schleier über dem Hintergrund (`.scene-dim` in `scene.css`).
 */
const DIM_SHADE = [0.5, 0.48, 0.58] as const;
/**
 * Schimmer in Mochipos Farbe im Schatten (CG4): so stark (im Dunkeln die Hälfte), so breit
 * und hoch wie der Schatten mal diese Anteile, um so viel Schattenhöhe nach vorn gerückt: Hinter
 * dem Körper sähe man ihn nicht. Platzhalter.
 */
const CAUSTIC = { alpha: 0.4, width: 0.5, height: 0.6, forward: 0.7 } as const;
/**
 * Schaum beim Rubbeln (CG5), Platzhalter: höchstens so viele Häufchen, Größe in Körperbreiten,
 * Sekunden zum Wachsen, Bleiben, Vergehen und Zerplatzen.
 */
const FOAM = {
	most: 8,
	size: [0.36, 0.5],
	grow: 0.3,
	stay: 5,
	fade: 1,
	pop: 0.35,
} as const;
/**
 * Bissen im Gelee (CG5), Platzhalter: Sekunden, Größe in Körperbreiten, wie tief er unter den
 * Mund sinkt (Anteil der Körperhöhe, höchstens bis knapp über den Boden) und wie deutlich er
 * durchscheint.
 */
const BITE = {
	seconds: 2,
	size: 0.34,
	sink: 0.2,
	floor: 0.08,
	alpha: 0.85,
} as const;
/** Farbe des Bissens je Essen (0..1); sonst die erste. Platzhalter. */
const BITE_COLORS: Readonly<Record<string, readonly [number, number, number]>> =
	{
		meal: [1, 0.97, 0.88],
		"meal-soup": [1, 0.74, 0.45],
		"meal-fruit": [1, 0.55, 0.55],
		snack: [1, 0.66, 0.8],
		medicine: [0.72, 0.86, 1],
	};
/**
 * Decke im Urlaubs-Modus (CG6), Platzhalter: halbe Breite unten und oben in Körperbreiten (sie
 * folgt der Rundung), Unter- und Oberkante in Körperhöhen (bis unter die Augen), wie schnell sie
 * kommt, wie tief die obere Kante an den Seiten hängt, und wie fein das Gitter ist, mit dem
 * sie sich um den Körper legt.
 */
const BLANKET = {
	bottomHalf: 0.58,
	topHalf: 0.44,
	bottom: -0.05,
	top: 0.33,
	droop: 0.1,
	rate: 3,
	columns: 8,
	rows: 4,
} as const;
/**
 * So lange nach dem Bild der Grundausstattung lädt die Bühne die übrigen Bilder der
 * Gegenstände still vor (M3.21, CM4): nur die Dateien, in den Grafikspeicher erst bei Bedarf.
 */
const PREFETCH_AFTER_MS = 5000;
/** Bild der Gegenstände mit Schale und Splittern des Eis (`ITEM_SHEETS` in Blender). */
const MOMENTS_SHEET = "moments";
/** Fehlt ein Bild der Gegenstände, versucht die Bühne es frühestens so viel später neu. */
const SHEET_RETRY_MS = 30_000;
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

const figureSize = (width: number, height: number) =>
	Math.min(width, height * FIGURE_PER_HEIGHT) * FIGURE_SCALE;
/** Farbmatrix, die jeden Kanal mit einem Faktor malnimmt. */
const diagonal = (color: readonly [number, number, number]): number[] => [
	color[0],
	0,
	0,
	0,
	color[1],
	0,
	0,
	0,
	color[2],
];
const smooth = (from: number, to: number, rate: number, seconds: number) =>
	from + (to - from) * (1 - Math.exp(-rate * seconds));
const clamp = (value: number, limit: number) =>
	Math.max(-limit, Math.min(limit, value));

/** So blass wird ein ganz abgeschrubbter Fleck, bevor er verschwindet (Anteil seiner Deckkraft). */
const SPOT_WORN = 0.15;
/** Ein Tipp auf einen Fleck zählt noch so weit neben seiner Mitte (CSS-Pixel): eine Fingerkuppe. */
const SPOT_TAP_PX = 26;

/**
 * Plätze der Andenken (M3.18, BV, Platzhalter), in der Reihenfolge der Stufen: rechts und links
 * am Kopf, dann an beiden Wangen. Je Platz ein Ankerpunkt der Figur (`mirror`: an der Mitte
 * gespiegelt), ein Versatz in Körpermaßen und eine Neigung.
 */
const KEEPSAKE_SLOTS = [
	// Am Kopf außen neben den Augen, nicht oben: Dort stehen Fühler und Öhrchen
	{ anchor: "brow", mirror: false, x: 0.12, y: -0.06, angle: -0.35 },
	{ anchor: "brow", mirror: true, x: -0.12, y: -0.06, angle: 0.35 },
	{ anchor: "cheek-right", mirror: false, x: 0.08, y: -0.09, angle: -0.2 },
	{ anchor: "cheek-left", mirror: false, x: -0.08, y: -0.09, angle: 0.2 },
] as const;
/** Größe des Bildes eines Andenkens in Körperbreiten (das Andenken füllt etwa die Hälfte). */
const KEEPSAKE_SIZE = 0.26;

/** Stumm: für eine Bühne ohne Klang. */
const SILENT: Pick<Sound, "play" | "level" | "hush" | "music" | "world"> = {
	play() {},
	music() {},
	world() {},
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
		// Weiß: Die Bühne färbt ihn nach dem Boden ein (`setGround`) und für den Schimmer
		gradient.addColorStop(0, "rgb(255 255 255 / 0.5)");
		gradient.addColorStop(1, "rgb(255 255 255 / 0)");
		context.fillStyle = gradient;
		context.fillRect(0, 0, 128, 128);
	}
	return canvas;
}

/** Weißer Schein mit warmem Rand, für das Schlüpfen. */
function glowCanvas(): HTMLCanvasElement {
	const canvas = document.createElement("canvas");
	canvas.width = 128;
	canvas.height = 128;
	const context = canvas.getContext("2d");
	if (context) {
		const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
		gradient.addColorStop(0, "rgb(255 255 250 / 1)");
		gradient.addColorStop(0.35, "rgb(255 250 235 / 0.85)");
		gradient.addColorStop(1, "rgb(255 236 210 / 0)");
		context.fillStyle = gradient;
		context.fillRect(0, 0, 128, 128);
	}
	return canvas;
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
}

/** Ein verformtes Bild, fertig zum Zeichnen. Hängt am Grafik-Kontext. */
interface GridPart {
	readonly kind: "grid";
	/** Name der Ebene, etwa „face“ (Bäckchen). */
	readonly id?: string;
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
			/** Glanzpunkte als eigenes Bild (M3.17), sonst sind sie Teil der Augenbilder. */
			readonly glints: WebGLTexture | undefined;
			readonly eyes: readonly (EyeRest & {
				readonly mesh: Mesh;
				/** Bildausschnitt je Zustand. */
				readonly uvs: readonly Float32Array[];
				/** Umriss je Zustand, über den das Lid fällt (nur Zustände mit Lid). */
				readonly outlines: readonly (Outline | undefined)[];
				readonly glintMesh: Mesh;
				/** Bildausschnitt der Glanzpunkte je Zeile ihres Bildes. */
				readonly glintUvs: readonly Float32Array[];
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
	let effectsLoading: Promise<void> | undefined;
	let propsAtlas: PropAtlas | undefined;
	/** Gegenstände nach ihrem Namen, aus `propsAtlas`. */
	let spriteIndex = new Map<string, PropSprite>();
	/** Geladene Bilder der Gegenstände je Bild (`PropSheet.id`) und solche, die gerade laden. */
	const sheetImages = new Map<string, HTMLImageElement>();
	const sheetLoading = new Map<string, Promise<void>>();
	/** Wann ein Bild der Gegenstände zuletzt gescheitert ist: nicht in jedem Bild neu fragen. */
	const sheetFailed = new Map<string, number>();
	let propsLoading: Promise<void> | undefined;
	let prefetchTimer: number | undefined;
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
		};
	}

	async function loadEffects(): Promise<void> {
		const meta = (await fetch(`${base}effekte.json`).then((response) => {
			if (!response.ok) throw new Error("Effekt-Beschreibung fehlt");
			return response.json();
		})) as { image?: unknown };
		if (typeof meta.image !== "string") throw new Error("Effekt-Bilder fehlen");
		effectsImage = await loadImage(base + meta.image);
	}

	async function loadProps(): Promise<void> {
		const atlas = parseProps(
			await fetch(`${base}gegenstaende.json`).then((response) => {
				if (!response.ok) throw new Error("Gegenstände fehlen");
				return response.json() as Promise<unknown>;
			}),
		);
		propsAtlas = {
			...atlas,
			// Gegenstände in echter Größe (Schalenhälften) passen genau zur Figur
			sprites: atlas.sprites.map((sprite) => {
				const grow = sprite.trueSize ? 1 : PROP_SCALE;
				return {
					...sprite,
					size: sprite.size * grow,
					radius: sprite.radius && sprite.radius * grow,
					seat: sprite.seat && sprite.seat * grow,
				};
			}),
		};
		spriteIndex = new Map(
			propsAtlas.sprites.map((sprite) => [sprite.id, sprite]),
		);
		await loadSheet(BASIC_SHEET);
		// Die übrigen Bilder still vorladen, damit ein Vogel nicht auf sein Bild warten muss
		window.clearTimeout(prefetchTimer);
		prefetchTimer = window.setTimeout(() => {
			for (const sheet of propsAtlas?.sheets ?? [])
				if (!sheetLoading.has(sheet.id))
					void fetch(base + sheet.image).catch(() => undefined);
		}, PREFETCH_AFTER_MS);
	}

	/** Lädt ein Bild der Gegenstände; fehlt es, versucht der nächste Bedarf es neu. */
	function loadSheet(id: string): Promise<void> {
		let pending = sheetLoading.get(id);
		if (pending) return pending;
		const sheet = propsAtlas?.sheets.find((entry) => entry.id === id);
		if (!sheet) return Promise.resolve();
		const failed = sheetFailed.get(id);
		if (failed !== undefined && performance.now() - failed < SHEET_RETRY_MS)
			return Promise.resolve();
		pending = loadImage(base + sheet.image).then(
			(image) => {
				sheetFailed.delete(id);
				sheetImages.set(id, image);
				if (!destroyed && !lost) buildSheet(id);
			},
			(error: unknown) => {
				sheetLoading.delete(id);
				sheetFailed.set(id, performance.now());
				throw error;
			},
		);
		sheetLoading.set(id, pending);
		return pending;
	}

	/**
	 * Textur für einen Gegenstand, oder `undefined`, solange sein Bild noch nicht im
	 * Grafikspeicher liegt; dann wird es geladen (M3.21, CM4).
	 */
	function propTexture(id: string): WebGLTexture | undefined {
		const sprite = spriteIndex.get(id);
		if (!sprite) return undefined;
		const texture = sheetTextures.get(sprite.sheet);
		if (!texture && !lost)
			void loadSheet(sprite.sheet).catch((error: unknown) => {
				console.error(error);
			});
		return texture;
	}

	// --- Am Grafik-Kontext: entsteht neu, wenn er verloren ging ---
	let lost = false;
	const parts = new Map<string, readonly Part[]>();
	/** Je Figur ihre Texturen und Gitter, damit sie sich freigeben lässt (M3.21). */
	const resources = new Map<
		string,
		{
			readonly textures: readonly WebGLTexture[];
			readonly meshes: readonly Mesh[];
		}
	>();
	let shadowTexture: WebGLTexture | undefined;
	let glowTexture: WebGLTexture | undefined;
	/** Schein beim Schlüpfen, in der Welt; `age` in Sekunden. */
	let glow: { x: number; y: number; age: number; size: number } | undefined;
	/** Figur, die nach dem Aufspringen nicht mehr gezeichnet wird, bis die nächste da ist. */
	let burstFigure: string | undefined;
	/**
	 * Nach dem Abschied: welche Figur fort ist (M4.1). `true`, solange ihr Bild noch nicht geladen ist
	 * – nach einem Neuladen kommt der Abschied vor der Figur. Sie bleibt unsichtbar und stumm, bis
	 * eine andere erscheint (das neue Ei) oder `restore` sie zurückholt (Vorführung).
	 */
	let departed: string | true | undefined;
	/**
	 * Laufende Entwicklung; `bright` hellt Mochipo auf (0 bis 1). Sie bleibt, bis die Pünktchen
	 * verglüht sind; `resolved`: das Versprechen ist schon erfüllt.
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
	let bright = 0;
	/** Mochipo schaut in der Ankündigung zu den Pünktchen hinauf, 0..1. */
	let gazeLift = 0;
	/** Funken beim Aufspringen der Schale, Sekunden seit dem Aufspringen. */
	let sparks: number | undefined;
	// --- Das Ei (M3.19): Kippeln, das Baby darin, Rissstufe, Licht in den Rissen, Schlüpfen ---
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
	/** Vorboten einer Entwicklung (CC1). */
	let anticipating = false;
	let anticipateIn = 4;
	/** Laufender Abschied und das aufsteigende Licht (in der Welt, `age` in Sekunden). */
	let away: { age: number; sung: boolean; done: () => void } | undefined;
	let light: { x: number; y: number; age: number; size: number } | undefined;
	let effectsTexture: WebGLTexture | undefined;
	/** Je Bild der Gegenstände seine Textur, sobald etwas darauf gebraucht wird. */
	const sheetTextures = new Map<string, WebGLTexture>();
	/** Je Gegenstand ein Viereck mit seinem Ausschnitt. */
	const propMeshes = new Map<string, Mesh>();
	/** Gitter der Decke: ihr sichtbarer Ausschnitt, gelegt auf den Körper (CG6). */
	let blanketMesh: Mesh | undefined;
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

	/** Baut die Teile einer Figur und merkt sich, was im Grafikspeicher liegt (M3.21). */
	function addParts(name: string, ready: Loaded) {
		const textures = new Map<string, WebGLTexture>();
		const meshes: Mesh[] = [];
		parts.set(name, buildParts(ready, textures, meshes));
		resources.set(name, { textures: [...textures.values()], meshes });
	}

	function buildParts(
		{ figure, images }: Loaded,
		textures: Map<string, WebGLTexture>,
		meshes: Mesh[],
	): Part[] {
		const textureOf = (image: string) => {
			let texture = textures.get(image);
			if (!texture) {
				texture = painter.createTexture(images.get(image) as HTMLImageElement);
				textures.set(image, texture);
			}
			return texture;
		};
		const meshOf = (uvs: Float32Array, indices: Uint16Array) => {
			const mesh = painter.createMesh(uvs, indices);
			meshes.push(mesh);
			return mesh;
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
				mesh: meshOf(grid.uvs, grid.indices),
				texture: textureOf(image),
				rest,
				positions: new Float32Array(rest.length),
			};
		}
		function partOf(layer: FigureLayer): Part {
			switch (layer.kind) {
				case "grid":
					return { ...gridPart(layer.image, layer.box), id: layer.id };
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
						mesh: meshOf(FULL, QUAD_INDICES),
						texture: textureOf(layer.image),
						anchor: figure.anchors[layer.anchor] ?? [0.5, 0.5],
						box: layer.box,
					};
				case "eyes": {
					const glints = layer.glints;
					return {
						kind: "eyes",
						layer,
						texture: textureOf(layer.image),
						glints: glints && textureOf(glints.image),
						// Das Bild zeigt je Zeile einen Zustand; welcher Teil zu welchem Auge gehört, sagt die Figur
						eyes: layer.centers.map(([x, y], index) => {
							const [left, bottom, right, top] =
								layer.boxes[index] ?? layer.region;
							const relative = (box: Box): Outline => ({
								left: box[0] - x,
								bottom: box[1] - y,
								right: box[2] - x,
								top: box[3] - y,
							});
							return {
								x,
								y,
								left: left - x,
								right: right - x,
								bottom: bottom - y,
								top: top - y,
								mesh: meshOf(FULL, QUAD_INDICES),
								uvs: layer.states.map((_, row) =>
									quadUvs(eyeUvs(layer, index, row)),
								),
								// Ohne Umriss fällt das Lid über den ganzen Ausschnitt des Auges
								outlines: layer.states.map((state) => {
									if (!state.blinks) return undefined;
									const box = state.outlines?.[index] ?? layer.boxes[index];
									return box && relative(box);
								}),
								glintMesh: meshOf(FULL, QUAD_INDICES),
								glintUvs: (glints?.states ?? []).map((_, row) =>
									quadUvs(
										eyeUvs(layer, index, row, glints?.states.length ?? 1),
									),
								),
							};
						}),
					};
				}
				case "mouth":
					return { kind: "mouth", anchor: mouthAnchorFromBox(layer.box) };
			}
		}
		return figure.layers.map(partOf);
	}

	/** Legt alles an, was am Grafik-Kontext hängt – beim Start und nach einem Verlust. */
	function build() {
		// Nach einem Verlust gehört nichts mehr dem neuen Kontext: nur vergessen, nicht löschen
		parts.clear();
		resources.clear();
		unitQuad = painter.createMesh(FULL, QUAD_INDICES);
		effectMesh = painter.createMesh(FULL, QUAD_INDICES);
		shadowTexture = painter.createTexture(shadowCanvas());
		glowTexture = painter.createTexture(glowCanvas());
		effectsTexture = effectsImage && painter.createTexture(effectsImage);
		buildProps();
		for (const [name, figure] of loaded) addParts(name, figure);
	}

	/** Nach einem Verlust des Kontexts: alle schon geladenen Bilder der Gegenstände neu anlegen. */
	function buildProps() {
		propMeshes.clear();
		sheetTextures.clear();
		blanketMesh = undefined;
		for (const id of sheetImages.keys()) buildSheet(id);
	}

	/** Textur und Vierecke für ein geladenes Bild der Gegenstände. */
	function buildSheet(id: string) {
		const image = sheetImages.get(id);
		const atlas = propsAtlas;
		const sheet = atlas?.sheets.find((entry) => entry.id === id);
		if (!image || !atlas || !sheet || sheetTextures.has(id)) return;
		sheetTextures.set(id, painter.createTexture(image));
		const grid = { columns: atlas.columns, rows: sheet.rows };
		for (const sprite of atlas.sprites) {
			if (sprite.sheet !== id) continue;
			const uvs = spriteUvs(grid, sprite.cell);
			propMeshes.set(sprite.id, painter.createMesh(quadUvs(uvs), QUAD_INDICES));
			if (sprite.id === "blanket") blanketMesh = blanketGrid(uvs, sprite.box);
		}
	}

	/** Gitter über den sichtbaren Ausschnitt der Decke im Bild der Gegenstände. */
	function blanketGrid(
		tile: readonly [number, number, number, number],
		box: readonly number[],
	): Mesh {
		const [tileLeft, tileBottom, tileRight, tileTop] = tile;
		const [left = 0, bottom = 0, right = 1, top = 1] = box;
		const { columns, rows } = BLANKET;
		const uvs = new Float32Array((columns + 1) * (rows + 1) * 2);
		const indices: number[] = [];
		for (let row = 0; row <= rows; row++)
			for (let column = 0; column <= columns; column++) {
				const at = (row * (columns + 1) + column) * 2;
				const u = left + ((right - left) * column) / columns;
				const v = bottom + ((top - bottom) * row) / rows;
				uvs[at] = tileLeft + u * (tileRight - tileLeft);
				uvs[at + 1] = tileBottom + v * (tileTop - tileBottom);
				if (row < rows && column < columns) {
					const a = row * (columns + 1) + column;
					const b = a + columns + 1;
					indices.push(a, a + 1, b, a + 1, b + 1, b);
				}
			}
		return painter.createMesh(uvs, new Uint16Array(indices));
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
	let quirks: StageQuirks = NO_QUIRKS;
	let print = fingerprint(character.seed);
	/** Blässe (krank, kritisch): Ziel aus der Stimmung, der gezeigte Wert folgt ihm sanft. */
	let pale = 0;
	/** Farbton und Sättigung der Figur ohne Blässe. */
	let lookHue = 0;
	let lookSaturation = 1;
	let motion: Motion = MOTIONS.full;
	/** Gewicht: Ziel aus `setHeft` und der gezeigte Wert, der ihm sanft folgt. */
	let heftTarget = 0;
	let heft = 0;
	/** Der erste Wert gilt sofort: Beim Öffnen soll sich Mochipo nicht erst aufblähen. */
	let heftKnown = false;
	// Die Laute der Animationen laufen im selben Takt wie der Körper, auch rundlich (M2.18)
	const voiceNow = () =>
		voiceFor(
			(shown?.unit ?? 1) * scale,
			character.voice,
			(character.tempo * print.tempo * quirks.tempo) / slowness(heftTarget),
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
	/**
	 * Eben hat sich etwas geändert, das ausschwingt, ohne Reaktion zu sein (neue Stimmung, neue
	 * Figur, ein Stups): Das nächste Bild gilt als lebhaft (`lively`).
	 */
	let stirred = false;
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
	let spin = 0;
	let lids = 1;
	/** Je Auge (links, rechts) ein Faktor auf die Öffnung, etwa „ein Auge auf“ (M3.17). */
	let winkLeft = 1;
	let winkRight = 1;
	let blinkIn = 2;
	let blink = 0;
	let eyes: EyeMotion = { shown: "open", swap: 0 };
	let mouth: MouthShape = MOUTHS.smile;
	/** Wie stark der Mund mit dem Atem auf- und zugeht; blendet weich ein und aus. */
	let breathe = 0;
	const effectLevels = new Map<EffectName, number>();
	/** Flecken auf dem Gelee: welche Plätze belegt sind (`SPOTS`). */
	let spotsOn: readonly boolean[] = SPOTS.map(() => false);
	/** Der Fleck, an dem geschrubbt wird oder der angetippt wurde: Er geht als nächster ab. */
	let spotTarget: number | undefined;
	/** So weit ist `spotTarget` abgeschrubbt, 0 bis 1. */
	let scrubbed = 0;
	let keepsakes: readonly string[] = [];
	/**
	 * Farbe des Schattens nach dem Boden (CG4): Ziel, laufender Wert (blendet wie der Hintergrund
	 * weich über) und als Farbmatrix; vorher das alte Grün.
	 */
	let groundTarget: readonly [number, number, number] = [0.08, 0.24, 0.16];
	const groundColor: [number, number, number] = [0.08, 0.24, 0.16];
	/** Die erste Farbe gilt sofort, erst Wechsel blenden über. */
	let groundSet = false;
	let groundTint: number[] = diagonal(groundColor);
	/** Schaum auf dem Körper (CG5): Ort in Körpermaßen ab der Mitte am Boden. */
	const foams: {
		x: number;
		y: number;
		size: number;
		age: number;
		rinse: number | undefined;
	}[] = [];
	/** Bissen im Gelee (CG5): Start in Bildkoordinaten der Figur. */
	let bite:
		| {
				x: number;
				y: number;
				age: number;
				color: readonly [number, number, number];
		  }
		| undefined;
	let blanket = 0;
	let blanketTarget = 0;
	const blanketPositions = new Float32Array(
		(BLANKET.columns + 1) * (BLANKET.rows + 1) * 2,
	);
	/** Wie weit jeder Fleck eingeblendet ist und wie weit abgerieben (er verblasst), je 0 bis 1. */
	const spotLevels = SPOTS.map(() => 0);
	const spotWear = SPOTS.map(() => 0);

	const grabX: Spring = { value: 0, velocity: 0 };
	const grabY: Spring = { value: 0, velocity: 0 };
	let grabOrigin: { x: number; y: number } | undefined;
	let finger: { x: number; y: number } | undefined;
	/** Nur ein Finger greift: Alle anderen Zeiger werden ignoriert. */
	let activePointer: number | undefined;
	let fingerMoved = 0;
	let ripples: Ripple[] = [];
	/** Gegenstände auf der Bühne, in der Reihenfolge von `setProps`. */
	const props = new Map<
		string,
		{
			prop: Prop;
			sprite: string;
			/** Wo der Finger den Gegenstand gepackt hat, gemessen vom Standpunkt. */
			grab: { x: number; y: number } | undefined;
			/** Schalenhälften: gehören keinem Ort und räumen sich zu dieser Zeit selbst weg. */
			until?: number;
			/** Fliegende: Bild unterwegs und Flügelschlag (M2.17). */
			flying?: string | undefined;
			flap?: string | undefined;
			quiet?: boolean | undefined;
		}
	>();
	/** Knöpfe über den Gegenständen, nach Namen; dürfen vor dem Gegenstand ankommen. */
	const elements = new Map<string, HTMLElement>();
	/** Wie dunkel der Raum ist, 0 bis 1; blendet so weich wie der Hintergrund über. */
	let darkness = 0;
	let darkTarget = 0;
	let propTint: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
	/** Wie stark ein großer Moment die Gegenstände dimmt, 0 bis 1 (CH); blendet wie `.scene-dim`. */
	let dimness = 0;
	let dimTarget = 0;
	let dimTint: number[] = propTint;
	let gazeX = 0;
	let gazeY = 0;
	/** Wo Mochipo steht und wohin es will, in der Welt von der Mitte aus (M2.6). */
	let standX = 0;
	let standTarget = 0;
	/** Mochipo ist ausgeblendet (Verstecken). */
	let hiddenFigure = false;
	/** Verschiebung der Figur in ihren Bildkoordinaten. */
	const shiftOf = () => standX / scale;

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
			void loadSheet(MOMENTS_SHEET).catch((error: unknown) => {
				console.error(error);
			});
		// Ein neuer Riss im Ei, während es zu sehen ist (M3.19, CA3): Ruck, Splitter, Knacken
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
			stirred = true;
			// Wer fort ist, bleibt es, auch wenn sein Bild erst jetzt geladen ist
			if (departed === true) departed = wanted.figure;
			if (departed !== wanted.figure) departed = undefined;
			burstFigure = departed;
			// Die Delle gehört zur alten Figur
			releaseFinger();
			ripples = [];
		}
		// Eine kleinere Figur klingt höher
		voice = voiceNow();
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
			x: 0.5 - shiftOf() + (event.clientX - rect.left - rect.width / 2) / size,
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
			x: rect.left + rect.width / 2 + (x + shiftOf() - 0.5) * size,
			y: rect.top + rect.height * GROUND - (y - rig.groundY) * size,
		};
	}

	// Welt der Gegenstände (`props.ts`): 1 = Bildbreite einer Figur in Originalgröße, Ursprung
	// am Boden in der Mitte, y nach oben. Die Figur selbst ist um `scale` vergrößert.
	const unitPixels = (rect: DOMRect) => figureSize(rect.width, rect.height);
	function worldOf(point: ScreenPoint) {
		const rect = canvas.getBoundingClientRect();
		const unit = unitPixels(rect);
		return {
			x: (point.x - rect.left - rect.width / 2) / unit,
			y: (rect.height * GROUND - (point.y - rect.top)) / unit,
		};
	}
	function screenOfWorld(x: number, y: number, rect: DOMRect): ScreenPoint {
		const unit = unitPixels(rect);
		return {
			x: rect.left + rect.width / 2 + x * unit,
			y: rect.top + rect.height * GROUND - y * unit,
		};
	}
	/** Welt → Bildkoordinaten der gezeigten Figur, in denen gezeichnet wird. */
	const groundOfShown = () => shown?.rig.groundY ?? 0;
	const figureX = (x: number) => 0.5 + x / scale;
	const figureY = (y: number) => groundOfShown() + y / scale;
	const spriteOf = (id: string): PropSprite | undefined => spriteIndex.get(id);
	/** Mitte dessen, was man vom Gegenstand sieht, in der Welt. */
	function centerOf(prop: Prop, sprite: PropSprite) {
		const [left, bottom, right, top] = sprite.box;
		const [u, v] = sprite.anchor;
		return {
			x: prop.x + ((left + right) / 2 - u) * sprite.size,
			y:
				prop.h -
				prop.z +
				(sprite.radius ?? 0) +
				((bottom + top) / 2 - v) * sprite.size,
		};
	}
	function worldNow(): World {
		const unit = figureSize(cssWidth, cssHeight);
		const half = cssWidth / 2 / unit;
		if (!shown) return { left: -half, right: half };
		const { rig } = shown;
		return {
			left: -half,
			right: half,
			dome: {
				x: (rig.groundX - 0.5) * scale + standX,
				halfWidth: (rig.width / 2) * scale,
				height: rig.height * scale,
			},
		};
	}

	/** Stelle für Mochipo in Szenen-Einheiten → Welt, begrenzt auf die Bühne. */
	function standWithin(x: number): number {
		const half = (shown?.rig.width ?? 0.4) * scale * 0.5;
		const limit = Math.max(0, worldNow().right - half);
		return Math.max(-limit, Math.min(limit, x / FIGURE_SCALE));
	}

	/** Mund in Ruhe, in Bildkoordinaten; ohne Mund-Ebene etwas über der Körpermitte. */
	function mouthOf({ figure, rig }: Loaded): { x: number; y: number } {
		const layer = figure.layers.find((each) => each.kind === "mouth");
		if (layer?.kind === "mouth") {
			const { x, y } = mouthAnchorFromBox(layer.box);
			return { x, y };
		}
		return { x: rig.groundX, y: rig.groundY + rig.height * 0.45 };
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
		// Ein Auge auf (M3.17): gleich setzen, sonst blitzt das zufallende Auge kurz auf
		if (next.lids) [winkLeft, winkRight] = next.lids;
		if (next.sound) sound.play(next.sound, voice, 0.05);
		if (next.clip) playOnce(next.clip);
	}

	function onPointerDown(event: PointerEvent) {
		if (!shown || activePointer !== undefined || event.button !== 0) return;
		const { rig } = shown;
		const point = toFigure(event, rig);
		// Rundlich ist Mochipo breiter und niedriger: Die Tippfläche geht mit (M2.18)
		const girth = girthScale(heft, 0.4);
		const height = rig.height * girth.height;
		const dx = (point.x - rig.groundX) / (rig.width * 0.52 * girth.width);
		const dy = (point.y - (rig.groundY + height / 2)) / (height * 0.55);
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
			// Ein Fleck unter dem Finger: Wer ihn antippt, will ihn weghaben
			if (tapsSpot({ x: event.clientX, y: event.clientY }, finger, shown.rig)) {
				finger = undefined;
				return;
			}
			// Antippen = Streicheln: Welle vom Finger aus, ein kleiner Stups, Reaktion nach Charakter
			if (motion.ripples)
				ripples.push({
					x: finger.x,
					y: finger.y,
					age: 0,
					strength: 0.022 * shown.unit,
				});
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
	 * Fleck als nächster ab. `point`: der Finger in Bildkoordinaten der Figur.
	 */
	function tapsSpot(
		at: ScreenPoint,
		point: { x: number; y: number },
		rig: Rig,
	): boolean {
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
		if (options.onSpot(at)) {
			stirred = true;
			return true;
		}
		spotTarget = before;
		return false;
	}

	/**
	 * Ein Tipp auf die Figur an der Stelle `zone`; `aside`: wie weit neben der Mitte (im Maß der Figur), für die
	 * Richtung beim Ei und an der Seite. Auch ohne Finger, über `pet` (Tastatur, Vorlesehilfe; M4.2).
	 */
	function tapped(zone: TouchZone, aside: number) {
		stirred = true;
		// Das Ei (M3.19, CA1, CA2): kippelt weg von der Hand, das Baby schaut kurz heraus
		if (shownName === EGG_FIGURE) {
			if (!hatching) {
				rock.velocity += tapKick(aside) * motion.sway;
				peekUntil = time + EGG.peekSeconds;
				sound.music("knock");
			}
			options.onPet?.(zone);
			return;
		}
		squash.velocity -= 1.6 * motion.sway;
		sound.play("blub", voice);
		// An der Seite weicht Mochipo vom Finger weg
		if (zone === "side") lean.velocity -= Math.sign(aside) * 2.2 * motion.sway;
		if (options.onPet?.(zone) ?? true)
			react(zone === "head" ? character.onPet : TOUCHES[zone]);
	}

	canvas.addEventListener("pointerdown", onPointerDown);
	canvas.addEventListener("pointermove", onPointerMove);
	canvas.addEventListener("pointerup", onPointerUp);
	canvas.addEventListener("pointercancel", onPointerUp);

	// --- Rechnen ---
	function update(seconds: number, rig: Rig, unit: number) {
		time += seconds;
		// Das Ei atmet nicht und hat keine Einfälle: Es kippelt (M3.19, CA2)
		const egg = shownName === EGG_FIGURE;
		// Das Gewicht gleitet in rund einer Sekunde zum neuen Wert, wie ein Atemzug
		heft = smooth(heft, heftTarget, 3, seconds);
		const tempo =
			(character.tempo * print.tempo * quirks.tempo) / slowness(heft);
		const bounce = character.bounce * quirks.bounce;
		const softness = character.softness * quirks.softness;
		clipTime += seconds * tempo;
		// Blass bei krank und kritisch (M3.16): Die Sättigung gleitet zum Ziel
		const paleNow = smooth(pale, mood.pale ?? 0, 2, seconds);
		if (Math.abs(paleNow - pale) > 0.001) {
			pale = paleNow;
			tint = tintMatrix(lookHue, lookSaturation * (1 - pale));
		}
		if (reaction && time >= reaction.until) reaction = undefined;

		// Wiederkehrender Laut: einmal je Durchlauf der Haltung
		const loops = Math.floor(clipTime / CLIPS[mood.clip].duration);
		if (loops > loopsHeard) {
			loopsHeard = loops;
			if (repeating && !voiceless()) sound.play(repeating, voice);
		}

		// Einfälle: nur wenn Mochipo zufrieden ist und gerade nichts anderes passiert
		// Seit M3.16 auch nicht, während jemand etwas heranträgt, ein Moment läuft oder Mochipo
		// versteckt ist: Einfälle der Vorlieben haben Laute und Effekte
		if (
			isContent &&
			!finger &&
			!once &&
			!reaction &&
			!watchedScreen &&
			!change &&
			!hiddenFigure &&
			!egg
		) {
			// Schaut jemand zu und beschäftigt sich, kommen Einfälle doppelt so oft
			idleIn -= time < attentiveUntil ? seconds * 2 : seconds;
			if (idleIn <= 0) {
				const [from, to] = character.idleEvery;
				idleIn = (from + Math.random() * (to - from)) * quirks.idleEvery;
				// Ein Einfall der Vorlieben (M3.16), sonst einer des Bewegungs-Charakters
				const quirk = pickQuirkAct(quirks, Math.random());
				const picked = pickIdleAct(character, Math.random());
				const act = motion.instead[picked] ?? picked;
				if (quirk) react(quirk);
				else if (act === "look") {
					lookUntil = time + 1.4;
					lookSide = Math.random() < 0.5 ? -1 : 1;
				} else playOnce(act);
			}
		}

		// Vorboten einer Entwicklung (CC1): ab und zu funkelt es oder Mochipo zappelt, nur wach
		if (
			anticipating &&
			!egg &&
			mood !== MOODS.asleep &&
			!finger &&
			!once &&
			!reaction &&
			!change &&
			!hiddenFigure
		) {
			anticipateIn -= seconds;
			if (anticipateIn <= 0) {
				anticipateIn = 5 + Math.random() * 4;
				const wiggle = !motion.instead.wiggle && Math.random() < 0.5;
				if (wiggle) playOnce("wiggle");
				else if (!motion.skips.includes("sparkles"))
					react({ seconds: 1.3, effects: ["sparkles"] });
				else {
					lookUntil = time + 1.4;
					lookSide = Math.random() < 0.5 ? -1 : 1;
				}
			}
		}

		// Zur Seite: Mochipo hüpft hin, so schnell, dass es die Bühne in `MOVE_SECONDS` quert
		const toGo = standTarget - standX;
		if (Math.abs(toGo) > 0.002) {
			const world = worldNow();
			const speed =
				(world.right - world.left) / (MOVE_SECONDS * slowness(heft));
			standX += Math.sign(toGo) * Math.min(Math.abs(toGo), speed * seconds);
			if (once?.clip !== "hop") playOnce("hop");
			attentiveUntil = time + ATTENTION_SECONDS;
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
		// Rundlich schwingt das Wackeln langsamer und länger nach (M2.18, AS2)
		const heavy = 1 - HEFT.heavierWobble * roundOf(heft);
		spring(
			squash,
			1 + (targets.squash - 1) * bounce + quirks.upright,
			(520 * heavy) / softness,
			(17 * heavy) / softness,
		);
		spring(
			lean,
			targets.lean * bounce + print.tilt + leanIn,
			300 / softness,
			10 / softness,
		);
		melt = smooth(melt, targets.melt, 6, seconds);
		puff = smooth(puff, targets.puff, 10, seconds);
		const hops = bounce * (1 - HEFT.lowerJump * roundOf(heft));
		jump = smooth(jump, targets.jump * hops, 70, seconds);
		// Die Drehung folgt einer drehenden Animation genau, sonst schliefe ein Purzelbaum ab.
		// Wird sie unterbrochen, rollt Mochipo zur nächsten ganzen Umdrehung aus, statt zu springen
		const turning =
			once !== undefined &&
			(CLIPS[once.clip] as Clip).keys.some(
				(key) => key.values.spin !== undefined,
			);
		if (turning) spin = targets.spin + Math.round(spin - targets.spin);
		else {
			spin = smooth(spin, Math.round(spin), 8, seconds);
			if (Math.abs(spin - Math.round(spin)) < 0.002) spin = 0;
		}
		lids = smooth(lids, targets.eyes, 10, seconds);
		// Schnell, damit das zufallende Auge beim Wechsel der Augenbilder nicht kurz aufgeht
		const [wantLeft, wantRight] = reaction?.lids ?? OPEN_LIDS;
		winkLeft = smooth(winkLeft, wantLeft, 40, seconds);
		winkRight = smooth(winkRight, wantRight, 40, seconds);
		if (egg) stepEgg(seconds);
		else {
			rock.value = 0;
			rock.velocity = 0;
			eggLight = 0;
		}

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
		const stiffness = held ? 900 : 380 / softness;
		const damping = held ? 45 : 8 / softness;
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
			blinkIn =
				print.blinkEvery * quirks.blinkEvery * (0.6 + Math.random() * 0.8);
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

		// Flecken blenden weich ein und aus; der geschrubbte verblasst mit dem Schwamm. Ist er ab,
		// bleibt er so blass, bis er ganz verschwunden ist
		SPOTS.forEach((_, index) => {
			const there = spotsOn[index] ?? false;
			const level = smooth(spotLevels[index] ?? 0, there ? 1 : 0, 4, seconds);
			spotLevels[index] = level;
			if (there)
				spotWear[index] = smooth(
					spotWear[index] ?? 0,
					index === spotTarget ? scrubbed : 0,
					14,
					seconds,
				);
			else if (level < 0.01) spotWear[index] = 0;
		});

		// Effekte blenden weich ein und aus
		for (const name of EFFECT_NAMES) {
			const skipped = motion.skips.includes(name);
			const on =
				!skipped &&
				!egg &&
				(mood.effects.includes(name) ||
					(reaction?.effects?.includes(name) ?? false));
			// Merkmale der Vorlieben laufen leise mit, nur wach (M3.16)
			const quiet =
				skipped || egg || mood === MOODS.asleep
					? 0
					: QUIET_EFFECTS * (quirks.effects[name] ?? 0);
			effectLevels.set(
				name,
				smooth(effectLevels.get(name) ?? 0, on ? 1 : quiet, 5, seconds),
			);
		}

		// Blick: zum Finger, bei einem Einfall zur Seite, sonst geradeaus
		let lookX = 0;
		let lookY = 0;
		const target = finger ?? watched ?? movingProp();
		if (target) {
			lookX = (target.x - rig.groundX) * 0.06;
			lookY = (target.y - (rig.groundY + rig.height / 2)) * 0.06;
		} else if (time < lookUntil) lookX = lookSide * 0.012 * unit;
		// In der Ankündigung einer Entwicklung schaut Mochipo zu den Pünktchen hinauf (CC2)
		if (gazeLift > 0) lookY = gazeLift * 0.01 * unit;
		gazeX = smooth(gazeX, clamp(lookX, 0.012 * unit), 8, seconds);
		gazeY = smooth(gazeY, clamp(lookY, 0.01 * unit), 8, seconds);
	}

	/** Ein Gegenstand, der gerade fliegt, rollt oder gehalten wird: Mochipo schaut hin. */
	function movingProp(): { x: number; y: number } | undefined {
		let best: { x: number; y: number } | undefined;
		let fastest = 0.25;
		for (const { prop, sprite: id } of props.values()) {
			const sprite = spriteOf(id);
			if (!sprite || prop.consumed || prop.leaving) continue;
			// Fliegende (M2.17) zählen, solange sie unterwegs sind: Mochipo folgt ihnen mit den Augen
			const speed = prop.grip
				? 1
				: prop.glide
					? 0.8
					: Math.hypot(prop.vx, prop.vh);
			if (speed <= fastest) continue;
			fastest = speed;
			const center = centerOf(prop, sprite);
			best = { x: figureX(center.x), y: figureY(center.y) };
		}
		return best;
	}

	/** Schaum wächst, bleibt eine Weile und vergeht; abgespült zerplatzt er (CG5). */
	function stepFoam(seconds: number) {
		for (let i = foams.length - 1; i >= 0; i--) {
			const foam = foams[i];
			if (!foam) continue;
			foam.age += seconds;
			if (foam.rinse !== undefined) foam.rinse += seconds;
			const gone =
				foam.rinse !== undefined
					? foam.rinse >= FOAM.pop
					: foam.age >= FOAM.stay + FOAM.fade;
			if (gone) foams.splice(i, 1);
		}
	}

	/** Bewegt alle Gegenstände um einen Schritt; Treffer bringen Mochipo ins Wackeln. */
	function stepProps(seconds: number) {
		darkness = smooth(darkness, darkTarget, 6, seconds);
		const shade = NIGHT_SHADE.map((value) => 1 + (value - 1) * darkness);
		propTint = [shade[0] ?? 1, 0, 0, 0, shade[1] ?? 1, 0, 0, 0, shade[2] ?? 1];
		// Dimmen langsamer an als ab, wie der Schleier über dem Hintergrund (2,2 s und 1,4 s)
		dimness = smooth(
			dimness,
			dimTarget,
			dimTarget > dimness ? 1.6 : 2.4,
			seconds,
		);
		const dim = DIM_SHADE.map((value) => 1 + (value - 1) * dimness);
		dimTint = propTint.map((value, index) =>
			index % 4 === 0 ? value * (dim[index / 4] ?? 1) : value,
		);
		for (let channel = 0; channel < 3; channel++)
			groundColor[channel] = smooth(
				groundColor[channel] ?? 0,
				groundTarget[channel] ?? 0,
				6,
				seconds,
			);
		groundTint = diagonal(groundColor);
		stepFoam(seconds);
		if (bite) {
			bite.age += seconds;
			if (bite.age > BITE.seconds) bite = undefined;
		}
		blanket = smooth(blanket, blanketTarget, BLANKET.rate, seconds);
		if (props.size === 0) return;
		const world = worldNow();
		for (const [name, entry] of props) {
			if (entry.until !== undefined && time > entry.until)
				entry.prop.leaving = true;
			const sprite = spriteOf(entry.sprite) ?? FALLBACK_SPRITE;
			for (const event of stepProp(entry.prop, sprite, world, seconds)) {
				if (event.kind === "gone") props.delete(name);
				if (event.kind === "caught" || event.kind === "missed") {
					if (event.kind === "caught" && !entry.quiet) {
						squash.velocity -= 1.6 * motion.sway;
						sound.play("blub", voice);
					}
					options.onPetal?.(name, event.kind === "caught");
					continue;
				}
				// Der Ball kommt am Boden auf (M4.1, CP6): je härter, desto lauter
				if (
					event.kind === "landed" &&
					entry.prop.kind === "ball" &&
					thuds(event.speed, seconds)
				)
					sound.world("ball", event.speed / BALL_LOUD_SPEED);
				if (event.kind !== "hit" || !shown || !world.dome) continue;
				// Getroffen: eine Welle an der Stelle, Mochipo wankt vom Ball weg und staucht sich
				const strength = Math.min(1, event.speed / 3);
				if (motion.ripples)
					ripples.push({
						x: figureX(event.x),
						y: figureY(event.y),
						age: 0,
						strength: 0.03 * shown.unit * strength,
					});
				lean.velocity -=
					Math.sign(event.x - world.dome.x) * 3 * strength * motion.sway;
				squash.velocity -= 2.4 * strength * motion.sway;
				attentiveUntil = time + ATTENTION_SECONDS;
				sound.play("blub", voice);
				options.onPropHit?.(name);
			}
		}
	}

	// --- Zeichnen ---
	const point = [0, 0];

	/** Aufrechtes Viereck von (`left`, `bottom`) bis (`right`, `top`) nach `quadPositions`. */
	function boxQuad(left: number, bottom: number, right: number, top: number) {
		quadPositions.set([left, bottom, right, bottom, left, top, right, top]);
	}

	/** Quadrat um (`x`, `y`) mit halber Kantenlänge `half`, um `angle` gedreht, nach `quadPositions`. */
	function squareQuad(x: number, y: number, half: number, angle: number) {
		const cos = Math.cos(angle) * half;
		const sin = Math.sin(angle) * half;
		let n = 0;
		for (const sy of [-1, 1]) {
			for (const sx of [-1, 1]) {
				quadPositions[n++] = x + sx * cos - sy * sin;
				quadPositions[n++] = y + sx * sin + sy * cos;
			}
		}
	}

	/**
	 * Ein Bild, das auf dem Körper klebt (Flecken, Andenken): jede Ecke wandert mit dem Gelee,
	 * so neigt und dreht es sich mit (auch beim Salto). `x`, `y` in Bildkoordinaten der Figur.
	 */
	function bodyQuad(
		place: Place,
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
				place(
					x + sx * cos - sy * sin,
					y + sx * sin + sy * cos,
					quadPositions,
					n,
				);
				n += 2;
			}
		}
	}

	/** Kontaktschatten der Gegenstände: kleiner und blasser, je höher sie sind. */
	function drawPropShadows() {
		if (!shadowTexture) return;
		for (const { prop, sprite: id } of props.values()) {
			const sprite = spriteOf(id);
			// Wer fliegt oder irgendwo sitzt, wirft keinen Schatten auf den Boden
			if (!sprite || prop.kind === "flyer" || prop.kind === "fixed") continue;
			const height = Math.min(1, prop.h / 0.35);
			const visible = prop.shown.value;
			if (visible < 0.02) continue;
			const [left, , right] = sprite.box;
			const halfWidth =
				(((right - left) * sprite.size) / 2) *
				0.95 *
				(1 - 0.45 * height) *
				visible;
			const halfHeight = halfWidth * 0.24;
			const x = prop.x + ((left + right) / 2 - sprite.anchor[0]) * sprite.size;
			const y = -prop.z;
			boxQuad(
				figureX(x - halfWidth),
				figureY(y - halfHeight),
				figureX(x + halfWidth),
				figureY(y + halfHeight),
			);
			painter.draw(
				unitQuad,
				quadPositions,
				shadowTexture,
				0.5 * (1 - 0.6 * height) * Math.min(1, visible) * (1 - 0.5 * dimness),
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
	) {
		const tint = UNDIMMED.test(sprite.id) ? propTint : dimTint;
		const [u, v] = sprite.anchor;
		const radius = sprite.radius ?? 0;
		const ax = prop.x;
		const ay = prop.h - prop.z + radius;
		// Stauchen über dem Aufsetzpunkt: bei Bällen die Unterseite
		const pivot = ay - radius;
		const squashY = prop.squash.value;
		const squashX = 1 / Math.sqrt(Math.max(0.3, squashY));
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
		painter.draw(mesh, quadPositions, texture, 1, tint);
	}

	/** Welches Bild ein Gegenstand gerade zeigt: Fliegende im Flug und mit Flügelschlag (M2.17). */
	function shownSprite(entry: {
		prop: Prop;
		sprite: string;
		flying?: string | undefined;
		flap?: string | undefined;
	}): string {
		const { prop } = entry;
		if (prop.kind !== "flyer") return entry.sprite;
		const moving = prop.glide !== undefined;
		const base = moving && entry.flying ? entry.flying : entry.sprite;
		if (!entry.flap) return base;
		// Bei „Bewegung reduzieren“ schlagen die Flügel ruhig
		const beats = motion.wobble ? (moving ? 11 : 1.2) : moving ? 2 : 0.5;
		return Math.floor(prop.age * beats * 2) % 2 === 1 ? entry.flap : base;
	}

	/** Gegenstände vor oder hinter Mochipo, je nachdem, wo sie liegen. */
	function drawProps(front: boolean) {
		const shine = spriteOf("shine");
		const shineMesh = propMeshes.get("shine");
		const order = [...props.values()]
			.filter(({ prop }) => (prop.z >= 0 || prop.grip !== undefined) === front)
			.sort((a, b) => a.prop.z - b.prop.z);
		for (const entry of order) {
			const { prop } = entry;
			const id = shownSprite(entry);
			const sprite = spriteOf(id);
			const texture = propTexture(id);
			const mesh = propMeshes.get(id);
			if (!sprite || !mesh || !texture || prop.shown.value < 0.02) continue;
			drawSprite(prop, sprite, mesh, texture, sprite.size, prop.angle);
			// Bälle: Der Glanz dreht sich nicht mit, das Licht bleibt, wo es ist
			const shineTexture = propTexture("shine");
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
			const { prop, sprite: id } = entry;
			if (element.dataset.placed === undefined) element.dataset.placed = "";
			const known = spriteOf(id);
			const sprite = known ?? FALLBACK_SPRITE;
			rect ??= canvas.getBoundingClientRect();
			const unit = unitPixels(rect);
			const center = centerOf(prop, sprite);
			const at = screenOfWorld(center.x, center.y, rect);
			const [left, bottom, right, top] = sprite.box;
			const width = Math.max(48, (right - left) * sprite.size * unit * 1.15);
			const height = Math.max(48, (top - bottom) * sprite.size * unit * 1.15);
			const parent = element.offsetParent?.getBoundingClientRect();
			const x = Math.round(at.x - width / 2 - (parent?.left ?? 0));
			const y = Math.round(at.y - height / 2 - (parent?.top ?? 0));
			const style = `translate(${x}px, ${y}px)`;
			if (element.style.transform !== style) element.style.transform = style;
			const w = `${Math.round(width)}px`;
			const h = `${Math.round(height)}px`;
			if (element.style.width !== w) element.style.width = w;
			if (element.style.height !== h) element.style.height = h;
			const drawn = known && propTexture(id) ? "true" : "false";
			if (element.dataset.drawn !== drawn) element.dataset.drawn = drawn;
		}
	}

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

	/** Ein Schritt der Entwicklung (CC2): Ankündigung, Aufbau, Tausch, Farbe kehrt zurück. */
	function stepChange(seconds: number) {
		if (!change) return;
		change.age += seconds;
		const timing = CHANGES[change.style];
		const frame = changeFrame(timing, change.age);
		bright = frame.bright;
		gazeLift = frame.gazeUp;
		// Wabbelt immer schneller und kräftiger
		if (frame.wobble > 0)
			squash.velocity +=
				Math.sin(change.age * (9 + 30 * frame.wobble)) *
				34 *
				frame.wobble *
				seconds *
				motion.sway;
		if (!change.swapped && change.age >= swapAt(timing)) {
			change.swapped = true;
			change.swap();
			if (change.style === "age") flash();
			else {
				flash(1.8);
				sound.music("climax");
				// Die Jubelmelodie, wenn die neue Form zu sehen ist
				sound.music("fanfare", undefined, timing.fall * 0.7);
				if (change.style === "evolve")
					react({ seconds: 1.6, effects: ["sparkles"] });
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

	/** Ein Schritt des Eis (M3.19): kippelt von selbst und beim Antippen, das Baby, das Schlüpfen. */
	function stepEgg(seconds: number) {
		const stage = eggCracks ?? 0;
		if (hatching) {
			hatching.age += seconds;
			const frame = hatchFrame(hatching.age, motion.sway);
			rock.value = frame.rock;
			rock.velocity = 0;
			eggLight = frame.light;
			bright = frame.bright;
			eggInside = frame.inside;
			const nextShards = HATCH.shardsAt[hatching.shards];
			if (nextShards !== undefined && hatching.age >= nextShards) {
				hatching.shards++;
				shardsFly(2);
				sound.music("crack");
			}
			if (hatching.age >= HATCH_BURST) burstNow();
			return;
		}
		eggLight = smooth(eggLight, 0, 4, seconds);
		rockIn -= seconds;
		if (rockIn <= 0) {
			rockIn = rockDelay(stage, Math.random());
			rock.velocity += rockKick(stage, Math.random()) * motion.sway;
		}
		// Wach drückt das Baby ab und zu gegen die Schale, das Ei kippelt dabei (CA1)
		if (stage >= EGG.awakeFrom) {
			pushIn -= seconds;
			if (pushIn <= 0) {
				pushIn = rockDelay(stage, Math.random()) * 1.3;
				pushUntil = time + EGG.pushSeconds;
				rock.velocity += rockKick(stage, Math.random()) * 0.6 * motion.sway;
			}
		}
		stepSpring(
			rock,
			0,
			EGG.stiffness,
			dampingFor(motion, EGG.stiffness, EGG.damping),
			seconds,
		);
		rock.value = clamp(rock.value, EGG.maxRock);
		eggInside = insideOf(stage, time, peekUntil, pushUntil);
	}

	/** Ein neuer Riss (CA3): Ruck, das Baby drückt, Splitter rieseln, es knackt. */
	function crackNow() {
		rock.velocity +=
			(Math.random() < 0.5 ? -1 : 1) * EGG.crackKick * motion.sway;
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
		const h = (at[1] - groundOfShown()) * scale;
		const strength = 0.5 + 0.5 * motion.sway;
		for (let i = 0; i < count; i++) {
			const id = i % 2 === 0 ? "shard-a" : "shard-b";
			if (!spriteOf(id)) continue;
			const side = Math.random() < 0.5 ? -1 : 1;
			const prop = createProp("thing", x, 0.03, h);
			prop.shown.value = 1;
			// Sie rieseln am Ei herab und landen nah davor, nicht quer über die Bühne
			prop.vx = side * (0.08 + Math.random() * 0.18) * strength;
			prop.vh = (0.3 + Math.random() * 0.4) * strength;
			prop.spin = side * (4 + Math.random() * 5) * strength;
			prop.resting = false;
			props.set(`burst-shard-${shardCount++}`, {
				prop,
				sprite: id,
				grab: undefined,
				until: time + EGG.shardSeconds,
			});
		}
	}

	/**
	 * Die Schale springt auf (CC3): heller Schein, Funken, die Hälften fliegen auseinander; die
	 * Regie zeigt das Baby (`swap`).
	 */
	function burstNow() {
		const run = hatching;
		if (!run) return;
		hatching = undefined;
		bright = 0;
		eggLight = 0;
		rock.value = 0;
		rock.velocity = 0;
		const dome = worldNow().dome;
		if (dome && shown) {
			burstFigure = shownName;
			flash(1.8);
			sparks = 0;
			const side = Math.random() < 0.5 ? -1 : 1;
			const strength = motion.sway;
			// Die obere Hälfte fliegt hoch und zur Seite, die untere hüpft zur anderen
			const halves = [
				["shell-top", 1.1 * side, 2.6, 7 * side],
				["shell-bottom", -0.55 * side, 1.3, -2.5 * side],
			] as const;
			for (const [id, vx, vh, spin] of halves) {
				const sprite = spriteOf(id);
				if (!sprite) continue;
				const prop = createProp("thing", dome.x, 0.02, sprite.seat ?? 0);
				prop.shown.value = 1;
				prop.vx = vx * strength;
				prop.vh = vh * strength;
				prop.spin = spin * strength;
				prop.resting = false;
				props.set(`burst-${id}`, {
					prop,
					sprite: id,
					grab: undefined,
					until: time + BURST_SECONDS,
				});
			}
		}
		sound.music("climax");
		// Die Willkommensmelodie, wenn das Baby sich freut (die Regie, `HATCHED_STEPS`)
		sound.music("welcome", undefined, HATCHED_STEPS.joy);
		run.swap();
		run.done();
	}

	/**
	 * Lichtpünktchen einer Entwicklung (CC2) oder die Funken beim Aufspringen der Schale. Bei
	 * der Reifeform rosa, und am Höhepunkt stieben Blüten statt Funken (CC5). Erst die hinter
	 * Mochipo (`front` falsch), nach der Figur die davor.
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
			const small = change ? 1 : SPARK_SIZE;
			const half = (mote.size * small * dome.halfWidth * 2) / scale;
			if (petal && petalTexture && scattering) {
				squareQuad(x, y, half * 1.4, age * 3 + i);
				painter.draw(petal, quadPositions, petalTexture, mote.alpha);
				continue;
			}
			// Der Schein ist weich: Das Viereck ist größer als das, was leuchtet
			squareQuad(x, y, half * 1.6, 0);
			painter.draw(
				unitQuad,
				quadPositions,
				glowTexture,
				mote.alpha,
				style === "bloom" ? PINK : GOLD,
			);
		}
	}

	/**
	 * Hat gerade keine Stimme für Stimmungen (M4.1, CP2): das Ei (es klopft und knackt nur), und
	 * ein Mochipo, das nicht zu sehen ist oder gerade geht – nach dem Abschied schnarchte es sonst
	 * unsichtbar weiter.
	 */
	function voiceless(): boolean {
		return (
			shownName === EGG_FIGURE ||
			shownName === burstFigure ||
			hiddenFigure ||
			away !== undefined
		);
	}

	/** Ein Schritt des Abschieds: aufhellen, dann statt der Figur ein Licht, das aufsteigt. */
	function stepAway(seconds: number) {
		if (light) light.age += seconds;
		if (!away) return;
		// Das Wiegenlied vom Schlüpfen kehrt leise wieder (M4.1, CP4) – mit dem ersten Bild des
		// Abschieds, nicht schon, wenn er in einem verdeckten Tab ansteht
		if (!away.sung) {
			away.sung = true;
			sound.music("farewell");
		}
		away.age += seconds;
		if (away.age < AWAY.rise) {
			const t = away.age / AWAY.rise;
			bright = t * t * (3 - 2 * t);
			return;
		}
		if (!light) {
			const dome = worldNow().dome;
			departed = shownName ?? true;
			burstFigure = shownName;
			bright = 0;
			flash();
			if (dome)
				light = {
					x: dome.x,
					y: dome.height / 2,
					age: 0,
					size: dome.height * 0.45,
				};
		}
		if (away.age < AWAY.rise + AWAY.float) return;
		const { done } = away;
		away = undefined;
		light = undefined;
		done();
	}

	/** Das Licht beim Abschied: steigt, wird kleiner, pulsiert leicht, verblasst am Ende. */
	function drawLight() {
		if (!light || !glowTexture) return;
		const t = Math.min(1, light.age / AWAY.float);
		const pulse = 1 + 0.08 * Math.sin(light.age * 7);
		const half = light.size * (1 - 0.55 * t) * pulse;
		const y = light.y + 0.55 * t * t + 0.12 * t;
		const x = light.x + 0.03 * Math.sin(light.age * 2.4) * motion.sway;
		boxQuad(
			figureX(x - half),
			figureY(y - half),
			figureX(x + half),
			figureY(y + half),
		);
		painter.draw(
			unitQuad,
			quadPositions,
			glowTexture,
			Math.min(1, (1 - t) * 2.5),
		);
	}

	/** Heller Schein (`flash`: Schlüpfen, Entwicklung, Abschied): wächst und verblasst. */
	function drawGlow() {
		if (!glow || !glowTexture) return;
		const t = glow.age / GLOW_SECONDS;
		if (t >= 1) {
			glow = undefined;
			return;
		}
		const half = glow.size * (0.7 + 1.3 * Math.sqrt(t));
		boxQuad(
			figureX(glow.x - half),
			figureY(glow.y - half),
			figureX(glow.x + half),
			figureY(glow.y + half),
		);
		painter.draw(unitQuad, quadPositions, glowTexture, (1 - t) ** 1.5);
	}

	function drawShadow(
		rig: Rig,
		unit: number,
		widthFactor: number,
		lift: number,
		line: readonly [number, number, number],
	) {
		if (!shadowTexture) return;
		const halfWidth = rig.width * 0.56 * widthFactor * (1 - 0.3 * lift);
		const halfHeight = 0.03 * unit * (1 - 0.3 * lift);
		const y = rig.groundY + 0.004;
		boxQuad(
			rig.groundX - halfWidth,
			y - halfHeight,
			rig.groundX + halfWidth,
			y + halfHeight,
		);
		painter.draw(
			unitQuad,
			quadPositions,
			shadowTexture,
			0.85 - 0.35 * lift,
			groundTint,
		);
		// Schimmer (CG4): Licht fällt durch das Gelee und färbt die Mitte des Schattens
		const body: [number, number, number] = [
			(line[0] + (255 - line[0]) * 0.55) / 255,
			(line[1] + (255 - line[1]) * 0.55) / 255,
			(line[2] + (255 - line[2]) * 0.55) / 255,
		];
		const front = y - halfHeight * CAUSTIC.forward;
		boxQuad(
			rig.groundX - halfWidth * CAUSTIC.width,
			front - halfHeight * CAUSTIC.height,
			rig.groundX + halfWidth * CAUSTIC.width,
			front + halfHeight * CAUSTIC.height,
		);
		painter.draw(
			unitQuad,
			quadPositions,
			shadowTexture,
			CAUSTIC.alpha * (1 - 0.5 * darkness) * (1 - 0.6 * lift),
			diagonal(body),
		);
	}

	/** Bissen im Gelee (CG5): sinkt vom Mund nach unten und löst sich auf. */
	function drawBite(place: Place, rig: Rig) {
		if (!bite || !effectsTexture) return;
		const uvs = effectUvs[EFFECT_SPRITES.indexOf("bite")];
		if (!uvs) return;
		const t = Math.min(1, bite.age / BITE.seconds);
		const ease = t * t * (3 - 2 * t);
		const x = bite.x + (rig.groundX - bite.x) * ease;
		const end = Math.max(
			rig.groundY + BITE.floor * rig.height,
			bite.y - BITE.sink * rig.height,
		);
		const y = bite.y + (end - bite.y) * ease;
		const fadeIn = Math.min(1, t / 0.12);
		const fadeOut = 1 - Math.max(0, (t - 0.55) / 0.45);
		bodyQuad(place, x, y, (BITE.size * rig.width * (1 - 0.55 * t)) / 2, t * 2);
		painter.setUvs(effectMesh, uvs);
		painter.draw(
			effectMesh,
			quadPositions,
			effectsTexture,
			BITE.alpha * fadeIn * fadeOut,
			diagonal(bite.color),
		);
	}

	/**
	 * Decke im Urlaubs-Modus (CG6): Ihr sichtbarer Ausschnitt deckt die untere Körperhälfte,
	 * oben schmaler wie der Körper; jeder Gitterpunkt wandert mit dem Atem.
	 */
	function drawBlanket(place: Place, rig: Rig) {
		if (blanket < 0.01) return;
		const texture = propTexture("blanket");
		if (!texture || !blanketMesh) return;
		const { columns, rows } = BLANKET;
		for (let row = 0; row <= rows; row++) {
			const v = row / rows;
			// Unten fast so breit wie der Körper, nach oben schneller schmaler (wie die Kuppel)
			const half =
				(BLANKET.topHalf +
					(BLANKET.bottomHalf - BLANKET.topHalf) * (1 - v * v)) *
				rig.width;
			for (let column = 0; column <= columns; column++) {
				const side = (2 * column) / columns - 1;
				// Die obere Kante liegt gewölbt über dem Körper: an den Seiten tiefer
				const top = BLANKET.top - BLANKET.droop * side * side;
				const y =
					rig.groundY +
					(BLANKET.bottom + (top - BLANKET.bottom) * v) * rig.height;
				place(
					rig.groundX + half * side,
					y,
					blanketPositions,
					(row * (columns + 1) + column) * 2,
				);
			}
		}
		painter.draw(blanketMesh, blanketPositions, texture, blanket, propTint);
	}

	/**
	 * Die Augen (seit M3.17 mit Lid und eigenen Glanzpunkten). Sie sitzen auf dem Gelee,
	 * verzerren sich aber nur zum Teil mit. Zustände mit Lid werden von oben abgedeckt, die
	 * übrigen beim Wechsel gestaucht. Verzerrt wird am aufrechten Körper, gedreht dann ganz
	 * (Purzelbaum, M2.17).
	 */
	function drawEyes(
		part: Extract<Part, { kind: "eyes" }>,
		upright: Place,
		rig: Rig,
		pose: Pose,
		line: readonly [number, number, number],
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
			const frame = eyeFrame(upright, eye, gazeX, gazeY);
			const outline = eye.outlines[row];
			const uvs = eye.uvs[row];
			if (!uvs) continue;
			if (!blinks || !outline) {
				// Ohne Lid: beim Wechsel um die Mitte gestaucht; Glanzpunkte gibt es hier nicht
				painter.setUvs(eye.mesh, uvs);
				frameQuad(
					frame,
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
			const lid = lidOf(eye, outline, open, LID_THICKNESS);
			cutUvs(uvs, eye, lid.top, cutBuffer);
			painter.setUvs(eye.mesh, cutBuffer);
			frameQuad(frame, eye.left, eye.right, eye.bottom, lid.top, quadPositions);
			spinAll(quadPositions);
			painter.draw(eye.mesh, quadPositions, part.texture, 1);

			// Glanzpunkte: starr, gleich groß, enden an der Unterkante des Lidstrichs; feucht
			// zittern sie. Der Strich liegt im verformten Rahmen, der Glanz im starren
			const glintUvs = eye.glintUvs[glint];
			if (part.glints && glintUvs) {
				let dx = 0;
				let dy = 0;
				if (shimmering) [dx, dy] = shimmer(time, index, SHIMMER);
				const still = rigidFrame(frame);
				const glintTop = lid.line
					? (frame.by * (lid.line.y - LID_THICKNESS / 2) - dy) / still.by
					: eye.top;
				const top = Math.max(eye.bottom, Math.min(eye.top, glintTop));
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
				for (let k = 0; k <= LID_POINTS; k++)
					framePoint(
						frame,
						x - half + (2 * half * k) / LID_POINTS,
						y,
						lidPoints,
						k * 2,
					);
				spinAll(lidPoints);
				const stroke = buildStroke(lidPoints, LID_THICKNESS);
				painter.fill(stroke.triangles, stroke.edges, line, 1);
			}
		}
	}

	/** Was das Ei selbst wählt (M3.19): das Baby und das Licht in den Rissen. */
	function eggChoice(id: string): string | undefined {
		if (shownName !== EGG_FIGURE) return undefined;
		if (id === "inside") return eggInside;
		if (id === "light") return eggLight > 0.01 ? "on" : NONE;
		return undefined;
	}

	/** Ein Fleck auf dem Körper, verblasst, so weit er abgeschrubbt ist. */
	function drawSpot(index: number, place: Place, rig: Rig) {
		const spot = SPOTS[index];
		const level = spotLevels[index] ?? 0;
		if (!spot || level < 0.01) return;
		const texture = propTexture(spot.sprite);
		const mesh = propMeshes.get(spot.sprite);
		if (!texture || !mesh) return;
		bodyQuad(
			place,
			rig.groundX + spot.x * rig.width,
			rig.groundY + spot.y * rig.height,
			(spot.size * rig.width * (0.6 + 0.4 * level)) / 2,
			spot.angle,
		);
		const worn = 1 - (1 - SPOT_WORN) * (spotWear[index] ?? 0);
		painter.draw(mesh, quadPositions, texture, level * 0.92 * worn);
	}

	function draw({ figure, rig, unit }: Loaded, layers: readonly Part[]) {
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
					radius: GRAB_RADIUS * rig.width,
				}
			: undefined;
		const place = (
			x: number,
			y: number,
			out: Float32Array | number[],
			offset = 0,
		) => deformPoint(rig, pose, grab, ripples, x, y, out, offset);
		const uprightPose: Pose = { ...pose, spin: 0 };
		const upright = (x: number, y: number, out: Float32Array | number[]) =>
			deformPoint(rig, uprightPose, grab, ripples, x, y, out);

		const line = tintColor(tint, figure.line);
		drawShadow(
			rig,
			unit,
			(1 / Math.sqrt(Math.max(0.2, pose.squash))) *
				(1 + 0.42 * melt) *
				girthScale(heft, 0).width,
			Math.min(1, Math.max(0, jump) / 0.42),
			line,
		);

		const drawGrid = (part: GridPart, alpha = 1) => {
			for (let i = 0; i < part.rest.length; i += 2)
				place(part.rest[i] ?? 0, part.rest[i + 1] ?? 0, part.positions, i);
			painter.draw(part.mesh, part.positions, part.texture, alpha, tint);
			// Rosigere Bäckchen beim Genießer (M3.16): die Ebene ein zweites Mal, durchscheinend
			if (part.id === "face" && quirks.blush > 0.01)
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
					const wanted = eggChoice(part.id) ?? choices[part.id];
					if (wanted === NONE) break;
					const option = part.options.get(wanted ?? "") ?? part.first;
					// Vorboten (CC1): Das Blättchen schimmert im Takt
					if (part.id === "sprout" && anticipating) {
						painter.brighten(
							Math.max(
								bright,
								SHIMMER_BRIGHT * (0.5 + 0.5 * Math.sin(time * 2.4)),
							),
						);
						drawGrid(option);
						painter.brighten(bright);
						break;
					}
					// Licht in den Rissen (CC3): blendet ein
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
				case "eyes":
					drawEyes(part, upright, rig, pose, figure.line);
					break;
			}
		}

		// Flecken: sitzen auf dem Körper und wackeln mit. Der, an dem geschrubbt wird, liegt über
		// dem Schaum: Sonst deckte der Schaum zu, wie er verblasst
		const scrubbing =
			spotTarget !== undefined && (spotWear[spotTarget] ?? 0) > 0.01
				? spotTarget
				: undefined;
		for (const index of SPOTS.keys())
			if (index !== scrubbing) drawSpot(index, place, rig);

		drawBlanket(place, rig);

		// Schaum (CG5): wächst, wandert mit dem Körper und zerplatzt beim Abspülen
		const foamUvs = effectUvs[EFFECT_SPRITES.indexOf("foam")];
		if (effectsTexture && foamUvs && foams.length > 0) {
			painter.setUvs(effectMesh, foamUvs);
			for (const foam of foams) {
				const grown = Math.min(1, foam.age / FOAM.grow);
				const popped =
					foam.rinse === undefined ? 0 : Math.min(1, foam.rinse / FOAM.pop);
				const fading = Math.max(0, (foam.age - FOAM.stay) / FOAM.fade);
				const alpha = (1 - popped) * (1 - Math.min(1, fading));
				if (alpha < 0.01) continue;
				bodyQuad(
					place,
					rig.groundX + foam.x * rig.width,
					rig.groundY + foam.y * rig.height,
					(foam.size * rig.width * grown * (1 + 0.6 * popped)) / 2,
					0,
				);
				painter.draw(effectMesh, quadPositions, effectsTexture, alpha);
			}
		}
		if (scrubbing !== undefined) drawSpot(scrubbing, place, rig);

		// Andenken (M3.18): an ihren Plätzen, wandern, neigen und drehen sich mit dem Körper
		for (const [index, preference] of keepsakes.entries()) {
			const slot = KEEPSAKE_SLOTS[index];
			const texture = propTexture(`keep-${preference}`);
			const mesh = propMeshes.get(`keep-${preference}`);
			const at = slot && figure.anchors[slot.anchor];
			if (!slot || !texture || !mesh || !at) continue;
			const x = slot.mirror ? 2 * rig.groundX - at[0] : at[0];
			bodyQuad(
				place,
				x + slot.x * rig.width,
				at[1] + slot.y * rig.height,
				(KEEPSAKE_SIZE * rig.width) / 2,
				slot.angle,
			);
			painter.draw(mesh, quadPositions, texture, 1);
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
					named
						? named[0] + particle.offsetX * rig.width
						: rig.groundX + particle.anchorX * rig.width,
					named
						? named[1] + particle.offsetY * rig.height
						: rig.groundY + particle.anchorY * rig.height,
					point,
				);
				squareQuad(
					(point[0] ?? 0) + particle.x * rig.width,
					(point[1] ?? 0) + particle.y * rig.height,
					(particle.size * rig.width) / 2,
					particle.rotation,
				);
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

	// --- Schleife ---
	let handle = 0;
	let last = performance.now();
	const pace = createPace();

	/**
	 * Braucht gerade etwas jedes Bild des Bildschirms? Berührung, Reaktion oder einmalige
	 * Animation, ein Weg über die Bühne, ein großer Moment, bewegte Gegenstände und alles, was
	 * kurz aufblitzt. Für die Haltung der Stimmung allein genügt der ruhige Takt (`pace.ts`).
	 */
	function lively(): boolean {
		if (
			finger !== undefined ||
			watchedScreen !== undefined ||
			once !== undefined ||
			reaction !== undefined ||
			change !== undefined ||
			hatching !== undefined ||
			away !== undefined ||
			light !== undefined ||
			glow !== undefined ||
			sparks !== undefined ||
			bite !== undefined ||
			ripples.length > 0 ||
			time < lookUntil ||
			// Schaum, solange er wächst oder zerplatzt; steht er still, genügt der ruhige Takt
			foams.some((foam) => foam.age < FOAM.grow || foam.rinse !== undefined) ||
			Math.abs(standTarget - standX) > 0.002
		)
			return true;
		// Das Ei kippelt oder das Baby darin regt sich
		if (
			time < peekUntil ||
			time < pushUntil ||
			Math.abs(rock.value) > ROCK_STILL.value ||
			Math.abs(rock.velocity) > ROCK_STILL.velocity
		)
			return true;
		for (const { prop } of props.values()) if (isMoving(prop)) return true;
		return false;
	}

	/** Rechnet und zeichnet ein Bild. */
	function step(now: number) {
		// Ein Schritt rechnet höchstens 50 ms nach, auch nach einem ausgelassenen Bild
		const seconds = Math.min(0.05, Math.max(0, (now - last) / 1000));
		last = now;

		resize();
		stepProps(seconds);
		stepChange(seconds);
		stepAway(seconds);
		if (keepAfterMoment && !change && !hatching && !away)
			keepFigures(keepAfterMoment);
		if (glow) glow.age += seconds;
		if (sparks !== undefined) {
			sparks += seconds;
			if (sparks > SCATTER_SECONDS) sparks = undefined;
		}
		if (shown) update(seconds, shown.rig, shown.unit);
		const layers = shownName === undefined ? undefined : parts.get(shownName);
		placeElements();
		if (!lost) {
			const size = figureSize(cssWidth, cssHeight) * scale;
			const scaleX = (2 * size) / cssWidth;
			const scaleY = (2 * size) / cssHeight;
			const baseX = -0.5 * scaleX;
			const baseY = 1 - 2 * GROUND - groundOfShown() * scaleY;
			painter.begin(scaleX, scaleY, baseX, baseY);
			drawPropShadows();
			drawProps(false);
			drawMotes(false);
			painter.shift(baseX + shiftOf() * scaleX, baseY);
			painter.brighten(bright);
			if (shown && layers && shownName !== burstFigure && !hiddenFigure)
				draw(shown, layers);
			painter.brighten(0);
			painter.shift(baseX, baseY);
			drawProps(true);
			drawGlow();
			drawMotes(true);
			drawLight();
		}
	}

	function frame(now: number) {
		const due = isDue(pace, now, stirred || lively());
		stirred = false;
		if (due) step(now);
		// Endet die Bühne während dieses Bildes (aus einem Rückruf), keine weitere Runde
		if (!destroyed) handle = requestAnimationFrame(frame);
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
		stirred = true;
		repeating = repeat ? cue : undefined;
		loopsHeard = 0;
		if (!quiet && !voiceless()) sound.play(cue, voice, 0.12);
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
		// Gegenstände ebenso: Fehlen sie, bleiben die Knöpfe mit ihren Ersatzbildern
		propsLoading ??= loadProps().catch((error: unknown) => {
			propsLoading = undefined;
			console.error(error);
		});
		const propsReady = propsLoading.then(() => {
			if (destroyed || lost) return;
			buildSheet(BASIC_SHEET);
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
				if (!lost) addParts(name, ready);
			});
		});
		// Was geladen ist, wird gezeigt – auch wenn eine andere Figur gescheitert ist
		const results = await Promise.allSettled([effects, propsReady, ...pending]);
		applyLook();
		for (const result of results)
			if (result.status === "rejected") throw result.reason;
	}

	/** Wunsch zum Freigeben, der auf das Ende eines Moments wartet. */
	let keepAfterMoment: readonly string[] | undefined;

	function keepFigures(keep: readonly string[]) {
		// Während eines Moments braucht die Bühne noch die alte oder die nächste Figur: Sie
		// holt das Freigeben nach, sobald er vorbei ist (`frame`)
		if (change || hatching || away) {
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

	return {
		prepare,
		keepFigures,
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
		react,
		setMotion(name) {
			motion = MOTIONS[name];
			if (!motion.ripples) ripples = [];
		},
		locate() {
			if (!shown) return undefined;
			const { rig } = shown;
			// Mund und Körperrahmen mit der Gestalt nach Gewicht (M2.18)
			const shaped = { ...REST_POSE, girth: heft };
			const at = mouthOf(shown);
			const mouthPoint = [0, 0];
			deformPoint(rig, shaped, undefined, [], at.x, at.y, mouthPoint);
			const mouthAt = { x: mouthPoint[0] ?? at.x, y: mouthPoint[1] ?? at.y };
			const girth = girthScale(heft, 0.3);
			const tall = girthScale(heft, 1).height;
			const topLeft = toScreen(
				rig.groundX - (rig.width / 2) * girth.width,
				rig.groundY + rig.height * tall,
				rig,
			);
			const bottomRight = toScreen(
				rig.groundX + (rig.width / 2) * girth.width,
				rig.groundY,
				rig,
			);
			// Höchste Ebene in der gewählten Fassung: Blüte und Pusteblume ragen über den Körper
			let highest = rig.groundY + rig.height;
			for (const layer of shown.figure.layers) {
				if (layer.kind === "grid") highest = Math.max(highest, layer.box[3]);
				if (layer.kind === "choice") {
					const wanted = choices[layer.id];
					if (wanted !== NONE)
						highest = Math.max(highest, optionOf(layer, wanted).box[3]);
				}
			}
			highest = rig.groundY + (highest - rig.groundY) * tall;
			return {
				top: toScreen(rig.groundX, highest, rig).y,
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
		pet(zone) {
			if (!shown) return;
			// Wie beim Antippen: Eine Weile kommen Einfälle öfter
			attentiveUntil = time + ATTENTION_SECONDS;
			// Ein wenig neben der Mitte, damit das Ei in eine Richtung kippelt
			tapped(zone, shown.rig.width * 0.2);
		},
		moveTo(x) {
			standTarget = standWithin(x);
		},
		standing: () => standX * FIGURE_SCALE,
		placeAt(x) {
			standTarget = standWithin(x);
			standX = standTarget;
		},
		setHidden(hidden) {
			hiddenFigure = hidden;
		},
		reach: () => worldNow().right * FIGURE_SCALE,
		sceneX: (clientX) => worldOf({ x: clientX, y: 0 }).x * FIGURE_SCALE,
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
				const timing = CHANGES[style];
				if (style === "age") sound.music("calm");
				else sound.music("rise", swapAt(timing));
			});
		},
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
		setAnticipation(on) {
			anticipating = on;
		},
		glance(side, seconds) {
			lookUntil = time + seconds;
			lookSide = side < 0 ? -1 : 1;
		},
		fadeAway(animated) {
			if (!animated || !shown) {
				departed = shownName ?? true;
				burstFigure = shownName;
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
			burstFigure = undefined;
		},
		wiggleProp(name) {
			const entry = props.get(name);
			if (!entry) return;
			entry.prop.squash.velocity -= 5;
			entry.prop.angle = 0.12;
		},
		setProps(list) {
			const wanted = new Set(list.map((placement) => placement.name));
			for (const [name, entry] of props)
				if (!wanted.has(name) && entry.until === undefined) {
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
					entry.sprite = placement.sprite;
					entry.flying = placement.flying;
					entry.flap = placement.flap;
					continue;
				}
				props.delete(placement.name);
				// Knapp über dem oberen Rand der Bühne
				const sky =
					(cssHeight * GROUND) / figureSize(cssWidth, cssHeight) + 0.15;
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
					prop.h = 0.12;
					prop.top = sky;
					prop.sink = -(sky - prop.h) / placement.rise;
				}
				props.set(placement.name, {
					prop,
					sprite: placement.sprite,
					grab: undefined,
					flying: placement.flying,
					flap: placement.flap,
					quiet: placement.quiet,
				});
			}
		},
		bindProp(name, element) {
			if (element) elements.set(name, element);
			else elements.delete(name);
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
				const sprite = spriteOf(entry.sprite);
				const dome = worldNow().dome;
				prop.passing = Boolean(
					sprite?.radius && dome && putDownBefore(prop, sprite.radius, dome),
				);
				return;
			}
			const world = worldOf(at);
			const sprite = spriteOf(entry.sprite) ?? FALLBACK_SPRITE;
			// Der Gegenstand hängt dort am Finger, wo man ihn gepackt hat
			entry.grab ??= {
				x: world.x - prop.x,
				y: world.y - (prop.h - prop.z + (sprite.radius ?? 0)),
			};
			prop.grip = {
				x: world.x - entry.grab.x,
				h: world.y - entry.grab.y + prop.z - (sprite.radius ?? 0),
			};
			prop.resting = false;
			attentiveUntil = time + ATTENTION_SECONDS;
		},
		launchProp(name, target, seconds) {
			const entry = props.get(name);
			if (!entry || entry.prop.consumed) return;
			const sprite = spriteOf(entry.sprite) ?? FALLBACK_SPRITE;
			const world = worldOf(target);
			// Gezielt wird mit der sichtbaren Mitte; ein Ball zählt ab seiner Mitte
			const center = centerOf(entry.prop, sprite);
			const offset =
				center.y - (entry.prop.h - entry.prop.z + (sprite.radius ?? 0));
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
		consumeProp(name, at) {
			const entry = props.get(name);
			if (!entry || entry.prop.consumed) return;
			const world = worldOf(at);
			entry.grab = undefined;
			entry.prop.grip = undefined;
			entry.prop.flight = undefined;
			entry.prop.consumed = { x: world.x, y: world.y, age: 0 };
			// Der Bissen wandert durchs Gelee (CG5)
			const rig = shown?.rig;
			if (rig) {
				const start = toFigure({ clientX: at.x, clientY: at.y }, rig);
				bite = {
					x: start.x,
					y: start.y,
					age: 0,
					color: BITE_COLORS[entry.sprite] ?? BITE_COLORS.meal ?? [1, 1, 1],
				};
			}
		},
		setDark(dark) {
			darkTarget = dark ? 1 : 0;
		},
		setDimmed(dimmed) {
			dimTarget = dimmed ? 1 : 0;
		},
		setSpots(count) {
			spotsOn = placeSpots(spotsOn, count, spotTarget);
			if (spotTarget !== undefined && !spotsOn[spotTarget])
				spotTarget = undefined;
		},
		scrubSpot(progress, at) {
			scrubbed = Math.max(0, Math.min(1, progress));
			if (scrubbed === 0 || !shown) return;
			stirred = true;
			// Gemeint ist der Fleck, der dem Schwamm jetzt am nächsten ist; ohne Ort der bisherige
			if (!at && spotTarget !== undefined && spotsOn[spotTarget]) return;
			const { rig } = shown;
			const point = at && toFigure({ clientX: at.x, clientY: at.y }, rig);
			spotTarget = point
				? nearestSpot(
						(point.x - rig.groundX) / rig.width,
						(point.y - rig.groundY) / rig.height,
						spotsOn,
						rig.height / rig.width,
					)
				: spotsOn.lastIndexOf(true);
			if (spotTarget === -1) spotTarget = undefined;
		},
		setGround(shade) {
			groundTarget = shade;
			if (!groundSet) groundColor.splice(0, 3, ...shade);
			groundSet = true;
		},
		addFoam(at) {
			const rig = shown?.rig;
			if (!rig) return;
			const point = toFigure({ clientX: at.x, clientY: at.y }, rig);
			const [small, large] = FOAM.size;
			foams.push({
				x: clamp((point.x - rig.groundX) / rig.width, 0.42),
				y: Math.min(0.85, Math.max(0.08, (point.y - rig.groundY) / rig.height)),
				size: small + Math.random() * (large - small),
				age: 0,
				rinse: undefined,
			});
			// Das älteste Häufchen zerplatzt, wenn zu viele da sind
			const living = foams.filter((foam) => foam.rinse === undefined);
			const oldest = living[0];
			if (living.length > FOAM.most && oldest) oldest.rinse = 0;
		},
		rinseFoam() {
			for (const foam of foams) foam.rinse ??= 0;
		},
		setBlanket(on) {
			blanketTarget = on ? 1 : 0;
		},
		setKeepsakes(preferences) {
			keepsakes = preferences.slice(0, KEEPSAKE_SLOTS.length);
		},
		propTop(name) {
			const entry = props.get(name);
			const sprite = entry ? spriteOf(entry.sprite) : undefined;
			if (!entry || !sprite) return undefined;
			const { prop } = entry;
			const [left, , right, top] = sprite.box;
			const x = prop.x + ((left + right) / 2 - sprite.anchor[0]) * sprite.size;
			const y = prop.h - prop.z + (top - sprite.anchor[1]) * sprite.size;
			return screenOfWorld(x, y, canvas.getBoundingClientRect());
		},
		flyProp(name, target, seconds) {
			// Eben erst gesetzt: Der Gast steht vielleicht erst im nächsten Bild auf der Bühne
			let tries = 0;
			const go = () => {
				const entry = props.get(name);
				if (!entry) {
					if (++tries < 30) requestAnimationFrame(go);
					return;
				}
				if (entry.prop.kind !== "flyer") return;
				const world = worldOf(target);
				glideTo(entry.prop, { x: world.x, h: world.y + entry.prop.z }, seconds);
			};
			go();
		},
		propAt(name) {
			const entry = props.get(name);
			if (!entry) return undefined;
			const center = centerOf(
				entry.prop,
				spriteOf(entry.sprite) ?? FALLBACK_SPRITE,
			);
			return screenOfWorld(center.x, center.y, canvas.getBoundingClientRect());
		},
		setCharacter(name) {
			character = CHARACTERS[name];
			print = fingerprint(character.seed);
			voice = voiceNow();
			idleIn = 1.5;
		},
		setQuirks(next) {
			quirks = next;
			voice = voiceNow();
		},
		setHeft(next, instant = false) {
			heftTarget = Number.isFinite(next) ? Math.max(-1, Math.min(1, next)) : 0;
			if (!heftKnown || instant) heft = heftTarget;
			heftKnown = true;
			voice = voiceNow();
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
			// Grafikspeicher sofort freigeben, nicht erst beim Aufräumen des Browsers
			painter.gl.getExtension("WEBGL_lose_context")?.loseContext();
		},
	};
}
