import { t } from "../../i18n";

/**
 * Der Speicher ließ sich beim Start nicht öffnen. Kein neues Ei: Es sähe aus, als wäre das
 * Mochipo weg, dabei liegt es meist noch da. Wer einen Browser ohne Speicher hat, kann bewusst
 * ohne Speichern spielen.
 */
export function UnreachableCard(props: {
	onTryAgain: () => void;
	onPlayUnstored: () => void;
}) {
	return (
		<div
			class="card farewell"
			role="alertdialog"
			aria-labelledby="unreachable-title"
		>
			<h2 id="unreachable-title">{t("home.unreachable.title")}</h2>
			<p>{t("home.unreachable.text")}</p>
			<p>{t("home.unreachable.help")}</p>
			<div class="card-actions">
				<button
					type="button"
					class="pill pill-strong"
					onClick={props.onTryAgain}
				>
					{t("home.unreachable.tryAgain")}
				</button>
				<button type="button" class="pill" onClick={props.onPlayUnstored}>
					{t("home.unreachable.play")}
				</button>
			</div>
		</div>
	);
}
