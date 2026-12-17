import { effect } from "@preact/signals";
import { render } from "preact";
import { locale, t } from "./i18n";
import { requestPersistence } from "./store/persist";
import { App } from "./ui/App";
import { createGame } from "./ui/game/game";
import { listenForInstall } from "./ui/install";
import { createNav } from "./ui/nav";
import { registerWorker } from "./ui/offline";
import "./ui/app.css";

effect(() => {
	document.documentElement.lang = locale.value;
	document.title = t("app.name");
});

// Offline und installierbar (M2.9)
registerWorker();
listenForInstall();

const root = document.getElementById("app");
if (root) {
	if (new URLSearchParams(location.search).has("durchstich")) {
		// Grafik-Durchstich (M0.8): eigener Baustein, wird nur bei Bedarf geladen
		import("./spike/Spike").then((module) => {
			render(<module.Spike />, root);
		});
	} else {
		// `/?zeitraffer`: schnelle Uhr und eigene Datenbank zum Ausprobieren (M2.4)
		const game = createGame({
			timelapse: new URLSearchParams(location.search).has("zeitraffer"),
		});
		render(<App nav={createNav()} game={game} />, root);
		// Der Browser soll den Spielstand nicht von sich aus löschen (M2.2)
		void requestPersistence();
	}
}
