import { t } from "../../i18n";
import { ROOT, SCREENS, type Screen, type ScreenProps } from "../nav";
import { TITLES } from "./titles";

const OTHERS = (Object.keys(SCREENS) as Screen[]).filter((id) => id !== ROOT);

/**
 * Hauptbildschirm. Die Szene liegt dahinter (M2.3), Blasen und Pflege kommen in M2.4.
 * Die Bedienung sitzt in der mittleren Spalte. Liegt ein Overlay darüber, bleibt der
 * Hauptbildschirm sichtbar, ist aber nicht bedienbar (`inert`).
 *
 * Gerüst (M2.1): Bis die echten Einstiege da sind, führt eine Liste zu allen Screens.
 * Sie entfällt Stück für Stück mit M2.4 bis M2.10.
 */
export function Home({
	nav,
	inert = false,
}: ScreenProps & { inert?: boolean }) {
	return (
		<section class="column home" inert={inert}>
			<h1 class="visually-hidden" tabIndex={-1}>
				{TITLES.home()}
			</h1>
			<nav class="draft-menu" aria-label={t("shell.menu")}>
				{OTHERS.map((id) => (
					<button
						type="button"
						class="pill"
						key={id}
						onClick={() => nav.go(id)}
					>
						{TITLES[id]()}
					</button>
				))}
			</nav>
		</section>
	);
}
