/**
 * Installation (M2.9, Philipp 2026-12-17, T4): freiwillig und nur in den Einstellungen.
 * Android und andere Chromium-Browser bieten einen eigenen Dialog an (`beforeinstallprompt`);
 * Safari auf iPhone und iPad nicht – dort zeigt die App den Weg über „Teilen“.
 *
 * Das Ereignis kommt früh, deshalb hört dieses Modul schon beim Start zu (`main.tsx`).
 */
import { signal } from "@preact/signals";

/** Was die Einstellungen anbieten: den Dialog, den Weg auf dem iPhone, oder nichts. */
export type InstallWay = "prompt" | "ios" | "none";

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

/** Safari auf iPhone oder iPad (auch iPad mit Desktop-Kennung). */
function appleMobile(): boolean {
	const agent = navigator.userAgent;
	return (
		/iPhone|iPad|iPod/.test(agent) ||
		(/Macintosh/.test(agent) && navigator.maxTouchPoints > 1)
	);
}

export function listenForInstall(): void {
	installed.value = standalone();
	window.addEventListener("beforeinstallprompt", (event) => {
		// Kein Angebot von selbst: Die Installation steht nur in den Einstellungen (T4)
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
