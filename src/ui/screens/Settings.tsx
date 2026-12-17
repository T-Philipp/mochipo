import { t } from "../../i18n";
import { IconAddHome, IconInstall, IconShare } from "../icons";
import { install, installWay } from "../install";
import type { ScreenProps } from "../nav";
import { ScreenFrame } from "./ScreenFrame";

/**
 * Einstellungen: Ton, Info-Seite, Urlaubs-Modus (M2.10), Export und Import (M2.13). Seit
 * M2.9 die Installation, freiwillig und fast ohne Text (Philipp, 2026-12-17, T4).
 */
export function Settings({ nav }: ScreenProps) {
	const way = installWay();
	return (
		<ScreenFrame id="settings" nav={nav}>
			{way === "none" ? undefined : <Install way={way} />}
		</ScreenFrame>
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
