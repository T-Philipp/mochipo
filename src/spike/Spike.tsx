import { useEffect, useRef } from "preact/hooks";
import { t } from "../i18n";
import { CLIPS, type ClipName } from "./clips";
import { createStage, type Mode, type Stage } from "./stage";
import { clip, failed, mode, stats } from "./state";
import "./spike.css";

const MODES: readonly Mode[] = ["layers", "sprite"];
const CLIP_NAMES = Object.keys(CLIPS) as ClipName[];

/** Die laufende Bühne. Es gibt immer nur eine. */
let stage: Stage | undefined;

/**
 * Grafik-Durchstich (M0.8), erreichbar über `/?durchstich`.
 * Vergleicht verformte Ebenen mit einer vorgerenderten Bildfolge und zeigt Messwerte.
 */
export function Spike() {
	const canvas = useRef<HTMLCanvasElement>(null);

	useEffect(() => {
		let cancelled = false;
		if (!canvas.current) return;
		createStage(
			canvas.current,
			(next) => {
				stats.value = next;
			},
			(name) => {
				clip.value = name;
			},
		)
			.then((created) => {
				if (cancelled) {
					created.destroy();
					return;
				}
				stage = created;
				// Klicks während des Ladens nachholen, damit Knöpfe und Bühne übereinstimmen
				created.setMode(mode.value);
				created.setClip(clip.value);
			})
			.catch((error: unknown) => {
				console.error(error);
				failed.value = true;
			});
		return () => {
			cancelled = true;
			stage?.destroy();
			stage = undefined;
		};
	}, []);

	const current = stats.value;
	return (
		<main class="frame spike-frame">
			<div class="scene spike-scene">
				<canvas
					ref={canvas}
					class="spike-canvas"
					role="img"
					aria-label={t("scene.label")}
				/>
				<p class="spike-stats" aria-live="off">
					{failed.value
						? t("spike.error")
						: current
							? t("spike.stats", {
									fps: current.fps,
									ms: current.frameMs,
									kb: current.kilobytes,
									width: current.width,
									height: current.height,
								})
							: ""}
				</p>
				<div class="spike-controls">
					<p class="spike-hint">
						{mode.value === "layers" ? t("spike.hint") : t("spike.spriteHint")}
					</p>
					<fieldset class="spike-row" aria-label={t("spike.mode.label")}>
						{MODES.map((name) => (
							<button
								key={name}
								type="button"
								aria-pressed={mode.value === name}
								onClick={() => {
									mode.value = name;
									stats.value = undefined;
									stage?.setMode(name);
								}}
							>
								{t(`spike.mode.${name}`)}
							</button>
						))}
					</fieldset>
					<fieldset
						class="spike-row"
						aria-label={t("spike.clip.label")}
						disabled={mode.value !== "layers"}
					>
						{CLIP_NAMES.map((name) => (
							<button
								key={name}
								type="button"
								aria-pressed={clip.value === name}
								onClick={() => {
									clip.value = name;
									stage?.setClip(name);
								}}
							>
								{t(`spike.clip.${name}`)}
							</button>
						))}
					</fieldset>
				</div>
			</div>
		</main>
	);
}
