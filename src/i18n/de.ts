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
	// Werkbank für Grafik und Ausdruck (M0.8, M0.6), nur unter /?durchstich sichtbar. Entfällt in M2.3.
	spike: {
		hint: "Tippe Mochipo an oder zieh daran. Jeder Charakter reagiert und klingt anders.",
		sound: "Ton",
		error: "Dieser Browser kann die Vorschau nicht darstellen.",
		stats:
			"{fps} Bilder/s · {ms} ms Rechenzeit je Bild · {kb} KB Bilddaten · {width} × {height} px",
		shuffle: "Würfeln",
		mood: {
			label: "Stimmung",
			content: "Zufrieden",
			happy: "Fröhlich",
			love: "Verliebt",
			awkward: "Verlegen",
			relieved: "Erleichtert",
			touched: "Gerührt",
			sad: "Traurig",
			tired: "Müde",
			asleep: "Schläft",
			whiny: "Quengelig",
			sick: "Krank",
		},
		character: {
			label: "Charakter",
			calm: "Ruhig",
			playful: "Verspielt",
			cuddly: "Verschmust",
		},
		form: {
			label: "Form",
			erwachsen: "Groß",
			baby: "Baby",
		},
	},
	away: {
		poops: {
			one: "{name} hat ein Häufchen gemacht.",
			other: "{name} hat {count} Häufchen gemacht.",
		},
	},
} as const;
