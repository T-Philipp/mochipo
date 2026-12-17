/**
 * End-to-End-Test (M2.11): Playwright spielt ganze Leben im echten Spiel und spult dabei die
 * Uhr des Browsers vor (`page.clock`), ohne Testcode in der App (Philipp, 2026-12-17, AK).
 *
 * Läuft nicht in `npm run check` und nicht bei jedem Push, sondern auf Knopfdruck: lokal mit
 * `npm run e2e`, in GitHub über „Actions → End-to-End-Test → Run workflow“ – etwa beim
 * Abschluss eines Meilensteins (AK4).
 *
 * Geprüft wird der Build, wie er ausgeliefert wird (`vite preview`). Der Service Worker ist
 * abgeschaltet: Er gehört nicht zu dem, was hier geprüft wird, und hielte sonst alte
 * Dateien fest.
 */
import { defineConfig } from "@playwright/test";

/** Eigener Port, damit nie ein anderer `vite preview` mit altem Build geprüft wird. */
const PORT = 4317;

export default defineConfig({
	testDir: "e2e",
	// Ein ganzes Leben dauert einige Minuten; die beiden Leben laufen nebeneinander
	timeout: 60 * 60_000,
	fullyParallel: true,
	forbidOnly: Boolean(process.env.CI),
	retries: 0,
	reporter: process.env.CI
		? [["list"], ["html", { open: "never" }]]
		: [["list"]],
	use: {
		baseURL: `http://localhost:${PORT}`,
		browserName: "chromium",
		// Ein Handy hochkant, wie in den bisherigen Prüfungen
		viewport: { width: 384, height: 824 },
		deviceScaleFactor: 1,
		locale: "de-DE",
		timezoneId: "Europe/Berlin",
		serviceWorkers: "block",
		screenshot: "only-on-failure",
		// Ein Knopf, der fehlt, soll den Lauf schnell beenden statt bis zum Zeitlimit warten
		actionTimeout: 10_000,
	},
	webServer: {
		command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
		url: `http://localhost:${PORT}`,
		reuseExistingServer: false,
		timeout: 180_000,
	},
});
