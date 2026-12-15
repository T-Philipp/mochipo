import { useEffect, useRef } from "preact/hooks";
import { t } from "../i18n";
import { createSound } from "./audio";
import { CHARACTERS, type CharacterName } from "./character";
import { FORMS } from "./figure";
import { MOODS, type MoodName } from "./moods";
import { createStage, type Stage } from "./stage";
import { character, failed, form, mood, muted, stats } from "./state";
import "./spike.css";

const MOOD_NAMES = Object.keys(MOODS) as MoodName[];
const CHARACTER_NAMES = Object.keys(CHARACTERS) as CharacterName[];

/** Klang für alle Formen; wird bei der ersten Berührung freigeschaltet. */
const sound = createSound();

/** Die laufende Bühne. Es gibt immer nur eine. */
let stage: Stage | undefined;

/**
 * Werkbank für Grafik und Ausdruck (M0.8, M0.6), erreichbar über `/?durchstich`.
 * Zeigt den Ausdrucks-Baukasten: Stimmungen, Zufallskombinationen und Beispiel-Charaktere.
 */
export function Spike() {
	const canvas = useRef<HTMLCanvasElement>(null);
	const shown = form.value;

	// Der Browser lässt Ton erst nach einer Berührung zu
	useEffect(() => {
		const unlock = () => sound.unlock();
		window.addEventListener("pointerdown", unlock);
		return () => window.removeEventListener("pointerdown", unlock);
	}, []);

	// Je Form eine eigene Bühne auf einer eigenen Zeichenfläche
	useEffect(() => {
		let cancelled = false;
		if (!canvas.current) return;
		failed.value = false;
		createStage(canvas.current, shown, sound, (next) => {
			stats.value = next;
		})
			.then((created) => {
				if (cancelled) {
					created.destroy();
					return;
				}
				stage = created;
				// Klicks während des Ladens nachholen, damit Knöpfe und Bühne übereinstimmen
				created.setCharacter(character.value);
				if (mood.value) created.setMood(mood.value);
				else created.shuffle();
			})
			.catch((error: unknown) => {
				// Wurde die Form inzwischen gewechselt, ist das nicht mehr der Fehler der Anzeige
				if (cancelled) return;
				console.error(error);
				failed.value = true;
			});
		return () => {
			cancelled = true;
			stage?.destroy();
			stage = undefined;
		};
	}, [shown]);

	const current = stats.value;
	return (
		<main class="frame spike-frame">
			<div class="scene spike-scene">
				<canvas
					key={shown}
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
				<button
					type="button"
					class="spike-sound"
					aria-pressed={!muted.value}
					onClick={() => {
						muted.value = !muted.value;
						sound.setMuted(muted.value);
					}}
				>
					{t("spike.sound")}
				</button>
				<div class="spike-controls">
					<p class="spike-hint">{t("spike.hint")}</p>
					<fieldset class="spike-row" aria-label={t("spike.mood.label")}>
						{MOOD_NAMES.map((name) => (
							<button
								key={name}
								type="button"
								aria-pressed={mood.value === name}
								onClick={() => {
									mood.value = name;
									stage?.setMood(name);
								}}
							>
								{t(`spike.mood.${name}`)}
							</button>
						))}
						<button
							type="button"
							class="spike-action"
							onClick={() => {
								mood.value = undefined;
								stage?.shuffle();
							}}
						>
							{t("spike.shuffle")}
						</button>
					</fieldset>
					<div class="spike-pair">
						<fieldset
							class="spike-row spike-row-three"
							aria-label={t("spike.character.label")}
						>
							{CHARACTER_NAMES.map((name) => (
								<button
									key={name}
									type="button"
									aria-pressed={character.value === name}
									onClick={() => {
										character.value = name;
										stage?.setCharacter(name);
									}}
								>
									{t(`spike.character.${name}`)}
								</button>
							))}
						</fieldset>
						<fieldset
							class="spike-row spike-row-two"
							aria-label={t("spike.form.label")}
						>
							{FORMS.map((name) => (
								<button
									key={name}
									type="button"
									aria-pressed={shown === name}
									onClick={() => {
										form.value = name;
									}}
								>
									{t(`spike.form.${name}`)}
								</button>
							))}
						</fieldset>
					</div>
				</div>
			</div>
		</main>
	);
}
