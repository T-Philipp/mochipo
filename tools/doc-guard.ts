/**
 * Doku-Wächter (M0.5). Aufrufe:
 *   node tools/doc-guard.ts --staged          vor dem Commit (Git-Hook)
 *   node tools/doc-guard.ts --range A..B      Commit-Bereich (CI)
 *   node tools/doc-guard.ts                   letzter Commit (HEAD~1..HEAD)
 */
import { execFileSync } from "node:child_process";
import { checkDocsUpdated } from "./doc-guard-rule.ts";

const git = (...args: string[]) =>
	execFileSync("git", args, { encoding: "utf8" }).split("\n").filter(Boolean);

function changedFiles(argv: readonly string[]): string[] {
	if (argv.includes("--staged")) return git("diff", "--cached", "--name-only");

	const rangeIndex = argv.indexOf("--range");
	const range = rangeIndex >= 0 ? argv[rangeIndex + 1] : undefined;
	if (range) {
		const [base = "", head = "HEAD"] = range.split("..");
		// Neuer Branch oder erster Push: Basis fehlt (lauter Nullen) – dann nur den letzten Commit prüfen
		if (/^0*$/.test(base))
			return git("diff-tree", "--no-commit-id", "--name-only", "-r", head);
		return git("diff", "--name-only", `${base}..${head}`);
	}

	return git("diff", "--name-only", "HEAD~1..HEAD");
}

const result = checkDocsUpdated(changedFiles(process.argv.slice(2)));
if (result.ok) {
	console.log(`Doku-Wächter: ${result.reason}`);
} else {
	console.error(`Doku-Wächter: ${result.reason}`);
	for (const file of result.codeFiles) console.error(`  geändert: ${file}`);
	process.exit(1);
}
