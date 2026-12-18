/**
 * Pflege-Aktionen (M1.4): wendet eine Aktion auf den Zustand an oder lehnt sie ab.
 * Reine Funktion. Die Aktion wirkt in der Uhr-Minute, in der der Zustand steht;
 * `simulate` (M1.9) rechnet vorher bis dorthin.
 *
 * Reihenfolge der Prüfungen: tot, Pause, noch im Ei – dann das Licht und das
 * Saubermachen, die auch im Schlaf gehen – dann Schlaf – dann die Regeln der einzelnen
 * Aktion.
 *
 * Platzhalter, nicht entschieden (siehe docs/stand.md): Ein verlorenes Spiel hebt die
 * Laune weniger als ein gewonnenes, ohne stolzen Moment. Loben außerhalb eines stolzen
 * Moments wird angenommen und bewirkt nichts. Wer krank ist, nimmt auch keinen Snack. Im
 * Schlaf geht auch Medizin nicht. Streicheln bei voller Laune verbraucht den Bonus der
 * Stunde.
 *
 * Entschieden: Licht aus geht ab der Zubettgehzeit; im Dunkeln schläft Mochipo dann ein
 * (AE1 a, der Takt in `tick.ts`). Saubermachen geht auch im Schlaf, ohne zu wecken (W4).
 * Ballspielen (`toy`) zählt jeden Treffer ohne Wartezeit: Ein paar Treffer heben die
 * Laune um einen Punkt, und jeder Treffer zählt als Zuwendung (AH).
 *
 * Gewürfelt wird beim Snack (jeder über dem Limit kann krank machen, M1.6), bei Flecken
 * vom Spielen und Naschen (AE2) und beim Abstand weiterer Häufchen (AE3).
 */
import { BALANCE, type Balance } from "./balance";
import { develop } from "./evolve";
import { activityOf, CATALOG, hasNeeds, stageOf } from "./forms";
import { maybeSick, settle } from "./health";
import { chose, liked } from "./likes";
import { CHANNELS, rand } from "./random";
import { isBedtime, isSleepTime, isTired } from "./sleep";
import { tallyOf } from "./state";
import { localDay, minuteOfDay } from "./time";
import { isEvening } from "./traits";
import type {
	CareAction,
	Catalog,
	DailyLesson,
	Level,
	Pet,
	PetState,
	StageDef,
	StyleCounters,
} from "./types";
import { changedWeight, weightBand } from "./weight";
import {
	DEFERRED,
	HOLDOUT,
	holdsOut,
	noticeWhining,
	refuses,
	startWhining,
	trained,
} from "./whining";

/** Warum Mochipo eine Aktion nicht annimmt. Stabile IDs, die Szene reagiert darauf. */
export type Refusal =
	| "dead"
	| "paused"
	| "unhatched"
	| "asleep"
	| "sick"
	| "full"
	| "not-sick"
	| "not-tired"
	| "no-change"
	| "nothing-to-clean"
	| "nothing-to-wash"
	/** Nach dem Nachgeben lässt Mochipo das eine Weile nicht zu (M3.15). */
	| "refuses"
	| "critical"
	| "not-paused"
	| "unknown";

export type ActionResult =
	| { readonly ok: true; readonly state: PetState }
	| { readonly ok: false; readonly reason: Refusal };

type Who = Pick<Pet, "createdAt" | "seed">;

/**
 * Verdauung nach einer Mahlzeit (AE3): Wartet noch nichts, kommt das Häufchen nach
 * `poopAfter` Minuten; sonst so viele Minuten nach dem zuletzt erwarteten, wie gewürfelt.
 */
function digest(
	state: PetState,
	poopAfter: number,
	pet: Who,
	balance: Balance,
): number[] {
	if (state.digestion.length === 0) return [poopAfter];
	const [from, to] = balance.poopSpacingMinutes;
	const roll = rand(
		pet.seed,
		state.minute,
		CHANNELS.poopSpacing,
		state.digestion.length,
	);
	const spacing = from + Math.floor(roll * (to - from + 1));
	return [...state.digestion, Math.max(...state.digestion) + spacing];
}

/**
 * Spielen und Naschen machen manchmal einen Fleck (AE2). Gewürfelt mit laufender Nummer,
 * damit mehrere Würfe in einer Minute je für sich zählen.
 */
function soil(
	state: PetState,
	pet: Who,
	chance: number,
	balance: Balance,
): PetState {
	const roll = rand(pet.seed, state.minute, CHANNELS.dirt, state.dirtRolls);
	const spots =
		roll < chance
			? Math.min(balance.dirt.maxSpots, state.spots + 1)
			: state.spots;
	return { ...state, spots, dirtRolls: state.dirtRolls + 1 };
}

/** Will Mochipo gerade getröstet werden (M3.22, nach einem verlorenen Spiel)? */
export const wantsComfort = (
	state: Pick<PetState, "minute" | "comfortUntil">,
) => state.comfortUntil !== null && state.minute < state.comfortUntil;

/**
 * Ein Faktor der Erziehung zählt (M3.22, BG): höchstens einmal je Ortstag. Springt der Tag
 * durch eine Zeitumstellung zurück, zählt er nicht noch einmal. Die Szene zeigt dazu ein
 * Sternchen (`lesson`).
 */
function learned(
	state: PetState,
	kind: DailyLesson,
	pet: Who,
	balance: Balance,
): PetState {
	const day = localDay(pet, state.minute, state.utcOffsetMinutes);
	const last = state.lessonDays[kind];
	if (last !== undefined && day <= last) return state;
	return {
		...trained(state, balance.discipline.daily[kind], balance),
		lessonDays: { ...state.lessonDays, [kind]: day },
		lesson: { kind, minute: state.minute },
	};
}

/** Läuft gerade ein „stolzer Moment“, in dem Loben zählt? */
export const isProud = (state: Pick<PetState, "minute" | "proudUntil">) =>
	state.proudUntil !== null && state.minute < state.proudUntil;

const raise = (level: Level, by: number, balance: Balance): Level =>
	Math.max(0, Math.min(balance.maxLevel, level + by)) as Level;

/** Zählt eine Pflege für den Spielstil mit, samt der Frage, ob es Abend ist. */
function counted(
	state: PetState,
	pet: Who,
	balance: Balance,
	also: Partial<StyleCounters> = {},
): PetState {
	const evening = isEvening(
		minuteOfDay(pet, state.minute, state.utcOffsetMinutes),
		balance,
	);
	return {
		...state,
		style: {
			...state.style,
			...also,
			careTotal: state.style.careTotal + 1,
			careEvening: state.style.careEvening + (evening ? 1 : 0),
		},
	};
}

/** Zuwendung: Jeder Kalendertag am Ort zählt einmal – in der Stufe der ersten Zuwendung des Tages. */
function cherished(state: PetState, pet: Who): PetState {
	const day = localDay(pet, state.minute, state.utcOffsetMinutes);
	// Springt der Tag durch eine Zeitumstellung zurück, zählt er nicht noch einmal.
	if (state.lastAffectionDay !== null && day <= state.lastAffectionDay)
		return state;
	const tally = tallyOf(state, state.stage);
	return {
		...state,
		lastAffectionDay: day,
		tallies: {
			...state.tallies,
			[state.stage]: { ...tally, affectionDays: tally.affectionDays + 1 },
		},
	};
}

/**
 * Nein beim Quengeln (M3.15, BD): Die Erziehung wächst, Mochipo schmollt kurz und beruhigt
 * sich – ein stolzer Moment, in dem Loben zählt. Der verweigerte Handgriff geschieht doch.
 */
function sayNo(
	state: PetState,
	pet: Who,
	stage: StageDef,
	catalog: Catalog,
	balance: Balance,
): PetState {
	const wants = state.whining?.wants;
	const calm: PetState = {
		...trained(state, balance.discipline.no, balance),
		whining: null,
		proudUntil: state.minute + balance.discipline.proudMinutes,
		lesson: { kind: "no", minute: state.minute },
	};
	const deferred = wants === undefined ? null : DEFERRED[wants];
	if (deferred === null) return calm;
	const done = act(
		calm,
		{ at: 0, kind: deferred },
		pet,
		stage,
		catalog,
		balance,
		false,
	);
	return typeof done === "string" ? calm : done;
}

/** Nachgeben (M3.15, BD): Mochipo bekommt, was es wollte – mit der natürlichen Folge. */
function giveIn(
	state: PetState,
	pet: Who,
	stage: StageDef,
	catalog: Catalog,
	balance: Balance,
): PetState | Refusal {
	const wants = state.whining?.wants;
	if (wants === undefined) return "no-change";
	const spoilt: PetState = {
		...trained(state, balance.discipline.giveIn, balance),
		whining: null,
	};
	const { stayUpMinutes, holdoutMinutes } = balance.whining;
	if (wants === "snack") {
		const snacked = act(
			spoilt,
			{ at: 0, kind: "snack" },
			pet,
			stage,
			catalog,
			balance,
			false,
		);
		return typeof snacked === "string" ? spoilt : snacked;
	}
	if (wants === "stay-up")
		return {
			...spoilt,
			lightOn: true,
			stayUpUntil: state.minute + stayUpMinutes,
		};
	const kind = HOLDOUT[wants];
	if (kind === undefined) return spoilt;
	return {
		...spoilt,
		holdout: { ...spoilt.holdout, [kind]: state.minute + holdoutMinutes[kind] },
	};
}

/**
 * @param mayRefuse darf Mochipo den Handgriff verweigern (M3.15)? Nicht, wenn er nach einem
 *   Nein nachgeholt wird.
 */
function act(
	state: PetState,
	action: CareAction,
	pet: Who,
	stage: StageDef,
	catalog: Catalog,
	balance: Balance,
	mayRefuse = true,
): PetState | Refusal {
	const { care, discipline } = balance;
	const { style } = state;

	// Quengelt Mochipo gegen genau diesen Handgriff, ist ihn noch einmal zu versuchen ein Nein
	if (
		state.whining &&
		!state.asleep &&
		DEFERRED[state.whining.wants] === action.kind
	)
		return sayNo(state, pet, stage, catalog, balance);

	// Das Licht lässt sich auch bedienen, während Mochipo schläft.
	if (action.kind === "light-off") {
		if (!state.lightOn) return "no-change";
		// Ab der Zubettgehzeit darf das Licht aus; im Dunkeln schläft Mochipo dann ein (AE1 a)
		const sleepTime = isSleepTime(state, pet, state.minute, catalog);
		const bedtime =
			state.asleep || sleepTime || isBedtime(state, pet, catalog, balance);
		if (!bedtime) return "not-tired";
		// Zur Schlafenszeit will es manchmal weiterspielen (M3.15, K3); nicht, solange es nach
		// dem Nachgeben ohnehin noch wach bleibt
		const stayingUp =
			state.stayUpUntil !== null && state.minute < state.stayUpUntil;
		if (
			mayRefuse &&
			!state.asleep &&
			!stayingUp &&
			(sleepTime || isTired(state, pet, catalog, balance)) &&
			refuses(state, "stay-up", pet, catalog, balance)
		)
			return startWhining(state, "stay-up", true);
		const dark: PetState = {
			...state,
			lightOn: false,
			timers: { ...state.timers, lightOnAsleepMinutes: 0 },
		};
		// Rechtzeitig ins Bett gebracht, noch vor der Schlafzeit (M3.22). Nicht nach einem Nein
		// (es zählt schon als Nein) und nicht nach dem Nachgeben (rechtzeitig ist das nicht)
		return state.asleep || sleepTime || stayingUp || !mayRefuse
			? dark
			: learned(dark, "bedtime", pet, balance);
	}
	if (action.kind === "light-on")
		return state.lightOn ? "no-change" : { ...state, lightOn: true };

	// Saubermachen geht auch im Schlaf, leise, ohne zu wecken (Philipp, 2026-12-17, W4)
	if (state.asleep && action.kind !== "clean") return "asleep";

	switch (action.kind) {
		case "meal": {
			if (state.illness) return "sick";
			if (state.fullness >= balance.maxLevel) return "full";
			// Die erste Mahlzeit des Tages, ohne vorher zu naschen, zählt für die Erziehung (M3.22, BI)
			const day = localDay(pet, state.minute, state.utcOffsetMinutes);
			const first = state.lastEatenDay === null || day > state.lastEatenDay;
			const ate: PetState = {
				...changedWeight(state, care.meal.weightPercent, catalog, balance),
				lastEatenDay: Math.max(day, state.lastEatenDay ?? day),
			};
			const fed = first ? learned(ate, "meal", pet, balance) : ate;
			return counted(
				{
					...fed,
					fullness: raise(state.fullness, care.meal.fullness, balance),
					digestion:
						stage.poopAfterMinutes === null
							? state.digestion
							: digest(state, stage.poopAfterMinutes, pet, balance),
				},
				pet,
				balance,
				{ meals: style.meals + 1 },
			);
		}
		case "snack": {
			if (state.illness) return "sick";
			const {
				snackWindowMinutes,
				snackLimitWhenRound,
				chancePerSnackOverLimit,
			} = balance.sickness;
			// Ein rundliches Mochipo verträgt weniger Kuchen (M2.18, AS4 a) und ist danach
			// schneller wieder hungrig (AU3): Ein Teil des Wegs zur nächsten Stufe ist gegangen
			const round = weightBand(state, catalog, balance) === "round";
			const snackLimit = round
				? snackLimitWhenRound
				: balance.sickness.snackLimit;
			const way =
				stage.fullnessEveryMinutes === null
					? 0
					: stage.fullnessEveryMinutes * 100;
			const fullnessProgress = round
				? Math.min(
						Math.max(0, way - 1),
						state.timers.fullnessProgress + care.snack.roundHungerShare * way,
					)
				: state.timers.fullnessProgress;
			const recent = state.recentSnacks.filter(
				(minute) => minute > state.minute - snackWindowMinutes,
			);
			const snacked = counted(
				{
					// Naschen krümelt manchmal (AE2)
					...soil(
						changedWeight(state, care.snack.weightPercent, catalog, balance),
						pet,
						balance.dirt.perSnack,
						balance,
					),
					fullness: raise(state.fullness, care.snack.fullness, balance),
					mood: raise(state.mood, care.snack.mood, balance),
					recentSnacks: [...recent, state.minute],
					lastEatenDay: Math.max(
						state.lastEatenDay ?? Number.NEGATIVE_INFINITY,
						localDay(pet, state.minute, state.utcOffsetMinutes),
					),
					timers: { ...state.timers, fullnessProgress },
				},
				pet,
				balance,
				{ snacks: style.snacks + 1 },
			);
			// Jeder Snack über dem Limit kann krank machen; mehrere in einer Minute
			// würfeln jeder für sich.
			if (snacked.recentSnacks.length <= snackLimit) return snacked;
			const sameMinute = recent.filter((m) => m === state.minute).length;
			return maybeSick(
				snacked,
				pet,
				state.minute,
				CHANNELS.sicknessFromSnack,
				chancePerSnackOverLimit,
				sameMinute,
				balance,
			);
		}
		case "play": {
			if (state.illness) return "sick";
			const won = action.result === "won";
			const effect = won ? care.playWon : care.playLost;
			// Das Küchenspiel ändert das Gewicht nicht (M3.23, BO)
			const still = activityOf("play", action.activity, catalog)?.keepsWeight;
			return cherished(
				counted(
					{
						...soil(
							still
								? state
								: changedWeight(state, effect.weightPercent, catalog, balance),
							pet,
							balance.dirt.perGame,
							balance,
						),
						mood: raise(state.mood, effect.mood, balance),
						// Gewonnen: ein stolzer Moment. Verloren: Mochipo will getröstet werden (M3.22)
						proudUntil: won ? state.minute + discipline.proudMinutes : null,
						comfortUntil: won ? null : state.minute + discipline.comfortMinutes,
					},
					pet,
					balance,
					{ plays: style.plays + 1 },
				),
				pet,
			);
		}
		case "clean":
			if (state.poops === 0) return "nothing-to-clean";
			return counted({ ...state, poops: 0 }, pet, balance);
		case "wash":
			if (state.spots === 0) return "nothing-to-wash";
			if (holdsOut(state, "wash")) return "refuses";
			if (mayRefuse && refuses(state, "no-bath", pet, catalog, balance))
				return startWhining(state, "no-bath", true);
			return counted({ ...state, spots: state.spots - 1 }, pet, balance);
		case "medicine": {
			if (!state.illness) return "not-sick";
			if (holdsOut(state, "medicine")) return "refuses";
			if (mayRefuse && refuses(state, "no-medicine", pet, catalog, balance))
				return startWhining(state, "no-medicine", true);
			const dosesLeft = state.illness.dosesLeft - 1;
			return counted(
				{
					...state,
					illness: dosesLeft > 0 ? { dosesLeft } : null,
					proudUntil: state.minute + discipline.proudMinutes,
				},
				pet,
				balance,
			);
		}
		case "praise": {
			const praised = cherished(state, pet);
			if (!isProud(state)) return praised;
			// Loben zählt höchstens einmal je Stunde (M3.15, BD) und dreimal am Tag (M3.22, BI);
			// der Moment endet trotzdem
			const day = localDay(pet, state.minute, state.utcOffsetMinutes);
			const today =
				state.praisesOn !== null && day <= state.praisesOn.day
					? state.praisesOn.count
					: 0;
			const counts =
				today < discipline.praisePerDay &&
				(state.lastPraiseAt === null ||
					state.minute - state.lastPraiseAt >= discipline.praiseEveryMinutes);
			return counts
				? {
						...trained(praised, discipline.praise, balance),
						proudUntil: null,
						lastPraiseAt: state.minute,
						praisesOn: {
							day: Math.max(day, state.praisesOn?.day ?? day),
							count: today + 1,
						},
					}
				: { ...praised, proudUntil: null };
		}
		case "scold":
			// Ohne Quengeln ändert ein Nein nichts – etwa ein ✕, dessen Quengeln eben endete
			return state.whining
				? sayNo(state, pet, stage, catalog, balance)
				: "no-change";
		case "give-in":
			return giveIn(state, pet, stage, catalog, balance);
		case "stroke": {
			// Nach einem verlorenen Spiel tröstet Streicheln (M3.22, BI)
			const stroked = wantsComfort(state)
				? learned(
						{ ...cherished(state, pet), comfortUntil: null },
						"comfort",
						pet,
						balance,
					)
				: cherished(state, pet);
			const due =
				state.lastStrokeAt === null ||
				state.minute - state.lastStrokeAt >= care.stroke.bonusEveryMinutes;
			if (!due) return stroked;
			const tally = tallyOf(stroked, state.stage);
			return counted(
				{
					...stroked,
					mood: raise(state.mood, care.stroke.mood, balance),
					lastStrokeAt: state.minute,
					tallies: {
						...stroked.tallies,
						[state.stage]: { ...tally, strokes: tally.strokes + 1 },
					},
				},
				pet,
				balance,
				{ strokes: style.strokes + 1 },
			);
		}
		case "toy": {
			if (state.illness) return "sick";
			// Jeder Treffer zählt; alle `hitsPerMood` Treffer ein Punkt Laune (AH). Als Pflege
			// (Spielstil, Abend) zählt nur der volle Punkt, sonst ließe sich der Stil mit
			// Bällen hochtreiben
			const played = soil(
				// Jeder Treffer nimmt etwas ab (M2.18, AU1)
				changedWeight(
					cherished(state, pet),
					care.toy.weightPercent,
					catalog,
					balance,
				),
				pet,
				balance.dirt.perToyHit,
				balance,
			);
			const hits = state.toyHits + 1;
			if (hits < care.toy.hitsPerMood) return { ...played, toyHits: hits };
			return counted(
				{
					...played,
					mood: raise(state.mood, care.toy.mood, balance),
					toyHits: 0,
				},
				pet,
				balance,
			);
		}
		case "exercise":
			// Eine gelungene Übung auf der Turnmatte nimmt ab wie ein Spiel (M2.18, AU1), ist
			// Zuwendung wie ein Streicheln (M3.13) und zählt für die Erziehung (M3.22)
			if (state.illness) return "sick";
			return counted(
				{
					...changedWeight(
						learned(cherished(state, pet), "trick", pet, balance),
						care.exercise.weightPercent,
						catalog,
						balance,
					),
					mood: raise(state.mood, care.exercise.mood, balance),
				},
				pet,
				balance,
			);
		default:
			// Eine Aktion aus einer neueren Version: überspringen statt abstürzen.
			return "unknown";
	}
}

/**
 * Vorlieben (M3.13, AX1): Was als freiwillige Freude zählt, bucht seine Beschäftigung aus
 * dem Katalog. Gezählt wird, was auch der Spielstil zählt: ein Spiel, ein Kuchen, ein
 * gezähltes Streicheln (höchstens eins je Stunde), ein voller Punkt beim Ballspielen; dazu
 * jede Übung und jeder abgewaschene Fleck. Bei der Mahlzeit zählt das gewählte Gericht (AX3).
 */
function joyOf(
	before: PetState,
	after: PetState,
	action: CareAction,
	catalog: Catalog,
	balance: Balance,
): PetState {
	const was = before.style;
	const now = after.style;
	const like = () => liked(after, action, catalog, balance);
	switch (action.kind) {
		case "meal":
			// Das gewählte Gericht zählt; zahlt es laut Katalog auf eine Vorliebe ein, auch die
			return now.meals > was.meals
				? chose(
						liked(after, action, catalog, balance),
						action.activity,
						catalog,
					)
				: after;
		case "play":
			return now.plays > was.plays ? like() : after;
		case "snack":
			return now.snacks > was.snacks ? like() : after;
		case "stroke":
			return now.strokes > was.strokes ? like() : after;
		case "toy":
			return now.careTotal > was.careTotal ? like() : after;
		case "exercise":
		case "wash":
			return like();
		default:
			// Neue Arten: zählen über den Katalog, sobald sie dort stehen
			return like();
	}
}

export function applyAction(
	state: PetState,
	action: CareAction,
	pet: Who,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): ActionResult {
	if (state.death) return { ok: false, reason: "dead" };
	if (state.vacation) return { ok: false, reason: "paused" };
	const stage = stageOf(state.stage, catalog);
	// Hilfe des Spielers verkürzt die Stufe – beim Ei ist das alles, was geht.
	const help = Object.hasOwn(stage.help ?? {}, action.kind)
		? (stage.help?.[action.kind] ?? 0)
		: 0;
	if (!hasNeeds(stage)) {
		if (help === 0) return { ok: false, reason: "unhatched" };
		// Reicht die Hilfe, schlüpft das Ei sofort – nicht erst mit der nächsten Minute.
		const helped = { ...state, stageCredit: state.stageCredit + help };
		return { ok: true, state: develop(helped, pet, catalog, balance) };
	}

	// Wer etwas tut, ist da – und sieht, falls Mochipo quengelt. Eine abgelehnte
	// Aktion zählt dafür nicht: Sie hinterlässt keinen neuen Zustand.
	const result = act(
		noticeWhining(state),
		action,
		pet,
		stage,
		catalog,
		balance,
	);
	if (typeof result === "string") return { ok: false, reason: result };
	// Verweigert Mochipo den Handgriff (M3.15), ist nichts geschehen, das Freude macht
	const refused = result.whining !== null && state.whining === null;
	const settled = settle(
		refused ? result : joyOf(state, result, action, catalog, balance),
		balance,
	);
	return {
		ok: true,
		state:
			help > 0
				? { ...settled, stageCredit: settled.stageCredit + help }
				: settled,
	};
}
