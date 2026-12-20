import { useState } from "preact/hooks";
import { t } from "../../i18n";

/**
 * Unlesbarer Spielstand: Nichts ist gelöscht. Wer neu anfangen will, bestätigt es einmal;
 * verworfen wird nur das kaputte Spiel, die Erinnerungen bleiben.
 */
export function BrokenCard(props: { onStartOver: () => void }) {
	const [sure, setSure] = useState(false);
	return (
		<div
			class="card farewell"
			role="alertdialog"
			aria-labelledby="broken-title"
		>
			<h2 id="broken-title">{t("home.broken.title")}</h2>
			<p>{sure ? t("home.broken.sure") : t("home.broken.text")}</p>
			{sure ? (
				<div class="card-actions">
					<button type="button" class="pill" onClick={() => setSure(false)}>
						{t("home.broken.cancel")}
					</button>
					<button
						type="button"
						class="pill pill-strong"
						onClick={props.onStartOver}
					>
						{t("home.broken.confirm")}
					</button>
				</div>
			) : (
				<button type="button" class="pill" onClick={() => setSure(true)}>
					{t("home.broken.startOver")}
				</button>
			)}
		</div>
	);
}
