/**
 * Hintergründe der vier Orte: schreibt `src/scene/backdrops/<ort>[-dawn|-dusk|-dark].svg`.
 *
 *   npm run backdrops
 *
 * Alle Bilder entstehen aus einer Farbwelt; die Wiese gibt es auch im Morgenrot und im Abendrot. Die Fassung ohne Licht leitet sich aus der
 * hellen ab (`night`); nur was selbst leuchtet (Mond, Nachtlicht, Sterne), behält seine
 * Farbe. Jeder dunkle Ort hat ein eigenes, sanftes Licht hinter Mochipo, damit das Gelee
 * nicht trüb wirkt.
 *
 * Maße: 440 × 240, eine Einheit der Szene = 100. Die Kante zwischen Wand und Boden liegt bei
 * y = 150, Mochipo steht bei x = 220, y = 166. Auf dem Handy sieht man nur die mittlere
 * Spalte (x 170–270, y ab etwa 32; oben liegen Knöpfe bis etwa y 50), auf dem Desktop
 * bei 16:9 x 62–378 und y 56–234. Was einen Ort erkennbar macht, steht deshalb in der Mitte
 * über Mochipos Kopf; direkt hinter Mochipo bleibt es hell und ruhig.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const OUT = join(import.meta.dirname, "../src/scene/backdrops");
export const CSS = join(import.meta.dirname, "../src/scene/scene.css");

// --- Farben -----------------------------------------------------------------------------

type Rgb = readonly [number, number, number];

const rgb = (hex: string): Rgb => {
	const value = Number.parseInt(hex.slice(1), 16);
	return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};
const hex = (color: Rgb): string =>
	`#${color
		.map((part) =>
			Math.round(Math.max(0, Math.min(255, part)))
				.toString(16)
				.padStart(2, "0"),
		)
		.join("")}`;
const mix = (a: string, b: string, t: number): string => {
	const [x, y] = [rgb(a), rgb(b)];
	return hex([
		x[0] + (y[0] - x[0]) * t,
		x[1] + (y[1] - x[1]) * t,
		x[2] + (y[2] - x[2]) * t,
	]);
};

/** Kontur wie bei Mochipo: dessen Blau, gemischt mit der Farbe des Dings (blasser im Hintergrund). */
const INK = "#5d84a5";
/** So viel von Mochipos Blau steckt in der Kontur eines Dings. */
const INK_SHARE = 0.42;
/** Farbe im Dunkeln: dunkel und bläulich wie der Raum, die Unterschiede bleiben erkennbar. */
const night = (color: string): string => {
	const [r, g, b] = rgb(color);
	return hex([r * 0.17 + 14, g * 0.19 + 19, b * 0.28 + 50]);
};

type Sky = "day" | "dawn" | "dusk";
/** Warmes Licht am Morgen und am Abend, das alles ein wenig mitfärbt. */
const LIGHT = {
	dawn: { color: "#ffd9d2", share: 0.16 },
	dusk: { color: "#f3a58c", share: 0.22 },
} as const;
const washed = (color: string, sky: Exclude<Sky, "day">) =>
	mix(color, LIGHT[sky].color, LIGHT[sky].share);

/** Ein Bild im Entstehen: ob das Licht aus ist und was in `<defs>` kommt. */
interface Pass {
	readonly dark: boolean;
	/** Tageszeit auf der Wiese. */
	readonly sky: Sky;
	/** Zähler für eindeutige IDs von Verläufen, Mustern und Ausschnitten. */
	ids: number;
	defs: string[];
}

/** Farbe eines Dings: im Dunkeln abgeleitet, im Morgen- und Abendrot vom Licht getönt. */
function c(p: Pass, color: string): string {
	if (p.dark) return night(color);
	return p.sky === "day" ? color : washed(color, p.sky);
}
/** Farbe der Kontur eines Dings in der Farbe `fill`. */
const outline = (p: Pass, fill: string) => c(p, mix(fill, INK, INK_SHARE));
/** Kontur eines Dings in der Farbe `fill`. */
const line = (p: Pass, fill: string, width = 1.2) =>
	`stroke="${outline(p, fill)}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"`;

function gradient(
	p: Pass,
	kind: "linear" | "radial",
	stops: readonly (readonly [number, string, number?])[],
	attributes = "",
): string {
	const id = `g${p.ids++}`;
	const body = stops
		.map(
			([offset, color, opacity]) =>
				`<stop offset="${offset}" stop-color="${color}"${opacity === undefined ? "" : ` stop-opacity="${opacity}"`}/>`,
		)
		.join("");
	const head =
		kind === "linear"
			? `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"${attributes}>`
			: `<radialGradient id="${id}"${attributes}>`;
	p.defs.push(`${head}${body}</${kind}Gradient>`);
	return `url(#${id})`;
}

/** Weicher Schein, als Ellipse mit Verlauf nach außen. */
function glow(
	p: Pass,
	x: number,
	y: number,
	rx: number,
	ry: number,
	color: string,
	strength: number,
): string {
	const fill = gradient(p, "radial", [
		[0, color, strength],
		[0.55, color, strength * 0.45],
		[1, color, 0],
	]);
	return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
}

const round = (value: number) => Math.round(value * 10) / 10;

/** Kleines Wölkchen aus drei Ellipsen. */
function cloud(
	x: number,
	y: number,
	size: number,
	fill = "#ffffff",
	opacity = 0.9,
) {
	const s = size;
	return `<g fill="${fill}" opacity="${opacity}"><ellipse cx="${x}" cy="${y}" rx="${round(17 * s)}" ry="${round(7 * s)}"/><ellipse cx="${round(x - 8 * s)}" cy="${round(y - 4 * s)}" rx="${round(8 * s)}" ry="${round(6 * s)}"/><ellipse cx="${round(x + 6 * s)}" cy="${round(y - 6 * s)}" rx="${round(10 * s)}" ry="${round(7.5 * s)}"/></g>`;
}

/**
 * Funkelnder Punkt (Stern im Dunkeln). Er funkelt langsam und in Stufen statt fließend: Jede
 * Änderung lässt den Browser das ganze Bild neu zeichnen, fließend also in jedem Bild des
 * Bildschirms – die ganze Nacht, in der sonst nichts geschieht (gemessen im dunklen Zimmer: 108
 * Neuzeichnungen je Sekunde fließend, rund 10 in Stufen).
 */
function twinkle(
	x: number,
	y: number,
	r: number,
	delay: number,
	color = "#fff6cf",
) {
	return `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"><animate attributeName="opacity" calcMode="discrete" values="1;0.75;0.5;0.3;0.5;0.75" dur="3.2s" begin="${delay}s" repeatCount="indefinite"/></circle>`;
}

/** Blume aus fünf Blütenblättern. */
function flower(p: Pass, x: number, y: number, petal: string, r = 2.3) {
	const petals = [0, 1, 2, 3, 4]
		.map((i) => {
			const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
			return `<circle cx="${round(x + Math.cos(a) * r * 1.1)}" cy="${round(y + Math.sin(a) * r * 1.1)}" r="${r}"/>`;
		})
		.join("");
	return `<g fill="${c(p, petal)}">${petals}</g><circle cx="${x}" cy="${y}" r="${round(r * 0.72)}" fill="${c(p, "#ffc94d")}"/>`;
}

function tuft(p: Pass, x: number, y: number) {
	return `<path d="M${x} ${y} q-2 -7 -4 -8 M${x} ${y} q0 -8 0 -10 M${x} ${y} q2 -7 4 -8" stroke="${c(p, "#79bd63")}" stroke-width="1.3" stroke-linecap="round" fill="none"/>`;
}

// --- Bausteine für Innenräume -----------------------------------------------------------

interface Room {
	/** Wand oben und unten (leichter Verlauf). */
	readonly wall: readonly [string, string];
	/** Muster auf der Wand. */
	readonly pattern: "dots" | "none";
	/** Boden hinten und vorn. */
	readonly floor: readonly [string, string];
	readonly baseboard: string;
}

/** Wand mit hellem Fleck hinter Mochipo, Fußleiste und weichem Schatten an der Bodenkante. */
function wall(p: Pass, room: Room): string {
	const [top, bottom] = room.wall;
	const parts = [
		`<rect width="440" height="151" fill="${gradient(p, "linear", [
			[0, c(p, top)],
			[1, c(p, bottom)],
		])}"/>`,
	];
	if (room.pattern === "dots") {
		const id = `dots${p.ids++}`;
		const dot = c(p, mix(top, "#d9b28a", 0.35));
		p.defs.push(
			`<pattern id="${id}" width="22" height="44" patternUnits="userSpaceOnUse"><circle cx="11" cy="12" r="1.1" fill="${dot}"/><circle cx="0" cy="34" r="1.1" fill="${dot}"/><circle cx="22" cy="34" r="1.1" fill="${dot}"/></pattern>`,
		);
		parts.push(`<rect width="440" height="143" fill="url(#${id})"/>`);
	}
	// Hell und ruhig hinter Mochipo: Das Gelee mischt sich mit dem, was dahinter liegt
	if (!p.dark) parts.push(glow(p, 220, 112, 120, 70, "#ffffff", 0.45));
	return parts.join("\n");
}

function floorBase(p: Pass, room: Room): string {
	const [back, front] = room.floor;
	return `<rect y="150" width="440" height="90" fill="${gradient(p, "linear", [
		[0, c(p, back)],
		[1, c(p, front)],
	])}"/>`;
}

/** Fußleiste und Schatten an der Kante; nach dem Boden zeichnen. */
function baseboard(p: Pass, room: Room): string {
	const shade = gradient(p, "linear", [
		[0, "#3a2a40", p.dark ? 0.35 : 0.14],
		[1, "#3a2a40", 0],
	]);
	const wallShade = gradient(p, "linear", [
		[0, "#3a2a40", 0],
		[1, "#3a2a40", p.dark ? 0.18 : 0.06],
	]);
	return [
		`<rect y="128" width="440" height="15" fill="${wallShade}"/>`,
		`<rect y="143" width="440" height="7.5" fill="${c(p, room.baseboard)}"/>`,
		`<path d="M0 143 H440" stroke="${c(p, mix(room.baseboard, INK, 0.25))}" stroke-width="0.9"/>`,
		`<rect y="150.5" width="440" height="9" fill="${shade}"/>`,
	].join("\n");
}

/** Fenster mit Sprossen; zeigt Himmel bei Tag, Mond und Sterne bei Nacht. */
function windowPane(
	p: Pass,
	x: number,
	y: number,
	w: number,
	h: number,
	frame: string,
	options: { readonly rx?: number; readonly moon?: boolean } = {},
): string {
	const rx = options.rx ?? 5;
	const glass = p.dark
		? gradient(p, "linear", [
				[0, "#151d47"],
				[1, "#2b3c7c"],
			])
		: gradient(p, "linear", [
				[0, "#bfe4f8"],
				[1, "#e9f7fd"],
			]);
	const inner = { x: x + 6, y: y + 6, w: w - 12, h: h - 12 };
	const sky = p.dark
		? [
				options.moon
					? `${glow(p, inner.x + inner.w * 0.72, inner.y + inner.h * 0.3, 16, 16, "#fff6cf", 0.35)}<circle cx="${round(inner.x + inner.w * 0.72)}" cy="${round(inner.y + inner.h * 0.3)}" r="8" fill="#fff6cf"/><circle cx="${round(inner.x + inner.w * 0.72 + 4)}" cy="${round(inner.y + inner.h * 0.3 - 2.5)}" r="7" fill="#1a2452"/>`
					: "",
				twinkle(
					round(inner.x + inner.w * 0.18),
					round(inner.y + inner.h * 0.2),
					1.1,
					0,
				),
				twinkle(
					round(inner.x + inner.w * 0.38),
					round(inner.y + inner.h * 0.72),
					0.9,
					0.9,
				),
				twinkle(
					round(inner.x + inner.w * 0.9),
					round(inner.y + inner.h * 0.85),
					1,
					1.7,
				),
				twinkle(
					round(inner.x + inner.w * 0.24),
					round(inner.y + inner.h * 0.55),
					0.7,
					2.2,
				),
			].join("")
		: `${cloud(round(inner.x + inner.w * 0.3), round(inner.y + inner.h * 0.36), 0.55)}${cloud(round(inner.x + inner.w * 0.78), round(inner.y + inner.h * 0.74), 0.45, "#ffffff", 0.8)}`;
	const clip = `clip${p.ids++}`;
	p.defs.push(
		`<clipPath id="${clip}"><rect x="${inner.x}" y="${inner.y}" width="${inner.w}" height="${inner.h}" rx="${Math.max(0, rx - 3)}"/></clipPath>`,
	);
	return [
		`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${c(p, frame)}" ${line(p, frame)}/>`,
		`<g clip-path="url(#${clip})"><rect x="${inner.x}" y="${inner.y}" width="${inner.w}" height="${inner.h}" fill="${glass}"/>${sky}</g>`,
		`<path d="M${x + w / 2} ${inner.y} V${inner.y + inner.h} M${inner.x} ${y + h / 2} H${inner.x + inner.w}" stroke="${c(p, frame)}" stroke-width="3.4"/>`,
	].join("\n");
}

/**
 * Licht im Dunkeln: ein Schein an der Wand hinter Mochipo und ein Fleck auf dem Boden.
 * Zuletzt zeichnen, damit er auch Teppich und Matte aufhellt.
 */
function nightLight(p: Pass, color: string): string {
	if (!p.dark) return "";
	return [
		glow(p, 220, 116, 120, 78, color, 0.42),
		glow(p, 220, 168, 112, 24, color, 0.4),
	].join("\n");
}

/** Schein um die Lichtquelle im Dunkeln; vor der Quelle zeichnen, damit sie hell bleibt. */
function sourceGlow(p: Pass, x: number, y: number, color: string): string {
	return p.dark ? glow(p, x, y, 34, 30, color, 0.45) : "";
}

// --- Zimmer -----------------------------------------------------------------------------

const ROOM: Room = {
	wall: ["#fbe7cd", "#fdeedd"],
	pattern: "dots",
	floor: ["#efcfa3", "#e6c08e"],
	baseboard: "#fff6ea",
};

function room(p: Pass): string {
	const plank = c(p, "#dcb382");
	/** Das Sternlicht auf dem Regal; ohne Licht leuchtet es. */
	const star =
		"M354 69 l2 4.4 4.8 0.5 -3.6 3.2 1 4.7 -4.2 -2.4 -4.2 2.4 1 -4.7 -3.6 -3.2 4.8 -0.5 Z";
	return [
		wall(p, ROOM),
		// Fenster mit Vorhängen (links, auf dem Desktop zu sehen)
		sourceGlow(p, 118, 90, "#c9d5ff"),
		windowPane(p, 78, 63, 80, 54, "#fffaf2", { moon: true }),
		`<rect x="72" y="115" width="92" height="6" rx="2" fill="${c(p, "#fffaf2")}" ${line(p, "#fffaf2", 1)}/>`,
		`<path d="M64 60 H168" stroke="${c(p, "#d9b28a")}" stroke-width="2.6" stroke-linecap="round"/>`,
		`<path d="M68 60 Q78 92 70 124 L86 124 Q92 90 88 60 Z" fill="${c(p, "#f6b9a8")}" ${line(p, "#f6b9a8", 1)}/>`,
		`<path d="M168 60 Q158 92 166 124 L150 124 Q144 90 148 60 Z" fill="${c(p, "#f6b9a8")}" ${line(p, "#f6b9a8", 1)}/>`,
		// Erkennungszeichen in der Mitte: Bild mit Hügeln und Sonne
		`<rect x="194" y="60" width="52" height="36" rx="4" fill="${c(p, "#fffaf2")}" ${line(p, "#e7cfae", 1.4)}/>`,
		`<rect x="199.5" y="65.5" width="41" height="25" rx="1.5" fill="${c(p, "#e4f3fb")}"/>`,
		`<circle cx="230" cy="72.5" r="4.2" fill="${c(p, "#ffe08a")}"/>`,
		`<path d="M199.5 90.5 L211 78 L220 85 L228 79.5 L240.5 90.5 Z" fill="${c(p, "#b9e2a3")}"/>`,
		// Regal mit Büchern, Ball und Sternlicht
		`<rect x="292" y="84" width="82" height="4.5" rx="1.5" fill="${c(p, "#e2bd90")}" ${line(p, "#e2bd90", 1)}/>`,
		`<path d="M300 88.5 V96 M366 88.5 V96" stroke="${c(p, "#e2bd90")}" stroke-width="2.4" stroke-linecap="round"/>`,
		`<rect x="298" y="64" width="7" height="20" rx="1.2" fill="${c(p, "#8fc1e3")}" ${line(p, "#8fc1e3", 1)}/>`,
		`<rect x="306" y="60" width="6" height="24" rx="1.2" fill="${c(p, "#f4a8b8")}" ${line(p, "#f4a8b8", 1)}/>`,
		`<rect x="313" y="66" width="8" height="18" rx="1.2" fill="${c(p, "#ffd98a")}" ${line(p, "#ffd98a", 1)}/>`,
		`<circle cx="333" cy="78" r="6" fill="${c(p, "#f58fb0")}" ${line(p, "#f58fb0", 1)}/>`,
		p.dark
			? `${glow(p, 354, 76, 16, 16, "#ffe9a0", 0.45)}<path d="${star}" fill="#fff3bf"/>`
			: `<path d="${star}" fill="${c(p, "#fff1b8")}" ${line(p, "#ffe08a", 1)}/>`,
		// Boden aus Dielen
		floorBase(p, ROOM),
		`<path d="M0 163 H440 M0 180 H440 M0 201 H440 M0 226 H440 M70 150 V163 M250 150 V163 M160 163 V180 M360 163 V180 M40 180 V201 M290 180 V201 M130 201 V226 M400 201 V226" stroke="${plank}" stroke-width="1.1" fill="none"/>`,
		baseboard(p, ROOM),
		// Teppich
		`<ellipse cx="220" cy="171" rx="94" ry="17" fill="${c(p, "#9fd8c8")}" ${line(p, "#9fd8c8", 1.1)}/>`,
		`<ellipse cx="220" cy="171" rx="80" ry="13.2" fill="${c(p, "#c4ebdf")}"/>`,
		`<ellipse cx="220" cy="171" rx="66" ry="10" fill="none" stroke="${c(p, "#aee0d2")}" stroke-width="1.2" stroke-dasharray="3 3"/>`,
		// Pflanze und Bauklötze
		`<g fill="${c(p, "#7fc08a")}" ${line(p, "#7fc08a", 1)}><ellipse cx="344" cy="122" rx="6" ry="17" transform="rotate(-18 344 122)"/><ellipse cx="356" cy="124" rx="6" ry="16" transform="rotate(20 356 124)"/><ellipse cx="350" cy="116" rx="5.5" ry="18"/></g>`,
		`<path d="M338 136 H362 L358 156 H342 Z" fill="${c(p, "#e7956f")}" ${line(p, "#e7956f", 1.1)}/>`,
		`<rect x="82" y="142" width="15" height="15" rx="3" fill="${c(p, "#ffd35c")}" ${line(p, "#ffd35c", 1)}/>`,
		`<rect x="96" y="145" width="12" height="12" rx="2.5" fill="${c(p, "#8fc1e3")}" ${line(p, "#8fc1e3", 1)}/>`,
		`<rect x="87" y="131" width="12" height="12" rx="2.5" fill="${c(p, "#f58fb0")}" ${line(p, "#f58fb0", 1)}/>`,
		nightLight(p, "#c9d5ff"),
	].join("\n");
}

// --- Küche ------------------------------------------------------------------------------

const KITCHEN: Room = {
	wall: ["#e3f1da", "#eef7e8"],
	pattern: "none",
	floor: ["#f5e6cd", "#efdcbd"],
	baseboard: "#fff6ea",
};

function kitchen(p: Pass): string {
	const tile = c(p, "#f6fbf1");
	const grout = c(p, "#d9eacf");
	const jar = (
		x: number,
		y: number,
		w: number,
		h: number,
		body: string,
		lid: string,
	) =>
		`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${c(p, body)}" ${line(p, body, 1)}/><rect x="${x - 0.5}" y="${y - 3}" width="${w + 1}" height="3.6" rx="1.2" fill="${c(p, lid)}" ${line(p, lid, 1)}/>`;
	return [
		wall(p, KITCHEN),
		// Fliesenspiegel
		`<rect y="98" width="440" height="45" fill="${tile}"/>`,
		`<path d="M0 113 H440 M0 128 H440 ${Array.from({ length: 28 }, (_, i) => `M${i * 16 + 4} 98 V143`).join(" ")}" stroke="${grout}" stroke-width="0.9" fill="none"/>`,
		`<path d="M0 98 H440" stroke="${c(p, "#cfe3c4")}" stroke-width="1.2"/>`,
		sourceGlow(p, 220, 98, "#ffe3a8"),
		// Fenster mit Markise (links)
		windowPane(p, 70, 62, 70, 34, "#fffaf2"),
		`<path d="M66 60 H144 V68 Q136 74 128 68 Q120 74 112 68 Q104 74 96 68 Q88 74 80 68 Q72 74 66 68 Z" fill="${c(p, "#ffd98a")}" ${line(p, "#ffd98a", 1)}/>`,
		// Erkennungszeichen in der Mitte: Wandregal mit Gläsern und Teekanne
		`<rect x="180" y="86" width="80" height="4.5" rx="1.5" fill="${c(p, "#e2bd90")}" ${line(p, "#e2bd90", 1)}/>`,
		`<path d="M188 90.5 L192 97 M252 90.5 L248 97" stroke="${c(p, "#e2bd90")}" stroke-width="2.2" stroke-linecap="round"/>`,
		jar(186, 70, 11, 16, "#c2eadf", "#7fc08a"),
		jar(200, 74, 10, 12, "#ffe9a6", "#f58fb0"),
		jar(213, 66, 12, 20, "#fde3ec", "#8fc1e3"),
		// Teekanne
		`<path d="M236 86 Q228 86 229 77 Q230 69 240 69 Q250 69 251 77 Q252 86 244 86 Z" fill="${c(p, "#f6b9a8")}" ${line(p, "#f6b9a8", 1.1)}/>`,
		`<path d="M251 75 Q257 74 256 70" stroke="${outline(p, "#f6b9a8")}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
		`<path d="M229 74 Q224 74 225 80" stroke="${outline(p, "#f6b9a8")}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
		`<circle cx="240" cy="67.5" r="2" fill="${c(p, "#f58fb0")}" ${line(p, "#f58fb0", 0.9)}/>`,
		// Lämpchen unter dem Regal
		`<path d="M214 90.5 H226 L224 93.5 H216 Z" fill="#ffe9a0" ${line(p, "#ffe9a0", 0.9)}/>`,
		// Uhr
		`<circle cx="288" cy="74" r="10" fill="${c(p, "#fffaf2")}" ${line(p, "#f4a8b8", 2)}/>`,
		`<path d="M288 74 V68 M288 74 L292.5 76.5" stroke="${c(p, "#8a6a6a")}" stroke-width="1.4" stroke-linecap="round"/>`,
		// Herdzeile links
		`<rect x="56" y="104" width="104" height="46" rx="2" fill="${c(p, "#f7cfa8")}" ${line(p, "#f7cfa8", 1.1)}/>`,
		`<path d="M108 106 V148" stroke="${c(p, "#e4b68a")}" stroke-width="1.2"/>`,
		`<g fill="${c(p, "#c98f62")}"><rect x="98" y="120" width="3" height="10" rx="1.5"/><rect x="115" y="120" width="3" height="10" rx="1.5"/></g>`,
		`<rect x="52" y="99" width="112" height="6" rx="2" fill="${c(p, "#fffaf2")}" ${line(p, "#fffaf2", 1)}/>`,
		`<path d="M70 99 V86 Q70 82 74 82 H96 Q100 82 100 86 V99 Z" fill="${c(p, "#f58fb0")}" ${line(p, "#f58fb0", 1.1)}/>`,
		`<rect x="67" y="79" width="36" height="4.5" rx="2" fill="${c(p, "#e8789c")}" ${line(p, "#e8789c", 1)}/>`,
		`<rect x="82" y="74.5" width="6" height="5" rx="2" fill="${c(p, "#e8789c")}"/>`,
		`<rect x="124" y="84" width="26" height="15" rx="4" fill="${c(p, "#e7b98a")}" ${line(p, "#e7b98a", 1)}/>`,
		// Kühlschrank rechts mit Pflanze
		`<rect x="306" y="64" width="62" height="86" rx="9" fill="${c(p, "#dceff8")}" ${line(p, "#dceff8", 1.3)}/>`,
		`<path d="M306 94 H368" stroke="${c(p, mix("#dceff8", INK, 0.3))}" stroke-width="1.2"/>`,
		`<rect x="313" y="73" width="4" height="13" rx="2" fill="${c(p, "#9fc3d6")}"/><rect x="313" y="98" width="4" height="22" rx="2" fill="${c(p, "#9fc3d6")}"/>`,
		`<circle cx="342" cy="74" r="4" fill="${c(p, "#ffd35c")}"/><circle cx="354" cy="80" r="3.5" fill="${c(p, "#f58fb0")}"/>`,
		`<rect x="334" y="100" width="16" height="20" rx="1.5" fill="${c(p, "#fffaf2")}" transform="rotate(-6 342 110)"/><circle cx="342" cy="99" r="2.4" fill="${c(p, "#8fc1e3")}"/>`,
		// Boden: große, ruhige Fliesen im Schachbrett
		floorBase(p, KITCHEN),
		`<path d="${Array.from({ length: 12 }, (_, i) => i)
			.flatMap((i) =>
				[0, 1, 2]
					.filter((row) => (i + row) % 2 === 0)
					.map((row) => `M${i * 40 - 20} ${150 + row * 30} h40 v30 h-40 Z`),
			)
			.join(" ")}" fill="${c(p, "#eedab8")}"/>`,
		baseboard(p, KITCHEN),
		// Runde Matte
		`<ellipse cx="220" cy="171" rx="90" ry="16" fill="${c(p, "#f4b860")}" ${line(p, "#f4b860", 1.1)}/>`,
		`<ellipse cx="220" cy="171" rx="76" ry="12.2" fill="${c(p, "#ffd98a")}"/>`,
		`<ellipse cx="220" cy="171" rx="62" ry="9.2" fill="none" stroke="${c(p, "#f7c870")}" stroke-width="1.2" stroke-dasharray="3 3"/>`,
		nightLight(p, "#ffe3a8"),
	].join("\n");
}

// --- Bad --------------------------------------------------------------------------------

const BATH: Room = {
	wall: ["#dff0f8", "#ecf6fb"],
	pattern: "none",
	floor: ["#e9f4f8", "#e1eff5"],
	baseboard: "#f6fbfd",
};

function bath(p: Pass): string {
	const tile = c(p, "#f4fafd");
	const grout = c(p, "#d3e7f1");
	return [
		wall(p, BATH),
		// Fliesen bis auf halbe Höhe
		`<rect y="96" width="440" height="47" fill="${tile}"/>`,
		`<path d="M0 111 H440 M0 127 H440 ${Array.from({ length: 32 }, (_, i) => `M${i * 14 + 8} 96 V143`).join(" ")}" stroke="${grout}" stroke-width="0.9" fill="none"/>`,
		`<path d="M0 96 H440" stroke="${c(p, "#c4deeb")}" stroke-width="1.3"/>`,
		// Erkennungszeichen in der Mitte: runder Spiegel mit Handtuch daneben
		`<circle cx="220" cy="78" r="20" fill="${c(p, "#fffaf2")}" ${line(p, "#c4deeb", 1.4)}/>`,
		`<circle cx="220" cy="78" r="15.5" fill="${
			p.dark
				? night("#cfe9f6")
				: gradient(p, "linear", [
						[0, "#c9e7f6"],
						[1, "#eaf6fc"],
					])
		}"/>`,
		`<path d="M210 74 L217 67 M210 82 L224 68" stroke="${c(p, "#ffffff")}" stroke-width="2.2" stroke-linecap="round" opacity="0.85"/>`,
		`<path d="M172 80 H192" stroke="${c(p, "#b9cbd6")}" stroke-width="2.2" stroke-linecap="round"/>`,
		`<path d="M175 80 H189 V110 Q186 107 182 110 Q178 107 175 110 Z" fill="${c(p, "#f6b9a8")}" ${line(p, "#f6b9a8", 1)}/>`,
		`<path d="M175 102 H189" stroke="${c(p, "#fffaf2")}" stroke-width="2"/>`,
		// Ablage unter dem Spiegel
		`<rect x="198" y="101" width="44" height="3.6" rx="1.8" fill="${c(p, "#fffaf2")}" ${line(p, "#c4deeb", 1)}/>`,
		`<rect x="204" y="93" width="6" height="8" rx="2" fill="${c(p, "#9fd8c8")}" ${line(p, "#9fd8c8", 0.9)}/>`,
		`<rect x="229" y="91" width="7" height="10" rx="2.5" fill="${c(p, "#f58fb0")}" ${line(p, "#f58fb0", 0.9)}/>`,
		// Waschbecken links
		`<path d="M104 104 H120 L118 150 H106 Z" fill="${c(p, "#fffaf2")}" ${line(p, "#cfe3ee", 1)}/>`,
		`<path d="M82 92 H142 Q142 108 112 108 Q82 108 82 92 Z" fill="${c(p, "#fffaf2")}" ${line(p, "#cfe3ee", 1.2)}/>`,
		`<path d="M112 92 V84 Q112 80 117 80 H122" stroke="${c(p, "#b9cbd6")}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
		`<rect x="128" y="84" width="7" height="8" rx="2" fill="${c(p, "#f58fb0")}"/><rect x="88" y="82" width="9" height="10" rx="3" fill="${c(p, "#9fd8c8")}"/>`,
		// Wanne rechts mit Schaum und Ente
		`<path d="M298 112 H436 V122 Q436 150 404 150 H330 Q298 150 298 122 Z" fill="${c(p, "#fffaf2")}" ${line(p, "#cfe3ee", 1.4)}/>`,
		`<rect x="292" y="108" width="148" height="7" rx="3.5" fill="${c(p, "#f3fafd")}" ${line(p, "#cfe3ee", 1.1)}/>`,
		`<g fill="${c(p, "#ffffff")}" opacity="0.95">${[
			[312, 104, 9],
			[326, 100, 11],
			[342, 103, 9],
			[356, 99, 12],
			[372, 102, 10],
			[388, 98, 12],
			[404, 102, 10],
			[420, 100, 11],
			[434, 104, 8],
		]
			.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`)
			.join("")}</g>`,
		`<g><ellipse cx="350" cy="88" rx="9" ry="6.5" fill="${c(p, "#ffd35c")}"/><circle cx="356" cy="81" r="5" fill="${c(p, "#ffd35c")}"/><path d="M360 81 l5 1.5 -5 1.5 Z" fill="${c(p, "#f4a35c")}"/><circle cx="357" cy="80" r="0.9" fill="${c(p, "#4a3b2b")}"/></g>`,
		`<circle cx="392" cy="74" r="13" fill="${c(p, "#fffaf2")}" ${line(p, "#c4deeb", 1.3)}/>`,
		`<circle cx="392" cy="74" r="9.5" fill="${p.dark ? "#1d2858" : c(p, "#cdebf9")}"/>`,
		p.dark
			? twinkle(388, 71, 1, 0.5) + twinkle(396, 77, 0.8, 1.6)
			: cloud(391, 75, 0.3),
		// Nachtlicht in der Steckdose rechts neben Mochipo
		sourceGlow(p, 258, 125, "#ffe9b8"),
		// Im Dunkeln beleuchtet das Nachtlicht seine eigene Blende
		`<rect x="252" y="117" width="13" height="15" rx="3" fill="${p.dark ? mix(night("#fffaf2"), "#ffe9b8", 0.4) : "#fffaf2"}" ${line(p, "#cfe3ee", 1)}/>`,
		`<path d="M255 124.5 a3.5 3.5 0 1 0 7 0 a5 5 0 0 1 -7 0 Z" fill="#ffe9a0"/>`,
		// Boden: flache Fliesen
		floorBase(p, BATH),
		`<path d="M0 166 H440 M0 186 H440 M0 210 H440 ${Array.from({ length: 12 }, (_, i) => `M${i * 40 + 10} 150 V240`).join(" ")}" stroke="${c(p, "#d3e6ee")}" stroke-width="1" fill="none"/>`,
		baseboard(p, BATH),
		// Flauschige Badematte, rund
		`<ellipse cx="220" cy="171" rx="86" ry="15.5" fill="${c(p, "#c9e8e0")}" ${line(p, "#c9e8e0", 1.1)}/>`,
		`<ellipse cx="220" cy="171" rx="86" ry="15.5" fill="none" stroke="${c(p, "#e8f6f1")}" stroke-width="2.4" stroke-dasharray="0.1 5" stroke-linecap="round"/>`,
		`<ellipse cx="220" cy="171" rx="70" ry="11" fill="${c(p, "#ddf2ec")}"/>`,
		nightLight(p, "#ffe9b8"),
	].join("\n");
}

// --- Wiese ------------------------------------------------------------------------------

/** Himmel oben und am Horizont, bei Tag und bei Nacht; Gras hinten und vorn. */
const MEADOW = {
	sky: {
		day: ["#b9e2f8", "#e8f7fc"],
		dawn: ["#bfd3f3", "#ffe3d3"],
		dusk: ["#a9a6de", "#ffd2ae"],
	},
	night: ["#151d47", "#3a4a86"],
	/** Sonne je Tageszeit: morgens und abends tiefer und wärmer. */
	sun: {
		day: { x: 250, y: 74, disc: "#ffe98f", shine: "#fff6c7", reach: 34 },
		dawn: { x: 254, y: 96, disc: "#ffdf9c", shine: "#ffeccb", reach: 52 },
		dusk: { x: 188, y: 98, disc: "#ffb983", shine: "#ffd9b0", reach: 60 },
	},
	/** Wolken je Tageszeit. */
	clouds: { day: "#ffffff", dawn: "#fff0ee", dusk: "#ffdcd8" },
	grass: ["#b4e09a", "#8fca76"],
} as const;

function meadow(p: Pass): string {
	const [top, horizon] = p.dark ? MEADOW.night : MEADOW.sky[p.sky];
	const sky = gradient(p, "linear", [
		[0, top],
		[1, horizon],
	]);
	const grass = gradient(p, "linear", [
		[0, c(p, MEADOW.grass[0])],
		[1, c(p, MEADOW.grass[1])],
	]);
	const sun = MEADOW.sun[p.dark ? "day" : p.sky];
	/** Eine Wolke am Himmel: am Tag weiß und je eigens deckend, in der Nacht bläulich und blass. */
	const drift = (x: number, y: number, size: number, opacity: number) =>
		p.dark
			? cloud(x, y, size, "#8f9bd0", 0.22)
			: cloud(x, y, size, MEADOW.clouds[p.sky], opacity);
	return [
		`<rect width="440" height="151" fill="${sky}"/>`,
		p.dark
			? (
					[
						[40, 20, 1.1, 0],
						[92, 58, 0.9, 0.7],
						[140, 14, 1, 1.4],
						[178, 44, 0.8, 2.1],
						[212, 62, 0.9, 1.2],
						[236, 36, 1.1, 0.4],
						[300, 52, 0.8, 1.8],
						[372, 16, 1, 1.1],
						[410, 52, 0.9, 2.5],
						[430, 90, 0.8, 0.2],
						[18, 84, 0.8, 1.6],
						[150, 90, 0.7, 2.9],
					] as const
				)
					.map(([x, y, r, d]) => twinkle(x, y, r, d))
					.join("")
			: "",
		p.dark
			? `${glow(p, sun.x, sun.y, 30, 30, "#fff6cf", 0.3)}<circle cx="${sun.x}" cy="${sun.y}" r="11" fill="#fff6cf"/><circle cx="${sun.x + 5}" cy="${sun.y - 4}" r="9.5" fill="#1d2654"/>`
			: `${glow(p, sun.x, sun.y, sun.reach, sun.reach, sun.shine, 0.7)}<circle cx="${sun.x}" cy="${sun.y}" r="13" fill="${sun.disc}" ${line(p, sun.disc, 1)}/>`,
		drift(72, 46, 1.2, 0.92),
		drift(170, 30, 0.8, 0.85),
		drift(370, 66, 1, 0.88),
		// Hügel mit Büschen in der Ferne
		`<path d="M0 151 V124 Q38 106 84 122 T172 118 T262 125 T352 115 T440 123 V151 Z" fill="${c(p, "#d3eec4")}"/>`,
		`<g fill="${c(p, "#b9e2a3")}" ${line(p, "#b9e2a3", 1)}><circle cx="120" cy="122" r="6"/><circle cx="128" cy="120" r="7.5"/><circle cx="136" cy="123" r="5.5"/><circle cx="330" cy="118" r="5.5"/><circle cx="338" cy="116" r="7"/><circle cx="346" cy="119" r="5"/></g>`,
		`<path d="M0 151 V138 Q30 128 62 137 T128 135 T196 140 T262 139 T330 134 T398 138 T440 136 V151 Z" fill="${c(p, "#c1e7ac")}"/>`,
		`<rect y="150" width="440" height="90" fill="${grass}"/>`,
		// Lichtung
		`<ellipse cx="220" cy="164" rx="82" ry="11" fill="${c(p, "#cdeeb2")}" opacity="0.9"/>`,
		nightLight(p, "#c9d5ff"),
		...(
			[
				[40, 172],
				[96, 196],
				[205, 214],
				[268, 188],
				[356, 216],
				[430, 178],
				[140, 232],
				[318, 232],
				[12, 198],
			] as const
		).map(([x, y]) => tuft(p, x, y)),
		...(
			[
				[58, 186, "#f79bb8"],
				[118, 212, "#ffffff"],
				[172, 198, "#ffe08a"],
				[287, 206, "#f79bb8"],
				[332, 183, "#ffffff"],
				[396, 201, "#cfa9f2"],
				[28, 226, "#ffe08a"],
				[252, 229, "#ffffff"],
				[412, 231, "#f79bb8"],
				[150, 174, "#cfa9f2"],
				[300, 172, "#ffe08a"],
			] as const
		).map(([x, y, petal]) => flower(p, x, y, petal)),
		// Glühwürmchen in der Nacht
		p.dark
			? (
					[
						[70, 170, 0, 8, -5, 2.4],
						[120, 195, 1.1, -6, -4, 2.8],
						[330, 178, 0.6, 7, -6, 2.2],
						[390, 205, 1.7, -5, -3, 3],
						[270, 215, 2.2, 6, -4, 2.6],
					] as const
				)
					.map(
						([x, y, d, dx, dy, t]) =>
							`<circle cx="${x}" cy="${y}" r="1.6" fill="#fff3a0"><animate attributeName="opacity" values="0;1;0" dur="${t}s" begin="${d}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 0;${dx} ${dy};0 0" dur="${t * 2}s" begin="${d}s" repeatCount="indefinite"/></circle>`,
					)
					.join("")
			: "",
	].join("\n");
}

// --- Ausgabe ----------------------------------------------------------------------------

const SCENES = { room, kitchen, bath, meadow } as const;
type SceneName = keyof typeof SCENES;

interface Variant {
	readonly name: SceneName;
	readonly dark: boolean;
	readonly sky: Sky;
	readonly file: string;
}

/** Jedes Bild mit seinem Dateinamen ohne Endung (`room`, `room-dark`, `meadow-dusk` …). */
function* variants(): Generator<Variant> {
	for (const name of Object.keys(SCENES) as SceneName[])
		for (const dark of [false, true])
			yield {
				name,
				dark,
				sky: "day",
				file: `${name}${dark ? "-dark" : ""}`,
			};
	for (const sky of ["dawn", "dusk"] as const)
		yield { name: "meadow", dark: false, sky, file: `meadow-${sky}` };
}

/** Ein Bild als SVG-Text. */
function render({ name, dark, sky, file }: Variant): string {
	const p: Pass = { dark, sky, ids: 0, defs: [] };
	const body = SCENES[name](p);
	return [
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 240" aria-hidden="true">`,
		`<!-- ${dark ? `${name} ohne Licht` : file}: erzeugt von tools/backdrops.ts, nicht von Hand ändern. Boden bei y=150, Mochipo steht bei x=220. Eine Einheit der Szene = 100. -->`,
		`<defs>${p.defs.join("")}</defs>`,
		body,
		"</svg>",
		"",
	].join("\n");
}

/** Alle Bilder, nach Dateinamen ohne Endung. */
export function renderAll(): Map<string, string> {
	const all = new Map<string, string>();
	for (const variant of variants()) all.set(variant.file, render(variant));
	return all;
}

const ROOMS = { room: ROOM, kitchen: KITCHEN, bath: BATH } as const;

/**
 * Farben jenseits des Bilds (hohe Handys, sehr breite Bildschirme): oben die Wand oder der
 * Himmel am oberen Bildrand, unten der Boden am unteren. Stehen in `scene.css`.
 */
function edgeColors({ name, dark, sky }: Variant): [string, string] {
	const p: Pass = { dark, sky, ids: 0, defs: [] };
	const shade = (color: string) => c(p, color);
	if (name === "meadow")
		return [(dark ? MEADOW.night : MEADOW.sky[sky])[0], shade(MEADOW.grass[1])];
	const { wall, floor } = ROOMS[name];
	return [shade(wall[0]), shade(floor[1])];
}

const css = (color: string) => {
	const [r, g, b] = rgb(color);
	return `rgb(${r} ${g} ${b})`;
};

/** `scene.css` mit den Farben jenseits der Bilder; wirft, wenn eine Regel fehlt. */
export function withEdgeColors(sheet: string): string {
	let result = sheet;
	for (const variant of variants()) {
		const { file } = variant;
		const [top, bottom] = edgeColors(variant);
		const rule = new RegExp(
			`(\\.scene\\[data-backdrop="${file}"\\] \\{\\n\\tbackground: linear-gradient\\(\\n)\\t\\trgb\\([^)]*\\) 0 var\\(--edge\\),\\n\\t\\trgb\\([^)]*\\) var\\(--edge\\) 100%`,
		);
		if (!rule.test(result))
			throw new Error(`scene.css: Regel für ${file} fehlt`);
		result = result.replace(
			rule,
			`$1\t\t${css(top)} 0 var(--edge),\n\t\t${css(bottom)} var(--edge) 100%`,
		);
	}
	return result;
}

if (import.meta.main) {
	for (const [file, svg] of renderAll()) {
		writeFileSync(join(OUT, `${file}.svg`), svg);
		console.log(`${file}.svg  ${(svg.length / 1024).toFixed(1)} KB`);
	}
	writeFileSync(CSS, withEdgeColors(readFileSync(CSS, "utf8")));
}
