import { useEffect, useRef } from "preact/hooks";
import { t } from "../i18n";
import { createSound, TIMBRES } from "./audio";
import { CHARACTERS, type CharacterName } from "./character";
import { FORMS } from "./figure";
import { Game } from "./Game";
import { MOODS, type MoodName } from "./moods";
import { createStage } from "./stage";
import {
	benchCharacter,
	benchForm,
	benchScene,
	character,
	failed,
	figureHidden,
	form,
	live,
	mode,
	mood,
	muted,
	PITCHES,
	panel,
	pitch,
	ready,
	SCENES,
	scene,
	stats,
	TABS,
	tab,
	timbre,
} from "./state";
import "./spike.css";

const MOOD_NAMES = Object.keys(MOODS) as MoodName[];
const CHARACTER_NAMES = Object.keys(CHARACTERS) as CharacterName[];
const PITCH_NAMES = Object.keys(PITCHES) as (keyof typeof PITCHES)[];

/** Klang für alle Formen; wird bei der ersten Berührung freigeschaltet. */
const sound = createSound();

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

	const silent = muted.value;
	useEffect(() => {
		sound.setMuted(silent);
	}, [silent]);

	// Je Form eine eigene Bühne auf einer eigenen Zeichenfläche
	useEffect(() => {
		let cancelled = false;
		if (!canvas.current) return;
		failed.value = false;
		createStage(
			canvas.current,
			shown,
			sound,
			(next) => {
				stats.value = next;
			},
			() => live.onPet?.() ?? true,
		)
			.then((created) => {
				if (cancelled) {
					created.destroy();
					return;
				}
				live.stage = created;
				// Klicks während des Ladens nachholen, damit Knöpfe und Bühne übereinstimmen
				created.setCharacter(character.value);
				if (mood.value) created.setMood(mood.value);
				else created.shuffle();
				ready.value += 1;
			})
			.catch((error: unknown) => {
				// Wurde die Form inzwischen gewechselt, ist das nicht mehr der Fehler der Anzeige
				if (cancelled) return;
				console.error(error);
				failed.value = true;
			});
		return () => {
			cancelled = true;
			live.stage?.destroy();
			live.stage = undefined;
		};
	}, [shown]);

	const current = stats.value;
	return (
		<main class="frame spike-frame">
			<div class="scene spike-scene" data-scene={scene.value}>
				<img
					class="spike-backdrop"
					src={`${import.meta.env.BASE_URL}durchstich/hintergruende/${scene.value}.svg`}
					alt=""
				/>
				<canvas
					key={shown}
					ref={canvas}
					class="spike-canvas"
					hidden={figureHidden.value}
					role="img"
					aria-label={t("scene.label")}
				/>
				{mode.value === "game" ? (
					<Game />
				) : (
					<>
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
							}}
						>
							{t("spike.sound")}
						</button>
						<button
							type="button"
							class="spike-sound spike-panel"
							aria-pressed={panel.value}
							onClick={() => {
								panel.value = !panel.value;
							}}
						>
							{t("spike.panel")}
						</button>
						<div class="spike-controls" hidden={!panel.value}>
							<p class="spike-hint">{t("spike.hint")}</p>
							{tab.value === "mood" && (
								<>
									<fieldset
										class="spike-row"
										aria-label={t("spike.mood.label")}
									>
										{MOOD_NAMES.map((name) => (
											<button
												key={name}
												type="button"
												aria-pressed={mood.value === name}
												onClick={() => {
													mood.value = name;
													live.stage?.setMood(name);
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
												live.stage?.shuffle();
											}}
										>
											{t("spike.shuffle")}
										</button>
									</fieldset>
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
													live.stage?.setCharacter(name);
												}}
											>
												{t(`spike.character.${name}`)}
											</button>
										))}
									</fieldset>
								</>
							)}
							{tab.value === "look" && (
								<>
									<fieldset
										class="spike-row spike-row-three"
										aria-label={t("spike.scene.label")}
									>
										{SCENES.map((name) => (
											<button
												key={name}
												type="button"
												aria-pressed={scene.value === name}
												onClick={() => {
													scene.value = name;
												}}
											>
												{t(`spike.scene.${name}`)}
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
								</>
							)}
							{tab.value === "sound" && (
								<>
									<fieldset
										class="spike-row spike-row-five"
										aria-label={t("spike.timbre.label")}
									>
										{TIMBRES.map((name) => (
											<button
												key={name}
												type="button"
												aria-pressed={timbre.value === name}
												onClick={() => {
													timbre.value = name;
													sound.setTimbre(name);
													live.stage?.demo();
												}}
											>
												{t(`spike.timbre.${name}`)}
											</button>
										))}
									</fieldset>
									<fieldset
										class="spike-row spike-row-three"
										aria-label={t("spike.pitch.label")}
									>
										{PITCH_NAMES.map((name) => (
											<button
												key={name}
												type="button"
												aria-pressed={pitch.value === name}
												onClick={() => {
													pitch.value = name;
													sound.setPitch(PITCHES[name]);
													live.stage?.demo();
												}}
											>
												{t(`spike.pitch.${name}`)}
											</button>
										))}
									</fieldset>
								</>
							)}
							<div class="spike-row spike-row-three spike-tabs" role="tablist">
								{TABS.map((name) => (
									<button
										key={name}
										type="button"
										role="tab"
										aria-selected={tab.value === name}
										onClick={() => {
											tab.value = name;
										}}
									>
										{t(`spike.tab.${name}`)}
									</button>
								))}
							</div>
						</div>
						<button
							type="button"
							class="spike-sound spike-game"
							onClick={() => {
								benchScene.value = scene.value;
								benchForm.value = form.value;
								benchCharacter.value = character.value;
								mode.value = "game";
							}}
						>
							{t("spike.game")}
						</button>
					</>
				)}
			</div>
		</main>
	);
}
