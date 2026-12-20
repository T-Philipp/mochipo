import { useEffect } from "preact/hooks";
import { PREFERENCE_IDS } from "../core/forms";
import { formName, t } from "../i18n";
import { createSound, TIMBRES } from "../scene/audio";
import { CHARACTERS, type CharacterName } from "../scene/character";
import {
	LESSON_STAR,
	PANTING,
	RECOVERED,
	ROUSED,
	SOAPED,
} from "../scene/expression";
import { FIGURES } from "../scene/figure";
import { BACKDROPS } from "../scene/layout";
import { plainLook } from "../scene/looks";
import { MOODS, type MoodName } from "../scene/moods";
import {
	MUSIC_VARIANTS,
	type MusicVariant,
	type PieceName,
} from "../scene/music";
import {
	BOW,
	GOOD_NIGHT,
	NO_TRAITS,
	quirksOf,
	TIDY,
	VIGOR_LEAST,
} from "../scene/quirks";
import { Scene } from "../scene/Scene";
import { BIRD_CUES, type ChirpName } from "../scene/sounds";
import type { Stage } from "../scene/stage";
import {
	blanket,
	character,
	failed,
	heft,
	keepsakes,
	live,
	look,
	mood,
	muted,
	PITCHES,
	panel,
	pitch,
	quirk,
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
/** Musik der großen Momente zum Anhören (M3.19, CC4): je Fassung jedes Stück. */
const MUSIC = Object.keys(MUSIC_VARIANTS) as MusicVariant[];
const PIECES = [
	"rise",
	"climax",
	"fanfare",
	"welcome",
	"calm",
] as const satisfies readonly PieceName[];
/** Ein Moment am Stück: Aufbau, Höhepunkt, Jubel – wie bei einer Entwicklung. */
function playMoment(variant: MusicVariant) {
	sound.hush();
	sound.setMusic(variant);
	sound.music("rise", 8);
	sound.music("climax", undefined, 8);
	sound.music("fanfare", undefined, 9);
}

/** Eigenheiten zum Ansehen: eine Vorliebe voll, keine, oder ein alter Senior (M3.16). */
const quirksFor = (name: string) =>
	name === "senior"
		? quirksOf(NO_TRAITS, VIGOR_LEAST)
		: name === "none"
			? quirksOf(NO_TRAITS)
			: quirksOf({ ...NO_TRAITS, [name]: 1 });

/** Die Bühne ist da (oder endet): Klicks während des Ladens nachholen. */
function onStage(created: Stage | undefined) {
	live.stage = created;
	if (!created) return;
	created.setCharacter(character.value);
	created.setHeft(heft.value);
	created.setQuirks(quirksFor(quirk.value));
	created.setKeepsakes(keepsakes.value);
	created.setBlanket(blanket.value);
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
				label={t("scene.place.room")}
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
							<fieldset class="spike-row" aria-label={t("spike.quirk.label")}>
								{(["none", ...PREFERENCE_IDS, "senior"] as const).map(
									(name) => (
										<button
											key={name}
											type="button"
											aria-pressed={quirk.value === name}
											onClick={() => {
												quirk.value = name;
												live.stage?.setQuirks(quirksFor(name));
											}}
										>
											{t(`spike.quirk.${name}`)}
										</button>
									),
								)}
							</fieldset>
							<fieldset class="spike-row" aria-label={t("spike.act.label")}>
								{(
									[
										["bow", BOW],
										["goodNight", GOOD_NIGHT],
										["tidy", TIDY],
										["recovered", RECOVERED],
										["star", LESSON_STAR],
										["roused", ROUSED],
										["soaped", { ...SOAPED, seconds: 2 }],
									] as const
								).map(([name, reaction]) => (
									<button
										key={name}
										type="button"
										class="spike-action"
										onClick={() => live.stage?.react(reaction)}
									>
										{t(`spike.act.${name}`)}
									</button>
								))}
								<button
									type="button"
									class="spike-action"
									onClick={() => {
										// Schaum (M3.20): drei Häufchen auf dem Körper, nach zwei Sekunden abgespült
										const stage = live.stage;
										const body = stage?.locate()?.body;
										if (!stage || !body) return;
										for (const [x, y] of [
											[0.3, 0.55],
											[0.62, 0.4],
											[0.48, 0.75],
										] as const)
											stage.addFoam({
												x: body.left + (body.right - body.left) * x,
												y: body.top + (body.bottom - body.top) * y,
											});
										window.setTimeout(() => stage.rinseFoam(), 2000);
									}}
								>
									{t("spike.act.foam")}
								</button>
								<button
									type="button"
									class="spike-action"
									aria-pressed={blanket.value}
									onClick={() => {
										blanket.value = !blanket.value;
										live.stage?.setBlanket(blanket.value);
									}}
								>
									{t("spike.act.blanket")}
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
								class="spike-row"
								aria-label={t("spike.keepsake.label")}
							>
								{(["none", ...PREFERENCE_IDS] as const).map((name) => (
									<button
										key={name}
										type="button"
										onClick={() => {
											keepsakes.value =
												name === "none"
													? []
													: [...keepsakes.value, name].slice(-4);
											live.stage?.setKeepsakes(keepsakes.value);
										}}
									>
										{name === "none"
											? t("spike.keepsake.none")
											: t("spike.keepsake.add", {
													name: t(`spike.quirk.${name}`),
												})}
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
							{/* Musik der großen Momente (M3.19, CC4): Philipp wählt eine Fassung */}
							{MUSIC.map((variant) => (
								<fieldset
									key={variant}
									class="spike-row spike-row-three"
									aria-label={t(`spike.music.${variant}`)}
								>
									<button type="button" onClick={() => playMoment(variant)}>
										{t(`spike.music.${variant}`)}
									</button>
									{PIECES.map((name) => (
										<button
											key={name}
											type="button"
											onClick={() => {
												sound.hush();
												sound.setMusic(variant);
												sound.music(name, name === "rise" ? 5 : undefined);
											}}
										>
											{t(`spike.music.${name}`)}
										</button>
									))}
								</fieldset>
							))}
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
