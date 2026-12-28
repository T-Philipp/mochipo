/**
 * Alle Balancing-Zahlen des Spiels. Nirgends sonst stehen Zahlen der Regeln.
 *
 * Jede Zahl ist ein Startwert: Der Lebenslauf-Simulator und die Testwoche
 * stellen sie ein. „Konzept“ heißt: so in docs/konzept.md entschieden. „Annahme“ heißt:
 * Das Konzept nennt keine Zahl, hier steht ein erster Vorschlag – in docs/stand.md
 * als offene Frage geführt. „Platzhalter“ heißt: Die Zahl wird nach der Testwoche noch
 * eingestellt.
 */
import type { Level, PoopCount, SleepWindow, StageNumbers } from "./types";

/**
 * Regelversion. Sie steht in jedem Snapshot. Erhöhen, sobald sich Regeln oder Zahlen
 * ändern, nachdem jemand spielt – neue Regeln gelten dann ab dem Snapshot, nie rückwirkend.
 */
export const RULES_VERSION = 19;

export const HOUR = 60;
export const DAY = 24 * HOUR;

/** Uhrzeit als Minuten seit Mitternacht. */
export const clock = (hours: number, minutes = 0) => hours * HOUR + minutes;
const sleep = (from: number, to: number): SleepWindow => ({ from, to });

type DeepReadonly<T> = T extends object
	? { readonly [K in keyof T]: DeepReadonly<T[K]> }
	: T;

/**
 * Das Häufchen kommt kurz nach dem Essen, solange man noch da ist – dann gibt es gleich
 * etwas zu tun. Die Dauer ist ein Startwert.
 */
const POOP_AFTER_MINUTES = 2;

/** Ein Wert je Stufe des Könnens in den Spielen (0 bis 2, `Skill` in `src/ui/game/rounds.ts`). */
type PerSkill = [number, number, number];

/** Abbau ab der Stufe Kind (Konzept, „Startwerte“). */
const grownUp = {
	fullnessEveryMinutes: 75,
	moodEveryMinutes: 90,
	poopAfterMinutes: POOP_AFTER_MINUTES,
};

/**
 * Erwachsene und Senioren schlafen ab 22 Uhr: Wer abends spät von der Arbeit kommt, soll
 * noch füttern können.
 */
const adultSleep = sleep(clock(22), clock(6, 30));

const values = {
	/** Sattheit und Laune reichen von 0 bis hierher, ebenso die Zahl der Häufchen. */
	maxLevel: 4 as Level,
	maxPoops: 4 as PoopCount,

	/** Mit diesen Werten liegt das Ei da und schlüpft das Baby. */
	start: {
		// Annahme: Das Baby schlüpft hungrig, damit die Hunger-Blase gleich zeigt, wofür sie da ist.
		fullness: 1 as Level,
		// Annahme
		mood: 2 as Level,
		// Annahme: Die Erziehung beginnt bei 0, dazu kommt das Angeborene (`temperament`).
		// Danach heben und senken sie die Faktoren in `discipline`.
		discipline: 0,
	},

	/** Je Stufe: Dauer, Abbau, Verdauung, Schlaf, Normalgewicht (Konzept). */
	stages: {
		egg: {
			duration: { kind: "fixed", minutes: 10 },
			fullnessEveryMinutes: null,
			moodEveryMinutes: null,
			poopAfterMinutes: null,
			sleep: null,
			// Annahme: wie das Baby, damit das Gewicht beim Schlüpfen stimmt
			normalWeight: 5,
			// Der Spieler hilft dem Ei beim Schlüpfen, statt zu warten: Jedes Antippen spart
			// eine Minute.
			help: { stroke: 1 },
		},
		baby: {
			duration: { kind: "fixed", minutes: DAY },
			fullnessEveryMinutes: 30,
			moodEveryMinutes: 40,
			poopAfterMinutes: POOP_AFTER_MINUTES,
			// Aufwachen um 6:30 wie bei den Großen: Später fände der Besuch vor der Schule Baby
			// und Kind schlafend vor.
			sleep: sleep(clock(19), clock(6, 30)),
			normalWeight: 5,
		},
		child: {
			duration: { kind: "fixed", minutes: 3 * DAY },
			...grownUp,
			sleep: sleep(clock(20), clock(6, 30)),
			normalWeight: 10,
		},
		teen: {
			duration: { kind: "fixed", minutes: 7 * DAY },
			...grownUp,
			// Aufwachen um 6:30: Wer vor der Schule oder Arbeit vorbeischaut, soll füttern können.
			sleep: sleep(clock(21), clock(6, 30)),
			normalWeight: 20,
		},
		adult: {
			// D = 21 − min(1,5 · F, 14) + min(Z, 7) Tage, ergibt 7 bis 28. Die 21 Grundtage sind
			// ein Platzhalter: lieber mehr Leben als eine lange gleiche Zeit.
			duration: {
				kind: "by-care",
				baseDays: 21,
				daysPerMistake: 1.5,
				maxPenaltyDays: 14,
				affectionDaysPerBonusDay: 5,
				maxBonusDays: 7,
			},
			...grownUp,
			sleep: adultSleep,
			normalWeight: 30,
		},
		senior: {
			// Konzept: „ca. 5 Tage“
			duration: { kind: "fixed", minutes: 5 * DAY },
			...grownUp,
			sleep: adultSleep,
			// Annahme: wie erwachsen
			normalWeight: 30,
		},
	} satisfies Record<string, StageNumbers>,

	/** Formen mit eigener Schlafzeit (Konzept). */
	sleepByForm: {
		"secret-moon": sleep(clock(23), clock(9)),
	},

	sleep: {
		/**
		 * Im Schlaf sinken Sattheit und Laune nur mit so viel Prozent der Geschwindigkeit.
		 * Ganze Zahl, damit der Takt ohne Rundungsfehler rechnet.
		 */
		decayPercent: 20,
		/**
		 * So lange vor der Schlafzeit sieht Mochipo müde aus. Nur eine Stunde: Mit dreien
		 * wäre es den ganzen Abend starr.
		 */
		tiredBeforeMinutes: HOUR,
		/**
		 * Zubettgehzeit: So lange vor der Schlafzeit darf das Licht aus, und im Dunkeln schläft
		 * Mochipo dann ein („ins Bett bringen“). Drei Stunden: Wer um 19 oder 20 Uhr zum
		 * letzten Mal vorbeischaut, bringt auch den Erwachsenen schon ins Bett, ohne dass er
		 * später bei Licht schläft.
		 */
		bedtimeBeforeMinutes: 3 * HOUR,
	},

	/**
	 * Häufchen verteilt statt gleichzeitig: Das erste kommt kurz nach dem Essen, jedes
	 * weitere aus derselben Fütterung so viele Minuten nach dem vorigen, gewürfelt zwischen
	 * von und bis (Platzhalter) – dann gibt es später wieder etwas zu tun.
	 */
	poopSpacingMinutes: [20, 40] as [from: number, to: number],
	/**
	 * Ein Häufchen erscheint nur, während jemand da ist; warst du weg, wartet es bis
	 * zu deinem nächsten Öffnen. Da ist, wer in den letzten so vielen Minuten etwas ins Log
	 * schrieb – die App vermerkt einen Besuch alle `presenceEveryMinutes`, solange sie sichtbar ist.
	 */
	presenceMinutes: 5,
	/** So oft vermerkt die App einen Besuch, solange sie sichtbar ist (Spielzeit); kürzer als `presenceMinutes`. */
	presenceEveryMinutes: 2,
	/**
	 * Ohne Besuch ruhiger: Solange jemand da ist, sinken Sattheit und Laune so viel Prozent
	 * so schnell, sonst so viel Prozent. Ganze Zahlen, damit der Takt ohne Rundungsfehler
	 * rechnet. Häufchen, Schlaf und Fristen bleiben.
	 */
	decayWhilePresentPercent: 300,
	decayWhileAwayPercent: 50,

	/**
	 * Flecken: Mochipo wird nur beim Spielen und Naschen schmutzig, also nur, wenn jemand
	 * da ist; Flecken sind kein Pflegefehler und machen nicht krank. Im Bad wäscht man sie
	 * einzeln ab. Wahrscheinlichkeit je Spielrunde, je Ballwurf, je Snack (Platzhalter).
	 */
	dirt: { maxSpots: 3, perGame: 0.33, perToyHit: 0.08, perSnack: 0.2 },

	/** Wirkung der Pflege (Konzept, Tabelle „Werte“). */
	care: {
		// Gewicht in Prozent vom Normalgewicht der Stufe: So wirkt ein Kuchen beim Baby wie
		// beim Erwachsenen. In festen Gramm machte er ein Baby (5 g) 40 % schwerer, einen
		// Erwachsenen (30 g) 7 %.
		meal: { fullness: 1, weightPercent: 2 },
		// Ein Snack macht auch satt. Sein Preis sind das Gewicht und das Krankheitsrisiko.
		// Die Höhe ist ein Startwert. `roundHungerShare`: Ein rundliches Mochipo ist nach
		// einem Kuchen schneller wieder hungrig – so viel vom Weg bis zur nächsten Stufe
		// Sattheit ist gleich gegangen (Platzhalter).
		snack: { fullness: 1, mood: 1, weightPercent: 10, roundHungerShare: 0.15 },
		// Die echten Minispiele belohnen deutlich mehr als der Ball. Annahme für die Höhe:
		// gewonnen +2, verloren +1 („Belohnen statt bestrafen“).
		playWon: { mood: 2, weightPercent: -4 },
		playLost: { mood: 1, weightPercent: -4 },
		stroke: { mood: 1, bonusEveryMinutes: HOUR },
		// Ballspielen: immer ein wenig Freude, aber nicht viel auf einmal – jeder Treffer
		// zählt als Zuwendung, `hitsPerMood` Treffer heben die Laune um `mood`. Jeder Treffer
		// nimmt etwas ab, nur bis zum Normalgewicht.
		toy: { mood: 1, hitsPerMood: 4, weightPercent: -1 },
		/**
		 * Eine Übung auf der Turnmatte nimmt ab wie ein Spiel und ist Zuwendung wie ein
		 * Streicheln.
		 */
		exercise: { weightPercent: -4, mood: 1 },
	},

	/**
	 * Gewicht mit Stoffwechsel (alle Zahlen Platzhalter, eingestellt mit dem
	 * Lebenslauf-Simulator). Alles in Prozent vom Normalgewicht der Stufe; gespeichert
	 * wird in Gramm, beim Stufenwechsel bleibt der Anteil.
	 *
	 * Wach baut Mochipo ab, was über dem Normalgewicht liegt: gleichmäßig `burnPercentPerHour`
	 * und dazu `burnShareOfExcessPerHour` vom Überschuss, so pendelt sich auch ein viel
	 * gefüttertes Mochipo irgendwo ein. Nie unter das Normalgewicht. Ist es wach und die
	 * Sattheit leer, nimmt es `hungerPercentPerHour` ab, bis `minPercent`. Im Schlaf ruht beides.
	 *
	 * Die Grenzen: leicht unter `lightBelowPercent`, rundlich über `roundAbovePercent`.
	 * Ab `roundFullPercent` zählt der Zug „rundlich“ voll (Formwahl).
	 */
	weight: {
		burnPercentPerHour: 1,
		burnShareOfExcessPerHour: 0.02,
		hungerPercentPerHour: 3,
		minPercent: 50,
		maxPercent: 250,
		lightBelowPercent: 85,
		roundAbovePercent: 130,
		roundFullPercent: 180,
	},

	/**
	 * Minispiel „Blüten fangen“ (Platzhalter): Es wird immer schneller. Nach `lives` verpassten
	 * Blüten ist Schluss, spätestens nach `seconds`; ab `toWin` Punkten ist die Runde gewonnen.
	 * Abstand zweier Blüten und ihre Fallzeit gehen vom ersten zum zweiten Wert; nach
	 * `rampBlossoms` Blüten sind knapp zwei Drittel des Wegs geschafft. Je Stufe des Könnens
	 * (0 bis 2) beginnt die Runde so viele Blüten weiter. Einzelne Blüten liegen mindestens
	 * `apart` auseinander (Anteil der halben Breite) und höchstens so weit, wie Mochipo mit
	 * `reachable` seiner Zeit hüpfen kann. Schübe: mehrere Blüten kurz nacheinander, je `step`
	 * weiter. Goldene Blüten fallen schneller und zählen mehr.
	 */
	minigame: {
		lives: 3,
		seconds: 45,
		toWin: 10,
		headStart: [0, 4, 8] as PerSkill,
		gapSeconds: [1.4, 0.4] as [first: number, last: number],
		fallSeconds: [3.6, 1.5] as [first: number, last: number],
		rampBlossoms: 26,
		apart: 0.3,
		reachable: 0.85,
		burst: {
			from: 10,
			chance: 0.22,
			size: [2, 4] as [from: number, to: number],
			gapShare: 0.4,
			step: 0.22,
		},
		golden: {
			every: [8, 13] as [from: number, to: number],
			fallShare: 0.6,
			points: 3,
		},
	},

	/**
	 * Spiel „Seifenblasen“ im Bad (Platzhalter): so viele Blasen in so vielen Sekunden. Je Stufe
	 * des Könnens (0 bis 2) so viele geplatzte zum Sieg und so viele Sekunden, bis eine Blase oben
	 * entwischt. Wer `chain.pops` Blasen mit höchstens `chain.seconds` Abstand platzen lässt,
	 * bekommt eine große; sie nimmt beim Platzen alle im Umkreis `chain.radius`
	 * (Szenen-Einheiten) mit und steigt um `chain.slower` langsamer.
	 */
	bubbles: {
		bubbles: 24,
		seconds: 18,
		toWin: [15, 17, 19] as PerSkill,
		riseSeconds: [4.2, 3.4, 2.7] as PerSkill,
		chain: { pops: 3, seconds: 0.9, radius: 0.32, size: 2.1, slower: 1.4 },
	},

	/**
	 * Küchenspiel „Rezept“ (Platzhalter): So viele Zutaten hat ein Rezept je
	 * Stufe des Könnens (wer gewinnt, bekommt längere); Mochipo denkt an jede so lange (ms),
	 * mit dieser Pause dazwischen.
	 */
	recipe: {
		length: [2, 3, 4] as PerSkill,
		// Kurz Luft holen, bevor Mochipo an die erste Zutat denkt
		leadMs: 600,
		showMs: 1200,
		gapMs: 350,
	},

	/**
	 * Spiegelspiel im Bad (Platzhalter): So viele Gesichter macht Mochipo je Stufe des Könnens
	 * vor, so viele davon sind Grimassen, und so lange ist jedes zu sehen (ms). So viele dürfen
	 * danebengehen.
	 */
	mirror: {
		faces: [3, 3, 4] as PerSkill,
		grimaces: [0, 1, 3] as PerSkill,
		showMs: [1500, 1000, 700] as PerSkill,
		misses: 1,
	},

	/**
	 * Fundstücke (Platzhalter): so wahrscheinlich findet Mochipo nach einer
	 * gewonnenen Runde etwas Neues. Bei sechs Funden ist die Sammlung nach gut 15 Siegen voll.
	 */
	finds: {
		chance: 0.4,
		/**
		 * Späte Funde (Platzhalter): Erwachsene finden höchstens alle so vielen Tage
		 * einen, damit sie sich über die ganze Erwachsenenzeit verteilen.
		 */
		lateEveryDays: 5,
	},

	/**
	 * Kleine Ereignisse (Platzhalter), in Sekunden: das erste so lange
	 * nach dem Ende der Begrüßung, ein zweites frühestens so lange danach und nur mit dieser
	 * Wahrscheinlichkeit. Ohne Antippen geht ein Ereignis nach `staySeconds` von selbst; es
	 * schneit `snowSeconds` lang, alle `flakeEvery` Sekunden eine Flocke, die `flakeFall`
	 * Sekunden bis zum Boden braucht.
	 */
	events: {
		afterGreetingSeconds: 1.5,
		// Der Traum erst nach der kleinen Zeile der Begrüßung („hat 8 Stunden geschlafen“, 5 s)
		dreamAfterSeconds: 5.5,
		secondAfterSeconds: 120,
		secondChance: 0.25,
		staySeconds: 25,
		snowSeconds: 20,
		flakeEvery: 0.35,
		flakeFall: 6,
		/**
		 * Platzhalter: Herbstblätter wie der Schnee, nur seltener und
		 * langsamer; ein Regenschauer beim Betreten der Wiese mit dieser Wahrscheinlichkeit
		 * (nie im Winter), so lange, so dichte und so schnelle Tropfen; die Pfütze danach bleibt
		 * so lange. Jubel an diesen Lebenstagen.
		 */
		leafEvery: 1.1,
		leafFall: 7,
		rainChance: 0.2,
		rainSeconds: 8,
		// Je Schub zwei Tropfen, damit die Seite seltener neu zeichnet
		dropEvery: 0.14,
		dropFall: 1.1,
		puddleSeconds: 60,
		jubileeDays: [10, 20, 30, 40, 50] as readonly number[],
	},

	/**
	 * Kunststücke (Platzhalter): An so vielen Tagen muss Mochipo geübt haben, bis
	 * ein Kunststück sitzt; je Kunststück zählt eine Übung am Tag. Eine Übung hat so viele Versuche, ab so
	 * vielen Treffern zählt sie. Der richtige Moment: so viele Sekunden nach Beginn des
	 * Schwungholens, so lange leuchtet der Ring (die Animation `charge` sinkt bis 1,0 s ein
	 * und bleibt bis 2,2 s unten, auch bei schnellem Charakter-Tempo bis zum Ende des Moments).
	 * `showChance`: So oft wählt Mochipo als Einfall ein gelerntes Kunststück.
	 */
	tricks: {
		daysToLearn: 3,
		/**
		 * Erwachsenen-Kunststücke (Platzhalter): alle so vielen gelebten Tage der
		 * Erwachsenenzeit wird das nächste frei.
		 */
		adultEveryDays: 7,
		/**
		 * Platzhalter: Ein freches Mochipo (Erziehung unter `cheekyBelow`) braucht
		 * so viele Übungstage, ein braves (ab `obedientFrom`) so viele.
		 */
		daysToLearnCheeky: 4,
		daysToLearnObedient: 2,
		cheekyBelow: 25,
		obedientFrom: 75,
		attempts: 3,
		hitsToCount: 2,
		moment: [0.9, 1.75] as const,
		showChance: 0.35,
		// So oft zeigt Mochipo nach der Begrüßung ein gelerntes Kunststück
		greetChance: 0.5,
		/**
		 * Die Kür des Tages, wenn alles gelernt ist (Platzhalter): ein Kunststück mehr, als
		 * Mochipo kann, in diesen Grenzen. Je Schritt läuft das Schwungholen um `pace` schneller,
		 * und vom richtigen Moment bleibt der Anteil `share`. So viele Schritte dürfen danebengehen.
		 */
		recital: {
			steps: [3, 5] as const,
			pace: [1.15, 1.35, 1.55, 1.75, 1.95] as const,
			share: [1, 0.9, 0.8, 0.7, 0.6] as const,
			misses: 1,
		},
	},

	/**
	 * Mochipos kleine Wünsche (Platzhalter), in Sekunden: der erste so lange nach
	 * dem Ankommen am Ort (oder sobald Mochipo bereit ist), sichtbar so lange als Spiel-Wunsch
	 * oder als Handlungs-Wunsch (braucht mehr Zeit), der nächste so lange danach.
	 */
	wishes: {
		firstSeconds: 6,
		gameSeconds: 10,
		actSeconds: 20,
		againSeconds: 40,
		/**
		 * Ein rundliches Mochipo: Wünsche, die es in Bewegung bringen, zählen so
		 * viel mehr; der nächste Wunsch kommt nach diesem Anteil von `againSeconds`.
		 */
		roundMovesWeight: 3,
		roundAgainShare: 0.5,
	},

	/**
	 * Mochipo lebt sichtbar (Platzhalter), in Sekunden: so lange Ruhe bis zum ersten
	 * Einfall, Abstand zweier Einfälle von bis, Dösen erst nach so viel Ruhe, nach so langer
	 * Zeit an der Seite hüpft es zurück in die Mitte. Im Zimmer und auf der Wiese hüpft es so weit
	 * herum (Anteil der halben Bühne, höchstens `farMost` Szenen-Einheiten), sonst und unter einer
	 * Gedankenblase nur so weit wie `near`; `strollChance`: gleich noch an eine zweite Stelle.
	 */
	life: {
		quietSeconds: 8,
		everySeconds: [7, 14] as [from: number, to: number],
		dozeAfterSeconds: 45,
		backAfterSeconds: 9,
		near: [0.15, 0.35] as [from: number, to: number],
		far: [0.3, 0.8] as [from: number, to: number],
		farMost: 0.8,
		strollChance: 0.5,
	},

	/** Begrüßung nach einer Pause (Platzhalter): ab so vielen Minuten klein, groß, sehr groß. */
	greeting: { smallMinutes: 30, bigMinutes: 6 * HOUR, hugeMinutes: DAY },

	/**
	 * Stimmungen und Blasen der Anzeige (Platzhalter, ohne Folgen im Kern): Ein Bedürfnis ruft
	 * und Mochipo ist hungrig ab diesem Füllstand abwärts (`lowLevel`); schmutzig ab so vielen
	 * Flecken; glücklich bei voller Laune und mindestens so viel Sattheit.
	 */
	moods: { lowLevel: 1 as Level, awkwardSpots: 2, happyFullness: 3 },

	/**
	 * Spiel „Verstecken“ auf der Wiese, ein Hütchenspiel (Platzhalter): Mochipo hüpft hinter einen
	 * von `spots` Büschen, dann tauschen die Büsche die Plätze, und man hat einen Versuch. So oft
	 * versteckt es sich je Runde (`hides`), ab `toWin` gefundenen gewonnen. Je Stufe des Könnens
	 * (0 bis 2) so viele Tausche beim ersten Versteck (bei jedem weiteren einer mehr) und so viele
	 * Sekunden je Tausch.
	 */
	hideAndSeek: {
		spots: 3,
		hides: 3,
		toWin: 2,
		swaps: [4, 6, 8] as PerSkill,
		swapSeconds: [0.62, 0.44, 0.32] as PerSkill,
	},

	/**
	 * Himmel der Wiese nach der Uhr am Ort (Platzhalter), je Jahreszeit in Minuten seit
	 * Mitternacht: Morgenrot ab `dawn`, Tag ab `day`, Abendrot ab `dusk` bis zum nächsten Morgen.
	 * Monate wie in JavaScript ab 0.
	 */
	sky: [
		{ months: [11, 0, 1], dawn: 7 * HOUR, day: 9 * HOUR, dusk: 16 * HOUR },
		{
			months: [2, 3, 4, 8, 9, 10],
			dawn: 6 * HOUR,
			day: 8 * HOUR,
			dusk: 18 * HOUR,
		},
		{ months: [5, 6, 7], dawn: 5 * HOUR, day: 7 * HOUR, dusk: 20 * HOUR },
	],

	/**
	 * Erziehung aus vielen Faktoren (alles Platzhalter): Sie hat Folgen und lässt sich
	 * jederzeit drehen. Es zählt nur, was Mochipo etwas beibringt (Grenzen, Routinen,
	 * Ermutigung), nicht die reine Versorgung.
	 */
	discipline: {
		max: 100,
		/** Nein beim Quengeln (das ✕, oder den Handgriff noch einmal versuchen). */
		no: 4,
		/**
		 * Nachgeben: Mochipo bekommt, was es wollte. Es kostet mehr, als ein Nein bringt: Mit
		 * −4 wurde ein nachgiebiges Mochipo im Simulator kaum frech.
		 */
		giveIn: -6,
		/** Loben im stolzen Moment … */
		praise: 2,
		/** … zählt höchstens einmal in so vielen Minuten … */
		praiseEveryMinutes: HOUR,
		/** … und höchstens so oft am Tag: Sonst bliebe Loben der größte Hebel. */
		praisePerDay: 3,
		// So lange nach einem Nein, einem gewonnenen Spiel oder der Medizin zählt Loben.
		proudMinutes: 10,
		/** So lange nach einem verlorenen Spiel will Mochipo getröstet werden. */
		comfortMinutes: 10,
		/**
		 * Je höchstens einmal am Tag: rechtzeitig ins Bett (Licht aus in der Zubettgehzeit, vor
		 * der Schlafzeit), ein Kunststück geübt, nach einem verlorenen Spiel getröstet, und die
		 * erste Mahlzeit des Tages, ohne vorher zu naschen. Je +1: Mit +2 waren Fleißige an
		 * Tag 7 voll statt gegen Ende der Jugend.
		 */
		daily: { bedtime: 1, trick: 1, comfort: 1, meal: 1 },
	},

	/**
	 * Quengeln (Platzhalter): Mochipo will etwas, das gerade nicht gut ist. Naschen,
	 * obwohl es satt ist, würfelt der Takt; nicht baden, keine Medizin und weiterspielen zur
	 * Schlafenszeit entstehen, wenn man den Handgriff versucht. Ein freches Mochipo quengelt
	 * öfter – dazwischen linear nach der Erziehung.
	 */
	whining: {
		/** Naschen: im Schnitt einmal in so vielen wachen Minuten, bei 0 % und bei 100 % Erziehung. */
		everyMinutesAtNone: 6 * HOUR,
		everyMinutesAtFull: 20 * HOUR,
		/**
		 * Naschen beim Ankommen: Ist Mochipo satt, will es so oft naschen, wenn
		 * jemand nach einer Weile wiederkommt – bei 0 % und bei 100 % Erziehung. So erlebt jeder
		 * das Quengeln regelmäßig; allein aus dem Takt sähe ein Spieler es nur rund dreimal je
		 * Leben.
		 */
		onArrivalAtNone: 0.5,
		onArrivalAtFull: 0.14,
		/** Naschen will es erst ab dieser Sattheit; darunter ist Hunger ein echter Grund. */
		snackFromFullness: 3 as Level,
		/** Waschen, Medizin oder Licht aus: so oft verweigert es, bei 0 % und bei 100 % Erziehung. */
		refuseAtNone: 0.35,
		refuseAtFull: 0,
		/** Nach dem Beginn eines Quengelns so lange kein neues: Der Spaß darf nicht verloren gehen. */
		gapMinutes: HOUR,
		/** So lange (wache Minuten, in denen jemand da ist) hat man Zeit, Nein zu sagen. */
		patienceMinutes: 10,
		/** Wer es so lange übergeht, verliert so viel Erziehung. */
		ignored: -2,
		/** Nachgeben beim Weiterspielen: So lange bleibt es noch wach. */
		stayUpMinutes: HOUR,
		/** Nach der zu kurzen Nacht: Laune beim Aufwachen, und so lange sieht es morgens müde aus. */
		groggyMood: -1,
		groggyMinutes: HOUR,
		/**
		 * Nachgeben beim Baden oder bei der Medizin: so lange lässt es das nicht zu. Beim Baden
		 * kurz, damit ein Kind es im selben Besuch noch einmal versuchen kann; bei der Medizin ist
		 * „länger krank“ die gewollte Folge.
		 */
		holdoutMinutes: { wash: 5, medicine: HOUR },
	},

	careMistakes: {
		/**
		 * Sattheit oder Laune so lange auf 0: ein Fehler, jeder weitere Block erneut.
		 * Von voll bis zum Fehler vergehen so 10 Stunden. Mit 3 Stunden sammelte selbst
		 * „dreimal am Tag“ 25 Fehler je Leben (Lebenslauf-Simulator).
		 */
		emptyMinutes: 5 * HOUR,
		poopMinutes: 4 * HOUR,
		/** Licht so lange an nach Beginn des Nachtschlafs. */
		lightMinutes: HOUR,
		/** Deckel: „Ohne Besuch passiert wenig.“ */
		maxPerKindAndDay: 1,
	},

	sickness: {
		chanceFromPoop: 0.5,
		/**
		 * Mehr Snacks als so viele im Zeitfenster können krank machen …
		 * Wer mäßig nascht, wird so praktisch nie krank; wer überwiegend Snacks gibt, etwa alle
		 * zwei Tage (Lebenslauf-Simulator).
		 */
		snackLimit: 8,
		snackWindowMinutes: DAY,
		/**
		 * Ein rundliches Mochipo verträgt weniger Kuchen (Platzhalter): Ab dem
		 * Gewicht „rundlich“ gilt dieses Limit statt `snackLimit`.
		 */
		snackLimitWhenRound: 7,
		/** … mit dieser Wahrscheinlichkeit je weiterem Snack. */
		chancePerSnackOverLimit: 0.15,
		chanceFromHungerMistake: 0.25,
		/** Medizin: je nach Schwere so viele Dosen. */
		minDoses: 1,
		maxDoses: 2,
		// Annahme: Jede zweite Krankheit ist schwer.
		chanceOfSevere: 0.5,
	},

	/** Fristen in wachen Minuten; im Schlaf ruhen sie. */
	critical: {
		afterSickMinutes: 12 * HOUR,
		afterHungryMinutes: 12 * HOUR,
		/**
		 * Von der letzten Mahlzeit bis zum Tod vergehen so rund drei Tage ohne Besuch. Ein vergessenes Wochenende überlebt
		 * Mochipo kritisch; wer manchmal einen Tag vergisst, verliert es praktisch nie.
		 */
		deathAfterMinutes: 30 * HOUR,
	},

	vacation: { maxMinutes: 14 * DAY },

	/** Reifeform: nach so langer Zeit als Erwachsener, wenn die Pflege in dieser Zeit stimmt. */
	bloom: {
		afterMinutes: 14 * DAY,
		maxCareMistakes: 3,
		minAffectionDays: 10,
		/**
		 * Die Reifeform bekommen nur besonders eifrige Spieler.
		 * Gezähltes Streicheln (höchstens einmal je Stunde) in den 14 Tagen; 50 entspricht
		 * etwa vier Besuchen am Tag (Lebenslauf-Simulator: dreimal am Tag kommt auf 42).
		 */
		minStrokes: 50,
		/** Mindestens so viel Erziehung (Platzhalter): Sie hat Folgen für das spätere Leben. */
		minDiscipline: 50,
	},

	/**
	 * Charakterzüge (Annahme, das Konzept nennt keine Formeln). Jeder Zug ist
	 * eine Zahl von 0 bis 1, berechnet aus Rohdaten seit dem Schlüpfen – siehe `traits.ts`.
	 */
	traits: {
		/** Dämpfung für „Nachteule“: zählt wie so viele Aktionen am Tag. */
		priorCareActions: 10,
		/** Abend in Ortszeit: von … bis …, über Mitternacht. */
		eveningFrom: clock(18),
		eveningTo: clock(4),
	},

	/**
	 * Vorlieben statt Mengen (alle Zahlen Platzhalter, mit dem Simulator eingestellt). Jede
	 * freiwillige Freude (Spiel, Ball, Übung, Streicheln, Kuchen) zahlt laut Katalog auf
	 * Vorlieben ein; gelesen wird der Anteil jeder
	 * Vorliebe an allem. Wer viel und wer wenig spielt, zählt gleich.
	 */
	likes: {
		/** Jüngere Tage zählen mehr: Nach so vielen gelebten Minuten zählt eine Freude halb. */
		halfLifeMinutes: 2 * DAY,
		/** Dämpfung, solange wenig geschah: zählt wie so viele Freuden, die auf nichts einzahlen. */
		prior: 8,
		/** Dieser Anteil an allem ergibt den Zug 1. */
		shareForFull: 0.4,
		/** Gewichte im Katalog: voll und etwas. */
		full: 1,
		some: 0.5,
		/**
		 * Für Streicheln: Es gehört zu jedem Besuch; „verschmust“ ist, wer es deutlich mehr tut
		 * als anderes (Simulator: mit 0,5 lag es bei jedem gleichauf mit dem Liebling).
		 */
		stroke: 0.3,
		/**
		 * Wer innerhalb der Stunde weiter streichelt, zahlt je Mal noch etwas ein, höchstens so
		 * oft: Viel Streicheln wiegt doppelt so viel wie einmal. Die ersten Male danach zählen nicht:
		 * Nebenbei tippt jeder Mochipo an.
		 */
		strokesAside: 3,
		strokeMore: 0.1,
		strokesMorePerHour: 3,
		/** Für Kuchen: Gegessen wird bei jedem Besuch, mehr zählt das Küchenspiel. */
		snack: 0.3,
		/**
		 * Für Gerichte: Gegessen werden muss, darum zählt die Wahl nur schwach. Ebenso für den
		 * Ball: Er liegt in Zimmer und Wiese bereit und wird nebenbei angetippt. Zählte er wie
		 * ein Spiel, würde fast jedes Mochipo „flink“ (Simulator: mit vier Treffern je Besuch alle).
		 */
		little: 0.1,
		/** Der Ball zahlt höchstens so oft auf Vorlieben ein, wie Streicheln (`care.stroke`). */
		toyEveryMinutes: HOUR,
		/** Andenken: so stark muss die stärkste Vorliebe beim Stufenwechsel sein. */
		keepsakeMin: 0.375,
	},

	/** Wahl der Form beim Stufenwechsel (Annahme). */
	formChoice: {
		/** Was man mit Mochipo tut (spielen, füttern, streicheln), zählt voll. */
		activityWeight: 1,
		/** Brav und frech zählen schwächer. */
		disciplineWeight: 0.6,
		/**
		 * Beim Erwachsenen treten brav und frech mit eigenen Formen gegen die Vorlieben an, mit
		 * diesem Gewicht: Erziehung soll deutlich zu spüren sein.
		 */
		upbringingWeight: 0.7,
		/**
		 * Ab so viel brav oder frech treten ihre Formen an und entscheiden auch, wenn keine
		 * Vorliebe heraussticht (Platzhalter); dazwischen zählt die Erziehung nicht.
		 */
		upbringingMin: 0.75,
		/** Ab dem Kind: Darunter sticht kein Zug heraus. */
		minScore: 0.3,
		minLead: 0.05,
	},

	/** Geheimformen (Annahme, das Konzept nennt die Bedingungen nur in Worten). */
	secrets: {
		/** „Überwiegend am Abend gepflegt.“ */
		moonMinNightOwl: 0.7,
		/**
		 * „Sehr hohe Zuwendung über die ganze Jugend“: an fast jedem Tag, und sehr
		 * verschmust. Ein Tag Spielraum, weil der Tag des Stufenwechsels je nach Uhrzeit
		 * der alten oder der neuen Stufe zufällt.
		 */
		heartMinAffectionDays: 6,
		/** Anteil des Kuschelns an allen Freuden: Es muss deutlich vorn liegen. */
		heartMinCuddlyShare: 0.36,
		/**
		 * Vorlieben zählen als Anteil: Verschmust ist jeder, der fast nur kuschelt.
		 * Das Herz verlangt darum auch viel gezähltes Streicheln in der Jugend (Platzhalter;
		 * viermal am Tag reicht, dreimal nicht).
		 */
		heartMinStrokes: 25,
		/**
		 * Stern, die beste Geheimform: Es gibt sie nur für etwas Besonderes und viel Arbeit –
		 * eine makellose Jugend vom Schlüpfen an, fast volle Erziehung, jeden Tag Zuwendung
		 * und ein vielseitiges Spiel.
		 */
		starMaxCareMistakes: 0,
		// 95 statt 100: Sonst wäre der Stern nach einem schlechten Tag weg
		starMinDiscipline: 95,
		// Kindheit und Jugend haben zehn Tage; ein Tag Spielraum wie beim Herz.
		starMinAffectionDays: 9,
		// Vielseitig: so viele Vorlieben mindestens so stark (Platzhalter). 0,3 und nicht mehr:
		// Mit dem Küchenspiel verteilt sich das Spielen auf sechs Vorlieben
		starVariedCount: 4,
		starMinActivity: 0.3,
	},

	/**
	 * Angeborenes Temperament (Zahlen sind Annahmen): Jedes
	 * Mochipo bringt je Zug einen kleinen Zuschlag und eine eigene Erziehung mit.
	 */
	temperament: {
		/** Der Zuschlag je Zug liegt zwischen 0 und diesem Wert. */
		maxTrait: 0.15,
		/**
		 * Begabung: Eine zufällige Vorliebe ist viel stärker angeboren, in dieser Spanne. So
		 * bekommt dasselbe Kind beim nächsten Ei nicht wieder dasselbe Mochipo.
		 */
		gift: { least: 0.35, most: 0.65 },
		/** Die Erziehung beginnt zwischen 0 und diesem Wert, in Schritten. */
		maxDiscipline: 50,
		disciplineStep: 5,
	},
};

export type Balance = DeepReadonly<typeof values>;

export const BALANCE: Balance = values;
