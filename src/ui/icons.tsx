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

/** Glühbirne: Das Licht ist an (Zeichen an der Schlaf-Blase). */
export const IconLight = () => (
	<Icon>
		<path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2h5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z" />
		<path d="M9.8 19h4.4M10.6 21.2h2.8" fill="none" />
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

/** Handy mit Plus: auf den Home-Bildschirm legen (M2.9). */
export const IconInstall = () => (
	<Icon>
		<rect x="6.5" y="2.8" width="11" height="18.4" rx="2.4" fill="none" />
		<path d="M12 8.6v6.4M8.8 11.8h6.4" fill="none" />
	</Icon>
);

/** Teilen wie in Safari: Kasten mit Pfeil nach oben (M2.9). */
export const IconShare = () => (
	<Icon>
		<path
			d="M8.5 9.5H6.8v10.7h10.4V9.5h-1.7M12 3.2v11M8.6 6.4 12 3.2l3.4 3.2"
			fill="none"
		/>
	</Icon>
);

/** „Zum Home-Bildschirm“ wie in Safari: Plus im Kasten (M2.9). */
export const IconAddHome = () => (
	<Icon>
		<rect x="4.2" y="4.2" width="15.6" height="15.6" rx="3.4" fill="none" />
		<path d="M12 8.4v7.2M8.4 12h7.2" fill="none" />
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

/** Blütenbaum auf der Wiese (M2.6): antippen, und die Blüten fallen. */
export const Tree = () => (
	<svg viewBox="0 0 64 72" aria-hidden="true">
		<path
			d="M29 70c1-10 1-20-1-30h8c-2 10-2 20-1 30z"
			fill="#a77b5a"
			stroke="#1f4266"
			stroke-width="2.4"
			stroke-linejoin="round"
		/>
		<path
			d="M32 6c9 0 15 6 15 12 7 1 12 7 11 14-1 8-9 12-17 11-3 4-8 5-12 3-5 3-12 1-14-4-7-1-11-7-10-13 1-6 6-9 11-9 1-8 8-14 16-14z"
			fill="#ffd1df"
			stroke="#1f4266"
			stroke-width="2.4"
			stroke-linejoin="round"
		/>
		{[
			[22, 20],
			[38, 16],
			[46, 30],
			[30, 32],
			[16, 32],
			[40, 40],
		].map(([cx, cy]) => (
			<circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2.6" fill="#f58fb0" />
		))}
	</svg>
);

/** Eine Blüte, wie sie im Minispiel fällt; Zähler oben (M2.6). */
export const Blossom = () => (
	<svg class="blossom-icon" viewBox="0 0 24 24" aria-hidden="true">
		{[0, 72, 144, 216, 288].map((angle) => (
			<ellipse
				key={angle}
				cx="12"
				cy="6.6"
				rx="3.6"
				ry="5"
				transform={`rotate(${angle} 12 12)`}
				fill="currentColor"
				stroke="#1f4266"
				stroke-width="1.4"
			/>
		))}
		<circle
			cx="12"
			cy="12"
			r="2.6"
			fill="#ffd35c"
			stroke="#1f4266"
			stroke-width="1.4"
		/>
	</svg>
);

// ── Status (M2.5): Blättchen der Stufen, Alter, Gewicht, Erziehung ──────────

/** Stängel mit zwei Blättern unten, für Knospe, Blüte und Pusteblume. */
const LowLeaves = () => (
	<>
		<path d="M12 21v-11" fill="none" />
		<path d="M12 17.5c0-2.6-2.2-4.4-5.2-4.4 0 2.8 2.2 4.4 5.2 4.4z" />
		<path d="M12 16c0-2.6 2.2-4.4 5.2-4.4 0 2.8-2.2 4.4-5.2 4.4z" />
	</>
);

/** Ei mit Tupfen: die erste Stufe. */
export const StageEgg = () => (
	<Icon>
		<path d="M12 3c3.7 0 6.5 5.4 6.5 10a6.5 6.5 0 0 1-13 0C5.5 8.4 8.3 3 12 3z" />
		<circle cx="10" cy="11" r="1.1" fill="var(--paper, #fff)" stroke="none" />
		<circle
			cx="14.2"
			cy="14.5"
			r="1.3"
			fill="var(--paper, #fff)"
			stroke="none"
		/>
		<circle cx="10.5" cy="17" r="0.9" fill="var(--paper, #fff)" stroke="none" />
	</Icon>
);

/** Keim: Baby. */
export const StageSprout = () => (
	<Icon>
		<path d="M12 21v-7" fill="none" />
		<path d="M12 14.5c0-3 2.2-5.2 5.5-5.2 0 3.2-2.2 5.2-5.5 5.2z" />
	</Icon>
);

/** Zwei Blätter: Kind. */
export const StageLeaves = () => (
	<Icon>
		<path d="M12 21v-9.5" fill="none" />
		<path d="M12 14.5c0-3.2-2.6-5.5-6.3-5.5 0 3.4 2.6 5.5 6.3 5.5z" />
		<path d="M12 12c0-3.2 2.6-5.5 6.3-5.5 0 3.4-2.6 5.5-6.3 5.5z" />
	</Icon>
);

/** Knospe: Jugend. */
export const StageBud = () => (
	<Icon>
		<LowLeaves />
		<path d="M12 4c2.3 1.6 3.3 3.3 3.3 5a3.3 3.3 0 0 1-6.6 0c0-1.7 1-3.4 3.3-5z" />
	</Icon>
);

/** Große Knospe, die sich öffnet: Erwachsen (jede Form hat ihre eigene). */
export const StageBigBud = () => (
	<Icon>
		<LowLeaves />
		<path d="M12 2.5c3 1.8 4.3 3.9 4.3 6a4.3 4.3 0 0 1-8.6 0c0-2.1 1.3-4.2 4.3-6z" />
		<path d="M12 6.5v5.5" fill="none" stroke="var(--paper, #fff)" />
	</Icon>
);

/** Blüte: die Reifeform. */
export const StageBloom = () => (
	<Icon>
		<LowLeaves />
		{[0, 72, 144, 216, 288].map((angle) => (
			<circle
				key={angle}
				cx={12 + 3.2 * Math.sin((angle * Math.PI) / 180)}
				cy={7 - 3.2 * Math.cos((angle * Math.PI) / 180)}
				r="2.3"
				stroke="none"
			/>
		))}
		<circle cx="12" cy="7" r="1.6" fill="var(--paper, #fff)" stroke="none" />
	</Icon>
);

/** Pusteblume: Senior. */
export const StageSeed = () => (
	<Icon>
		<path d="M12 21v-12" fill="none" />
		<path d="M12 17.5c0-2.4-2-4-4.8-4 0 2.6 2 4 4.8 4z" />
		<circle cx="12" cy="7" r="1.4" stroke="none" />
		{[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => {
			const x = Math.sin((angle * Math.PI) / 180);
			const y = -Math.cos((angle * Math.PI) / 180);
			return (
				<g key={angle} stroke-width="1">
					<path
						d={`M${12 + 2 * x} ${7 + 2 * y}L${12 + 4.6 * x} ${7 + 4.6 * y}`}
					/>
					<circle cx={12 + 5 * x} cy={7 + 5 * y} r="0.8" stroke="none" />
				</g>
			);
		})}
	</Icon>
);

/** Kuchen mit Kerze: Alter. */
export const IconAge = () => (
	<Icon>
		<path d="M4.5 20.5h15v-6.8a1.7 1.7 0 0 0-1.7-1.7H6.2a1.7 1.7 0 0 0-1.7 1.7z" />
		<path d="M12 12V8.5" fill="none" />
		<path d="M12 3.8c1 1 1.4 1.8 1.4 2.4a1.4 1.4 0 0 1-2.8 0c0-.6.4-1.4 1.4-2.4z" />
		<path
			d="M4.5 15.5c1.9 1.2 3.8 1.2 5 0 1.2 1.2 3.8 1.2 5 0 1.2 1.2 3.1 1.2 5 0"
			fill="none"
			stroke="var(--paper, #fff)"
		/>
	</Icon>
);

/** Küchenwaage: Gewicht. */
export const IconWeight = () => (
	<Icon>
		<path d="M5.5 8.5a6.5 2.6 0 0 0 13 0z" />
		<path d="M12 11v1.2" fill="none" />
		<path d="M6.5 12.5h11a1.5 1.5 0 0 1 1.5 1.6l-.4 5a1.5 1.5 0 0 1-1.5 1.4H6.9a1.5 1.5 0 0 1-1.5-1.4l-.4-5a1.5 1.5 0 0 1 1.5-1.6z" />
		<circle cx="12" cy="16.5" r="2" fill="var(--paper, #fff)" stroke="none" />
	</Icon>
);

/** Schleife: Erziehung. */
export const IconDiscipline = () => (
	<Icon>
		<path d="M12 11 4 6.5v9z" />
		<path d="M12 11l8-4.5v9z" />
		<path d="M10.5 12 8 20l2.5-1.5L12 21M13.5 12l2.5 8-2.5-1.5" fill="none" />
		<circle cx="12" cy="11" r="2.2" />
	</Icon>
);

/** Mochipo als Umriss, schlank, gut oder rundlich: Bereiche der Gewichtsskala. */
export const BodyShape = (props: { width: number; height: number }) => (
	<Icon>
		<path
			d={`M${12 - props.width} 20a${props.width} ${props.height} 0 0 1 ${2 * props.width} 0z`}
			stroke="none"
		/>
	</Icon>
);
