import { t } from "../i18n";

/**
 * App-Shell: dunkler Rahmen, darin die helle Szene im Hochformat.
 * Alle sichtbaren Texte kommen über t() aus src/i18n.
 */
export function App() {
	return (
		<main class="frame">
			<div class="scene" role="img" aria-label={t("scene.label")} />
		</main>
	);
}
