import { describe, expect, it } from "vitest";
import {
	isChallenge,
	ownerOf,
	referencedImages,
	staleImages,
	storable,
	strategyFor,
	unusedFigures,
} from "./rules";

const shell = new Set(["/assets/index-abc.js", "/manifest.webmanifest"]);

describe("strategyFor", () => {
	it("ordnet jede Anfrage zu", () => {
		expect(strategyFor("/", true, shell)).toBe("page");
		expect(strategyFor("/assets/index-abc.js", false, shell)).toBe("shell");
		expect(strategyFor("/figuren/baby/figur.json", false, shell)).toBe("json");
		expect(strategyFor("/figuren/effekte.json", false, shell)).toBe("json");
		expect(strategyFor("/figuren/baby/body.1a2b3c4d.webp", false, shell)).toBe(
			"image",
		);
		// Alles Unbekannte geht am Worker vorbei
		expect(strategyFor("/assets/fremd-xyz.js", false, shell)).toBe("pass");
		expect(strategyFor("/robots.txt", false, shell)).toBe("pass");
	});

	it("hält nur die eine Seite für einen Seitenaufruf, nicht jede Datei im Tab", () => {
		expect(strategyFor("/index.html", true, shell)).toBe("page");
		// Eine Datei aus `public/` im Tab kommt als sie selbst, nicht als App
		expect(strategyFor("/robots.txt", true, shell)).toBe("pass");
		expect(strategyFor("/manifest.webmanifest", true, shell)).toBe("shell");
		expect(strategyFor("/figuren/baby/figur.json", true, shell)).toBe("json");
	});
});

describe("storable", () => {
	it("speichert nur echte Inhalte, nie eine Challenge oder Umleitung", () => {
		expect(storable(200, false, "image/webp", "image")).toBe(true);
		expect(storable(200, false, "application/json", "json")).toBe(true);
		expect(storable(200, false, "text/html; charset=utf-8", "page")).toBe(true);
		// Challenge der Firewall: anderer Status oder eine HTML-Seite statt des Bilds
		expect(storable(429, false, "text/html", "image")).toBe(false);
		expect(storable(403, false, "text/html", "page")).toBe(false);
		expect(storable(200, false, "text/html", "image")).toBe(false);
		expect(storable(200, false, "text/html", "json")).toBe(false);
		expect(storable(200, true, "image/webp", "image")).toBe(false);
		expect(storable(200, false, null, "pass")).toBe(false);
		// Ein Teil der App ist nie HTML
		expect(storable(200, false, "text/javascript", "shell")).toBe(true);
		expect(storable(200, false, "text/html", "shell")).toBe(false);
	});
});

describe("Aufräumen", () => {
	it("findet alle Bilder, die eine Beschreibung nennt", () => {
		const json = {
			image: "effekte.699fb755.webp",
			layers: [{ file: "body.1a.webp" }, { choices: ["leaf.2b.png"] }],
			preview: "vorschau.3c.webp",
			name: "baby",
		};
		expect([...referencedImages(json)].sort()).toEqual([
			"body.1a.webp",
			"effekte.699fb755.webp",
			"leaf.2b.png",
			"vorschau.3c.webp",
		]);
	});

	it("wirft ältere Fassungen eines Bilds raus, andere Bilder und Unterordner bleiben", () => {
		const cached = [
			"/figuren/baby/body.11111111.webp",
			"/figuren/baby/body.22222222.webp",
			"/figuren/baby/eyes.33333333.webp",
			"/figuren/baby/figur.json",
			"/figuren/effekte.44444444.webp",
			"/figuren/effekte.55555555.webp",
			"/figuren/gegenstaende.66666666.webp",
		];
		expect(
			staleImages(
				cached,
				"/figuren/baby/",
				new Set(["body.22222222.webp", "eyes.33333333.webp"]),
			),
		).toEqual(["/figuren/baby/body.11111111.webp"]);
		// Effekte und Gegenstände teilen sich den Ordner und löschen sich nicht gegenseitig
		expect(
			staleImages(cached, "/figuren/", new Set(["effekte.55555555.webp"])),
		).toEqual(["/figuren/effekte.44444444.webp"]);
		expect(
			staleImages(cached, "/figuren/", new Set(["gegenstaende.66666666.webp"])),
		).toEqual([]);
	});

	it("wirft Bilder der Beschreibung raus, die es nicht mehr gibt", () => {
		const cached = [
			"/figuren/gegenstaende.66666666.webp",
			"/figuren/gegenstaende-grund.11111111.webp",
			"/figuren/gegenstaende-grund.22222222.webp",
			"/figuren/gegenstaende-ereignisse.33333333.webp",
			"/figuren/effekte.44444444.webp",
		];
		expect(
			staleImages(
				cached,
				"/figuren/",
				new Set([
					"gegenstaende-grund.22222222.webp",
					"gegenstaende-ereignisse.33333333.webp",
				]),
				ownerOf("/figuren/gegenstaende.json"),
			),
		).toEqual([
			"/figuren/gegenstaende.66666666.webp",
			"/figuren/gegenstaende-grund.11111111.webp",
		]);
		expect(ownerOf("/figuren/baby/figur.json")).toBe("figur");
	});

	it("behält nur die gebrauchten Figuren und die gemeinsamen Bilder", () => {
		const cached = [
			"/figuren/baby/body.1.webp",
			"/figuren/baby/figur.json",
			"/figuren/child-lively/body.2.webp",
			"/figuren/child-lively/vorschau.3.webp",
			"/figuren/gegenstaende.4.webp",
			"/figuren/effekte.json",
		];
		expect(unusedFigures(cached, ["child-lively"])).toEqual([
			"/figuren/baby/body.1.webp",
			"/figuren/baby/figur.json",
		]);
	});
});

describe("Challenge der Firewall", () => {
	it("erkennt sie am Status und am Kopf von Vercel", () => {
		expect(isChallenge(429, "challenge")).toBe(true);
		expect(isChallenge(403, "Challenge")).toBe(true);
		expect(isChallenge(429, null)).toBe(false);
		expect(isChallenge(200, "challenge")).toBe(false);
		expect(isChallenge(403, "deny")).toBe(false);
	});
});
