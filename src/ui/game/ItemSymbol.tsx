/**
 * Ein Gegenstand klein in der Oberfläche (M3.21, CM1): in Gedankenblasen, Wünschen und
 * Zählern dasselbe Bild aus Blender wie auf der Bühne, statt einer eigenen Zeichnung. Die
 * Bilder liegen als Symbole in `gegenstaende-symbole.webp` (`symbols` in `gegenstaende.json`).
 * Solange die Beschreibung lädt, bleibt der Platz leer, wie bei den Gegenständen der Bühne.
 */
import { signal } from "@preact/signals";
import {
	type PropSymbols,
	parseSymbols,
	symbolBackground,
} from "../../scene/props";

const base = () => `${import.meta.env.BASE_URL}figuren/`;
const symbols = signal<PropSymbols | undefined>(undefined);
let loading: Promise<void> | undefined;

/** Lädt die Beschreibung einmal; scheitert das, versucht es der nächste Bedarf neu. */
function load(): Promise<void> {
	loading ??= fetch(`${base()}gegenstaende.json`)
		.then((response) => {
			if (!response.ok) throw new Error("Gegenstände fehlen");
			return response.json() as Promise<{ symbols?: unknown }>;
		})
		.then((data) => {
			symbols.value = parseSymbols(data.symbols);
		})
		.catch((error: unknown) => {
			loading = undefined;
			console.error(error);
		});
	return loading;
}

export function ItemSymbol(props: { id: string }) {
	const known = symbols.value;
	if (!known) void load();
	const cut = known && symbolBackground(known, props.id);
	return (
		<span
			class="item-symbol"
			aria-hidden="true"
			style={
				known && cut
					? {
							backgroundImage: `url(${base()}${known.image})`,
							backgroundSize: cut.size,
							backgroundPosition: cut.position,
						}
					: undefined
			}
		/>
	);
}
