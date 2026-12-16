import { useEffect, useRef } from "preact/hooks";
import { t } from "../i18n";
import { plainLook } from "../scene/looks";
import { Scene } from "../scene/Scene";
import { ROOT, SCREENS, type ScreenProps } from "./nav";
import { VIEWS } from "./screens";
import { Home } from "./screens/Home";

/**
 * App-Shell (M2.1): Die Szene (`src/scene/`, M2.3) füllt die ganze Fläche, auf dem Handy
 * wie auf dem Desktop. Darüber liegt der Hauptbildschirm mit der Bedienung in einer
 * mittleren Spalte (docs/design.md, „Layout auf dem Desktop und im Querformat“). Die Szene
 * bleibt unter jedem Screen stehen: Ein Wechsel lädt nichts nach.
 *
 * Ein Screen mit der Darstellung `full` tritt an die Stelle des Hauptbildschirms und füllt
 * die ganze Fläche; ein `overlay` legt sich als Karte darüber (`SCREENS` in nav.ts).
 * Alle sichtbaren Texte kommen über t() aus src/i18n.
 */
/**
 * Platzhalter bis M2.4: Noch läuft kein Spiel, die Szene zeigt ein zufriedenes Mochipo
 * zum Antippen und Ziehen. Ab M2.4 kommt hier `viewOf(state, pet)` aus dem Kern an.
 * Stumm, bis es den Ton-Schalter gibt (M2.10); zu hören ist der Klang in der Werkbank.
 */
const DEMO = plainLook("adult-balanced");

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
			<Scene backdrop="room" look={DEMO} label={t("scene.label")} />
			{(atHome || SCREENS[id].look === "overlay") && (
				<Home nav={nav} inert={!atHome} />
			)}
			{!atHome && <View key={id} nav={nav} />}
		</main>
	);
}
