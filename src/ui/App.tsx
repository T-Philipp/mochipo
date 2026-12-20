import { useEffect, useRef } from "preact/hooks";
import { t } from "../i18n";
import { backdropFor } from "../scene/expression";
import { Scene } from "../scene/Scene";
import { requestPersistence } from "../store/persist";
import { washSpot } from "./game/bath";
import type { Game } from "./game/game";
import { PLACES } from "./game/places";
import { ROOT, SCREENS, type ScreenProps } from "./nav";
import { checkForUpdate, keepFigures, whenHidden } from "./offline";
import { VIEWS } from "./screens";
import { Home } from "./screens/Home";

/** So lange muss eine Figur stehen, bis die anderen aus dem Speicher fliegen (M2.9, Platzhalter). */
const KEEP_AFTER_MS = 10_000;

/**
 * App-Shell (M2.1): Die Szene (`src/scene/`, M2.3) füllt die ganze Fläche, auf dem Handy
 * wie auf dem Desktop. Darüber liegt der Hauptbildschirm mit der Bedienung in einer
 * mittleren Spalte (docs/design.md, „Layout auf dem Desktop und im Querformat“). Die Szene
 * bleibt unter jedem Screen stehen: Ein Wechsel lädt nichts nach.
 *
 * Ein Screen mit der Darstellung `full` tritt an die Stelle des Hauptbildschirms und füllt
 * die ganze Fläche; ein `overlay` legt sich als Karte darüber und macht ihn unbedienbar,
 * ein `popover` klappt als schmale Karte auf und lässt ihn bedienbar (`SCREENS` in nav.ts).
 * Alle sichtbaren Texte kommen über t() aus src/i18n.
 *
 * Seit M2.4 läuft das Spiel (`game/`): Die Szene zeigt Mochipo am Ort, an dem man gerade
 * ist, hell oder dunkel je nach Licht. Seit M2.10 mit Ton, sobald der Browser ihn nach der
 * ersten Berührung zulässt; Lautstärke in den Einstellungen.
 */
export function App({ nav, game }: ScreenProps & { game: Game }) {
	const id = nav.screen.value;
	const atHome = id === ROOT;
	const View = id === "home" ? undefined : VIEWS[id];
	const shell = useRef<HTMLElement>(null);
	const loaded = useRef(false);
	/** Der Knopf, der den offenen Screen geöffnet hat. */
	const opener = useRef<HTMLElement | undefined>(undefined);
	const lastUsed = useRef<HTMLElement | undefined>(undefined);
	const { session, director } = game;
	const state = session.state.value;

	// Nach jedem Wechsel landen Vorlesehilfen und Tastatur auf der Überschrift des neuen
	// Screens – auch auf dem Weg zurück zum Hauptbildschirm, aber nicht beim Laden der Seite.
	// Unter einem Overlay steht der Hauptbildschirm im Dokument davor: Es gilt die letzte Überschrift
	// Zurück auf dem Hauptbildschirm landet der Fokus wieder auf dem Knopf, der den Screen geöffnet
	// hat (M4.2). Gemerkt wird der zuletzt benutzte Knopf: Ein Overlay macht den Hauptbildschirm
	// unbedienbar, und der Browser nimmt dem Knopf den Fokus, bevor hier jemand nachsehen kann
	useEffect(() => {
		const root = shell.current;
		if (!root) return;
		const remember = (event: Event) => {
			const target = event.target;
			lastUsed.current =
				target instanceof Element
					? (target.closest<HTMLElement>("button") ?? undefined)
					: undefined;
		};
		root.addEventListener("focusin", remember);
		root.addEventListener("pointerdown", remember);
		// Manche Hilfen lösen nur `click` aus, ohne Fokus und ohne Zeiger
		root.addEventListener("click", remember, true);
		return () => {
			root.removeEventListener("focusin", remember);
			root.removeEventListener("pointerdown", remember);
			root.removeEventListener("click", remember, true);
		};
	}, []);
	useEffect(() => {
		if (loaded.current) {
			const from = opener.current;
			if (id === ROOT && from?.isConnected) from.focus();
			else {
				// Auch beim Wechsel von einem Screen zum nächsten (Status offen, dann das Album)
				if (id !== ROOT) opener.current = lastUsed.current;
				const headings = shell.current?.querySelectorAll("h1");
				headings?.[headings.length - 1]?.focus();
			}
		}
		loaded.current = true;
	}, [id]);

	// Das Spiel rechnet regelmäßig bis jetzt; wer hinsieht, hat ein Quengeln gesehen
	useEffect(() => {
		// `arriving`: Der Spieler kommt gerade (Laden, Rückkehr). Wer wieder hinsieht, wird nach einer
		// Pause begrüßt (M2.8) – die Regie plant das, bevor die Stimmung wechselt, damit sie weiß, ob
		// deren Laut der Begrüßung Platz machen soll (M4.1, CP2 b)
		const update = (arriving = false) => {
			const visible = document.visibilityState === "visible";
			session.refresh(visible);
			if (arriving && visible) director.greet();
			director.sync();
		};
		// Wer wegsieht, bekommt eine wartende neue Version, sobald der Stand gespeichert ist (M2.9, T2)
		const onVisibility = () => {
			update(true);
			if (document.visibilityState === "hidden")
				void session.leave().then(whenHidden);
			else checkForUpdate();
		};
		const onLeave = () => void session.leave();
		// Wieder online: Ein Moment, dessen Bild fehlte, spielt jetzt (M2.9, T3 a)
		const onOnline = () => director.retry();
		void session.ready.then(() => update(true));
		const timer = window.setInterval(() => update(), game.refreshMs);
		document.addEventListener("visibilitychange", onVisibility);
		window.addEventListener("pagehide", onLeave);
		window.addEventListener("online", onOnline);
		// Der Browser lässt Ton erst nach einer Berührung zu (M2.10) – oder nach einem Tastendruck:
		// Wer nur die Tastatur nutzt, bliebe sonst ohne Ton (M4.2)
		const unlock = () => game.sound.unlock();
		window.addEventListener("pointerdown", unlock);
		window.addEventListener("keydown", unlock);
		return () => {
			window.clearInterval(timer);
			document.removeEventListener("visibilitychange", onVisibility);
			window.removeEventListener("pagehide", onLeave);
			window.removeEventListener("online", onOnline);
			window.removeEventListener("pointerdown", unlock);
			window.removeEventListener("keydown", unlock);
			director.stop();
		};
	}, []);

	// Steht eine Figur eine Weile, braucht niemand mehr die anderen (M2.9, T3)
	const figure = director.look.value?.figure;
	// Der Browser soll den Spielstand nicht von sich aus löschen (M2.2). Gefragt wird erst,
	// wenn ein Mochipo geschlüpft ist: Firefox fragt mit einem eigenen Fenster (W6)
	const asked = useRef(false);
	useEffect(() => {
		if (asked.current || !figure || figure === "egg") return;
		asked.current = true;
		void requestPersistence();
	}, [figure]);
	useEffect(() => {
		if (!figure) return;
		// Nicht, solange ein Moment ansteht oder läuft: Dann lädt gerade die nächste Figur
		const timer = window.setTimeout(() => {
			if (!director.settled()) return;
			keepFigures([figure]);
			// Ebenso im Grafikspeicher (M3.21, CM2): nur die gezeigte Figur bleibt
			game.stage.value?.keepFigures([figure]);
		}, KEEP_AFTER_MS);
		return () => window.clearTimeout(timer);
	}, [figure]);

	const setting = PLACES[game.place.value].setting;
	return (
		<main class="shell" data-screen={id} ref={shell}>
			<Scene
				backdrop={backdropFor(
					// Während eines großen Moments bleibt das Licht an (M3.19)
					!state || director.staged.value ? { lightOn: true } : state,
					setting,
				)}
				look={director.look.value}
				// Für Vorlesehilfen: wo Mochipo gerade ist, und ob es dunkel ist (M4.2)
				label={
					state && !state.lightOn && !director.staged.value
						? t("scene.dark", { place: t(`scene.place.${game.place.value}`) })
						: t(`scene.place.${game.place.value}`)
				}
				dimmed={director.dimmed.value}
				sound={game.sound}
				onStage={(stage) => {
					game.stage.value = stage;
					director.setStage(stage);
				}}
				onPet={(zone) => director.stroke(zone)}
				onSpot={(at) => washSpot(game, at)}
				onPropHit={(name) => (game.propHit.value = { name, at: Date.now() })}
				onPetal={(name, caught) => {
					for (const listener of game.petalListeners) listener(name, caught);
				}}
			/>
			{(atHome || SCREENS[id].look !== "full") && (
				<Home nav={nav} game={game} inert={SCREENS[id].look === "overlay"} />
			)}
			{View && <View key={id} nav={nav} game={game} />}
		</main>
	);
}
