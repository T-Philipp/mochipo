/**
 * Ränder des Bildschirms. Bis unter Status- und Navigationsleiste (`viewport-fit=cover`) reicht
 * das Spiel nur auf iPhone und iPad: Safari meldet dort die Ränder (`env(safe-area-inset-*)`), und
 * ohne `cover` bliebe um die Szene ein Rand in der Farbe der Seite. Auf Android meldet nicht jeder
 * Browser die Ränder, zeichnet mit `cover` aber trotzdem unter die Leisten; Knöpfe und Blasen
 * lägen darunter. Ohne `cover` hält der Browser die Leisten selbst frei.
 */
import { appleMobile } from "./install";

/** Lässt das Spiel auf iPhone und iPad bis unter die Leisten reichen. Einmal beim Start. */
export function fitEdges(): void {
	if (!appleMobile()) return;
	const viewport = document.querySelector('meta[name="viewport"]');
	const content = viewport?.getAttribute("content");
	if (viewport && content && !content.includes("viewport-fit"))
		viewport.setAttribute("content", `${content}, viewport-fit=cover`);
}
