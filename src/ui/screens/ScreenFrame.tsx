import type { ComponentChildren } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { t } from "../../i18n";
import { type Nav, SCREENS, type Screen } from "../nav";
import { TITLES } from "./titles";

/**
 * Rahmen für alle Screens außer dem Hauptbildschirm (M2.1): Überschrift und der Weg hinaus.
 * Ein Ort hat oben den Weg zurück (auch über Escape), ein Moment endet unten mit „Weiter“.
 * Ohne Inhalt zeigt der Rahmen den Hinweis, dass hier noch gebaut wird.
 *
 * Darstellung laut `SCREENS`: `full` füllt die ganze Fläche, `overlay` ist eine Karte über
 * dem abgedunkelten Hauptbildschirm; ein Tipp daneben schließt sie.
 */
/** So lange nach dem Öffnen schließt ein Tipp neben die Karte noch nicht (Doppeltipp auf den Einstieg). */
const OPEN_GUARD_MS = 400;

export function ScreenFrame(props: {
	id: Screen;
	nav: Nav;
	children?: ComponentChildren;
}) {
	const { id, nav } = props;
	const { kind, look } = SCREENS[id];
	const headingId = `screen-${id}`;

	useEffect(() => {
		if (kind !== "place") return;
		const onKey = (event: KeyboardEvent) => {
			// Hat ein Feld oder eine Liste im Screen Escape schon verbraucht, bleibt der Screen offen
			if (event.key === "Escape" && !event.defaultPrevented) nav.home();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [kind, nav]);

	const openedAt = useRef(performance.now());
	/** Der Finger setzte neben der Karte auf – nicht in ihr, um dann hinauszuziehen. */
	const pressedOutside = useRef(false);

	const content = (
		<>
			<header class="screen-head">
				{/* Den Fokus setzt die Shell (App.tsx) nach jedem Wechsel auf die Überschrift.
				    Sie steht im Dokument vor dem Knopf, damit Tab von dort zu „Zurück“ führt. */}
				<h1 id={headingId} tabIndex={-1}>
					{TITLES[id]()}
				</h1>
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
			</header>
			<div class="screen-body">
				{props.children ?? <p class="draft">{t("shell.draft")}</p>}
			</div>
			{kind === "moment" && (
				<button type="button" class="pill" onClick={nav.home}>
					{t("nav.done")}
				</button>
			)}
		</>
	);

	if (look === "full") {
		return (
			<section
				class="screen"
				data-kind={kind}
				data-look="full"
				aria-labelledby={headingId}
			>
				{content}
			</section>
		);
	}
	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: Ein Tipp neben die Karte schließt sie; für die Tastatur gibt es „Zurück“ und Escape
		// biome-ignore lint/a11y/useKeyWithClickEvents: wie oben
		<div
			class="overlay"
			onPointerDown={(event) => {
				pressedOutside.current =
					event.target === event.currentTarget &&
					performance.now() - openedAt.current > OPEN_GUARD_MS;
			}}
			onClick={(event) => {
				const outside = pressedOutside.current;
				pressedOutside.current = false;
				if (outside && event.target === event.currentTarget) nav.home();
			}}
		>
			<div
				class="screen"
				data-kind={kind}
				data-look="overlay"
				role="dialog"
				aria-modal="true"
				aria-labelledby={headingId}
			>
				{content}
			</div>
		</div>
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
