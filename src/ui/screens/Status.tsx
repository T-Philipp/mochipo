import type { ComponentType } from "preact";
import { useEffect, useState } from "preact/hooks";
import { BALANCE } from "../../core/balance";
import { stageOrder } from "../../core/forms";
import type { FormId, PetState, StageId } from "../../core/types";
import { fmt, t } from "../../i18n";
import { previewOf } from "../game/gallery";
import {
	ageOf,
	disciplineParts,
	favouritesOf,
	seenState,
	stageProgress,
	weightOf,
} from "../game/status";
import {
	BodyShape,
	IconAge,
	IconHeart,
	IconStar,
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

/** Blättchen je Stufe, wie an der Figur. Die Reifeform zeigt bei den Erwachsenen die Blüte. */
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

/**
 * Mochipo als Zeiger der Gewichtsskala: so viel schmaler oder breiter am linken und rechten
 * Ende der Skala (Platzhalter). Ohne Bild ein Umriss in derselben Breite.
 */
const POINTER_WIDTH = { least: 0.72, most: 1.32 } as const;
/** Ab so viel Erziehung leuchten die Sternchen, wie die Schwelle der Geheimform Stern. */
const STAR_FROM = BALANCE.secrets.starMinDiscipline;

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
	const path = stageOrder();
	const now = path.indexOf(state.stage);
	// Wartet der Moment noch (offline), ist die gesehene Stufe voll
	const progress = props.waiting ? 1 : stageProgress(state);
	const name = stageName(state);
	const label =
		progress === null
			? t("status.stages", { stage: name })
			: t("status.stagesProgress", {
					stage: name,
					percent: Math.floor(progress * 100),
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
						{/* Der Ring um die aktuelle Stufe füllt sich bis zur nächsten */}
						{/* Ohne feste Dauer (Erwachsen, Senior) und bei null nur die blasse Spur */}
						{step === "now" && (
							<svg class="status-ring" viewBox="0 0 56 56" aria-hidden="true">
								<circle cx="28" cy="28" r="25" pathLength={1} />
								{progress !== null && progress > 0 && (
									<circle
										cx="28"
										cy="28"
										r="25"
										pathLength={1}
										data-done
										stroke-dasharray={`${progress.toFixed(3)} 1`}
									/>
								)}
							</svg>
						)}
						<Icon />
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

/** Vorschaubild der gezeigten Form, für den Zeiger der Gewichtsskala; "" solange es lädt. */
function usePreview(form: FormId): string {
	const [src, setSrc] = useState("");
	useEffect(() => {
		let ended = false;
		// Bis das Bild der neuen Form da ist, der Umriss statt der alten Form
		setSrc("");
		void previewOf(form).then((found) => {
			if (!ended) setSrc(found);
		});
		return () => {
			ended = true;
		};
	}, [form]);
	return src;
}

/**
 * Gewicht: Zahl und eine Skala mit dem Bereich „gut“ in der Mitte. Darauf steht Mochipo
 * selbst, schmaler oder breiter je nach Gewicht, und rutscht mit. Die Silhouette gibt es nur hier.
 */
function Weight(props: { state: PetState }) {
	const weight = weightOf(props.state);
	const src = usePreview(props.state.form);
	const grams = t("status.weight.grams", { grams: weight.grams });
	const width =
		POINTER_WIDTH.least +
		(POINTER_WIDTH.most - POINTER_WIDTH.least) * weight.scale;
	return (
		<span class="status-weight">
			<span class="status-value">
				<span class="visually-hidden">
					{t("status.weight.spoken", {
						weight: grams,
						band: t(`status.weight.${weight.band}`),
					})}
				</span>
				<span aria-hidden="true">{grams}</span>
			</span>
			<span
				class="status-scale"
				aria-hidden="true"
				style={`--at:${weight.scale.toFixed(3)};--wide:${width.toFixed(3)}`}
			>
				<span class="status-pointer">
					{src ? (
						<img src={src} alt="" />
					) : (
						<BodyShape width={7} height={8.5} />
					)}
				</span>
			</span>
		</span>
	);
}

/** Erziehung: vier Sternchen füllen sich; ab der Schwelle der Geheimform Stern leuchten sie. */
function Discipline(props: { state: PetState }) {
	const parts = disciplineParts(props.state.discipline);
	const shining = props.state.discipline >= STAR_FROM;
	return (
		<>
			<span class="visually-hidden">
				{t("status.discipline.spoken", {
					percent: Math.round(props.state.discipline),
				})}
			</span>
			<span class="status-stars" aria-hidden="true" data-shining={shining}>
				{parts.map((fill, index) => (
					<span
						key={index}
						class="status-star"
						style={`--fill:${fill.toFixed(3)}`}
					>
						<IconStar />
						<IconStar />
					</span>
				))}
			</span>
		</>
	);
}

/** Was Mochipo gerade besonders mag, in Worten: So ahnt man, wohin es sich entwickelt. */
function Likes(props: { state: PetState }) {
	const names = favouritesOf(props.state).map((id) => t(`status.likes.${id}`));
	return (
		<span class="status-likes">
			<span class="status-label">{t("status.likes.label")}</span>
			<span class="status-value">
				{names.length > 0 ? fmt.list(names) : t("status.likes.none")}
			</span>
		</span>
	);
}

/**
 * Status: Er zeigt, was sonst nirgends steht. Die Stufe als Weg aus Blättchen mit einem Ring
 * um die aktuelle, darunter als Kacheln das Alter, das Gewicht mit Mochipo als Zeiger auf der
 * Skala um das Normalgewicht der Stufe, die Erziehung als vier Sternchen und was Mochipo
 * gerade besonders mag. Sattheit und Laune stehen schon in den Blasen. Die Karte klappt unter dem Herz auf; Mochipo bleibt
 * sichtbar und lässt sich weiter anfassen.
 */
export function Status({ nav, game }: ScreenProps) {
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
			{state && (
				<div class="status">
					<Stages state={state} waiting={seen?.waiting ?? false} />
					<ul class="status-rows">
						<li>
							<span class="tile" data-tone="orange">
								<IconAge />
							</span>
							<span class="status-value">
								<span class="visually-hidden">
									{t("status.age.spoken", { age: ageText(state) })}
								</span>
								<span aria-hidden="true">{ageText(state)}</span>
							</span>
						</li>
						{!egg && (
							<li>
								<span class="tile" data-tone="mint">
									<IconWeight />
								</span>
								<Weight state={state} />
							</li>
						)}
						{!egg && (
							<li>
								<span class="tile" data-tone="yellow">
									<IconStar />
								</span>
								<Discipline state={state} />
							</li>
						)}
						{!egg && (
							<li>
								<span class="tile" data-tone="pink">
									<IconHeart />
								</span>
								<Likes state={state} />
							</li>
						)}
					</ul>
				</div>
			)}
		</ScreenFrame>
	);
}
