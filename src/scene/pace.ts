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

/**
 * Die Bilder des Bildschirms kommen nie ganz gleichmäßig: So viel früher (ms) darf ein Bild in
 * Ruhe kommen. Sonst fiele bei 60 Hz mal das zweite, mal das dritte Bild aus, und es ruckelte.
 */
const EARLY_MS = 4;

/** Gedächtnis des Takts, in der Uhr der Bilder (ms). */
export interface Pace {
	/** Wann zuletzt gezeichnet wurde. */
	drawnAt: number;
	/** Bis hierhin gilt die volle Bildrate. */
	livelyUntil: number;
}

export const createPace = (): Pace => ({
	drawnAt: Number.NEGATIVE_INFINITY,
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
	if (resting && now - pace.drawnAt < 1000 / REST_FPS - EARLY_MS) return false;
	pace.drawnAt = now;
	return true;
}
