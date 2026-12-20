/**
 * End-to-End-Test: zwei Leben vom Ei bis zum Abschied, im echten Spiel mit vorgespulter
 * Uhr. Keine Bildvergleiche: Geprüft wird, was Spielende sehen – Texte und Knöpfe aus
 * `src/i18n/de.ts`.
 *
 * Starten mit `npm run e2e`. Ein anderer Startwert: `MOCHIPO_SEED=7 npm run e2e`.
 */
import { expect, type Page, test } from "@playwright/test";
import { de } from "../src/i18n/de.ts";
import {
	DAY,
	type Diary,
	farewellCard,
	HOUR,
	lastEvent,
	leave,
	look,
	MEMORY,
	MINUTE,
	pass,
	pattern,
	prepare,
	readStage,
	ready,
	SEED,
	snapshot,
	until,
	visit,
} from "./spieler.ts";

/** Montag, 4. Januar 2027, Mitternacht in Berlin. */
const MONDAY = new Date("2027-01-04T00:00:00+01:00").getTime();
/**
 * Besuchszeiten wie das Schulkind im Lebenslauf-Simulator (`SCHOOL_WEEKDAY` in
 * `tools/lifesim/profiles.ts`), jeden Tag gleich.
 */
const VISITS = [
	6 * HOUR + 45 * MINUTE,
	13 * HOUR + 30 * MINUTE,
	16 * HOUR,
	18 * HOUR + 30 * MINUTE,
	19 * HOUR + 45 * MINUTE,
];
/** Spätestens dann muss ein gepflegtes Leben zu Ende sein (laut Simulator rund 50 Tage). */
const MOST_DAYS = 80;
/** An diesem Tag lädt der Test einmal neu und prüft, dass nichts verloren geht. */
const RELOAD_DAY = 10;
/** Spätestens dann muss ein vernachlässigtes Leben zu Ende sein. */
const MOST_NEGLECTED_DAYS = 21;

const STAGES = de.status.stage;

/** Was im Leben zu sehen war: im Bericht von Playwright und in der Konsole. */
function report(diary: Diary) {
	const lines = {
		Besuche: String(diary.visits),
		Stufen: diary.stages.join(" → "),
		Momente: diary.moments.join(" · "),
		"Pflege ohne Wirkung": diary.shortfalls.join(" · ") || "keine",
	};
	for (const [type, description] of Object.entries(lines)) {
		test.info().annotations.push({ type, description });
		console.log(`${type}: ${description}`);
	}
}

/** Nach dem Abschied: „Neues Ei“ antippen, danach liegt ein Ei bereit. */
async function newEgg(page: Page, diary: Diary) {
	// „Neues Ei“ erscheint erst nach ein paar Sekunden
	await pass(page, diary, 4000);
	await farewellCard(page)
		.getByRole("button", { name: de.home.farewell.newEgg, exact: true })
		.click();
	expect(
		await until(page, diary, async () => (await look(page)).egg),
		"Neues Ei",
	).toBe(true);
}

test.describe(`Startwert ${SEED}`, () => {
	test("gepflegtes Leben vom Ei bis zum Abschied aus Altersgründen", async ({
		page,
	}) => {
		const first = MONDAY + (VISITS[0] ?? 0);
		const diary = await prepare(page, new Date(first));
		let farewell = false;

		days: for (let day = 0; day < MOST_DAYS; day++) {
			const began = Date.now();
			for (const [index, time] of VISITS.entries()) {
				const at = MONDAY + day * DAY + time;
				// Hart geschlossen, ohne Wegsehen, wie wer die App einfach beendet: Dann weiß das
				// Spiel nur durch das laufende Mitschreiben, wann zuletzt jemand hinsah. Das Wegsehen
				// prüfen das vernachlässigte Leben und die Tests der Sitzung
				if (at > first) await leave(page, at, true);
				const seen = await visit(page, diary, {
					bedtime: index === VISITS.length - 1,
				});
				if (seen.farewell) {
					farewell = true;
					break days;
				}
				// Einmal am Tag, beim ersten Besuch: Stufe im Status
				if (index === 0 && !seen.egg) await readStage(page, diary);
				if (day === RELOAD_DAY && index === 1) {
					const before = await snapshot(page);
					await page.reload();
					await ready(page);
					expect(await snapshot(page)).toBe(before);
				}
			}
			const levels = (await look(page)).levels;
			console.log(
				`Tag ${day + 1}: ${diary.stages.at(-1) ?? "Ei"}, ` +
					`Sattheit ${levels.hunger}, Laune ${levels.mood}, ` +
					`Sauberkeit ${levels.clean} (${Date.now() - began} ms)`,
			);
		}

		report(diary);
		expect(farewell, `Abschied innerhalb von ${MOST_DAYS} Tagen`).toBe(true);

		// Der Weg durch alle Stufen, in dieser Reihenfolge
		const path: string[] = [
			STAGES.baby,
			STAGES.child,
			STAGES.teen,
			STAGES.adult,
			STAGES.senior,
		];
		expect(diary.stages.filter((stage) => path.includes(stage))).toEqual(path);
		// Jede Pflege hat gewirkt: satt, gut gelaunt, sauber, gesund, abends im Bett
		expect(diary.shortfalls).toEqual([]);
		// Neue Formen wurden angekündigt, Mochipo wurde alt
		const evolved = pattern(de.home.moment.evolved, true);
		expect(
			diary.moments.filter((text) => evolved.test(text)).length,
		).toBeGreaterThanOrEqual(3);
		expect(diary.moments).toContain(de.home.moment.aged);
		// Begrüßt wurde, obwohl nie weggesehen wurde: Die Zeile zur Nacht kommt
		// nur mit der Begrüßung, und ohne Begrüßung kommt kein Ereignis
		const slept = pattern(de.away.slept.other, true);
		expect(
			diary.moments.some((text) => slept.test(text)),
			"Begrüßung nach der Nacht",
		).toBe(true);
		expect(await lastEvent(page), "Ereignisse beim Ankommen").not.toBeNull();

		// Erinnerungskarte: alt geworden, danach ein neues Ei
		await expect(farewellCard(page)).toContainText(de.home.farewell.oldAge);
		await newEgg(page, diary);

		// Unter „Bisherige Gefährten“ steht das Mochipo jetzt
		await page
			.getByRole("button", { name: de.screen.companions, exact: true })
			.click();
		await pass(page, diary, 1000);
		await expect(page.locator(MEMORY)).toHaveCount(1);

		expect(diary.errors).toEqual([]);
	});

	test("vernachlässigtes Leben bis zum Abschied", async ({ page }) => {
		const start = MONDAY + 8 * HOUR;
		const diary = await prepare(page, new Date(start));
		// Einmal schlüpfen helfen, danach schaut niemand mehr richtig nach
		await visit(page, diary);
		let seen = await look(page);
		expect(seen.egg).toBe(false);

		let days = 0;
		while (days < MOST_NEGLECTED_DAYS && !seen.farewell) {
			days++;
			await leave(page, start + days * DAY);
			seen = await visit(page, diary, { idle: true });
		}
		report(diary);
		expect(
			seen.farewell,
			`Abschied innerhalb von ${MOST_NEGLECTED_DAYS} Tagen`,
		).toBe(true);
		const text = (await farewellCard(page).textContent()) ?? "";
		console.log(`Nach ${days} Tagen: ${text}`);
		expect(
			[de.home.farewell.hunger, de.home.farewell.sickness].some((cause) =>
				text.includes(cause),
			),
			"Hunger oder Krankheit",
		).toBe(true);
		await newEgg(page, diary);

		expect(diary.errors).toEqual([]);
	});
});
