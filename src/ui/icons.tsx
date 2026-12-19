/**
 * Symbole der Bedienung (seit dem UI-Entwurf in M0.6). Schlichte, selbst gezeichnete Formen
 * ohne Schrift; die Beschriftung für Vorlesehilfen trägt der Knopf, nicht das Symbol.
 * Gegenstände auf der Bühne sind Bilder aus Blender, nicht von hier (W2 a).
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

/**
 * Mochipo mit Blättchen und Lächeln: Laune und Spielen (seit M3.20, CK3; vorher ein Smiley,
 * davor ein Ball, der dem Schimpfen-Symbol zu ähnlich sah).
 */
export const IconPlay = () => (
	<Icon>
		<path d="M3.5 19a8.5 8.6 0 0 1 17 0z" fill="none" />
		<path d="M12 10.4V8" fill="none" />
		<path
			d="M12 8.4c0-1.8 1.3-2.9 3.1-2.9 0 1.8-1.3 2.9-3.1 2.9z"
			stroke="none"
		/>
		<circle cx="9.2" cy="14.2" r="1.2" stroke="none" />
		<circle cx="14.8" cy="14.2" r="1.2" stroke="none" />
		<path d="M10.5 16.3a1.8 1.5 0 0 0 3 0" fill="none" />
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

/** Lautsprecher durchgestrichen: Ton aus (M2.10). */
export const IconMute = () => (
	<Icon>
		<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
		<path d="M15.5 9.5l5 5M20.5 9.5l-5 5" fill="none" />
	</Icon>
);

/** Busch: Mochipos Wunsch „Verstecken“ (M2.15 a2), wie der Busch aus Blender. */
export const Bush = () => (
	<Icon>
		<path
			d="M4.2 17.6c-1.6-.2-2.4-1.6-2-3 .4-1.5 2-2.2 3.3-1.6-.3-2 1.2-3.7 3.1-3.6.6-1.9 2.4-3 4.4-2.6 1.8.3 3 1.9 3 3.6 1.7-.3 3.4 1 3.5 2.8 1.6.4 2.4 2 1.8 3.4-.4 1-1.4 1.1-2.2 1.1z"
			fill="rgb(120 200 120)"
		/>
		<circle cx="9" cy="12.8" r="0.9" fill="rgb(247 163 192)" stroke="none" />
		<circle cx="15.2" cy="11.6" r="0.9" fill="rgb(247 163 192)" stroke="none" />
	</Icon>
);

/** Turnmatte aus drei Polstern: Mochipo möchte ein Kunststück üben (M2.17, AO4). */
export const Mat = () => (
	<Icon>
		<path
			d="M3 15.2l1.4-4.4h5l-1 4.4zM8.4 15.2l1-4.4h5.2l1 4.4zM15.6 15.2l-1-4.4h5l1.4 4.4z"
			fill="rgb(176 216 246)"
		/>
		<path d="M5.4 12.4h3M10.6 12.4h3M15.8 12.4h3" stroke="rgb(255 255 255)" />
	</Icon>
);

/** Drei Seifenblasen: Mochipos Wunsch im Bad (M2.15 a3). */
export const Bubbles = () => (
	<Icon>
		<circle cx="9" cy="13.5" r="4.6" fill="rgb(220 240 255)" />
		<circle cx="16.4" cy="9" r="3.2" fill="rgb(220 240 255)" />
		<circle cx="16.6" cy="16.4" r="2" fill="rgb(220 240 255)" />
		<path
			d="M7.2 11.6a2.4 2.4 0 0 1 2-1.4"
			fill="none"
			stroke="rgb(255 255 255)"
		/>
	</Icon>
);

/** Handy mit Schwingungen: Vibration (M2.10). */
export const IconVibrate = () => (
	<Icon>
		<rect x="8" y="4" width="8" height="16" rx="1.8" fill="none" />
		<path d="M4.6 9v6M2.6 10.5v3M19.4 9v6M21.4 10.5v3" fill="none" />
	</Icon>
);

/** Pfeil nach rechts: Zeile führt weiter (M2.10). */
export const IconChevron = () => (
	<Icon>
		<path d="M9.5 5.5 16 12l-6.5 6.5" fill="none" />
	</Icon>
);

/** Koffer: Urlaubs-Modus (M2.10). */
export const IconSuitcase = () => (
	<Icon>
		<rect x="3.6" y="7.6" width="16.8" height="11.6" rx="2.4" fill="none" />
		<path
			d="M9 7.6V5.8a1.4 1.4 0 0 1 1.4-1.4h3.2A1.4 1.4 0 0 1 15 5.8v1.8M8 7.6v11.6M16 7.6v11.6"
			fill="none"
		/>
	</Icon>
);

/** Kleines i im Kreis: Info und Datenschutz (M2.10). */
export const IconInfo = () => (
	<Icon>
		<circle cx="12" cy="12" r="8.6" fill="none" />
		<path d="M12 11v5.6" fill="none" />
		<circle cx="12" cy="7.8" r="0.9" />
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

/**
 * Fotoalbum: bisherige Gefährten (seit M3.20, CI; vorher ein Stern, den jetzt die Erziehung
 * trägt). Ein Buch mit Rücken, darauf ein Foto mit einem kleinen Mochipo.
 */
export const IconCompanions = () => (
	<Icon>
		<path d="M6.2 3.6h11.6a2 2 0 0 1 2 2v12.8a2 2 0 0 1-2 2H6.2z" fill="none" />
		<path d="M6.2 3.6a2 2 0 0 0-2 2v12.8a2 2 0 0 0 2 2" fill="none" />
		<rect x="9" y="7" width="8" height="7.6" rx="1.2" />
		<path
			d="M10.6 13.2a2.4 2.2 0 0 1 4.8 0z"
			fill="var(--tone, #fff)"
			stroke="none"
		/>
	</Icon>
);

/** Lobestern mit runden Spitzen: Erziehung (M3.20, CI), wie das Bild beim Loben. */
export const IconStar = () => (
	<Icon>
		<path d="M12 3.6l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z" />
	</Icon>
);

/*
 * Gegenstände in der Szene (M2.4): farbig, ohne Schrift. Platzhalter, bis Requisiten in
 * M3.7 gestaltet werden.
 */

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

/** Mochipo als Umriss: Zeiger der Gewichtsskala, solange sein Bild lädt (M3.20). */
export const BodyShape = (props: { width: number; height: number }) => (
	<Icon>
		<path
			d={`M${12 - props.width} 20a${props.width} ${props.height} 0 0 1 ${2 * props.width} 0z`}
			stroke="none"
		/>
	</Icon>
);

/** Kochtopf: Mochipo möchte kochen (Küchenspiel „Rezept“, M3.23). */
export const Pot = () => (
	<Icon>
		<path
			d="M4.5 10.5h15v6.2a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3z"
			fill="rgb(242 120 110)"
		/>
		<path d="M3.5 10.5h17M2.6 12.4h1.9M19.5 12.4h1.9" fill="none" />
		<path
			d="M9.4 7.6c-.6-1 .6-1.6 0-2.8M14.6 7.6c-.6-1 .6-1.6 0-2.8"
			fill="none"
		/>
	</Icon>
);

/** Möhre (M3.23). */
export const Carrot = () => (
	<Icon>
		<path d="M9.6 9.2l5.2.2-2.4 11.2z" fill="rgb(255 150 70)" />
		<path
			d="M12.2 9.2c-.4-2.4-1.8-3.8-3-4.4M12.2 9.2c.2-2.6 1.2-4.2 2.6-5"
			fill="none"
			stroke="rgb(70 150 80)"
		/>
	</Icon>
);

/** Pilz (M3.23). */
export const Mushroom = () => (
	<Icon>
		<path
			d="M10 13h4v5.4a1.4 1.4 0 0 1-1.4 1.4h-1.2a1.4 1.4 0 0 1-1.4-1.4z"
			fill="rgb(250 244 230)"
		/>
		<path d="M3.6 13a8.4 7 0 0 1 16.8 0z" fill="rgb(240 92 86)" />
		<circle cx="9" cy="9.6" r="1" fill="rgb(255 255 255)" stroke="none" />
		<circle cx="14.6" cy="8.6" r="1.1" fill="rgb(255 255 255)" stroke="none" />
	</Icon>
);

/** Tomate (M3.23). */
export const Tomato = () => (
	<Icon>
		<circle cx="12" cy="13.8" r="6.4" fill="rgb(240 80 72)" />
		<path
			d="M9.2 7.8l2.8 1.4 2.8-1.4M12 9.2v-3"
			fill="none"
			stroke="rgb(70 150 80)"
		/>
	</Icon>
);

/** Brokkoli (M3.23). */
export const Broccoli = () => (
	<Icon>
		<path d="M10.4 13.4h3.2l.8 6.6h-4.8z" fill="rgb(170 220 140)" />
		<path
			d="M6.6 13.6a2.6 2.6 0 0 1 .4-5.1 3.2 3.2 0 0 1 5-2.6 3.2 3.2 0 0 1 5 2.6 2.6 2.6 0 0 1 .4 5.1z"
			fill="rgb(92 170 90)"
		/>
	</Icon>
);
