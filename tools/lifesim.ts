/**
 * Lebenslauf-Simulator (M1.11): spielt jedes Profil aus `tools/lifesim/profiles.ts` mit
 * vielen Startwerten über ein ganzes Leben und schreibt den Bericht nach
 * `docs/balancing.md`.
 *
 *   npm run lifesim                    # 100 Startwerte je Profil
 *   npm run lifesim -- --seeds 20      # schneller, für einen ersten Blick
 *   npm run lifesim -- --stdout        # nur ausgeben, nichts schreiben
 */
import { writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { join } from "node:path";
import { parseArgs } from "node:util";

// Der Kern importiert ohne Endung (für Vite). Node 26 führt TypeScript selbst aus,
// braucht dafür aber die Endung: Sie wird hier beim Auflösen ergänzt.
registerHooks({
	resolve(specifier, context, nextResolve) {
		const relative = specifier.startsWith("./") || specifier.startsWith("../");
		const plain = !/\.[cm]?[jt]sx?$/.test(specifier);
		return nextResolve(
			relative && plain ? `${specifier}.ts` : specifier,
			context,
		);
	},
});

const { values } = parseArgs({
	options: {
		seeds: { type: "string", default: "100" },
		stdout: { type: "boolean", default: false },
	},
});
const seeds = Number(values.seeds);
if (!Number.isInteger(seeds) || seeds < 1)
	throw new Error(
		`--seeds braucht eine ganze Zahl ab 1, nicht ${values.seeds}`,
	);

const { RULES_VERSION } = await import("../src/core/balance.ts");
const { live } = await import("./lifesim/life.ts");
const { PROFILES } = await import("./lifesim/profiles.ts");
const { report } = await import("./lifesim/report.ts");

const started = performance.now();
const results = PROFILES.flatMap((profile) => {
	const from = performance.now();
	const lives = Array.from({ length: seeds }, (_, i) => live(profile, i + 1));
	console.error(
		`${profile.label}: ${seeds} Leben in ${Math.round(performance.now() - from)} ms`,
	);
	return lives;
});
const text = report(PROFILES, results, seeds, RULES_VERSION);
console.error(`Zusammen ${Math.round((performance.now() - started) / 1000)} s`);

if (values.stdout) console.log(text);
else {
	const path = join(import.meta.dirname, "..", "docs", "balancing.md");
	writeFileSync(path, text);
	console.error(`Geschrieben: ${path}`);
}
