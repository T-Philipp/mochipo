/**
 * Service Worker. Klein und selbst geschrieben:
 *
 * - Die App selbst (Seite, Skripte, Stile, Manifest, Icons, Schrift) liegt je Version im
 *   Speicher; damit startet Mochipo offline nach dem ersten Besuch.
 * - Bilder werden erst gespeichert, wenn sie gebraucht werden. Welche Figuren bleiben,
 *   sagt die App (`keep`); ältere Fassungen fliegen raus, sobald eine frische
 *   Beschreibung kommt.
 * - Eine neue Version wartet, bis die App sie aktiviert (`activate`): Das tut sie beim
 *   nächsten Wegsehen und lädt dann still neu.
 *
 * Die Liste der App-Dateien und die Version setzt der Build ein (`vite.config.ts`).
 */
import {
	type FromWorker,
	folderOf,
	isChallenge,
	ownerOf,
	PAGE,
	referencedImages,
	type Strategy,
	staleImages,
	storable,
	strategyFor,
	type ToWorker,
	unusedFigures,
} from "./rules";

declare const self: ServiceWorkerGlobalScope;
declare const __SHELL__: readonly string[];
declare const __VERSION__: string;
declare const __ENTRY__: string;

/** Die App liegt je Version in einem eigenen Speicher; die der anderen Versionen fliegen raus. */
const SHELL_PREFIX = "mochipo-app-";
const SHELL_CACHE = `${SHELL_PREFIX}${__VERSION__}`;
const IMAGE_CACHE = "mochipo-bilder";
/** Merkt sich über einen Neustart des Workers hinweg, dass die Firewall eine Challenge stellt. */
const STATE_CACHE = "mochipo-zustand";
const CHALLENGE_KEY = "/__challenge";
/** Eine Challenge meldet der Worker den Fenstern höchstens so oft (eine Stunde). */
const NOTICE_EVERY_MS = 60 * 60_000;
const SHELL = new Set(__SHELL__);

self.addEventListener("install", (event) => {
	// Erst wenn alles da ist, gilt die Version als installiert; scheitert eine Datei, beim nächsten Mal neu
	event.waitUntil(
		(async () => {
			const cache = await caches.open(SHELL_CACHE);
			for (const path of SHELL) {
				const response = await fetch(path, { cache: "no-cache" });
				await noteChallenge(response);
				const strategy = path === PAGE ? "page" : "shell";
				if (!fits(response, strategy))
					throw new Error(`${path}: ${response.status}`);
				// Die Seite muss zu dieser Version gehören: keine Challenge, kein Deploy dazwischen
				if (
					strategy === "page" &&
					!(await response.clone().text()).includes(__ENTRY__)
				)
					throw new Error("Seite passt nicht zur Version");
				await cache.put(path, response);
			}
		})(),
	);
});

self.addEventListener("activate", (event) => {
	event.waitUntil(
		(async () => {
			for (const name of await caches.keys())
				if (name.startsWith(SHELL_PREFIX) && name !== SHELL_CACHE)
					await caches.delete(name);
			await self.clients.claim();
		})(),
	);
});

self.addEventListener("message", (event) => {
	const message = event.data as ToWorker | undefined;
	// Ohne das Versprechen `saved` fragt eine alte App: Ihr Spiel steht vielleicht nur im
	// Arbeitsspeicher. Dann wartet diese Version, bis Mochipo überall geschlossen ist
	if (message?.kind === "activate" && message.saved === true)
		void self.skipWaiting();
	if (message?.kind === "keep") {
		const source = event.source;
		const id = source && "id" in source ? source.id : "";
		event.waitUntil(keep(id, message.figures));
	}
});

/**
 * Figuren, die die offenen Fenster brauchen, je Fenster. Zwei Fenster (Spiel und
 * Zeitraffer) teilen sich den Speicher der Bilder: Behalten wird, was irgendeins braucht.
 * Endet der Worker zwischendurch, kennt er nur noch das Fenster, das zuletzt meldet.
 */
const wanted = new Map<string, readonly string[]>();

/** Nur die Figuren, die ein offenes Fenster braucht, bleiben gespeichert. */
async function keep(id: string, figures: readonly string[]): Promise<void> {
	wanted.set(id, figures);
	const open = new Set(
		(await self.clients.matchAll()).map((client) => client.id),
	);
	for (const known of wanted.keys()) if (!open.has(known)) wanted.delete(known);
	const cache = await caches.open(IMAGE_CACHE);
	for (const path of unusedFigures(
		await pathsIn(cache),
		[...wanted.values()].flat(),
	))
		await cache.delete(path);
}

self.addEventListener("fetch", (event) => {
	const request = event.request;
	if (request.method !== "GET") return;
	const url = new URL(request.url);
	if (url.origin !== self.location.origin) return;
	const strategy = strategyFor(
		url.pathname,
		request.mode === "navigate",
		SHELL,
	);
	if (strategy === "pass") return;
	event.respondWith(answer(request, url.pathname, strategy));
});

/**
 * Eine Challenge gesehen: merken und den offenen Fenstern Bescheid sagen. Gemeldet wird jede,
 * aber höchstens einmal je `NOTICE_EVERY_MS`: Kommt nur bei Bildern eine Challenge, während
 * die Seite durchkommt, lädt die App sonst bei jedem Wegsehen vergeblich neu.
 */
async function noteChallenge(response: Response): Promise<void> {
	if (!challenged(response)) return;
	const state = await caches.open(STATE_CACHE);
	const before = Number(await (await state.match(CHALLENGE_KEY))?.text());
	const now = Date.now();
	if (Number.isFinite(before) && before > 0 && now - before < NOTICE_EVERY_MS)
		return;
	await state.put(CHALLENGE_KEY, new Response(String(now)));
	for (const client of await self.clients.matchAll({
		includeUncontrolled: true,
	}))
		client.postMessage({ kind: "challenge" } satisfies FromWorker);
}

/**
 * Steht eine Challenge an, kommt die Seite übers Netz: Dann zeigt der Browser sie und löst
 * sie. Ist die Seite übers Netz wieder echt, ist die Challenge vorbei. Jede andere Antwort
 * (Störung, Sperre) und offline: die gespeicherte Seite.
 */
async function pageAfterChallenge(
	request: Request,
): Promise<Response | undefined> {
	const state = await caches.open(STATE_CACHE);
	if (!(await state.match(CHALLENGE_KEY))) return undefined;
	try {
		const response = await fetch(request);
		if (fits(response, "page")) {
			await state.delete(CHALLENGE_KEY);
			return response;
		}
		if (challenged(response)) return response;
		return undefined;
	} catch {
		return undefined;
	}
}

async function answer(
	request: Request,
	path: string,
	strategy: Strategy,
): Promise<Response> {
	if (strategy === "page") {
		const fresh = await pageAfterChallenge(request);
		if (fresh) return fresh;
	}
	if (strategy === "page" || strategy === "shell") {
		const cached = await caches.match(strategy === "page" ? PAGE : path, {
			cacheName: SHELL_CACHE,
		});
		return cached ?? fetch(request);
	}
	const cache = await caches.open(IMAGE_CACHE);
	if (strategy === "image") {
		const cached = await cache.match(path);
		if (cached) return cached;
		const response = await fetch(request);
		if (fits(response, strategy)) await cache.put(path, response.clone());
		else await noteChallenge(response);
		return response;
	}
	// Beschreibung: frisch übers Netz, damit neue Bilder ankommen; offline oder abgefangen die gespeicherte
	try {
		const response = await fetch(request, { cache: "no-cache" });
		if (fits(response, strategy)) {
			await cache.put(path, response.clone());
			await prune(cache, path, response.clone());
			return response;
		}
		await noteChallenge(response);
		return (await cache.match(path)) ?? response;
	} catch (error) {
		const cached = await cache.match(path);
		if (cached) return cached;
		throw error;
	}
}

const fits = (response: Response, strategy: Strategy) =>
	storable(
		response.status,
		response.redirected,
		response.headers.get("content-type"),
		strategy,
	);

const challenged = (response: Response) =>
	isChallenge(response.status, response.headers.get("x-vercel-mitigated"));

/** Die Pfade aller Antworten in einem Speicher. */
const pathsIn = async (cache: Cache): Promise<string[]> =>
	(await cache.keys()).map((request) => new URL(request.url).pathname);

/** Ältere Fassungen im Ordner der Beschreibung entfernen. */
async function prune(cache: Cache, path: string, response: Response) {
	try {
		const referenced = referencedImages(await response.json());
		for (const stale of staleImages(
			await pathsIn(cache),
			folderOf(path),
			referenced,
			ownerOf(path),
		))
			await cache.delete(stale);
	} catch (error) {
		console.error(error);
	}
}
