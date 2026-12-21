import { effect } from "@preact/signals";
import { render } from "preact";
import { locale, t } from "./i18n";
import { App } from "./ui/App";
import { fitEdges } from "./ui/edges";
import { createGame } from "./ui/game/game";
import { listenForInstall } from "./ui/install";
import { createNav } from "./ui/nav";
import { registerWorker } from "./ui/offline";
import "./ui/app.css";

effect(() => {
	document.documentElement.lang = locale.value;
	document.title = t("app.name");
});

fitEdges();

// Offline und installierbar: Das Angebot zum Installieren kommt früh, darum gleich zuhören
registerWorker();
listenForInstall();

const root = document.getElementById("app");
if (root) {
	// `/?zeitraffer`: schnelle Uhr und eigene Datenbank zum Ausprobieren
	const timelapse = new URLSearchParams(location.search).has("zeitraffer");
	render(<App nav={createNav()} game={createGame({ timelapse })} />, root);
}
