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
	// Grafik-Durchstich (M0.8), nur unter /?durchstich sichtbar. Entfällt mit dem Durchstich.
	spike: {
		hint: "Tippe Mochipo an oder zieh daran.",
		spriteHint: "Vorgerendert: 16 Bilder mit 512 px, 12 Bilder pro Sekunde.",
		error: "Dieser Browser kann die Vorschau nicht darstellen.",
		stats:
			"{fps} Bilder/s · {ms} ms Rechenzeit je Bild · {kb} KB Bilddaten · {width} × {height} px",
		mode: {
			label: "Darstellung",
			layers: "Ebenen, verformt",
			sprite: "Bildfolge, vorgerendert",
		},
		clip: {
			label: "Animation",
			idle: "Ruhe",
			hop: "Hüpfen",
			happy: "Fröhlich",
			sad: "Traurig",
			whine: "Quengelig",
			sleep: "Schlafen",
		},
	},
	away: {
		poops: {
			one: "{name} hat ein Häufchen gemacht.",
			other: "{name} hat {count} Häufchen gemacht.",
		},
	},
} as const;
