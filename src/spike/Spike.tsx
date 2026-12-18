import { useEffect } from "preact/hooks";
import { formName, t } from "../i18n";
import { createSound, TIMBRES } from "../scene/audio";
import { CHARACTERS, type CharacterName } from "../scene/character";
import { PANTING } from "../scene/expression";
import { FIGURES } from "../scene/figure";
import { BACKDROPS } from "../scene/layout";
import { plainLook } from "../scene/looks";
import { MOODS, type MoodName } from "../scene/moods";
import { Scene } from "../scene/Scene";
import { BIRD_CUES, type ChirpName, voiceFor } from "../scene/sounds";
import type { Stage } from "../scene/stage";
import {
	character,
	failed,
	heft,
	live,
	look,
	mood,
	muted,
	PITCHES,
	panel,
	pitch,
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
/** Gewicht zum Ansehen (M2.18): Stufen von `setHeft`. */
const HEFTS = [
	["light", -1],
	["lighter", -0.5],
	["normal", 0],
	["rounder", 0.5],
	["round", 1],
] as const;
/** Fassungen des Blättchens der Erwachsenen (`sprout` in den Figuren). */
const SPROUTS = ["bud", "bloom", "seed"] as const;

/** Klang für alle Formen; wird bei der ersten Berührung freigeschaltet. */
const sound = createSound();
/** Vogelrufe zum Anhören (M2.17). */
const CHIRPS = Object.keys(BIRD_CUES) as ChirpName[];
/** Lob-Laute zum Anhören (M3.15, c): Philipp wählt einen. */
const PRAISES = ["praiseA", "praiseB", "praiseC"] as const;
const PRAISE_VOICE = voiceFor(
	1,
	CHARACTERS.calm.voice,
	CHARACTERS.calm.tempo,
	0.5,
);

/** Die Bühne ist da (oder endet): Klicks während des Ladens nachholen. */
function onStage(created: Stage | undefined) {
	live.stage = created;
	if (!created) return;
	created.setCharacter(character.value);
	created.setHeft(heft.value);
	if (mood.value) created.setMood(mood.value);
	else created.shuffle();
}

function onError(error: unknown) {
	console.error(error);
	failed.value = true;
}

/**
 * Werkbank für Grafik und Ausdruck (M0.8, M0.6), erreichbar über `/?durchstich`. Seit M2.3
 * ein Entwickler-Werkzeug auf der Szene des Spiels (`src/scene/`): Stimmungen,
 * Zufallskombinationen, Beispiel-Charaktere, Figuren, Hintergründe und Klang.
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
			/>
			<div class="spike-scene">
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
							<fieldset class="spike-row" aria-label={t("spike.mood.label")}>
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
							<fieldset class="spike-row" aria-label={t("spike.heft.label")}>
								{HEFTS.map(([name, value]) => (
									<button
										key={name}
										type="button"
										aria-pressed={heft.value === value}
										onClick={() => {
											heft.value = value;
											live.stage?.setHeft(value);
										}}
									>
										{t(`spike.heft.${name}`)}
									</button>
								))}
								<button
									type="button"
									class="spike-action"
									onClick={() => live.stage?.react(PANTING)}
								>
									{t("spike.heft.pant")}
								</button>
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
										{formName(name)}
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
							{/* Vogelrufe zum Anhören (M2.17, AQ4): Philipp wählt einen */}
							<fieldset
								class="spike-row spike-row-three"
								aria-label={t("spike.chirp.label")}
							>
								{CHIRPS.map((name) => (
									<button
										key={name}
										type="button"
										onClick={() => sound.chirp(name)}
									>
										{t(`spike.chirp.${name}`)}
									</button>
								))}
							</fieldset>
							<fieldset
								class="spike-row spike-row-three"
								aria-label={t("spike.praise.label")}
							>
								{PRAISES.map((name) => (
									<button
										key={name}
										type="button"
										onClick={() => sound.play(name, PRAISE_VOICE)}
									>
										{t(`spike.praise.${name}`)}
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
				{/* Das Spiel selbst läuft unter /?zeitraffer (Philipp, 2026-12-17) */}
				<a class="spike-sound spike-game" href="?zeitraffer">
					{t("spike.timelapse")}
				</a>
			</div>
		</main>
	);
}
