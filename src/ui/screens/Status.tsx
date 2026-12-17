import type { ComponentType } from "preact";
import type { PetState, StageId } from "../../core/types";
import { fmt, t } from "../../i18n";
import type { Game } from "../game/game";
import {
	ageOf,
	disciplineParts,
	seenState,
	stagePath,
	stageProgress,
	type WeightBand,
	weightOf,
} from "../game/status";
import {
	BodyShape,
	IconAge,
	IconDiscipline,
	IconWeight,
	StageBigBud,
	StageBloom,
	StageBud,
	StageEgg,
	StageLeaves,
	StageSeed,
	StageSprout,
} from "../icons";
import type { ScreenProps } from "../nav";
import { ScreenFrame } from "./ScreenFrame";
import "./status.css";

/** Blättchen je Stufe, wie an der Figur (M3.12). Die Reifeform zeigt bei den Erwachsenen die Blüte. */
const STAGE_ICONS: Readonly<Record<string, ComponentType>> = {
	egg: StageEgg,
	baby: StageSprout,
	child: StageLeaves,
	teen: StageBud,
	adult: StageBigBud,
	senior: StageSeed,
};

/** Stufen mit Namen für die Vorlesehilfe; eine unbekannte Stufe bleibt ohne Namen. */
const STAGE_NAMES = {
	egg: () => t("status.stage.egg"),
	baby: () => t("status.stage.baby"),
	child: () => t("status.stage.child"),
	teen: () => t("status.stage.teen"),
	adult: () => t("status.stage.adult"),
	senior: () => t("status.stage.senior"),
} as const satisfies Record<string, () => string>;

/** Umrisse der drei Bereiche der Gewichtsskala: schlank, gut, rundlich. */
const SHAPES: Readonly<Record<WeightBand, { width: number; height: number }>> =
	{
		light: { width: 4.6, height: 10 },
		fine: { width: 6.8, height: 8.5 },
		round: { width: 9.5, height: 7.5 },
	};

const BLOOM = "bloom";

function stageName(state: PetState): string {
	if (state.stage === "adult" && state.growths.includes(BLOOM))
		return t("status.stage.bloom");
	const name = STAGE_NAMES[state.stage as keyof typeof STAGE_NAMES];
	return name ? name() : "";
}

function iconOf(stage: StageId, state: PetState): ComponentType {
	if (stage === "adult" && state.growths.includes(BLOOM)) return StageBloom;
	return STAGE_ICONS[stage] ?? StageEgg;
}

/** Der Weg durch die Stufen: erreichte kräftig, die aktuelle hervorgehoben, kommende blass. */
function Stages(props: { state: PetState; waiting: boolean }) {
	const { state } = props;
	const path = stagePath();
	const now = path.indexOf(state.stage);
	// Wartet der Moment noch (offline), ist die gesehene Stufe voll
	const progress = props.waiting ? 1 : stageProgress(state);
	const name = stageName(state);
	const label =
		progress === null
			? t("status.stages", { stage: name })
			: t("status.stagesProgress", {
					stage: name,
					percent: fmt.number(Math.floor(progress * 100)),
				});
	return (
		<div
			class="status-stages"
			role="img"
			aria-label={label}
			style={`--reach:${(now / Math.max(1, path.length - 1)).toFixed(3)}`}
		>
			{path.map((stage, index) => {
				const Icon = iconOf(stage, state);
				const step = index < now ? "past" : index === now ? "now" : "next";
				return (
					<span key={stage} class="status-stage" data-step={step}>
						<Icon />
						{step === "now" && progress !== null && (
							<span
								class="status-progress"
								style={`--done:${progress.toFixed(3)}`}
							/>
						)}
					</span>
				);
			})}
		</div>
	);
}

function ageText(state: PetState): string {
	const age = ageOf(state);
	if (age.unit === "egg") return t("status.age.egg");
	return age.unit === "hours"
		? t("status.age.hours", { count: age.count })
		: t("status.age.days", { count: age.count });
}

function Weight(props: { state: PetState }) {
	const weight = weightOf(props.state);
	return (
		<>
			<span class="status-value">
				<span class="visually-hidden">{t("status.weight.label")}: </span>
				{t("status.weight.grams", { grams: fmt.number(weight.grams) })}
				<span class="visually-hidden">
					{", "}
					{t(`status.weight.${weight.band}`)}
				</span>
			</span>
			<span class="status-scale" aria-hidden="true">
				{(["light", "fine", "round"] as const).map((band) => (
					<span key={band} data-band={band} data-on={band === weight.band}>
						<BodyShape {...SHAPES[band]} />
					</span>
				))}
				<span
					class="status-pointer"
					style={`--at:${weight.scale.toFixed(3)}`}
				/>
			</span>
		</>
	);
}

function Discipline(props: { state: PetState }) {
	const parts = disciplineParts(props.state.discipline);
	return (
		<>
			<span class="visually-hidden">
				{t("status.discipline.label")}:{" "}
				{t("status.discipline.value", {
					percent: fmt.number(Math.round(props.state.discipline)),
				})}
			</span>
			<span class="status-parts" aria-hidden="true">
				{parts.map((fill, index) => (
					<span key={index} style={`--fill:${fill.toFixed(3)}`} />
				))}
			</span>
		</>
	);
}

/**
 * Status (M2.5), entschieden am 2026-12-17 (K in docs/stand.md): Er zeigt, was sonst
 * nirgends steht – Stufe als Weg aus Blättchen, Alter, Gewicht am Normalgewicht der Stufe,
 * Erziehung in vier Abschnitten. Sattheit und Laune stehen schon in den Blasen. Die Karte
 * klappt unter dem Herz auf; Mochipo bleibt sichtbar und lässt sich weiter anfassen.
 */
export function Status({ nav, game }: ScreenProps & { game: Game }) {
	const pet = game.session.pet.value;
	const core = game.session.state.value;
	const seen = core ? seenState(core, pet?.shown) : undefined;
	const state = seen?.state;
	const egg = state?.stage === "egg";
	return (
		<ScreenFrame
			id="status"
			nav={nav}
			title={pet?.name ?? t("status.unnamed")}
			keepOpen={(event) => {
				// Wer Mochipo anfasst, will die Karte nicht schließen
				const body = game.stage.value?.locate()?.body;
				return (
					body !== undefined &&
					event.clientX >= body.left &&
					event.clientX <= body.right &&
					event.clientY >= body.top &&
					event.clientY <= body.bottom
				);
			}}
		>
			{state ? (
				<div class="status">
					<Stages state={state} waiting={seen?.waiting ?? false} />
					<ul class="status-rows">
						<li>
							<IconAge />
							<span class="status-value">
								<span class="visually-hidden">{t("status.age.label")}: </span>
								{ageText(state)}
							</span>
						</li>
						{!egg && (
							<li>
								<IconWeight />
								<Weight state={state} />
							</li>
						)}
						{!egg && (
							<li>
								<IconDiscipline />
								<Discipline state={state} />
							</li>
						)}
					</ul>
				</div>
			) : (
				false
			)}
		</ScreenFrame>
	);
}
