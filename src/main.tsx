import { effect } from "@preact/signals";
import { render } from "preact";
import { locale, t } from "./i18n";
import { App } from "./ui/App";
import "./ui/app.css";

effect(() => {
	document.documentElement.lang = locale.value;
	document.title = t("app.name");
});

const root = document.getElementById("app");
if (root) {
	render(<App />, root);
}
