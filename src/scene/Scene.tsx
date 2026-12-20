import { useEffect, useRef } from "preact/hooks";
import type { Sound } from "./audio";
import bath from "./backdrops/bath.svg";
import bathDark from "./backdrops/bath-dark.svg";
import kitchen from "./backdrops/kitchen.svg";
import kitchenDark from "./backdrops/kitchen-dark.svg";
import meadow from "./backdrops/meadow.svg";
import meadowDark from "./backdrops/meadow-dark.svg";
import room from "./backdrops/room.svg";
import roomDark from "./backdrops/room-dark.svg";
import type { TouchZone } from "./character";
import { BACKDROPS, type BackdropName, GROUND_SHADE } from "./layout";
import type { Look } from "./looks";
import { createStage, type ScreenPoint, type Stage } from "./stage";
import "./scene.css";

const BACKDROP_IMAGES: Readonly<Record<BackdropName, string>> = {
	room,
	"room-dark": roomDark,
	kitchen,
	"kitchen-dark": kitchenDark,
	bath,
	"bath-dark": bathDark,
	meadow,
	"meadow-dark": meadowDark,
};

export interface SceneProps {
	/** Welcher Hintergrund zu sehen ist. Alle sind von Anfang an geladen. */
	readonly backdrop: BackdropName;
	/** Figur und Färbung; `undefined` zeigt keine Figur. */
	readonly look: Look | undefined;
	/** Name der Szene für Vorlesehilfen. */
	readonly label: string;
	/** Ein großer Moment dimmt den Raum (M3.19, CC2); Mochipo bleibt hell. */
	readonly dimmed?: boolean | undefined;
	/** Ohne Angabe bleibt die Szene stumm. */
	readonly sound?: Sound | undefined;
	/** Die Bühne, sobald die erste Figur geladen ist; `undefined`, wenn sie endet. */
	readonly onStage?: ((stage: Stage | undefined) => void) | undefined;
	/** Die Szene lässt sich nicht zeigen (kein WebGL 2, Bilder fehlen). */
	readonly onError?: ((error: unknown) => void) | undefined;
	/** Antippen ist Streicheln; `false` heißt abgelehnt, dann keine Freude. */
	readonly onPet?: ((zone: TouchZone) => boolean) | undefined;
	/** Ein Fleck wurde angetippt; `true` heißt erledigt, sonst zählt der Tipp als Streicheln. */
	readonly onSpot?: ((at: ScreenPoint) => boolean) | undefined;
	/** Ein Ball hat Mochipo getroffen. */
	readonly onPropHit?: ((name: string) => void) | undefined;
	/**
	 * Eine Blüte ist gefangen oder gelandet (Minispiel, M2.6); `caught: false` meldet auch
	 * eine Seifenblase, die oben entwischt ist (M2.15 a3).
	 */
	readonly onPetal?: ((name: string, caught: boolean) => void) | undefined;
}

/**
 * Die Szene (M2.3): Hintergründe als Bilder im Dokument, darüber eine durchsichtige
 * Zeichenfläche mit Schatten, Mochipo und Effekten (`stage.ts`). Füllt ihr Elternelement.
 *
 * Hintergründe laden nicht nach: Sie liegen von Anfang an übereinander. Von den Figuren
 * (eine je Form, seit M3.12) lädt zuerst die gezeigte; eine weitere lädt, sobald sie gebraucht
 * wird, und bis dahin bleibt die bisherige stehen.
 */
export function Scene(props: SceneProps) {
	const canvas = useRef<HTMLCanvasElement>(null);
	const stage = useRef<Stage>(undefined);
	// Die Rückrufe dürfen sich ändern, ohne dass die Bühne neu entsteht
	const latest = useRef(props);
	latest.current = props;

	// Die Bühne entsteht einmal; ein neuer Klang wäre eine neue Szene
	useEffect(() => {
		if (!canvas.current) return;
		let created: Stage;
		try {
			created = createStage({
				canvas: canvas.current,
				base: `${import.meta.env.BASE_URL}figuren/`,
				sound: props.sound,
				onPet: (zone) => latest.current.onPet?.(zone) ?? true,
				onSpot: (at) => latest.current.onSpot?.(at) ?? false,
				onPropHit: (name) => latest.current.onPropHit?.(name),
				onPetal: (name, caught) => latest.current.onPetal?.(name, caught),
			});
		} catch (error) {
			latest.current.onError?.(error);
			return;
		}
		let ended = false;

		// Weniger Bewegung, wenn das Gerät darum bittet – auch wenn es sich später ändert
		const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
		const applyMotion = () =>
			created.setMotion(calm.matches ? "reduced" : "full");
		applyMotion();
		calm.addEventListener("change", applyMotion);

		created.setLook(latest.current.look);
		created.setDark(latest.current.backdrop.endsWith("-dark"));
		created.setDimmed(latest.current.dimmed ?? false);
		created.setGround(GROUND_SHADE[latest.current.backdrop]);
		// Geladen wird die gezeigte Figur; jede weitere, sobald sie gebraucht wird
		const first = latest.current.look?.figure;
		created
			.prepare(first ? [first] : [])
			.then(() => {
				if (ended) return;
				// Figur, Licht und Dimmen können sich während des Ladens geändert haben; bis hier kam das nicht an
				created.setLook(latest.current.look);
				created.setDark(latest.current.backdrop.endsWith("-dark"));
				created.setDimmed(latest.current.dimmed ?? false);
				created.setGround(GROUND_SHADE[latest.current.backdrop]);
				stage.current = created;
				latest.current.onStage?.(created);
			})
			.catch((error: unknown) => {
				if (!ended) latest.current.onError?.(error);
			});
		return () => {
			ended = true;
			calm.removeEventListener("change", applyMotion);
			stage.current = undefined;
			latest.current.onStage?.(undefined);
			created.destroy();
		};
	}, []);

	const dark = props.backdrop.endsWith("-dark");
	useEffect(() => {
		stage.current?.setDark(dark);
		stage.current?.setGround(GROUND_SHADE[props.backdrop]);
	}, [props.backdrop]);

	const dimmed = props.dimmed ?? false;
	useEffect(() => {
		stage.current?.setDimmed(dimmed);
	}, [dimmed]);

	const { look } = props;
	// Es zählt der Inhalt, nicht das Objekt
	const lookKey = look ? JSON.stringify(look) : "";
	useEffect(() => {
		stage.current?.setLook(look);
	}, [lookKey]);

	return (
		<div class="scene" data-backdrop={props.backdrop}>
			{BACKDROPS.map((name) => (
				<img
					key={name}
					class="scene-backdrop"
					data-shown={name === props.backdrop}
					src={BACKDROP_IMAGES[name]}
					alt=""
				/>
			))}
			<div class="scene-dim" data-on={props.dimmed ?? false} />
			<canvas
				ref={canvas}
				class="scene-canvas"
				role="img"
				aria-label={props.label}
			/>
		</div>
	);
}
