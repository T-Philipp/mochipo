import type { ComponentChildren } from "preact";
import { useState } from "preact/hooks";
import { BALANCE, DAY } from "../../core/balance";
import { fmt, t } from "../../i18n";
import { CALL_VIBRATION } from "../game/calls";
import type { Game } from "../game/game";
import { vacationDaysLeft } from "../game/status";
import {
	IconAddHome,
	IconChevron,
	IconInfo,
	IconInstall,
	IconMute,
	IconShare,
	IconSound,
	IconSuitcase,
	IconVibrate,
} from "../icons";
import { install, installWay } from "../install";
import type { ScreenProps } from "../nav";
import { ScreenFrame } from "./ScreenFrame";

/** Mochipo summt kurz, wenn der Regler losgelassen wird: So hört man die neue Lautstärke. */
const PREVIEW = { seconds: 0.8, mouth: "tiny", sound: "hmhm" } as const;

/**
 * Kann das Gerät vibrieren? Nur dann gibt es den Schalter. Chrome am Rechner kennt die
 * Funktion auch, vibriert aber nicht.
 */
const canVibrate = () =>
	typeof navigator.vibrate === "function" &&
	matchMedia("(pointer: coarse)").matches;

/** Farbe einer Zeile: eine der Farben der Bereiche (`--tone-…` in app.css). */
type Tone = "pink" | "orange" | "cyan" | "mint" | "lilac";

/**
 * Einstellungen: Lautstärke, Vibration, Urlaubs-Modus, Installation, Info und Datenschutz.
 * Jede Zeile mit Symbol in einer farbigen Kachel, Text und einem eigenen Schalter, mit Liebe
 * zum Detail. Export und Import gibt es nicht.
 */
export function Settings({ nav, game }: ScreenProps) {
	const [about, setAbout] = useState(false);
	if (about)
		return (
			<ScreenFrame id="settings" nav={nav} title={t("settings.about.title")}>
				<About onBack={() => setAbout(false)} />
			</ScreenFrame>
		);
	const way = installWay();
	return (
		<ScreenFrame id="settings" nav={nav}>
			<ul class="settings">
				<Volume game={game} />
				{canVibrate() && <Vibration game={game} />}
				<Vacation game={game} />
				{way !== "none" && <Install way={way} />}
				<Row
					tone="lilac"
					icon={<IconInfo />}
					label={t("settings.info")}
					onClick={() => setAbout(true)}
					control={
						<span class="setting-chevron" aria-hidden="true">
							<IconChevron />
						</span>
					}
				/>
			</ul>
		</ScreenFrame>
	);
}

/**
 * Eine Zeile: farbige Kachel mit Symbol, Text mit kleinem Hinweis, rechts der Schalter.
 * Mit `onClick` ist die ganze Zeile ein Knopf (Info).
 */
function Row(props: {
	tone: Tone;
	icon: ComponentChildren;
	label: string;
	hint?: string | undefined;
	control?: ComponentChildren;
	below?: ComponentChildren;
	disabled?: boolean;
	onClick?: () => void;
	/** Die Kachel selbst ist ein Knopf (Lautstärke: stumm schalten). */
	tile?: {
		readonly label: string;
		readonly pressed: boolean;
		readonly onClick: () => void;
	};
}) {
	const tile = props.tile ? (
		<button
			type="button"
			class="tile"
			aria-label={props.tile.label}
			aria-pressed={props.tile.pressed}
			onClick={props.tile.onClick}
		>
			{props.icon}
		</button>
	) : (
		<span class="tile" aria-hidden="true">
			{props.icon}
		</span>
	);
	const body = (
		<>
			{tile}
			<span class="setting-text">
				<span class="setting-label">{props.label}</span>
				{props.hint && <span class="setting-hint">{props.hint}</span>}
			</span>
			{props.control}
		</>
	);
	return (
		<li
			class="setting"
			data-tone={props.tone}
			data-disabled={props.disabled || undefined}
		>
			{props.onClick ? (
				<button type="button" class="setting-line" onClick={props.onClick}>
					{body}
				</button>
			) : (
				<div class="setting-line">{body}</div>
			)}
			{props.below}
		</li>
	);
}

/** Schalter in Pillenform; für Vorlesehilfen ein `switch` mit dem Text der Zeile. */
function Switch(props: {
	on: boolean;
	label: string;
	disabled?: boolean;
	onChange: (on: boolean) => void;
}) {
	return (
		<button
			type="button"
			role="switch"
			class="switch"
			aria-checked={props.on}
			aria-label={props.label}
			disabled={props.disabled}
			onClick={() => props.onChange(!props.on)}
		>
			<span class="switch-knob" />
		</button>
	);
}

function Volume({ game }: { game: Game }) {
	const { sound, volume } = game.settings.value;
	const percent = Math.round(volume * 100);
	const audible = sound && volume > 0;
	return (
		<Row
			tone="pink"
			icon={audible ? <IconSound /> : <IconMute />}
			label={t("settings.volume.label")}
			hint={
				audible
					? fmt.number(volume, { style: "percent" })
					: t("settings.volume.off")
			}
			tile={{
				label: t("settings.volume.mute"),
				pressed: !sound,
				// Stumm und wieder an, auf die gemerkte Lautstärke; stand sie auf 0, auf die Hälfte
				onClick: () =>
					game.setSettings(
						sound
							? { sound: false }
							: { sound: true, volume: volume > 0 ? volume : 0.5 },
					),
			}}
			below={
				<input
					class="slider"
					type="range"
					min={0}
					max={100}
					step={5}
					value={sound ? percent : 0}
					style={`--value:${sound ? percent : 0}%`}
					aria-label={t("settings.volume.label")}
					aria-valuetext={fmt.number(sound ? volume : 0, { style: "percent" })}
					onInput={(event) => {
						const next = Number(event.currentTarget.value) / 100;
						game.setSettings({ volume: next, sound: next > 0 });
					}}
					onChange={() => game.director.react(PREVIEW)}
				/>
			}
		/>
	);
}

function Vibration({ game }: { game: Game }) {
	const on = game.settings.value.vibration;
	return (
		<Row
			tone="orange"
			icon={<IconVibrate />}
			label={t("settings.vibration.label")}
			hint={t("settings.vibration.hint")}
			control={
				<Switch
					on={on}
					label={t("settings.vibration.label")}
					onChange={(next) => {
						game.setSettings({ vibration: next });
						// Zum Spüren, wie es sich anfühlt
						if (next) navigator.vibrate?.(CALL_VIBRATION);
					}}
				/>
			}
		/>
	);
}

function Vacation({ game }: { game: Game }) {
	const state = game.session.state.value;
	const paused = Boolean(state?.vacation);
	const days = state ? vacationDaysLeft(state) : null;
	// Die Pause geht nicht nach dem Abschied und nicht, solange Mochipo kritisch ist (Kern)
	const critical = !paused && state?.health === "critical";
	const blocked = !state || Boolean(state.death) || critical;
	const hint =
		days !== null
			? t("settings.vacation.left", { count: days })
			: critical
				? t("settings.vacation.critical")
				: t("settings.vacation.hint", {
						days: BALANCE.vacation.maxMinutes / DAY,
					});
	return (
		<Row
			tone="cyan"
			icon={<IconSuitcase />}
			label={t("settings.vacation.label")}
			hint={hint}
			disabled={blocked}
			control={
				<Switch
					on={paused}
					label={t("settings.vacation.label")}
					disabled={blocked}
					onChange={(next) => {
						game.session.write({
							kind: next ? "vacation-start" : "vacation-end",
						});
						game.director.sync();
					}}
				/>
			}
		/>
	);
}

/** Auf den Home-Bildschirm: der Dialog des Systems, oder auf dem iPhone der Weg über „Teilen“. */
function Install(props: { way: "prompt" | "ios" }) {
	if (props.way === "prompt")
		return (
			<Row
				tone="mint"
				icon={<IconInstall />}
				label={t("settings.install.label")}
				hint={t("settings.install.hint")}
				control={
					<button
						type="button"
						class="setting-action"
						onClick={() => void install().catch(console.error)}
					>
						{t("settings.install.action")}
					</button>
				}
			/>
		);
	return (
		<Row
			tone="mint"
			icon={<IconInstall />}
			label={t("settings.install.label")}
			below={
				<p class="install-steps">
					<span class="visually-hidden">{t("settings.install.ios")}</span>
					<span class="install-step" aria-hidden="true">
						<IconShare />
					</span>
					<span class="install-arrow" aria-hidden="true" />
					<span class="install-step" aria-hidden="true">
						<IconAddHome />
					</span>
				</p>
			}
		/>
	);
}

/** Info und Datenschutz: der einzige längere Text des Spiels. */
function About(props: { onBack: () => void }) {
	return (
		<div class="about">
			<p class="about-lead">{t("settings.about.game")}</p>
			<p>{t("settings.about.device")}</p>
			<p>{t("settings.about.tracking")}</p>
			<p>{t("settings.about.host")}</p>
			<p>{t("settings.about.offline")}</p>
			<p>{t("settings.about.rights")}</p>
			<p class="about-contact">{t("settings.about.contact")}</p>
			<button type="button" class="pill" onClick={props.onBack}>
				{t("settings.back")}
			</button>
		</div>
	);
}
