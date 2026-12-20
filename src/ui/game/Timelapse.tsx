import { useEffect, useState } from "preact/hooks";
import { fmt, t } from "../../i18n";
import type { DemoMoment } from "./director";
import { type Game, TIMELAPSE_SPEEDS } from "./game";

/** So lange gilt die Rückfrage „Wirklich neu?“ (ms). */
const RESTART_SURE_MS = 4000;

/** Momente zum Vorführen. */
const DEMOS: readonly DemoMoment[] = [
	"hatch",
	"evolve",
	"mature",
	"age",
	"farewell",
];

/**
 * Leiste des Zeitraffers, nur unter `/?zeitraffer`: Spieluhr, Geschwindigkeit und die Momente
 * zum Vorführen, dazu die Karten des Hinweises aufs Installieren zum Ansehen. Die Spieluhr
 * läuft dem echten Tag voraus; ohne sie weiß man nicht, warum Mochipo am Vormittag schläft.
 * Sie hat ihren eigenen Takt: Der Bildschirm zeichnet sich sonst nur neu, wenn sich im Spiel
 * etwas ändert, und die Uhr stünde dazwischen. „Neu beginnen“ fragt einmal nach.
 */
export function Timelapse(props: {
	game: Game;
	timelapse: NonNullable<Game["timelapse"]>;
	onHint: (way: "prompt" | "ios") => void;
}) {
	const { game, timelapse } = props;
	const [, setTick] = useState(0);
	const [sure, setSure] = useState(false);
	useEffect(() => {
		const timer = window.setInterval(
			() => setTick((tick) => tick + 1),
			game.refreshMs,
		);
		return () => window.clearInterval(timer);
	}, [game.refreshMs]);
	// Die Rückfrage verfällt, wenn nicht gleich bestätigt wird
	useEffect(() => {
		if (!sure) return;
		const timer = window.setTimeout(() => setSure(false), RESTART_SURE_MS);
		return () => window.clearTimeout(timer);
	}, [sure]);
	const time = fmt.date(timelapse.now(), {
		weekday: "short",
		day: "numeric",
		month: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
	return (
		<fieldset class="timelapse" aria-label={t("home.timelapse.label")}>
			<span class="timelapse-clock">
				<span class="visually-hidden">{t("home.timelapse.clock")} </span>
				{time}
			</span>
			{TIMELAPSE_SPEEDS.map((speed) => (
				<button
					key={speed}
					type="button"
					class="chip"
					aria-pressed={timelapse.speed.value === speed}
					onClick={() => timelapse.setSpeed(speed)}
				>
					{t("home.timelapse.speed", { speed })}
				</button>
			))}
			<button
				type="button"
				class="chip"
				aria-pressed={sure}
				onClick={() => (sure ? timelapse.restart() : setSure(true))}
			>
				{t(sure ? "home.timelapse.restartSure" : "home.timelapse.restart")}
			</button>
			<details>
				<summary>{t("home.timelapse.moments")}</summary>
				{DEMOS.map((moment) => (
					<button
						key={moment}
						type="button"
						class="chip"
						onClick={() => game.director.demo(moment)}
					>
						{t(`home.timelapse.${moment}`)}
					</button>
				))}
				<button type="button" class="chip" onClick={() => props.onHint("ios")}>
					{t("home.timelapse.hintIos")}
				</button>
				<button
					type="button"
					class="chip"
					onClick={() => props.onHint("prompt")}
				>
					{t("home.timelapse.hintAndroid")}
				</button>
			</details>
		</fieldset>
	);
}
