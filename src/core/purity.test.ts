import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Wächter für die Regel „der Spielkern ist rein“ (CLAUDE.md): kein DOM, kein Speicher,
 * keine Uhr, kein Zufall aus dem Browser, kein Netzwerk – und nichts von außerhalb
 * des Kerns, also auch keine Darstellung.
 */
const FORBIDDEN: readonly [string, RegExp][] = [
	["Math.random", /\bMath\s*\.\s*random\b/],
	["Uhr (Date)", /\bDate\b/],
	["Uhr (Temporal)", /\bTemporal\b/],
	["Uhr (performance)", /\bperformance\b/],
	["Zeitzone des Geräts (Intl)", /\bIntl\b/],
	["Zeitgeber", /\b(setTimeout|setInterval|requestAnimationFrame)\b/],
	["DOM", /\b(document|window|navigator|globalThis|self)\b/],
	["Speicher", /\b(localStorage|sessionStorage|indexedDB|caches)\b/],
	["Netzwerk", /\b(fetch|XMLHttpRequest|WebSocket)\b/],
	["Zufall (crypto)", /\bcrypto\b/],
	["Node (process, require)", /\b(process|require)\b/],
];

/** Jede Art, etwas zu laden: `from "…"`, `import "…"`, `import("…")`. */
const IMPORTS = /\b(?:from|import)\s*\(?\s*["'`]([^"'`]+)["'`]/g;

/** Nur Nachbarn im Kern: `./name`, ohne Umweg über `..`. */
const insideCore = (path: string) =>
	path.startsWith("./") && !path.split("/").includes("..");

/** Kommentare entfernen; Zeilenkommentare nur, wo sie nicht in einem Text stehen können. */
const withoutComments = (source: string) =>
	source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const sources = readdirSync(import.meta.dirname, { recursive: true })
	.map(String)
	.filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts"))
	.map((file) => ({
		file,
		code: withoutComments(
			readFileSync(join(import.meta.dirname, file), "utf8"),
		),
	}));

describe("Der Spielkern ist rein", () => {
	it("hat Quelldateien, die geprüft werden", () => {
		expect(sources.map(({ file }) => file)).toContain("balance.ts");
	});

	it("greift nicht auf Browser, Uhr, Zufall, Speicher oder Netzwerk zu", () => {
		const found = sources.flatMap(({ file, code }) =>
			FORBIDDEN.filter(([, pattern]) => pattern.test(code)).map(
				([what]) => `${file}: ${what}`,
			),
		);
		expect(found).toEqual([]);
	});

	it("lädt nichts von außerhalb des Kerns", () => {
		const found = sources.flatMap(({ file, code }) =>
			[...code.matchAll(IMPORTS)]
				.map((match) => match[1] ?? "")
				.filter((path) => !insideCore(path))
				.map((path) => `${file}: ${path}`),
		);
		expect(found).toEqual([]);
	});
});

describe("Der Wächter selbst", () => {
	const hits = (code: string) =>
		FORBIDDEN.filter(([, pattern]) => pattern.test(withoutComments(code))).map(
			([what]) => what,
		);
	const loads = (code: string) =>
		[...withoutComments(code).matchAll(IMPORTS)]
			.map((match) => match[1] ?? "")
			.filter((path) => !insideCore(path));

	it("erkennt Uhr, Zufall, Browser und Node", () => {
		for (const code of [
			"const r = Math.random();",
			"const now = Date.now();",
			"const now = Temporal.Now.instant();",
			"const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;",
			"const t = performance.now();",
			"self.postMessage(1);",
			"await fetch(url);",
			"const id = crypto.randomUUID();",
			"const env = process.env;",
			'const fs = require("node:fs");',
			'const text = "x"; // harmlos\nconst r = Math.random();',
			'const url = "a//b"; const r = Math.random();',
		])
			expect(hits(code), code).not.toEqual([]);
	});

	it("erkennt jede Art, etwas von außen zu laden", () => {
		for (const code of [
			'import { t } from "../i18n";',
			'import { x } from "./../ui/x";',
			'import "../ui/app.css";',
			'const m = await import("../scene/stage");',
			'import { openDB } from "idb";',
			'export { x } from "../store/store";',
		])
			expect(loads(code), code).not.toEqual([]);
	});

	it("lässt Nachbarn im Kern und Kommentare in Ruhe", () => {
		expect(loads('import { BALANCE } from "./balance";')).toEqual([]);
		expect(hits("// kein Math.random, keine Date\nconst a = 1;")).toEqual([]);
		expect(hits("/** Daten, Update, important */ const b = 2;")).toEqual([]);
	});
});
