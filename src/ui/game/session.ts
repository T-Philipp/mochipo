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
	type LoadResult,
	type OpenResult,
	type Saved,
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
/** Klappt das Speichern nicht, so oft ein neuer Versuch (Platzhalter). */
export const RETRY_SAVE_MS = 5_000;
/** Beim Start: Pausen vor den Versuchen, den Speicher zu öffnen (Platzhalter). */
const OPEN_WAITS_MS = [0, 300, 1_000, 2_500] as const;
/** Danach beginnt kein neuer Versuch mehr: Niemand soll lange vor einem leeren Bild warten. */
const OPEN_GIVE_UP_MS = 6_000;
/** Antwortet der Speicher so lange nicht, gilt der Versuch als gescheitert. */
const OPEN_TIMEOUT_MS = 4_000;
const SAVE_TIMEOUT_MS = 10_000;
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
	/** Es wird gespielt, das Speichern klappt gerade nicht; die Sitzung versucht es weiter. */
	| "unsaved"
	/**
	 * Der Speicher ließ sich beim Start nicht öffnen. Gespielt wird erst nach einem neuen
	 * Versuch (`tryAgain`) oder bewusst ohne Speichern (`playUnstored`).
	 */
	| "unreachable"
	/** Es wird bewusst ohne Speicher gespielt. */
	| "unstored"
	/**
	 * Der gespeicherte Stand lässt sich nicht lesen. Nichts wird gelöscht und nichts
	 * gespielt, bis der Spieler neu anfängt (`startOver`).
	 */
	| "broken";

export interface SessionOptions {
	/** Öffnet den Speicher (`openStore`). Scheitert es, versucht es die Sitzung mehrmals. */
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
	/** Wartet zwischen zwei Versuchen; nur Tests geben etwas anderes hinein. */
	readonly pause?: (ms: number) => Promise<void>;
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
	/** Nur ohne erreichbaren Speicher (`unreachable`): lädt die Seite neu und versucht es noch einmal. */
	tryAgain(): void;
	/** Nur ohne erreichbaren Speicher (`unreachable`): legt ein Ei, das nirgends gespeichert wird. */
	playUnstored(): Promise<void>;
	/** Der Browser hat die Verbindung zum Speicher beendet: neu verbinden und speichern. */
	connectionLost(): void;
	/**
	 * Darf die Seite neu laden, ohne dass etwas verloren geht? Nicht, solange das Spiel nur im
	 * Arbeitsspeicher steht.
	 */
	mayReload(): boolean;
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

/** Wartet höchstens so lange; danach gilt es als gescheitert. */
function within<T>(work: Promise<T>, ms: number): Promise<T> {
	return new Promise((resolve, reject) => {
		const timer = setTimeout(
			() => reject(new Error("Der Speicher antwortet nicht")),
			ms,
		);
		work.then(resolve, reject).finally(() => clearTimeout(timer));
	});
}

/** Beginnt das Log mit genau diesen Einträgen? */
const startsWith = (log: readonly LogEntry[], begin: readonly LogEntry[]) =>
	begin.length <= log.length &&
	begin.every(
		(entry, i) => entry.at === log[i]?.at && entry.kind === log[i]?.kind,
	);

export function createSession(options: SessionOptions): Session {
	const pause =
		options.pause ??
		((ms: number) => new Promise<void>((done) => setTimeout(done, ms)));
	const phase = signal<Phase>("loading");
	const pet = signal<Pet | undefined>(undefined);
	const state = signal<PetState | undefined>(undefined);
	let store: Store | undefined;
	/** Die Verbindung zum Speicher steht, soweit bekannt. */
	let connected = false;
	let life: Life | undefined;
	let lastOffset: number | undefined;
	let pending: SimulationEvent[] = [];
	let lastSave = Number.NEGATIVE_INFINITY;
	/** Speichern läuft nacheinander, nie zwei zugleich. */
	let saving: Promise<void> = Promise.resolve();
	/** Das Speichern, das noch nicht begonnen hat. */
	let waiting: Promise<void> | undefined;
	/** So viele Aufträge an den Speicher sind noch nicht fertig. */
	let jobs = 0;
	/** Gesehene Formen und Einstellungen, die noch nicht im Speicher stehen. */
	const owedForms = new Map<FormId, number>();
	let owedSettings: Partial<Settings> = {};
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
			owedForms.set(seen, now);
			void payOwed();
		}
		return result.events;
	}

	/** Öffnet einmal. Antwortet der Browser nicht, gilt es als gescheitert. */
	async function openOnce(): Promise<OpenResult> {
		const opening = options
			.open()
			.catch((): OpenResult => ({ ok: false, reason: "failed" }));
		const opened = await within(opening, OPEN_TIMEOUT_MS).catch(
			() => undefined,
		);
		if (opened) return opened;
		// Kommt die Verbindung doch noch, braucht sie niemand mehr
		void opening.then((late) => late.ok && late.store.close());
		return { ok: false, reason: "failed" };
	}

	/**
	 * Baut eine verlorene Verbindung neu auf und gleicht ab, was schon gespeichert ist: Ein
	 * Schreiben, das wir für gescheitert hielten, kann doch angekommen sein. Liegt gar nichts
	 * mehr da, wird das ganze Spiel neu abgelegt. Etwas Fremdes wird nie überschrieben.
	 */
	async function reconnect(): Promise<boolean> {
		store?.close();
		const opened = await openOnce();
		if (!opened.ok) {
			if (opened.reason === "newer") reload();
			return false;
		}
		const next = opened.store;
		try {
			const loaded = await within(next.loadGame(), SAVE_TIMEOUT_MS);
			const current = life;
			if (!current || loaded.kind === "broken") {
				next.close();
				return false;
			}
			let saved: number;
			if (loaded.kind === "none") {
				// Schon verabschiedet, hier oder in einem anderen Fenster: nicht wieder zurückholen
				const companions = await within(next.companions(), SAVE_TIMEOUT_MS);
				if (companions.some((one) => one.petId === current.pet.id)) {
					reload();
					return false;
				}
				const { pet, log, snapshot } = current;
				const result = await within(
					next.startGame({ pet, log, snapshot }, null),
					SAVE_TIMEOUT_MS,
				);
				if (result === "stale") {
					reload();
					return false;
				}
				saved = log.length;
			} else if (
				loaded.kind === "game" &&
				loaded.game.pet.id === current.pet.id &&
				startsWith(current.log, loaded.game.log)
			)
				saved = loaded.game.log.length;
			else {
				// Ein anderes Fenster ist weiter, oder die Daten stammen von einer neueren App
				reload();
				return false;
			}
			store = next;
			connected = true;
			petChanged = true;
			if (life?.pet.id === current.pet.id) life = { ...life, saved };
			return true;
		} catch (error) {
			console.error(error);
			next.close();
			return false;
		}
	}

	/** Die Verbindung ist weg oder ein Schreiben gescheitert: beim nächsten Speichern neu verbinden. */
	function lose(error: unknown) {
		console.error(error);
		connected = false;
	}

	/** Ein Versuch zu speichern. `false`: gescheitert, die Verbindung gilt als verloren. */
	async function saveOnce(): Promise<boolean> {
		if (reloading) return true;
		if (!connected && !(await reconnect())) return false;
		const current = life;
		if (!store || !current || reloading) return true;
		const append = current.log.slice(current.saved);
		const withPet = petChanged;
		petChanged = false;
		try {
			const result = await within(
				store.saveProgress({
					petId: current.pet.id,
					knownEntries: current.saved,
					append,
					snapshot: current.snapshot,
					...(withPet ? { pet: current.pet } : {}),
				}),
				SAVE_TIMEOUT_MS,
			);
			if (result === "stale") {
				reload();
				return true;
			}
			// Inzwischen kann ein neues Ei gelegt sein: Dann gilt der Zähler nicht mehr
			if (life?.pet.id === current.pet.id)
				life = { ...life, saved: current.saved + append.length };
			return true;
		} catch (error) {
			// Gescheitert: Das Tier kommt beim nächsten Speichern wieder mit
			if (withPet) petChanged = true;
			lose(error);
			return false;
		}
	}

	/** Reiht einen Auftrag an den Speicher hinter die laufenden. */
	function enqueue(work: () => Promise<void>): Promise<void> {
		jobs++;
		// Was danach gespeichert werden soll, gehört hinter diesen Auftrag
		waiting = undefined;
		saving = saving
			.then(work)
			.catch((error: unknown) => {
				lose(error);
				phase.value = "unsaved";
			})
			.finally(() => {
				jobs--;
			});
		return saving;
	}

	/** Trägt gesehene Formen und Einstellungen nach. Was scheitert, kommt nach dem Neuverbinden. */
	async function payOwed(): Promise<void> {
		const target = store;
		if (!target || !connected) return;
		const settings = owedSettings;
		try {
			if (Object.keys(settings).length > 0) {
				await target.saveSettings(settings);
				// Inzwischen Geändertes bleibt offen
				if (owedSettings === settings) owedSettings = {};
			}
			for (const [form, at] of [...owedForms]) {
				await target.unlock(form, at);
				owedForms.delete(form);
			}
		} catch (error) {
			// Ist inzwischen neu verbunden, sagt das nichts über die neue Verbindung
			if (store === target) lose(error);
		}
	}

	/** Liest aus dem Speicher; ist die Verbindung weg, einmal neu verbinden. */
	async function read<T>(
		from: (store: Store) => Promise<T>,
	): Promise<T | undefined> {
		if (!store) return undefined;
		const target = store;
		try {
			return await from(target);
		} catch (error) {
			if (store === target) lose(error);
			await save(true);
			return from(store);
		}
	}

	/** Speichert neue Einträge und den Snapshot; `force` auch ohne neue Einträge. */
	function save(force: boolean): Promise<void> {
		if (!store || !life || reloading) return saving;
		const since = options.now() - lastSave;
		const due =
			force ||
			// Die Uhr des Geräts wurde zurückgestellt
			since < 0 ||
			// Klappt es gerade nicht, alle paar Sekunden ein neuer Versuch
			(phase.value === "unsaved"
				? since >= RETRY_SAVE_MS
				: life.log.length > life.saved || since >= IDLE_SAVE_MS);
		if (!due) return saving;
		// Eines wartet schon und nimmt alles Neue mit: Hängt der Speicher, staut sich nichts an
		if (waiting) return waiting;
		lastSave = options.now();
		waiting = enqueue(async () => {
			waiting = undefined;
			if (!life || reloading) return;
			// Safari verliert die Verbindung im Hintergrund: gleich einmal neu verbinden
			const saved = (await saveOnce()) || (await saveOnce());
			if (reloading) return;
			phase.value = saved ? "ready" : "unsaved";
			// Abwarten: Erst danach darf ein Update neu laden
			if (saved) await within(payOwed(), SAVE_TIMEOUT_MS).catch(lose);
		});
		return waiting;
	}

	/**
	 * Legt ein neues Ei und beginnt damit ein neues Spiel im Speicher. Nur in der Reihe
	 * (`enqueue`): Sonst schriebe ein Speichern zu einem Ei, das noch gar nicht liegt.
	 */
	async function layEgg(): Promise<void> {
		life = egg(options.now());
		lastOffset = undefined;
		pending = [];
		seenForm = undefined;
		petChanged = false;
		run(options.now());
		const current = life;
		if (!store || !current) return;
		lastSave = options.now();
		let result: Saved;
		try {
			// Der Snapshot nach dem ersten Rechnen hat schon den Abstand zu UTC
			result = await within(
				store.startGame(
					{ pet: current.pet, log: current.log, snapshot: current.snapshot },
					null,
				),
				SAVE_TIMEOUT_MS,
			);
		} catch (error) {
			// Das nächste Speichern verbindet neu und legt das Spiel dann ab
			lose(error);
			phase.value = "unsaved";
			return;
		}
		if (result === "stale") reload();
		else if (life?.pet.id === current.pet.id)
			life = { ...life, saved: current.log.length };
	}

	/**
	 * Öffnet den Speicher und lädt, mit mehreren Versuchen: Safari gibt ihn auf dem iPhone
	 * manchmal erst nach einem Augenblick her. `undefined`: nicht erreichbar.
	 */
	async function reach(): Promise<LoadResult | "newer" | undefined> {
		const began = Date.now();
		for (const [attempt, wait] of OPEN_WAITS_MS.entries()) {
			// Mindestens zwei Versuche: Friert iOS die App beim Laden ein, ist die Zeit schon um
			if (attempt > 1 && Date.now() - began > OPEN_GIVE_UP_MS) break;
			if (wait > 0) await pause(wait);
			const opened = await openOnce();
			if (!opened.ok) {
				if (opened.reason === "newer") return "newer";
				continue;
			}
			try {
				const loaded = await within(opened.store.loadGame(), SAVE_TIMEOUT_MS);
				store = opened.store;
				connected = true;
				return loaded;
			} catch (error) {
				console.error(error);
				opened.store.close();
			}
		}
		return undefined;
	}

	async function load(): Promise<void> {
		const loaded = await reach();
		if (loaded === undefined) {
			// Kein Ei: Der Spielstand liegt wahrscheinlich noch da und kommt beim nächsten Mal wieder
			phase.value = "unreachable";
			return;
		}
		if (loaded === "newer") {
			reload();
			return;
		}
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
				await enqueue(layEgg);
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
			if (!state.value?.death) return;
			await save(true);
			await enqueue(async () => {
				const current = life;
				const shown = state.value;
				// Schon gelegt (zweimal getippt)
				if (!current || !shown?.death || reloading) return;
				if (store) {
					// Klappt das Speichern nicht, bleibt der Abschied stehen: Die Erinnerung ginge sonst verloren
					if (phase.value !== "ready") return;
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
					const result = await within(
						store.endGame(companion, current.saved),
						SAVE_TIMEOUT_MS,
					);
					if (result === "stale") {
						reload();
						return;
					}
				}
				await layEgg();
			});
		},
		persist: () => save(true),
		leave() {
			watching = false;
			return life ? changePet({ seen: seenNow() }) : save(true);
		},
		async startOver() {
			await ready;
			await enqueue(async () => {
				if (phase.value !== "broken" || !store) return;
				try {
					await within(store.discardGame(), SAVE_TIMEOUT_MS);
				} catch (error) {
					// Verbindung weg: Nach dem Neuladen steht die Karte wieder da
					console.error(error);
					reload();
					return;
				}
				phase.value = "ready";
				await layEgg();
			});
		},
		tryAgain() {
			if (phase.value === "unreachable") reload();
		},
		async playUnstored() {
			if (phase.value !== "unreachable") return;
			phase.value = "unstored";
			await enqueue(layEgg);
		},
		connectionLost() {
			connected = false;
			// Nichts Ungespeichertes da: Neu laden verbindet am einfachsten
			if (phase.value === "broken") {
				reload();
				return;
			}
			void save(true);
		},
		mayReload() {
			if (phase.value === "unsaved" || phase.value === "unstored") return false;
			if (!life) return true;
			// Auch bevor ein Ausfall bemerkt ist: Alles muss im Speicher stehen
			return (
				connected &&
				jobs === 0 &&
				!petChanged &&
				life.log.length === life.saved &&
				Object.keys(owedSettings).length === 0
			);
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
			if (!store) return;
			owedSettings = { ...owedSettings, ...changes };
			await payOwed();
		},
		async memories() {
			await ready;
			const found = await read((from) =>
				Promise.all([from.companions(), from.unlocks()]),
			);
			if (!found) return { companions: [], seen: [] };
			const [companions, unlocks] = found;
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
