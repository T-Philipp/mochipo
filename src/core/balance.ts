/**
 * Alle Balancing-Zahlen des Spiels (M1.1). Nirgends sonst stehen Zahlen der Regeln.
 *
 * Jede Zahl ist ein Startwert: Der Lebenslauf-Simulator (M1.11) und die Testwoche
 * stellen sie ein. „Konzept“ heißt: so in docs/konzept.md entschieden. „Annahme“ heißt:
 * Das Konzept nennt keine Zahl, hier steht ein erster Vorschlag – in docs/stand.md
 * als offene Frage an Philipp geführt.
 */
import type { Level, PoopCount, SleepWindow, StageNumbers } from "./types";

/**
 * Regelversion. Sie steht in jedem Snapshot. Erhöhen, sobald sich Regeln oder Zahlen
 * ändern, nachdem jemand spielt – neue Regeln gelten dann ab dem Snapshot, nie rückwirkend.
 */
export const RULES_VERSION = 14;

export const HOUR = 60;
export const DAY = 24 * HOUR;

/** Uhrzeit als Minuten seit Mitternacht. */
const clock = (hours: number, minutes = 0) => hours * HOUR + minutes;
const sleep = (from: number, to: number): SleepWindow => ({ from, to });

type DeepReadonly<T> = T extends object
	? { readonly [K in keyof T]: DeepReadonly<T[K]> }
	: T;

/**
 * Entschieden am 2026-12-16: Das Häufchen kommt kurz nach dem Essen, solange man noch
 * da ist – dann gibt es gleich etwas zu tun. Die Dauer ist ein Startwert.
 */
const POOP_AFTER_MINUTES = 2;

/** Ein Wert je Stufe des Könnens in den Spielen (0 bis 2, `Skill` in `src/ui/game/hide.ts`). */
type PerSkill = [number, number, number];

/** Abbau ab der Stufe Kind (Konzept, „Startwerte“). */
const grownUp = {
	fullnessEveryMinutes: 75,
	moodEveryMinutes: 90,
	poopAfterMinutes: POOP_AFTER_MINUTES,
};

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
		// Annahme: Erziehung wächst von 0 in vier Schritten zu je 25 auf 100.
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
			// Entschieden am 2026-12-16: Der Spieler hilft dem Ei beim Schlüpfen, statt
			// zu warten. Platzhalter: Jedes Antippen spart eine Minute. Welche Handgriffe
			// es am Ende sind, entsteht mit der Szene (M2.7).
			help: { stroke: 1 },
		},
		baby: {
			duration: { kind: "fixed", minutes: 1 * DAY },
			fullnessEveryMinutes: 30,
			moodEveryMinutes: 40,
			poopAfterMinutes: POOP_AFTER_MINUTES,
			// Aufwachen um 6:30 entschieden am 2026-12-16 (vorher 7:00), wie bei den Großen:
			// Der Besuch vor der Schule fand Baby und Kind sonst schlafend vor.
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
			// Aufwachen um 6:30 entschieden am 2026-12-16 (vorher 7:30): Wer vor der
			// Schule oder Arbeit vorbeischaut, soll füttern können.
			sleep: sleep(clock(21), clock(6, 30)),
			normalWeight: 20,
		},
		adult: {
			// D = 21 − min(1,5 · F, 14) + min(Z, 7) Tage, ergibt 7 bis 28. Seit M3.23 (BO) 21 statt
			// 30 Grundtage, Platzhalter: lieber mehr Leben als eine lange gleiche Zeit; endgültig in M5.1
			duration: {
				kind: "by-care",
				baseDays: 21,
				daysPerMistake: 1.5,
				maxPenaltyDays: 14,
				affectionDaysPerBonusDay: 5,
				maxBonusDays: 7,
			},
			...grownUp,
			// Schlafen ab 22 Uhr entschieden am 2026-12-16 (vorher 21:30): Wer abends spät
			// von der Arbeit kommt, soll noch füttern können.
			sleep: sleep(clock(22), clock(6, 30)),
			normalWeight: 30,
		},
		senior: {
			// Konzept: „ca. 5 Tage“
			duration: { kind: "fixed", minutes: 5 * DAY },
			...grownUp,
			// Schlafen ab 22 Uhr entschieden am 2026-12-16 (vorher 21:30): Wer abends spät
			// von der Arbeit kommt, soll noch füttern können.
			sleep: sleep(clock(22), clock(6, 30)),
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
		 * So lange vor der Schlafzeit sieht Mochipo müde aus (Philipp, 2026-12-17, AE1 b:
		 * eine Stunde statt drei, sonst ist es den ganzen Abend starr).
		 */
		tiredBeforeMinutes: 1 * HOUR,
		/**
		 * Zubettgehzeit: So lange vor der Schlafzeit darf das Licht aus, und im Dunkeln schläft
		 * Mochipo dann ein (AE1 a, „ins Bett bringen“). Drei Stunden wie am 2026-12-16
		 * entschieden: Wer um 19 oder 20 Uhr zum letzten Mal vorbeischaut, bringt auch den
		 * Erwachsenen schon ins Bett, ohne dass er später bei Licht schläft.
		 */
		bedtimeBeforeMinutes: 3 * HOUR,
	},

	/**
	 * Häufchen verteilt statt gleichzeitig (Philipp, 2026-12-17, AE3): Das erste kommt wie
	 * bisher kurz nach dem Essen, jedes weitere aus derselben Fütterung so viele Minuten nach
	 * dem vorigen, gewürfelt zwischen von und bis (Platzhalter) – dann gibt es später wieder
	 * etwas zu tun.
	 */
	poopSpacingMinutes: [20, 40] as [from: number, to: number],
	/**
	 * Ein Häufchen erscheint nur, während jemand da ist (AE3 a); warst du weg, wartet es bis
	 * zu deinem nächsten Öffnen. Da ist, wer in den letzten so vielen Minuten etwas ins Log
	 * schrieb – die App vermerkt einen Besuch alle `presenceEveryMinutes`, solange sie sichtbar ist.
	 */
	presenceMinutes: 5,
	/** So oft vermerkt die App einen Besuch, solange sie sichtbar ist (Spielzeit); kürzer als `presenceMinutes`. */
	presenceEveryMinutes: 2,
	/**
	 * Ohne Besuch ruhiger (Philipp, 2026-12-17, M2.15 c, AK): Solange jemand da ist, sinken
	 * Sattheit und Laune so viel Prozent so schnell, sonst so viel Prozent. Ganze Zahlen,
	 * damit der Takt ohne Rundungsfehler rechnet. Häufchen, Schlaf und Fristen bleiben.
	 */
	decayWhilePresentPercent: 300,
	decayWhileAwayPercent: 50,

	/**
	 * Flecken (Philipp, 2026-12-17, AE2): Mochipo wird nur beim Spielen und Naschen schmutzig,
	 * also nur, wenn jemand da ist; Flecken sind kein Pflegefehler und machen nicht krank. Im
	 * Bad wäscht man sie einzeln ab. Wahrscheinlichkeit je Spielrunde, je Ballwurf, je Snack
	 * (Platzhalter).
	 */
	dirt: { maxSpots: 3, perGame: 0.33, perToyHit: 0.08, perSnack: 0.2 },

	/** Wirkung der Pflege (Konzept, Tabelle „Werte“). */
	care: {
		// Gewicht in Prozent vom Normalgewicht der Stufe (M2.18, AT): So wirkt ein Kuchen
		// beim Baby wie beim Erwachsenen. Vorher feste Gramm: Ein Kuchen machte ein Baby
		// (5 g) 40 % schwerer, einen Erwachsenen (30 g) 7 %.
		meal: { fullness: 1, weightPercent: 2 },
		// Entschieden am 2026-12-16: Ein Snack macht auch satt. Sein Preis sind das
		// Gewicht und das Krankheitsrisiko. Die Höhe ist ein Startwert.
		// `roundHungerShare` (M2.18, AU3): Ein rundliches Mochipo ist nach einem Kuchen
		// schneller wieder hungrig – so viel vom Weg bis zur nächsten Stufe Sattheit ist
		// gleich gegangen (Platzhalter).
		snack: { fullness: 1, mood: 1, weightPercent: 10, roundHungerShare: 0.15 },
		// Philipp, 2026-12-17: Die echten Minispiele belohnen deutlich mehr als der Ball.
		// Annahme für die Höhe: gewonnen +2, verloren +1 („Belohnen statt bestrafen“).
		playWon: { mood: 2, weightPercent: -4 },
		playLost: { mood: 1, weightPercent: -4 },
		stroke: { mood: 1, bonusEveryMinutes: 1 * HOUR },
		// Ballspielen (Philipp, 2026-12-17, AH): immer ein wenig Freude, aber nicht viel auf
		// einmal – jeder Treffer zählt, `hitsPerMood` Treffer heben die Laune um `mood`.
		// Zählt als Zuwendung, nicht als Spiel für den Charakter und nicht fürs Gewicht.
		// Seit M2.18 (AU1) nimmt jeder Treffer etwas ab, nur bis zum Normalgewicht.
		toy: { mood: 1, hitsPerMood: 4, weightPercent: -1 },
		/**
		 * Eine Übung auf der Turnmatte nimmt ab wie ein Spiel (M2.18, AU1) und ist seit M3.13
		 * Zuwendung wie ein Streicheln (vorher schrieb das Üben ein Streicheln dazu).
		 */
		exercise: { weightPercent: -4, mood: 1 },
	},

	/**
	 * Gewicht mit Stoffwechsel (M2.18, AS1, AT; alle Zahlen Platzhalter, eingestellt mit
	 * dem Lebenslauf-Simulator). Alles in Prozent vom Normalgewicht der Stufe; gespeichert
	 * wird in Gramm, beim Stufenwechsel bleibt der Anteil.
	 *
	 * Wach baut Mochipo ab, was über dem Normalgewicht liegt: gleichmäßig `burnPercentPerHour`
	 * und dazu `burnShareOfExcessPerHour` vom Überschuss, so pendelt sich auch ein viel
	 * gefüttertes Mochipo irgendwo ein. Nie unter das Normalgewicht. Ist es wach und die
	 * Sattheit leer, nimmt es `hungerPercentPerHour` ab, bis `minPercent`. Im Schlaf ruht beides.
	 *
	 * Die Grenzen: leicht unter `lightBelowPercent`, rundlich über `roundAbovePercent`.
	 * Ab `roundFullPercent` zählt der Zug „rundlich“ voll (Formwahl, AS4 b).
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
	 * Minispiel „Blüten fangen“ (Konzept, M2.6): so viele Blüten in so vielen Sekunden, ab
	 * `toWin` gefangenen gewonnen; `fallSeconds`: so lange trudelt eine Blüte vom Himmel bis
	 * zum Boden. Je Stufe des Könnens (0 bis 2, wie bei Verstecken und Seifenblasen; AB2,
	 * Platzhalter): mehr Blüten, die schneller fallen, und zum Sieg braucht es mehr.
	 */
	minigame: {
		seconds: 15,
		blossoms: [8, 9, 10] as PerSkill,
		toWin: [5, 6, 7] as PerSkill,
		fallSeconds: [4, 3.5, 3] as PerSkill,
	},

	/**
	 * Spiel „Seifenblasen“ im Bad (M2.15 a3, Platzhalter): so viele Blasen in so vielen
	 * Sekunden, ab `toWin` geplatzten gewonnen. Je Stufe des Könnens (0 bis 2) so viele
	 * Sekunden bis eine Blase oben entwischt; die letzte startet so früh, dass auch sie
	 * die Runde zu Ende steigen kann.
	 */
	bubbles: {
		bubbles: 12,
		seconds: 16,
		toWin: 8,
		riseSeconds: [4.5, 3.6, 2.8] as PerSkill,
	},

	/**
	 * Küchenspiel „Rezept“ (M3.23, BO, BP, Platzhalter): So viele Zutaten hat ein Rezept je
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
	 * Fundstücke (M2.15 e, Platzhalter): so wahrscheinlich findet Mochipo nach einer
	 * gewonnenen Runde etwas Neues. Bei sechs Funden ist die Sammlung nach gut 15 Siegen voll.
	 */
	finds: {
		chance: 0.4,
		/**
		 * Späte Funde (M3.23, BO, Platzhalter): Erwachsene finden höchstens alle so vielen Tage
		 * einen, damit sie sich über die ganze Erwachsenenzeit verteilen.
		 */
		lateEveryDays: 5,
	},

	/**
	 * Kleine Ereignisse (M2.17 Schritt 2, AQ, Platzhalter), in Sekunden: das erste so lange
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
		 * Seit M3.23 (BO, Platzhalter): Herbstblätter wie der Schnee, nur seltener und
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
	 * Kunststücke (M2.17, AO1, Platzhalter): An so vielen Tagen muss Mochipo geübt haben, bis
	 * ein Kunststück sitzt; je Kunststück zählt eine Übung am Tag. Eine Übung hat so viele Versuche, ab so
	 * vielen Treffern zählt sie. Der richtige Moment: so viele Sekunden nach Beginn des
	 * Schwungholens, so lange leuchtet der Ring (die Animation `charge` sinkt bis 1,0 s ein
	 * und bleibt bis 2,2 s unten, auch bei schnellem Charakter-Tempo bis zum Ende des Moments).
	 * `showChance`: So oft wählt Mochipo als Einfall ein gelerntes Kunststück.
	 */
	tricks: {
		daysToLearn: 3,
		/**
		 * Erwachsenen-Kunststücke (M3.23, BO, Platzhalter): alle so vielen gelebten Tage der
		 * Erwachsenenzeit wird das nächste frei.
		 */
		adultEveryDays: 7,
		/**
		 * K2 (M3.15, BD, Platzhalter): Ein freches Mochipo (Erziehung unter `cheekyBelow`) braucht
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
	},

	/**
	 * Mochipos kleine Wünsche (M2.15 b, Platzhalter), in Sekunden: der erste so lange nach
	 * dem Ankommen am Ort (oder sobald Mochipo bereit ist), sichtbar so lange als Spiel-Wunsch
	 * oder als Handlungs-Wunsch (braucht mehr Zeit), der nächste so lange danach.
	 */
	wishes: {
		firstSeconds: 6,
		gameSeconds: 10,
		actSeconds: 20,
		againSeconds: 40,
		/**
		 * Ein rundliches Mochipo (M2.18, AT1): Wünsche, die es in Bewegung bringen, zählen so
		 * viel mehr; der nächste Wunsch kommt nach diesem Anteil von `againSeconds`.
		 */
		roundMovesWeight: 3,
		roundAgainShare: 0.5,
	},

	/**
	 * Mochipo lebt sichtbar (M2.15 d, Platzhalter), in Sekunden: so lange Ruhe bis zum ersten
	 * Einfall, Abstand zweier Einfälle von bis, Dösen erst nach so viel Ruhe, nach so langer
	 * Zeit an der Seite hüpft es zurück in die Mitte.
	 */
	life: {
		quietSeconds: 8,
		everySeconds: [7, 14] as [from: number, to: number],
		dozeAfterSeconds: 45,
		backAfterSeconds: 9,
	},

	/** Begrüßung nach einer Pause (M2.8, Platzhalter): ab so vielen Minuten klein, groß, sehr groß. */
	greeting: { smallMinutes: 30, bigMinutes: 6 * HOUR, hugeMinutes: DAY },

	/**
	 * Stimmungen und Blasen der Anzeige (Platzhalter, ohne Folgen im Kern): Ein Bedürfnis ruft
	 * und Mochipo ist hungrig ab diesem Füllstand abwärts (`lowLevel`); schmutzig ab so vielen
	 * Flecken; glücklich bei voller Laune und mindestens so viel Sattheit.
	 */
	moods: { lowLevel: 1 as Level, awkwardSpots: 2, happyFullness: 3 },

	/**
	 * Spiel „Verstecken“ auf der Wiese (M2.15 a2, Platzhalter): so viele Büsche (`spots`),
	 * so oft versteckt sich Mochipo je Runde (`hides`), so viele Versuche je Versteck, ab
	 * `toWin` gefundenen gewonnen. Je Stufe des Könnens (0 bis 2): alle wie viele Sekunden
	 * das Versteck raschelt (0: nie) und wie wahrscheinlich Mochipo heimlich das Versteck
	 * wechselt. Die Stufe steigt mit jeder gewonnenen Runde und sinkt mit jeder verlorenen.
	 */
	hideAndSeek: {
		spots: 3,
		hides: 3,
		tries: 3,
		toWin: 2,
		rustleSeconds: [2.2, 3.6, 0] as PerSkill,
		switchChance: [0, 0.2, 0.4] as PerSkill,
	},

	/**
	 * Erziehung (M3.15, BD; seit M3.22 aus vielen Faktoren, BG und BI; alles Platzhalter): Sie
	 * hat Folgen und lässt sich jederzeit drehen. Es zählt nur, was Mochipo etwas beibringt
	 * (Grenzen, Routinen, Ermutigung), nicht die reine Versorgung.
	 */
	discipline: {
		max: 100,
		/** Nein beim Quengeln (das ✕, oder den Handgriff noch einmal versuchen). */
		no: 4,
		/**
		 * Nachgeben: Mochipo bekommt, was es wollte. Seit der Messung −6 statt −4 (BI): Sonst
		 * wurde ein nachgiebiges Mochipo kaum noch frech.
		 */
		giveIn: -6,
		/** Loben im stolzen Moment … */
		praise: 2,
		/** … zählt höchstens einmal in so vielen Minuten … */
		praiseEveryMinutes: HOUR,
		/** … und höchstens so oft am Tag (BI: sonst bliebe Loben der größte Hebel). */
		praisePerDay: 3,
		// So lange nach einem Nein, einem gewonnenen Spiel oder der Medizin zählt Loben.
		proudMinutes: 10,
		/** So lange nach einem verlorenen Spiel will Mochipo getröstet werden (BI). */
		comfortMinutes: 10,
		/**
		 * Je höchstens einmal am Tag: rechtzeitig ins Bett (Licht aus in der Zubettgehzeit, vor
		 * der Schlafzeit), ein Kunststück geübt, nach einem verlorenen Spiel getröstet, und die
		 * erste Mahlzeit des Tages, ohne vorher zu naschen.
		 */
		// Seit BK je +1: Mit +2 waren Fleißige an Tag 7 voll statt gegen Ende der Jugend
		daily: { bedtime: 1, trick: 1, comfort: 1, meal: 1 },
	},

	/**
	 * Quengeln (M3.15, BD, Platzhalter): Mochipo will etwas, das gerade nicht gut ist. Naschen,
	 * obwohl es satt ist, würfelt der Takt; nicht baden, keine Medizin und weiterspielen zur
	 * Schlafenszeit entstehen, wenn man den Handgriff versucht. Ein freches Mochipo quengelt
	 * öfter (K1) – dazwischen linear nach der Erziehung.
	 */
	whining: {
		/** Naschen: im Schnitt einmal in so vielen wachen Minuten, bei 0 % und bei 100 % Erziehung. */
		everyMinutesAtNone: 6 * HOUR,
		everyMinutesAtFull: 20 * HOUR,
		/**
		 * Naschen beim Ankommen (M3.22, BK): Ist Mochipo satt, will es so oft naschen, wenn
		 * jemand nach einer Weile wiederkommt – bei 0 % und bei 100 % Erziehung. So erlebt jeder
		 * das Quengeln regelmäßig; vorher sah ein Spieler es nur rund dreimal je Leben.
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
		/** Wer es so lange übergeht, verliert so viel Erziehung (seit M3.22: −2). */
		ignored: -2,
		/** Nachgeben beim Weiterspielen: So lange bleibt es noch wach. */
		stayUpMinutes: HOUR,
		/** Nach der zu kurzen Nacht: Laune beim Aufwachen, und so lange sieht es morgens müde aus. */
		groggyMood: -1,
		groggyMinutes: HOUR,
		/** Nachgeben beim Baden oder bei der Medizin: so lange lässt es das nicht zu. */
		holdoutMinutes: { wash: 30, medicine: HOUR },
	},

	careMistakes: {
		/**
		 * Sattheit oder Laune so lange auf 0: ein Fehler, jeder weitere Block erneut.
		 * Entschieden am 2026-12-16 (vorher 3 Stunden): Von voll bis zum Fehler vergehen
		 * so 10 Stunden. Mit 3 Stunden sammelte selbst „dreimal am Tag“ 25 Fehler je Leben
		 * (Lebenslauf-Simulator).
		 */
		emptyMinutes: 5 * HOUR,
		poopMinutes: 4 * HOUR,
		/** Licht so lange an nach Beginn des Nachtschlafs. */
		lightMinutes: 1 * HOUR,
		/** Deckel: „Ohne Besuch passiert wenig.“ */
		maxPerKindAndDay: 1,
	},

	sickness: {
		chanceFromPoop: 0.5,
		/**
		 * Mehr Snacks als so viele im Zeitfenster können krank machen …
		 * Entschieden am 2026-12-16 (vorher 5 und 30 %): Wer mäßig nascht, wird praktisch
		 * nie krank; wer überwiegend Snacks gibt, etwa alle zwei Tage (Lebenslauf-Simulator).
		 */
		snackLimit: 8,
		snackWindowMinutes: 24 * HOUR,
		/**
		 * Ein rundliches Mochipo verträgt weniger Kuchen (M2.18, AS4 a, Platzhalter): Ab dem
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
		 * Entschieden am 2026-12-16 (vorher 18 Stunden): Von der letzten Mahlzeit bis zum
		 * Tod vergehen so rund drei Tage ohne Besuch. Ein vergessenes Wochenende überlebt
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
		 * Entschieden am 2026-12-16: Die Reifeform bekommen nur besonders eifrige Spieler.
		 * Gezähltes Streicheln (höchstens einmal je Stunde) in den 14 Tagen; 50 entspricht
		 * etwa vier Besuchen am Tag (Lebenslauf-Simulator: dreimal am Tag kommt auf 42).
		 */
		minStrokes: 50,
		/** Seit M3.15 (BD, K4, Platzhalter): mindestens so viel Erziehung. */
		minDiscipline: 50,
	},

	/**
	 * Charakterzüge (Annahme, das Konzept überlässt die Formeln M1.1). Jeder Zug ist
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
	 * Vorlieben statt Mengen (M3.13, AX2; Philipp, 2026-12-18; alle Zahlen Platzhalter, mit
	 * dem Simulator eingestellt). Jede freiwillige Freude (Spiel, Ball, Übung, Streicheln,
	 * Kuchen, Waschen) zahlt laut Katalog auf Vorlieben ein; gelesen wird der Anteil jeder
	 * Vorliebe an allem. Wer viel und wer wenig spielt, zählt gleich.
	 */
	likes: {
		/** Jüngere Tage zählen mehr: Nach so vielen gelebten Minuten zählt eine Freude halb. */
		halfLifeMinutes: 2 * DAY,
		/** Dämpfung, solange wenig geschah: zählt wie so viele Freuden, die auf nichts einzahlen. */
		prior: 8,
		/** Dieser Anteil an allem ergibt den Zug 1. */
		shareForFull: 0.3,
		/** Gewichte im Katalog: voll und etwas. */
		full: 1,
		some: 0.5,
		/**
		 * Für Streicheln: Es gehört zu jedem Besuch; „verschmust“ ist, wer es deutlich mehr tut
		 * als anderes (Simulator: mit 0,5 lag es bei jedem gleichauf mit dem Liebling).
		 */
		stroke: 0.3,
		/** Für Gerichte (AZ1): Gegessen werden muss, darum zählt die Wahl nur schwach. */
		little: 0.1,
		/** Andenken (AX6): so stark muss die stärkste Vorliebe beim Stufenwechsel sein. */
		keepsakeMin: 0.5,
	},

	/** Wahl der Form beim Stufenwechsel (Annahme). */
	formChoice: {
		/** Was man mit Mochipo tut (spielen, füttern, streicheln), zählt voll. */
		activityWeight: 1,
		/** Brav und frech zählen schwächer. */
		disciplineWeight: 0.6,
		/**
		 * Sticht keine Vorliebe heraus, entscheidet die Erziehung (M3.13, Platzhalter): ab so
		 * viel brav die brave Form, ab so viel frech die freche; dazwischen der Ersatz.
		 */
		upbringingMin: 0.75,
		/** Jugend und Erwachsen: Darunter sticht kein Zug heraus. */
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
		heartMinCuddly: 0.8,
		/**
		 * Seit M3.13 zählen Vorlieben als Anteil: Verschmust ist jeder, der fast nur kuschelt.
		 * Das Herz verlangt darum auch viel gezähltes Streicheln in der Jugend (Platzhalter;
		 * viermal am Tag reicht, dreimal nicht).
		 */
		heartMinStrokes: 25,
		/**
		 * Stern, die beste Geheimform. Entschieden am 2026-12-16: Es gibt sie nur für
		 * etwas Besonderes und viel Arbeit – eine makellose Jugend vom Schlüpfen an,
		 * volle Erziehung, jeden Tag Zuwendung, und viel gespielt und gestreichelt.
		 */
		starMaxCareMistakes: 0,
		// Seit M3.22 (BI): 95 statt 100 – sonst wäre der Stern nach einem schlechten Tag weg
		starMinDiscipline: 95,
		// Kindheit und Jugend haben zehn Tage; ein Tag Spielraum wie beim Herz.
		starMinAffectionDays: 9,
		// Seit M3.13: vielseitig – so viele Vorlieben mindestens so stark (Platzhalter). Seit M3.23
		// 0,4 statt 0,45: Mit dem Küchenspiel verteilt sich das Spielen auf sechs Vorlieben (BP)
		starVariedCount: 4,
		starMinActivity: 0.4,
	},

	/**
	 * Angeborenes Temperament (entschieden am 2026-12-16, Zahlen sind Annahmen): Jedes
	 * Mochipo bringt je Zug einen kleinen Zuschlag und eine eigene Erziehung mit.
	 */
	temperament: {
		/** Der Zuschlag je Zug liegt zwischen 0 und diesem Wert. */
		maxTrait: 0.15,
		/** Die Erziehung beginnt zwischen 0 und diesem Wert, in Schritten. */
		maxDiscipline: 50,
		disciplineStep: 5,
	},
};

export type Balance = DeepReadonly<typeof values>;

export const BALANCE: Balance = values;
