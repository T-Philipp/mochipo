/**
 * Schnittstelle der Bühne (`stage.ts`) für die Oberfläche: was sie braucht, was sie kann und
 * was sie zurückmeldet. Nur Typen.
 */
import type { Sound } from "./audio";
import type { CharacterName, TouchZone } from "./character";
import type { Look } from "./looks";
import type { ChangeStyle } from "./moments";
import type { MoodName } from "./moods";
import type { MotionName } from "./motion";
import type { PropKind } from "./props";
import type { StageQuirks } from "./quirks";
import type { Reaction } from "./reactions";

export interface StageOptions {
	readonly canvas: HTMLCanvasElement;
	/** Adresse des Ordners mit den Figuren, mit „/“ am Ende. */
	readonly base: string;
	readonly sound: Sound;
	/**
	 * Antippen ist Streicheln; `false` heißt abgelehnt, dann keine Freude. `zone` sagt,
	 * wo der Finger traf.
	 */
	readonly onPet?: ((zone: TouchZone) => boolean) | undefined;
	/**
	 * Ein Fleck wurde angetippt, an dieser Stelle. `true` heißt: Der Tipp ist damit erledigt (er
	 * wird gewaschen oder Mochipo wehrt sich), sonst zählt er als Streicheln.
	 */
	readonly onSpot?: ((at: ScreenPoint) => boolean) | undefined;
	/** Ein Ball hat Mochipo getroffen (`name` aus `setProps`). */
	readonly onPropHit?: ((name: string) => void) | undefined;
	/**
	 * Eine Blüte ist gefangen (`true`) oder am Boden gelandet (`false`); `false` auch für eine
	 * Seifenblase, die oben entwischt ist. Ebenso Blätter und Schneeflocken, die fallen.
	 */
	readonly onPetal?: ((name: string, caught: boolean) => void) | undefined;
}

/**
 * Ein Gegenstand auf der Bühne (`props.ts`). `x` und `z` in Szenen-Einheiten wie `--unit`
 * in CSS: `x` von der Mitte, `z` vom Boden unter Mochipo nach vorn.
 */
export interface PropPlacement {
	readonly name: string;
	/** Bild aus `gegenstaende.json`. */
	readonly sprite: string;
	readonly kind: PropKind;
	readonly x: number;
	readonly z: number;
	/**
	 * Erscheint oben über dem Bildschirmrand und braucht so viele Sekunden bis zum Boden
	 * (Blüten, Blätter, Schneeflocken).
	 */
	readonly fall?: number;
	/** Steigt vom Boden auf und braucht so viele Sekunden bis über den oberen Rand (Seifenblasen). */
	readonly rise?: number;
	/** Fliegende und Seifenblasen: Höhe über dem Boden beim Erscheinen, in Szenen-Einheiten. */
	readonly h?: number;
	/** Um so viel größer als sein Bild (die große Seifenblase). */
	readonly size?: number;
	/** Golden gefärbt, mit einem Schein dahinter (goldene Blüte). */
	readonly golden?: boolean;
	/** Fliegende: Bild, solange sie unterwegs sind (der Vogel im Flug). */
	readonly flying?: string;
	/** Fliegende: zweites Bild im Wechsel (Flügelschlag), schnell unterwegs, langsam am Platz. */
	readonly flap?: string;
	/** Trifft Mochipo ohne Laut und ohne Stauchen (Schneeflocken). */
	readonly quiet?: boolean;
}

/** Ein Punkt in Pixeln des Fensters (wie `clientX`, `clientY`). */
export interface ScreenPoint {
	readonly x: number;
	readonly y: number;
}

/** Wo die Figur gerade auf dem Bildschirm steht, in Pixeln des Fensters. */
export interface Located {
	/** Mitte des Mundes in Ruhe. */
	readonly mouth: ScreenPoint;
	/** Umriss des Körpers. */
	readonly body: {
		readonly left: number;
		readonly top: number;
		readonly right: number;
		readonly bottom: number;
	};
	/** Oberkante dessen, was zu sehen ist, samt Blättchen oder Blüte. */
	readonly top: number;
}

export interface Stage {
	// --- Laden ---
	/**
	 * Lädt Figuren (Ordnernamen), dazu beim ersten Mal die Effekt-Bilder und die Gegenstände. Was
	 * geladen ist, wird gezeigt, auch wenn eine andere Figur gescheitert ist; das Versprechen
	 * scheitert dann trotzdem.
	 */
	prepare(figures: readonly string[]): Promise<void>;
	/**
	 * Gibt alle geladenen Figuren außer diesen frei, samt Texturen im Grafikspeicher; die gezeigte
	 * und die gewünschte bleiben immer. Während eines großen Moments wartet das bis zu seinem
	 * Ende. Gebraucht wird eine freigegebene Figur später neu geladen.
	 */
	keepFigures(figures: readonly string[]): void;

	// --- Aussehen und Ausdruck ---
	/**
	 * Zeigt eine Figur in einer Färbung, oder keine (`undefined`). Ist die Figur noch nicht
	 * geladen, lädt sie, und bis sie da ist, bleibt die bisherige stehen.
	 */
	setLook(look: Look | undefined): void;
	/** `quiet`: ohne den Laut der Stimmung, wenn gleich eine Reaktion mit eigenem Laut folgt. */
	setMood(name: MoodName, quiet?: boolean): void;
	setCharacter(name: CharacterName): void;
	/**
	 * Eigenheiten: Einfälle und Merkmale der Vorlieben, ruhigerer Senior. Kommen zum
	 * Bewegungs-Charakter dazu (`quirksOf` in `quirks.ts`).
	 */
	setQuirks(quirks: StageQuirks): void;
	/**
	 * Gewicht, von −1 (leicht) bis 1 (rundlich), aus `heftOf`: Gestalt, Tempo, Sprunghöhe und
	 * Wackeln. Die Gestalt gleitet sanft zum neuen Wert; `instant` (ein neues Tier) setzt ihn
	 * sofort.
	 */
	setHeft(heft: number, instant?: boolean): void;
	/**
	 * Vorboten einer Entwicklung: Das Blättchen schimmert, ab und zu funkelt es, und Mochipo ist
	 * zappelig.
	 */
	setAnticipation(on: boolean): void;
	/**
	 * Andenken an Mochipo: je Stufe die stärkste Vorliebe, in der Reihenfolge der Stufen, als
	 * kleine Anhängsel an Kopf und Wangen. Bild `keep-<vorliebe>` aus den Gegenständen.
	 */
	setKeepsakes(preferences: readonly string[]): void;
	/** Kurze Reaktion über der aktuellen Stimmung: Ausdruck, Animation, Laut. */
	react(reaction: Reaction): void;
	/** Volle Bewegung oder die ruhige Fassung (`prefers-reduced-motion`). */
	setMotion(name: MotionName): void;

	// --- Lage und Zuwendung ---
	/** Lage von Mund und Körper auf dem Bildschirm; `undefined` ohne Figur. */
	locate(): Located | undefined;
	/**
	 * Etwas wird herangetragen (Futter, Medizin): Mochipo schaut hin und öffnet den Mund,
	 * je näher es dem Mund kommt. `undefined` beendet das.
	 */
	watch(point: ScreenPoint | undefined): void;
	/** Jemand beschäftigt sich mit Mochipo: Eine Weile kommen Einfälle öfter. */
	attend(): void;
	/**
	 * Antippen ohne Finger (Tastatur, Vorlesehilfe): wirkt wie ein Tipp an dieser Stelle, samt
	 * Reaktion und – beim Ei – Kippeln und Klopfen.
	 */
	pet(zone: TouchZone): void;
	/** Mochipo schaut so lange zur Seite (−1 links, 1 rechts), etwa nach dem Schlüpfen. */
	glance(side: number, seconds: number): void;

	// --- Platz auf der Bühne ---
	/**
	 * Mochipo hüpft an diese Stelle, in Szenen-Einheiten von der Mitte (Minispiel). Es bleibt auf
	 * der Bühne; 0 ist sein Platz in der Mitte.
	 */
	moveTo(x: number): void;
	/** Wo Mochipo gerade steht, in Szenen-Einheiten von der Mitte. */
	standing(): number;
	/** Setzt Mochipo sofort an diese Stelle, ohne zu hüpfen (Verstecken). */
	placeAt(x: number): void;
	/**
	 * Blendet Mochipo aus oder wieder ein (Verstecken: während die Büsche die Plätze tauschen).
	 * Ausgeblendet lässt es sich nicht antippen.
	 */
	setHidden(hidden: boolean): void;
	/**
	 * Mochipo macht sich klein (Verstecken: hinter dem Busch) oder richtet sich wieder auf. Geduckt
	 * bleibt es unten: keine Hüpfer und keine Einfälle, die das Versteck verraten.
	 */
	setDucked(ducked: boolean): void;
	/** Mochipo steht hinter diesem Gegenstand, obwohl er weiter hinten steht (Lampe); `undefined`: wieder davor. */
	setBehind(name: string | undefined): void;
	/** Halbe Breite der Bühne in Szenen-Einheiten: So weit kann Mochipo zur Seite. */
	reach(): number;
	/** Waagrechte Stelle im Fenster (`clientX`) in Szenen-Einheiten von der Mitte. */
	sceneX(clientX: number): number;

	// --- Gegenstände ---
	/**
	 * Gegenstände dieses Orts. Neue ploppen auf, fehlende schrumpfen weg; wer bleibt, behält,
	 * wo er liegt.
	 */
	setProps(props: readonly PropPlacement[]): void;
	/**
	 * Ein Element (Knopf für Finger, Tastatur und Vorlesehilfe) wandert mit dem Gegenstand mit
	 * und bekommt dessen Größe. `data-placed` sagt, dass es seinen Platz hat, `data-drawn`, dass
	 * die Bühne den Gegenstand zeichnet.
	 */
	bindProp(name: string, element: HTMLElement): () => void;
	/** Der Finger hält den Gegenstand an dieser Stelle; `undefined` lässt los – mit Schwung. */
	holdProp(name: string, point: ScreenPoint | undefined): void;
	/** Wirft den Gegenstand im Bogen, sodass seine Mitte nach `seconds` bei `target` ist. */
	launchProp(name: string, target: ScreenPoint, seconds: number): void;
	/** Ein Stups: Der Gegenstand hüpft und rollt in diese Richtung (−1 links, 1 rechts). */
	nudgeProp(name: string, direction: number): void;
	/**
	 * Der Gegenstand rutscht in `seconds` an die Stelle `x` und weicht unterwegs um `bow` nach
	 * vorn aus (negativ: nach hinten), in Szenen-Einheiten (Büsche beim Verstecken).
	 */
	slideProp(name: string, x: number, bow: number, seconds: number): void;
	/** Der Gegenstand schrumpft in diesen Punkt (Mund) und erscheint später an seinem Platz neu. */
	consumeProp(name: string, at: ScreenPoint): void;
	/** Mitte des Gegenstands auf dem Bildschirm. */
	propAt(name: string): ScreenPoint | undefined;
	/** Mitte des Gegenstands in Szenen-Einheiten: `x` von der Mitte, `h` über dem Boden. */
	propSpot(
		name: string,
	): { readonly x: number; readonly h: number } | undefined;
	/** Oberkante des Gegenstands auf dem Bildschirm, Mitte (etwa der Lampenschirm). */
	propTop(name: string): ScreenPoint | undefined;
	/** Ein Fliegender fliegt so, dass er nach `seconds` mit den Füßen auf `target` steht. */
	flyProp(name: string, target: ScreenPoint, seconds: number): void;
	/** Der Gegenstand wackelt kurz (der Blütenbaum, wenn das Spiel beginnt). */
	wiggleProp(name: string): void;

	// --- Raum ---
	/**
	 * Licht aus: Gegenstände dunkeln mit dem Raum ab. Mochipo bleibt hell, damit das Gelee nicht
	 * trüb wirkt.
	 */
	setDark(dark: boolean): void;
	/**
	 * Ein großer Moment dimmt den Raum; die Gegenstände dimmen mit, Mochipo, Splitter und Schale
	 * bleiben hell.
	 */
	setDimmed(dimmed: boolean): void;
	/**
	 * Farbe des Bodens für Mochipos Schatten, 0..1; darin schimmert Mochipos eigene Farbe wie
	 * Licht, das durch Gelee fällt.
	 */
	setGround(shade: readonly [number, number, number]): void;

	// --- Auf dem Körper ---
	/**
	 * So viele Flecken sitzen auf Mochipo; sie blenden weich ein und aus. Wird es einer weniger,
	 * geht der, an dem zuletzt geschrubbt oder der angetippt wurde.
	 */
	setSpots(count: number): void;
	/**
	 * So weit ist ein Fleck abgeschrubbt, 0 bis 1: Er verblasst. `at`: wo der Schwamm reibt –
	 * gemeint ist der Fleck, der dort am nächsten sitzt. 0 lässt ihn wieder erscheinen.
	 */
	scrubSpot(progress: number, at?: ScreenPoint): void;
	/** Schaum beim Rubbeln: ein Häufchen an dieser Stelle des Körpers. */
	addFoam(at: ScreenPoint): void;
	/** Abspülen: Der Schaum zerplatzt. */
	rinseFoam(): void;
	/** Decke im Urlaubs-Modus: liegt über der unteren Körperhälfte und atmet mit. */
	setBlanket(on: boolean): void;

	// --- Große Momente ---
	/**
	 * Das Ei schlüpft: Es rüttelt immer heftiger, Licht dringt durch die Risse, einen Moment ist
	 * es still, dann springt die Schale mit hellem Schein und Funken auf, ihre Hälften fliegen
	 * auseinander. Dort ruft die Bühne `swap` (die Regie zeigt das Baby) und erfüllt sich. Zeigt
	 * die Bühne gerade kein Ei, gleich.
	 */
	hatch(swap: () => void): Promise<void>;
	/**
	 * Entwicklung: Ankündigung mit Lichtpünktchen, die heranziehen, dann wird Mochipo zur hellen
	 * Silhouette, wabbelt immer schneller, die Pünktchen kreisen; auf dem Höhepunkt ruft die
	 * Bühne `swap` (dort wechselt die Figur), Schein und Funkenregen, und es wird wieder farbig.
	 * „bloom“ mit Blüten statt Funken, „age“ kurz und ruhig. Dazu die Musik. Erfüllt sich, wenn
	 * die Farbe zurück ist. Den Raum dimmt die Regie.
	 */
	transform(swap: () => void, style: ChangeStyle): Promise<void>;
	/**
	 * Abschied: Mochipo wird hell und steigt als kleines Licht auf; danach ist keine Figur mehr zu
	 * sehen. `animated: false` nimmt sie ohne Ablauf weg (Abschied schon gesehen).
	 */
	fadeAway(animated: boolean): Promise<void>;
	/** Nach dem Abschied oder einer Vorführung: Die Figur ist wieder zu sehen. */
	restore(): void;

	destroy(): void;
}
