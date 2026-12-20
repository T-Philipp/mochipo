import { fmt, t } from "../../i18n";
import {
	IconCompanions,
	IconHeart,
	IconHome,
	IconSettings,
	IconSuitcase,
} from "../icons";
import type { Nav } from "../nav";
import { TITLES } from "../screens/titles";

/**
 * Leiste oben auf dem Hauptbildschirm: an einem Ort der Weg zurück ins Zimmer, das Herz für den
 * Status, im Urlaubs-Modus der Koffer, rechts Album und Einstellungen.
 */
export function HomeTop(props: {
	nav: Nav;
	/** Man ist an einem Ort, nicht im Zimmer: Der Knopf zurück erscheint. */
	away: boolean;
	/** Der Status ist aufgeklappt. */
	statusOpen: boolean;
	/** Restliche Tage im Urlaubs-Modus; `null` außerhalb davon. */
	daysLeft: number | null;
	onHome: () => void;
}) {
	const { nav, daysLeft } = props;
	return (
		<div class="home-top">
			{props.away && (
				<button
					type="button"
					class="round"
					data-tone="mint"
					aria-label={t("home.back")}
					onClick={props.onHome}
				>
					<IconHome />
				</button>
			)}
			{/* Das Herz klappt den Status auf und wieder zu */}
			<button
				type="button"
				class="round"
				data-tone="pink"
				aria-label={t("home.status")}
				aria-expanded={props.statusOpen}
				onClick={() =>
					nav.screen.value === "status" ? nav.home() : nav.go("status")
				}
			>
				<IconHeart />
			</button>
			{/* Im Urlaubs-Modus: Koffer mit den restlichen Tagen; führt zu den Einstellungen */}
			{daysLeft !== null && (
				<button
					type="button"
					class="round vacation-badge"
					data-tone="cyan"
					aria-label={t("home.vacation", { count: daysLeft })}
					onClick={() => nav.go("settings")}
				>
					<IconSuitcase />
					<span class="vacation-days">{fmt.number(daysLeft)}</span>
				</button>
			)}
			<span class="home-gap" />
			<button
				type="button"
				class="round"
				data-tone="yellow"
				aria-label={TITLES.companions()}
				onClick={() => nav.go("companions")}
			>
				<IconCompanions />
			</button>
			<button
				type="button"
				class="round"
				data-tone="lilac"
				aria-label={TITLES.settings()}
				onClick={() => nav.go("settings")}
			>
				<IconSettings />
			</button>
		</div>
	);
}
