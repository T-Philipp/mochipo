/**
 * Referenz-Wörterbuch (Deutsch). Alle sichtbaren Texte der App stehen hier.
 * Regeln: docs/i18n.md. Andere Sprachen müssen den Typ `Messages` erfüllen.
 */
export const de = {
	app: {
		name: "Mochipo",
	},
	// Beschreibung der Szene für Vorlesehilfen (M4.2): der Ort, dazu der Zusatz, wenn das Licht aus ist
	scene: {
		place: {
			room: "Mochipos Zimmer",
			kitchen: "Mochipos Küche",
			bath: "Mochipos Bad",
			meadow: "Die Wiese vor dem Haus",
		},
		dark: "{place} im Dunkeln",
	},
	// Namen der Screens (M2.1). Vorläufig: Die endgültigen Texte entstehen mit dem Inhalt (M2.4 bis M2.10).
	screen: {
		home: "Zuhause",
		status: "Status",
		companions: "Bisherige Gefährten",
		settings: "Einstellungen",
	},
	nav: {
		back: "Zurück",
	},
	// Einstellungen. Installation seit M2.9: freiwillig, fast ohne Text (T4)
	settings: {
		volume: {
			label: "Lautstärke",
			off: "Stumm",
			mute: "Stumm schalten",
		},
		vibration: {
			label: "Vibration",
			hint: "Kurz, wenn Mochipo ruft",
		},
		vacation: {
			label: "Urlaubs-Modus",
			hint: "Mochipo ruht und altert nicht, höchstens {days} Tage",
			left: {
				one: "Mochipo ruht noch {count} Tag",
				other: "Mochipo ruht noch {count} Tage",
			},
			critical: "Geht nicht, solange es Mochipo sehr schlecht geht",
		},
		info: "Info und Datenschutz",
		back: "Zurück zu den Einstellungen",
		// Info-Seite (M2.10). Von Philipp am 2026-12-20 für ausreichend befunden (E), keine Rechtsberatung. Die Adresse für Menschen, nicht für Bots (Y4)
		about: {
			title: "Info und Datenschutz",
			game: "Mochipo ist ein kleines Spiel für Familie und Freunde, ohne Werbung und ohne Konto.",
			device:
				"Dein Spielstand bleibt auf diesem Gerät, im Speicher des Browsers. Niemand außer dir sieht ihn. Löschst du die Website-Daten, ist er weg.",
			tracking:
				"Es gibt kein Tracking und keine Analyse. Das Spiel lädt nichts von fremden Servern.",
			host: "Die Seite liegt bei Vercel. Wie jeder Webserver verarbeitet Vercel dabei deine IP-Adresse. Die Abwehr von Bots kann ein technisch nötiges Cookie setzen.",
			offline:
				"Damit Mochipo auch ohne Netz startet, speichert der Browser die App und die gebrauchten Bilder.",
			contact:
				"Verantwortlich: Philipp Tavra, E-Mail: philipp [at] tavra [punkt] de",
		},
		install: {
			label: "Auf den Home-Bildschirm",
			hint: "Mochipo als App, auch ohne Netz",
			action: "Installieren",
			ios: "Auf den Home-Bildschirm: in Safari auf Teilen tippen, dann auf „Zum Home-Bildschirm“",
		},
	},
	// Werkbank für Grafik und Ausdruck (M0.8, M0.6), nur unter /?durchstich sichtbar. Entfällt mit der Werkbank in M4.3.
	spike: {
		hint: "Tippe Mochipo an oder zieh daran. Jeder Charakter reagiert und klingt anders.",
		sound: "Ton",
		panel: "Regler",
		timelapse: "Spiel im Zeitraffer",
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
		heft: {
			label: "Gewicht",
			light: "Leicht",
			lighter: "Etwas leicht",
			normal: "Normal",
			rounder: "Etwas rundlich",
			round: "Rundlich",
			pant: "Schnaufen",
		},
		quirk: {
			label: "Vorliebe",
			none: "Keine",
			nimble: "Flink",
			curious: "Neugierig",
			waterbaby: "Wasserratte",
			diligent: "Fleißig",
			cuddly: "Verschmust",
			gourmet: "Genießer",
			senior: "Alter Senior",
		},
		keepsake: {
			label: "Andenken",
			none: "Ohne Andenken",
			add: "+ {name}",
		},
		act: {
			label: "Reaktion",
			bow: "Verbeugung",
			goodNight: "Gute Nacht",
			tidy: "Ball wegräumen",
			recovered: "Wieder gesund",
			star: "Sternchen",
			roused: "Ein Auge auf",
			soaped: "Seife",
			foam: "Schaum",
			blanket: "Decke",
		},
		chirp: {
			label: "Vogelruf",
			tschilp: "Tschilp",
			triller: "Triller",
			piu: "Piu",
		},
		// Musik der großen Momente (M3.19): erster Knopf spielt den ganzen Moment
		music: {
			glocken: "Glocken ▶",
			spieluhr: "Spieluhr ▶",
			harfe: "Harfe ▶",
			rise: "Aufbau",
			climax: "Höhepunkt",
			fanfare: "Jubel",
			welcome: "Willkommen",
			calm: "Altwerden",
		},
		scene: {
			label: "Szene",
			room: "Zimmer",
			"room-dark": "Zimmer dunkel",
			kitchen: "Küche",
			"kitchen-dark": "Küche dunkel",
			bath: "Bad",
			"bath-dark": "Bad dunkel",
			meadow: "Wiese",
			"meadow-dark": "Wiese dunkel",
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
			downcast: "Geknickt",
			sulky: "Beleidigt",
			critical: "Kritisch",
			tired: "Müde",
			asleep: "Schläft",
			whiny: "Quengelig",
			begging: "Bettelnd",
			proud: "Stolz",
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
		},
		sprout: {
			label: "Blättchen der Erwachsenen",
			bud: "Knospe",
			bloom: "Blüte",
			seed: "Pusteblume",
		},
	},
	/*
	 * Namen der Formen (M2.7 b, seit 2026-12-18 BZ: Spitznamen, die den Grund verraten).
	 * Für die Übersetzung: Das sind Wortspiele für Kinder. Nicht wörtlich übersetzen, sondern
	 * in der Zielsprache einen eigenen, kurzen, lustigen Spitznamen mit derselben Idee finden.
	 * Die Idee steht je Name im Kommentar dahinter; der Grund steht in `formReason`.
	 */
	form: {
		egg: "Ei",
		baby: "Baby",
		"child-balanced": "Wundertüte", // von allem ein bisschen, eine Überraschung
		"child-lively": "Wirbelwind", // flink und neugierig, mit einem Haarwirbel
		"child-gentle": "Schmusebacke", // verschmust, mit runden Bäckchen
		"child-splashy": "Pfützenhüpfer", // liebt Wasser und hüpft hinein
		"teen-balanced": "Tausendsassa", // kann von allem etwas
		"teen-wild": "Strubbelkopf", // wild, mit zerzauster Strähne
		"teen-gentle": "Kuschelzwiebel", // verschmust, hat die Form einer Zwiebel
		"teen-round": "Schleckermaul", // nascht und kocht gern
		"teen-explorer": "Spürnase", // neugierig, findet alles
		"teen-splashy": "Wasserfloh", // klein, flink im Wasser
		"adult-playful": "Tobekatze", // tobt gern, hat Katzenöhrchen
		"adult-explorer": "Weltentdecker", // neugierig, will alles erkunden
		"adult-swimmer": "Flossenflitzer", // schwimmt schnell mit Flossen
		"adult-acrobat": "Turnass", // übt fleißig Kunststücke, ein Ass im Turnen
		"adult-gourmand": "Feinschmecker", // isst und kocht mit Genuss
		"adult-cuddly": "Knuddelhase", // verschmust, mit Schlappohren wie ein Hase
		"adult-dutiful": "Musterschüler", // brav und gut erzogen, trägt eine Brille
		"adult-rascal": "Frechdachs", // ein bisschen frech
		"adult-balanced": "Alleskönner", // kann alles ein bisschen
		"secret-star": "Superstern", // seltene Form für perfekte Pflege
		"secret-heart": "Herzschatz", // seltene Form für ganz viel Liebe
		"secret-moon": "Nachteule", // seltene Form für Abendbesuche
	},
	/*
	 * Warum Mochipo diese Form bekommen hat (BZ): klein unter dem Namen, bei der Entwicklung und
	 * in der Galerie. Ein Kind soll verstehen, was es beim nächsten Mal anders machen kann. Sprich
	 * den Spieler mit „du“ an (in Sprachen mit Höflichkeitsform die vertraute Form), Mochipo mit „es“.
	 * Freundlich, nie tadelnd. Was gemeint ist: toben = Ball und „Blüten fangen“, Verstecken,
	 * Seifenblasen im Bad, Kunststücke auf der Turnmatte, Streicheln, Kochen und Naschen.
	 */
	formReason: {
		"child-balanced": "Ihr habt von allem ein bisschen gemacht.",
		"child-lively": "Weil ihr viel getobt und Verstecken gespielt habt.",
		"child-gentle":
			"Weil es viel gestreichelt wurde, gern nascht oder schön brav ist.",
		"child-splashy": "Weil es gern Seifenblasen fängt oder Kunststücke übt.",
		"teen-balanced": "Ihr habt von allem ein bisschen gemacht.",
		"teen-wild": "Weil ihr viel getobt habt – und es manchmal frech ist.",
		"teen-gentle": "Weil es viel gestreichelt wurde und brav ist.",
		"teen-round": "Weil es gern nascht und mit dir kocht.",
		"teen-explorer":
			"Weil ihr viel Verstecken gespielt oder Kunststücke geübt habt.",
		"teen-splashy": "Weil ihr so oft im Bad Seifenblasen gefangen habt.",
		"adult-playful": "Weil ihr am liebsten getobt und Ball gespielt habt.",
		"adult-explorer": "Weil ihr am liebsten Verstecken gespielt habt.",
		"adult-swimmer": "Weil ihr am liebsten im Bad Seifenblasen gefangen habt.",
		"adult-acrobat": "Weil ihr am liebsten Kunststücke geübt habt.",
		"adult-gourmand":
			"Weil ihr am liebsten zusammen gekocht und genascht habt.",
		"adult-cuddly": "Weil es am meisten gestreichelt wurde.",
		"adult-dutiful": "Weil es so gut erzogen ist.",
		"adult-rascal":
			"Weil du oft nachgegeben hast – jetzt ist es ein bisschen frech.",
		"adult-balanced": "Ihr habt von allem ein bisschen gemacht.",
		"secret-star":
			"Kaum Pflegefehler, gut erzogen, viel Zuwendung und von allem etwas – ganz selten!",
		"secret-heart":
			"Weil es als Jugendliches ganz besonders viel gestreichelt wurde.",
		"secret-moon": "Weil du dich oft abends um es gekümmert hast.",
	},
	// Hauptbildschirm mit Pflege am Ort (M2.4). Vorläufige Texte, nur für Vorlesehilfen und Hinweise.
	home: {
		// Nach einer Entwicklung, kurz über Mochipo (M2.7 b)
		moment: {
			evolved: "Neue Form: {form}",
			matured: "Erblüht!",
			aged: "Mochipo wird alt",
		},
		asleep: "Mochipo schläft",
		// Leiste der Bedürfnis-Blasen, für Vorlesehilfen
		needs: "Bedürfnisse",
		// Urlaubs-Modus (M2.10): Koffer mit den restlichen Tagen
		vacation: {
			one: "Urlaubs-Modus, noch {count} Tag",
			other: "Urlaubs-Modus, noch {count} Tage",
		},
		need: {
			hunger: "Hunger: in die Küche",
			mood: "Laune: auf die Wiese",
			clean: "Sauberkeit: ins Bad",
			sleep: "Schlaf: ins Zimmer",
		},
		level: {
			hunger: "Sattheit {level} von 4",
			mood: "Laune {level} von 4",
			clean: "Sauberkeit {level} von 4",
			sleep: "Kraft {level} von 4",
		},
		lightStillOn: "Mochipo schläft, das Licht ist noch an",
		back: "Zurück ins Zimmer",
		status: "Wie geht es Mochipo?",
		item: {
			meal: "Mahlzeit: zum Mund ziehen oder antippen",
			"meal-2": "Andere Mahlzeit: zum Mund ziehen oder antippen",
			snack: "Snack: zum Mund ziehen oder antippen",
			medicine: "Medizin: zum Mund ziehen oder antippen",
			sponge: "Schwamm: über Mochipo rubbeln oder antippen",
			ball: "Ball: zu Mochipo werfen oder antippen",
			toy: "Ball: zu Mochipo werfen oder antippen",
			tree: "Blütenbaum: antippen, und die Blüten fallen",
			mat: "Turnmatte: antippen und mit Mochipo ein Kunststück üben",
			lampOn: "Licht ausmachen",
			lampOff: "Licht anmachen",
		},
		poop: "Häufchen wegmachen",
		blossoms: {
			count: "{caught} von {total} Blüten gefangen",
			// Rekord je Mochipo (AB2): beim Start klein, gefeiert, wenn er fällt
			best: "Rekord: {count}",
			record: {
				one: "Neuer Rekord: {count} Blüte!",
				other: "Neuer Rekord: {count} Blüten!",
			},
			field:
				"Blüten fangen: ziehen oder neben Mochipo tippen, auch mit den Pfeiltasten",
		},
		egg: "Ei: Antippen hilft beim Schlüpfen",
		// Unsichtbarer Knopf für Tastatur und Vorlesehilfe (M4.2): wirkt wie ein Tipp auf Mochipo
		pet: "Mochipo streicheln",
		// Quengeln (M3.15, BD): Antippen heißt nachgeben, das ✕ daneben heißt Nein
		whine: {
			snack:
				"Mochipo quengelt: Es will naschen, obwohl es satt ist. Antippen heißt nachgeben.",
			"stay-up":
				"Mochipo quengelt: Es will weiterspielen statt schlafen. Antippen heißt nachgeben.",
			"no-bath":
				"Mochipo quengelt: Es will nicht gewaschen werden. Antippen heißt nachgeben.",
			"no-medicine":
				"Mochipo quengelt: Es will keine Medizin. Antippen heißt nachgeben.",
		},
		no: "Nein",
		notNow: "Nicht jetzt",
		// Fundstücke (M2.15 e): kurz über Mochipo, danach liegen sie im Zimmer vorn am Boden
		found: "Mochipo hat {find} gefunden!",
		finds: {
			"find-shell": "eine Muschel",
			"find-pebble": "einen glatten Stein",
			"find-feather": "eine Feder",
			"find-clover": "ein Kleeblatt",
			"find-marble": "eine Murmel",
			"find-star": "ein Sternchen",
			// Späte Funde, nur für Erwachsene (M3.23)
			"find-acorn": "eine Eichel",
			"find-button": "einen Knopf",
			"find-key": "einen kleinen Schlüssel",
			"find-seaglass": "ein Stück Meerglas",
		},
		// Seifenblasen im Bad (M2.15 a3)
		bubbles: {
			count: "{popped} von {total}",
			label: "{popped} von {total} Seifenblasen geplatzt",
			goal: { one: "Ab {count} gewonnen", other: "Ab {count} gewonnen" },
			pop: "Seifenblase: antippen, und sie platzt",
		},
		// Mochipos Wünsche (M2.15 b): Spiel-Wünsche per Tipp, die anderen durch Tun
		wishes: {
			pet: "Mochipo möchte gekrault werden. Tipp es an!",
			ball: "Mochipo möchte, dass du den Ball wirfst.",
			hide: "Mochipo möchte Verstecken spielen. Antippen und los!",
			blossoms: "Mochipo möchte Blüten fangen. Antippen und los!",
			bubbles: "Mochipo möchte Seifenblasen. Antippen und los!",
			snack: "Mochipo hätte gern einen Snack.",
			practice: "Mochipo möchte ein Kunststück üben. Antippen und los!",
			recipe: "Mochipo möchte kochen. Antippen und los!",
		},
		// Küchenspiel „Rezept“ (M3.23)
		recipe: {
			thinking: "Mochipo denkt an: {ingredient}",
			watch: "Gut aufpassen: Mochipo zeigt dir das Rezept",
			cook: "Jetzt du: die Zutaten in derselben Reihenfolge in den Topf",
			count: "{done} von {total}",
			label: "{done} von {total} Zutaten im Topf",
			add: "{ingredient} in den Topf",
			ingredients: {
				carrot: "Möhre",
				mushroom: "Pilz",
				tomato: "Tomate",
				broccoli: "Brokkoli",
			},
		},
		// Kleine Ereignisse (M2.17 Schritt 2)
		events: {
			bird: "Ein Vogel sitzt auf der Lampe. Antippen!",
			butterfly: "Ein Schmetterling flattert um Mochipo. Antippen!",
			dream: "Mochipo träumt noch. Antippen, und der Traum platzt.",
			ladybug: "Ein Marienkäfer sitzt auf Mochipo. Antippen!",
			jubilee: "Tag {day}! Mochipo feiert.",
		},
		// Kunststücke auf der Turnmatte (M2.17): im richtigen Moment tippen
		tricks: {
			field:
				"Kunststück üben: tippen, wenn Mochipo ganz tief eingesunken ist, auch mit der Leertaste",
			count: "Versuche dieser Übung",
			progress: {
				one: "{trick}: {count} von {total} Tagen geübt",
				other: "{trick}: {count} von {total} Tagen geübt",
			},
			learned: "{trick} gelernt!",
			again: "Heute schon geübt. Morgen geht es weiter!",
			almost: "Fast geschafft! Gleich noch mal?",
			fun: "Nur zum Spaß",
		},
		// Verstecken auf der Wiese (M2.15 a2): Mochipos Wunsch und die drei Büsche
		hide: {
			count: "Verstecke dieser Runde",
			left: "Busch links",
			middle: "Busch in der Mitte",
			right: "Busch rechts",
		},
		unsaved: "Dieser Browser speichert das Spiel nicht.",
		// Einmaliger Hinweis aufs Installieren (CO, Philipp 2026-12-20). Ehrlich und sehr kurz (die Karte soll
		// das Ei nicht verdecken), ohne zu drängen:
		// „Im Browser spielen“ ist gleichwertig. „Teilen“ und „Zum Home-Bildschirm“ heißen so, wie Safari sie nennt
		install: {
			ios: {
				title: "Mochipo als App",
				// Ohne „Safari“ und ohne Versprechen (Philipp, 2026-12-20): Die Karte kommt in jedem Browser auf
				// iPhone und iPad; belegt ist das Löschen nur für Safari
				text: "Im Browser kann dein Spielstand nach einer Woche ohne Besuch verloren gehen. Besser als App:",
				share: "Teilen",
				add: "Zum Home-Bildschirm",
				// Nur für alle, die schon ein Album haben: Safari und die App haben getrennte Speicher
				fresh: "Die App beginnt neu, dein Album bleibt im Browser.",
			},
			android: {
				title: "Mochipo als App",
				// Nur, was die App dem Tab voraushat: „ohne Netz“ geht auch im Tab, „Vollbild“ stimmt nicht ganz
				text: "Als App spielt es sich am schönsten: ohne Browser-Leiste, direkt vom Startbildschirm.",
			},
			browser: "Im Browser spielen",
		},
		// Unlesbarer Spielstand (M2.13): nichts ist gelöscht, neu anfangen nur nach Rückfrage
		broken: {
			title: "Etwas ist durcheinander",
			text: "Der Spielstand lässt sich nicht lesen. Es wurde nichts gelöscht.",
			startOver: "Neu anfangen",
			sure: "Mochipo beginnt dann mit einem neuen Ei. Deine Erinnerungen und entdeckten Formen bleiben.",
			cancel: "Abbrechen",
			confirm: "Neues Ei",
		},
		// Erinnerungskarte nach dem Abschied (M2.7 c). Platzhalter, die Ursache sanft gesagt
		farewell: {
			title: "In Erinnerung",
			days: {
				one: "Mochipo war {count} Tag bei dir.",
				other: "Mochipo war {count} Tage bei dir.",
			},
			hunger: "Am Ende hatte es zu lange Hunger.",
			sickness: "Eine Krankheit war zu schwer für es.",
			oldAge: "Es ist alt geworden und friedlich eingeschlafen.",
			thanks: "Danke, dass du dich um es gekümmert hast.",
			tricks: "Kunststücke: {list}.",
			newEgg: "Neues Ei",
			back: "Zurück",
		},
		// Nur unter /?zeitraffer sichtbar, für Entwickler
		timelapse: {
			label: "Zeitraffer",
			speed: "×{speed}",
			// Vorführung ohne Folgen für den Spielstand (M2.7, Q8)
			moments: "Moment zeigen",
			hatch: "Schlüpfen",
			evolve: "Entwicklung",
			mature: "Erblühen",
			age: "Altwerden",
			farewell: "Abschied",
			// Die beiden Karten des einmaligen Hinweises aufs Installieren zum Ansehen (CO)
			hintIos: "Hinweis iPhone",
			hintAndroid: "Hinweis Android",
			clock: "Spielzeit:",
			// Löscht Spielstand und Uhr des Zeitraffers, neues Ei (Frage N, Variante b)
			restart: "Neu beginnen",
			restartSure: "Wirklich neu?",
		},
	},
	// Namen der Kunststücke (M2.17), in der Reihenfolge von `TRICKS`
	trick: {
		roll: "Purzelbaum",
		pancake: "Pfannkuchen",
		star: "Sternsprung",
		tower: "Turm",
		wobble: "Wackeltanz",
		double: "Doppelsalto",
	},
	// Bisherige Gefährten (M2.7 c). Platzhalter
	companions: {
		memories: "Erinnerungen",
		none: "Noch keine. Hier erscheint jedes Mochipo, wenn es sich verabschiedet hat.",
		days: { one: "{count} Tag", other: "{count} Tage" },
		forms: "Formen: {seen} von {all} entdeckt",
		// Fotoalbum (M3.20, CK4): Seiten je Stufe, oben als Reiter mit Symbol und Fortschritt
		pages: "Seiten des Albums",
		secrets: "Geheim",
		progress: "{seen}/{all}",
		// Für Vorlesehilfen statt des Bruchs am Reiter
		progressSpoken: "{seen} von {all} entdeckt",
		memoriesSpoken: {
			one: "{count} Erinnerung",
			other: "{count} Erinnerungen",
		},
		unseen: "noch nicht entdeckt",
		// Hinweise auf ungesehene Geheimformen (docs/konzept.md)
		secret: {
			"secret-moon": "etwas mit Mond und Sternen",
			"secret-heart": "etwas mit Herzen",
			"secret-star": "etwas mit einem Stern",
		},
	},
	// Status (M2.5): zu sehen sind Symbole und Zahlen, die Wörter sind für Vorlesehilfen
	status: {
		unnamed: "Mochipo",
		stages: "Stufe: {stage}",
		stagesProgress: "Stufe: {stage}, {percent} % geschafft",
		stage: {
			egg: "Ei",
			baby: "Baby",
			child: "Kind",
			teen: "Jugend",
			adult: "Erwachsen",
			bloom: "Erwachsen und erblüht",
			senior: "Senior",
		},
		age: {
			label: "Alter",
			egg: "Noch im Ei",
			hours: {
				zero: "Frisch geschlüpft",
				one: "{count} Stunde",
				other: "{count} Stunden",
			},
			days: { one: "{count} Tag", other: "{count} Tage" },
		},
		weight: {
			label: "Gewicht",
			grams: "{grams} g",
			light: "leicht",
			fine: "gut",
			round: "rundlich",
		},
		discipline: {
			label: "Erziehung",
			value: "{percent} %",
		},
	},
	// Kleine Zeile nach der Begrüßung (M2.8): nur Schönes, keine Versäumnisse. Platzhalter
	away: {
		slept: {
			one: "Mochipo hat eine Stunde geschlafen.",
			other: "Mochipo hat {count} Stunden geschlafen.",
		},
		sleeping: {
			one: "Mochipo schläft seit einer Stunde.",
			other: "Mochipo schläft seit {count} Stunden.",
		},
	},
} as const;
