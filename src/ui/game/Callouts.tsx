import type { ComponentChildren } from "preact";
import { formName, formReason, t } from "../../i18n";
import type { Announcement, Greeted } from "./director";
import type { Find } from "./finds";
import type { AwayLine } from "./greeting";

/** So lange steht der Name der neuen Form oder ein Fund über Mochipo (ms, Platzhalter). */
const NAME_MS = 3500;
/** So lange, wenn der Grund unter dem Namen steht: Zeit zum Lesen (ms, Platzhalter). */
const REASON_MS = 6500;
/** So lange steht die kleine Zeile der Begrüßung über Mochipo (ms, Platzhalter). */
const LINE_MS = 5000;
/** So weit stehen die Zeilen über Mochipos oberem Rand (px). */
const ABOVE_PX = 24;

/** Ein Fund nach einer gewonnenen Runde; `at` aus `performance.now()`. */
export interface Found {
	readonly find: Find;
	readonly at: number;
}

/** Eine Zeile kurz über Mochipo; sie blendet sich selbst aus, nach `ms`. */
function Callout(props: {
	class: string;
	ms: number;
	top: number | undefined;
	children: ComponentChildren;
}) {
	const top = props.top === undefined ? "" : `top:${props.top - ABOVE_PX}px;`;
	return (
		<p
			class={props.class}
			role="status"
			style={`${top}animation-duration:${props.ms}ms`}
		>
			{props.children}
		</p>
	);
}

/** Text der kleinen Zeile nach der Begrüßung. */
function awayText(line: AwayLine): string {
	return line.kind === "sleeping"
		? t("away.sleeping", { count: line.hours })
		: t("away.slept", { count: line.hours });
}

/**
 * Die Zeilen über Mochipo: der Name einer neuen Form (bei einer Entwicklung mit dem Grund
 * darunter), ein Fund und die kleine Zeile der Begrüßung. Ob sie noch stehen, rechnet die
 * Komponente bei jedem Zeichnen des Hauptbildschirms nach. `top`: Mochipos oberer Rand.
 */
export function Callouts(props: {
	news: Announcement | undefined;
	found: Found | undefined;
	greeted: Greeted | undefined;
	top: number | undefined;
}) {
	const { news, found, greeted, top } = props;
	const reason = news?.kind === "evolved" ? formReason(news.form) : undefined;
	const nameMs = reason ? REASON_MS : NAME_MS;
	const showName = news && performance.now() - news.at < nameMs;
	const sinceGreeting = greeted ? performance.now() - greeted.at : Infinity;
	const greetingLine =
		greeted?.line && sinceGreeting < LINE_MS ? greeted.line : undefined;
	return (
		<>
			{showName && (
				<Callout
					key={news.at}
					class={[
						"moment-name",
						reason && "moment-reason",
						news.kind !== "aged" && "moment-evolved",
					]
						.filter(Boolean)
						.join(" ")}
					ms={nameMs}
					top={top}
				>
					{news.kind === "evolved"
						? t("home.moment.evolved", { form: formName(news.form) })
						: t(`home.moment.${news.kind}`)}
					{/* Warum diese Form: klein darunter, damit man es beim nächsten Mal anders versuchen kann */}
					{reason && <span class="moment-why">{reason}</span>}
				</Callout>
			)}
			{found && performance.now() - found.at < NAME_MS && (
				<Callout key={found.at} class="moment-name" ms={NAME_MS} top={top}>
					{t("home.found", { find: t(`home.finds.${found.find}`) })}
				</Callout>
			)}
			{/* Nur Schönes; weicht dem Namen einer neuen Form */}
			{greetingLine && greeted && !showName && (
				<Callout
					key={greeted.at}
					class="moment-name greeting-line"
					ms={LINE_MS}
					top={top}
				>
					{awayText(greetingLine)}
				</Callout>
			)}
		</>
	);
}
