import { useEffect, useRef } from "preact/hooks";
import type { Sound } from "./audio";
import meadow from "./backdrops/meadow.svg";
import night from "./backdrops/night.svg";
import room from "./backdrops/room.svg";
import { FIGURES } from "./figure";
import { BACKDROPS, type BackdropName } from "./layout";
import type { Look } from "./looks";
import { createStage, type Stage, type Stats } from "./stage";
import "./scene.css";

const BACKDROP_IMAGES: Readonly<Record<BackdropName, string>> = {
	room,
	meadow,
	night,
};

export interface SceneProps {
	/** Welcher Hintergrund zu sehen ist. Alle sind von Anfang an geladen. */
	readonly backdrop: BackdropName;
	/** Figur und Färbung; `undefined` zeigt keine Figur. */
	readonly look: Look | undefined;
	/** Name der Szene für Vorlesehilfen. */
	readonly label: string;
	/** Ohne Angabe bleibt die Szene stumm. */
	readonly sound?: Sound | undefined;
	/** Die Bühne, sobald alle Figuren geladen sind; `undefined`, wenn sie endet. */
	readonly onStage?: ((stage: Stage | undefined) => void) | undefined;
	/** Die Szene lässt sich nicht zeigen (kein WebGL 2, Bilder fehlen). */
	readonly onError?: ((error: unknown) => void) | undefined;
	readonly onStats?: ((stats: Stats) => void) | undefined;
	/** Antippen ist Streicheln; `false` heißt abgelehnt, dann keine Freude. */
	readonly onPet?: (() => boolean) | undefined;
}

/**
 * Die Szene (M2.3): Hintergründe als Bilder im Dokument, darüber eine durchsichtige
 * Zeichenfläche mit Schatten, Mochipo und Effekten (`stage.ts`). Füllt ihr Elternelement.
 *
 * Nichts lädt beim Wechsel nach: Alle Hintergründe liegen von Anfang an übereinander,
 * alle Figuren sind geladen, bevor die Bühne gemeldet wird.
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
				onStats: (stats) => latest.current.onStats?.(stats),
				onPet: () => latest.current.onPet?.() ?? true,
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
		created
			.prepare(FIGURES)
			.then(() => {
				if (ended) return;
				// Die Figur kann sich während des Ladens geändert haben; bis hier kam das nicht an
				created.setLook(latest.current.look);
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

	const { look } = props;
	// Es zählt der Inhalt, nicht das Objekt
	useEffect(() => {
		stage.current?.setLook(look);
	}, [look?.figure, look?.hue, look?.saturation, look?.scale]);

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
			<canvas
				ref={canvas}
				class="scene-canvas"
				role="img"
				aria-label={props.label}
			/>
		</div>
	);
}
