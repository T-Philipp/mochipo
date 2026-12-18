/**
 * Offline und Aktualisierung (M2.9), die Seite der App zum Service Worker (`src/sw/`).
 *
 * - Anmelden nur im gebauten Spiel, nicht beim Entwickeln (`npm run dev`).
 * - Eine neue Version wartet, bis die App unsichtbar ist; dann wird sie aktiv, und die
 *   Seite lädt still neu (Philipp, 2026-12-17, T2). Beim Zurückkommen läuft sie schon.
 *   Neu geladen wird nie vor den Augen des Spielers: Aktiviert ein anderes Fenster die
 *   Version, wartet dieses bis zu seinem eigenen Wegsehen.
 * - Nach einem Wechsel der Figur sagt die App, welche Figur sie braucht; der Worker wirft
 *   die anderen aus dem Speicher (T3).
 * - Meldet der Worker eine Challenge der Firewall, lädt die Seite beim nächsten Wegsehen
 *   neu; den Seitenaufruf holt der Worker dann übers Netz, und der Browser löst sie (M2.17).
 */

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

function reload() {
	if (reloading) return;
	reloading = true;
	location.reload();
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
	// Die Firewall stellt eine Challenge (M2.17): beim nächsten Wegsehen übers Netz neu laden,
	// dann löst der Browser sie, und Bilder kommen wieder an
	navigator.serviceWorker.addEventListener("message", (event) => {
		const data = event.data as { kind?: string } | undefined;
		if (data?.kind !== "challenge") return;
		if (document.visibilityState === "hidden") reload();
		else reloadPending = true;
	});
	navigator.serviceWorker.addEventListener("controllerchange", () => {
		if (!hadController) {
			hadController = true;
			storeLoadedImages();
			return;
		}
		if (document.visibilityState === "hidden") reload();
		else reloadPending = true;
	});
	navigator.serviceWorker
		.register("/sw.js")
		.then((ready) => {
			registration = ready;
			lastCheck = Date.now();
		})
		.catch((error: unknown) => console.error(error));
}

/**
 * Die App ist unsichtbar und der Stand gespeichert: Wartet eine neue Version, wird sie
 * jetzt aktiv (die Seite lädt dann neu); hat schon ein anderes Fenster sie aktiviert,
 * lädt die Seite jetzt neu.
 */
export function whenHidden(): void {
	if (document.visibilityState !== "hidden") return;
	if (reloadPending) {
		reload();
		return;
	}
	registration?.waiting?.postMessage({ kind: "activate" });
}

/** Die App wird wieder sichtbar: ab und zu nach einer neuen Version fragen. */
export function checkForUpdate(): void {
	if (!registration || Date.now() - lastCheck < CHECK_EVERY_MS) return;
	lastCheck = Date.now();
	void registration.update().catch(() => {
		// Offline oder abgefangen: beim nächsten Mal wieder
	});
}

/** Nur diese Figuren bleiben gespeichert (T3). */
export function keepFigures(figures: readonly string[]): void {
	if (!supported()) return;
	navigator.serviceWorker.controller?.postMessage({ kind: "keep", figures });
}
