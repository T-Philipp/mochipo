/**
 * Referenz-Wörterbuch (Deutsch). Alle sichtbaren Texte der App stehen hier.
 * Regeln: docs/i18n.md. Andere Sprachen müssen den Typ `Messages` erfüllen.
 */
export const de = {
	app: {
		name: "Mochipo",
	},
	scene: {
		label: "Mochipos Zuhause",
	},
	away: {
		poops: {
			one: "{name} hat ein Häufchen gemacht.",
			other: "{name} hat {count} Häufchen gemacht.",
		},
	},
} as const;
