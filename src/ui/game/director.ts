/**
 * Regie: bringt den Zustand des Kerns auf die Bühne und lässt Mochipo auf jede Pflege
 * reagieren.
 *
 * - erst die Stimmung, dann die Reaktion darüber – und nie zwei Laute zugleich
 * - ein Stimmungswechsel wartet, bis eine laufende Reaktion vorbei ist
 * - Schlüpfen, Entwicklung, Reifung und Altwerden spielen am Vergleich mit dem, was der
 *   Spieler zuletzt gesehen hat (`Pet.shown`, `moments.ts`): Geschah es bei geschlossener
 *   App, spielt der Moment beim nächsten Öffnen
 * - nach einer Pause die Begrüßung; ein Moment ersetzt sie
 *
 * Kennt kein DOM. Von außen kommen Zeitgeber und Uhren des Browsers (`setTimeout`,
 * `performance`, `Date.now` für das Beleidigtsein) und `Math.random` für Freude und Gewohnheiten.
 */
import { type ReadonlySignal, signal } from "@preact/signals";
import { isProud, wantsComfort } from "../../core/state";
import { traitsOf } from "../../core/traits";
import type {
	CareKind,
	DeathCause,
	FormId,
	Pet,
	PetState,
	PreferenceId,
} from "../../core/types";
import { DEFERRED } from "../../core/whining";
import type { CharacterName, TouchZone } from "../../scene/character";
import { HATCHED_STEPS } from "../../scene/egg";
import {
	characterFor,
	greetingFor,
	lookOf,
	moodFor,
	type Outcome,
	outcomeOf,
} from "../../scene/expression";
import { HEFT, heftOf, pants, slowness } from "../../scene/heft";
import { type Look, lookFor } from "../../scene/looks";
import type { MoodName } from "../../scene/moods";
import {
	habitChance,
	quirksOf,
	type StageQuirks,
	vigorOf,
} from "../../scene/quirks";
import {
	AGED,
	BOW,
	CLEANED_ASLEEP,
	COMFORTED,
	FRESH,
	GOOD_NIGHT,
	GROWN,
	HATCHED,
	LESSON_STAR,
	PANTING,
	pickJoy,
	REACTIONS,
	RECOVERED,
	RETURN_CHANCE,
	type Reaction,
	ROUSED,
	SLEEPY_PET,
	speaks,
	TIRED_ACTS,
	TUCKED_IN,
} from "../../scene/reactions";
import type { Stage } from "../../scene/stage";
import { bathMood } from "./bath";
import {
	type AwayEvent,
	type AwayLine,
	type GreetingPlan,
	isAwayEvent,
	planGreeting,
} from "./greeting";
import {
	type Change,
	evolvesSoon,
	lookOfShown,
	momentOf,
	pendingMoment,
	STYLES,
	shownOf,
} from "./moments";
import { pickAt } from "./pick";
import type { Need, PlaceName } from "./places";
import { countsForMood, type Result } from "./rounds";
import type { Session } from "./session";
import { createSulk } from "./sulk";
import { createTimers } from "./timers";
import { learned, type TrickId } from "./tricks";
import { type Act, isCareAct, type MiniGame } from "./wishes";

export interface Director {
	/** Figur und Fassung für die Szene; `undefined`, bis der Spielstand da ist. */
	readonly look: ReadonlySignal<Look | undefined>;
	/** Wann das letzte Schlüpfen gespielt wurde (`performance.now()`), für den Fingerzeig danach. */
	readonly hatchedAt: ReadonlySignal<number>;
	/** Zuletzt gespielte Entwicklung, für den Namen der Form (`at`: `performance.now()`). */
	readonly announced: ReadonlySignal<Announcement | undefined>;
	/** Ein großer Moment dimmt den Raum: Schlüpfen und Entwicklung bis zum Höhepunkt. */
	readonly dimmed: ReadonlySignal<boolean>;
	/**
	 * Ein Schlüpfen oder eine Entwicklung läuft: Bis die Freude vorbei ist, bleibt das Licht an,
	 * auch wenn das Baby gleich schlafen will.
	 */
	readonly staged: ReadonlySignal<boolean>;
	/** Die Figur verwandelt sich gerade: Entwicklung, Reifung oder das stille Altwerden. */
	readonly changing: ReadonlySignal<boolean>;
	/** Nach dem Abschied: was die Erinnerungskarte zeigt. */
	readonly memory: ReadonlySignal<Memory | undefined>;
	/** Zuletzt gespielte Begrüßung, für die kleine Zeile und den Fingerzeig danach. */
	readonly greeted: ReadonlySignal<Greeted | undefined>;
	/**
	 * Zuletzt getane Handlung (Kraulen, Ball, Füttern, gewonnene Runde …): für die Wünsche,
	 * Mochipos Einfälle und die Fundstücke.
	 */
	readonly acted: ReadonlySignal<
		{ readonly act: Act; readonly at: number } | undefined
	>;
	/**
	 * Der Spieler ist da (Laden oder Rückkehr aus dem Hintergrund): Nach einer Pause
	 * begrüßt Mochipo ihn, sobald die Bühne bereit ist. Steht ein Moment an, nicht.
	 */
	greet(): void;
	/**
	 * Eine Bedürfnis-Blase ruft neu: Mochipo meldet sich mit seinem Laut dazu. Nicht im Schlaf,
	 * nicht als Ei und nicht, während es gerade reagiert.
	 */
	call(need: Need): void;
	/** Das Netz ist zurück: Ein Moment, dessen Bild fehlte, versucht es gleich wieder. */
	retry(): void;
	/** Meldet eine Handlung, die nicht über `perform` lief (Ball, gewonnene Runde). */
	note(act: Act): void;
	/** Kein Moment läuft oder steht an: Die gezeigte Figur ist die des Kerns. */
	settled(): boolean;
	/** Keine Reaktion läuft gerade (für Mochipos eigene Einfälle). */
	idle(): boolean;
	/** Beendet die Vorführung des Abschieds. */
	endDemo(): void;
	/** Die Bühne ist da (oder weg, `undefined`). */
	setStage(stage: Stage | undefined): void;
	/**
	 * Bringt Figur, Charakter und Stimmung auf den Stand des Kerns. `quiet`: ohne den Laut der
	 * neuen Stimmung (etwa beim Ortswechsel).
	 */
	sync(quiet?: boolean): void;
	/**
	 * Pflege: ins Log schreiben, rechnen, Mochipo reagieren lassen. Liefert das Ergebnis
	 * und wie lange die Reaktion dauert (Sekunden).
	 */
	perform(
		care: CareKind,
		result?: Result,
		activity?: string,
	): { readonly outcome: Outcome; readonly seconds: number };
	/** Antippen von Mochipo. Im stolzen Moment ist das Loben. */
	stroke(zone: TouchZone): boolean;
	/** Eine kurze Reaktion ohne Pflege (Spiele, Wünsche, Mochipos Einfälle). */
	react(reaction: Reaction): void;
	/**
	 * Mochipo hält dieses Gesicht, bis das nächste kommt (Spiegelspiel); `undefined` gibt es
	 * frei. So lange ruhen Stimmung und alle anderen Reaktionen, auch die Effekte der Stimmung:
	 * Sonst verdeckte ein Fund oder eine Träne, was man nachmachen soll.
	 */
	pose(reaction: Omit<Reaction, "seconds"> | undefined): void;
	/**
	 * Freude beim Spielen ohne Eintrag: jedes Mal etwas anders, je Charakter. Sagt, wie lange
	 * sie dauert und ob Mochipo den Ball zurückschubsen will.
	 */
	joy(): {
		readonly seconds: number;
		readonly returnsBall: boolean;
		/** Brav: Statt zurückzuschubsen räumt Mochipo den Ball zur Seite. */
		readonly tidiesBall: boolean;
	};
	/**
	 * Ende einer Spielrunde (Blüten fangen, Verstecken, Seifenblasen, Rezept, Spiegel): ins Log nur,
	 * wenn die Laune nicht voll ist, sonst Freude oder kurze Enttäuschung. Ein Sieg wird
	 * zuletzt gemeldet, sonst überschreibt der Eintrag der Runde ihn (Fundstücke).
	 */
	endRound(result: Result, game: Exclude<MiniGame, "tricks">): void;
	/** Nach Bewegung (etwa einer Übungsrunde): Rundlich schnauft Mochipo nach `after` ms. */
	breathless(after: number): void;
	/** Spielt einen Moment vor, ohne den Spielstand zu ändern (Zeitraffer). */
	demo(moment: DemoMoment): void;
	stop(): void;
}

export type DemoMoment = "hatch" | "evolve" | "mature" | "age" | "farewell";

export interface Memory {
	readonly form: FormId;
	readonly livedMinutes: number;
	readonly cause: DeathCause;
	/** Eben gesehen: „Neues Ei“ erst nach ein paar Sekunden. */
	readonly fresh: boolean;
	/** Vorführung: Der Knopf beendet sie, statt ein Ei zu legen. */
	readonly demo: boolean;
	/** Gelernte Kunststücke. */
	readonly tricks: readonly TrickId[];
}

export interface Greeted {
	/** `performance.now()` beim Beginn. */
	readonly at: number;
	/** Dauer der Begrüßung in Sekunden: Danach hüpft die Blase dessen, was Mochipo braucht. */
	readonly seconds: number;
	/** Die kleine Zeile, falls es Schönes zu sagen gibt. */
	readonly line: AwayLine | undefined;
}

export interface Announcement {
	readonly kind: Change;
	readonly form: FormId;
	/** Die Begabung, wenn sie für die Form den Ausschlag gab. */
	readonly gift: PreferenceId | null;
	readonly at: number;
}

/** So lange nach dem Erscheinen der Figur beginnt die Begrüßung (Platzhalter). */
const GREET_DELAY_MS = 500;
/**
 * Ruft eine Blase neu, meldet sich Mochipo selbst, kein Ton der Bedienung. Hunger und
 * Müdigkeit klingen wie die Stimmung dazu; Laune und Schmutz haben eigene Laute.
 */
const CALLS: Readonly<Record<Need, Reaction>> = {
	hunger: { seconds: 0.8, sound: "hmhm" },
	mood: { seconds: 0.9, sound: "ask" },
	clean: { seconds: 0.9, sound: "ugh" },
	sleep: { seconds: 1.3, sound: "yawn" },
};
/** So viele Ereignisse merkt sich die Regie für die kleine Zeile. */
const AWAY_MAX = 60;
/** So lange wartet ein Moment, dessen Bild fehlte, bis zum nächsten Versuch (Platzhalter). */
const RETRY_MS = 30_000;
/** Müde Einfälle: alle so viele Millisekunden, von bis (Platzhalter). */
const TIRED_EVERY_MS = [6000, 12_000] as const;
/** Eine Runde verloren, die nichts ins Log schreibt: kurz enttäuscht. */
const LET_DOWN: Reaction = { seconds: 1.2, eyes: "closed", mouth: "frown" };
/** So viel muss sich das Gewicht ändern, bevor die Bühne davon erfährt (−1 bis 1). */
const HEFT_STEP = 0.005;
/** Nach der Serie von Balltreffern so lange bis zum Schnaufen (ms): erst die Freude. */
const BALL_PANT_DELAY_MS = 1600;
/** Brav: Nach so einem Anteil der Treffer kommt die Gewohnheit „Ball wegräumen“ in Frage. */
const TIDY_SHARE = 0.3;

/** Schlüssel der Eigenheiten, gerundet: Kleine Schwankungen melden nichts Neues. */
const quirkKey = (quirks: StageQuirks) =>
	JSON.stringify(quirks, (_, value) =>
		typeof value === "number" ? Math.round(value * 20) / 20 : value,
	);

const sameLook = (a: Look | undefined, b: Look | undefined) =>
	JSON.stringify(a) === JSON.stringify(b);

/** Was die Erinnerungskarte zeigt. */
const memoryOf = (
	state: PetState,
	tricks: Pet["tricks"],
	cause: DeathCause,
	fresh: boolean,
	demo: boolean,
): Memory => ({
	form: state.form,
	livedMinutes: state.livedMinutes,
	cause,
	fresh,
	demo,
	tricks: learned(tricks),
});

export function createDirector(
	session: Session,
	place: ReadonlySignal<PlaceName>,
): Director {
	const look = signal<Look | undefined>(undefined);
	const hatchedAt = signal(0);
	const announced = signal<Announcement | undefined>(undefined);
	const dimmed = signal(false);
	const staged = signal(false);
	const changing = signal(false);
	const memory = signal<Memory | undefined>(undefined);
	const greeted = signal<Greeted | undefined>(undefined);
	const acted = signal<{ readonly act: Act; readonly at: number } | undefined>(
		undefined,
	);
	const timers = createTimers();
	const { later } = timers;
	const sulk = createSulk(() => Date.now());

	let stage: Stage | undefined;
	let character: CharacterName | undefined;
	/** Zuletzt an die Bühne gemeldete Eigenheiten und ihr Schlüssel. */
	let quirks: StageQuirks | undefined;
	let quirksKey: string | undefined;
	/** Andenken: die Vorlieben je Stufe, wie die Bühne sie zeigt. */
	let keepsakes: readonly string[] = [];
	let keepsakesKey: string | undefined;
	/** Zuletzt an die Bühne gemeldetes Gewicht, −1 bis 1, und von welchem Tier. */
	let heft: number | undefined;
	let heftPet: string | undefined;
	/** Zuletzt an die Bühne gemeldete Vorboten einer Entwicklung. */
	let anticipation = false;
	let shownMood: MoodName | undefined;
	/** Solange eine Reaktion läuft, wartet ein Stimmungswechsel. */
	let busyUntil = 0;
	/** Mochipo hält ein Gesicht (`pose`): Nichts anderes redet dazwischen. */
	let posing = false;
	/** Ein Moment läuft: Bis er vorbei ist, bleibt die Figur, wie sie ist. */
	let playing = false;
	/**
	 * Laufende Nummer des großen Moments: Ein Zeitgeber setzt `dimmed` und `staged` nur für
	 * seinen eigenen Moment zurück, nie für einen neueren.
	 */
	let momentRun = 0;
	/** Schlafen, Aufwachen und Ende einer Pause der letzten Zeit, für die kleine Zeile; nur vom Tier `awayOf`. */
	let away: AwayEvent[] = [];
	let awayOf: string | undefined;
	/** Eine Begrüßung wartet auf die Bühne. */
	let dueGreeting: GreetingPlan | undefined;
	/** Eine Begrüßung ist angesetzt und beginnt gleich. */
	let greetingSoon = false;
	/** Für dieses „zuletzt hingesehen“ ist schon begrüßt: Laden und Sichtbarwerden melden sich beide. */
	let greetedFor: number | undefined;
	/** Vorher kein neuer Versuch, einen Moment zu spielen, dessen Bild fehlte (`performance.now()`). */
	let retryAt = 0;
	/** Balltreffer hintereinander und wann der letzte war. */
	let hits = 0;
	let lastHitAt = Number.NEGATIVE_INFINITY;
	/** Zuletzt gezeigte Freude, damit sie sich nicht direkt wiederholt. */
	let lastJoy: number | undefined;
	/** Nächster müder Einfall (`performance.now()`). */
	let nextTiredAt = 0;
	/** Der zuletzt mit einem Sternchen gezeigte Faktor der Erziehung, als Schlüssel. */
	let shownLesson: string | undefined;

	/** Ein großer Moment beginnt: Das Licht bleibt an, der Raum dimmt. */
	function beginMoment(): number {
		momentRun++;
		staged.value = true;
		dimmed.value = true;
		return momentRun;
	}
	/** Höhepunkt des Moments `run`: Das Licht im Raum kommt zurück. */
	function brighten(run: number) {
		if (run === momentRun) dimmed.value = false;
	}
	/** Ende des Moments `run`: Das Licht folgt wieder dem Kern. */
	function endMoment(run: number) {
		if (run !== momentRun) return;
		staged.value = false;
		dimmed.value = false;
	}

	function note(act: Act) {
		const now = performance.now();
		acted.value = { act, at: now };
		// Eine Serie von Balltreffern macht ein rundliches Mochipo außer Puste
		if (act !== "toy") return;
		hits = now - lastHitAt <= HEFT.hitGapSeconds * 1000 ? hits + 1 : 1;
		lastHitAt = now;
		if (hits >= HEFT.pantsAfterHits) {
			hits = 0;
			breathless(BALL_PANT_DELAY_MS);
		}
	}

	/**
	 * Rundlich ist Mochipo nach dem Spielen außer Puste: schnauft nach `after` ms, so lange, wie
	 * seine Bewegung im Takt der Trägheit dauert.
	 */
	function breathless(after: number) {
		if (heft === undefined || !pants(heft)) return;
		const slow = slowness(heft);
		later(() => {
			const now = session.state.value;
			if (now && !now.asleep && !now.death && !playing)
				react({ ...PANTING, seconds: PANTING.seconds * slow });
		}, after);
	}

	/**
	 * Hat eben ein Faktor der Erziehung gezählt, bekommt die Reaktion darauf ein Sternchen. Beim
	 * Nein kommt es erst nach dem Schmollen, wenn Mochipo den Kopf hinhält. Nur in der Minute,
	 * in der er zählte – ein alter Eintrag zeigt nichts mehr.
	 */
	function starred(reaction: Reaction): Reaction {
		const state = session.state.value;
		const lesson = state?.lesson;
		if (!state || !lesson || lesson.minute < state.minute - 1) return reaction;
		const key = `${lesson.kind}@${lesson.minute}`;
		if (key === shownLesson) return reaction;
		shownLesson = key;
		if (lesson.kind === "no") {
			later(() => whenFree(LESSON_STAR), reaction.seconds * 1000);
			return reaction;
		}
		return { ...reaction, effects: [...(reaction.effects ?? []), "star"] };
	}

	/**
	 * Eine Reaktion, die auf eine andere folgt (das Sternchen nach einem Nein, eine
	 * Verbeugung): wartet, bis keine Reaktion mehr läuft – etwa das Loben.
	 */
	function whenFree(reaction: Reaction) {
		// Hält Mochipo ein Gesicht, ist der Anlass danach vorbei: Dann entfällt sie
		if (posing) return;
		const wait = busyUntil - performance.now();
		if (wait > 0) later(() => whenFree(reaction), wait + 50);
		else {
			// Eingeschlafen oder ein Moment läuft: Dann gilt sie nicht mehr
			const state = session.state.value;
			if (!playing && state && !state.asleep && !state.death) react(reaction);
		}
	}

	/** Eine brave Gewohnheit: ab halber Erziehung, mit steigender öfter. */
	const habit = () =>
		Math.random() < habitChance(session.state.value?.discipline ?? 0);

	function react(reaction: Reaction) {
		if (posing) return;
		busyUntil = performance.now() + reaction.seconds * 1000;
		stage?.react(starred(reaction));
	}

	function pose(reaction: Omit<Reaction, "seconds"> | undefined) {
		if (reaction) {
			posing = true;
			stage?.react({
				...reaction,
				seconds: Number.POSITIVE_INFINITY,
				alone: true,
			});
			return;
		}
		if (!posing) return;
		posing = false;
		busyUntil = 0;
		stage?.react({ seconds: 0 });
		// Was in der Zwischenzeit an Stimmung aufgelaufen ist, leise nachziehen
		sync(true);
	}

	function show(next: Look) {
		if (!sameLook(look.value, next)) look.value = next;
	}

	/** Zeigt `next` sofort, auf der Bühne `on` und für die Szene. */
	function put(on: Stage, next: Look) {
		look.value = next;
		on.setLook(next);
	}

	/**
	 * Sammelt ein, was seit dem letzten Mal geschah (Schlafen, Aufwachen, Ende einer Pause): daraus
	 * entsteht die kleine Zeile der Begrüßung. Muss gelaufen sein, bevor eine Begrüßung geplant wird.
	 */
	function gather(pet: Pet) {
		// Ein neues Ei zählt seine Minuten wieder ab 0: Was das alte Tier tat, gilt nicht mehr
		if (awayOf !== pet.id) {
			awayOf = pet.id;
			away = [];
		}
		const events = session.takeEvents().filter(isAwayEvent);
		if (events.length > 0) away = [...away, ...events].slice(-AWAY_MAX);
	}

	/**
	 * Meldet der Bühne, was sich geändert hat: Vorboten einer Entwicklung, Charakter,
	 * Eigenheiten (Vorlieben und Lebenskraft), Andenken je Stufe und das Gewicht. Nur, was neu
	 * ist; vom Gewicht nur, was man sehen kann, und ein neues Tier gleich richtig.
	 */
	function report(state: PetState, pet: Pet) {
		const soon = evolvesSoon(state);
		if (soon !== anticipation) {
			anticipation = soon;
			stage?.setAnticipation(soon);
		}
		const traits = traitsOf(state);
		const next = characterFor(traits);
		if (character !== next) {
			character = next;
			stage?.setCharacter(next);
		}
		const nextQuirks = quirksOf(traits, vigorOf(state));
		const key = quirkKey(nextQuirks);
		if (key !== quirksKey) {
			quirksKey = key;
			quirks = nextQuirks;
			stage?.setQuirks(nextQuirks);
		}
		const nextKeepsakes = state.keepsakes.map((each) => each.preference);
		const keepsakeKey = nextKeepsakes.join(",");
		if (keepsakeKey !== keepsakesKey) {
			keepsakesKey = keepsakeKey;
			keepsakes = nextKeepsakes;
			stage?.setKeepsakes(nextKeepsakes);
		}
		const nextHeft = heftOf(state);
		const newPet = heftPet !== pet.id;
		heftPet = pet.id;
		if (newPet || heft === undefined || Math.abs(nextHeft - heft) > HEFT_STEP) {
			heft = nextHeft;
			stage?.setHeft(nextHeft, newPet);
		}
	}

	/**
	 * Figur und Charakter passend zum Zustand. Weicht er von dem ab, was der Spieler
	 * zuletzt gesehen hat, spielt der Moment dazwischen: Schlüpfen, Entwicklung, Reifung
	 * oder Altwerden. Erst danach gilt das Jetzt als gesehen.
	 */
	function follow(state: PetState, pet: Pet) {
		gather(pet);
		report(state, pet);
		if (playing) return;
		if (state.death) {
			dueGreeting = undefined;
			farewell(state, pet);
			return;
		}
		// Ein neues Ei nach dem Abschied. Die Bühne holt die alte Figur nicht zurück: Sie bleibt fort, bis
		// das Ei erscheint – sonst spräche das Ei einen Augenblick mit ihrer Stimme
		if (memory.value) memory.value = undefined;
		const now = shownOf(state);
		const seen = pet.shown ?? now;
		const moment = momentOf(seen, now);
		if (moment === "none") {
			show(lookOf(state));
			// Auch ohne Moment: die Stufe nachtragen, die ältere Spielstände nicht kennen
			if (!pet.shown || seen.stage === undefined) session.markShown(now);
			return;
		}
		// Ein Moment ist die Begrüßung: Eine wartende verfällt
		dueGreeting = undefined;
		// Bis die Bühne da ist, steht das Gesehene (das Ei mit allen Rissen)
		const from = lookOfShown(seen, state);
		show(from);
		if (!stage) return;
		// Fehlte eben ein Bild, wartet der Moment noch
		if (performance.now() < retryAt) return;
		retryAt = 0;
		const seenNow = () => session.markShown(now);
		if (moment === "hatch") {
			void hatch(stage, lookOf(state), seenNow);
		} else void change(stage, from, lookOf(state), moment, state.form, seenNow);
	}

	/**
	 * Abschied: Mochipo schläft ein, wird hell und steigt als Licht auf; danach die
	 * Erinnerungskarte. War er schon zu sehen (`shown.gone`), gleich die Karte.
	 */
	function farewell(state: PetState, pet: Pet) {
		const last = lookOf(state);
		show(last);
		const death = state.death;
		if (!death || !stage || memory.value) return;
		const card = (fresh: boolean) =>
			memoryOf(state, pet.tricks, death.cause, fresh, false);
		if (pet.shown?.gone) {
			void stage.fadeAway(false);
			memory.value = card(false);
			return;
		}
		const on = stage;
		playing = true;
		// Erst muss die Figur zu sehen sein, dann schläft sie ein und wird zum Licht
		void on
			.prepare([last.figure])
			.catch((error: unknown) => console.error(error))
			.then(() => {
				on.setLook(last);
				on.setMood("asleep", true);
				return on.fadeAway(true);
			})
			.then(() => {
				playing = false;
				if (stage !== on) return;
				session.markShown({ ...shownOf(state), gone: true });
				memory.value = card(true);
			});
	}

	/**
	 * Entwicklung: Mochipo hellt zur Silhouette auf, die Form wechselt auf dem hellsten Punkt,
	 * dann Freudenhüpfer und der Name der Form. Reifung und Altwerden in der kurzen Fassung.
	 * Ohne `onSwap` ist es eine Vorführung.
	 */
	async function change(
		on: Stage,
		from: Look,
		to: Look,
		kind: Change,
		form: FormId,
		onSwap?: () => void,
	) {
		playing = true;
		try {
			await on.prepare([...new Set([from.figure, to.figure])]);
		} catch (error) {
			console.error(error);
			// Fehlt das Bild der neuen Form (offline), bleibt die alte stehen
			if (onSwap) {
				waitForImages(on, from);
				return;
			}
		}
		if (stage !== on) {
			playing = false;
			return;
		}
		put(on, from);
		// Groß: Der Raum dimmt bis zum Höhepunkt. Das Altwerden bleibt ruhig, das Licht bleibt, wie es ist
		const style = STYLES[kind];
		const run = style === "age" ? undefined : beginMoment();
		changing.value = true;
		// Der Raum hellt auf dem Höhepunkt auf, den die Bühne bestimmt (nicht die Wanduhr)
		await on.transform(() => {
			if (run !== undefined) brighten(run);
			put(on, to);
			onSwap?.();
		}, style);
		changing.value = false;
		const demo = onSwap === undefined;
		const reaction = kind === "aged" ? AGED : GROWN;
		if (run !== undefined) later(() => endMoment(run), reaction.seconds * 1000);
		// Eine Vorführung hält die Figur, bis die Freude vorbei ist; dann zeigt sie, was ist
		playing = demo && stage === on;
		if (playing)
			later(() => {
				playing = false;
				sync();
			}, reaction.seconds * 1000);
		if (stage !== on) return;
		const current = session.state.value;
		announced.value = {
			kind,
			form,
			// Eine Vorführung zeigt eine andere Form, als Mochipo hat: Deren Begabung gilt dort nicht
			gift: (!demo && current?.form === form && current.formGift) || null,
			at: performance.now(),
		};
		const pet = session.pet.value;
		if (current && pet) {
			shownMood = moodFor(current, pet);
			on.setMood(shownMood, true);
		}
		react(reaction);
	}

	/**
	 * Schlüpfen: Das Ei rüttelt, leuchtet und springt auf; das Baby blinzelt, schaut sich um und
	 * gibt seinen ersten Laut. Immer der ganze Ablauf, ob es vor den Augen des Spielers schlüpft
	 * oder beim Öffnen.
	 */
	async function hatch(on: Stage, baby: Look, onBurst?: () => void) {
		playing = true;
		// Das Ei kurz vor dem Schlüpfen, mit allen Rissen
		const egg = lookFor("egg", "egg", [], 1);
		try {
			await on.prepare(["egg", baby.figure]);
		} catch (error) {
			console.error(error);
			// Fehlt das Bild des Babys (offline), bleibt das Ei stehen
			if (onBurst) {
				waitForImages(on, egg);
				return;
			}
		}
		if (stage !== on) {
			playing = false;
			return;
		}
		put(on, egg);
		// Das Ei rüttelt, leuchtet, ist still und springt auf; der Raum dimmt bis dahin
		const run = beginMoment();
		const done = () => {
			playing = false;
			endMoment(run);
		};
		await on.hatch(() => {
			brighten(run);
			put(on, baby);
			onBurst?.();
		});
		if (stage !== on) {
			done();
			return;
		}
		// Erst die Freude, dann die Stimmung des Kerns (auch wenn es gleich schlafen will)
		shownMood = "content";
		on.setMood("content", true);
		// Das Baby hält die Augen noch zu, blinzelt, schaut sich um – dann freut es sich
		const { eyesClosed, glance, joy } = HATCHED_STEPS;
		on.react({ seconds: eyesClosed, eyes: "closed", mouth: "tiny" });
		later(() => on.glance(-1, glance), eyesClosed * 1000);
		later(() => on.glance(1, glance), (eyesClosed + glance) * 1000);
		later(() => {
			if (stage !== on) {
				done();
				return;
			}
			// Die Freude spielt zu Ende, dann zeigt die Bühne, was ist; danach der Fingerzeig
			react(HATCHED);
			later(() => {
				done();
				hatchedAt.value = performance.now();
				sync();
			}, HATCHED.seconds * 1000);
		}, joy * 1000);
	}

	/**
	 * `quiet`: ohne Stimmungslaut, weil gleich eine Reaktion mit eigenem Laut folgt.
	 * `now`: auch während einer laufenden Reaktion (bei einer neuen Aktion).
	 */
	function sync(quiet = false, now = false) {
		const state = session.state.value;
		const pet = session.pet.value;
		if (!state || !pet) return;
		follow(state, pet);
		if (!stage || playing || posing) return;
		const next = bathMood(
			sulk.mood(moodFor(state, pet), state),
			state,
			place.value,
		);
		if (next === shownMood) {
			welcome();
			tiredAct();
			return;
		}
		const wait = busyUntil - performance.now();
		if (!now && wait > 0) {
			later(() => sync(), wait + 50);
			return;
		}
		shownMood = next;
		// Steht eine Begrüßung an, wechselt die Stimmung leise: Nie sprechen zwei Laute zugleich,
		// und sonst bliebe die Begrüßung stumm
		stage.setMood(next, quiet || dueGreeting !== undefined || greetingSoon);
		welcome();
	}

	/**
	 * Ein Moment konnte nicht spielen, weil ein Bild fehlt (offline): Das Gesehene bleibt
	 * stehen und gilt nicht als vorbei. Neuer Versuch nach `RETRY_MS` oder sobald das Netz
	 * zurück ist (`retry`).
	 */
	function waitForImages(on: Stage, seen: Look) {
		playing = false;
		retryAt = performance.now() + RETRY_MS;
		if (stage !== on) return;
		put(on, seen);
	}

	/** Müde, aber lebendig: ab und zu ein Gähnen, Augenreiben oder Einnicken. */
	function tiredAct() {
		if (shownMood !== "tired" || !stage || playing) return;
		// Nicht in die halbe Sekunde vor einer Begrüßung: Ihr Laut entfiele sonst
		if (greetingSoon || dueGreeting) return;
		const now = performance.now();
		if (now < busyUntil) return;
		if (nextTiredAt === 0 || now < nextTiredAt) {
			if (nextTiredAt === 0) nextTiredAt = now + TIRED_EVERY_MS[0];
			return;
		}
		const act = pickAt(TIRED_ACTS, Math.random());
		if (act) react(act);
		const [from, to] = TIRED_EVERY_MS;
		nextTiredAt = now + from + Math.random() * (to - from);
	}

	/** Spielt eine wartende Begrüßung, sobald die Bühne frei ist. */
	function welcome() {
		const due = dueGreeting;
		if (!due || !stage || playing) return;
		dueGreeting = undefined;
		const on = stage;
		greetingSoon = true;
		later(() => {
			greetingSoon = false;
			const state = session.state.value;
			const pet = session.pet.value;
			if (stage !== on || playing || !state || !pet) return;
			if (state.death || state.form === "egg") return;
			const reaction = greetingFor(
				due.size,
				characterFor(traitsOf(state)),
				state,
			);
			react(reaction);
			greeted.value = {
				at: performance.now(),
				seconds: reaction.seconds,
				line: due.line,
			};
		}, GREET_DELAY_MS);
	}

	function perform(care: CareKind, result?: Result, activity?: string) {
		// Was genau: Spiel, Gericht, Spielzeug – eine ID aus dem Katalog
		const named = activity === undefined ? {} : { activity };
		const before = session.state.value;
		const refused =
			care === "play"
				? session.write({ kind: care, result: result ?? "won", ...named })
				: session.write({
						kind: care as Exclude<CareKind, "play">,
						...named,
					});
		const now = session.state.value;
		// Verweigert Mochipo den Handgriff, quengelt es jetzt: nichts ist geschehen
		const balked =
			refused === undefined &&
			!before?.whining &&
			now?.whining &&
			DEFERRED[now.whining.wants] === care &&
			now.whining.since === now.minute;
		const outcome = balked
			? "balked"
			: outcomeOf(care, refused !== undefined, result);
		if (refused === undefined && !balked && isCareAct(care)) note(care);
		// Wieder gesund: Aufpäppeln macht Freude. Wer gegessen hat, kaut erst
		const recovered =
			before !== undefined &&
			before.health !== "healthy" &&
			now?.health === "healthy";
		const eating = outcome === "ate" || outcome === "snacked";
		const tuckedIn = outcome === "sleeps" && now && !now.asleep;
		// Im Schlaf macht nur das Saubermachen etwas, und das leise; Licht aus zur Zubettgehzeit
		// bringt Mochipo ins Bett, ein braves mit einem „gute Nacht“-Wiegen statt nur zu gähnen
		const reaction =
			recovered && !eating
				? RECOVERED
				: outcome === "cleaned" && now?.asleep
					? CLEANED_ASLEEP
					: tuckedIn
						? habit()
							? GOOD_NIGHT
							: TUCKED_IN
						: REACTIONS[outcome];
		if (recovered && eating && reaction)
			later(() => whenFree(RECOVERED), reaction.seconds * 1000);
		// Brav: nach dem Essen eine kleine Verbeugung
		else if (outcome === "ate" && reaction && habit())
			later(() => whenFree(BOW), reaction.seconds * 1000);
		// Der letzte Fleck ist ab: Mochipo freut sich frisch gewaschen
		if (
			care === "wash" &&
			outcome === "cleaned" &&
			before?.spots === 1 &&
			reaction
		)
			later(() => react(FRESH), reaction.seconds * 600);
		if (refused === undefined && before && now) sulk.acted(before, now);
		// Erst die Stimmung, dann die Reaktion darüber – und nie zwei Laute zugleich
		sync(speaks(reaction), true);
		if (reaction) react(reaction);
		return { outcome, seconds: reaction?.seconds ?? 0 };
	}

	function joy() {
		const state = session.state.value;
		const name = state ? characterFor(traitsOf(state)) : "calm";
		const { reaction, index } = pickJoy(name, Math.random(), lastJoy);
		lastJoy = index;
		react(reaction);
		const awake = Boolean(state && !state.asleep && !state.death);
		const returnsBall = awake && Math.random() < RETURN_CHANCE[name];
		return {
			seconds: reaction.seconds,
			returnsBall,
			tidiesBall:
				awake && !returnsBall && Math.random() < TIDY_SHARE && habit(),
		};
	}

	/** Streicheln ins Log; angenommen zählt es als Handlung. Danach die Stimmung nachziehen. */
	function pat(): boolean {
		const refused = session.write({ kind: "stroke" });
		if (refused === undefined) note("stroke");
		sync();
		return refused === undefined;
	}

	/** Vorführung ohne Folgen für den Spielstand. */
	function demo(moment: DemoMoment) {
		if (!stage || playing) return;
		const state = session.state.value;
		if (moment === "hatch") {
			// Im Ei schlüpft ein Baby
			const target =
				state && state.stage !== "egg" && !state.death
					? lookOf(state)
					: lookFor("baby", "baby");
			void hatch(stage, target);
			return;
		}
		if (moment === "farewell") {
			if (!state || state.death) return;
			const on = stage;
			playing = true;
			on.setMood("asleep", true);
			void on.fadeAway(true).then(() => {
				if (stage !== on) {
					playing = false;
					return;
				}
				memory.value = memoryOf(
					state,
					session.pet.value?.tricks,
					"old-age",
					true,
					true,
				);
			});
			return;
		}
		if (moment === "evolve") {
			const form = "child-lively";
			void change(
				stage,
				lookFor("baby", "baby"),
				lookFor(form, "child"),
				"evolved",
				form,
			);
			return;
		}
		// Reifung und Altwerden an der eigenen Erwachsenenform, sonst an der ausgeglichenen
		const form =
			state && (state.stage === "adult" || state.stage === "senior")
				? state.form
				: "adult-balanced";
		if (moment === "mature")
			void change(
				stage,
				lookFor(form, "adult"),
				lookFor(form, "adult", ["bloom"]),
				"matured",
				form,
			);
		else
			void change(
				stage,
				lookFor(form, "adult", ["bloom"]),
				lookFor(form, "senior", ["bloom"]),
				"aged",
				form,
			);
	}

	return {
		look,
		hatchedAt,
		announced,
		dimmed,
		staged,
		changing,
		memory,
		greeted,
		acted,
		note,
		idle() {
			return !posing && performance.now() >= busyUntil;
		},
		settled() {
			const state = session.state.value;
			const shown = look.value;
			if (playing || retryAt !== 0 || !state || !shown) return false;
			return shown.figure === lookOf(state).figure;
		},
		retry() {
			if (retryAt === 0) return;
			retryAt = 0;
			sync();
		},
		greet() {
			const state = session.state.value;
			const pet = session.pet.value;
			const seenAt = pet?.seen?.at;
			if (!state || !pet || seenAt === undefined || seenAt === greetedFor)
				return;
			greetedFor = seenAt;
			// Ein Moment ist die Begrüßung
			const moment = pendingMoment(state, pet) !== "none";
			// Erst einsammeln, was in der Abwesenheit geschah: Die Regie plant, bevor `sync` läuft,
			// und der Zeile zur Nacht fehlten sonst die Ereignisse
			gather(pet);
			// Jede Rückkehr plant neu: Eine liegengebliebene Begrüßung verfällt
			dueGreeting = planGreeting(state, pet, away, moment);
			// Erst die Stimmung, dann die Begrüßung: `sync` weiß jetzt, dass eine ansteht
			sync();
		},
		call(need) {
			const state = session.state.value;
			if (!stage || playing || posing || !state) return;
			if (state.death || state.asleep || state.vacation || state.form === "egg")
				return;
			// Reagiert es gerade oder wird gleich begrüßt, redet der Ruf nicht dazwischen
			if (performance.now() < busyUntil || greetingSoon || dueGreeting) return;
			react(CALLS[need]);
		},
		endDemo() {
			if (!memory.value?.demo) return;
			memory.value = undefined;
			stage?.restore();
			playing = false;
			shownMood = undefined;
			sync();
		},
		setStage(next) {
			stage = next;
			if (!next) return;
			shownMood = undefined;
			if (character) next.setCharacter(character);
			if (quirks) next.setQuirks(quirks);
			next.setKeepsakes(keepsakes);
			if (heft !== undefined) next.setHeft(heft);
			next.setAnticipation(anticipation);
			sync();
		},
		sync: (quiet = false) => sync(quiet),
		perform,
		demo,
		stroke(zone) {
			if (playing) return false;
			const state = session.state.value;
			// Im Schlaf: wachrütteln, ohne Folgen im Kern; eine laufende Reaktion spielt zu Ende
			if (state?.asleep && !state.death) {
				if (performance.now() >= busyUntil) react(ROUSED);
				return false;
			}
			// Müde: Es kuschelt sich in die Hand; gestreichelt ist es trotzdem
			if (shownMood === "tired") {
				pat();
				react(SLEEPY_PET);
				return false;
			}
			// Stolzer Moment: Streicheln ist Loben
			if (state && isProud(state) && !state.asleep) {
				perform("praise");
				return false;
			}
			// Nach einem verlorenen Spiel: Streicheln tröstet; quengelt es, nicht
			if (state && wantsComfort(state) && !state.asleep && !state.whining) {
				if (!pat()) return zone !== "head";
				react(COMFORTED);
				return false;
			}
			// Einen Wunsch erfüllt nur ein angenommenes Streicheln, wie bei jeder Pflege. Am Bauch und
			// an der Seite reagiert Mochipo auch, wenn es nicht als Streicheln zählt
			return pat() || zone !== "head";
		},
		react,
		pose,
		joy,
		breathless,
		endRound(result, game) {
			const state = session.state.value;
			let seconds = LET_DOWN.seconds;
			if (state && countsForMood(state))
				seconds = perform("play", result, game).seconds;
			else if (result === "won") seconds = joy().seconds;
			else react(LET_DOWN);
			if (result === "won") note("won");
			// Rundlich ist Mochipo danach außer Puste; Kochen und Gesichter sind keine Bewegung
			if (game !== "recipe" && game !== "mirror") breathless(seconds * 1000);
		},
		stop() {
			timers.clear();
			greetingSoon = false;
			// Ohne seine Zeitgeber endet auch ein laufender großer Moment
			endMoment(momentRun);
		},
	};
}
