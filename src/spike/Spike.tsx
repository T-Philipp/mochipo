import { useEffect } from "preact/hooks";
import { t } from "../i18n";
import { createSound, TIMBRES } from "../scene/audio";
import { CHARACTERS, type CharacterName } from "../scene/character";
import { FIGURES } from "../scene/figure";
import { BACKDROPS } from "../scene/layout";
import { plainLook } from "../scene/looks";
import { MOODS, type MoodName } from "../scene/moods";
import { Scene } from "../scene/Scene";
import type { Stage } from "../scene/stage";
import { Game } from "./Game";
import {
	benchCharacter,
	benchLook,
	benchScene,
	character,
	failed,
	live,
	look,
	mode,
	mood,
	muted,
	PITCHES,
	panel,
	pitch,
	ready,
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
/** Fassungen des Blättchens der Erwachsenen (`sprout` in den Figuren). */
const SPROUTS = ["bud", "bloom", "seed"] as const;

/** Klang für alle Formen; wird bei der ersten Berührung freigeschaltet. */
const sound = createSound();

/** Die Bühne ist da (oder endet): Klicks während des Ladens nachholen. */
function onStage(created: Stage | undefined) {
	live.stage = created;
	if (!created) return;
	created.setCharacter(character.value);
	if (mood.value) created.setMood(mood.value);
	else created.shuffle();
	ready.value += 1;
}

function onError(error: unknown) {
	console.error(error);
	failed.value = true;
}

/**
 * Werkbank für Grafik und Ausdruck (M0.8, M0.6), erreichbar über `/?durchstich`. Seit M2.3
 * ein Entwickler-Werkzeug auf der Szene des Spiels (`src/scene/`): Stimmungen,
 * Zufallskombinationen, Beispiel-Charaktere, Klang – und der Spiel-Entwurf am echten Kern.
 */
export function Spike() {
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

	const shown = look.value;
	const current = stats.value;
	return (
		<main class="spike-frame" data-scene={scene.value}>
			<Scene
				backdrop={scene.value}
				look={shown}
				label={t("scene.label")}
				sound={sound}
				onStage={onStage}
				onError={onError}
				onStats={(next) => {
					stats.value = next;
				}}
				onPet={() => live.onPet?.() ?? true}
			/>
			<div class="spike-scene">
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
										{BACKDROPS.map((name) => (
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
										class="spike-row spike-row-three"
										aria-label={t("spike.form.label")}
									>
										{FIGURES.map((name) => (
											<button
												key={name}
												type="button"
												aria-pressed={shown?.figure === name}
												onClick={() => {
													look.value = {
														...plainLook(name),
														choices: shown?.choices ?? {},
													};
												}}
											>
												{t(`spike.form.${name}`)}
											</button>
										))}
									</fieldset>
									<fieldset
										class="spike-row spike-row-three"
										aria-label={t("spike.sprout.label")}
									>
										{SPROUTS.map((name) => (
											<button
												key={name}
												type="button"
												aria-pressed={(shown?.choices.sprout ?? "bud") === name}
												disabled={!shown}
												onClick={() => {
													if (shown)
														look.value = {
															...shown,
															choices: { ...shown.choices, sprout: name },
														};
												}}
											>
												{t(`spike.sprout.${name}`)}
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
								benchLook.value = look.value;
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
