/**
 * Wie sich Mochipo auf der Bühne bewegt und anfühlt: Federn, Nachlaufen, Stupse, Wellen, Blick,
 * Blinzeln und Einfälle. Reine Daten; die Bühne (`stage.ts`) rechnet damit je Bild. Längen in
 * Körperbreiten oder Bildkoordinaten der Figur, Raten je Sekunde (`smooth` in `math.ts`).
 * Platzhalter, nach Gefühl.
 */
import type { MouthShape } from "./face";

export const FEEL = {
	/** Federn: Steifigkeit und Dämpfung, geteilt durch die Weichheit des Charakters. */
	springs: {
		squash: { stiffness: 520, damping: 17 },
		lean: { stiffness: 300, damping: 10 },
		/** Die Delle folgt dem Finger straff, solange er hält … */
		held: { stiffness: 900, damping: 45 },
		/** … und schwingt nach dem Loslassen aus. */
		loose: { stiffness: 380, damping: 8 },
	},
	/** So schnell laufen Größen ihrem Ziel nach. */
	rates: {
		/** Das Gewicht gleitet in rund einer Sekunde zum neuen Wert, wie ein Atemzug. */
		heft: 3,
		/** Blässe bei krank und kritisch. */
		pale: 2,
		melt: 6,
		puff: 10,
		jump: 70,
		/** Eine unterbrochene Drehung rollt zur nächsten ganzen Umdrehung aus. */
		spin: 8,
		lids: 10,
		/** Schnell, damit das zufallende Auge beim Wechsel der Augenbilder nicht kurz aufgeht. */
		wink: 40,
		/** Der Mund öffnet sich dem Herangetragenen entgegen. */
		expecting: 10,
		mouth: 12,
		breathe: 6,
		/** Flecken blenden ein und aus … */
		spots: 4,
		/** … und verblassen mit dem Schwamm. */
		wear: 14,
		effects: 5,
		gaze: 8,
		/** Licht aus und an, so weich wie der Hintergrund. */
		dark: 6,
		/** Dimmen im großen Moment: langsamer an als ab, wie der Schleier über dem Hintergrund (2,2 s und 1,4 s). */
		dimIn: 1.6,
		dimOut: 2.4,
		/** Farbe des Schattens beim Wechsel des Orts. */
		ground: 6,
	},
	/** Stupse in Tempo der Federn: Antippen, an der Seite weichen, eine Blüte fangen, ein Ballwurf. */
	nudges: {
		tap: 1.6,
		side: 2.2,
		catch: 1.6,
		hit: 2.4,
		hitLean: 3,
		/** Ab diesem Tempo trifft ein Ball mit voller Wucht (Welt je Sekunde). */
		hitSpeed: 3.9,
	},
	/**
	 * Geduckt im Versteck: etwas flacher und im Ganzen kleiner (`puff` −3 sind 70 %). Nur flacher
	 * machen genügt nicht: Dann wird Mochipo breiter und schaut seitlich hinter dem Busch hervor.
	 */
	duck: { squash: 0.9, puff: -3 },
	/** Wellen über den Körper: Stärke beim Antippen und bei einem Treffer (mal Größe der Figur), Dauer. */
	ripples: { tap: 0.022, hit: 0.03, seconds: 1.5 },
	/** Größte Auslenkung der Delle und ihr Radius, in Körperbreiten. */
	grab: { most: 0.2, radius: 0.29 },
	/**
	 * Zum Finger lehnen (`leansIntoTouch`): Anteil des Abstands zur Mitte, höchstens so weit, in
	 * Körperbreiten.
	 */
	leanIn: { share: 0.24, most: 0.06 },
	/**
	 * Blick: wie stark er dem folgt, worauf Mochipo schaut, wie weit zur Seite bei einem Einfall,
	 * wie weit hinauf zu den Pünktchen einer Entwicklung, und wie weit er höchstens geht (mal
	 * Größe der Figur).
	 */
	gaze: { follow: 0.06, aside: 0.012, up: 0.01, mostX: 0.012, mostY: 0.01 },
	/** Ein Einfall „Schauen“ und das Schauen bei den Vorboten dauern so lange (Sekunden). */
	glanceSeconds: 1.4,
	/** Blinzeln: so lange, und der Abstand streut um diesen Faktor (von, Spanne). */
	blink: { seconds: 0.16, spread: [0.6, 0.8] },
	/** Vorboten einer Entwicklung: Abstand in Sekunden (von, Spanne), Dauer des Funkelns. */
	anticipation: { every: [5, 4], sparkle: 1.3 },
	/** Herangetragenes: Der Mund ist ganz offen, bis es so weit vom Mund weg ist (Körperbreiten), dann schließt er sich. */
	watch: { open: 1.25, reach: 0.9 },
	/** Mund, der sich dem Herangetragenen öffnet: weiter als `round`. */
	expectingMouth: {
		width: 0.6,
		curve: 0,
		open: 2.4,
		wave: 0,
	} satisfies MouthShape,
	/** So viel später kommt der Laut einer Stimmung und der einer Reaktion (Sekunden). */
	cueDelay: { mood: 0.12, reaction: 0.05 },
	/** Ein Tipp: Der Finger hat sich höchstens so weit bewegt (Bildkoordinaten). */
	tapSlop: 0.026,
	/** Antippen ohne Finger trifft so weit neben der Mitte (Körperbreiten): Das Ei kippelt dann in eine Richtung. */
	petAside: 0.2,
	/** Einem Gegenstand schaut Mochipo nach, wenn er schneller ist (Welt je Sekunde). */
	followSpeed: 0.32,
	/** Ein neuer Bewegungs-Charakter zeigt nach so vielen Sekunden seinen ersten Einfall. */
	firstIdea: 1.5,
	/** So lange nach der letzten Beschäftigung kommen Einfälle öfter (Sekunden). */
	attentionSeconds: 25,
	/** Merkmale der Vorlieben laufen leise mit: so stark wie ein Effekt der Stimmung. */
	quietEffects: 0.6,
	/** So lange braucht Mochipo, um einmal quer über die Bühne zu hüpfen (Sekunden). */
	crossSeconds: 0.8,
	/** Darunter gilt ein Weg als gegangen (Welt) und eine Drehung als ausgerollt (Umdrehungen). */
	arrived: 0.002,
} as const;
