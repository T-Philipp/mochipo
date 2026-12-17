import { describe, expect, it } from "vitest";
import { createNav, ROOT, SCREENS, type Screen } from "./nav";
import { VIEWS } from "./screens";
import { TITLES } from "./screens/titles";

const ALL = Object.keys(SCREENS) as Screen[];

describe("Screens", () => {
	it("gibt es fünf, genau einer ist der Hauptbildschirm", () => {
		// Das Minispiel ist seit M2.6 kein Screen mehr, es läuft auf der Wiese; Schlüpfen und
		// Entwicklung seit M2.7 in der Szene
		expect(ALL).toHaveLength(5);
		expect(ALL.filter((id) => SCREENS[id].kind === "root")).toEqual([ROOT]);
	});

	it("füllen die Fläche oder liegen als Karte über dem Hauptbildschirm", () => {
		const overlays = ALL.filter((id) => SCREENS[id].look === "overlay");
		expect(overlays).toEqual(["companions", "settings"]);
		// Der Status klappt unter dem Herz auf, Mochipo bleibt anfassbar
		expect(SCREENS.status.look).toBe("popover");
		// Die Momente bekommen keinen Kasten
		for (const id of ["farewell"] as const) {
			expect(SCREENS[id].look, id).toBe("full");
		}
	});

	it("haben alle eine Ansicht und einen Namen", () => {
		for (const id of ALL) {
			// Den Hauptbildschirm zeigt die App selbst, mit dem Spiel
			if (id !== "home") expect(VIEWS[id], id).toBeTypeOf("function");
			expect(TITLES[id]().trim(), id).not.toBe("");
			// Ein fehlender Text käme als Schlüssel zurück
			expect(TITLES[id](), id).not.toContain("screen.");
		}
	});
});

describe("createNav", () => {
	it("beginnt auf dem Hauptbildschirm", () => {
		expect(createNav().screen.value).toBe("home");
	});

	it("öffnet jeden Screen und kehrt von jedem nach Hause zurück", () => {
		const nav = createNav();
		for (const id of ALL) {
			nav.go(id);
			expect(nav.screen.value).toBe(id);
			nav.home();
			expect(nav.screen.value).toBe("home");
		}
	});

	it("wechselt direkt von einem Screen zum anderen", () => {
		const nav = createNav();
		nav.go("settings");
		nav.go("companions");
		expect(nav.screen.value).toBe("companions");
	});

	it("hält jede Navigation für sich", () => {
		const a = createNav();
		const b = createNav();
		a.go("status");
		expect(b.screen.value).toBe("home");
	});
});
