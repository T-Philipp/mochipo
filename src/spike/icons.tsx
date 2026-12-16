/**
 * Symbole für den UI-Entwurf (M0.6). Schlichte, selbst gezeichnete Formen ohne Schrift;
 * die Beschriftung für Vorlesehilfen trägt der Knopf, nicht das Symbol.
 */
import type { ComponentChildren } from "preact";

function Icon(props: { children: ComponentChildren }) {
	return (
		<svg
			viewBox="0 0 24 24"
			aria-hidden="true"
			fill="currentColor"
			stroke="currentColor"
			stroke-width="1.6"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			{props.children}
		</svg>
	);
}

/** Schale mit Reis: Mahlzeit und Hunger. */
export const IconFood = () => (
	<Icon>
		<path d="M5.5 11.5a6.5 5.5 0 0 1 13 0z" fill="none" />
		<path d="M3 11.5h18a9 8.5 0 0 1-18 0z" />
	</Icon>
);

/** Keks: Snack. */
export const IconSnack = () => (
	<Icon>
		<circle cx="12" cy="12" r="8.5" fill="none" />
		<circle cx="9" cy="9.5" r="1" />
		<circle cx="14.5" cy="8.5" r="1" />
		<circle cx="15" cy="14" r="1" />
		<circle cx="10" cy="15" r="1" />
	</Icon>
);

/** Lachendes Gesicht: Laune und Spielen. (Ein Ball sah dem Schimpfen-Symbol zu ähnlich.) */
export const IconPlay = () => (
	<Icon>
		<circle cx="12" cy="12" r="8.5" fill="none" />
		<circle cx="9" cy="10" r="1.1" />
		<circle cx="15" cy="10" r="1.1" />
		<path d="M8 14.2a4.6 4.6 0 0 0 8 0" fill="none" />
	</Icon>
);

/** Tropfen mit Funkeln: Sauberkeit. */
export const IconClean = () => (
	<Icon>
		<path d="M10 3.5c3.6 4.6 5.5 7.6 5.5 10.3a5.5 5.5 0 0 1-11 0c0-2.7 1.9-5.7 5.5-10.3z" />
		<path d="M19 4.5v4M17 6.5h4" fill="none" />
	</Icon>
);

/** Mond: Schlaf. */
export const IconSleep = () => (
	<Icon>
		<path d="M15.5 3.2a9 9 0 1 0 5.3 12.9 7.2 7.2 0 0 1-5.3-12.9z" />
	</Icon>
);

/** Herz: Status. */
export const IconHeart = () => (
	<Icon>
		<path d="M12 20.5C5.5 15.8 3 12.6 3 9.2A4.7 4.7 0 0 1 12 7a4.7 4.7 0 0 1 9 2.2c0 3.4-2.5 6.6-9 11.3z" />
	</Icon>
);

/** Lautsprecher: Ton an und aus. */
export const IconSound = () => (
	<Icon>
		<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
		<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" fill="none" />
	</Icon>
);

/** Schieberegler: zurück zur Werkbank. */
export const IconBench = () => (
	<Icon>
		<path d="M4 7h16M4 12h16M4 17h16" fill="none" />
		<circle cx="9" cy="7" r="2" />
		<circle cx="15" cy="12" r="2" />
		<circle cx="8" cy="17" r="2" />
	</Icon>
);

/** Fläschchen mit Kreuz: Medizin. */
export const IconMedicine = () => (
	<Icon>
		<path
			d="M9.5 3h5v3.5l2 2.5v10.5a1.5 1.5 0 0 1-1.5 1.5H9a1.5 1.5 0 0 1-1.5-1.5V9l2-2.5z"
			fill="none"
		/>
		<path d="M12 11v6M9 14h6" fill="none" />
	</Icon>
);

/** Durchgestrichener Kreis: Schimpfen („nein“). */
export const IconScold = () => (
	<Icon>
		<circle cx="12" cy="12" r="8.5" fill="none" />
		<path d="M6 18L18 6" fill="none" />
	</Icon>
);

/** Stern: Loben. */
export const IconPraise = () => (
	<Icon>
		<path d="M12 3.2l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.5l6-.7z" />
	</Icon>
);

/** Kreuz: Schließen. */
export const IconClose = () => (
	<Icon>
		<path d="M6 6l12 12M18 6L6 18" fill="none" />
	</Icon>
);

/** Torte: Alter. */
export const IconAge = () => (
	<Icon>
		<path d="M4 20v-7.5a1.5 1.5 0 0 1 1.5-1.5h13a1.5 1.5 0 0 1 1.5 1.5V20z" />
		<path d="M12 11V7.5M12 4.2v.3" fill="none" />
	</Icon>
);

/** Waage: Gewicht. */
export const IconWeight = () => (
	<Icon>
		<path d="M5 20l1.5-11h11L19 20z" fill="none" />
		<path d="M9 9a3 3 0 0 1 6 0M12 13.5l2-2.5" fill="none" />
	</Icon>
);

/** Stehlampe in der Szene. Der Schirm leuchtet, wenn das Licht an ist. */
export const Lamp = () => (
	<svg viewBox="0 0 40 84" aria-hidden="true">
		<circle class="lamp-glow" cx="20" cy="16" r="19" />
		<path
			d="M20 28v48"
			stroke="#8a6f57"
			stroke-width="3"
			stroke-linecap="round"
		/>
		<path
			d="M9 80h22"
			stroke="#8a6f57"
			stroke-width="5"
			stroke-linecap="round"
		/>
		<path
			class="lamp-shade"
			d="M11 5h18l5 23H6z"
			stroke-width="2"
			stroke-linejoin="round"
		/>
	</svg>
);

/** Häufchen in der Szene: ein weicher, pastelliger Klecks. */
export const Poop = () => (
	<svg viewBox="0 0 40 34" aria-hidden="true">
		<path
			d="M7 30a6 6 0 0 1-1-11.5A6 6 0 0 1 13 11a6 6 0 0 1 9.5-4.5A6.5 6.5 0 0 1 30 14a6.5 6.5 0 0 1 4 11.5A5 5 0 0 1 32 30z"
			fill="#c9a888"
			stroke="#8a6f57"
			stroke-width="2.4"
			stroke-linejoin="round"
		/>
		<circle cx="15" cy="16" r="2.6" fill="#f3e3d0" opacity="0.8" />
	</svg>
);

/** Lupe: alle Werte des Kerns. */
export const IconInspect = () => (
	<Icon>
		<circle cx="10.5" cy="10.5" r="6" fill="none" />
		<path d="M15 15l5.5 5.5" fill="none" />
	</Icon>
);

/** Ei in der Szene, solange Mochipo noch nicht geschlüpft ist. */
export const Egg = () => (
	<svg class="game-egg-shape" viewBox="0 0 60 76" aria-hidden="true">
		<path
			d="M30 3C16 3 5 26 5 46a25 25 0 0 0 50 0C55 26 44 3 30 3z"
			fill="#fdf4e6"
			stroke="#1f4266"
			stroke-width="3"
		/>
		<path
			d="M12 44l7-5 6 6 6-6 6 6 6-6 7 5"
			fill="none"
			stroke="#f7a3c0"
			stroke-width="3"
			stroke-linecap="round"
			stroke-linejoin="round"
		/>
		<ellipse cx="21" cy="22" rx="4" ry="7" fill="#fff" opacity="0.8" />
	</svg>
);
