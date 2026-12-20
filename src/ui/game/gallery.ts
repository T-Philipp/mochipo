/**
 * Galerie „Bisherige Gefährten“: Vorschaubilder der Formen und die Hinweise auf
 * ungesehene. Die Bilder rendert Blender je Form mit (`preview` in `figur.json`); die
 * Silhouette einer ungesehenen Form macht CSS aus demselben Bild.
 */

import { CATALOG } from "../../core/forms";
import type { FormId, StageId } from "../../core/types";
import { FIGURES } from "../../scene/figure";
import { FIGURES_BASE } from "../../scene/load";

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

let loading: Promise<ReadonlyMap<FormId, string>> | undefined;

/** Adresse des Vorschaubilds aus `figur.json` der Form; ohne Bild "". */
const previewUrl = (form: FormId, data: { preview?: unknown }) =>
	typeof data.preview === "string"
		? `${FIGURES_BASE}${form}/${data.preview}`
		: "";

/**
 * Adresse des Vorschaubilds je Form. Einmal geladen und gemerkt. Geladen wird erst beim
 * Öffnen der Galerie, nicht vorab.
 */
export function previews(): Promise<ReadonlyMap<FormId, string>> {
	loading ??= Promise.all(
		GALLERY_FORMS.map(async (form) => {
			const response = await fetch(`${FIGURES_BASE}${form}/figur.json`);
			if (!response.ok) throw new Error(`Vorschau für ${form} fehlt`);
			const image = previewUrl(
				form,
				(await response.json()) as { preview?: unknown },
			);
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

const single = new Map<FormId, Promise<string>>();

/**
 * Adresse des Vorschaubilds einer einzigen Form, etwa für den Zeiger der Gewichtsskala im
 * Status. Lädt nur ihre `figur.json`, nicht die der ganzen Galerie; ohne Bild "".
 */
export function previewOf(form: FormId): Promise<string> {
	let found = single.get(form);
	if (!found) {
		found = fetch(`${FIGURES_BASE}${form}/figur.json`)
			.then((response) => (response.ok ? response.json() : {}))
			.then((data: { preview?: unknown }) => previewUrl(form, data))
			.catch(() => "");
		single.set(form, found);
		// Ohne Bild (offline, Firewall) beim nächsten Mal neu fragen statt den Fehler zu merken
		void found.then((src) => {
			if (!src) single.delete(form);
		});
	}
	return found;
}
