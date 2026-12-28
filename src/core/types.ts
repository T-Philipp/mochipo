/**
 * Typen des Spielkerns.
 *
 * Der Kern kennt keine Darstellung: keine Animationen, Augenzustände, Effekte oder
 * Laute. Er liefert Zustand und Charakterzüge, die Szene macht daraus einen Ausdruck.
 *
 * Gespeichert werden stabile IDs: englisch, klein geschrieben, mit Bindestrich. Sie
 * werden nie umbenannt oder wiederverwendet. Stufen, Formen und Reifungen sind deshalb
 * bewusst `string` und kein fester Satz von Namen – was dahintersteht, sagt der Katalog
 * in `forms.ts`, und der kann wachsen. Unbekannte IDs fallen dort auf einen Ersatz
 * zurück.
 *
 * Zwei Zeitachsen, beide in Minuten:
 * - Uhr-Minuten zählen seit `Pet.createdAt` und laufen immer weiter.
 * - Gelebte Minuten stehen im Urlaubs-Modus. An ihnen hängen Alter und Stufen.
 */

// ── IDs ──────────────────────────────────────────────────────────────────────

/** Altersstufe, etwa `egg` oder `adult`. Katalog: `forms.ts`. */
export type StageId = string;
/** Form (Figur), etwa `baby` oder `adult-playful`. Katalog: `forms.ts`. */
export type FormId = string;
/** Entwicklung innerhalb einer Stufe, die die Figur nicht tauscht, etwa `bloom`. */
export type GrowthId = string;

/** Füllstand von Sattheit und Laune. */
export type Level = 0 | 1 | 2 | 3 | 4;
/** Zahl der Häufchen im Bild. */
export type PoopCount = 0 | 1 | 2 | 3 | 4;

export type Health = "healthy" | "sick" | "critical" | "dead";
export type DeathCause = "old-age" | "hunger" | "sickness";

/** Arten von Pflegefehlern. */
export type CareMistakeKind = "hunger" | "mood" | "poop" | "light";

/**
 * Vorlieben: womit man Mochipo freiwillig Freude macht. Gezählt als Anteil,
 * nicht als Menge; jede Beschäftigung im Katalog (`ActivityDef`) zahlt auf eine oder
 * mehrere ein.
 */
export type PreferenceId =
	"nimble" | "curious" | "waterbaby" | "diligent" | "cuddly" | "gourmet";

/**
 * Charakterzüge: die Vorlieben, dazu brav und frech (Erziehung), Nachteule (Uhrzeit) und
 * rundlich (Gewicht). „Brav oder frech“ ist ein Zug mit zwei Polen; beide stehen hier
 * einzeln, damit die Regeln der Formen jeden Pol für sich nennen können.
 */
export type TraitId =
	PreferenceId | "obedient" | "cheeky" | "night-owl" | "round";

/** Jeder Zug als Zahl von 0 bis 1. Wird aus dem Zustand berechnet (`traits.ts`). */
export type Traits = Readonly<Record<TraitId, number>>;

// ── Tier, Log, Snapshot ──────────────────────────────────────────────────────

export interface Pet {
	readonly schema: 1;
	/** Zufällige UUID; erzeugt die Oberfläche. */
	readonly id: string;
	/** Startwert für den Zufall, ganze Zahl von 0 bis 2^32 − 1. */
	readonly seed: number;
	/** Unix-Zeit in ms, zu der das Ei erschien. Das ist Uhr-Minute 0. */
	readonly createdAt: number;
	/** Den Namen gibt es erst beim Schlüpfen. Der Kern benutzt ihn nicht. */
	readonly name: string | null;
	/**
	 * Was der Spieler zuletzt gesehen hat. Weicht der Zustand davon ab, spielt beim
	 * nächsten Hinsehen der Moment dazwischen (Schlüpfen, Entwicklung). Fehlt es, gilt das
	 * Jetzt als gesehen. Der Kern benutzt es nicht.
	 */
	readonly shown?: Shown | undefined;
	/**
	 * Zuletzt hingesehen: Daran misst die Begrüßung die Pause. Gesetzt, wenn der
	 * Spieler die App verlässt. Fehlt es, etwa bei einem frischen Ei, gibt es keine
	 * Begrüßung. Der Kern benutzt es nicht.
	 */
	readonly seen?: Seen | undefined;
	/** Fundstücke dieses Mochipo, Namen der Bilder. Der Kern benutzt sie nicht. */
	readonly finds?: readonly string[] | undefined;
	/**
	 * Ortstag des letzten späten Funds: Erwachsene finden höchstens alle paar Tage
	 * einen. Der Kern benutzt ihn nicht.
	 */
	readonly lateFindDay?: number | undefined;
	/** Rekord in „Blüten fangen“: die meisten Punkte in einer Runde. Der Kern benutzt ihn nicht. */
	readonly bestBlossoms?: number | undefined;
	/**
	 * Stufe des Könnens je Spiel, 0 bis 2 (`src/ui/game/rounds.ts`); fehlt eines, ist es 0. Der
	 * Kern benutzt sie nicht.
	 */
	readonly skills?: Readonly<Record<string, number>> | undefined;
	/** Kunststücke dieses Mochipo und wie weit sie geübt sind. Der Kern benutzt sie nicht. */
	readonly tricks?: Readonly<Record<string, TrickProgress>> | undefined;
	/** Ortstag der zuletzt geschafften Kür auf der Turnmatte. Der Kern benutzt ihn nicht. */
	readonly recitalDay?: number | undefined;
}

/** Was Regeln vom Tier brauchen, die nach der Ortszeit fragen: den Zeitpunkt des Eis. */
export type Born = Pick<Pet, "createdAt">;
/** Was Regeln vom Tier brauchen, die würfeln: den Startwert. */
export type Seeded = Pick<Pet, "seed">;
/** Beides: für Regeln, die nach der Ortszeit fragen und würfeln. */
export type Who = Born & Seeded;

/** Wie weit ein Kunststück geübt ist. */
export interface TrickProgress {
	/** An so vielen Tagen geübt. */
	readonly days: number;
	/** Der zuletzt gezählte Tag (`localDay`). */
	readonly lastDay: number;
	/**
	 * Sitzt es? Wie viele Übungstage es braucht, hängt an der Erziehung; was einmal sitzt,
	 * bleibt. Fehlt es, zählen die Tage.
	 */
	readonly learned?: boolean | undefined;
}

/** Wann der Spieler zuletzt hingesehen hat, und ob Mochipo da schlief. */
export interface Seen {
	/** Unix-Zeit in ms. */
	readonly at: number;
	/** Schlief Mochipo, als der Spieler wegsah? Dann zählt sein Schlaf ab da. */
	readonly asleep: boolean;
}

/** Form, Stufe und Reifungen, so wie sie zu sehen waren. */
export interface Shown {
	readonly form: FormId;
	/** Für das Altwerden: Der Senior behält seine Form. Kann fehlen. */
	readonly stage?: StageId | undefined;
	readonly growths: readonly GrowthId[];
	/** Der Abschied ist gesehen; beim Öffnen gleich die Erinnerungskarte. */
	readonly gone?: boolean | undefined;
}

/** Pflege-Aktionen ohne weitere Angaben. */
export type SimpleCareKind =
	| "meal"
	| "snack"
	| "clean"
	| "medicine"
	| "light-off"
	| "light-on"
	| "praise"
	/** Nein beim Quengeln: das ✕. Holt den verweigerten Handgriff nach. */
	| "scold"
	/** Nachgeben beim Quengeln: Tipp auf die Quengelblase. */
	| "give-in"
	| "stroke"
	/**
	 * Ein Treffer beim Ballspielen außerhalb eines Minispiels: kleine Belohnung, ein paar
	 * Treffer heben die Laune (`care.toy.hitsPerMood`).
	 */
	| "toy"
	/** Einen Fleck abwaschen, im Bad mit dem Schwamm. */
	| "wash"
	/**
	 * Eine gelungene Übung auf der Turnmatte: nimmt ab wie ein Spiel, hebt die Laune wie
	 * ein Streicheln und ist Zuwendung.
	 */
	| "exercise";

/** Was der Spieler mit Mochipo tut. `at` ist Unix-Zeit in ms. */
export type CareAction =
	| {
			readonly at: number;
			readonly kind: SimpleCareKind;
			/**
			 * Was genau: eine ID aus dem Katalog der Beschäftigungen, etwa das
			 * Gericht oder das Spielzeug. Fehlt sie oder ist sie unbekannt, zählt die
			 * allgemeine Beschäftigung dieser Art.
			 */
			readonly activity?: string;
	  }
	/** Eine Runde des Minispiels; das Ergebnis meldet die Oberfläche. */
	| {
			readonly at: number;
			readonly kind: "play";
			readonly result: "won" | "lost";
			/** Welches Spiel, eine ID aus dem Katalog der Beschäftigungen. */
			readonly activity?: string;
	  };

export type CareKind = CareAction["kind"];

/** Ein Eintrag ohne Zeitpunkt; den setzt, wer ihn ins Log schreibt. */
export type Draft<E extends { readonly at: number }> = E extends unknown
	? Omit<E, "at">
	: never;

/** Was die Oberfläche dem Kern außer der Pflege mitteilt. */
export type SystemEntry =
	/**
	 * Abstand der Ortszeit zu UTC in Minuten (Berlin im Winter: 60). Beim Anlegen
	 * des Tiers und bei jeder Änderung (Sommerzeit, Reise).
	 */
	| {
			readonly at: number;
			readonly kind: "utc-offset";
			readonly minutes: number;
	  }
	| { readonly at: number; readonly kind: "vacation-start" }
	| { readonly at: number; readonly kind: "vacation-end" }
	/**
	 * Der Spieler schaut hin: App geöffnet oder wieder im Vordergrund. Daran hängt,
	 * was „bis zum nächsten Besuch wartet“ (Quengeln).
	 */
	| { readonly at: number; readonly kind: "visit" };

/**
 * Ein Eintrag im Log. Das Log ist ein Tagebuch in zeitlicher Reihenfolge; Einträge
 * mit unbekannter Art überspringt die Simulation.
 */
export type LogEntry = CareAction | SystemEntry;

/**
 * Der zuletzt berechnete Zustand. Er ist die Wahrheit: Das Log wird nie über ihn
 * hinaus neu durchgerechnet. Neue Regeln gelten erst ab hier.
 */
export interface Snapshot {
	readonly schema: 1;
	/** Regelversion, mit der dieser Zustand berechnet wurde (`RULES_VERSION`). */
	readonly rules: number;
	readonly petId: string;
	readonly state: PetState;
	/** Wie viele Einträge des Logs schon eingerechnet sind. */
	readonly appliedEntries: number;
}

/** Erinnerung an ein verstorbenes Tier. */
export interface Companion {
	readonly schema: 1;
	readonly petId: string;
	/** `null`, wenn es starb, bevor es einen Namen bekam. */
	readonly name: string | null;
	readonly stage: StageId;
	readonly form: FormId;
	readonly growths: readonly GrowthId[];
	/** Alter in gelebten Minuten. */
	readonly livedMinutes: number;
	readonly cause: DeathCause;
	/** Unix-Zeit in ms. */
	readonly diedAt: number;
	/** Gelernte Kunststücke; kann fehlen. */
	readonly tricks?: readonly string[] | undefined;
}

// ── Zustand ──────────────────────────────────────────────────────────────────

/** Zähler, die an Zeit hängen. Alle in Minuten, sofern nichts anderes dasteht. */
export interface Timers {
	/**
	 * Weg bis zum nächsten Abbau der Sattheit, in Hundertstel Minuten: Eine wache
	 * Minute zählt 100, eine im Schlaf weniger. Ganze Zahlen, damit nichts verrutscht.
	 */
	readonly fullnessProgress: number;
	/** Weg bis zum nächsten Abbau der Laune, gezählt wie bei der Sattheit. */
	readonly moodProgress: number;
	/** Wache Minuten am Stück mit Sattheit 0. */
	readonly hungryMinutes: number;
	/** Wache Minuten am Stück mit Laune 0. */
	readonly sadMinutes: number;
	/** Wache Minuten, seit das älteste Häufchen liegt. */
	readonly dirtyMinutes: number;
	/**
	 * Zählerstände, ab denen die Blöcke der Pflegefehler gerechnet werden. Beim
	 * Stufenwechsel rücken sie auf den aktuellen Stand: Die neue Stufe beginnt mit
	 * einer frischen Frist, ohne dass die Zähler selbst – an denen der kritische
	 * Zustand hängt – zurückspringen.
	 */
	readonly hungryBlockFrom: number;
	readonly sadBlockFrom: number;
	readonly dirtyBlockFrom: number;
	/** Minuten am Stück mit Licht an, während Mochipo nachts schläft. Tagsüber ohne Bedeutung. */
	readonly lightOnAsleepMinutes: number;
	/** Wache Minuten krank ohne Behandlung. */
	readonly sickMinutes: number;
	/** Wache Minuten im kritischen Zustand. */
	readonly criticalMinutes: number;
}

/** Ein Kalendertag am Ort (fortlaufend gezählt) und wie oft an ihm etwas gezählt hat. */
export interface DayCount {
	readonly day: number;
	readonly count: number;
}

/** Was in einer Stufe zusammenkam. */
export interface StageTally {
	readonly careMistakes: number;
	/** Tage mit mindestens einer Zuwendung (Spielen, Ballspielen, Loben, Streicheln). */
	readonly affectionDays: number;
	/**
	 * Gezähltes Streicheln: höchstens einmal je Stunde (`care.stroke.bonusEveryMinutes`).
	 * Wächst mit der Zahl der Besuche – daran hängt, wer als besonders eifrig gilt.
	 */
	readonly strokes: number;
}

/** Rohdaten des Spielstils seit dem Schlüpfen; daraus entstehen die Charakterzüge. */
export interface StyleCounters {
	readonly plays: number;
	readonly meals: number;
	readonly snacks: number;
	/** Streicheln, höchstens einmal je Stunde gezählt. */
	readonly strokes: number;
	/**
	 * Füttern, Spielen, Saubermachen, Waschen, Medizin, Streicheln (gezählt wie `strokes`)
	 * und Ballspielen (je voller Punkt Laune).
	 */
	readonly careTotal: number;
	/** Davon am Abend, in Ortszeit. */
	readonly careEvening: number;
}

/**
 * Was Mochipo etwas beibringt: Grenzen (Nein), Routinen (rechtzeitig ins Bett,
 * erst die Mahlzeit), Ermutigung (Kunststück üben, Trost nach einem verlorenen Spiel).
 */
export type LessonKind = "no" | DailyLesson;
/** Diese Faktoren zählen höchstens einmal am Tag. */
export type DailyLesson = "bedtime" | "trick" | "comfort" | "meal";

/**
 * Quengel-Lagen: Mochipo will etwas, das gerade nicht gut ist – naschen, obwohl
 * es satt ist; zur Schlafenszeit weiterspielen; nicht baden; keine Medizin.
 */
export type WhineWish = "snack" | "stay-up" | "no-bath" | "no-medicine";

/** Handgriffe, die Mochipo nach dem Nachgeben eine Weile nicht zulässt. */
export type HoldoutKind = "wash" | "medicine";

export interface PetState {
	// Zeit
	/** Uhr-Minute seit `Pet.createdAt`, bis zu der gerechnet ist. */
	readonly minute: number;
	/** Gelebte Minuten; stehen im Urlaubs-Modus. */
	readonly livedMinutes: number;
	/** Abstand der Ortszeit zu UTC, zuletzt aus dem Log. */
	readonly utcOffsetMinutes: number;

	// Entwicklung
	readonly stage: StageId;
	readonly form: FormId;
	/** Erreichte Reifungen, etwa `bloom` für die Reifeform. */
	readonly growths: readonly GrowthId[];
	/** Gelebte Minute, in der die aktuelle Stufe begann. */
	readonly stageEnteredAt: number;
	/** Minuten, um die Hilfe des Spielers die aktuelle Stufe verkürzt hat (das Ei). */
	readonly stageCredit: number;
	/**
	 * Angeborenes Temperament: je Zug ein kleiner Zuschlag von 0 bis unter 1, bei der
	 * Begabung ein großer, beim Anlegen aus dem Startwert gewürfelt. Fehlt ein Zug, hat er
	 * keinen Zuschlag.
	 */
	readonly temperament: Readonly<Partial<Record<TraitId, number>>>;
	/** Die Begabung, wenn sie für die aktuelle Form den Ausschlag gab; sonst `null`. */
	readonly formGift: PreferenceId | null;

	// Sichtbare Werte
	readonly fullness: Level;
	readonly mood: Level;
	readonly poops: PoopCount;
	/** Gewicht in Gramm. */
	readonly weight: number;
	/** Erziehung in Prozent, 0 bis 100. */
	readonly discipline: number;
	/**
	 * Zusammenfassung für die Oberfläche; die Regeln halten sie stimmig:
	 * `dead` genau dann, wenn `death` gesetzt ist. `sick` heißt krank (`illness`) und
	 * noch nicht kritisch. `critical` kann von Hunger oder Krankheit kommen – woher,
	 * sagen `illness` und die Zähler in `timers`.
	 */
	readonly health: Health;
	readonly asleep: boolean;
	readonly lightOn: boolean;
	/** Quengeln; `null` = quengelt nicht. */
	readonly whining: {
		/** Was Mochipo will, obwohl es gerade nicht gut ist. */
		readonly wants: WhineWish;
		/** Uhr-Minute, in der es begann. */
		readonly since: number;
		/** Uhr-Minute, in der der Spieler es zum ersten Mal sah; `null` = noch nicht. */
		readonly seenAt: number | null;
		/** Wache Minuten seit dem Sehen – so lange läuft die Frist zum Nein schon. */
		readonly seenFor: number;
	} | null;
	/** Uhr-Minute, mit der ein „stolzer Moment“ endet; davor zählt Loben. */
	readonly proudUntil: number | null;
	/** Uhr-Minute, in der das letzte Quengeln begann: danach eine Weile keins. */
	readonly lastWhineAt: number | null;
	/** Uhr-Minute des letzten Lobs, das gezählt hat. */
	readonly lastPraiseAt: number | null;
	/** Wie oft Loben an diesem Ortstag gezählt hat. */
	readonly praisesOn: DayCount | null;
	/**
	 * Nach einem verlorenen Spiel will Mochipo getröstet werden: bis zu dieser
	 * Uhr-Minute hält es den Kopf hin, Streicheln tröstet. `null` = nicht.
	 */
	readonly comfortUntil: number | null;
	/** Je Faktor, der höchstens einmal am Tag zählt: der Ortstag, an dem er zuletzt zählte. */
	readonly lessonDays: Readonly<Partial<Record<DailyLesson, number>>>;
	/** Ortstag, an dem Mochipo zuletzt etwas gegessen hat, Mahlzeit oder Snack. */
	readonly lastEatenDay: number | null;
	/**
	 * Der zuletzt gezählte Faktor der Erziehung: Die Szene zeigt dazu ein Sternchen.
	 * Loben gehört nicht dazu, es hat eigene Sterne.
	 */
	readonly lesson: {
		readonly kind: LessonKind;
		readonly minute: number;
	} | null;
	/**
	 * Nachgegeben beim Weiterspielen: bis zu dieser Uhr-Minute bleibt Mochipo wach.
	 * Bleibt bis zum Aufwachen stehen – dann folgt die zu kurze Nacht.
	 */
	readonly stayUpUntil: number | null;
	/** Nach einer zu kurzen Nacht sieht Mochipo bis zu dieser Uhr-Minute müde aus. */
	readonly groggyUntil: number | null;
	/** Nachgegeben beim Baden oder bei der Medizin: bis zu dieser Uhr-Minute nicht. */
	readonly holdout: Readonly<Partial<Record<HoldoutKind, number>>>;
	/** Urlaubs-Modus; `null` = läuft normal. */
	readonly vacation: { readonly since: number } | null;
	readonly death: {
		readonly cause: DeathCause;
		/** Uhr-Minute des Todes. */
		readonly minute: number;
	} | null;

	// Verborgen
	/** Krankheit; `null` = nicht krank. */
	readonly illness: { readonly dosesLeft: number } | null;
	readonly timers: Timers;
	/** Je durchlebter Stufe die Pflegefehler und Tage mit Zuwendung. */
	readonly tallies: Readonly<Record<StageId, StageTally>>;
	/** Je Art: der Ortstag des letzten Pflegefehlers und wie viele es an ihm waren – für den Deckel. */
	readonly mistakeDays: Readonly<Partial<Record<CareMistakeKind, DayCount>>>;
	/** Ortstag der letzten Zuwendung, damit jeder Tag nur einmal zählt. */
	readonly lastAffectionDay: number | null;
	readonly style: StyleCounters;
	/** Uhr-Minuten der Snacks im Zeitfenster der Krankheitsregel. */
	readonly recentSnacks: readonly number[];
	/** Je Mahlzeit, die noch unterwegs ist: Minuten, bis daraus ein Häufchen wird. */
	readonly digestion: readonly number[];
	/** Uhr-Minute des letzten Streichelns, das gezählt hat. */
	readonly lastStrokeAt: number | null;
	/** Treffer mit dem Ball seit dem letzten Punkt Laune. */
	readonly toyHits: number;
	/** Wie oft seit dem letzten gezählten Streicheln weiter gestreichelt wurde. */
	readonly strokesMore: number;
	/** Uhr-Minute, in der der Ball zuletzt auf die Vorlieben einzahlte. */
	readonly lastToyLikeAt: number | null;
	/**
	 * Vorlieben: je Vorliebe eine Summe, die mit der Zeit verblasst (jüngere
	 * Tage zählen mehr), Stand bei `likesAt` (gelebte Minuten). Gelesen als Anteil.
	 */
	readonly likes: Readonly<Partial<Record<PreferenceId, number>>>;
	readonly likesAt: number;
	/**
	 * Wie oft welches Gericht gewählt wurde. Wird nur gezählt; gelesen wird es noch
	 * nirgends (gedacht für Lieblingsgerichte).
	 */
	readonly dishes: Readonly<Record<string, number>>;
	/**
	 * Andenken: beim Verlassen einer Stufe die stärkste Vorliebe, wenn eine deutlich
	 * hervorsticht.
	 */
	readonly keepsakes: readonly Keepsake[];
	/**
	 * Bis zu dieser Uhr-Minute ist jemand da: Jeder Eintrag des Spielers im
	 * Log (Pflege, Besuch) zählt für `presenceMinutes`. 0: noch nie.
	 */
	readonly presentUntil: number;
	/** Flecken auf dem Gelee, vom Spielen und Naschen; 0 bis `dirt.maxSpots`. */
	readonly spots: number;
	/** Laufende Nummer der Würfe für Flecken: Mehrere in einer Minute würfeln je für sich. */
	readonly dirtRolls: number;
}

// ── Katalog: Stufen, Formen, Reifungen ───────────────────────────────────────

/** Schlafzeit in Ortszeit, als Minuten seit Mitternacht. Darf über Mitternacht gehen. */
export interface SleepWindow {
	readonly from: number;
	readonly to: number;
}

/** Wie lange eine Stufe dauert, in gelebten Minuten. */
export type StageDuration =
	| { readonly kind: "fixed"; readonly minutes: number }
	/**
	 * Nach Pflege: Grundwert, minus Abzug je Pflegefehler im ganzen Leben, plus ein
	 * Tag je `affectionDaysPerBonusDay` Tage mit Zuwendung. Abzug und Zugabe sind gedeckelt.
	 */
	| {
			readonly kind: "by-care";
			readonly baseDays: number;
			readonly daysPerMistake: number;
			readonly maxPenaltyDays: number;
			readonly affectionDaysPerBonusDay: number;
			readonly maxBonusDays: number;
	  };

/** Zahlen einer Stufe. Die Werte stehen in `balance.ts`. */
export interface StageNumbers {
	readonly duration: StageDuration;
	/** Sattheit sinkt um 1 alle so viele wache Minuten; `null` = kein Abbau. */
	readonly fullnessEveryMinutes: number | null;
	/** Laune sinkt um 1 alle so viele wache Minuten; `null` = kein Abbau. */
	readonly moodEveryMinutes: number | null;
	/** So lange nach einer Mahlzeit entsteht ein Häufchen; `null` = keins. */
	readonly poopAfterMinutes: number | null;
	/** `null` = schläft nicht. */
	readonly sleep: SleepWindow | null;
	/**
	 * Aktionen, mit denen der Spieler die Stufe verkürzt: je Aktion so viele Minuten.
	 * In einer Stufe ohne Bedürfnisse (dem Ei) sind das die einzigen Aktionen, die gehen.
	 */
	readonly help?: Readonly<Partial<Record<CareKind, number>>>;
	/** Normalgewicht in Gramm. */
	readonly normalWeight: number;
}

/** Wann eine Form als „sticht heraus“ gilt. */
export interface FormChoice {
	/** So stark muss die beste Form mindestens sein. */
	readonly minScore: number;
	/** So weit muss sie vor der zweitbesten liegen. */
	readonly minLead: number;
}

export interface StageDef extends StageNumbers {
	readonly id: StageId;
	/** Die Stufe danach; `null` = hier endet das Leben auf natürliche Weise. */
	readonly next: StageId | null;
	/** `true`: Beim Eintritt bleibt die bisherige Form (Senior). Sonst wird neu gewählt. */
	readonly keepsForm: boolean;
	/** Schwellen für die Wahl der Form beim Eintritt. Fehlt sie, zählt allein der Vergleich. */
	readonly choice?: FormChoice;
}

/** Bedingung an den Zustand. Unbekannte Arten gelten als nicht erfüllt. */
export type Condition =
	| {
			readonly kind: "trait-at-least";
			readonly trait: TraitId;
			readonly value: number;
	  }
	| { readonly kind: "discipline-at-least"; readonly value: number }
	/**
	 * Vielseitig: mindestens `count` Vorlieben sind mindestens `value` stark. Hängt
	 * an keinem bestimmten Geschmack; neue Vorlieben zählen von selbst mit.
	 */
	| {
			readonly kind: "varied-at-least";
			readonly count: number;
			readonly value: number;
	  }
	/** Pflegefehler in den genannten Stufen zusammen. */
	| {
			readonly kind: "care-mistakes-at-most";
			readonly stages: readonly StageId[];
			readonly value: number;
	  }
	/** Tage mit Zuwendung in den genannten Stufen zusammen. */
	| {
			readonly kind: "affection-days-at-least";
			readonly stages: readonly StageId[];
			readonly value: number;
	  }
	/** Anteil einer Vorliebe an allen Freuden, ohne das Angeborene. */
	| {
			readonly kind: "share-at-least";
			readonly preference: PreferenceId;
			readonly value: number;
	  }
	/** Gezähltes Streicheln in den genannten Stufen zusammen. */
	| {
			readonly kind: "strokes-at-least";
			readonly stages: readonly StageId[];
			readonly value: number;
	  };

/** Wie stark die Charakterzüge für eine Form sprechen. */
export interface Affinity {
	/**
	 * `together`: gewichteter Durchschnitt der Züge („zusammen überwiegen“).
	 * `strongest`: der stärkste gewichtete Zug („am stärksten“).
	 */
	readonly combine: "together" | "strongest";
	readonly traits: readonly {
		readonly trait: TraitId;
		readonly weight: number;
	}[];
}

export interface FormDef {
	readonly id: FormId;
	/** Stufe, bei deren Eintritt diese Form zur Wahl steht. */
	readonly stage: StageId;
	/**
	 * Ersatz der Stufe: gewinnt, wenn keine Form heraussticht, und steht für
	 * unbekannte IDs ein. Genau eine je Stufe, die Formen wählt.
	 */
	readonly fallback?: true;
	/** Geheimform: Sind alle Bedingungen erfüllt, hat sie Vorrang. */
	readonly requires?: readonly Condition[];
	readonly affinity?: Affinity;
	/**
	 * Form der Erziehung: steht nur zur Wahl, wenn keine Vorliebe heraussticht. Dann
	 * entscheidet ihre Neigung (brav, frech) vor dem Ersatz.
	 */
	readonly upbringing?: true;
	/** Eigene Schlafzeit statt der Schlafzeit der Stufe. */
	readonly sleep?: SleepWindow;
}

/** Entwicklung innerhalb einer Stufe, etwa die Reifeform. */
export interface GrowthDef {
	readonly id: GrowthId;
	readonly stage: StageId;
	/** Geprüft wird genau einmal: so viele gelebte Minuten nach Beginn der Stufe. */
	readonly afterMinutes: number;
	readonly requires: readonly Condition[];
}

/** Ein Andenken an eine Stufe. */
export interface Keepsake {
	readonly stage: StageId;
	readonly preference: PreferenceId;
}

/**
 * Eine Beschäftigung im Katalog. Neues im Spiel (ein Spiel, ein Gericht, ein
 * Spielzeug) ist ein neuer Eintrag; die Regeln bleiben, wie sie sind.
 */
export interface ActivityDef {
	/** Wie sie im Log steht (`CareAction.activity`). */
	readonly id: string;
	/** Die Art des Eintrags, zu der sie gehört. */
	readonly kind: CareKind;
	/** Gilt für Einträge dieser Art ohne oder mit unbekannter ID. */
	readonly generic?: boolean;
	/** Worauf sie einzahlt, mit Gewicht. Leer: zählt nicht als Vorliebe (etwa Essen). */
	readonly feeds: Readonly<Partial<Record<PreferenceId, number>>>;
	/**
	 * Erst ab dieser Stufe zu haben: Neues verteilt sich über das Leben. Ohne
	 * Angabe ab dem Schlüpfen. Die Oberfläche und die Bots im Simulator richten sich danach.
	 */
	readonly from?: StageId;
	/** Ändert das Gewicht nicht, anders als ihre Art sonst (das Küchenspiel). */
	readonly keepsWeight?: boolean;
}

/** Der Entwicklungsbaum als Daten. */
export interface Catalog {
	/** Stufe eines neuen Tiers. */
	readonly start: StageId;
	/** Ersatz für eine Stufe, die diese Version nicht kennt. */
	readonly fallbackStage: StageId;
	readonly stages: readonly StageDef[];
	/** In dieser Reihenfolge wird geprüft; bei Gleichstand gewinnt der frühere Eintrag. */
	readonly forms: readonly FormDef[];
	readonly growths: readonly GrowthDef[];
	/** Beschäftigungen und worauf sie einzahlen. */
	readonly activities: readonly ActivityDef[];
}
