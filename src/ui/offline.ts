/**
 * Offline und Aktualisierung, die Seite der App zum Service Worker (`src/sw/`).
 *
 * - Anmelden nur im gebauten Spiel, nicht beim Entwickeln (`npm run dev`).
 * - Eine neue Version wartet, bis die App unsichtbar ist; dann wird sie aktiv, und die
 *   Seite lädt still neu. Beim Zurückkommen läuft sie schon. Neu geladen wird nie vor den
 *   Augen des Spielers: Aktiviert ein anderes Fenster die Version, wartet dieses bis zu
 *   seinem eigenen Wegsehen.
 * - Steht das Spiel nur im Arbeitsspeicher, weil das Speichern nicht klappt, lädt nichts neu.
 * - Nach einem Wechsel der Figur sagt die App, welche Figur sie braucht; der Worker wirft
 *   die anderen aus dem Speicher.
 * - Meldet der Worker eine Challenge der Firewall, lädt die Seite beim nächsten Wegsehen
 *   neu; den Seitenaufruf holt der Worker dann übers Netz, und der Browser löst sie.
 *
 * Die Nachrichten sind in `src/sw/rules.ts` beschrieben; von dort kommen nur Typen.
 */
import type { FromWorker, ToWorker } from "../sw/rules";

let registration: ServiceWorkerRegistration | undefined;
/** Zuletzt nach einer neuen Version gefragt (ms). */
let lastCheck = 0;
/** So oft fragt die App beim Zurückkommen höchstens nach einer neuen Version (Platzhalter). */
const CHECK_EVERY_MS = 30 * 60_000;

const supported = () =>
	import.meta.env.PROD && "serviceWorker" in navigator && isSecureContext;

/** Ein neuer Worker hat übernommen, während die Seite sichtbar war: neu laden beim Wegsehen. */
let reloadPending = false;
let reloading = false;

/** Darf gerade neu geladen werden? Nicht, solange das Spiel nur im Arbeitsspeicher steht. */
let allowed: () => boolean = () => true;

/** Vor jedem stillen Neuladen wird gefragt; sonst wartet es bis zum nächsten Wegsehen. */
export function reloadOnlyIf(check: () => boolean): void {
	allowed = check;
}

function reload() {
	if (reloading) return;
	if (!allowed()) {
		reloadPending = true;
		return;
	}
	reloading = true;
	location.reload();
}

/** Neu laden, wenn die Seite unsichtbar ist; sonst beim nächsten Wegsehen. */
function reloadWhenHidden() {
	if (document.visibilityState === "hidden") reload();
	else reloadPending = true;
}

function post(worker: ServiceWorker | null | undefined, message: ToWorker) {
	worker?.postMessage(message);
}

/**
 * Beim allerersten Besuch lädt die Seite ihre Bilder, bevor der Worker übernimmt. Was
 * davon unter `/figuren/` liegt, wird noch einmal abgerufen, jetzt durch den Worker: So
 * liegt es offline bereit. Es kommt meist aus dem Zwischenspeicher des Browsers.
 */
function storeLoadedImages() {
	const images = performance
		.getEntriesByType("resource")
		.map((entry) => new URL(entry.name))
		.filter(
			(url) =>
				url.origin === location.origin && url.pathname.startsWith("/figuren/"),
		);
	for (const url of new Set(images.map((url) => url.href)))
		void fetch(url).catch(() => {
			// Offline oder abgefangen: Dann kommt es beim nächsten Mal
		});
}

/** Meldet den Service Worker an. Wechselt später der Worker, lädt die Seite still neu. */
export function registerWorker(): void {
	if (!supported()) return;
	// Beim allerersten Besuch übernimmt der Worker die Seite, ohne dass sich etwas ändert
	let hadController = Boolean(navigator.serviceWorker.controller);
	// Die Firewall stellt eine Challenge: beim nächsten Wegsehen übers Netz neu laden, dann
	// löst der Browser sie, und Bilder kommen wieder an
	navigator.serviceWorker.addEventListener("message", (event) => {
		const data = event.data as Partial<FromWorker> | undefined;
		if (data?.kind === "challenge") reloadWhenHidden();
	});
	navigator.serviceWorker.addEventListener("controllerchange", () => {
		if (!hadController) {
			hadController = true;
			storeLoadedImages();
			return;
		}
		reloadWhenHidden();
	});
	navigator.serviceWorker
		.register("/sw.js")
		.then((ready) => {
			registration = ready;
			lastCheck = Date.now();
		})
		.catch(console.error);
}

/**
 * Die App ist unsichtbar und der Stand gespeichert: Wartet eine neue Version, wird sie
 * jetzt aktiv (die Seite lädt dann neu); hat schon ein anderes Fenster sie aktiviert,
 * lädt die Seite jetzt neu.
 */
export function whenHidden(): void {
	if (document.visibilityState !== "hidden" || !allowed()) return;
	if (reloadPending) {
		reload();
		return;
	}
	post(registration?.waiting, { kind: "activate", saved: true });
}

/** Die App wird wieder sichtbar: ab und zu nach einer neuen Version fragen. */
export function checkForUpdate(): void {
	if (!registration || Date.now() - lastCheck < CHECK_EVERY_MS) return;
	lastCheck = Date.now();
	void registration.update().catch(() => {
		// Offline oder abgefangen: beim nächsten Mal wieder
	});
}

/** Nur diese Figuren bleiben gespeichert. */
export function keepFigures(figures: readonly string[]): void {
	if (!supported()) return;
	post(navigator.serviceWorker.controller, { kind: "keep", figures });
}
