import type { ComponentType } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { Companion, FormId } from "../../core/types";
import { fmt, formName, formReason, t } from "../../i18n";
import { GALLERY_FORMS, hintFor, previews } from "../game/gallery";
import type { Game } from "../game/game";
import { livedDays } from "../game/status";
import { isTrick } from "../game/tricks";
import {
	IconHeart,
	IconStar,
	StageBigBud,
	StageBud,
	StageLeaves,
	StageSprout,
} from "../icons";
import type { ScreenProps } from "../nav";
import { ScreenFrame } from "./ScreenFrame";
import "./companions.css";

interface Loaded {
	readonly companions: readonly Companion[];
	readonly seen: ReadonlySet<FormId>;
	readonly images: ReadonlyMap<FormId, string>;
}

/** Seiten des Albums (M3.20, CK4): vorn die Erinnerungen, dann eine Seite je Stufe, zuletzt die Geheimen. */
const PAGES = ["memories", "baby", "child", "teen", "adult", "secret"] as const;
type Page = (typeof PAGES)[number];
type FormPage = Exclude<Page, "memories">;

/** Symbol je Seite: die Blättchen der Stufen wie im Status, ein Herz, ein Stern. */
const PAGE_ICONS: Readonly<Record<Page, ComponentType>> = {
	memories: IconHeart,
	baby: StageSprout,
	child: StageLeaves,
	teen: StageBud,
	adult: StageBigBud,
	secret: IconStar,
};

function pageOf(form: FormId): FormPage {
	const hint = hintFor(form);
	if (hint.kind === "secret") return "secret";
	return hint.stage === "baby" ||
		hint.stage === "child" ||
		hint.stage === "teen"
		? hint.stage
		: "adult";
}

function pageName(page: Page): string {
	if (page === "memories") return t("companions.memories");
	if (page === "secret") return t("companions.secrets");
	return t(`status.stage.${page}`);
}

/**
 * Bisherige Gefährten als Fotoalbum (M2.7 c, seit M3.20 nach CK4): eine Seite mit den
 * Erinnerungen an verabschiedete Mochipos und je Stufe eine Seite mit allen Formen. Entdeckte
 * stehen als kleines Foto mit Spitznamen da, ungesehene als Silhouette mit Hinweis (Q7).
 */
export function Companions({ nav, game }: ScreenProps & { game: Game }) {
	const [loaded, setLoaded] = useState<Loaded | undefined>(undefined);
	const [page, setPage] = useState<Page | undefined>(undefined);
	const tabs = useRef<HTMLDivElement>(null);
	useEffect(() => {
		let ended = false;
		void Promise.all([
			game.session.memories(),
			previews().catch((error: unknown) => {
				console.error(error);
				return new Map<FormId, string>();
			}),
		])
			.then(([memories, images]) => {
				if (ended) return;
				setLoaded({
					companions: memories.companions,
					seen: new Set(memories.seen),
					images,
				});
			})
			// Lässt sich der Speicher nicht lesen, bleibt die Karte leer, statt Falsches zu zeigen
			.catch((error: unknown) => console.error(error));
		return () => {
			ended = true;
		};
	}, [game]);

	if (!loaded) return <ScreenFrame id="companions" nav={nav} />;
	// Ohne Erinnerungen schlägt das Album bei den Babys auf
	const shown: Page =
		page ?? (loaded.companions.length > 0 ? "memories" : "baby");
	const formsOn = (which: Page) =>
		GALLERY_FORMS.filter((form) => pageOf(form) === which);
	const seenOn = (which: Page) =>
		formsOn(which).filter((form) => loaded.seen.has(form)).length;

	return (
		<ScreenFrame id="companions" nav={nav}>
			<div class="album">
				<p class="album-total">
					{t("companions.forms", {
						seen: GALLERY_FORMS.filter((form) => loaded.seen.has(form)).length,
						all: GALLERY_FORMS.length,
					})}
				</p>
				{/* Reiter nach dem üblichen Muster: einer in der Tab-Reihenfolge, Pfeiltasten, Pos1 und Ende */}
				<div
					ref={tabs}
					class="album-tabs"
					role="tablist"
					aria-label={t("companions.pages")}
					onKeyDown={(event) => {
						const step =
							event.key === "ArrowRight" || event.key === "ArrowDown"
								? 1
								: event.key === "ArrowLeft" || event.key === "ArrowUp"
									? -1
									: 0;
						// Vom Reiter mit dem Fokus aus, nicht vom gezeigten
						const from = (event.target as HTMLElement).dataset.page as Page;
						const index = PAGES.includes(from)
							? PAGES.indexOf(from)
							: PAGES.indexOf(shown);
						const next =
							event.key === "Home"
								? 0
								: event.key === "End"
									? PAGES.length - 1
									: step === 0
										? undefined
										: (index + step + PAGES.length) % PAGES.length;
						const target = next === undefined ? undefined : PAGES[next];
						if (!target) return;
						event.preventDefault();
						setPage(target);
						tabs.current
							?.querySelector<HTMLElement>(`#album-tab-${target}`)
							?.focus();
					}}
				>
					{PAGES.map((which) => {
						const Icon = PAGE_ICONS[which];
						const memories = which === "memories";
						const seen = memories ? loaded.companions.length : seenOn(which);
						const all = formsOn(which).length;
						return (
							<button
								key={which}
								type="button"
								role="tab"
								id={`album-tab-${which}`}
								aria-controls="album-page"
								aria-selected={which === shown}
								tabIndex={which === shown ? 0 : -1}
								class="album-tab"
								data-page={which}
								onClick={() => setPage(which)}
							>
								<Icon />
								<span class="album-tab-name">{pageName(which)}</span>
								<span class="album-count" aria-hidden="true">
									{memories
										? fmt.number(seen)
										: t("companions.progress", { seen, all })}
								</span>
								<span class="visually-hidden">
									{memories
										? t("companions.memoriesSpoken", { count: seen })
										: t("companions.progressSpoken", { seen, all })}
								</span>
							</button>
						);
					})}
				</div>
				<section
					id="album-page"
					class="album-page"
					role="tabpanel"
					aria-labelledby={`album-tab-${shown}`}
					// biome-ignore lint/a11y/noNoninteractiveTabindex: Muster für Reiter (WAI-ARIA APG): Das Feld ist erreichbar, auch wenn darin nichts fokussierbar ist
					tabIndex={0}
				>
					<h2>{pageName(shown)}</h2>
					{shown === "memories" ? (
						<Memories loaded={loaded} />
					) : (
						<ul class="album-photos">
							{formsOn(shown).map((form) => (
								<Photo
									key={form}
									form={form}
									seen={loaded.seen.has(form)}
									src={loaded.images.get(form)}
								/>
							))}
						</ul>
					)}
				</section>
			</div>
		</ScreenFrame>
	);
}

/** Die Erinnerungen an verabschiedete Mochipos, je ein Foto mit Tagen, Datum und Kunststücken. */
function Memories(props: { loaded: Loaded }) {
	const { companions, images } = props.loaded;
	if (companions.length === 0)
		return <p class="album-empty">{t("companions.none")}</p>;
	return (
		<ul class="album-memories">
			{companions.map((companion) => (
				<li key={companion.petId} class="album-memory">
					<span class="album-frame">
						<Preview src={images.get(companion.form)} />
					</span>
					<div>
						<p class="album-name">{formName(companion.form)}</p>
						<p>
							{t("companions.days", {
								count: livedDays(companion.livedMinutes),
							})}
							{" · "}
							{fmt.date(companion.diedAt, {
								day: "numeric",
								month: "long",
								year: "numeric",
							})}
						</p>
						<TrickLine tricks={companion.tricks} />
					</div>
				</li>
			))}
		</ul>
	);
}

/** Ein Foto im Album: entdeckt mit Spitzname und Grund, sonst Silhouette mit Hinweis. */
function Photo(props: {
	form: FormId;
	seen: boolean;
	src: string | undefined;
}) {
	const { form, seen } = props;
	const hint = hintFor(form);
	return (
		<li class="album-photo" data-seen={seen}>
			<span class="album-frame">
				<Preview src={props.src} />
			</span>
			<p class="album-caption">
				{seen ? (
					formName(form)
				) : hint.kind === "secret" ? (
					t(`companions.secret.${hint.form as SecretForm}`)
				) : (
					<>
						<span aria-hidden="true">?</span>
						<span class="visually-hidden">{t("companions.unseen")}</span>
					</>
				)}
			</p>
			{/* Warum es diese Form gibt (BZ): nur bei gesehenen, sonst verriete es den Weg */}
			{seen && formReason(form) && <p class="album-why">{formReason(form)}</p>}
		</li>
	);
}

type SecretForm = "secret-star" | "secret-heart" | "secret-moon";

function Preview(props: { src: string | undefined }) {
	if (!props.src) return <span class="album-image" aria-hidden="true" />;
	return <img class="album-image" src={props.src} alt="" />;
}

/** Gelernte Kunststücke eines früheren Mochipo (M2.17); unbekannte Namen fallen heraus. */
function TrickLine(props: { tricks: readonly string[] | undefined }) {
	const known = (props.tricks ?? []).filter(isTrick);
	if (known.length === 0) return null;
	return (
		<p>
			{t("home.farewell.tricks", {
				list: fmt.list(known.map((trick) => t(`trick.${trick}`))),
			})}
		</p>
	);
}
