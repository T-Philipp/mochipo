/**
 * Symbole der Bedienung: schlichte, selbst gezeichnete Formen ohne Schrift; die Beschriftung
 * für Vorlesehilfen trägt der Knopf, nicht das Symbol. Gegenstände zeigt die Oberfläche als
 * Bilder aus Blender (`game/ItemSymbol.tsx`), nicht von hier.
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

/** Mochipo mit Blättchen und Lächeln: Laune und Spielen. */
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

/** Runder Spiegel mit Gesicht: das Spiegelspiel. */
export const IconMirror = () => (
	<Icon>
		<circle cx="12" cy="10.5" r="7.5" fill="none" />
		<path d="M12 18v3.5M8.5 21.5h7" fill="none" />
		<circle cx="9.4" cy="9.3" r="1.1" stroke="none" />
		<circle cx="14.6" cy="9.3" r="1.1" stroke="none" />
		<path d="M9.2 12.4a3 2.6 0 0 0 5.6 0" fill="none" />
	</Icon>
);

/** Haken: So soll es sein. */
export const IconCheck = () => (
	<Icon>
		<path d="M5 12.8l4.6 4.6L19 7.6" fill="none" />
	</Icon>
);

/** Pfeil im Kreis: weiter zum nächsten. */
export const IconTurn = () => (
	<Icon>
		<path d="M18.5 12a6.5 6.5 0 1 1-2-4.7" fill="none" />
		<path d="M17.2 3.8v4h-4" fill="none" />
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

/** Lautsprecher: Ton an. */
export const IconSound = () => (
	<Icon>
		<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
		<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" fill="none" />
	</Icon>
);

/** Lautsprecher durchgestrichen: Ton aus. */
export const IconMute = () => (
	<Icon>
		<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
		<path d="M15.5 9.5l5 5M20.5 9.5l-5 5" fill="none" />
	</Icon>
);

/** Handy mit Schwingungen: Vibration. */
export const IconVibrate = () => (
	<Icon>
		<rect x="8" y="4" width="8" height="16" rx="1.8" fill="none" />
		<path d="M4.6 9v6M2.6 10.5v3M19.4 9v6M21.4 10.5v3" fill="none" />
	</Icon>
);

/** Pfeil nach rechts: Zeile führt weiter. */
export const IconChevron = () => (
	<Icon>
		<path d="M9.5 5.5 16 12l-6.5 6.5" fill="none" />
	</Icon>
);

/** Koffer: Urlaubs-Modus. */
export const IconSuitcase = () => (
	<Icon>
		<rect x="3.6" y="7.6" width="16.8" height="11.6" rx="2.4" fill="none" />
		<path
			d="M9 7.6V5.8a1.4 1.4 0 0 1 1.4-1.4h3.2A1.4 1.4 0 0 1 15 5.8v1.8M8 7.6v11.6M16 7.6v11.6"
			fill="none"
		/>
	</Icon>
);

/** Kleines i im Kreis: Info und Datenschutz. */
export const IconInfo = () => (
	<Icon>
		<circle cx="12" cy="12" r="8.6" fill="none" />
		<path d="M12 11v5.6" fill="none" />
		<circle cx="12" cy="7.8" r="0.9" />
	</Icon>
);

/** Haus: zurück ins Zimmer. */
export const IconHome = () => (
	<Icon>
		<path d="M3.5 11.5L12 4l8.5 7.5" fill="none" />
		<path d="M6 10v9.5h4.5v-5h3v5H18V10" fill="none" />
	</Icon>
);

/** Zahnrad: Einstellungen. */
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

/** Handy mit Plus: auf den Home-Bildschirm legen. */
export const IconInstall = () => (
	<Icon>
		<rect x="6.5" y="2.8" width="11" height="18.4" rx="2.4" fill="none" />
		<path d="M12 8.6v6.4M8.8 11.8h6.4" fill="none" />
	</Icon>
);

/** Teilen wie in Safari: Kasten mit Pfeil nach oben. */
export const IconShare = () => (
	<Icon>
		<path
			d="M8.5 9.5H6.8v10.7h10.4V9.5h-1.7M12 3.2v11M8.6 6.4 12 3.2l3.4 3.2"
			fill="none"
		/>
	</Icon>
);

/** „Zum Home-Bildschirm“ wie in Safari: Plus im Kasten. */
export const IconAddHome = () => (
	<Icon>
		<rect x="4.2" y="4.2" width="15.6" height="15.6" rx="3.4" fill="none" />
		<path d="M12 8.4v7.2M8.4 12h7.2" fill="none" />
	</Icon>
);

/**
 * Fotoalbum: bisherige Gefährten. Ein Buch mit Rücken, darauf ein Foto mit einem kleinen
 * Mochipo in der Farbe des Knopfs (`--tone`).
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

/** Lobestern mit runden Spitzen: Erziehung, wie das Bild beim Loben. */
export const IconStar = () => (
	<Icon>
		<path d="M12 3.6l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z" />
	</Icon>
);

// ── Status: Blättchen der Stufen, Alter, Gewicht, Erziehung ─────────────────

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

/** Mochipo als Umriss: Zeiger der Gewichtsskala, solange sein Bild lädt. */
export const BodyShape = (props: { width: number; height: number }) => (
	<Icon>
		<path
			d={`M${12 - props.width} 20a${props.width} ${props.height} 0 0 1 ${2 * props.width} 0z`}
			stroke="none"
		/>
	</Icon>
);
