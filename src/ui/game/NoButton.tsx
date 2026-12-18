/**
 * Das ✕ neben jeder Wunschblase (M3.15, BA): rund, weich, in der Farbe der Blase, ohne Text.
 * Beim freundlichen Wunsch heißt es „nicht jetzt“ und hat keine Folgen; beim Quengeln ist es
 * das Nein, das erzieht. Mindestens 44 px groß; für Vorlesehilfen beschriftet.
 */
export function NoButton(props: {
	readonly label: string;
	/** Position wie die Blase daneben, in Pixeln des Fensters; ohne Angabe eine feste Höhe. */
	readonly top: number | undefined;
	readonly onPress: () => void;
}) {
	return (
		<button
			type="button"
			class="wish-no"
			style={props.top === undefined ? undefined : `top:${props.top}px`}
			aria-label={props.label}
			onClick={props.onPress}
		>
			<svg viewBox="0 0 24 24" aria-hidden="true">
				<path d="M8 8 L16 16 M16 8 L8 16" />
			</svg>
		</button>
	);
}
