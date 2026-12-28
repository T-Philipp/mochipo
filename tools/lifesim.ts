/**
 * Lebenslauf-Simulator: spielt jedes Profil aus `tools/lifesim/profiles.ts` mit
 * vielen Startwerten über ein ganzes Leben und schreibt den Bericht nach
 * `docs/balancing.md`.
 *
 *   npm run lifesim                    # 100 Startwerte je Profil
 *   npm run lifesim -- --seeds 20      # schneller, für einen ersten Blick
 *   npm run lifesim -- --stdout        # nur ausgeben, nichts schreiben
 *
 * Die Leben sind voneinander unabhängig und laufen auf mehreren Kernen; der Bericht hängt
 * nicht davon ab, wer was gerechnet hat.
 */
import { writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { isMainThread, parentPort, Worker } from "node:worker_threads";
import type { LifeResult } from "./lifesim/life.ts";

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

const { RULES_VERSION } = await import("../src/core/balance.ts");
const { live } = await import("./lifesim/life.ts");
const { PROFILES } = await import("./lifesim/profiles.ts");
const { report } = await import("./lifesim/report.ts");
const { CHILDREN, VARIETY_DAYS, varietyOf } = await import(
	"./lifesim/variety.ts"
);

/** Ein Auftrag: alle Leben eines Profils oder alle Eier eines Kindes. */
interface Job {
	readonly from: "profile" | "child";
	readonly index: number;
	readonly seeds: number;
}

function work({ from, index, seeds }: Job): LifeResult[] {
	const child = from === "child";
	const profile = child ? CHILDREN[index]?.profile : PROFILES[index];
	if (!profile) throw new Error(`Auftrag ohne Profil: ${from} ${index}`);
	return Array.from({ length: seeds }, (_, i) =>
		live(profile, i + 1, undefined, child ? VARIETY_DAYS : undefined),
	);
}

/** Verteilt die Aufträge; ein Kern bleibt für den Rest des Rechners frei. */
async function spread(jobs: readonly Job[]): Promise<LifeResult[][]> {
	const results: LifeResult[][] = [];
	let next = 0;
	const count = Math.min(
		8,
		jobs.length,
		Math.max(1, availableParallelism() - 1),
	);
	await Promise.all(
		Array.from(
			{ length: count },
			() =>
				new Promise<void>((resolve, reject) => {
					const worker = new Worker(new URL(import.meta.url));
					let current = -1;
					const feed = () => {
						current = next++;
						const job = jobs[current];
						if (job) worker.postMessage(job);
						else void worker.terminate().then(() => resolve());
					};
					worker.on("message", (lives: LifeResult[]) => {
						results[current] = lives;
						feed();
					});
					worker.on("error", reject);
					feed();
				}),
		),
	);
	return results;
}

async function main() {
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
	// Für die Vielfalt genügen weniger Eier je Kind: Es sind viele Kinder
	const eggs = Math.max(2, Math.ceil(seeds * 0.4));

	const started = performance.now();
	const results = await spread([
		...PROFILES.map((_, index): Job => ({ from: "profile", index, seeds })),
		...CHILDREN.map((_, index): Job => ({ from: "child", index, seeds: eggs })),
	]);
	const text = report(
		PROFILES,
		results.slice(0, PROFILES.length).flat(),
		seeds,
		RULES_VERSION,
		undefined,
		varietyOf(CHILDREN, results.slice(PROFILES.length)),
		eggs,
	);
	console.error(
		`Zusammen ${Math.round((performance.now() - started) / 1000)} s`,
	);

	if (values.stdout) console.log(text);
	else {
		const path = join(import.meta.dirname, "..", "docs", "balancing.md");
		writeFileSync(path, text);
		console.error(`Geschrieben: ${path}`);
	}
}

if (isMainThread) await main();
else
	parentPort?.on("message", (job: Job) => parentPort?.postMessage(work(job)));
