/**
 * Bericht des Lebenslauf-Simulators: fasst die Leben je Profil zu Tabellen in Markdown
 * zusammen. Reine Funktionen; die Ausgabe hängt nur von den Ergebnissen ab.
 */
import { BALANCE, HOUR } from "../../src/core/balance";
import { CATALOG } from "../../src/core/forms";
import { CARE_MISTAKE_KINDS } from "../../src/core/mistakes";
import type {
	CareMistakeKind,
	Catalog,
	DeathCause,
	StageId,
} from "../../src/core/types";
import {
	ACTION_SECONDS,
	type LifeResult,
	noVisits,
	STAY_MINUTES,
	type StageVisits,
	UPBRINGING_DAYS,
	UPBRINGING_SOURCES,
	type UpbringingSource,
} from "./life";
import type { Profile } from "./profiles";
import type { Variety } from "./variety";

export function median(values: readonly number[]): number {
	if (values.length === 0) return Number.NaN;
	const sorted = [...values].sort((a, b) => a - b);
	const middle = Math.floor(sorted.length / 2);
	return sorted.length % 2
		? (sorted[middle] ?? Number.NaN)
		: ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2;
}

const mean = (values: readonly number[]) =>
	values.length === 0
		? Number.NaN
		: values.reduce((sum, value) => sum + value, 0) / values.length;

/** Zahl im deutschen Format, mit fester Zahl an Nachkommastellen. */
export const num = (value: number, digits = 0) =>
	Number.isNaN(value) ? "–" : value.toFixed(digits).replace(".", ",");
const percent = (part: number, whole: number) =>
	whole === 0 ? "–" : `${num((100 * part) / whole)} %`;
/** Uhrzeit (Minuten seit Mitternacht) als „H:MM“. */
const clockText = (minutes: number) =>
	`${Math.floor(minutes / HOUR)}:${String(minutes % HOUR).padStart(2, "0")}`;

const table = (head: readonly string[], rows: readonly (readonly string[])[]) =>
	[
		`| ${head.join(" | ")} |`,
		`| ${head.map(() => "---").join(" | ")} |`,
		...rows.map((row) => `| ${row.join(" | ")} |`),
	].join("\n");

const CAUSES: readonly [DeathCause | null, string][] = [
	["old-age", "Alter"],
	["hunger", "Hunger"],
	["sickness", "Krankheit"],
	[null, "lebt noch"],
];
const MISTAKES: Readonly<Record<CareMistakeKind, string>> = {
	hunger: "Hunger",
	mood: "Laune",
	poop: "Häufchen",
	light: "Licht",
};
const SOURCES: Readonly<Record<UpbringingSource, string>> = {
	no: "Nein",
	praise: "Loben",
	bedtime: "Bett",
	trick: "Kunststück",
	comfort: "Trost",
	meal: "Mahlzeit",
	"give-in": "Nachgeben",
};

const STAGES: readonly [StageId, string][] = [
	["baby", "Baby"],
	["child", "Kind"],
	["teen", "Jugend"],
	["adult", "Erwachsen"],
	["senior", "Senior"],
];

/** Die Besuche aller Leben zusammen, in einer Stufe oder in allen. */
function visitsOf(lives: readonly LifeResult[], stage?: StageId): StageVisits {
	const sum = noVisits();
	const fields = Object.keys(sum) as (keyof StageVisits)[];
	for (const life of lives)
		for (const [id, tally] of Object.entries(life.visits)) {
			if (!tally || (stage && id !== stage)) continue;
			for (const field of fields) sum[field] += tally[field];
		}
	return sum;
}

/**
 * Je Paar von Geschwistern: Anteil der Leben mit verschiedener Erwachsenenform, wenn jedes
 * sein eigenes Ei hat (jeder Startwert gegen jeden anderen) und mit demselben Ei.
 */
function siblingPairs(
	profiles: readonly Profile[],
	of: (profile: Profile) => readonly LifeResult[],
): [Profile, Profile, number, number][] {
	const siblings = profiles.filter((profile) => profile.kind === "sibling");
	const pairs: [Profile, Profile, number, number][] = [];
	const share = (list: readonly boolean[]) =>
		list.length === 0 ? 0 : list.filter(Boolean).length / list.length;
	for (const [i, a] of siblings.entries())
		for (const b of siblings.slice(i + 1)) {
			const differ = (sameEgg: boolean) =>
				share(
					of(a).flatMap((one) =>
						of(b)
							.filter((other) => (one.seed === other.seed) === sameEgg)
							.map((other) => one.adultForm !== other.adultForm),
					),
				);
			pairs.push([a, b, differ(false), differ(true)]);
		}
	return pairs;
}

/** Dasselbe Kind, neues Ei: Bekommt es ein anderes Mochipo? */
function varietySection(variety: readonly Variety[], eggs: number): string[] {
	return [
		"## Vielfalt: dasselbe Kind, neues Ei",
		"",
		`Ein Kind spielt immer auf dieselbe Weise und zieht ${eggs} Eier groß. Je Alltag 21 Kinder: sieben Lieblinge (auch keiner), je lasch, mittel und streng erzogen. „Wieder gleich“: So oft bekommen zwei seiner Eier dieselbe Form (Ziel beim Erwachsenen: höchstens 35 %, wer viel streichelt höchstens die Hälfte). „Erziehung ändert“: bei so vielen Eiern führt strenge statt lascher Erziehung zu einem anderen Erwachsenen (Ziel: mindestens ein Drittel). „Begabung entschied“: So oft nennt das Spiel die Begabung als Grund, weil etwas anderes gespielt wurde.`,
		"",
		table(
			[
				"Alltag",
				"Kind wieder gleich",
				"Jugend wieder gleich",
				"Erwachsen wieder gleich",
				"am wenigsten Abwechslung",
				"Erziehung ändert",
				"Begabung entschied",
				"häufigste Erwachsene",
			],
			variety.map((row) => [
				row.everyday.label,
				percent(row.child, 1),
				percent(row.teen, 1),
				percent(row.adult, 1),
				percent(row.worst, 1),
				percent(row.upbringing, 1),
				percent(row.gift, 1),
				[...row.adults]
					.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
					.slice(0, 5)
					.map(
						([form, count]) =>
							`\`${form}\` ${percent(
								count,
								[...row.adults.values()].reduce((sum, n) => sum + n, 0),
							)}`,
					)
					.join(", "),
			]),
		),
		"",
	];
}

export function report(
	profiles: readonly Profile[],
	results: readonly LifeResult[],
	seeds: number,
	rules: number,
	catalog: Catalog = CATALOG,
	variety: readonly Variety[] = [],
	eggs = 0,
): string {
	const of = (profile: Profile) =>
		results.filter((life) => life.profile === profile.id);
	const out: string[] = [];

	out.push(
		"# Balancing – Lebenslauf-Simulator",
		"",
		"Erzeugt mit `npm run lifesim` (M1.11). **Nicht von Hand ändern** – nach jeder Änderung an `src/core/balance.ts` oder an den Regeln neu erzeugen und den Unterschied ansehen.",
		"",
		`Regelversion ${rules} · ${seeds} Startwerte je Profil · jedes Leben beginnt an einem Montag im Januar (UTC+1) mit dem ersten Besuch.`,
		"",
		"Die Bots tun bei jedem Besuch alles, was gerade nötig ist: Licht im Schlaf aus, Schimpfen beim Quengeln und Loben im stolzen Moment (je nach Profil), Medizin, Saubermachen, Füttern und Spielen bis voll (höchstens so oft wie im Profil), nebenbei den Ball antippen (je Profil, auch bei voller Laune), Streicheln (wie oft, sagt das Profil), Licht aus, wenn Mochipo müde ist. Danach bleiben sie noch kurz (das Häufchen nach dem Essen). Ihre Pflege zählt als Spielerpflege und prägt den Charakter. Profile und Bots sind Annahmen über Spieler, keine Spielregeln (`tools/lifesim/`). Die Alltagsprofile stehen oben; darunter folgen Spielstile – einseitige Bots, die zeigen, dass jede Form erreichbar ist.",
		"",
		"## Profile",
		"",
		table(
			[
				"Profil",
				"Besuche Mo–Fr",
				"Besuche Sa–So",
				"fällt aus",
				"gewinnt",
				"Snacks",
				"erzieht",
				"spielt je Besuch",
				"Ball nebenbei",
				"streichelt",
			],
			profiles.map((profile) => [
				profile.label,
				profile.weekday.map(clockText).join(", "),
				profile.weekendPause
					? "Pause Fr abends bis So abends"
					: profile.weekend.map(clockText).join(", "),
				profile.skipVisit || profile.skipDay
					? `${percent(profile.skipVisit, 1)} der Besuche, ${percent(profile.skipDay, 1)} der Tage`
					: "nie",
				percent(profile.winRate, 1),
				percent(profile.snackShare, 1),
				percent(profile.discipline, 1),
				profile.maxPlays ? `bis voll, höchstens ${profile.maxPlays}` : "nie",
				`${profile.tosses * BALANCE.care.toy.hitsPerMood} Treffer`,
				profile.strokes ? `${1 + profile.pats}×` : "nein",
			]),
		),
		"",
		`Jeder Besuch verschiebt sich zufällig um bis zu ${Math.max(0, ...profiles.map((profile) => profile.jitterMinutes))} Minuten. Zwischen zwei Handgriffen vergehen ${ACTION_SECONDS} Sekunden, auch nach einem Spiel; nach dem letzten bleibt der Bot noch ${STAY_MINUTES} Minuten.`,
		"",
		"## Überblick",
		"",
	);

	out.push(
		table(
			[
				"Profil",
				"Lebensdauer in Tagen (Median, Spanne)",
				"Kalendertage (Median)",
				...CAUSES.map(([, label]) => `Tod: ${label}`),
				"Pflegefehler (Median)",
				"krank (Mittel)",
				"Reifeform",
			],
			profiles.map((profile) => {
				const lives = of(profile);
				const lived = lives.map((life) => life.livedDays);
				return [
					profile.label,
					`${num(median(lived), 1)} (${num(Math.min(...lived), 1)}–${num(Math.max(...lived), 1)})`,
					num(median(lives.map((life) => life.calendarDays)), 1),
					...CAUSES.map(([cause]) =>
						String(lives.filter((life) => life.died === cause).length),
					),
					num(
						median(
							lives.map((life) =>
								Object.values(life.mistakes).reduce((a, b) => a + b, 0),
							),
						),
						1,
					),
					num(mean(lives.map((life) => life.sick)), 1),
					percent(lives.filter((life) => life.bloom).length, lives.length),
				];
			}),
		),
		"",
		"## Pflegefehler nach Art (Mittel je Leben)",
		"",
		table(
			["Profil", ...CARE_MISTAKE_KINDS.map((kind) => MISTAKES[kind])],
			profiles.map((profile) => [
				profile.label,
				...CARE_MISTAKE_KINDS.map((kind) =>
					num(mean(of(profile).map((life) => life.mistakes[kind])), 1),
				),
			]),
		),
		"",
		"## Etwas zu tun? Handgriffe je Besuch",
		"",
		"Gezählt werden wache Besuche nach dem Schlüpfen. Ein Handgriff ist angenommene Pflege außer Streicheln (das geht immer). „Beschäftigt“: Minuten vom Ankommen bis zum letzten Handgriff. „Leer“: wache Besuche ohne einen einzigen Handgriff. „Schlafend angetroffen“: Anteil aller Besuche nach dem Schlüpfen, bei denen Mochipo schlief – sie zählen in den übrigen Spalten nicht mit, dort gibt es außer dem Licht nichts zu tun.",
		"",
		table(
			[
				"Profil",
				"Stufe",
				"Besuche",
				"Handgriffe je Besuch",
				"beschäftigt, Minuten",
				"leer",
				"schlafend angetroffen",
			],
			profiles.flatMap((profile) =>
				[...STAGES, [undefined, "alle"] as const].map(([stage, label]) => {
					const sum = visitsOf(of(profile), stage);
					const asleep = of(profile).reduce(
						(count, life) => count + life.asleepVisits,
						0,
					);
					return [
						stage === "baby" ? profile.label : "",
						label,
						String(sum.visits),
						num(sum.useful / sum.visits, 1),
						num(sum.busyMinutes / sum.visits, 1),
						percent(sum.empty, sum.visits),
						stage ? "" : percent(asleep, sum.visits + asleep),
					];
				}),
			),
		),
		"",
		"## Gewicht",
		"",
		"Gemessen beim Ankommen, bei wachen Besuchen nach dem Schlüpfen, in Prozent vom Normalgewicht der Stufe (M2.18). Je Stufe das Mittel, dahinter der Anteil der Besuche, bei denen Mochipo rundlich (r) oder leicht (l) war.",
		"",
		table(
			["Profil", ...STAGES.map(([, label]) => label)],
			profiles.map((profile) => [
				profile.label,
				...STAGES.map(([stage]) => {
					const sum = visitsOf(of(profile), stage);
					if (sum.visits === 0) return "–";
					return `${num(sum.weightPercent / sum.visits)} % · r ${percent(sum.round, sum.visits)} · l ${percent(sum.light, sum.visits)}`;
				}),
			]),
		),
		"",
		"## Erziehung (M3.22)",
		"",
		"Median der Erziehung beim Ankommen: angeboren, an gelebten Tagen (Ende der Jugend ist Tag 11), beim letzten Besuch in der Jugend. Dahinter, wann sie zum ersten Mal voll war (Median der Leben, die es schaffen, und ihr Anteil), und woher sie kam: je Leben im Mittel, wie oft jeder Faktor zählte. Ziel (BG): Wer pflegt, erreicht 100 % frühestens gegen Ende der Jugend; frech wird man vor allem durch Nachgeben.",
		"",
		table(
			[
				"Profil",
				"Start",
				...UPBRINGING_DAYS.map((day) => `Tag ${day}`),
				"Ende Jugend",
				"voll ab Tag",
				...UPBRINGING_SOURCES.map((source) => SOURCES[source]),
			],
			profiles.map((profile) => {
				const lives = of(profile);
				const at = (value: (life: LifeResult) => number | null | undefined) => {
					const values = lives
						.map(value)
						.filter((v): v is number => typeof v === "number");
					return values.length === 0 ? "–" : `${num(median(values))} %`;
				};
				const full = lives
					.map((life) => life.upbringing.fullDay)
					.filter((day): day is number => day !== null);
				return [
					profile.label,
					at((life) => life.upbringing.start),
					...UPBRINGING_DAYS.map((day) =>
						at((life) => life.upbringing.byDay[day]),
					),
					at((life) => life.upbringing.teenEnd),
					full.length === 0
						? "nie"
						: `${num(median(full), 1)} · ${percent(full.length, lives.length)}`,
					...UPBRINGING_SOURCES.map((source) =>
						num(mean(lives.map((life) => life.upbringing.sources[source])), 1),
					),
				];
			}),
		),
		"",
		"## Formen",
		"",
		"Jede Form des Katalogs nach dem Ei mit den Profilen, die sie erreichen, und dem Anteil ihrer Leben. Prüfpunkt P1 verlangt, dass jede Form von mindestens einem Bot erreicht wird.",
		"",
	);

	const reached = (profile: Profile, form: string) =>
		of(profile).filter((life) => life.forms.includes(form)).length;
	// Die Form der Startstufe (das Ei) hat jedes Mochipo; sie wird nicht erreicht.
	const goals = catalog.forms.filter((form) => form.stage !== catalog.start);
	const rows = goals.map((form) => {
		const by = profiles
			.map((profile) => [profile, reached(profile, form.id)] as const)
			.filter(([, count]) => count > 0)
			.map(
				([profile, count]) =>
					`${profile.label} ${percent(count, of(profile).length)}`,
			);
		return [`\`${form.id}\``, form.stage, by.join(", ") || "**nie erreicht**"];
	});
	const missing = goals.filter((form) =>
		profiles.every((profile) => reached(profile, form.id) === 0),
	);
	out.push(
		missing.length === 0
			? `Alle ${goals.length} Formen nach dem Ei werden erreicht.`
			: `**Nie erreicht:** ${missing.map((form) => `\`${form.id}\``).join(", ")}.`,
		"",
		table(["Form", "Stufe", "erreicht von"], rows),
		"",
		"## Eigenart (M3.13, Zielwerte AX5)",
		"",
		"Geschwister haben denselben Alltag wie das Schulkind und je einen anderen Liebling. Je Paar: Anteil der Leben, bei denen die Erwachsenenformen verschieden sind. Jedes Kind hat sein eigenes Ei (Ziel: mindestens die Hälfte); die letzte Spalte zeigt zum Vergleich, was dasselbe Ei mit derselben Begabung bei beiden würde.",
		"",
		table(
			["Geschwister", "verschieden", "mit demselben Ei"],
			siblingPairs(profiles, of).map(([a, b, own, same]) => [
				`${a.label} – ${b.label}`,
				percent(own, 1),
				percent(same, 1),
			]),
		),
		"",
		"Je Alltags- und Geschwisterprofil: die häufigste Form jeder Stufe (Ziel: höchstens 60 %) und der Anteil der Geheimformen (Ziel: unter 10 %).",
		"",
		table(
			["Profil", "Kind", "Jugend", "Erwachsen", "Geheimformen"],
			profiles
				.filter((profile) => profile.kind !== "style")
				.map((profile) => {
					const lives = of(profile);
					const top = (stage: StageId) => {
						const counts = new Map<string, number>();
						for (const life of lives)
							for (const form of life.forms)
								if (catalog.forms.find((f) => f.id === form)?.stage === stage)
									counts.set(form, (counts.get(form) ?? 0) + 1);
						const [form, count] = [...counts].sort(
							(a, b) => b[1] - a[1],
						)[0] ?? ["–", 0];
						return `\`${form}\` ${percent(count, lives.length)}`;
					};
					const secret = lives.filter((life) =>
						catalog.forms.some(
							(form) => form.id === life.adultForm && form.requires,
						),
					).length;
					return [
						profile.label,
						top("child"),
						top("teen"),
						top("adult"),
						percent(secret, lives.length),
					];
				}),
		),
		"",
		...(variety.length > 0 ? varietySection(variety, eggs) : []),
		"## Prüfung der Bots",
		"",
	);

	const refusals = new Map<string, number>();
	for (const life of results)
		for (const [key, count] of Object.entries(life.refused))
			refusals.set(key, (refusals.get(key) ?? 0) + count);
	out.push(
		refusals.size === 0
			? "Der Kern hat keinen Handgriff der Bots abgelehnt."
			: `Abgelehnte Handgriffe aller Bots zusammen (meist beginnt zwischen zwei Handgriffen die Schlafenszeit): ${[
					...refusals,
				]
					.sort()
					.map(([key, count]) => `\`${key}\` ${count}×`)
					.join(", ")}.`,
		"",
	);
	return out.join("\n");
}
