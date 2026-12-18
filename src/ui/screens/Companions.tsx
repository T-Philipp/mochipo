import { useEffect, useState } from "preact/hooks";
import type { Companion, FormId } from "../../core/types";
import { fmt, formName, formReason, t } from "../../i18n";
import { GALLERY_FORMS, hintFor, previews } from "../game/gallery";
import type { Game } from "../game/game";
import { livedDays } from "../game/status";
import { isTrick } from "../game/tricks";
import type { ScreenProps } from "../nav";
import { ScreenFrame } from "./ScreenFrame";

interface Loaded {
	readonly companions: readonly Companion[];
	readonly seen: ReadonlySet<FormId>;
	readonly images: ReadonlyMap<FormId, string>;
}

/**
 * Bisherige Gefährten (M2.7 c): oben die Erinnerungskarten der bisherigen Mochipos, darunter
 * alle Formen. Ungesehene stehen als Silhouette mit einem kleinen Hinweis da (Q7).
 */
export function Companions({ nav, game }: ScreenProps & { game: Game }) {
	const [loaded, setLoaded] = useState<Loaded | undefined>(undefined);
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

	return (
		<ScreenFrame id="companions" nav={nav}>
			{loaded && (
				<div class="gallery">
					<h2>{t("companions.memories")}</h2>
					{loaded.companions.length === 0 ? (
						<p class="gallery-empty">{t("companions.none")}</p>
					) : (
						<ul class="gallery-memories">
							{loaded.companions.map((companion) => (
								<li key={companion.petId} class="gallery-memory">
									<Preview src={loaded.images.get(companion.form)} />
									<div>
										<p class="gallery-name">{formName(companion.form)}</p>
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
					)}
					<h2>
						{t("companions.forms", {
							seen: GALLERY_FORMS.filter((form) => loaded.seen.has(form))
								.length,
							all: GALLERY_FORMS.length,
						})}
					</h2>
					<ul class="gallery-forms">
						{GALLERY_FORMS.map((form) => {
							const seen = loaded.seen.has(form);
							const hint = hintFor(form);
							return (
								<li key={form} class="gallery-form" data-seen={seen}>
									<Preview src={loaded.images.get(form)} />
									<p>
										{seen
											? formName(form)
											: hint.kind === "secret"
												? t(`companions.secret.${hint.form as SecretForm}`)
												: t(`status.stage.${hint.stage as GalleryStage}`)}
									</p>
									{/* Warum es diese Form gibt (BZ): nur bei gesehenen, sonst verriete es den Weg */}
									{seen && formReason(form) && (
										<p class="gallery-why">{formReason(form)}</p>
									)}
								</li>
							);
						})}
					</ul>
				</div>
			)}
		</ScreenFrame>
	);
}

type SecretForm = "secret-star" | "secret-heart" | "secret-moon";
type GalleryStage = "baby" | "child" | "teen" | "adult";

function Preview(props: { src: string | undefined }) {
	if (!props.src) return <span class="gallery-image" aria-hidden="true" />;
	return <img class="gallery-image" src={props.src} alt="" />;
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
