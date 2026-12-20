/**
 * Ein Spieler für den End-to-End-Test: öffnet das Spiel zu festen Uhrzeiten und
 * pflegt Mochipo über die Knöpfe, wie ein Mensch – Blase antippen, am Ort den Gegenstand
 * antippen. Er liest nur, was auf dem Bildschirm steht (Texte aus `src/i18n/de.ts`), nie
 * den Spielstand selbst.
 *
 * Die Zeit vergeht über die Uhr des Browsers (`page.clock`): Zwischen zwei Besuchen ist die
 * Seite geschlossen (`about:blank`), und die Uhr springt zum nächsten Besuch. So holt das
 * Spiel beim Öffnen nach, was in der Zwischenzeit geschah – derselbe Weg wie bei Spielenden.
 */
import { expect, type Locator, type Page } from "@playwright/test";
import { de } from "../src/i18n/de.ts";
import { DB_NAME } from "../src/store/schema.ts";

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/**
 * Startwert für jedes neue Ei und Ausgang für `Math.random`. `Math.random` beginnt bei jedem
 * Öffnen neu mit diesem Wert. Die Läufe sind damit weitgehend gleich, aber nicht streng:
 * Speicher und Bilder laden in echter Zeit dazwischen.
 */
export const SEED = Number(process.env.MOCHIPO_SEED || 20261217);
if (!Number.isInteger(SEED))
	throw new Error(
		`MOCHIPO_SEED ist keine ganze Zahl: ${process.env.MOCHIPO_SEED}`,
	);

/** Eine volle Blase: Der Füllstand geht von 0 bis `FULL`. */
const FULL = 4;
/** Unter diesem Füllstand nach der Pflege hat ein Handgriff nicht gewirkt. */
const CARED = 3;

const NEEDS = ["hunger", "mood", "clean", "sleep"] as const;
type Need = (typeof NEEDS)[number];

/**
 * Stellen, die der Test über ihre CSS-Klasse findet, weil sie keine Rolle und keinen festen
 * Text haben. Die Klassen stehen in `src/ui/screens/` (`Home.tsx`, `Status.tsx`,
 * `Companions.tsx`); wer dort eine umbenennt, ändert sie hier mit.
 */
const MOMENT = ".moment-name";
const STATUS = ".status";
const STATUS_STAGES = ".status-stages";
export const MEMORY = ".album-memory";

/** Was der Spieler auf dem Bildschirm sieht. */
export interface View {
	/** Füllstand je Blase, 0 bis `FULL`. */
	readonly levels: Record<Need, number>;
	readonly asleep: boolean;
	readonly lightStillOn: boolean;
	readonly egg: boolean;
	readonly farewell: boolean;
	readonly whining: boolean;
	readonly medicine: boolean;
}

/** Was im Laufe eines Lebens zu sehen war. */
export interface Diary {
	/** Texte über Mochipo: neue Form, erblüht, wird alt, die kleine Zeile der Begrüßung. */
	readonly moments: string[];
	/** Stufen im Status, in der Reihenfolge, in der sie auftauchten. */
	readonly stages: string[];
	/** Fehler aus Seite und Konsole. */
	readonly errors: string[];
	/** Pflege, die nicht gewirkt hat: Zeitpunkt und was fehlte. */
	readonly shortfalls: string[];
	visits: number;
}

/**
 * Text aus `de.ts` mit Platzhaltern als regulärer Ausdruck, `{name}` wird zu einer Gruppe.
 * `whole`: Der Text muss ganz passen, sonst nur der Anfang.
 */
export const pattern = (text: string, whole = false) =>
	new RegExp(
		`^${text.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{\w+\}/g, "(.+?)")}${whole ? "$" : ""}`,
	);

/**
 * Bereitet Browser und Uhr vor: fester Startwert und Zufall, Uhr zur Zeit `start`.
 * Alles hier wirkt nur im Test; die App bleibt unverändert.
 */
export async function prepare(page: Page, start: Date): Promise<Diary> {
	const diary: Diary = {
		moments: [],
		stages: [],
		errors: [],
		shortfalls: [],
		visits: 0,
	};
	page.on("pageerror", (error) => diary.errors.push(`Seite: ${error.message}`));
	page.on("console", (message) => {
		if (message.type() === "error")
			diary.errors.push(`Konsole: ${message.text()}`);
	});
	// Verstöße gegen die Content-Security-Policy ausdrücklich zählen; `vite preview` liefert
	// dieselben Header wie Vercel
	await page.exposeFunction("reportCspViolation", (text: string) =>
		diary.errors.push(`CSP: ${text}`),
	);
	await page.addInitScript(() => {
		document.addEventListener("securitypolicyviolation", (event) => {
			(
				window as unknown as { reportCspViolation(text: string): void }
			).reportCspViolation(
				`${event.effectiveDirective} ${event.blockedURI} ${event.sourceFile}:${event.lineNumber}`,
			);
		});
	});
	await page.addInitScript((seed) => {
		// Jedes neue Ei bekommt denselben Startwert (`createGame` holt ihn über `crypto`)
		const original = crypto.getRandomValues.bind(crypto);
		crypto.getRandomValues = ((array: ArrayBufferView<ArrayBuffer>) => {
			if (array instanceof Uint32Array && array.length === 1) {
				array[0] = seed;
				return array;
			}
			return original(array);
		}) as typeof crypto.getRandomValues;
		// Kleiner Zufallsgenerator (mulberry32) statt `Math.random`, damit jeder Lauf gleich ist
		let state = seed;
		Math.random = () => {
			state = (state + 0x6d2b79f5) | 0;
			let t = Math.imul(state ^ (state >>> 15), 1 | state);
			t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
			return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
		};
	}, SEED);
	// Angehalten: Spielzeit vergeht nur, wenn der Test sie vorspult. Sonst liefe sie in
	// echter Zeit mit, und jeder Lauf wäre etwas anders
	await page.clock.install({ time: start });
	await page.clock.pauseAt(start);
	return diary;
}

/**
 * Lässt Spielzeit vergehen, Bild für Bild, und notiert Texte, die über Mochipo erscheinen.
 * Nachgesehen wird alle zwei Sekunden: Die Texte stehen mindestens 3,5 s (`NAME_MS`). Jeder
 * Aufruf von `runFor` legt in Playwright ein Skript für spätere Seiten an, darum nicht öfter.
 */
export async function pass(page: Page, diary: Diary, milliseconds: number) {
	const step = 2000;
	for (let done = 0; done < milliseconds; done += step) {
		await page.clock.runFor(Math.min(step, milliseconds - done));
		const texts = await page
			.locator(MOMENT)
			.allTextContents()
			.catch(() => []);
		for (const text of texts)
			if (text && diary.moments.at(-1) !== text) diary.moments.push(text);
	}
}

/**
 * Wartet, bis `check` stimmt. Manches braucht echte Zeit statt Spielzeit (der Speicher des
 * Browsers, Bilder aus dem Netz): Dazwischen vergeht beides ein wenig.
 */
export async function until(
	page: Page,
	diary: Diary,
	check: () => Promise<boolean>,
	most = 10_000,
): Promise<boolean> {
	const end = Date.now() + most;
	while (Date.now() < end) {
		if (await check()) return true;
		await page.waitForTimeout(100);
		await pass(page, diary, 500);
	}
	return check();
}

/** Ein Knopf mit genau diesem Namen; ein Name, der nur darin vorkommt, zählt nicht. */
const button = (page: Page, name: string): Locator =>
	page.getByRole("button", { name, exact: true });

/** Die Leiste mit den vier Blasen. */
const needsBar = (page: Page): Locator =>
	page.getByRole("navigation", { name: de.home.needs });

/** Was eine Blase über sich sagt (`aria-description`): Füllstand, Schlaf, Licht. */
const described = async (page: Page, need: Need): Promise<string> =>
	(await needsBar(page)
		.getByRole("button", { name: de.home.need[need], exact: true })
		.getAttribute("aria-description")) ?? "";

/** Die Karte zum Abschied. */
export const farewellCard = (page: Page): Locator =>
	page.getByRole("dialog", { name: de.home.farewell.title });

/** Die Uhrzeit im Spiel, für die Notizen im Tagebuch. */
const stamp = async (page: Page): Promise<string> =>
	new Date(await page.evaluate(() => Date.now())).toISOString();

/** Liest, was der Bildschirm zeigt. */
export async function look(page: Page): Promise<View> {
	const levels = { hunger: FULL, mood: FULL, clean: FULL, sleep: FULL };
	let asleep = false;
	let lightStillOn = false;
	if (await needsBar(page).isVisible()) {
		for (const need of NEEDS) {
			const description = await described(page, need);
			const level = pattern(de.home.level[need]).exec(description)?.[1];
			levels[need] = Number(level ?? FULL);
			if (description.includes(de.home.asleep)) asleep = true;
			if (need === "sleep" && description.includes(de.home.lightStillOn))
				lightStillOn = true;
		}
	}
	return {
		levels,
		asleep,
		lightStillOn,
		egg: await button(page, de.home.egg).isVisible(),
		farewell: await farewellCard(page).isVisible(),
		whining: await button(page, de.home.no).isVisible(),
		medicine: await button(page, de.home.item.medicine).isVisible(),
	};
}

/**
 * Betätigt eine Blase oder einen Gegenstand mit der Tastatur. In der App tut das dasselbe wie
 * Antippen (`docs/design.md`); ein Klick träfe nicht sicher, weil die Bühne die Gegenstände
 * zeichnet und bewegt und der Knopf des Eis nur für Tastatur und Vorlesehilfe da ist. Die
 * festen Knöpfe der Oberfläche (zurück ins Zimmer, Karte zum Abschied, Kopfzeile) liegen
 * still; sie klickt oder drückt der Test direkt, und ein Fehlschlag beendet dort den Lauf.
 */
async function tap(page: Page, name: string): Promise<boolean> {
	const target = button(page, name).first();
	if (!(await target.isVisible())) return false;
	// Verschwindet der Knopf eben (das Ei schlüpft, das Licht geht aus), ist das kein Fehler
	return target.press("Enter", { timeout: 2000 }).then(
		() => true,
		() => false,
	);
}

/** Geht über eine Blase an ihren Ort. */
async function goFor(page: Page, need: Need) {
	await tap(page, de.home.need[need]);
	await page.clock.runFor(800);
}

/** Zurück ins Zimmer, falls man woanders ist. */
async function goHome(page: Page) {
	const back = button(page, de.home.back);
	if (await back.isVisible()) {
		await back.click();
		await page.clock.runFor(800);
	}
}

/** Wartet, bis der Hauptbildschirm da ist; der Spielstand lädt in echter Zeit. */
export async function ready(page: Page) {
	await expect(button(page, de.home.status)).toBeVisible();
}

/**
 * Der Status: Text zur Stufe (etwa „Stufe: Kind, 40 % geschafft“) und alles, was er sonst
 * zeigt (Alter, Gewicht, Erziehung). Lässt keine Spielzeit vergehen.
 */
async function readStatus(page: Page): Promise<{ stage: string; all: string }> {
	await button(page, de.home.status).press("Enter");
	const status = page.locator(STATUS);
	const stage =
		(await status
			.locator(STATUS_STAGES)
			.getAttribute("aria-label", { timeout: 5000 })) ?? "";
	const all = (await status.textContent()) ?? "";
	await page.keyboard.press("Escape");
	return { stage, all };
}

/** Liest die Stufe im Status und merkt sie sich, wenn sie neu ist. */
export async function readStage(page: Page, diary: Diary): Promise<string> {
	const label = (await readStatus(page)).stage;
	const stage =
		pattern(de.status.stagesProgress, true).exec(label)?.[1] ??
		pattern(de.status.stages, true).exec(label)?.[1] ??
		label;
	if (diary.stages.at(-1) !== stage) diary.stages.push(stage);
	return stage;
}

/**
 * Was sich beim Neuladen nicht ändern darf: der ganze Status, Sattheit und Laune. Die Uhr
 * steht dabei still, beide Male gilt dieselbe Spielzeit. Sauberkeit und Kraft nicht: Ein
 * wartendes Häufchen erscheint beim Öffnen, und Neuladen ist Öffnen.
 */
export async function snapshot(page: Page): Promise<string> {
	const levels: string[] = [];
	for (const need of ["hunger", "mood"] as const)
		levels.push(await described(page, need));
	const status = await readStatus(page);
	return [status.stage, status.all, ...levels].join(" | ");
}

/** Notiert, was nach der Pflege fehlt. */
async function checkCare(page: Page, diary: Diary) {
	const { levels, medicine } = await look(page);
	const when = await stamp(page);
	for (const need of ["hunger", "mood", "clean"] as const)
		if (levels[need] < CARED)
			diary.shortfalls.push(`${when}: ${need} ${levels[need]} von ${FULL}`);
	if (medicine) diary.shortfalls.push(`${when}: noch krank`);
}

/**
 * Wiederholt einen Handgriff, bis die Blase voll ist oder sich nichts mehr tut.
 * `wait`: so lange dauert ein Handgriff samt Reaktion.
 */
async function fill(
	page: Page,
	diary: Diary,
	need: Need,
	item: string,
	wait: number,
	most: number,
) {
	for (let tries = 0; tries < most; tries++) {
		if ((await look(page)).levels[need] >= FULL) return;
		if (!(await button(page, item).first().isVisible())) return;
		await tap(page, item);
		await pass(page, diary, wait);
	}
}

export interface VisitOptions {
	/** Letzter Besuch des Tages: Mochipo ins Bett bringen. */
	readonly bedtime?: boolean;
	/** Nur nachsehen, nichts pflegen (vernachlässigtes Leben). */
	readonly idle?: boolean;
}

/**
 * Ein Besuch: Spiel öffnen, die Begrüßung oder einen Moment abwarten, dann pflegen, was
 * nötig ist. Gibt zurück, was danach zu sehen ist.
 */
export async function visit(
	page: Page,
	diary: Diary,
	options: VisitOptions = {},
): Promise<View> {
	diary.visits++;
	await page.goto("/");
	await ready(page);
	// Begrüßung, Schlüpfen, Entwicklung oder Abschied spielen beim Öffnen; eine Entwicklung
	// dauert samt Freude rund 12 Sekunden
	await pass(page, diary, 14_000);
	const seen = await look(page);
	if (options.idle) {
		// Der Abschied spielt erst, wenn seine Bilder geladen sind (echte Zeit)
		await until(page, diary, async () => (await look(page)).farewell, 3000);
		return look(page);
	}
	if (seen.farewell) return seen;

	if (seen.egg) {
		// Antippen hilft beim Schlüpfen
		for (let taps = 0; taps < 12 && (await look(page)).egg; taps++) {
			await tap(page, de.home.egg);
			await page.clock.runFor(500);
		}
		// Das Schlüpfen beginnt erst, wenn die Bilder des Babys geladen sind (echte Zeit)
		await until(page, diary, async () => !(await look(page)).egg, 20_000);
		await pass(page, diary, 8000);
		return look(page);
	}

	if (seen.asleep) {
		// Im Schlaf: Licht aus, Häufchen leise wegmachen
		if (seen.lightStillOn) {
			await goHome(page);
			await tap(page, de.home.item.lampOn);
			await pass(page, diary, 1500);
		}
		await cleanPoops(page, diary);
		return look(page);
	}

	if (seen.whining) {
		// Quengeln: Nein sagen mit dem ✕ neben der Quengelblase. Verweigert Mochipo
		// Medizin, Waschen oder Licht aus, ist auch der zweite Versuch ein Nein
		await tap(page, de.home.no);
		await pass(page, diary, 2000);
	}
	for (let doses = 0; doses < 3 && (await look(page)).medicine; doses++) {
		await tap(page, de.home.item.medicine);
		await pass(page, diary, 5000);
	}

	if ((await look(page)).levels.hunger < FULL) {
		await goFor(page, "hunger");
		await fill(page, diary, "hunger", de.home.item.meal, 5000, 6);
	}
	if ((await look(page)).levels.mood < FULL) {
		// Ballspielen: jeder Treffer ein wenig Laune
		await goFor(page, "mood");
		await fill(page, diary, "mood", de.home.item.ball, 2500, 24);
	}
	// Zuletzt aufräumen, denn Spielen macht Flecken. Danach noch kurz dableiben: Das
	// Häufchen nach dem Essen kommt zwei Minuten später, und man macht es auch noch weg
	await tidy(page, diary);
	await page.clock.fastForward(2.5 * MINUTE);
	await pass(page, diary, 2000);
	await tidy(page, diary);
	await goHome(page);
	await checkCare(page, diary);

	if (options.bedtime) {
		// Ins Bett bringen: Beim letzten Besuch ist es für jede Stufe Zubettgehzeit
		await tap(page, de.home.item.lampOn);
		await pass(page, diary, 3000);
		if (!(await button(page, de.home.item.lampOff).isVisible()))
			diary.shortfalls.push(`${await stamp(page)}: Licht nicht aus`);
	}
	return look(page);
}

/** Erst die Häufchen im Zimmer (dorthin führt die Blase zuerst), dann die Flecken im Bad. */
async function tidy(page: Page, diary: Diary) {
	if ((await look(page)).levels.clean < FULL) {
		await goFor(page, "clean");
		await cleanPoops(page, diary);
	}
	if ((await look(page)).levels.clean < FULL) {
		await goFor(page, "clean");
		await fill(page, diary, "clean", de.home.item.sponge, 2500, 6);
	}
}

/**
 * Macht alle Häufchen weg, die im Zimmer liegen. Gedrückt wird direkt statt über `tap`: Ein
 * Häufchen, das da ist und sich nicht drücken lässt, beendet den Lauf.
 */
async function cleanPoops(page: Page, diary: Diary) {
	for (let tries = 0; tries < 6; tries++) {
		const poop = button(page, de.home.poop);
		if ((await poop.count()) === 0) return;
		await poop.first().press("Enter");
		await pass(page, diary, 2500);
	}
}

/**
 * Schließt das Spiel wie ein Handy: erst wegsehen (die Seite wird unsichtbar, das Spiel merkt
 * sich die Zeit in `pet.seen` und speichert), dann geht die Seite, und die Uhr springt bis
 * `next`.
 *
 * `hard`: hart geschlossen, ohne Wegsehen – wie wer die App oder den Browser ganz beendet.
 * Dann zählt, was das Spiel während des Besuchs schon gespeichert hat.
 */
export async function leave(page: Page, next: number, hard = false) {
	if (hard) {
		await page.waitForTimeout(150);
		await page.goto("about:blank");
		await page.clock.setSystemTime(next);
		return;
	}
	const now = await page.evaluate(() => {
		Object.defineProperty(document, "visibilityState", {
			configurable: true,
			get: () => "hidden",
		});
		Object.defineProperty(document, "hidden", {
			configurable: true,
			get: () => true,
		});
		document.dispatchEvent(new Event("visibilitychange"));
		return Date.now();
	});
	// Gespeichert wird in echter Zeit: warten, bis `seen` im Speicher steht
	const end = Date.now() + 5000;
	while (Date.now() < end && (await seenAt(page)) !== now)
		await page.waitForTimeout(50);
	await page.goto("about:blank");
	await page.clock.setSystemTime(next);
}

/**
 * Das zuletzt gezeigte kleine Ereignis (Vogel, Schmetterling, Traum …) auf diesem Gerät. Den
 * Schlüssel legt `src/ui/game/EventField.tsx` fest (`LAST_KEY`).
 */
export const lastEvent = (page: Page): Promise<string | null> =>
	page.evaluate(() => localStorage.getItem("mochipo-letztes-ereignis"));

/** Wann das Spiel zuletzt gesehen wurde, laut Speicher (`pet.seen.at`); liest nur. */
function seenAt(page: Page): Promise<number | undefined> {
	return page.evaluate(
		(name) =>
			new Promise<number | undefined>((done) => {
				const open = indexedDB.open(name);
				open.onerror = () => done(undefined);
				open.onsuccess = () => {
					const db = open.result;
					if (!db.objectStoreNames.contains("pet")) {
						db.close();
						done(undefined);
						return;
					}
					const all = db.transaction("pet").objectStore("pet").getAll();
					all.onsuccess = () => {
						db.close();
						const pets = all.result as { seen?: { at?: number } }[];
						done(pets.at(-1)?.seen?.at);
					};
					all.onerror = () => {
						db.close();
						done(undefined);
					};
				};
			}),
		DB_NAME,
	);
}
