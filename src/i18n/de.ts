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
		panel: "Regler",
		game: "Spiel",
		tab: {
			mood: "Ausdruck",
			look: "Figur und Szene",
			sound: "Klang",
		},
		timbre: {
			label: "Klangbild",
			soft: "Weich",
			pure: "Rein",
			jelly: "Gelee",
			pluck: "Gezupft",
			vocal: "Stimme",
		},
		pitch: {
			label: "Tonlage",
			low: "Tiefer",
			mid: "Mittel",
			high: "Höher",
		},
		scene: {
			label: "Szene",
			room: "Zimmer",
			meadow: "Wiese",
			night: "Nacht",
		},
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
			hungry: "Hungrig",
		},
		character: {
			label: "Charakter",
			calm: "Ruhig",
			playful: "Verspielt",
			cuddly: "Verschmust",
		},
		form: {
			label: "Form",
			adult: "Groß",
			baby: "Baby",
		},
	},
	// Entwurf des Hauptbildschirms in der Werkbank (M0.6). Die Namen sind nur für Vorlesehilfen sichtbar.
	game: {
		status: "Wie geht es Mochipo?",
		bench: "Zur Werkbank",
		feed: "Füttern",
		meal: "Mahlzeit",
		snack: "Snack",
		play: "Spielen",
		clean: "Saubermachen",
		light: "Licht",
		sleep: "Schlafen legen oder wecken",
		level: {
			hunger: "Sattheit {level} von 4",
			mood: "Laune {level} von 4",
			clean: "Sauberkeit {level} von 4",
			sleep: "Kraft {level} von 4",
		},
		medicine: "Medizin",
		scold: "Schimpfen",
		praise: "Loben",
		close: "Schließen",
		days: { one: "{count} Tag", other: "{count} Tage" },
	},
	away: {
		poops: {
			one: "{name} hat ein Häufchen gemacht.",
			other: "{name} hat {count} Häufchen gemacht.",
		},
	},
} as const;
