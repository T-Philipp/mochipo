import { useEffect, useRef } from "preact/hooks";
import { t } from "../i18n";
import { ROOT, SCREENS, type ScreenProps } from "./nav";
import { VIEWS } from "./screens";
import { Home } from "./screens/Home";

/**
 * App-Shell (M2.1): Die Szene füllt die ganze Fläche, auf dem Handy wie auf dem Desktop.
 * Darüber liegt der Hauptbildschirm mit der Bedienung in einer mittleren Spalte
 * (docs/design.md, „Layout auf dem Desktop und im Querformat“).
 *
 * Ein Screen mit der Darstellung `full` tritt an die Stelle des Hauptbildschirms und füllt
 * die ganze Fläche; ein `overlay` legt sich als Karte darüber (`SCREENS` in nav.ts).
 * Alle sichtbaren Texte kommen über t() aus src/i18n.
 */
export function App({ nav }: ScreenProps) {
	const id = nav.screen.value;
	const View = VIEWS[id];
	const atHome = id === ROOT;
	const shell = useRef<HTMLElement>(null);
	const loaded = useRef(false);

	// Nach jedem Wechsel landen Vorlesehilfen und Tastatur auf der Überschrift des neuen
	// Screens – auch auf dem Weg zurück zum Hauptbildschirm, aber nicht beim Laden der Seite.
	// Unter einem Overlay steht der Hauptbildschirm im Dokument davor: Es gilt die letzte Überschrift
	useEffect(() => {
		if (loaded.current) {
			const headings = shell.current?.querySelectorAll("h1");
			headings?.[headings.length - 1]?.focus();
		}
		loaded.current = true;
	}, [id]);

	return (
		<main class="shell" data-screen={id} ref={shell}>
			{/* Platzhalter, bis die Szene mit verformten Ebenen da ist (M2.3) */}
			<div class="shell-scene" role="img" aria-label={t("scene.label")} />
			{(atHome || SCREENS[id].look === "overlay") && (
				<Home nav={nav} inert={!atHome} />
			)}
			{!atHome && <View key={id} nav={nav} />}
		</main>
	);
}
