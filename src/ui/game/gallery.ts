/**
 * Galerie „Bisherige Gefährten“ (M2.7 c): Vorschaubilder der Formen und die Hinweise auf
 * ungesehene. Die Bilder rendert Blender je Form mit (`preview` in `figur.json`); die
 * Silhouette einer ungesehenen Form macht CSS aus demselben Bild.
 */
import { CATALOG } from "../../core/forms";
import type { FormId, StageId } from "../../core/types";
import { FIGURES } from "../../scene/figure";

/** Formen der Galerie in der Reihenfolge des Katalogs, ohne das Ei. */
export const GALLERY_FORMS: readonly FormId[] = CATALOG.forms
	.map((form) => form.id)
	.filter((id) => id !== "egg" && (FIGURES as readonly string[]).includes(id));

/** Geheimformen haben einen eigenen Hinweis (`docs/konzept.md`), die übrigen nennen ihre Stufe. */
export type Hint =
	| { readonly kind: "secret"; readonly form: FormId }
	| { readonly kind: "stage"; readonly stage: StageId };

export function hintFor(form: FormId): Hint {
	if (form.startsWith("secret-")) return { kind: "secret", form };
	const stage = CATALOG.forms.find((entry) => entry.id === form)?.stage;
	return { kind: "stage", stage: stage ?? "adult" };
}

const base = () => `${import.meta.env.BASE_URL}figuren/`;
let loading: Promise<ReadonlyMap<FormId, string>> | undefined;

/**
 * Adresse des Vorschaubilds je Form. Einmal geladen und gemerkt; die App lädt es nach dem
 * Start im Leerlauf vor, damit die Galerie beim Öffnen nichts nachlädt.
 */
export function previews(): Promise<ReadonlyMap<FormId, string>> {
	loading ??= Promise.all(
		GALLERY_FORMS.map(async (form) => {
			const response = await fetch(`${base()}${form}/figur.json`);
			if (!response.ok) throw new Error(`Vorschau für ${form} fehlt`);
			const data = (await response.json()) as { preview?: unknown };
			const image =
				typeof data.preview === "string"
					? `${base()}${form}/${data.preview}`
					: "";
			if (image) {
				// Das Bild gleich mitladen
				const element = new Image();
				element.src = image;
			}
			return [form, image] as const;
		}),
	)
		.then((pairs) => new Map(pairs))
		.catch((error: unknown) => {
			loading = undefined;
			throw error;
		});
	return loading;
}
