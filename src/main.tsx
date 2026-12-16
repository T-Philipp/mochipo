import { effect } from "@preact/signals";
import { render } from "preact";
import { locale, t } from "./i18n";
import { requestPersistence } from "./store/persist";
import { App } from "./ui/App";
import { createNav } from "./ui/nav";
import "./ui/app.css";

effect(() => {
	document.documentElement.lang = locale.value;
	document.title = t("app.name");
});

const root = document.getElementById("app");
if (root) {
	if (new URLSearchParams(location.search).has("durchstich")) {
		// Grafik-Durchstich (M0.8): eigener Baustein, wird nur bei Bedarf geladen
		import("./spike/Spike").then((module) => {
			render(<module.Spike />, root);
		});
	} else {
		render(<App nav={createNav()} />, root);
		// Der Browser soll den Spielstand nicht von sich aus löschen (M2.2)
		void requestPersistence();
	}
}
