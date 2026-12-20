/**
 * Installation (M2.9, Philipp 2026-12-17, T4): freiwillig, dauerhaft nur in den Einstellungen.
 * Dazu ein einmaliger Hinweis auf dem Hauptbildschirm (Philipp 2026-12-20, CO): `hintFor`,
 * die Karte dazu in `game/InstallHint.tsx`.
 * Android und andere Chromium-Browser bieten einen eigenen Dialog an (`beforeinstallprompt`);
 * Safari auf iPhone und iPad nicht – dort zeigt die App den Weg über „Teilen“.
 *
 * Das Ereignis kommt früh, deshalb hört dieses Modul schon beim Start zu (`main.tsx`).
 */
import { signal } from "@preact/signals";

/** Was die Einstellungen anbieten: den Dialog, den Weg auf dem iPhone, oder nichts. */
export type InstallWay = "prompt" | "ios" | "none";

/** Der einmalige Hinweis: mit dem Dialog des Systems, mit dem Weg auf dem iPhone, oder keiner. */
export type InstallHint = "prompt" | "ios" | undefined;

interface InstallPromptEvent extends Event {
	prompt(): Promise<void>;
	readonly userChoice: Promise<{ readonly outcome: "accepted" | "dismissed" }>;
}

const deferred = signal<InstallPromptEvent | undefined>(undefined);
const installed = signal(false);

/** Läuft die App schon als installierte App? */
function standalone(): boolean {
	return (
		matchMedia("(display-mode: standalone)").matches ||
		(navigator as { standalone?: boolean }).standalone === true
	);
}

/** iPhone oder iPad (auch iPad mit Desktop-Kennung), gleich in welchem Browser: Alle laufen dort auf Safaris Unterbau. */
function appleMobile(): boolean {
	const agent = navigator.userAgent;
	return (
		/iPhone|iPad|iPod/.test(agent) ||
		(/Macintosh/.test(agent) && navigator.maxTouchPoints > 1)
	);
}

/** Android: Dort bieten Chrome und seine Verwandten den Dialog an, und die App teilt den Speicher mit dem Browser. */
function android(): boolean {
	return /Android/.test(navigator.userAgent);
}

/**
 * Wer den einmaligen Hinweis bekommt (CO). Auf iPhone und iPad, in jedem Browser, nur solange
 * das Ei noch daliegt: Safari löscht im Tab den Spielstand nach sieben Tagen ohne Besuch
 * (für andere Browser dort nicht belegt, die Karte sagt deshalb „kann“), die App auf
 * dem Home-Bildschirm hat aber einen eigenen Speicher – wer später installiert, beginnt
 * dort neu. Auf Android, sobald der Browser seinen Dialog anbietet, auch mitten im Leben:
 * Dort zieht der Spielstand mit, die App ist nur das angenehmere Spielen. Am Desktop nie.
 */
export function hintFor(
	way: InstallWay,
	onAndroid: boolean,
	egg: boolean,
): InstallHint {
	if (way === "ios") return egg ? "ios" : undefined;
	if (way === "prompt") return onAndroid ? "prompt" : undefined;
	return undefined;
}

/**
 * Was mit einer offenen Karte geschieht, wenn sich die Lage ändert (`fitting`: was jetzt
 * passt). Bietet der Browser den Dialog nicht mehr an, ist er anderswo benutzt oder die App
 * installiert: beantwortet. Ist auf dem iPhone das Ei geschlüpft, tritt die Karte nur ab und
 * kommt beim nächsten Ei wieder – wer jetzt installierte, begänne in der App neu.
 */
export function fateOf(
	open: InstallHint,
	fitting: InstallHint,
): "stays" | "answered" | "later" {
	if (open === undefined || open === fitting) return "stays";
	return open === "prompt" ? "answered" : "later";
}

/** Welcher Hinweis gerade passt; `egg`: Es ist noch das Ei zu sehen. */
export function installHint(egg: boolean): InstallHint {
	return hintFor(installWay(), android(), egg);
}

export function listenForInstall(): void {
	installed.value = standalone();
	window.addEventListener("beforeinstallprompt", (event) => {
		// Kein Angebot des Browsers von selbst: Das Spiel bietet es an (T4, CO)
		event.preventDefault();
		deferred.value = event as InstallPromptEvent;
	});
	window.addEventListener("appinstalled", () => {
		installed.value = true;
		deferred.value = undefined;
	});
}

/** Welcher Weg gerade möglich ist. */
export function installWay(): InstallWay {
	if (installed.value) return "none";
	if (deferred.value) return "prompt";
	return appleMobile() ? "ios" : "none";
}

/** Öffnet den Dialog des Systems. */
export async function install(): Promise<void> {
	const event = deferred.value;
	if (!event) return;
	deferred.value = undefined;
	await event.prompt();
	if ((await event.userChoice).outcome === "accepted") installed.value = true;
}
