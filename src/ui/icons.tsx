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

/** Haus: zurück ins Zimmer (M2.4). */
export const IconHome = () => (
	<Icon>
		<path d="M3.5 11.5L12 4l8.5 7.5" fill="none" />
		<path d="M6 10v9.5h4.5v-5h3v5H18V10" fill="none" />
	</Icon>
);

/** Zahnrad: Einstellungen (M2.4). */
export const IconSettings = () => (
	<Icon>
		<circle cx="12" cy="12" r="3" fill="none" />
		<path
			d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M5.5 18.5l1.9-1.9M16.6 7.4l1.9-1.9"
			fill="none"
		/>
		<circle cx="12" cy="12" r="6.4" fill="none" />
	</Icon>
);

/** Stern: bisherige Gefährten (M2.4). */
export const IconCompanions = () => (
	<Icon>
		<path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" />
	</Icon>
);

/*
 * Gegenstände in der Szene (M2.4): farbig, ohne Schrift. Platzhalter, bis Requisiten in
 * M3.7 gestaltet werden.
 */

/** Schale mit Reis: Mahlzeit. */
export const Meal = () => (
	<svg viewBox="0 0 60 44" aria-hidden="true">
		<ellipse
			cx="30"
			cy="17"
			rx="21"
			ry="11"
			fill="#fffaf2"
			stroke="#8a6f57"
			stroke-width="2.4"
		/>
		<circle cx="22" cy="13" r="2" fill="#f3e3d0" />
		<circle cx="33" cy="11" r="2" fill="#f3e3d0" />
		<circle cx="38" cy="17" r="1.6" fill="#7fc08a" />
		<path
			d="M5 20h50a25 20 0 0 1-50 0z"
			fill="#8fc1e3"
			stroke="#1f4266"
			stroke-width="2.4"
			stroke-linejoin="round"
		/>
		<path
			d="M14 27q16 6 32 0"
			stroke="#fffaf2"
			stroke-width="2.4"
			fill="none"
			stroke-linecap="round"
		/>
	</svg>
);

/** Cupcake: Snack (wie das Bild aus Blender, seit 2026-12-17). */
export const Snack = () => (
	<svg viewBox="0 0 44 44" aria-hidden="true">
		<path
			d="M10 24h24l-3.2 15h-17.6z"
			fill="#8fd9c3"
			stroke="#1f4266"
			stroke-width="2.4"
			stroke-linejoin="round"
		/>
		<path
			d="M16 26l1 11M22 26v11M28 26l-1 11"
			stroke="#5fb79e"
			stroke-width="2"
			stroke-linecap="round"
		/>
		<path
			d="M8 24c-1-5 4-7 6-6 0-5 4-7 8-6 4-1 8 1 8 6 2-1 7 1 6 6z"
			fill="#ffa3bf"
			stroke="#1f4266"
			stroke-width="2.4"
			stroke-linejoin="round"
		/>
		<path d="M14 19q8 3 16 0" fill="none" stroke="#e57f9f" stroke-width="1.8" />
		<circle
			cx="22"
			cy="8.5"
			r="3.6"
			fill="#e3283f"
			stroke="#1f4266"
			stroke-width="2"
		/>
		<circle cx="21" cy="7.4" r="1" fill="#fff" />
	</svg>
);

/** Löffel mit Saft: Medizin. */
export const Medicine = () => (
	<svg viewBox="0 0 60 34" aria-hidden="true">
		<path
			d="M24 17h32"
			stroke="#b9cbd6"
			stroke-width="5"
			stroke-linecap="round"
		/>
		<ellipse
			cx="15"
			cy="17"
			rx="12"
			ry="9"
			fill="#fffaf2"
			stroke="#1f4266"
			stroke-width="2.4"
		/>
		<ellipse cx="15" cy="17" rx="8" ry="5.5" fill="#f58fb0" />
		<path
			d="M10 15q2-2 5-2"
			stroke="#fff"
			stroke-width="1.6"
			fill="none"
			stroke-linecap="round"
		/>
	</svg>
);

/** Schwamm: Baden. */
export const Sponge = () => (
	<svg viewBox="0 0 56 40" aria-hidden="true">
		<rect
			x="4"
			y="6"
			width="48"
			height="28"
			rx="10"
			fill="#ffe08a"
			stroke="#8a6f57"
			stroke-width="2.4"
		/>
		<rect x="4" y="6" width="48" height="9" rx="4.5" fill="#9fd8c8" />
		<circle cx="16" cy="23" r="2.2" fill="#f2c56a" />
		<circle cx="28" cy="27" r="1.8" fill="#f2c56a" />
		<circle cx="38" cy="21" r="2.4" fill="#f2c56a" />
	</svg>
);

/** Bunter Ball: Spielen auf der Wiese, Anstoßen im Zimmer. */
export const Ball = () => (
	<svg viewBox="0 0 44 44" aria-hidden="true">
		<circle cx="22" cy="22" r="18" fill="#fffaf2" />
		<path d="M22 4a18 18 0 0 1 15.6 9L22 22z" fill="#f58fb0" />
		<path d="M37.6 31A18 18 0 0 1 22 40V22z" fill="#8fc1e3" />
		<path d="M6.4 31A18 18 0 0 1 6.4 13L22 22z" fill="#ffd35c" />
		<circle
			cx="22"
			cy="22"
			r="18"
			fill="none"
			stroke="#1f4266"
			stroke-width="2.4"
		/>
		<ellipse cx="15" cy="12" rx="3.6" ry="2.2" fill="#fff" opacity="0.8" />
	</svg>
);
