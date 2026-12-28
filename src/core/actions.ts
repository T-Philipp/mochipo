/**
 * Pflege-Aktionen: wendet eine Aktion auf den Zustand an oder lehnt sie ab. Reine
 * Funktion. Die Aktion wirkt in der Uhr-Minute, in der der Zustand steht; `simulate`
 * rechnet vorher bis dorthin.
 *
 * Reihenfolge der Prüfungen: tot, Pause, noch im Ei – dann das Quengeln (derselbe
 * Handgriff noch einmal ist ein Nein) – dann das Licht und das Saubermachen, die auch im
 * Schlaf gehen – dann Schlaf – dann die Regeln der einzelnen Aktion.
 *
 * Annahme, nicht entschieden (siehe docs/stand.md): Ein verlorenes Spiel hebt die Laune
 * weniger als ein gewonnenes, ohne stolzen Moment. Loben außerhalb eines stolzen Moments
 * wird angenommen und zählt nur als Zuwendung des Tages. Wer krank ist, nimmt auch keinen
 * Snack. Im Schlaf geht auch Medizin nicht. Streicheln bei voller Laune verbraucht den
 * Bonus der Stunde.
 *
 * Entschieden: Licht aus geht ab der Zubettgehzeit; im Dunkeln schläft Mochipo dann ein
 * (der Takt in `tick.ts`). Saubermachen geht auch im Schlaf, ohne zu wecken. Ballspielen
 * (`toy`) zählt jeden Treffer ohne Wartezeit: Ein paar Treffer heben die Laune um einen
 * Punkt, und jeder Treffer zählt als Zuwendung.
 *
 * Gewürfelt wird beim Snack (jeder über dem Limit kann krank machen), bei Flecken vom
 * Spielen und Naschen, beim Abstand weiterer Häufchen und beim Verweigern (`whining.ts`).
 */
import { BALANCE, type Balance } from "./balance";
import { develop } from "./evolve";
import { activityOf, CATALOG, hasNeeds, stageOf } from "./forms";
import { maybeSick, settle } from "./health";
import { chose, liked, strokeCounts } from "./likes";
import { clamp } from "./math";
import { CHANNELS, rand } from "./random";
import { isSleepTime, isTired, mayGoToBed } from "./sleep";
import { holdsOut, isProud, isStayingUp, tallied, wantsComfort } from "./state";
import { wayOf } from "./tick";
import { countedOn, countOn, dayOf, sameDay, timeOf } from "./time";
import { isEvening } from "./traits";
import type {
	CareAction,
	Catalog,
	DailyLesson,
	Level,
	PetState,
	StageDef,
	StyleCounters,
	Who,
} from "./types";
import { changedWeight, weightBand } from "./weight";
import {
	DEFERRED,
	HOLDOUT,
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
	/** Nach dem Nachgeben lässt Mochipo das eine Weile nicht zu. */
	| "refuses"
	| "critical"
	| "not-paused"
	| "unknown";

export type ActionResult =
	| { readonly ok: true; readonly state: PetState }
	| { readonly ok: false; readonly reason: Refusal };

/** Was die Regel einer Aktion außer dem Zustand braucht. */
interface Context {
	readonly pet: Who;
	/** Die Stufe, in der der Zustand steht. */
	readonly stage: StageDef;
	readonly catalog: Catalog;
	readonly balance: Balance;
}

/** Der neue Zustand, oder warum die Aktion nicht geht. */
type Outcome = PetState | Refusal;

const isRefusal = (outcome: Outcome): outcome is Refusal =>
	typeof outcome === "string";

// ── Bausteine ────────────────────────────────────────────────────────────────

const raise = (level: Level, by: number, balance: Balance): Level =>
	clamp(level + by, 0, balance.maxLevel) as Level;

/**
 * Verdauung nach einer Mahlzeit: Wartet noch nichts, kommt das Häufchen nach
 * `poopAfter` Minuten; sonst so viele Minuten nach dem zuletzt erwarteten, wie gewürfelt.
 */
function digest(
	state: PetState,
	poopAfter: number,
	{ pet, balance }: Context,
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
 * Spielen und Naschen machen manchmal einen Fleck. Gewürfelt mit laufender Nummer,
 * damit mehrere Würfe in einer Minute je für sich zählen.
 */
function soil(
	state: PetState,
	chance: number,
	{ pet, balance }: Context,
): PetState {
	const roll = rand(pet.seed, state.minute, CHANNELS.dirt, state.dirtRolls);
	const spots =
		roll < chance
			? Math.min(balance.dirt.maxSpots, state.spots + 1)
			: state.spots;
	return { ...state, spots, dirtRolls: state.dirtRolls + 1 };
}

/**
 * Ein Faktor der Erziehung zählt: höchstens einmal je Ortstag. Die Szene zeigt dazu ein
 * Sternchen (`lesson`).
 */
function learned(
	state: PetState,
	kind: DailyLesson,
	{ pet, balance }: Context,
): PetState {
	const day = dayOf(state, pet);
	if (sameDay(day, state.lessonDays[kind])) return state;
	return {
		...trained(state, balance.discipline.daily[kind], balance),
		lessonDays: { ...state.lessonDays, [kind]: day },
		lesson: { kind, minute: state.minute },
	};
}

/** Zählt eine Pflege für den Spielstil mit, samt der Frage, ob es Abend ist. */
function counted(
	state: PetState,
	{ pet, balance }: Context,
	also: Partial<StyleCounters> = {},
): PetState {
	const evening = isEvening(timeOf(state, pet), balance);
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
function cherished(state: PetState, { pet }: Context): PetState {
	const day = dayOf(state, pet);
	if (sameDay(day, state.lastAffectionDay)) return state;
	return {
		...state,
		lastAffectionDay: day,
		tallies: tallied(state, "affectionDays"),
	};
}

/** Der Ortstag, an dem Mochipo zuletzt gegessen hat, wenn es jetzt isst. */
const eatenOn = (state: PetState, day: number): number =>
	Math.max(day, state.lastEatenDay ?? day);

// ── Quengeln: Nein und Nachgeben ─────────────────────────────────────────────

/**
 * Nein beim Quengeln: Die Erziehung wächst, Mochipo schmollt kurz und beruhigt sich – ein
 * stolzer Moment, in dem Loben zählt. Der verweigerte Handgriff geschieht doch.
 */
function sayNo(state: PetState, context: Context): PetState {
	const { discipline } = context.balance;
	const wants = state.whining?.wants;
	const calm: PetState = {
		...trained(state, discipline.no, context.balance),
		whining: null,
		proudUntil: state.minute + discipline.proudMinutes,
		lesson: { kind: "no", minute: state.minute },
	};
	const deferred = wants === undefined ? null : DEFERRED[wants];
	if (deferred === null) return calm;
	const done = act(calm, { at: 0, kind: deferred }, context, false);
	return isRefusal(done) ? calm : done;
}

/** Nachgeben: Mochipo bekommt, was es wollte – mit der natürlichen Folge. */
function giveIn(state: PetState, context: Context): Outcome {
	const { balance } = context;
	const wants = state.whining?.wants;
	if (wants === undefined) return "no-change";
	const spoilt: PetState = {
		...trained(state, balance.discipline.giveIn, balance),
		whining: null,
	};
	const { stayUpMinutes, holdoutMinutes } = balance.whining;
	if (wants === "snack") {
		const snacked = act(spoilt, { at: 0, kind: "snack" }, context, false);
		return isRefusal(snacked) ? spoilt : snacked;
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

// ── Die einzelnen Aktionen ───────────────────────────────────────────────────

/** @param mayRefuse wie bei `act` */
function lightOff(
	state: PetState,
	context: Context,
	mayRefuse: boolean,
): Outcome {
	const { pet, catalog, balance } = context;
	if (!state.lightOn) return "no-change";
	// Ab der Zubettgehzeit darf das Licht aus; im Dunkeln schläft Mochipo dann ein
	if (!mayGoToBed(state, pet, catalog, balance)) return "not-tired";
	const sleepTime = isSleepTime(state, pet, state.minute, catalog);
	// Zur Schlafenszeit will es manchmal weiterspielen; nicht, solange es nach dem
	// Nachgeben ohnehin noch wach bleibt
	const stayingUp = isStayingUp(state);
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
	// Rechtzeitig ins Bett gebracht, noch vor der Schlafzeit. Nicht nach einem Nein
	// (es zählt schon als Nein) und nicht nach dem Nachgeben (rechtzeitig ist das nicht)
	return state.asleep || sleepTime || stayingUp || !mayRefuse
		? dark
		: learned(dark, "bedtime", context);
}

function meal(state: PetState, context: Context): Outcome {
	const { pet, stage, catalog, balance } = context;
	const { care } = balance;
	if (state.illness) return "sick";
	if (state.fullness >= balance.maxLevel) return "full";
	// Die erste Mahlzeit des Tages, ohne vorher zu naschen, zählt für die Erziehung
	const day = dayOf(state, pet);
	const first = state.lastEatenDay === null || day > state.lastEatenDay;
	const ate: PetState = {
		...changedWeight(state, care.meal.weightPercent, catalog, balance),
		lastEatenDay: eatenOn(state, day),
	};
	const fed = first ? learned(ate, "meal", context) : ate;
	return counted(
		{
			...fed,
			fullness: raise(state.fullness, care.meal.fullness, balance),
			digestion:
				stage.poopAfterMinutes === null
					? state.digestion
					: digest(state, stage.poopAfterMinutes, context),
		},
		context,
		{ meals: state.style.meals + 1 },
	);
}

function snack(state: PetState, context: Context): Outcome {
	const { pet, stage, catalog, balance } = context;
	const { care } = balance;
	if (state.illness) return "sick";
	const { snackWindowMinutes, snackLimitWhenRound, chancePerSnackOverLimit } =
		balance.sickness;
	// Ein rundliches Mochipo verträgt weniger Kuchen und ist danach schneller wieder
	// hungrig: Ein Teil des Wegs zur nächsten Stufe Sattheit ist gegangen
	const round = weightBand(state, catalog, balance) === "round";
	const snackLimit = round ? snackLimitWhenRound : balance.sickness.snackLimit;
	const way =
		stage.fullnessEveryMinutes === null ? 0 : wayOf(stage.fullnessEveryMinutes);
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
			// Naschen krümelt manchmal
			...soil(
				changedWeight(state, care.snack.weightPercent, catalog, balance),
				balance.dirt.perSnack,
				context,
			),
			fullness: raise(state.fullness, care.snack.fullness, balance),
			mood: raise(state.mood, care.snack.mood, balance),
			recentSnacks: [...recent, state.minute],
			lastEatenDay: eatenOn(state, dayOf(state, pet)),
			timers: { ...state.timers, fullnessProgress },
		},
		context,
		{ snacks: state.style.snacks + 1 },
	);
	// Jeder Snack über dem Limit kann krank machen; mehrere in einer Minute
	// würfeln jeder für sich.
	if (snacked.recentSnacks.length <= snackLimit) return snacked;
	const sameMinute = recent.filter((minute) => minute === state.minute).length;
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

function play(
	state: PetState,
	action: Extract<CareAction, { kind: "play" }>,
	context: Context,
): Outcome {
	const { catalog, balance } = context;
	const { care, discipline } = balance;
	if (state.illness) return "sick";
	const won = action.result === "won";
	const effect = won ? care.playWon : care.playLost;
	// Das Küchenspiel ändert das Gewicht nicht
	const still = activityOf("play", action.activity, catalog)?.keepsWeight;
	return cherished(
		counted(
			{
				...soil(
					still
						? state
						: changedWeight(state, effect.weightPercent, catalog, balance),
					balance.dirt.perGame,
					context,
				),
				mood: raise(state.mood, effect.mood, balance),
				// Gewonnen: ein stolzer Moment. Verloren: Mochipo will getröstet werden
				proudUntil: won ? state.minute + discipline.proudMinutes : null,
				comfortUntil: won ? null : state.minute + discipline.comfortMinutes,
			},
			context,
			{ plays: state.style.plays + 1 },
		),
		context,
	);
}

function clean(state: PetState, context: Context): Outcome {
	if (state.poops === 0) return "nothing-to-clean";
	return counted({ ...state, poops: 0 }, context);
}

/** @param mayRefuse wie bei `act` */
function wash(state: PetState, context: Context, mayRefuse: boolean): Outcome {
	const { pet, catalog, balance } = context;
	if (state.spots === 0) return "nothing-to-wash";
	if (holdsOut(state, "wash")) return "refuses";
	if (mayRefuse && refuses(state, "no-bath", pet, catalog, balance))
		return startWhining(state, "no-bath", true);
	return counted({ ...state, spots: state.spots - 1 }, context);
}

/** @param mayRefuse wie bei `act` */
function medicine(
	state: PetState,
	context: Context,
	mayRefuse: boolean,
): Outcome {
	const { pet, catalog, balance } = context;
	if (!state.illness) return "not-sick";
	if (holdsOut(state, "medicine")) return "refuses";
	if (mayRefuse && refuses(state, "no-medicine", pet, catalog, balance))
		return startWhining(state, "no-medicine", true);
	const dosesLeft = state.illness.dosesLeft - 1;
	return counted(
		{
			...state,
			illness: dosesLeft > 0 ? { dosesLeft } : null,
			proudUntil: state.minute + balance.discipline.proudMinutes,
		},
		context,
	);
}

function praise(state: PetState, context: Context): Outcome {
	const { pet, balance } = context;
	const { discipline } = balance;
	const praised = cherished(state, context);
	if (!isProud(state)) return praised;
	// Loben zählt höchstens einmal je Stunde und ein paarmal am Tag; der Moment endet
	// trotzdem
	const day = dayOf(state, pet);
	const today = countOn(day, state.praisesOn);
	const counts =
		today < discipline.praisePerDay &&
		(state.lastPraiseAt === null ||
			state.minute - state.lastPraiseAt >= discipline.praiseEveryMinutes);
	return counts
		? {
				...trained(praised, discipline.praise, balance),
				proudUntil: null,
				lastPraiseAt: state.minute,
				praisesOn: countedOn(day, state.praisesOn),
			}
		: { ...praised, proudUntil: null };
}

function stroke(state: PetState, context: Context): Outcome {
	const { care } = context.balance;
	// Nach einem verlorenen Spiel tröstet Streicheln
	const stroked = wantsComfort(state)
		? learned(
				{ ...cherished(state, context), comfortUntil: null },
				"comfort",
				context,
			)
		: cherished(state, context);
	const due =
		state.lastStrokeAt === null ||
		state.minute - state.lastStrokeAt >= care.stroke.bonusEveryMinutes;
	if (!due) return stroked;
	return counted(
		{
			...stroked,
			mood: raise(state.mood, care.stroke.mood, context.balance),
			lastStrokeAt: state.minute,
			tallies: tallied(stroked, "strokes"),
		},
		context,
		{ strokes: state.style.strokes + 1 },
	);
}

function toy(state: PetState, context: Context): Outcome {
	const { catalog, balance } = context;
	const { care } = balance;
	if (state.illness) return "sick";
	// Jeder Treffer zählt; alle `hitsPerMood` Treffer ein Punkt Laune. Als Pflege
	// (Spielstil, Abend) zählt nur der volle Punkt, sonst ließe sich der Stil mit
	// Bällen hochtreiben
	const played = soil(
		// Jeder Treffer nimmt etwas ab
		changedWeight(
			cherished(state, context),
			care.toy.weightPercent,
			catalog,
			balance,
		),
		balance.dirt.perToyHit,
		context,
	);
	const hits = state.toyHits + 1;
	if (hits < care.toy.hitsPerMood) return { ...played, toyHits: hits };
	return counted(
		{
			...played,
			mood: raise(state.mood, care.toy.mood, balance),
			toyHits: 0,
		},
		context,
	);
}

/**
 * Eine gelungene Übung auf der Turnmatte nimmt ab wie ein Spiel, ist Zuwendung wie ein
 * Streicheln und zählt für die Erziehung.
 */
function exercise(state: PetState, context: Context): Outcome {
	const { catalog, balance } = context;
	const { care } = balance;
	if (state.illness) return "sick";
	return counted(
		{
			...changedWeight(
				learned(cherished(state, context), "trick", context),
				care.exercise.weightPercent,
				catalog,
				balance,
			),
			mood: raise(state.mood, care.exercise.mood, balance),
		},
		context,
	);
}

/**
 * Prüft, was für jede Aktion gilt (Quengeln, Licht, Schlaf), und übergibt dann an die
 * Regel der Aktion.
 *
 * @param mayRefuse darf Mochipo den Handgriff verweigern? Nicht, wenn er nach einem
 *   Nein nachgeholt wird.
 */
function act(
	state: PetState,
	action: CareAction,
	context: Context,
	mayRefuse = true,
): Outcome {
	// Quengelt Mochipo gegen genau diesen Handgriff, ist ihn noch einmal zu versuchen ein Nein
	if (
		state.whining &&
		!state.asleep &&
		DEFERRED[state.whining.wants] === action.kind
	)
		return sayNo(state, context);

	// Das Licht lässt sich auch bedienen, während Mochipo schläft.
	if (action.kind === "light-off") return lightOff(state, context, mayRefuse);
	if (action.kind === "light-on")
		return state.lightOn ? "no-change" : { ...state, lightOn: true };

	// Saubermachen geht auch im Schlaf, leise, ohne zu wecken
	if (state.asleep && action.kind !== "clean") return "asleep";

	switch (action.kind) {
		case "meal":
			return meal(state, context);
		case "snack":
			return snack(state, context);
		case "play":
			return play(state, action, context);
		case "clean":
			return clean(state, context);
		case "wash":
			return wash(state, context, mayRefuse);
		case "medicine":
			return medicine(state, context, mayRefuse);
		case "praise":
			return praise(state, context);
		case "scold":
			// Ohne Quengeln ändert ein Nein nichts – etwa ein ✕, dessen Quengeln eben endete
			return state.whining ? sayNo(state, context) : "no-change";
		case "give-in":
			return giveIn(state, context);
		case "stroke":
			return stroke(state, context);
		case "toy":
			return toy(state, context);
		case "exercise":
			return exercise(state, context);
		default:
			// Eine Aktion aus einer neueren Version: überspringen statt abstürzen.
			return "unknown";
	}
}

/**
 * Vorlieben: Was als freiwillige Freude zählt, bucht seine Beschäftigung aus dem Katalog.
 * Gezählt wird, was auch der Spielstil zählt: ein Spiel, ein Kuchen, ein gezähltes
 * Streicheln und ein voller Punkt beim Ballspielen (je höchstens eins je Stunde), schwächer
 * auch weiteres Streicheln in dieser Stunde; dazu jede
 * Übung und jeder abgewaschene Fleck. Bei der Mahlzeit zählt das gewählte Gericht.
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
	const { likes } = balance;
	const like = () => liked(after, action, catalog, balance);
	switch (action.kind) {
		case "meal":
			// Das gewählte Gericht zählt; zahlt es laut Katalog auf eine Vorliebe ein, auch die
			return now.meals > was.meals
				? chose(like(), action.activity, catalog)
				: after;
		case "play":
			return now.plays > was.plays ? like() : after;
		case "snack":
			return now.snacks > was.snacks ? like() : after;
		case "stroke":
			if (now.strokes > was.strokes) return { ...like(), strokesMore: 0 };
			// Viel Streicheln macht verschmust, auch wenn die Laune nur einmal je Stunde steigt
			return {
				...(strokeCounts(before.strokesMore, balance)
					? liked(
							after,
							action,
							catalog,
							balance,
							likes.strokeMore / likes.stroke,
						)
					: after),
				strokesMore: before.strokesMore + 1,
			};
		case "toy":
			return now.careTotal > was.careTotal &&
				(before.lastToyLikeAt === null ||
					after.minute - before.lastToyLikeAt >= likes.toyEveryMinutes)
				? { ...like(), lastToyLikeAt: after.minute }
				: after;
		default:
			// Übung und Waschen zählen immer; alles Weitere über den Katalog, sobald es
			// dort steht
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
	const outcome = act(noticeWhining(state), action, {
		pet,
		stage,
		catalog,
		balance,
	});
	if (isRefusal(outcome)) return { ok: false, reason: outcome };
	// Verweigert Mochipo den Handgriff, ist nichts geschehen, das Freude macht
	const refused = outcome.whining !== null && state.whining === null;
	const settled = settle(
		refused ? outcome : joyOf(state, outcome, action, catalog, balance),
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
