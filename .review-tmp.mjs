import { chromium, webkit } from "@playwright/test";

const OUT = "/private/tmp/claude-1801508213/s/529505390410/scratchpad/review2";
const BASE = "http://localhost:5198";
const SIZES = [
	[384, 824],
	[824, 384],
	[1440, 900],
];
const OVERLAYS = ["Status", "Bisherige Gefährten", "Einstellungen"];
const FULL_PLACE = ["Blüten fangen"];
const MOMENTS = ["Schlüpfen", "Entwicklung", "Abschied"];

const findings = [];
const info = [];
const note = (ctx, msg) => findings.push(`${ctx}: ${msg}`);

const state = (page) =>
	page.evaluate(() => {
		const a = document.activeElement;
		const home = document.querySelector(".home");
		const dialog = document.querySelector('[role="dialog"]');
		const r = (el) => {
			if (!el) return null;
			const b = el.getBoundingClientRect();
			return [b.x, b.y, b.width, b.height].map((n) => Math.round(n * 10) / 10);
		};
		return {
			screen: document.querySelector(".shell")?.getAttribute("data-screen"),
			active: a ? `${a.tagName}${a.id ? `#${a.id}` : ""}|${a.getAttribute("aria-label") ?? a.textContent?.trim().slice(0, 30)}` : null,
			activeInHome: !!a?.closest(".home"),
			activeInDialog: !!a?.closest('[role="dialog"]'),
			home: home ? { inert: home.inert, attr: home.hasAttribute("inert") } : null,
			overlay: r(document.querySelector(".overlay")),
			dialog: dialog
				? {
						rect: r(dialog),
						modal: dialog.getAttribute("aria-modal"),
						labelledby: dialog.getAttribute("aria-labelledby"),
						label: document.getElementById(dialog.getAttribute("aria-labelledby") ?? "")?.textContent,
					}
				: null,
			full: r(document.querySelector('.screen[data-look="full"]')),
			fullLabel: (() => {
				const f = document.querySelector('.screen[data-look="full"]');
				return f ? document.getElementById(f.getAttribute("aria-labelledby") ?? "")?.textContent : null;
			})(),
			h1s: [...document.querySelectorAll("h1")].map((h) => h.textContent),
			back: r(document.querySelector(".screen .round")),
			done: r(document.querySelector(".screen > .pill")),
			url: location.href,
			hist: history.length,
			vw: innerWidth,
			vh: innerHeight,
		};
	});

const settle = (page) => page.waitForTimeout(120);

async function run(engineName, engine) {
	const browser = await engine.launch();
	for (const [w, h] of SIZES) {
		const ctx = `${engineName} ${w}x${h}`;
		const context = await browser.newContext({ viewport: { width: w, height: h } });
		const page = await context.newPage();
		const errors = [];
		page.on("console", (m) => {
			if (m.type() === "error" || m.type() === "warning") errors.push(`${m.type()}: ${m.text()}`);
		});
		page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
		await page.goto(BASE + "/");
		await page.waitForSelector(".home");
		await settle(page);
		const s0 = await state(page);
		if (s0.active && !s0.active.startsWith("BODY")) note(ctx, `Fokus beim Laden nicht auf body: ${s0.active}`);
		if (s0.home?.inert) note(ctx, "Home beim Laden inert");
		const startUrl = s0.url;
		const startHist = s0.hist;

		// Knöpfe auf dem Hauptbildschirm: Größe und Sichtbarkeit
		const btns = await page.evaluate(() =>
			[...document.querySelectorAll(".home button")].map((b) => {
				const r = b.getBoundingClientRect();
				return { t: b.textContent, x: r.x, y: r.y, w: r.width, h: r.height };
			}),
		);
		for (const b of btns) {
			if (b.w < 48 || b.h < 48) note(ctx, `Home-Knopf „${b.t}“ kleiner als 48 px: ${b.w}x${b.h}`);
			if (b.x < 0 || b.y < 0 || b.x + b.w > w || b.y + b.h > h)
				note(ctx, `Home-Knopf „${b.t}“ außerhalb der Fläche: x=${b.x} y=${b.y} w=${b.w} h=${b.h}`);
		}
		info.push(`${ctx}: Home-Knöpfe ${btns.length}, Bereich y ${Math.min(...btns.map((b) => b.y))}..${Math.max(...btns.map((b) => b.y + b.h))}`);
		await page.screenshot({ path: `${OUT}/${engineName}-${w}x${h}-home.png` });

		const open = async (name) => {
			await page.getByRole("button", { name, exact: true }).click();
			await settle(page);
		};
		const expectHome = async (label) => {
			const s = await state(page);
			if (s.screen !== "home") note(ctx, `${label}: nicht zurück auf home (${s.screen})`);
			if (s.overlay || s.dialog || s.full) note(ctx, `${label}: Reste eines Screens im DOM`);
			if (!s.home || s.home.inert || s.home.attr) note(ctx, `${label}: Home fehlt oder noch inert ${JSON.stringify(s.home)}`);
			if (!(s.active?.startsWith("H1") && s.activeInHome)) note(ctx, `${label}: Fokus nicht auf Home-Überschrift (${s.active})`);
			if (s.url !== startUrl) note(ctx, `${label}: Adresse geändert ${s.url}`);
			if (s.hist !== startHist) note(ctx, `${label}: history.length ${startHist} -> ${s.hist}`);
			return s;
		};

		for (const name of OVERLAYS) {
			const c = `${ctx} [${name}]`;
			await open(name);
			const s = await state(page);
			if (!s.dialog) {
				note(c, "kein role=dialog");
				continue;
			}
			if (s.dialog.modal !== "true") note(c, "aria-modal fehlt");
			if (s.dialog.label !== name) note(c, `Dialogname „${s.dialog.label}“`);
			if (!s.home?.inert) note(c, `Home nicht inert ${JSON.stringify(s.home)}`);
			if (!(s.active?.startsWith("H1") && s.activeInDialog)) note(c, `Fokus nicht auf Dialog-Überschrift: ${s.active}`);
			const [dx, dy, dw, dh] = s.dialog.rect;
			if (dx < 0 || dy < 0 || dx + dw > w || dy + dh > h) note(c, `Karte ragt hinaus ${s.dialog.rect}`);
			if (dw > 480.5) note(c, `Karte breiter als 480: ${dw}`);
			if (!s.overlay || s.overlay[2] !== w || s.overlay[3] !== h) note(c, `Overlay deckt nicht die Fläche ${s.overlay}`);
			if (!s.back || s.back[2] < 48 || s.back[3] < 48) note(c, `Zurück-Knopf zu klein ${s.back}`);
			if (name === "Status") {
				info.push(`${c}: Karte ${s.dialog.rect}, Zurück ${s.back}, h1s ${JSON.stringify(s.h1s)}`);
				await page.screenshot({ path: `${OUT}/${engineName}-${w}x${h}-status.png` });
			}
			// Home-Knöpfe hinter dem Overlay: nicht treffbar
			const hit = await page.evaluate(() => {
				const out = [];
				for (const b of document.querySelectorAll(".home button")) {
					const r = b.getBoundingClientRect();
					const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
					if (el && el.closest(".home")) out.push(b.textContent);
				}
				return out;
			});
			if (hit.length) note(c, `Home-Knöpfe hinter dem Overlay treffbar: ${hit}`);

			// Tastatur: Tab von der Überschrift
			await page.keyboard.press("Tab");
			let k = await state(page);
			const tab1 = k.active;
			await page.keyboard.press("Tab");
			k = await state(page);
			const tab2 = k.active;
			if (k.activeInHome) note(c, `Tab führt in den inerten Hauptbildschirm: ${k.active}`);
			await page.keyboard.press("Shift+Tab");
			k = await state(page);
			if (k.activeInHome) note(c, `Shift+Tab führt in den inerten Hauptbildschirm: ${k.active}`);
			if (name === "Status") info.push(`${c}: Tab1 -> ${tab1}; Tab2 -> ${tab2}; Shift+Tab -> ${k.active}`);

			// Escape
			await page.keyboard.press("Escape");
			await settle(page);
			await expectHome(`${name} Escape`);

			// Zurück-Knopf per Klick
			await open(name);
			await page.getByRole("button", { name: "Zurück" }).click();
			await settle(page);
			await expectHome(`${name} Zurück`);

			// Zurück-Knopf per Tastatur (Fokus + Enter), nur einmal je Größe
			if (name === "Status") {
				await open(name);
				await page.getByRole("button", { name: "Zurück" }).focus();
				await page.keyboard.press("Enter");
				await settle(page);
				await expectHome(`${name} Zurück per Enter`);
			}

			// Tipp neben die Karte
			await open(name);
			await page.mouse.click(4, 4);
			await settle(page);
			await expectHome(`${name} Tipp daneben`);

			// Tipp in die Karte schließt nicht
			await open(name);
			const d = (await state(page)).dialog.rect;
			await page.mouse.click(d[0] + d[2] / 2, d[1] + d[3] - 10);
			await settle(page);
			if ((await state(page)).screen === "home") note(c, "Tipp unten in die Karte schließt sie");
			else {
				await page.mouse.click(d[0] + 3, d[1] + d[3] / 2);
				await settle(page);
				if ((await state(page)).screen === "home") note(c, "Tipp an den linken Kartenrand schließt sie");
				else await page.locator('[role="dialog"] h1').click();
			}
			await settle(page);
			let s2 = await state(page);
			if (s2.screen === "home") note(c, "Tipp in die Karte schließt sie");
			else {
				// Ziehen: in der Karte drücken, daneben loslassen
				if (name === "Status") {
					await page.mouse.move(d[0] + d[2] / 2, d[1] + d[3] / 2);
					await page.mouse.down();
					await page.mouse.move(3, 3, { steps: 5 });
					await page.mouse.up();
					await settle(page);
					s2 = await state(page);
					info.push(`${c}: Drücken in der Karte, Loslassen daneben -> Screen ${s2.screen}`);
					if (s2.screen !== "home") {
						// umgekehrt: daneben drücken, in der Karte loslassen
						await page.mouse.move(3, 3);
						await page.mouse.down();
						await page.mouse.move(d[0] + d[2] / 2, d[1] + d[3] / 2, { steps: 5 });
						await page.mouse.up();
						await settle(page);
						s2 = await state(page);
						info.push(`${c}: Drücken daneben, Loslassen in der Karte -> Screen ${s2.screen}`);
					}
				}
				if ((await state(page)).screen !== "home") await page.keyboard.press("Escape");
				await settle(page);
			}

			// Langer Inhalt (nur im Browser eingesetzt): bleibt die Karte in der Fläche, scrollt der Inhalt?
			if (name === "Einstellungen") {
				await open(name);
				const long = await page.evaluate(() => {
					const body = document.querySelector('[role="dialog"] .screen-body');
					for (let i = 0; i < 80; i++) {
						const p = document.createElement("p");
						p.textContent = `Zeile ${i} `.repeat(6);
						body.append(p);
					}
					const card = document.querySelector('[role="dialog"]').getBoundingClientRect();
					return {
						card: [card.x, card.y, card.width, card.height].map(Math.round),
						bodyClient: body.clientHeight,
						bodyScroll: body.scrollHeight,
						vh: innerHeight,
					};
				});
				info.push(`${c}: langer Inhalt -> ${JSON.stringify(long)}`);
				if (long.card[1] < 0 || long.card[1] + long.card[3] > h) note(c, `Karte mit langem Inhalt ragt aus der Fläche: ${JSON.stringify(long)}`);
				await page.screenshot({ path: `${OUT}/${engineName}-${w}x${h}-settings-long.png` });
				await page.keyboard.press("Escape");
				await settle(page);
				await expectHome(`${name} Escape nach langem Inhalt`);
			}
		}

		for (const name of [...FULL_PLACE, ...MOMENTS]) {
			const c = `${ctx} [${name}]`;
			const moment = MOMENTS.includes(name);
			// einmal per Tastatur öffnen
			if (name === "Blüten fangen") {
				await page.getByRole("button", { name, exact: true }).focus();
				await page.keyboard.press("Enter");
				await settle(page);
			} else await open(name);
			const s = await state(page);
			if (!s.full) {
				note(c, "kein Screen mit data-look=full");
				continue;
			}
			if (s.home) note(c, "Hauptbildschirm noch im DOM");
			if (s.dialog || s.overlay) note(c, "Dialog/Overlay bei full");
			if (s.full[0] !== 0 || s.full[1] !== 0 || s.full[2] !== w || s.full[3] !== h) note(c, `füllt nicht die Fläche: ${s.full}`);
			if (s.fullLabel !== name) note(c, `aria-labelledby -> „${s.fullLabel}“`);
			if (!s.active?.startsWith("H1")) note(c, `Fokus nicht auf Überschrift: ${s.active}`);
			if (s.h1s.length !== 1) note(c, `h1-Anzahl ${s.h1s.length}`);
			if (name === "Blüten fangen" || name === "Schlüpfen") await page.screenshot({ path: `${OUT}/${engineName}-${w}x${h}-${moment ? "hatch" : "minigame"}.png` });
			if (moment) {
				if (s.back) note(c, "Moment hat Zurück-Knopf");
				if (!s.done || s.done[2] < 48 || s.done[3] < 48) note(c, `Weiter-Knopf fehlt/zu klein ${s.done}`);
				if (s.done && (s.done[1] + s.done[3] > h || s.done[0] < 0)) note(c, `Weiter-Knopf außerhalb ${s.done}`);
				await page.keyboard.press("Escape");
				await settle(page);
				if ((await state(page)).screen === "home") note(c, "Escape beendet einen Moment");
				else {
					await page.keyboard.press("Tab");
					const k = await state(page);
					if (name === "Schlüpfen") info.push(`${c}: Tab -> ${k.active}, Weiter ${s.done}`);
					await page.getByRole("button", { name: "Weiter" }).click();
					await settle(page);
					await expectHome(`${name} Weiter`);
				}
			} else {
				if (!s.back || s.back[2] < 48 || s.back[3] < 48) note(c, `Zurück-Knopf fehlt/zu klein ${s.back}`);
				info.push(`${c}: full ${s.full}, Zurück ${s.back}`);
				// Tipp irgendwo auf die Fläche schließt nicht
				await page.mouse.click(w - 5, h - 5);
				await settle(page);
				if ((await state(page)).screen === "home") note(c, "Tipp auf die Fläche schließt full-Screen");
				await page.keyboard.press("Escape");
				await settle(page);
				await expectHome(`${name} Escape`);
				await open(name);
				await page.getByRole("button", { name: "Zurück" }).click();
				await settle(page);
				await expectHome(`${name} Zurück`);
				// langer Inhalt
				await open(name);
				const long = await page.evaluate(() => {
					const body = document.querySelector(".screen .screen-body");
					for (let i = 0; i < 80; i++) {
						const p = document.createElement("p");
						p.textContent = `Zeile ${i}`;
						body.append(p);
					}
					const sc = document.querySelector(".screen").getBoundingClientRect();
					return { h: Math.round(sc.height), bodyClient: body.clientHeight, bodyScroll: body.scrollHeight };
				});
				info.push(`${c}: langer Inhalt -> ${JSON.stringify(long)}`);
				await page.keyboard.press("Escape");
				await settle(page);
			}
		}

		// Schneller Wechsel: Öffnen und sofort Escape, mehrfach
		let missed = 0;
		for (let i = 0; i < 5; i++) {
			await page.getByRole("button", { name: "Status", exact: true }).click();
			await page.keyboard.press("Escape");
			await page.waitForTimeout(60);
			if ((await state(page)).screen !== "home") {
				missed++;
				await page.keyboard.press("Escape");
				await page.waitForTimeout(60);
			}
		}
		info.push(`${ctx}: Escape unmittelbar nach dem Klick (ohne Wartezeit) verpasst: ${missed} von 5`);
		await settle(page);
		await expectHome("schneller Wechsel");
		const listeners = await page.evaluate(() => document.querySelectorAll(".home").length);
		if (listeners !== 1) note(ctx, `Anzahl .home = ${listeners}`);

		if (errors.length) note(ctx, `Konsole: ${errors.join(" | ")}`);
		await context.close();

		// Werkbank
		const context2 = await browser.newContext({ viewport: { width: w, height: h } });
		const page2 = await context2.newPage();
		const errors2 = [];
		const failed = [];
		page2.on("console", (m) => {
			if (m.type() === "error" || m.type() === "warning") errors2.push(`${m.type()}: ${m.text()}`);
		});
		page2.on("pageerror", (e) => errors2.push(`pageerror: ${e.message}`));
		page2.on("requestfailed", (r) => failed.push(r.url()));
		page2.on("response", (r) => {
			if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
		});
		await page2.goto(BASE + "/?durchstich");
		await page2.waitForTimeout(2500);
		const spike = await page2.evaluate(() => ({
			shell: !!document.querySelector(".shell"),
			children: document.getElementById("app")?.children.length,
			canvas: document.querySelectorAll("canvas").length,
			buttons: document.querySelectorAll("button").length,
			first: document.getElementById("app")?.firstElementChild?.className,
		}));
		info.push(`${ctx} Werkbank: ${JSON.stringify(spike)}, Konsole ${errors2.length}, fehlgeschlagene Anfragen ${failed.length}`);
		if (errors2.length) note(`${ctx} Werkbank`, `Konsole: ${errors2.join(" | ")}`);
		if (failed.length) note(`${ctx} Werkbank`, `Anfragen: ${failed.join(" | ")}`);
		await page2.screenshot({ path: `${OUT}/${engineName}-${w}x${h}-werkbank.png` });
		await context2.close();
	}
	await browser.close();
}

await run("chromium", chromium);
await run("webkit", webkit);
console.log("--- INFO ---");
for (const i of info) console.log(i);
console.log("--- BEFUNDE ---");
for (const f of findings) console.log(f);
console.log(`Befunde: ${findings.length}`);
