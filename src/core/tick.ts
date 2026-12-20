/**
 * Der Minutentakt: rechnet den Zustand genau eine Minute weiter. Reine Funktion.
 *
 * Was in dieser Minute geschieht, in dieser Reihenfolge:
 * 1. Die vergangene Minute wirkt: Sattheit und Laune bauen ab (im Schlaf langsamer,
 *    solange jemand da ist schneller, sonst langsamer), wach läuft der Stoffwechsel
 *    (`weight.ts`), die Verdauung läuft, und fällige Häufchen erscheinen, solange jemand
 *    da ist. Die Fristen der Pflegefehler laufen weiter; ist eine voll, zählt ein Fehler
 *    (`mistakes.ts`). In wachen Minuten laufen auch die Fristen für Krankheit und den
 *    kritischen Zustand.
 * 2. Der neue Moment: Nach der Uhrzeit am Ort schläft Mochipo ein oder wacht auf; in der
 *    Zubettgehzeit schläft es auch bei ausgeschaltetem Licht ein. Beim Aufwachen geht das
 *    Licht von selbst an. Er steht vor den Folgen, damit die Entwicklung schon weiß, ob
 *    Mochipo wach ist.
 * 3. Folgen: Läuft die Frist im kritischen Zustand ab, stirbt Mochipo; ebenso, wenn
 *    die letzte Stufe des Lebens zu Ende ist. Sonst kann es sich entwickeln
 *    (`evolve.ts`), und ein gezählter Fehler bei Hunger oder Schmutz kann krank machen.
 *    Zu den Folgen gehört auch das Quengeln (`whining.ts`).
 * 4. Zähler und Gesundheit kommen in Einklang mit den Werten (`settle`).
 *
 * Annahme, nicht entschieden: Die Verdauung läuft im Schlaf normal weiter. Ist ein
 * Füllstand leer, beginnt seine Frist nach dem Auffüllen von vorn. Krank macht nur ein
 * Fehler, den der Deckel zählt.
 *
 * Tot oder im Urlaubs-Modus läuft nur die Uhr weiter. Die Pause endet nach ihrer
 * Höchstdauer von selbst (`vacation.ts`).
 */
import { BALANCE, type Balance } from "./balance";
import { develop } from "./evolve";
import { CATALOG, stageOf } from "./forms";
import { causeOfDeath, maybeSick, settle } from "./health";
import { stageIsOver } from "./lifespan";
import { neglect } from "./mistakes";
import { CHANNELS } from "./random";
import { isBedtime, isSleepTime } from "./sleep";
import { isPresent, isStayingUp } from "./state";
import type { Catalog, Level, PetState, PoopCount, Who } from "./types";
import { resume, vacationIsOver } from "./vacation";
import { metabolized } from "./weight";
import { whine } from "./whining";

/** Eine wache Minute zählt 100 Hundertstel. */
const AWAKE = 100;

/** Der Weg bis zum nächsten Abbau eines Füllstands, in Hundertstel Minuten. */
export const wayOf = (everyMinutes: number): number => everyMinutes * AWAKE;

/** Baut einen Füllstand ab, sobald der Weg dahin voll ist. */
function wearDown(
	level: Level,
	progress: number,
	everyMinutes: number | null,
	step: number,
): { level: Level; progress: number } {
	// Kein Abbau in dieser Stufe, oder schon leer: Der Weg beginnt später von vorn.
	if (everyMinutes === null || level === 0) return { level, progress: 0 };
	const next = progress + step;
	const full = wayOf(everyMinutes);
	return next >= full
		? { level: (level - 1) as Level, progress: next - full }
		: { level, progress: next };
}

export function tick(
	state: PetState,
	pet: Who,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): PetState {
	const minute = state.minute + 1;
	if (state.death) return { ...state, minute };
	if (state.vacation)
		// Die Pause endet nach ihrer Höchstdauer von selbst; gelebt wird ab der nächsten Minute.
		return vacationIsOver(state.vacation, minute, balance)
			? resume({ ...state, minute }, pet, catalog)
			: { ...state, minute };

	// 1. Die vergangene Minute
	const stage = stageOf(state.stage, catalog);
	// Ohne Besuch ruhiger: da schneller, weg langsamer; im Schlaf dazu gedämpft
	const base = state.asleep ? balance.sleep.decayPercent : AWAKE;
	const present = isPresent(state, minute);
	const step =
		(base *
			(present
				? balance.decayWhilePresentPercent
				: balance.decayWhileAwayPercent)) /
		100;
	const fullness = wearDown(
		state.fullness,
		state.timers.fullnessProgress,
		stage.fullnessEveryMinutes,
		step,
	);
	const mood = wearDown(
		state.mood,
		state.timers.moodProgress,
		stage.moodEveryMinutes,
		step,
	);

	// Häufchen erscheinen nur, während jemand da ist; sonst warten sie auf den nächsten
	// Besuch – Abwesenheit kostet nichts, und beim Öffnen gibt es etwas zu tun.
	// Während niemand da ist, läuft nur die Zeit bis zum ersten; die übrigen behalten ihren
	// Abstand und kommen verteilt über den Besuch, nicht alle beim Öffnen
	let { digestion, poops } = state;
	if (digestion.length > 0) {
		const waiting = digestion.map((minutes) => Math.max(0, minutes - 1));
		if (present) {
			const arrived = waiting.filter((minutes) => minutes <= 0).length;
			digestion = waiting.filter((minutes) => minutes > 0);
			poops = Math.min(balance.maxPoops, poops + arrived) as PoopCount;
		} else if (Math.min(...digestion) > 0) digestion = waiting;
	}

	const neglected = neglect(state, pet, minute, catalog, balance);
	const awake = !state.asleep;
	const sickMinutes =
		neglected.timers.sickMinutes + (awake && state.illness ? 1 : 0);
	const criticalMinutes =
		neglected.timers.criticalMinutes +
		(awake && state.health === "critical" ? 1 : 0);

	// 2. Der neue Moment: Schlafzeit, oder ins Bett gebracht (in der Zubettgehzeit bei
	// ausgeschaltetem Licht). Nach dem Nachgeben bleibt Mochipo noch wach, auch in der
	// Schlafzeit
	const stayingUp = isStayingUp(state, minute);
	const sleepTime = isSleepTime(state, pet, minute, catalog);
	// Ist das Aufbleiben vorbei, geht das Licht aus: Mochipo schläft im Dunkeln ein, ohne
	// Pflegefehler „Licht“ – die Folge des Nachgebens ist die zu kurze Nacht, nicht mehr
	const stayedUp =
		state.stayUpUntil !== null &&
		!stayingUp &&
		!state.asleep &&
		state.lightOn &&
		(sleepTime || isBedtime(state, pet, catalog, balance, minute));
	const lightOn = stayedUp ? false : state.lightOn;
	const asleep =
		!stayingUp &&
		(sleepTime ||
			(!lightOn && isBedtime(state, pet, catalog, balance, minute)));
	const fallsAsleep = asleep && !state.asleep;
	const wakesUp = !asleep && state.asleep;
	// Die Nacht war zu kurz: morgens müde und schlechter gelaunt
	const shortNight = wakesUp && state.stayUpUntil !== null;
	const { groggyMood, groggyMinutes } = balance.whining;

	let next: PetState = {
		...state,
		minute,
		livedMinutes: state.livedMinutes + 1,
		fullness: fullness.level,
		mood: shortNight
			? (Math.max(0, mood.level + groggyMood) as Level)
			: mood.level,
		stayUpUntil: shortNight ? null : state.stayUpUntil,
		groggyUntil: shortNight ? minute + groggyMinutes : state.groggyUntil,
		// Stoffwechsel: wach zurück zum Normalgewicht, bei Hunger darunter
		weight: metabolized(
			{ ...state, fullness: fullness.level },
			catalog,
			balance,
		),
		poops,
		digestion,
		asleep,
		lightOn: wakesUp ? true : lightOn,
		tallies: neglected.tallies,
		mistakeDays: neglected.mistakeDays,
		timers: {
			...neglected.timers,
			fullnessProgress: fullness.progress,
			moodProgress: mood.progress,
			sickMinutes,
			criticalMinutes,
			lightOnAsleepMinutes: fallsAsleep
				? 0
				: neglected.timers.lightOnAsleepMinutes,
		},
	};

	// 3. Folgen – erst der Tod, dann die Würfe: Wer stirbt, wird nicht noch krank.
	const { sickness, critical } = balance;
	if (criticalMinutes >= critical.deathAfterMinutes)
		next = { ...next, death: { cause: causeOfDeath(next, balance), minute } };
	else if (stage.next === null && stageIsOver(stage, next))
		next = { ...next, death: { cause: "old-age", minute } };
	if (next.death) next = { ...next, whining: null };
	else next = develop(next, pet, catalog, balance);
	if (neglected.counted.includes("poop"))
		next = maybeSick(
			next,
			pet,
			minute,
			CHANNELS.sicknessFromPoop,
			sickness.chanceFromPoop,
			0,
			balance,
		);
	if (neglected.counted.includes("hunger"))
		next = maybeSick(
			next,
			pet,
			minute,
			CHANNELS.sicknessFromHunger,
			sickness.chanceFromHungerMistake,
			0,
			balance,
		);

	if (!next.death) next = whine(next, state, pet, catalog, balance);

	// 4. Einklang
	return settle(next, balance);
}
