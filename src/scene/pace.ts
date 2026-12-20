/**
 * Takt der Bühne: Solange sich nur die Haltung der Stimmung bewegt (Atmen, Blinzeln), genügen
 * 30 Bilder je Sekunde. Ein schwaches Handy hat dann Luft für alles andere; ungebremst zeichnete
 * die Bühne auch in Ruhe mit der vollen Bildrate des Bildschirms. Bei Berührung, Spiel, Reaktion
 * und in großen Momenten kommt jedes Bild. Reine Funktionen, ohne Browser.
 */

/** In Ruhe höchstens so viele Bilder je Sekunde. */
export const REST_FPS = 30;

/**
 * So lange nach dem letzten Anlass bleibt die volle Bildrate (ms): Federn schwingen noch aus,
 * und ein Wechsel mitten im Nachwabbeln fiele auf.
 */
export const SETTLE_MS = 1500;

/** Abstand zweier Bilder in Ruhe (ms). */
const INTERVAL_MS = 1000 / REST_FPS;

/**
 * Die Bilder des Bildschirms kommen nie ganz gleichmäßig: So viel früher (ms) darf ein Bild in
 * Ruhe kommen. Sonst fiele bei 60 Hz mal das zweite, mal das dritte Bild aus, und es ruckelte.
 * Gezählt wird gegen einen festen Plan, nicht gegen das letzte Bild: So bleibt es auch bei
 * 100 oder 165 Hz im Mittel bei 30 Bildern je Sekunde.
 */
const EARLY_MS = 4;

/** Gedächtnis des Takts, in der Uhr der Bilder (ms). */
export interface Pace {
	/** Wann in Ruhe das nächste Bild fällig ist. */
	nextAt: number;
	/** Bis hierhin gilt die volle Bildrate. */
	livelyUntil: number;
}

export const createPace = (): Pace => ({
	nextAt: Number.NEGATIVE_INFINITY,
	livelyUntil: Number.NEGATIVE_INFINITY,
});

/**
 * Ist dieses Bild des Bildschirms zu zeichnen? `lively`: Gerade braucht etwas die volle
 * Bildrate. Merkt sich das gezeichnete Bild in `pace`.
 *
 * Wer ein Bild auslässt, rechnet beim nächsten die ganze vergangene Zeit nach: Bei 30 Bildern
 * je Sekunde sind das 33 ms, weniger als die 50 ms, auf die die Bühne einen Schritt begrenzt.
 */
export function isDue(pace: Pace, now: number, lively: boolean): boolean {
	if (lively) pace.livelyUntil = now + SETTLE_MS;
	const resting = now >= pace.livelyUntil;
	if (resting && now < pace.nextAt - EARLY_MS) return false;
	// Pünktlich in Ruhe: nach Plan weiter. Lebhaft oder weit zurück: der Plan beginnt neu
	const onPlan = resting && now - pace.nextAt < INTERVAL_MS;
	pace.nextAt = onPlan ? pace.nextAt + INTERVAL_MS : now + INTERVAL_MS;
	return true;
}

/** Was die Bühne gerade tut, so weit es für den Takt zählt: Jeder Eintrag ist ein Anlass. */
export interface Stirring {
	/** Ein Finger liegt auf Mochipo, oder etwas wird herangetragen. */
	readonly touch: boolean;
	/** Eine einmalige Animation oder eine Reaktion läuft. */
	readonly acting: boolean;
	/** Mochipo schaut gerade zur Seite. */
	readonly glancing: boolean;
	/** Mochipo hüpft über die Bühne. */
	readonly walking: boolean;
	/** Ein großer Moment läuft oder klingt nach: Schlüpfen, Entwicklung, Abschied, Schein, Funken. */
	readonly moment: boolean;
	/** Auf dem Körper tut sich etwas: Wellen, ein Bissen, Schaum, der wächst oder zerplatzt. */
	readonly body: boolean;
	/** Das Ei kippelt, oder das Baby darin regt sich. */
	readonly egg: boolean;
	/** Ein Gegenstand bewegt sich (`isMoving` in `props.ts`). */
	readonly props: boolean;
}

/**
 * Braucht gerade etwas jedes Bild des Bildschirms? Für die Haltung der Stimmung allein genügt der
 * ruhige Takt; jeder Anlass in `Stirring` braucht die volle Bildrate.
 */
export const lively = (stirring: Stirring): boolean =>
	Object.values(stirring).includes(true);
