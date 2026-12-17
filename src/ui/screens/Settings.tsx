import { useState } from "preact/hooks";
import { t } from "../../i18n";
import type { Game } from "../game/game";
import {
	IconAddHome,
	IconInfo,
	IconInstall,
	IconMute,
	IconShare,
	IconSound,
	IconSuitcase,
} from "../icons";
import { install, installWay } from "../install";
import type { ScreenProps } from "../nav";
import { ScreenFrame } from "./ScreenFrame";

/**
 * Einstellungen (M2.10): Ton und Vibration, Urlaubs-Modus, Info und Datenschutz; seit M2.9
 * die Installation. Symbole statt Text (Philipp, 2026-12-17, T4 und Y); die Wörter sind für
 * Vorlesehilfen. Export und Import folgen mit M2.13.
 */
export function Settings({ nav, game }: ScreenProps & { game: Game }) {
	const [about, setAbout] = useState(false);
	const way = installWay();
	if (about)
		return (
			<ScreenFrame id="settings" nav={nav} title={t("settings.about.title")}>
				<About onBack={() => setAbout(false)} />
			</ScreenFrame>
		);
	const state = game.session.state.value;
	const on = game.soundOn.value;
	const paused = Boolean(state?.vacation);
	// Die Pause geht nicht nach dem Abschied und nicht, solange Mochipo kritisch ist (Kern)
	const blocked =
		!state || Boolean(state.death) || (!paused && state.health === "critical");
	return (
		<ScreenFrame id="settings" nav={nav}>
			<div class="settings-row">
				<button
					type="button"
					class="setting setting-sound"
					aria-label={t("settings.sound")}
					aria-pressed={on}
					onClick={() => game.setSoundOn(!on)}
				>
					{on ? <IconSound /> : <IconMute />}
				</button>
				<button
					type="button"
					class="setting"
					aria-label={
						state?.health === "critical" && !paused
							? t("settings.vacation.critical")
							: t("settings.vacation.label")
					}
					aria-pressed={paused}
					disabled={blocked}
					onClick={() => {
						game.session.write({
							kind: paused ? "vacation-end" : "vacation-start",
						});
						game.director.sync();
					}}
				>
					<IconSuitcase />
				</button>
				<button
					type="button"
					class="setting"
					aria-label={t("settings.info")}
					onClick={() => setAbout(true)}
				>
					<IconInfo />
				</button>
			</div>
			{way === "none" ? undefined : <Install way={way} />}
		</ScreenFrame>
	);
}

/** Info und Datenschutz (M2.10, Y4): der einzige längere Text des Spiels. */
function About(props: { onBack: () => void }) {
	return (
		<div class="about">
			<p>{t("settings.about.game")}</p>
			<p>{t("settings.about.device")}</p>
			<p>{t("settings.about.tracking")}</p>
			<p>{t("settings.about.host")}</p>
			<p>{t("settings.about.offline")}</p>
			<p>{t("settings.about.contact")}</p>
			<button type="button" class="pill" onClick={props.onBack}>
				{t("settings.back")}
			</button>
		</div>
	);
}

/** Auf den Home-Bildschirm: der Dialog des Systems, oder auf dem iPhone der Weg über „Teilen“. */
function Install(props: { way: "prompt" | "ios" }) {
	if (props.way === "prompt")
		return (
			<button
				type="button"
				class="pill install"
				onClick={() => void install().catch(console.error)}
			>
				<IconInstall />
				{t("settings.install.label")}
			</button>
		);
	return (
		<p class="install install-steps">
			<span class="visually-hidden">{t("settings.install.ios")}</span>
			<span class="install-step" aria-hidden="true">
				<IconShare />
			</span>
			<span class="install-arrow" aria-hidden="true" />
			<span class="install-step" aria-hidden="true">
				<IconAddHome />
			</span>
		</p>
	);
}
