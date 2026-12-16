import { signal } from "@preact/signals";
import type { ComponentChildren } from "preact";
import type { SimulationEvent } from "../core/events";
import { careMistakes } from "../core/state";
import { traitsOf } from "../core/traits";
import type {
	CareAction,
	Pet,
	PetState,
	StyleCounters,
	Timers,
	TraitId,
} from "../core/types";
import { fmt, t } from "../i18n";
import { SPEEDS } from "./clock";
import { IconClose } from "./icons";
import {
	clock,
	entries,
	gameNow,
	jump,
	minutesLeft,
	newEgg,
	recent,
	setSpeed,
	toggleVacation,
	write,
} from "./life";

/** Letzte Ablehnung aus diesem Fenster, mit dem Grund aus dem Kern. */
const refusal = signal<string | undefined>(undefined);

type Draft =
	| { readonly kind: Exclude<CareAction["kind"], "play"> }
	| { readonly kind: "play"; readonly result: "won" | "lost" }
	| { readonly kind: "visit" };

/** Alle Aktionen, auch die, die im Spiel-Entwurf nur im passenden Moment erscheinen. */
const ACTIONS = [
	["meal", { kind: "meal" }],
	["snack", { kind: "snack" }],
	["playWon", { kind: "play", result: "won" }],
	["playLost", { kind: "play", result: "lost" }],
	["clean", { kind: "clean" }],
	["medicine", { kind: "medicine" }],
	["lightOff", { kind: "light-off" }],
	["lightOn", { kind: "light-on" }],
	["praise", { kind: "praise" }],
	["scold", { kind: "scold" }],
	["stroke", { kind: "stroke" }],
	["visit", { kind: "visit" }],
] as const satisfies readonly (readonly [string, Draft])[];

const TIMERS: readonly (keyof Timers)[] = [
	"fullnessProgress",
	"moodProgress",
	"hungryMinutes",
	"sadMinutes",
	"dirtyMinutes",
	"hungryBlockFrom",
	"sadBlockFrom",
	"dirtyBlockFrom",
	"lightOnAsleepMinutes",
	"sickMinutes",
	"criticalMinutes",
];
const STYLE: readonly (keyof StyleCounters)[] = [
	"plays",
	"meals",
	"snacks",
	"strokes",
	"careTotal",
	"careEvening",
];
const TRAITS = [
	["playful", "playful"],
	["gourmand", "gourmand"],
	["cuddly", "cuddly"],
	["obedient", "obedient"],
	["cheeky", "cheeky"],
	["night-owl", "nightOwl"],
] as const satisfies readonly (readonly [TraitId, string])[];

const number = (value: number) => fmt.number(value);
const percent = (share: number) =>
	fmt.number(share, { style: "percent", maximumFractionDigits: 0 });
const yesNo = (value: boolean) => t(value ? "bench.yes" : "bench.no");
const minuteOr = (minute: number | null | undefined) =>
	minute === null || minute === undefined
		? t("bench.none")
		: t("bench.minuteAt", { minute });

/** Dauer in Minuten, lesbar: Minuten, Stunden oder Tage. */
function duration(minutes: number): string {
	if (minutes < 120)
		return fmt.number(minutes, { style: "unit", unit: "minute" });
	if (minutes < 2 * 1440)
		return fmt.number(minutes / 60, {
			style: "unit",
			unit: "hour",
			maximumFractionDigits: 1,
		});
	return fmt.number(minutes / 1440, {
		style: "unit",
		unit: "day",
		maximumFractionDigits: 1,
	});
}

function Row(props: { label: string; children: ComponentChildren }) {
	return (
		<>
			<dt>{props.label}</dt>
			<dd>{props.children}</dd>
		</>
	);
}

/** Ein Ereignis des Kerns in Worten; IDs bleiben vorerst unübersetzt (Werkbank). */
function describe(event: SimulationEvent): string {
	switch (event.kind) {
		case "refused":
			return t("bench.event.refused", {
				action: event.action,
				reason: event.reason,
			});
		case "hatched":
			return t("bench.event.hatched", { form: event.form });
		case "evolved":
			return t("bench.event.evolved", { stage: event.stage, form: event.form });
		case "matured":
			return t("bench.event.matured", { growth: event.growth });
		case "died":
			return t("bench.event.died", { cause: event.cause });
		case "pooped":
			return t("bench.event.pooped", { count: event.count });
		case "care-mistake":
			return t("bench.event.careMistake", { mistake: event.mistake });
		case "hungry":
			return t("bench.event.hungry");
		case "sad":
			return t("bench.event.sad");
		case "sick":
			return t("bench.event.sick");
		case "critical":
			return t("bench.event.critical");
		case "recovered":
			return t("bench.event.recovered");
		case "fell-asleep":
			return t("bench.event.fellAsleep");
		case "woke-up":
			return t("bench.event.wokeUp");
		case "whining":
			return t("bench.event.whining");
		case "vacation-over":
			return t("bench.event.vacationOver");
	}
}

function Section(props: { title: string; children: ComponentChildren }) {
	return (
		<section>
			<h3>{props.title}</h3>
			<dl>{props.children}</dl>
		</section>
	);
}

function act(draft: Draft) {
	const reason = write(draft as Parameters<typeof write>[0]);
	refusal.value = reason;
}

/**
 * Kern-Werte der Werkbank (M1.12): Zeitraffer, Sprung, Pause, neues Ei, alle Aktionen
 * und alle Werte des Zustands auf einen Blick – auch die verborgenen.
 */
export function Inspector(props: {
	state: PetState;
	pet: Pet;
	onClose: () => void;
}) {
	const { state } = props;
	const traits = traitsOf(state);
	const speed = clock.value.speed;
	const dead = state.death !== null;

	return (
		<div class="game-inspector" role="dialog" aria-label={t("bench.title")}>
			<header>
				<h2>{t("bench.title")}</h2>
				<button
					type="button"
					class="game-round game-close"
					aria-label={t("game.close")}
					onClick={props.onClose}
				>
					<IconClose />
				</button>
			</header>

			<p class="game-inspector-time">
				{t("bench.time")}:{" "}
				{fmt.date(gameNow(), {
					weekday: "short",
					day: "numeric",
					month: "short",
					hour: "2-digit",
					minute: "2-digit",
				})}
			</p>

			<fieldset class="game-inspector-row" aria-label={t("bench.speed")}>
				{SPEEDS.map((value) => (
					<button
						key={value}
						type="button"
						aria-pressed={speed === value}
						onClick={() => setSpeed(value)}
					>
						{t("bench.speedValue", { speed: value })}
					</button>
				))}
			</fieldset>
			<div class="game-inspector-row">
				<button
					type="button"
					disabled={dead || state.vacation !== null}
					title={t("bench.jumpHint")}
					onClick={jump}
				>
					{t("bench.jump")}
				</button>
				<button
					type="button"
					disabled={dead}
					onClick={() => {
						refusal.value = toggleVacation();
					}}
				>
					{t(state.vacation ? "bench.vacationOff" : "bench.vacationOn")}
				</button>
				<button type="button" onClick={newEgg}>
					{t("bench.newEgg")}
				</button>
			</div>

			<fieldset
				class="game-inspector-row game-inspector-actions"
				aria-label={t("bench.actions")}
			>
				{ACTIONS.map(([name, draft]) => (
					<button key={name} type="button" onClick={() => act(draft)}>
						{t(`bench.action.${name}`)}
					</button>
				))}
			</fieldset>
			<p class="game-inspector-refusal" aria-live="polite">
				{refusal.value ? t("bench.refused", { reason: refusal.value }) : ""}
			</p>

			<Section title={t("bench.section.events")}>
				{recent.value.length === 0 ? (
					<Row label="">{t("bench.none")}</Row>
				) : (
					recent.value.map((event, i) => (
						<Row
							// Die Liste wächst nur vorn; Position und Minute bleiben eindeutig genug
							key={`${event.minute}-${i}`}
							label={fmt.date(props.pet.createdAt + event.minute * 60_000, {
								day: "numeric",
								month: "short",
								hour: "2-digit",
								minute: "2-digit",
							})}
						>
							{describe(event)}
						</Row>
					))
				)}
			</Section>
			<Section title={t("bench.section.now")}>
				<Row label={t("bench.row.stage")}>{state.stage}</Row>
				<Row label={t("bench.row.form")}>{state.form}</Row>
				<Row label={t("bench.row.growths")}>
					{state.growths.join(", ") || t("bench.none")}
				</Row>
				<Row label={t("bench.row.left")}>{duration(minutesLeft(state))}</Row>
				<Row label={t("bench.row.lived")}>{duration(state.livedMinutes)}</Row>
				<Row label={t("bench.row.minute")}>{number(state.minute)}</Row>
				<Row label={t("bench.row.offset")}>
					{duration(state.utcOffsetMinutes)}
				</Row>
				<Row label={t("bench.row.fullness")}>{number(state.fullness)}</Row>
				<Row label={t("bench.row.mood")}>{number(state.mood)}</Row>
				<Row label={t("bench.row.poops")}>{number(state.poops)}</Row>
				<Row label={t("bench.row.weight")}>
					{fmt.number(state.weight, { style: "unit", unit: "gram" })}
				</Row>
				<Row label={t("bench.row.discipline")}>
					{percent(state.discipline / 100)}
				</Row>
				<Row label={t("bench.row.health")}>{state.health}</Row>
				<Row label={t("bench.row.illness")}>
					{state.illness ? number(state.illness.dosesLeft) : t("bench.none")}
				</Row>
				<Row label={t("bench.row.asleep")}>{yesNo(state.asleep)}</Row>
				<Row label={t("bench.row.light")}>{yesNo(state.lightOn)}</Row>
				<Row label={t("bench.row.whining")}>
					{minuteOr(state.whining?.since)}
				</Row>
				<Row label={t("bench.row.whiningSeen")}>
					{minuteOr(state.whining?.seenAt)}
				</Row>
				<Row label={t("bench.row.proud")}>{minuteOr(state.proudUntil)}</Row>
				<Row label={t("bench.row.vacation")}>
					{minuteOr(state.vacation?.since)}
				</Row>
				<Row label={t("bench.row.death")}>
					{state.death
						? `${state.death.cause} · ${minuteOr(state.death.minute)}`
						: t("bench.none")}
				</Row>
			</Section>

			<Section title={t("bench.section.hidden")}>
				{TIMERS.map((name) => (
					<Row key={name} label={t(`bench.timer.${name}`)}>
						{number(state.timers[name])}
					</Row>
				))}
				<Row label={t("bench.row.snacks")}>
					{number(state.recentSnacks.length)}
				</Row>
				<Row label={t("bench.row.digestion")}>
					{state.digestion.join(", ") || t("bench.none")}
				</Row>
				<Row label={t("bench.row.lastStroke")}>
					{minuteOr(state.lastStrokeAt)}
				</Row>
				<Row label={t("bench.row.lastAffection")}>
					{state.lastAffectionDay === null
						? t("bench.none")
						: number(state.lastAffectionDay)}
				</Row>
				<Row label={t("bench.row.mistakes")}>{number(careMistakes(state))}</Row>
				<Row label={t("bench.row.log")}>{number(entries.value)}</Row>
			</Section>

			<Section title={t("bench.section.stages")}>
				{Object.entries(state.tallies).map(([stage, tally]) => (
					<Row key={stage} label={stage}>
						{number(tally.careMistakes)} · {number(tally.affectionDays)} ·{" "}
						{number(tally.strokes)}
					</Row>
				))}
			</Section>

			<Section title={t("bench.section.traits")}>
				{TRAITS.map(([id, name]) => (
					<Row key={id} label={t(`bench.trait.${name}`)}>
						{percent(traits[id])}
					</Row>
				))}
			</Section>

			<Section title={t("bench.section.temperament")}>
				{TRAITS.filter(([id]) => state.temperament[id] !== undefined).map(
					([id, name]) => (
						<Row key={id} label={t(`bench.trait.${name}`)}>
							{percent(state.temperament[id] ?? 0)}
						</Row>
					),
				)}
			</Section>

			<Section title={t("bench.section.style")}>
				{STYLE.map((name) => (
					<Row key={name} label={t(`bench.style.${name}`)}>
						{number(state.style[name])}
					</Row>
				))}
			</Section>
		</div>
	);
}
