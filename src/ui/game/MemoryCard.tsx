import { useEffect, useState } from "preact/hooks";
import { formName, t } from "../../i18n";
import type { Memory } from "./director";
import { livedDays } from "./status";
import { TrickLine } from "./TrickLine";

/** So lange nach dem Abschied, bis „Neues Ei“ erscheint (ms, Platzhalter). */
const NEW_EGG_MS = 3000;

/**
 * Erinnerungskarte nach dem Abschied: Form, Alter, ein freundlicher Satz und die Ursache
 * sanft gesagt. „Neues Ei“ erscheint eben nach dem Abschied erst nach ein paar Sekunden,
 * damit der Moment nicht weggeklickt wird.
 */
export function MemoryCard(props: { memory: Memory; onNewEgg: () => void }) {
	const { memory } = props;
	const [ready, setReady] = useState(!memory.fresh);
	useEffect(() => {
		if (ready) return;
		const timer = window.setTimeout(() => setReady(true), NEW_EGG_MS);
		return () => window.clearTimeout(timer);
	}, [ready]);
	const cause = memory.cause === "old-age" ? "oldAge" : memory.cause;
	return (
		<div class="card farewell" role="dialog" aria-labelledby="farewell-title">
			<h2 id="farewell-title">{t("home.farewell.title")}</h2>
			<p class="farewell-form">{formName(memory.form)}</p>
			<p>
				{t("home.farewell.days", {
					count: livedDays(memory.livedMinutes),
				})}{" "}
				{t(`home.farewell.${cause}`)}
			</p>
			<TrickLine tricks={memory.tricks} />
			<p>{t("home.farewell.thanks")}</p>
			{ready && (
				<button type="button" class="pill" onClick={props.onNewEgg}>
					{memory.demo ? t("home.farewell.back") : t("home.farewell.newEgg")}
				</button>
			)}
		</div>
	);
}
