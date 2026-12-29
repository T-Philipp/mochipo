import { useEffect, useRef } from "preact/hooks";
import { timeOf } from "../core/time";
import { t } from "../i18n";
import { backdropFor } from "../scene/expression";
import { Scene } from "../scene/Scene";
import { skyAt } from "../scene/sky";
import { requestPersistence } from "../store/persist";
import { washSpot } from "./game/bath";
import { PLACES } from "./game/places";
import { ROOT, SCREENS, type ScreenProps } from "./nav";
import {
	checkForUpdate,
	keepFigures,
	reloadOnlyIf,
	whenHidden,
} from "./offline";
import { VIEWS } from "./screens";
import { Home } from "./screens/Home";

/** So lange muss eine Figur stehen, bis die anderen aus dem Speicher fliegen (ms, Platzhalter). */
const KEEP_AFTER_MS = 10_000;

/**
 * App-Shell: Die Szene (`src/scene/`) füllt die ganze Fläche, auf dem Handy wie auf dem
 * Desktop, und zeigt Mochipo am Ort, an dem man gerade ist, hell oder dunkel je nach Licht.
 * Darüber liegt der Hauptbildschirm mit der Bedienung in einer mittleren Spalte
 * (docs/design.md, „Layout: Handy, Desktop, Querformat“). Die Szene bleibt unter jedem
 * Screen stehen: Ein Wechsel lädt nichts nach.
 *
 * Jeder andere Screen liegt über dem Hauptbildschirm: Ein `overlay` legt sich als Karte
 * darüber und macht ihn unbedienbar, ein `popover` klappt als schmale Karte auf und lässt
 * ihn bedienbar (`SCREENS` in nav.ts). Ton gibt es, sobald der Browser ihn nach der ersten
 * Berührung zulässt. Alle sichtbaren Texte kommen über t() aus src/i18n.
 */
export function App({ nav, game }: ScreenProps) {
	const id = nav.screen.value;
	const View = id === ROOT ? undefined : VIEWS[id];
	const shell = useRef<HTMLElement>(null);
	const loaded = useRef(false);
	/** Der Knopf, der den offenen Screen geöffnet hat. */
	const opener = useRef<HTMLElement | undefined>(undefined);
	const lastUsed = useRef<HTMLElement | undefined>(undefined);
	const { session, director } = game;
	const state = session.state.value;

	// Merkt den zuletzt benutzten Knopf: Öffnet er einen Screen, kehrt der Fokus beim Schließen
	// dorthin zurück. Erst beim Wechsel nachzusehen, ginge nicht: Ein Overlay macht den
	// Hauptbildschirm unbedienbar, und der Browser nimmt dem Knopf dabei den Fokus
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
	// Nach jedem Wechsel, aber nicht beim Laden der Seite: Zurück auf dem Hauptbildschirm landet
	// der Fokus wieder auf dem Knopf, der den Screen geöffnet hat; sonst landen Vorlesehilfen und
	// Tastatur auf der Überschrift des neuen Screens. Unter einem Screen steht der
	// Hauptbildschirm im Dokument davor: Es gilt die letzte Überschrift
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
		// Pause begrüßt. Die Regie plant das, bevor die Stimmung wechselt, damit sie weiß, ob
		// deren Laut der Begrüßung Platz machen soll
		const update = (arriving = false) => {
			const visible = document.visibilityState === "visible";
			session.refresh(visible);
			if (arriving && visible) director.greet();
			director.sync();
		};
		// Wer wegsieht, bekommt eine wartende neue Version, sobald der Stand gespeichert ist
		reloadOnlyIf(session.mayReload);
		const onVisibility = () => {
			// War der Speicher nicht erreichbar, ist die Rückkehr ein guter Moment für einen neuen Versuch
			if (document.visibilityState === "visible") session.tryAgain();
			update(true);
			if (document.visibilityState === "hidden")
				void session.leave().then(whenHidden);
			else checkForUpdate();
		};
		const onLeave = () => void session.leave();
		// Wieder online: Ein Moment, dessen Bild fehlte, spielt jetzt
		const onOnline = () => director.retry();
		void session.ready.then(() => update(true));
		const timer = window.setInterval(() => update(), game.refreshMs);
		document.addEventListener("visibilitychange", onVisibility);
		window.addEventListener("pagehide", onLeave);
		window.addEventListener("online", onOnline);
		// Der Browser lässt Ton erst nach einer Berührung zu oder nach einem Tastendruck: Wer nur
		// die Tastatur nutzt, bliebe sonst ohne Ton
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

	// Steht eine Figur eine Weile, braucht niemand mehr die anderen
	const figure = director.look.value?.figure;
	// Der Browser soll den Spielstand nicht von sich aus löschen. Gefragt wird erst, wenn ein
	// Mochipo geschlüpft ist: Firefox fragt mit einem eigenen Fenster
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
			// Ebenso im Grafikspeicher: nur die gezeigte Figur bleibt
			game.stage.value?.keepFigures([figure]);
		}, KEEP_AFTER_MS);
		return () => window.clearTimeout(timer);
	}, [figure]);

	const setting = PLACES[game.place.value].setting;
	return (
		<main class="shell" ref={shell}>
			<Scene
				backdrop={backdropFor(
					// Während eines großen Moments bleibt das Licht an
					!state || director.staged.value ? { lightOn: true } : state,
					setting,
					state && game.session.pet.value
						? skyAt(
								timeOf(state, game.session.pet.value),
								new Date().getMonth(),
							)
						: "day",
				)}
				look={director.look.value}
				// Für Vorlesehilfen: wo Mochipo gerade ist, und ob es dunkel ist
				label={
					state && !state.lightOn && !director.staged.value
						? t("scene.dark", { place: t(`scene.place.${game.place.value}`) })
						: t(`scene.place.${game.place.value}`)
				}
				dimmed={director.dimmed.value}
				sound={game.sound}
				// Ohne WebGL 2 oder ohne Bild bleibt die Szene leer; wenigstens die Konsole sagt es
				onError={console.error}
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
			<Home
				nav={nav}
				game={game}
				inert={id !== ROOT && SCREENS[id].look === "overlay"}
			/>
			{View && <View key={id} nav={nav} game={game} />}
		</main>
	);
}
