/**
 * Referenz-Wörterbuch (Deutsch). Alle sichtbaren Texte der App stehen hier.
 * Regeln: src/i18n/README.md. Andere Sprachen müssen den Typ `Messages` erfüllen.
 */
export const de = {
	app: {
		name: "Mochipo",
	},
	// Beschreibung der Szene für Vorlesehilfen: der Ort, dazu der Zusatz, wenn das Licht aus ist
	scene: {
		place: {
			room: "Mochipos Zimmer",
			kitchen: "Mochipos Küche",
			bath: "Mochipos Bad",
			meadow: "Die Wiese vor dem Haus",
		},
		dark: "{place} im Dunkeln",
	},
	// Namen der Screens
	screen: {
		home: "Zuhause",
		status: "Status",
		companions: "Bisherige Gefährten",
		settings: "Einstellungen",
	},
	nav: {
		back: "Zurück",
	},
	// Einstellungen. Die Installation ist freiwillig und kommt fast ohne Text aus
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
		// Info-Seite, keine Rechtsberatung. Die E-Mail-Adresse ist für Menschen ausgeschrieben, nicht für Bots
		about: {
			title: "Info und Datenschutz",
			game: "Mochipo ist ein kleines Spiel für Familie und Freunde, ohne Werbung und ohne Konto. Es ist für alle Altersgruppen gedacht.",
			device:
				"Dein Spielstand bleibt auf diesem Gerät, im Speicher des Browsers. Niemand außer dir sieht ihn. Er bleibt dort, bis du die Website-Daten löschst oder der Browser aufräumt.",
			tracking:
				"Es gibt kein Tracking und keine Analyse. Das Spiel lädt nichts von fremden Servern.",
			host: "Die Seite liegt bei Vercel, einer Firma in den USA. Wie jeder Webserver verarbeitet Vercel dabei deine IP-Adresse. Das ist nötig, damit das Spiel bei dir ankommt und Bots draußen bleiben (berechtigtes Interesse, Art. 6 Abs. 1 f DSGVO). Dabei können Daten in die USA gelangen. Wie lange Vercel sie aufhebt, bestimmt Vercel. Die Abwehr von Bots kann ein technisch nötiges Cookie setzen.",
			offline:
				"Damit Mochipo auch ohne Netz startet, speichert der Browser die App und die gebrauchten Bilder.",
			rights:
				"Fragen zu deinen Daten, oder soll etwas gelöscht werden? Schreib mir einfach eine E-Mail. Hilft das nicht, ist die Datenschutzbehörde für dich da.",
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
	/*
	 * Namen der Formen: Spitznamen, die den Grund verraten. Für die Übersetzung: Das sind Wortspiele für Kinder. Nicht wörtlich übersetzen, sondern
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
	 * Warum Mochipo diese Form bekommen hat: klein unter dem Namen, bei der Entwicklung und
	 * in der Galerie. Ein Kind soll verstehen, was es beim nächsten Mal anders machen kann. Sprich
	 * den Spieler mit „du“ an (in Sprachen mit Höflichkeitsform die vertraute Form), Mochipo mit „es“.
	 * Freundlich, nie tadelnd. Was gemeint ist: „Blüten fangen“ (der Ball zählt kaum), Verstecken,
	 * Seifenblasen im Bad, Kunststücke auf der Turnmatte, Streicheln, Kochen und Naschen.
	 */
	formReason: {
		"child-balanced": "Ihr habt von allem ein bisschen gemacht.",
		"child-lively":
			"Weil ihr viel Blüten gefangen und Verstecken gespielt habt.",
		"child-gentle":
			"Weil es viel gestreichelt wurde, gern nascht oder schön brav ist.",
		"child-splashy": "Weil es gern Seifenblasen fängt oder Kunststücke übt.",
		"teen-balanced": "Ihr habt von allem ein bisschen gemacht.",
		"teen-wild":
			"Weil ihr viel Blüten gefangen habt – und es manchmal frech ist.",
		"teen-gentle": "Weil es viel gestreichelt wurde und brav ist.",
		"teen-round": "Weil es gern nascht und mit dir kocht.",
		"teen-explorer":
			"Weil ihr viel Verstecken gespielt oder Kunststücke geübt habt.",
		"teen-splashy": "Weil ihr so oft im Bad Seifenblasen gefangen habt.",
		"adult-playful": "Weil ihr am liebsten Blüten gefangen habt.",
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
	/*
	 * Wie `formReason`, aber für ein Mochipo, bei dem die angeborene Begabung den Ausschlag gab,
	 * nicht das Spielen: Jedes Mochipo hat eine, zufällig vom Ei an.
	 */
	giftReason: {
		nimble: "Das ist ihm angeboren: Es will immer hüpfen und Blüten fangen.",
		curious: "Das ist ihm angeboren: Es ist von klein auf neugierig.",
		waterbaby: "Das ist ihm angeboren: Es ist eine echte Wasserratte.",
		diligent: "Das ist ihm angeboren: Es turnt für sein Leben gern.",
		cuddly: "Das ist ihm angeboren: Es kuschelt für sein Leben gern.",
		gourmet: "Das ist ihm angeboren: Es ist ein echter Genießer.",
	},
	// Hauptbildschirm mit Pflege am Ort: Blasen, Gegenstände, Spiele, Zeilen über Mochipo und Karten
	home: {
		// Nach einer Entwicklung, kurz über Mochipo
		moment: {
			evolved: "Neue Form: {form}",
			matured: "Erblüht!",
			aged: "Mochipo wird alt",
		},
		asleep: "Mochipo schläft",
		// Leiste der Bedürfnis-Blasen, für Vorlesehilfen
		needs: "Bedürfnisse",
		// Urlaubs-Modus: Koffer mit den restlichen Tagen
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
		// Füllstand der Blase mit einem Zusatz, für Vorlesehilfen: „Kraft 2 von 4. Mochipo schläft“
		levelNote: "{level}. {note}",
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
			count: "Punkte: {points}, Herzen: {lives}",
			// Nur für Vorlesehilfen: Angesagt werden verlorene Herzen und der Sieg, nicht jede Blüte
			lives: { one: "Noch {count} Herz", other: "Noch {count} Herzen" },
			enough: "Genug gefangen, gewonnen!",
			// Rekord je Mochipo: beim Start klein, gefeiert, wenn er fällt
			best: "Rekord: {count}",
			record: "Neuer Rekord: {count}!",
			field:
				"Blüten fangen: ziehen oder neben Mochipo tippen, auch mit den Pfeiltasten",
		},
		egg: "Ei: Antippen hilft beim Schlüpfen",
		// Unsichtbarer Knopf für Tastatur und Vorlesehilfe: wirkt wie ein Tipp auf Mochipo
		pet: "Mochipo streicheln",
		// Nach dem Nachgeben beim Baden: Der Schwamm trägt ein ✕, das hier hören Vorlesehilfen dazu
		unwilling:
			"Mochipo will gerade nicht gewaschen werden. Später geht es wieder.",
		// Quengeln: Antippen heißt nachgeben, das ✕ daneben heißt Nein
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
		// Fundstücke: kurz über Mochipo, danach liegen sie im Zimmer
		found: "Mochipo hat {find} gefunden!",
		finds: {
			"find-shell": "eine Muschel",
			"find-pebble": "einen glatten Stein",
			"find-feather": "eine Feder",
			"find-clover": "ein Kleeblatt",
			"find-marble": "eine Murmel",
			"find-star": "ein Sternchen",
			// Späte Funde, nur für Erwachsene; sie stehen auf dem Wandbrett
			"find-acorn": "eine Eichel",
			"find-button": "einen Knopf",
			"find-key": "einen kleinen Schlüssel",
			"find-seaglass": "ein Stück Meerglas",
		},
		// Seifenblasen im Bad
		bubbles: {
			count: "{popped} von {total}",
			label: "{popped} von {total} Seifenblasen geplatzt",
			goal: { one: "Ab {count} gewonnen", other: "Ab {count} gewonnen" },
			pop: "Seifenblase: antippen, und sie platzt",
			big: "Große Seifenblase: antippen, und sie nimmt die anderen in der Nähe mit",
		},
		// Mochipos Wünsche: Spiel-Wünsche per Tipp, die anderen durch Tun
		wishes: {
			pet: "Mochipo möchte gekrault werden. Tipp es an!",
			ball: "Mochipo möchte, dass du den Ball wirfst.",
			hide: "Mochipo möchte Verstecken spielen. Antippen und los!",
			blossoms: "Mochipo möchte Blüten fangen. Antippen und los!",
			bubbles: "Mochipo möchte Seifenblasen. Antippen und los!",
			snack: "Mochipo hätte gern einen Snack.",
			practice: "Mochipo möchte auf die Turnmatte. Antippen und los!",
			recipe: "Mochipo möchte kochen. Antippen und los!",
			mirror:
				"Mochipo möchte vor dem Spiegel Gesichter machen. Antippen und los!",
		},
		// Küchenspiel „Rezept“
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
		// Spiegelspiel im Bad: Gesichter nachmachen
		mirror: {
			start: "Spiegel: Gesichter nachmachen",
			watch: "Schau genau hin!",
			copy: "Mach es nach!",
			own: "Und jetzt dein eigenes Gesicht!",
			count: "Gesichter dieser Runde",
			done: "Fertig: in den Spiegel schauen",
			shows: "Mochipo zeigt: Augen {eyes}, Mund {mouth}",
			now: "Augen {eyes}, Mund {mouth}",
			right: "Richtig!",
			wrong: "Nicht ganz. Es war: Augen {eyes}, Mund {mouth}",
			turnEyes: "Augen ändern, jetzt {eyes}",
			turnMouth: "Mund ändern, jetzt {mouth}",
			eyes: {
				open: "offen",
				happy: "fröhlich",
				closed: "zu",
				wet: "feucht",
				squint: "zugekniffen",
			},
			mouths: {
				smile: "lächelnd",
				grin: "lachend",
				round: "weit offen",
				tiny: "klein und offen",
				flat: "gerade",
				frown: "traurig",
			},
		},
		// Kleine Ereignisse; Wetter wie Schnee, Blätter und Regen kommt ohne Text aus
		events: {
			bird: "Ein Vogel sitzt auf der Lampe. Antippen!",
			butterfly: "Ein Schmetterling flattert um Mochipo. Antippen!",
			dream: "Mochipo träumt noch. Antippen, und der Traum platzt.",
			ladybug: "Ein Marienkäfer sitzt auf Mochipo. Antippen!",
			jubilee: "Tag {day}! Mochipo feiert.",
		},
		// Kunststücke auf der Turnmatte: im richtigen Moment tippen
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
			// Die Kür: ist alles gelernt, jeden Tag eine andere Folge aus den Kunststücken
			recital: "Die Kür von heute",
			recitalDone: "Kür geschafft! Morgen gibt es eine neue.",
			recitalAgain: "Noch mal geschafft!",
		},
		// Verstecken auf der Wiese: die drei Büsche
		hide: {
			count: "Verstecke dieser Runde",
			left: "Busch links",
			middle: "Busch in der Mitte",
			right: "Busch rechts",
		},
		// Das Speichern klappt gerade nicht, das Spiel versucht es weiter
		unsaved: "Speichern klappt gerade nicht. Bitte offen lassen!",
		// Bewusst ohne Speicher gespielt
		unstored: "Dieses Spiel wird nicht gespeichert.",
		// Einmaliger Hinweis aufs Installieren. Ehrlich und sehr kurz (die Karte soll das Ei nicht
		// verdecken), ohne zu drängen: „Im Browser spielen“ ist gleichwertig. „Teilen“ und
		// „Zum Home-Bildschirm“ heißen so, wie Safari sie nennt
		install: {
			ios: {
				title: "Mochipo als App",
				// Ohne „Safari“ und ohne Versprechen: Die Karte kommt in jedem Browser auf iPhone und
				// iPad; belegt ist das Löschen nur für Safari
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
		// Der Speicher ließ sich beim Start nicht öffnen, auf dem iPhone meist nur vorübergehend
		unreachable: {
			title: "Mochipo schläft noch tief",
			text: "Der Spielstand lässt sich gerade nicht öffnen. Es wurde nichts gelöscht.",
			help: "Klappt es nicht: das Spiel ganz schließen und neu öffnen.",
			tryAgain: "Erneut versuchen",
			play: "Ohne Speichern spielen",
		},
		// Unlesbarer Spielstand: nichts ist gelöscht, neu anfangen nur nach Rückfrage
		broken: {
			title: "Etwas ist durcheinander",
			text: "Der Spielstand lässt sich nicht lesen. Es wurde nichts gelöscht.",
			startOver: "Neu anfangen",
			sure: "Mochipo beginnt dann mit einem neuen Ei. Deine Erinnerungen und entdeckten Formen bleiben.",
			cancel: "Abbrechen",
			confirm: "Neues Ei",
		},
		// Erinnerungskarte nach dem Abschied, die Ursache sanft gesagt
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
			// Vorführung ohne Folgen für den Spielstand
			moments: "Moment zeigen",
			hatch: "Schlüpfen",
			evolve: "Entwicklung",
			mature: "Erblühen",
			age: "Altwerden",
			farewell: "Abschied",
			// Die beiden Karten des einmaligen Hinweises aufs Installieren zum Ansehen
			hintIos: "Hinweis iPhone",
			hintAndroid: "Hinweis Android",
			clock: "Spielzeit:",
			// Löscht Spielstand und Uhr des Zeitraffers, neues Ei
			restart: "Neu beginnen",
			restartSure: "Wirklich neu?",
		},
	},
	// Namen der Kunststücke, in der Reihenfolge von `TRICKS`
	trick: {
		roll: "Purzelbaum",
		pancake: "Pfannkuchen",
		star: "Sternsprung",
		tower: "Turm",
		wobble: "Wackeltanz",
		double: "Doppelsalto",
	},
	// Bisherige Gefährten: das Fotoalbum
	companions: {
		memories: "Erinnerungen",
		none: "Noch keine. Hier erscheint jedes Mochipo, wenn es sich verabschiedet hat.",
		days: { one: "{count} Tag", other: "{count} Tage" },
		// Zeile unter dem Namen einer Erinnerung: wie lange es da war und wann es ging
		line: "{days} · {date}",
		forms: "Formen: {seen} von {all} entdeckt",
		// Seiten je Stufe, oben als Reiter mit Symbol und Fortschritt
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
	// Status: zu sehen sind Symbole, Zahlen und das Alter; die übrigen Wörter sind für Vorlesehilfen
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
			spoken: "Alter: {age}",
			egg: "Noch im Ei",
			hours: {
				zero: "Frisch geschlüpft",
				one: "{count} Stunde",
				other: "{count} Stunden",
			},
			days: { one: "{count} Tag", other: "{count} Tage" },
		},
		weight: {
			spoken: "Gewicht: {weight}, {band}",
			grams: "{grams} g",
			light: "leicht",
			fine: "gut",
			round: "rundlich",
		},
		discipline: {
			spoken: "Erziehung: {percent} %",
		},
		// Was Mochipo gerade am liebsten mag; davon hängt ab, wie es sich entwickelt
		likes: {
			label: "Mag gerade besonders",
			none: "Noch von allem etwas",
			nimble: "Blüten fangen",
			curious: "Verstecken",
			waterbaby: "Seifenblasen",
			diligent: "Kunststücke",
			cuddly: "Kuscheln",
			gourmet: "Leckereien",
		},
	},
	// Kleine Zeile nach der Begrüßung: nur Schönes, keine Versäumnisse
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
