/**
 * Spielsitzung: ein Leben am echten Kern, gespeichert in IndexedDB.
 *
 * Jede Aktion kommt mit Zeitpunkt ins Log, dann rechnet `simulate` vom letzten Snapshot bis jetzt, dann
 * werden die neuen Einträge samt Snapshot gespeichert (`saveProgress`). Ohne neue
 * Einträge wird höchstens einmal je `IDLE_SAVE_MS` gespeichert: Das Log allein genügt,
 * um denselben Stand wieder auszurechnen, der Snapshot spart nur Rechenzeit.
 *
 * Kennt kein DOM und keine Uhr: Zeit, Zufall, Speicher und Neuladen kommen als Optionen
 * herein. So laufen dieselben Wege im Test mit `fake-indexeddb`.
 *
 * Gibt es kein Tier, liegt sofort ein neues Ei da; nach dem Abschied legt `newEgg` das
 * nächste.
 */
import { batch, type ReadonlySignal, signal } from "@preact/signals";
import type { Refusal } from "../../core/actions";
import { BALANCE } from "../../core/balance";
import type { SimulationEvent } from "../../core/events";
import { firstSnapshot, simulate } from "../../core/simulate";
import { dayOf, MS_PER_MINUTE } from "../../core/time";
import type {
	Companion,
	Draft,
	FormId,
	LogEntry,
	Pet,
	PetState,
	Shown,
	Snapshot,
} from "../../core/types";
import {
	DEFAULT_SETTINGS,
	type OpenResult,
	type Settings,
	type Store,
} from "../../store/store";
import {
	daysToLearnAt,
	isLearned,
	learned,
	practise,
	type TrickId,
} from "./tricks";

/** Ohne neue Einträge wird höchstens so oft gespeichert (Platzhalter). */
export const IDLE_SAVE_MS = 60_000;
/**
 * So oft wird „zuletzt gesehen“ mitgeschrieben, solange der Spieler hinsieht: genauer als
 * gespeichert wird, aber nicht bei jedem Rechnen ein neues Tier.
 */
const SEEN_EVERY_MS = 15_000;
/** So oft vermerkt die Sitzung einen Besuch, solange die App sichtbar ist (Spielzeit, ms). */
const PRESENCE_EVERY_MS = BALANCE.presenceEveryMinutes * MS_PER_MINUTE;
/** So viele Ereignisse hält die Sitzung, bis die Szene sie abholt; reicht für Tage ohne Besuch. */
const EVENTS_MAX = 200;

/** Wie die Sitzung steht. */
export type Phase =
	/** Der Spielstand wird geladen. */
	| "loading"
	/** Es wird gespielt und gespeichert. */
	| "ready"
	/** Es wird gespielt, aber nicht gespeichert (kein Speicher, privates Fenster). */
	| "unsaved"
	/**
	 * Der gespeicherte Stand lässt sich nicht lesen. Nichts wird gelöscht und nichts
	 * gespielt, bis der Spieler neu anfängt (`startOver`).
	 */
	| "broken";

export interface SessionOptions {
	/** Öffnet den Speicher (`openStore`). Scheitert es, wird ohne Speicher gespielt. */
	readonly open: () => Promise<OpenResult>;
	/** Spielzeit jetzt, Unix-Zeit in ms. */
	readonly now: () => number;
	/** Abstand der Ortszeit zu UTC in Minuten zur Zeit `at`. */
	readonly offsetAt: (at: number) => number;
	/** Neuer Startwert für ein Ei. */
	readonly seed: () => number;
	/** Neue ID für ein Ei. */
	readonly newId: () => string;
	/**
	 * Ein anderes Fenster ist weiter, oder die Daten stammen von einer neueren App:
	 * Die Oberfläche lädt still neu.
	 */
	readonly reload: () => void;
}

export interface Session {
	readonly phase: ReadonlySignal<Phase>;
	readonly pet: ReadonlySignal<Pet | undefined>;
	readonly state: ReadonlySignal<PetState | undefined>;
	/** Wartet, bis der Spielstand geladen ist. */
	readonly ready: Promise<void>;
	/** Rechnet bis jetzt. `present`: Der Spieler sieht hin, Quengeln gilt als gesehen. */
	refresh(present: boolean): void;
	/** Schreibt einen Eintrag ins Log und rechnet. Liefert den Grund, falls abgelehnt. */
	write(draft: Draft<LogEntry>): Refusal | undefined;
	/** Ereignisse, die seit dem letzten Aufruf dazukamen (für die Szene). */
	takeEvents(): readonly SimulationEvent[];
	/** Nach dem Abschied: Erinnerung ablegen und ein neues Ei legen. */
	newEgg(): Promise<void>;
	/** Speichert sofort, was noch fehlt. */
	persist(): Promise<void>;
	/** Der Spieler sieht weg (App im Hintergrund, Seite verlassen): merkt sich Zeit und Schlaf und speichert. */
	leave(): Promise<void>;
	/** Merkt sich, was der Spieler gesehen hat (Form, Stufe, Reifungen, Abschied), und speichert es. */
	markShown(shown: Shown): void;
	/**
	 * Ein neues Fundstück; es bleibt bei diesem Mochipo. `lateDay`: ein später Fund an diesem
	 * Ortstag, der nächste kommt erst nach ein paar Tagen.
	 */
	addFind(find: string, lateDay?: number): void;
	/** Eine Runde „Blüten fangen“ mit so vielen Punkten; ein neuer Rekord bleibt bei diesem Mochipo. */
	noteBlossoms(points: number): void;
	/** Merkt sich die Stufe des Könnens in einem Spiel beim Mochipo. */
	noteSkill(game: string, skill: number): void;
	/**
	 * Eine gelungene Übung: zählt höchstens einmal am Tag (am Ort des Tiers). Sagt, ob sie
	 * gezählt hat und ob das Kunststück damit sitzt.
	 */
	practise(trick: TrickId): "counted" | "learned" | undefined;
	/** Die Kür dieses Ortstags ist geschafft. Sagt, ob zum ersten Mal. */
	noteRecital(day: number): boolean;
	/**
	 * Nur bei unlesbarem Spielstand (`broken`): verwirft ihn und legt ein neues Ei.
	 * Erinnerungen, entdeckte Formen und Einstellungen bleiben.
	 */
	startOver(): Promise<void>;
	/** Einstellungen; ohne Speicher die Vorgaben. */
	settings(): Promise<Settings>;
	/** Speichert geänderte Einstellungen; ohne Speicher gelten sie nur bis zum Neuladen. */
	saveSettings(changes: Partial<Settings>): Promise<void>;
	/** Für die Galerie: Erinnerungen, die jüngste zuerst, und gesehene Formen. */
	memories(): Promise<{
		readonly companions: readonly Companion[];
		readonly seen: readonly FormId[];
	}>;
}

interface Life {
	readonly pet: Pet;
	readonly log: readonly LogEntry[];
	readonly snapshot: Snapshot;
	/** So viele Einträge des Logs stehen schon im Speicher. */
	readonly saved: number;
}

export function createSession(options: SessionOptions): Session {
	const phase = signal<Phase>("loading");
	const pet = signal<Pet | undefined>(undefined);
	const state = signal<PetState | undefined>(undefined);
	let store: Store | undefined;
	let life: Life | undefined;
	let lastOffset: number | undefined;
	let pending: SimulationEvent[] = [];
	let lastSave = Number.NEGATIVE_INFINITY;
	/** Speichern läuft nacheinander, nie zwei zugleich. */
	let saving: Promise<void> = Promise.resolve();
	let reloading = false;
	/** Zuletzt als gesehen gemerkte Form. */
	let seenForm: FormId | undefined;
	/** Das Tier selbst hat sich geändert (`shown`) und muss mit gespeichert werden. */
	let petChanged = false;
	/** Zuletzt etwas ins Log geschrieben (Spielzeit, ms): Davon hängt der nächste Besuch ab. */
	let lastEntry = Number.NEGATIVE_INFINITY;
	/**
	 * Der Spieler sah schon beim vorigen Rechnen hin. Erst dann wird „zuletzt gesehen“
	 * mitgeschrieben: Beim Öffnen und beim Zurückkommen liest die Begrüßung den alten Wert
	 * gleich nach dem ersten Rechnen, er darf dort noch nicht „jetzt“ sein.
	 */
	let watching = false;

	/** Was „zuletzt gesehen“ jetzt festhält: Zeit und ob Mochipo schläft. */
	const seenNow = () => ({
		at: options.now(),
		asleep: state.value?.asleep ?? false,
	});

	/**
	 * Ändert das Tier selbst (nicht sein Log) und merkt vor, es mitzuspeichern. `quiet`: ohne
	 * neues Zeichnen und ohne sofortiges Speichern.
	 */
	function changePet(changes: Partial<Pet>, quiet = false): Promise<void> {
		if (!life) return saving;
		life = { ...life, pet: { ...life.pet, ...changes } };
		petChanged = true;
		if (quiet) return saving;
		pet.value = life.pet;
		return save(true);
	}

	/**
	 * „Zuletzt gesehen“ laufend mitschreiben, solange der Spieler hinsieht: Wer die App hart
	 * schließt, verliert so höchstens den Weg bis zum nächsten Speichern (`IDLE_SAVE_MS`).
	 * Gespeichert wird mit dem nächsten fälligen Speichern. Das Signal `pet` bleibt unberührt:
	 * Es soll nicht jede Sekunde neu zeichnen, und die Begrüßung liest es.
	 */
	function noteSeen() {
		const at = life?.pet.seen?.at;
		if (at !== undefined && options.now() - at < SEEN_EVERY_MS) return;
		void changePet({ seen: seenNow() }, true);
	}

	function reload() {
		if (reloading) return;
		reloading = true;
		options.reload();
	}

	function egg(at: number): Life {
		const created: Pet = {
			schema: 1,
			id: options.newId(),
			seed: options.seed(),
			createdAt: at,
			name: null,
			// Das Ei ist zu sehen, bevor es schlüpft: Schlüpft es bei geschlossener App, spielt der Moment beim Öffnen
			shown: { form: "egg", stage: "egg", growths: [] },
		};
		return {
			pet: created,
			log: [],
			snapshot: firstSnapshot(created, options.offsetAt(at)),
			saved: 0,
		};
	}

	/** Rechnet bis `now` und zeigt das Ergebnis. Liefert, was dabei geschah. */
	function run(now: number): readonly SimulationEvent[] {
		if (!life || reloading) return [];
		// Zeitumstellung oder Reise: neuer Abstand zu UTC, bevor gerechnet wird
		const offset = options.offsetAt(now);
		if (offset !== lastOffset) {
			lastOffset = offset;
			life = {
				...life,
				log: [...life.log, { at: now, kind: "utc-offset", minutes: offset }],
			};
		}
		const result = simulate(life.pet, life.log, life.snapshot, now);
		if (result.kind !== "ok") {
			// Regeln einer neueren App: Diese hier darf nicht weiterrechnen
			reload();
			return [];
		}
		life = { ...life, snapshot: result.snapshot };
		if (result.events.length > 0)
			pending = [...pending, ...result.events].slice(-EVENTS_MAX);
		const current = life;
		batch(() => {
			pet.value = current.pet;
			state.value = result.state;
		});
		// Frei in der Galerie wird eine Form erst, wenn ihr Moment gespielt ist
		const seen = current.pet.shown?.form ?? result.state.form;
		if (seen !== seenForm) {
			seenForm = seen;
			void store?.unlock(seen, now).catch(console.error);
		}
		return result.events;
	}

	/** Speichert neue Einträge und den Snapshot; `force` auch ohne neue Einträge. */
	function save(force: boolean): Promise<void> {
		if (!store || !life || reloading) return saving;
		const due =
			force ||
			life.log.length > life.saved ||
			options.now() - lastSave >= IDLE_SAVE_MS;
		if (!due) return saving;
		lastSave = options.now();
		const target = store;
		saving = saving
			.then(async () => {
				const current = life;
				if (!current || reloading) return;
				const append = current.log.slice(current.saved);
				const withPet = petChanged;
				petChanged = false;
				const result = await target
					.saveProgress({
						petId: current.pet.id,
						knownEntries: current.saved,
						append,
						snapshot: current.snapshot,
						...(withPet ? { pet: current.pet } : {}),
					})
					.catch((error: unknown) => {
						// Gescheitert: Das Tier kommt beim nächsten Speichern wieder mit
						if (withPet) petChanged = true;
						throw error;
					});
				if (result === "stale") {
					reload();
					return;
				}
				// Inzwischen kann ein neues Ei gelegt sein: Dann gilt der Zähler nicht mehr
				if (life?.pet.id === current.pet.id)
					life = { ...life, saved: current.saved + append.length };
			})
			.catch((error: unknown) => {
				console.error(error);
				phase.value = "unsaved";
			});
		return saving;
	}

	/** Legt ein neues Ei und beginnt damit ein neues Spiel im Speicher. */
	async function layEgg(): Promise<void> {
		life = egg(options.now());
		lastOffset = undefined;
		pending = [];
		seenForm = undefined;
		petChanged = false;
		run(options.now());
		const current = life;
		if (!store || !current) return;
		// Der Snapshot nach dem ersten Rechnen hat schon den Abstand zu UTC
		const result = await store.startGame(
			{ pet: current.pet, log: current.log, snapshot: current.snapshot },
			null,
		);
		if (result === "stale") {
			reload();
			return;
		}
		if (life?.pet.id === current.pet.id)
			life = { ...life, saved: current.log.length };
		lastSave = options.now();
	}

	async function load(): Promise<void> {
		const opened = await options
			.open()
			.catch((): OpenResult => ({ ok: false, reason: "failed" }));
		if (!opened.ok) {
			if (opened.reason === "newer") {
				reload();
				return;
			}
			// Kein Speicher: spielen ohne Speichern
			phase.value = "unsaved";
			await layEgg();
			return;
		}
		store = opened.store;
		const loaded = await store.loadGame();
		switch (loaded.kind) {
			case "newer":
				reload();
				return;
			case "broken":
				console.error(loaded.reason);
				phase.value = "broken";
				return;
			case "none":
				phase.value = "ready";
				await layEgg();
				return;
			case "game":
				phase.value = "ready";
				life = { ...loaded.game, saved: loaded.game.log.length };
				lastSave = options.now();
				run(options.now());
				return;
		}
	}

	const ready = load().catch((error: unknown) => {
		console.error(error);
		phase.value = "unsaved";
	});

	function write(draft: Draft<LogEntry>): Refusal | undefined {
		if (!life) return "unknown";
		const at = options.now();
		lastEntry = at;
		const index = life.log.length;
		life = { ...life, log: [...life.log, { ...draft, at } as LogEntry] };
		const events = run(at);
		void save(false);
		for (const event of events)
			if (event.kind === "refused" && event.entry === index)
				return event.reason;
		return undefined;
	}

	return {
		phase,
		pet,
		state,
		ready,
		refresh(present) {
			run(options.now());
			if (present && watching) noteSeen();
			watching = present;
			const current = state.value;
			const unseenWhining =
				current?.whining && current.whining.seenAt === null && !current.asleep;
			// Wer hinsieht, ist da: beim Öffnen und alle paar Minuten ein Besuch
			const due =
				!current?.death && options.now() - lastEntry >= PRESENCE_EVERY_MS;
			if (present && (unseenWhining || due)) write({ kind: "visit" });
			else void save(false);
		},
		write,
		takeEvents() {
			const taken = pending;
			pending = [];
			return taken;
		},
		async newEgg() {
			const current = life;
			const shown = state.value;
			if (!current || !shown?.death) return;
			await save(true);
			if (store && phase.value === "ready") {
				const companion: Companion = {
					schema: 1,
					petId: current.pet.id,
					name: current.pet.name,
					stage: shown.stage,
					form: shown.form,
					growths: shown.growths,
					livedMinutes: shown.livedMinutes,
					cause: shown.death.cause,
					diedAt: current.pet.createdAt + shown.death.minute * MS_PER_MINUTE,
					tricks: learned(current.pet.tricks),
				};
				const saved = life?.saved ?? current.saved;
				if ((await store.endGame(companion, saved)) === "stale") {
					reload();
					return;
				}
			}
			await layEgg();
		},
		persist: () => save(true),
		leave() {
			watching = false;
			return life ? changePet({ seen: seenNow() }) : save(true);
		},
		async startOver() {
			await ready;
			if (phase.value !== "broken" || !store) return;
			await store.discardGame();
			phase.value = "ready";
			await layEgg();
		},
		async settings() {
			await ready;
			if (!store) return DEFAULT_SETTINGS;
			return store.settings().catch((error: unknown) => {
				console.error(error);
				return DEFAULT_SETTINGS;
			});
		},
		async saveSettings(changes) {
			await ready;
			await store?.saveSettings(changes).catch(console.error);
		},
		async memories() {
			await ready;
			if (!store) return { companions: [], seen: [] };
			const [companions, unlocks] = await Promise.all([
				store.companions(),
				store.unlocks(),
			]);
			return { companions, seen: unlocks.map((unlock) => unlock.form) };
		},
		addFind(find, lateDay) {
			if (!life || life.pet.finds?.includes(find)) return;
			void changePet({
				finds: [...(life.pet.finds ?? []), find],
				...(lateDay === undefined ? {} : { lateFindDay: lateDay }),
			});
		},
		noteBlossoms(points) {
			if (!life || points <= (life.pet.bestBlossoms ?? -1)) return;
			void changePet({ bestBlossoms: points });
		},
		noteSkill(game, skill) {
			if (!life || (life.pet.skills?.[game] ?? 0) === skill) return;
			void changePet({ skills: { ...life.pet.skills, [game]: skill } });
		},
		practise(trick) {
			const now = state.value;
			if (!life || !now) return undefined;
			// Wie schnell es lernt, hängt an der Erziehung
			const tricks = practise(
				life.pet.tricks,
				trick,
				dayOf(now, life.pet),
				daysToLearnAt(now.discipline),
			);
			if (!tricks) return undefined;
			void changePet({ tricks });
			return isLearned(tricks, trick) ? "learned" : "counted";
		},
		noteRecital(day) {
			if (!life || life.pet.recitalDay === day) return false;
			void changePet({ recitalDay: day });
			return true;
		},
		markShown(shown) {
			void changePet({ shown });
		},
	};
}
