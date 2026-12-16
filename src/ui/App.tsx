import { useEffect, useRef } from "preact/hooks";
import { t } from "../i18n";
import type { ScreenProps } from "./nav";
import { VIEWS } from "./screens";

/**
 * App-Shell (M2.1): Die Szene füllt die ganze Fläche, auf dem Handy wie auf dem Desktop.
 * Darüber liegt der aktuelle Screen in einer mittleren Spalte, so breit wie ein Handy
 * im Hochformat (docs/design.md, „Layout auf dem Desktop und im Querformat“).
 * Alle sichtbaren Texte kommen über t() aus src/i18n.
 */
export function App({ nav }: ScreenProps) {
	const id = nav.screen.value;
	const View = VIEWS[id];
	const shell = useRef<HTMLElement>(null);
	const loaded = useRef(false);

	// Nach jedem Wechsel landen Vorlesehilfen und Tastatur auf der Überschrift des neuen
	// Screens – auch auf dem Weg zurück zum Hauptbildschirm, aber nicht beim Laden der Seite
	useEffect(() => {
		if (loaded.current) shell.current?.querySelector("h1")?.focus();
		loaded.current = true;
	}, [id]);

	return (
		<main class="shell" data-screen={id} ref={shell}>
			{/* Platzhalter, bis die Szene mit verformten Ebenen da ist (M2.3) */}
			<div class="shell-scene" role="img" aria-label={t("scene.label")} />
			<div class="column">
				<View key={id} nav={nav} />
			</div>
		</main>
	);
}
