import type { ComponentChildren } from "preact";
import { t } from "../../i18n";
import { type Nav, SCREENS, type Screen } from "../nav";
import { TITLES } from "./titles";

/**
 * Rahmen für alle Screens außer dem Hauptbildschirm (M2.1): Überschrift und der Weg hinaus.
 * Ein Ort hat oben den Weg zurück, ein Moment endet unten mit „Weiter“.
 * Ohne Inhalt zeigt der Rahmen den Hinweis, dass hier noch gebaut wird.
 */
export function ScreenFrame(props: {
	id: Screen;
	nav: Nav;
	children?: ComponentChildren;
}) {
	const { id, nav } = props;
	const kind = SCREENS[id];

	return (
		<section class="screen" data-kind={kind}>
			<header class="screen-head">
				{kind === "place" && (
					<button
						type="button"
						class="round"
						aria-label={t("nav.back")}
						onClick={nav.home}
					>
						<BackIcon />
					</button>
				)}
				{/* Den Fokus setzt die Shell (App.tsx) nach jedem Wechsel */}
				<h1 tabIndex={-1}>{TITLES[id]()}</h1>
			</header>
			<div class="screen-body">
				{props.children ?? <p class="draft">{t("shell.draft")}</p>}
			</div>
			{kind === "moment" && (
				<button type="button" class="pill" onClick={nav.home}>
					{t("nav.done")}
				</button>
			)}
		</section>
	);
}

function BackIcon() {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true">
			<path
				d="M14.5 5 7.5 12l7 7"
				fill="none"
				stroke="currentColor"
				stroke-width="2.8"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
		</svg>
	);
}
