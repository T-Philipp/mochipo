import { describe, expect, it } from "vitest";
import { checkDocsUpdated } from "./doc-guard-rule.ts";

describe("checkDocsUpdated", () => {
	it("lässt reine Doku-Änderungen durch", () => {
		expect(checkDocsUpdated(["docs/roadmap.md", "README.md"]).ok).toBe(true);
	});

	it("lässt Konfigurationsänderungen außerhalb der Code-Ordner durch", () => {
		expect(checkDocsUpdated(["package.json", "vercel.json"]).ok).toBe(true);
	});

	it("lässt nichts geändert durch", () => {
		expect(checkDocsUpdated([]).ok).toBe(true);
	});

	it("verlangt docs/stand.md bei Code-Änderungen", () => {
		const result = checkDocsUpdated(["src/core/tick.ts", "docs/roadmap.md"]);
		expect(result.ok).toBe(false);
		if (!result.ok) expect(result.codeFiles).toEqual(["src/core/tick.ts"]);
	});

	it("akzeptiert Code-Änderungen mit aktualisiertem Stand", () => {
		expect(checkDocsUpdated(["src/ui/App.tsx", "docs/stand.md"]).ok).toBe(true);
	});

	it("zählt blender/ und tools/ als Code", () => {
		expect(checkDocsUpdated(["blender/base.py"]).ok).toBe(false);
		expect(checkDocsUpdated(["tools/setup.ts"]).ok).toBe(false);
	});

	it("verkraftet Leerzeilen und Windows-Pfade", () => {
		expect(checkDocsUpdated(["", "src\\main.tsx", "docs\\stand.md"]).ok).toBe(
			true,
		);
	});
});
