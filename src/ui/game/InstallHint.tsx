/**
 * Einmaliger Hinweis aufs Installieren (Philipp, 2026-12-20, CO): eine Karte unten auf dem
 * Hauptbildschirm, daneben immer „im Browser spielen“. Auf iPhone und iPad, solange das Ei
 * daliegt (Safari löscht im Tab nach sieben Tagen ohne Besuch), auf Android, sobald der
 * Browser seinen Dialog anbietet (dort ist die App das angenehmste Spielen). Wer geantwortet
 * hat, sieht die Karte nie wieder; dauerhaft steht die Installation nur in den Einstellungen.
 * Wer den Hinweis bekommt und was aus einer offenen Karte wird, regeln `hintFor` und `fateOf`
 * in `../install.ts`.
 */
import { useEffect, useRef, useState } from "preact/hooks";
import { t } from "../../i18n";
import { IconAddHome, IconShare } from "../icons";
import { fateOf, type InstallHint, install, installHint } from "../install";
import type { Game } from "./game";

/** So oft wird nachgesehen, ob gerade Ruhe ist (ms, Platzhalter). */
const CALM_CHECK_MS = 1000;
/**
 * So oft hintereinander muss Ruhe sein, bevor die Karte kommt (Platzhalter): Sie soll weder
 * vor der Begrüßung aufgehen, die eine halbe Sekunde nach dem Hinsehen beginnt, noch mitten
 * in eine Reaktion.
 */
const CALM_CHECKS = 3;
/** So lange nach dem Erscheinen zählt ein Tipp noch nicht (ms): Wer gerade eine Blase antippen wollte, antwortet sonst aus Versehen für immer. */
const ARM_MS = 700;

export interface InstallHinting {
	/** Die Karte, die gerade zu sehen ist. */
	readonly way: InstallHint;
	/** Es gibt schon ein Album: Auf dem iPhone bleibt es im Browser zurück. */
	readonly album: boolean;
	/** „Installieren“: der Dialog des Systems. */
	accept(): void;
	/** „Im Browser spielen“. */
	close(): void;
	/** Zeigt eine der Karten zum Ansehen (Zeitraffer): ohne Dialog und ohne Merker. */
	show(way: "prompt" | "ios"): void;
}

interface Open {
	readonly way: InstallHint;
	/** Nur vorgeführt (Zeitraffer). */
	readonly demo: boolean;
	/** Seit wann sie steht (`performance.now()`). */
	readonly since: number;
}

const CLOSED: Open = { way: undefined, demo: false, since: 0 };

/**
 * Zeigt die Karte einmal, und nur in einem ruhigen Augenblick: `calm` sagt, ob der
 * Hauptbildschirm frei ist (Zimmer, kein Screen darüber, kein Spiel, Mochipo lebt). Dazu
 * muss die Bühne stehen, kein Moment laufen und Mochipo nicht gerade reagieren, und das ein
 * paar Sekunden lang. Steht die Karte, tritt sie zurück, solange die Ruhe fehlt (Ortswechsel,
 * Spiel, großer Moment), und bleibt sonst bis zur Antwort.
 */
export function useInstallHint(game: Game, calm: boolean): InstallHinting {
	const { session, director } = game;
	/** Schon beantwortet? Unbekannt, bis die Einstellungen geladen sind. */
	const [hinted, setHinted] = useState<boolean | undefined>(undefined);
	const [open, setOpen] = useState<Open>(CLOSED);
	const [album, setAlbum] = useState(false);
	/** Ob gerade ein Moment läuft: Das sagt die Regie nur auf Nachfrage. */
	const [settled, setSettled] = useState(true);
	useEffect(() => {
		let alive = true;
		void session.settings().then((settings) => {
			if (alive) setHinted(settings.installHinted);
		});
		return () => {
			alive = false;
		};
	}, [session]);

	// Ohne Speicher ließe sich „einmal“ nicht merken; im Zeitraffer wird nur vorgeführt
	const asking =
		hinted === false && !game.timelapse && session.phase.value === "ready";
	const fitting = asking
		? installHint(director.look.value?.figure === "egg")
		: undefined;
	const wanted = open.way === undefined ? fitting : undefined;
	const quiet = useRef(calm);
	quiet.current = calm;
	const still = () =>
		quiet.current &&
		game.stage.value !== undefined &&
		director.settled() &&
		director.idle();

	// Warten auf Ruhe, dann geht die Karte auf
	useEffect(() => {
		if (!wanted) return;
		let calmChecks = 0;
		const timer = window.setInterval(() => {
			calmChecks = still() ? calmChecks + 1 : 0;
			if (calmChecks < CALM_CHECKS) return;
			setSettled(true);
			setOpen({ way: wanted, demo: false, since: performance.now() });
		}, CALM_CHECK_MS);
		return () => window.clearInterval(timer);
	}, [wanted]);

	// Das Album erst lesen, wenn die Karte aufgeht: Ein Gefährte entsteht mit dem neuen Ei
	useEffect(() => {
		if (open.way !== "ios" || open.demo) return;
		let alive = true;
		void session
			.memories()
			.then((memories) => {
				if (alive) setAlbum(memories.companions.length > 0);
			})
			.catch(console.error);
		return () => {
			alive = false;
		};
	}, [open, session]);

	// Solange die Karte steht: Läuft ein Moment, tritt sie zurück
	useEffect(() => {
		if (open.way === undefined) return;
		const timer = window.setInterval(
			() => setSettled(director.settled()),
			CALM_CHECK_MS,
		);
		return () => window.clearInterval(timer);
	}, [open, director]);

	const answered = () => {
		if (!open.demo) {
			setHinted(true);
			game.setSettings({ installHinted: true });
		}
		setOpen(CLOSED);
	};
	// Passt die offene Karte nicht mehr (Dialog anderswo benutzt, App installiert, Ei geschlüpft), geht sie
	const fate = open.demo ? "stays" : fateOf(open.way, fitting);
	useEffect(() => {
		if (fate === "answered") answered();
		else if (fate === "later") setOpen(CLOSED);
	}, [fate]);

	/** Ein Tipp gleich nach dem Erscheinen gilt nicht. */
	const armed = () => performance.now() - open.since >= ARM_MS;
	return {
		way: calm && settled && fate === "stays" ? open.way : undefined,
		album: album && !open.demo,
		accept() {
			if (!armed()) return;
			if (!open.demo) void install().catch(console.error);
			answered();
		},
		close() {
			if (armed()) answered();
		},
		show: (way) => {
			setSettled(true);
			setOpen({ way, demo: true, since: performance.now() });
		},
	};
}

/** Die Karte: Grund, auf dem iPhone der Weg über „Teilen“, darunter die Antwort. */
export function InstallCard(props: { hint: InstallHinting }) {
	const { hint } = props;
	if (!hint.way) return null;
	const ios = hint.way === "ios";
	return (
		<div
			class="card farewell install-hint"
			role="dialog"
			aria-labelledby="install-hint-title"
		>
			<h2 id="install-hint-title">
				{ios ? t("home.install.ios.title") : t("home.install.android.title")}
			</h2>
			<p>{ios ? t("home.install.ios.text") : t("home.install.android.text")}</p>
			{ios && (
				<>
					{/* biome-ignore lint/a11y/noRedundantRoles: Ohne Aufzählungszeichen verschweigt VoiceOver sonst die Liste */}
					<ol class="install-way" role="list">
						<li>
							<span class="install-step" aria-hidden="true">
								<IconShare />
							</span>
							{t("home.install.ios.share")}
						</li>
						<li>
							<span class="install-arrow" aria-hidden="true" />
							<span class="install-step" aria-hidden="true">
								<IconAddHome />
							</span>
							{t("home.install.ios.add")}
						</li>
					</ol>
					{hint.album && (
						<p class="install-note">{t("home.install.ios.fresh")}</p>
					)}
				</>
			)}
			<div class="card-actions">
				{!ios && (
					<button type="button" class="pill pill-strong" onClick={hint.accept}>
						{t("settings.install.action")}
					</button>
				)}
				<button type="button" class="pill" onClick={hint.close}>
					{t("home.install.browser")}
				</button>
			</div>
		</div>
	);
}
