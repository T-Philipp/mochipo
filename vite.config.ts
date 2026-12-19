import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import preact from "@preact/preset-vite";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

/**
 * Header, die Vercel für alle Pfade setzt (`vercel.json`, M2.14): Content-Security-Policy und
 * die übrigen Sicherheits-Header. Eine Quelle für beides: `vite preview` liefert sie ebenso
 * aus, damit der End-to-End-Test unter derselben Richtlinie läuft wie die Seite live (AL1).
 */
function vercelHeaders(): Record<string, string> {
	const config = JSON.parse(
		readFileSync(resolve(import.meta.dirname, "vercel.json"), "utf8"),
	) as { routes?: { src?: string; headers?: Record<string, string> }[] };
	const headers: Record<string, string> = {};
	for (const route of config.routes ?? []) {
		if (!route.headers) continue;
		// Nachgebildet wird nur die Route für alle Pfade; eine andere hätte lokal und live verschiedene Header
		if (route.src !== "/(.*)")
			throw new Error(
				`vercel.json: Header für ${route.src} bildet vite.config.ts nicht nach`,
			);
		Object.assign(headers, route.headers);
	}
	if (!headers["Content-Security-Policy"])
		throw new Error("vercel.json: Content-Security-Policy fehlt");
	return headers;
}

/** Dateien aus `public/`, die zur App gehören und offline da sein müssen (M2.9). */
const PUBLIC_SHELL = [
	"/manifest.webmanifest",
	// Die Schrift (M3.20, CL): gehört zur App, offline sonst die Systemschrift
	"/fonts/nunito-latin.woff2",
	...readdirSync(resolve(import.meta.dirname, "public/icons")).map(
		(file) => `/icons/${file}`,
	),
];

/**
 * Service Worker (M2.9): baut `src/sw/worker.ts` als `/sw.js` und setzt die Liste der
 * App-Dateien ein – die Seite, der Einstieg mit allen Bausteinen, die er sofort lädt,
 * dazu Manifest und Icons. Was erst bei Bedarf lädt (die Werkbank), bleibt draußen. Die
 * Version ist eine Prüfsumme über die Liste, die Dateien und die Header aus `vercel.json`:
 * Ändert sich eines davon, ändert sich `sw.js`.
 */
function serviceWorker(): Plugin {
	return {
		name: "mochipo-service-worker",
		apply: "build",
		// Nach den übrigen Plugins: Erst dann liegt die fertige `index.html` im Bündel
		enforce: "post",
		buildStart() {
			this.emitFile({
				type: "chunk",
				id: resolve(import.meta.dirname, "src/sw/worker.ts"),
				fileName: "sw.js",
			});
		},
		generateBundle(_, bundle) {
			const entry = Object.values(bundle).find(
				(file) =>
					file.type === "chunk" && file.isEntry && file.name === "index",
			);
			if (entry?.type !== "chunk") throw new Error("Einstieg der App fehlt");
			const files = new Set<string>(["/", ...PUBLIC_SHELL]);
			const visit = (name: string) => {
				const file = bundle[name];
				if (file?.type !== "chunk" || files.has(`/${name}`)) return;
				files.add(`/${name}`);
				for (const css of file.viteMetadata?.importedCss ?? [])
					files.add(`/${css}`);
				for (const asset of file.viteMetadata?.importedAssets ?? [])
					files.add(`/${asset}`);
				for (const imported of file.imports) visit(imported);
			};
			visit(entry.fileName);
			const shell = [...files].sort();
			// Version aus dem Inhalt aller App-Dateien: Auch eine geänderte Seite, ein neues Icon
			// oder ein neues Manifest ergibt ein neues `sw.js` und kommt damit an
			const hash = createHash("sha256");
			// Auch die Header: Gespeicherte Antworten behalten sie, ohne neue Version hielte eine
			// installierte App die Seite mit den alten Headern fest (M2.14, AL5)
			hash.update(JSON.stringify(vercelHeaders()));
			for (const path of shell) {
				const name = path === "/" ? "index.html" : path.slice(1);
				const file = bundle[name];
				hash.update(path);
				if (file?.type === "chunk") hash.update(file.code);
				else if (file?.type === "asset") hash.update(file.source);
				else
					hash.update(
						readFileSync(resolve(import.meta.dirname, "public", name)),
					);
			}
			const version = hash.digest("hex").slice(0, 12);
			const worker = bundle["sw.js"];
			if (worker?.type !== "chunk") throw new Error("Service Worker fehlt");
			// Der Worker läuft als klassisches Skript: Ein Import ließe ihn nicht starten
			if (worker.imports.length > 0 || worker.dynamicImports.length > 0)
				throw new Error("Der Service Worker darf nichts importieren");
			worker.code = worker.code
				.replaceAll("__SHELL__", JSON.stringify(shell))
				.replaceAll("__VERSION__", JSON.stringify(version))
				.replaceAll("__ENTRY__", JSON.stringify(`/${entry.fileName}`));
		},
	};
}

export default defineConfig({
	plugins: [preact(), serviceWorker()],
	build: {
		target: "es2024",
		// Nie als `data:` einbetten: Die Content-Security-Policy erlaubt nur eigene Dateien (M2.14)
		assetsInlineLimit: 0,
	},
	// Nur der gebaute Stand bekommt die Header; der Dev-Server braucht Inline-Stile und WebSocket
	preview: {
		headers: vercelHeaders(),
	},
	test: {
		include: ["src/**/*.test.ts", "src/**/*.test.tsx", "tools/**/*.test.ts"],
		environment: "node",
	},
});
