import { useRef } from "preact/hooks";
import type { Level, Pet, PetState } from "../../core/types";
import { t } from "../../i18n";
import { IconClean, IconFood, IconLight, IconPlay, IconSleep } from "../icons";
import {
	callsOf,
	levelOf,
	NEEDS,
	type Need,
	type PlaceName,
	placeOf,
} from "./places";

const NEED_ICONS = {
	hunger: IconFood,
	mood: IconPlay,
	clean: IconClean,
	sleep: IconSleep,
} as const;

/** Bedürfnis-Blase: zeigt den Füllstand und führt an den passenden Ort. */
function NeedBubble(props: {
	need: Need;
	level: Level;
	/** Die Blase ruft: Hier ist etwas zu tun. */
	calls: boolean;
	/** Nur Schlaf: Mochipo schläft bei Licht, ein kleines Zeichen sagt es. */
	lightStillOn: boolean;
	here: boolean;
	/** Mochipo schläft oder ruht: Die Blase ist gedämpft und führt nirgendwohin. */
	resting: boolean;
	/** Die Blase hüpft einmal als Fingerzeig: eben geschlüpft oder nach der Begrüßung. */
	hint: boolean;
	onPress: () => void;
}) {
	const Icon = NEED_ICONS[props.need];
	// Zählt die Wechsel des Pegels: Mit jedem entsteht die Flüssigkeit neu und schwappt einmal
	const changes = useRef({ level: props.level, count: 0 });
	if (changes.current.level !== props.level)
		changes.current = {
			level: props.level,
			count: changes.current.count + 1,
		};
	const { count } = changes.current;
	const fill = t(`home.level.${props.need}`, { level: props.level });
	const level = props.lightStillOn
		? t("home.levelNote", { level: fill, note: t("home.lightStillOn") })
		: fill;
	return (
		<button
			type="button"
			class="need"
			data-kind={props.need}
			data-low={!props.resting && props.calls}
			data-hint={props.hint || undefined}
			aria-disabled={props.resting || undefined}
			aria-current={props.here ? "location" : undefined}
			style={`--level:${props.level / 4}`}
			aria-label={t(`home.need.${props.need}`)}
			aria-description={
				props.resting
					? t("home.levelNote", { level, note: t("home.asleep") })
					: level
			}
			onClick={() => {
				if (!props.resting) props.onPress();
			}}
		>
			<span
				class="need-liquid"
				key={count}
				data-slosh={count > 0 || undefined}
			/>
			<Icon />
			{props.lightStillOn && (
				<span class="need-badge">
					<IconLight />
				</span>
			)}
		</button>
	);
}

/** Die Leiste der vier Blasen unten auf dem Hauptbildschirm. */
export function Needs(props: {
	state: PetState;
	pet: Pick<Pet, "createdAt">;
	here: PlaceName;
	/** Eben geschlüpft: Die Hunger-Blase gibt den Fingerzeig. */
	justHatched: boolean;
	/** Nach der Begrüßung: die Blase dessen, was Mochipo braucht. */
	greetingHint: Need | undefined;
	onPress: (need: Need) => void;
}) {
	const { state, pet, here } = props;
	return (
		<nav class="needs" aria-label={t("home.needs")}>
			{NEEDS.map((need) => (
				<NeedBubble
					key={need}
					need={need}
					level={levelOf(need, state, pet)}
					calls={callsOf(need, state, pet)}
					lightStillOn={need === "sleep" && state.asleep && state.lightOn}
					here={placeOf(need, state) === here}
					resting={
						Boolean(state.vacation) || (state.asleep && need !== "sleep")
					}
					hint={
						(props.justHatched && need === "hunger") ||
						need === props.greetingHint
					}
					onPress={() => props.onPress(need)}
				/>
			))}
		</nav>
	);
}
