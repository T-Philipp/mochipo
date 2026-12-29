# Entscheidungen

Hier steht, was heute gilt und warum. Die Regeln im Einzelnen stehen in `docs/konzept.md`, Look und Abläufe in `docs/design.md`; hier stehen die Entscheidungen und ihre Gründe. Alle Entscheidungen trifft Philipp. Neues kommt mit Datum in den passenden Abschnitt; Überholtes wird ersetzt statt durchgestrichen, der Verlauf steht in der Git-Historie.

Zahlen nennt dieses Dokument nur, wo sie zur Entscheidung gehören. Verbindlich sind die Werte in `src/core/balance.ts`; bis Version 1 sind sie Platzhalter, die der Lebenslauf-Simulator und die Testwoche einstellen.

## Leitlinien und Zusammenarbeit

**Philipp entscheidet, Claude baut.** Nur Claude arbeitet am Projekt (Chat, Claude Code, Fable am Arbeits-Mac), nie zwei Sitzungen parallel, direkt auf `main`. `CLAUDE.md` ist die einzige Regeldatei, das Repository die einzige Quelle der Wahrheit; `docs/stand.md` und `docs/roadmap.md` werden in jeder Sitzung nachgeführt. *Warum:* Arbeit auf mehreren Geräten ohne Kontextverlust, keine Branch- und Belegungsregeln nötig.

**Jede Tatsache an einer Stelle** (2026-12-21). Regeln und Mechanik im Konzept, Look, Abläufe und Klang im Design, Gründe im Entscheidungslog, Technik in den READMEs neben dem Code, Aufgeschobenes in `docs/roadmap.md` oder unter „Spätere Versionen“ in `docs/konzept.md`. Bilder einzelner Meilensteine liegen nicht im Repo. *Warum:* Nach dem großen Aufräumen ist Mochipo eine Beta vor dem Release; Claude soll sofort den Überblick haben und weiterarbeiten können, ohne das ganze Projekt im Kontext zu brauchen. Doppelt Geführtes läuft auseinander.

**Strikte Reihenfolge.** Aufgaben laufen in der Reihenfolge der Roadmap; nichts beginnt, bevor alles davor erledigt ist. Die Reihenfolge bleibt, der Inhalt einer Aufgabe darf sich ändern. *Warum:* klarer, vorhersehbarer Fortschritt.

**Hinterfragen statt festnageln.** Balancing und Details sind bis Version 1 vorläufig. Zu Beginn jeder Aufgabe wird gefragt: „Macht das so Sinn? Macht es Spaß?“, mit Alternativen, auch gegen frühere Festlegungen. Einzelheiten entscheidet Philipp, wenn sie anstehen und er sie sehen kann, nicht auf Vorrat; bis dahin gelten Annahmen als Platzhalter. *Warum:* lieber hinterfragen und umbauen, als früh eine falsche Richtung festlegen.

**Erweiterbarkeit.** Nichts wird so gebaut, dass spätere Änderungen wehtun, auch wenn schon jemand spielt. Neue Animationen, Stufen, Formen, Skins, Accessoires, Spiele, Gerichte und Orte kommen als Daten und Bilder dazu, ohne Umbau und ohne dass Spielstände brechen. *Warum:* „Version 1 muss nicht perfekt sein, aber das Grundgerüst muss tragen.“ Daraus folgen sechs Regeln:

1. **Der Kern kennt keine Darstellung.** Er liefert Zustand und Charakterzüge („müde, verschmust“), keine Animationen, Augenzustände oder Effekte. Die Szene übersetzt das in einen Ausdruck. So lässt sich der Ausdruck jederzeit umbauen, ohne Spielstände anzufassen.
2. **Inhalte sind Daten.** Formen, Stufen, Entwicklungsregeln, Beschäftigungen, Orte, Stimmungen, Animationen, Effekte, Skins und Accessoires stehen in Katalogen, nicht in if-Kaskaden. Ein neuer Eintrag plus Bilder genügt.
3. **Stufen sind nicht fest verdrahtet.** Der Entwicklungsbaum ist ein Graph aus Formen mit Übergängen. Eine weitere Stufe oder eine zweite Reifung ist ein neuer Knoten, kein Umbau. Kein Code verlässt sich darauf, dass es genau sechs Stufen gibt (`checkCatalog` prüft den Katalog, Tests ergänzen eine Form und eine Stufe nur über Daten).
4. **Spielstände speichern stabile Namen.** Gespeichert werden IDs wie `form: "child-lively"`, nie Dateipfade, Positionen in Listen oder Animationsnamen. IDs sind überall englisch, klein geschrieben und mit Bindestrich getrennt; die sichtbaren Namen kommen aus den Übersetzungen. IDs werden nie umbenannt oder wiederverwendet. Kennt eine ältere oder neuere Version eine ID nicht, fällt sie auf einen Ersatz zurück, statt abzustürzen (`formOf`, `stageOf`); fremde Felder bleiben beim Speichern erhalten.
5. **Alles Gespeicherte trägt eine Version.** Schema-Version mit Migrationen für die Datenbank, Regelversion im Snapshot (neue Regeln gelten ab jetzt, nie rückwirkend), Versionsnummer im Format der Ebenen.
6. **Eine Figur ist eine Liste von Ebenen.** Das Format beschreibt je Form beliebig viele Ebenen samt Art (mit dem Körper verformt oder starr an einem Ankerpunkt) und benannte Ankerpunkte. Ein Skin tauscht Bilder, ein Accessoire ist eine weitere Ebene. Unbekannte Arten werden übersprungen.

**Nichts Zugesagtes geht verloren.** Was Philipp gutheißt, verschiebt oder auf „später“ legt, bekommt im selben Commit eine offene Checkbox in `docs/roadmap.md` oder einen Eintrag unter „Spätere Versionen“ in `docs/konzept.md`. Jeder Prüfpunkt und jeder Meilenstein-Abschluss beginnt mit diesem Abgleich. *Warum:* „Dass ich die Idee gutgeheißen habe, sie aber nie weiter verfolgt wurde, sollte nicht vorkommen.“

**Abgenommen ist nicht festgelegt.** Solange das Spiel in Entwicklung ist, ist nichts in Stein gemeißelt, auch keine abgenommene Optik. Lücken in erledigten Aufgaben werden gleich nachgeholt. *Warum:* Was als abgeschlossen gilt, geht sonst unter.

**Neue Bilder gleich richtig in Blender.** Keine gezeichneten Platzhalter für Gegenstände, Figuren oder Effekte; ein Gegenstand erscheint erst mit seinem Bild aus Blender. *Warum:* „Weshalb jetzt Platzhalter bauen und in 30 Minuten alles abreißen und neu bauen?“

**Erst anhören und ansehen, dann pushen.** Klang und alles, was sich nur mit Augen und Ohren beurteilen lässt, zeigt Claude erst lokal, mit Varianten; gepusht wird, wenn Philipp gehört oder gesehen hat. *Warum:* Klang lässt sich nicht aus Code oder Bildschirmfotos beurteilen.

**Keine Prüfungen am Gerät auf Vorrat.** Was am Gerät funktionieren sollte, wird angenommen; die Testwoche zeigt, ob es stimmt. *Warum:* „Aber wir können doch davon ausgehen, dass es funktioniert.“ Ein Speichertest am iPhone hätte eine Woche gedauert und nur Bekanntes gezeigt; ein iPhone hat Philipp nicht zur Hand.

**Liebe zum Detail.** Nichts wird „billig reingeworfen“; auch Einstellungen und Karten dürfen schick aussehen. *Warum:* „Liebe zum Detail ist Kern des Spiels.“

**Nahtlos im Spiel.** Spiele, Schlüpfen, Entwicklung und Abschied spielen in der Szene, ohne eigene Seite, ohne harten Wechsel, ohne Überschrift. Die Szene mit Mochipo bleibt stehen. *Warum:* „Soll ja alles nahtlos sein.“

**Fortschritt erkennbar.** Unterschiede zwischen den Formen und der Fortschritt von Stufe zu Stufe sind auf einen Blick zu sehen. *Warum:* „Unterschiede und Fortschritt sind wichtig und sollen erkennbar sein. Das kann ein Motivationsfaktor sein.“

**Commits ohne Hinweis auf Claude.** Keine `Co-Authored-By`-Zeile; `.claude/settings.json` schaltet sie in Claude Code ab. *Warum:* GitHub zeigte „claude“ als zweiten Autor.

## Zielgruppe und Rahmen

**Zielgruppe.** Philipp, Familie und Freunde, Kinder eingeschlossen, ab etwa acht Jahren. Alle können lesen, trotzdem funktioniert das Spiel ohne Lesen. Tippflächen mindestens 48 px; Flächen für Kleinkinder (2 × 2 cm) sind kein Muss. *Warum:* Ton und Darstellung kindgerecht.

**Name.** Mochipo heißt die App und die Tierart; die Adresse ist `mochipo.tavra.de`. Das einzelne Tier bekommt keinen eigenen Namen, es heißt Mochipo (das Feld `name` bleibt leer und für später da). *Warum:* kurz, frei, klingt nach Hüpfen; „dadurch prägt sich auch der App-Name mehr ein – wie bei Tamagotchi auch“.

**Ein Tier je Gerät.** Genau ein Mochipo. *Warum:* einfach, wie das Original.

**Kein Server, keine Anmeldung.** Alles läuft lokal im Browser. *Warum:* keine Betriebskosten, keine Angriffsfläche.

**Kein Export und Import.** Mochipo lebt in seinem Gerät. Wer das Gerät wechselt oder auf dem iPhone von Safari in die installierte App umzieht, beginnt neu. Bei einem unlesbaren Spielstand gibt es „Neu anfangen“; Erinnerungen, entdeckte Formen und Einstellungen bleiben. *Warum:* „Das führt ja fast schon dazu, sich eine Kopie eines ‚besseren‘ Mochipo eines Klassenkameraden zu laden.“ Kein Hash verhindert das, die Datei wäre echt.

**Nicht in Version 1:** Push-Nachrichten (Entscheidung nach der Testwoche), Umzugs-Code, Besuche zwischen Tieren, Konten, Werbung, Tracking, SEO. Ein Skript- oder Roboter-Feature gibt es nie. *Warum:* Ohne Server geht weder Push noch Umzug zuverlässig; Programmier-Features sind nicht kindgerecht.

**Push-Nachrichten, vorgesehener Weg.** Kommt Push, dann als kleiner Dienst mit anonymem Fahrplan: Das Gerät schickt nur seine Push-Adresse und die Zeitpunkte aus `predict()`, der Text entsteht im Service Worker. Kein Sync, keine Konten, kein Spielstand auf dem Server. Service Worker, IndexedDB und `predict()` bleiben dafür im Plan. *Warum:* So bleibt Push eine eigene Aufgabe statt eines Umbaus.

**Nur für Menschen.** `robots.txt` sperrt alles, Header `X-Robots-Tag: noindex, nofollow`. Vercel-Firewall: „AI Crawlers“ und „AI Assistants“ auf Deny, „Bot Protection“ auf Challenge; Such- und Archiv-Crawler sperrt eine Route in `vercel.json`. Kein Tracking, keine Analyse, keine Ressourcen von fremden Servern. *Warum:* nur Menschen, auch keine KI-Assistenten. Challenge statt Deny, damit echte Besucher bei einer Fehlerkennung durchkommen.

**Firewall-Ausnahme für statische Dateien.** In der Vercel-Firewall gibt es eine Regel „Bypass“ für die statischen Dateien (nur im Dashboard, nicht in `vercel.json`). Zusätzlich merkt sich der Service Worker eine Challenge; die App lädt beim nächsten Wegsehen neu, der Seitenaufruf geht dann übers Netz. Bei einem hängenden Gerät nie „Website-Daten löschen“ raten. *Warum:* Nach einem Start aus dem Speicher sperrte die Challenge alles Nachladen (Galerie, neue Bilder); „Website-Daten löschen“ löscht den Spielstand.

**KI-Training bei Vercel aus.** Der Schalter „Improve models with my data“ ist aus (geprüft).

**Repository öffentlich.** Open Source auf GitHub (`T-Philipp/mochipo`). *Warum:* Bots dürfen den Code sehen; die Sperre der Seite heißt „kein SEO, kein Bot-Traffic“, nicht „geheim“.

**Deploy.** Jeder Push auf `main` geht live nach `mochipo.tavra.de`, auch in der Testwoche; kein Tag, kein Release-Branch. Bei größerem Nutzerkreis vielleicht später Pull Requests mit voller CI vor dem Merge. *Warum:* „Wir bleiben bei jedem Push nach main.“ „Auch nach V1 werde ich ständig daran rumbasteln.“

**Info und Datenschutz.** Der Text unter „Info und Datenschutz“ in den Einstellungen (`settings.about` in `src/i18n/de.ts`) nennt auch Altersgruppe, Speicherdauer, Rechtsgrundlage, Vercel in den USA, Kontakt für Fragen und Löschen und die Datenschutzbehörde, bewusst im Ton des Spiels statt mit jedem Recht einzeln (Philipp: Die Aufzählung „klingt echt doof“; ergänzt 2026-12-22, nicht rechtlich geprüft); ein Impressum mit Anschrift kommt nicht dazu. Kontakt: Name und E-Mail als Text „philipp [at] tavra [punkt] de“, ohne `mailto`-Link. Kommt Push, liegt erstmals etwas auf einem Server, dann wird der Text ergänzt. *Warum:* „Ich bin kein Anwalt, aber nach meinem Verständnis ist das so auf jeden Fall ausreichend.“ Zur E-Mail: „E-Mail als Kontakt reicht, aber für Menschen, nicht Bots.“ Der eigentliche Schutz ist, dass die Seite nur per JavaScript entsteht und Crawler gesperrt sind.

**Keine Alterskennzeichnung als Popup, Link in der README bleibt.** Beim Start erscheint kein Hinweis auf eine Altersstufe, und `README.md` verlinkt das Spiel weiter. *Warum:* Philipp kennt so etwas aus keinem Spiel. Bekannt ist dabei: § 5c Abs. 3 JMStV verlangt seit 01.06.2026 bei Spielen im Netz eine wahrnehmbare Alterseinstufung vor oder mit Beginn, ohne erkennbare Ausnahme für private Angebote (nachgelesen 2026-12-22, keine Rechtsberatung).

**Speicher auf dem iPhone.** Keine Speicher-Prüfung am Gerät (weder iPhone noch Firefox). Wer am iPhone testet, ist gebeten, Mochipo zum Home-Bildschirm hinzuzufügen. Langfristig ist eine Einbindung in die Stores wohl der beste Weg. *Warum:* Dass Safari im Tab nach sieben Tagen Browser-Nutzung ohne Besuch löscht, ist eine Regel des Browsers, kein Fehler; die installierte App zählt nur ihre eigene Nutzung. „Die haben dafür zu sorgen, genauso gut zu laufen.“

**Ausfall des Speichers** (Philipp, 2026-12-29). Lässt sich der Speicher nicht öffnen, legt das Spiel nie von selbst ein neues Ei: Es versucht es mehrmals und zeigt dann eine Karte mit „Erneut versuchen“; ohne Speichern spielt nur, wer es bewusst wählt. Scheitert das Speichern, verbindet es neu und holt alles nach. Solange etwas nur im Arbeitsspeicher steht, lädt die Seite nicht still neu; eine neue Version übernimmt nur, wenn die App verspricht, dass alles gespeichert ist. *Warum:* Safari verliert auf dem iPhone manchmal die Verbindung, die Daten sind dann meist noch da; ein neues Ei sah aus wie ein verlorenes Mochipo.

**Dauerhafter Speicher.** Um dauerhaften Speicher bittet die App erst, wenn das erste Ei geschlüpft ist.

**Play Store.** Kein Ziel für Version 1, aber möglich (etwa als Trusted Web Activity); vorzuhalten ist nichts außer der PWA selbst. Dann muss `/.well-known/assetlinks.json` an der Challenge vorbei. *Warum:* nichts verbauen.

## Spielregeln

### Werte und Pflege

**Sechs Werte, sieben Handlungen** (Tabelle und Liste in `docs/konzept.md`). Verborgen bleiben Pflegefehler, Zuwendung und Charakterzüge.

**Snack macht satt.** Ein Snack (Kuchen) macht satt und froh; sein Preis sind Gewicht, Flecken und in Mengen Krankheit. Ist die Sattheit voll, verweigert Mochipo die Mahlzeit, einen Snack nimmt es immer. *Warum:* „Essen hilft nicht gegen Hunger“ versteht kein Kind.

**Belohnen statt bestrafen.** Das Spiel soll oft geöffnet werden und belohnt das: Wer drin ist, hat immer etwas zu tun. Abwesenheit wird nicht bestraft. *Warum:* „Ein Kind, das in der Schule kein Handy nutzen darf, soll keinen Nachteil haben.“

**Ohne Besuch ruhiger.** Solange jemand da ist, sinken Sattheit und Laune dreimal so schnell, sonst halb so schnell. Häufchen, Schlaf und die Fristen der Pflegefehler bleiben davon unberührt. „Da“ ist, wer in den letzten fünf Minuten etwas getan hat; die App vermerkt alle zwei Minuten einen Besuch, solange sie sichtbar ist. *Warum:* Wer drin ist, hat etwas zu tun; wer weg ist, findet kein ausgehungertes Mochipo.

**Ohne Besuch passiert wenig.** Pflegefehler sind gedeckelt: höchstens einer je Art und Tag. Quengeln wartet bis zum nächsten Besuch und kostet in der Abwesenheit nichts. Ziel: Wer dreimal am Tag schaut, pflegt gut; Vernachlässigung entsteht erst über Tage; seltene Formen gibt es nur bei sehr guter Pflege. *Warum:* So hat es sich beim Original angefühlt.

**Emotionen erklären das Spiel.** Was eine Handlung bewirkt, zeigt Mochipo über seine Emotionen; wer es glücklich, aber dick füttern will, darf das und sieht die Folgen. Das Spiel erklärt sich beim Spielen, ohne Wiki. Kniffe, die man sich auf dem Schulhof erzählt, gehören dazu. *Warum:* wie bei Tamagotchi oder Pokémon.

**Häufchen kommen, während jemand da ist.** Das erste kurz nach dem Essen, die übrigen verteilt über den Besuch (Zeiten in `docs/konzept.md`). Im Zimmer liegen sie vorn links und rechts von Mochipo. Saubermachen geht auch im Schlaf, leise, ohne zu wecken. *Warum:* Dann gibt es bei jedem Besuch etwas zu tun, und kein Häufchen wird zum Pflegefehler, nur weil niemand da war. Philipp beim Spielen: drei Häufchen auf einmal, und er traf die Turnmatte statt der Häufchen.

### Pflegefehler

**Lange Fristen für Pflegefehler** (in `docs/konzept.md`, „Pflegefehler“). *Warum:* Mit 3 Stunden sammelte selbst „dreimal am Tag“ im Simulator 25 Fehler; wer vor der Schule oder Arbeit kommt, konnte nicht füttern. Längere Frist statt langsamerem Abbau, damit es bei jedem Besuch gleich viel zu tun gibt. Ein Pflegefehler ist kein Weltuntergang.

**Fehler steuern Gesundheit und Lebensdauer, nicht die Form.** Die Pflegequalität bestimmt, wie gesund und alt Mochipo wird; die Form bestimmt der Spielstil. Keine Form ist eine Strafe.

### Krankheit und Tod

**Krankheit als Folge.** Liegen gelassene Häufchen, zu viele Snacks und Hunger können krank machen, gewürfelt mit festem Zufall; Medizin heilt (Wahrscheinlichkeiten in `docs/konzept.md`). *Warum:* Bauchweh als Folge, aus der man lernt, statt Medizin als Pflicht; wer mäßig nascht, wird praktisch nie krank.

**Kritisch und Tod mit langen Fristen.** Erst kritisch, dann nach weiteren wachen Stunden der Tod; die Fristen ruhen im Schlaf, von der letzten Mahlzeit bis zum Tod vergehen rund drei Tage (Fristen in `docs/konzept.md`, „Tod“). *Warum:* Ein Arbeitstag ist ungefährlich, ein vergessenes Wochenende überlebt Mochipo kritisch, ein deutlicher Schreck. Den Tod gibt es für die, die es bewusst ignorieren.

**Der Tod bleibt.** Wer Mochipo bewusst ignoriert, kann es sterben lassen. Der Weg dahin ist unterhaltsam und bestraft nicht sofort: Emotionen wie „beleidigt“ zeigen, was los ist, Aufpäppeln darf Spaß machen. Am Lebensende stirbt Mochipo auch bei bester Pflege, als Senior und friedlich. Familienfreundlich dargestellt: Es schläft ein und wird zu einem Licht, kein Grab. *Warum:* Spannung wie im Original; „wer es quälen und sterben lassen möchte, darf das“.

### Schlaf und Licht

**Feste Schlafzeiten je Stufe** (Zeiten in `docs/konzept.md`, „Schlaf“), in Ortszeit, ohne Einstellung durch den Spieler. *Warum:* Wer vor der Schule oder Arbeit vorbeischaut oder abends spät nach Hause kommt, soll füttern können. Der Spieler macht nur das Licht aus.

**Ins Bett bringen.** Licht aus geht ab drei Stunden vor der Schlafzeit; im Dunkeln schläft Mochipo binnen einer Minute ein, mit kleinem Ritual, und schläft bis zum Morgen. Tagsüber lässt sich das Licht nicht ausmachen. Morgens geht es von selbst an. Müde sieht Mochipo nur in der letzten Stunde vor der Schlafzeit aus, dann lebendig müde (gähnt, reibt die Augen, nickt ein, will gekrault werden). *Warum:* Ein Kind mit früher Bettzeit darf nicht jeden Tag einen Pflegefehler bekommen; wer um 19 oder 20 Uhr zum letzten Mal kommt, bringt auch den Erwachsenen schon ins Bett. Mit drei Stunden Müdigkeit wäre Mochipo den ganzen Abend starr.

**Wachrütteln statt Wecken.** Schläft Mochipo beim Öffnen, schläft es weiter, höchstens ein Murmeln. Antippen rüttelt es kurz wach, ohne Folgen im Kern: Es blinzelt, grummelt, öffnet ein Auge und schläft weiter. Echtes Wecken mit Folgen frühestens nach der Testwoche, falls es jemand vermisst. *Warum:* Ein Mochipo, das im Schlaf auf nichts reagiert, wirkt tot; so ist nichts verbaut.

### Urlaubs-Modus

**Begrenzte Pause.** Schalter in den Einstellungen. Begrenzt auf einige Tage am Stück (`docs/konzept.md`), dann endet die Pause von selbst; nicht möglich, solange Mochipo kritisch ist. In der Pause altert Mochipo nicht und es passiert nichts (Darstellung in `docs/design.md`, „Urlaubs-Modus“). Lebenszeit und Uhrzeit sind im Kern getrennt. Eine Sperrfrist zwischen zwei Pausen gibt es noch nicht. *Warum:* Urlaub und Wochenenden ohne Gerät sollen nicht tödlich sein, der Tod bleibt ernst; nachträglich wäre die Trennung der Zeiten ein Umbau.

### Quengeln und Erziehung

**Erziehung hat Folgen.** Frech ist die Folge von Nachgeben und wird nicht als liebenswert dargestellt. Folgen sind natürlich, keine Strafe. *Warum:* „Was wird dem Kind mitgeteilt dadurch? Frech sein und Dinge tun, die nicht gut sind, gelten als liebevoll und positiv? Das möchte ich nicht rüberbringen.“ Und: „Erziehung ist wichtig, aber der Spaß am Spiel darf nicht verloren gehen.“

**Quengeln.** Mochipo quengelt, wenn es etwas will, das gerade nicht gut ist, in vier Lagen: satt und naschen, zur Schlafenszeit weiterspielen, schmutzig und nicht baden, krank und keine Medizin. Ist es satt, will es auch beim Ankommen manchmal naschen. Nach einem Quengeln ist eine Stunde Ruhe; im Schlaf endet jedes Quengeln. Die Quengelblase ist zackig und zeigt, was Mochipo lieber will: Kuchen beim Naschen, sonst den Ball. Dass Mochipo nach einer Pause bei fast jedem Besuch etwas will, ist gewollt. *Warum:* So erlebt jeder das Quengeln regelmäßig, und die Erziehung hängt vor allem am Umgang damit; wer öffnet, soll etwas zu tun haben. Ballspielen ist an sich nichts Schlechtes, darum hängt der Wunsch an der Lage.

**Nein und Nachgeben.** Neben jeder Wunschblase steht ein kleines ✕ ohne Text: Es ist Nein, beim freundlichen Wunsch ohne Folgen, beim Quengeln als Erziehung. Ein Tipp auf die Blase heißt immer Ja; beim Quengeln ist das Nachgeben, mit der natürlichen Folge (Gewicht; eine Stunde länger wach, morgens müde und schlechter gelaunt; der Fleck bleibt; länger krank) und ohne Herz. Nach einem Nein schmollt Mochipo kurz, beruhigt sich und hält den Kopf zum Loben hin. Keine Knöpfe für Loben und Schimpfen. *Warum:* „Bei einem Wunsch erfüllt man ihn durch einen Tipper, hier soll auf einmal bei derselben Geste das Gegenteil passieren – das geht nicht.“ Wegwischen kennt niemand, ein ✕ kennt jedes Kind.

**Erziehung aus vielen Faktoren.** Es zählt nur, was Mochipo etwas beibringt (Grenzen, Routinen, Ermutigung), nicht die reine Versorgung. Grenzen (Nein), Routinen und Ermutigung zählen je ein wenig, Nachgeben kostet mehr; Loben ist gedeckelt; zählt ein Faktor, steigt ein Sternchen auf (Faktoren und Zahlen in `docs/konzept.md`, Aktion 6). *Warum:* „Es soll nicht nur ‚loben nach einem Spiel‘ als Erziehung gelten, sondern viele Faktoren haben … Dann muss aber natürlich jeder einzelne Faktor weniger zählen.“ Nachgeben kostet mehr, als ein Nein bringt, sonst wird ein nachgiebiges Mochipo kaum frech. Ohne Deckel bliebe Loben der größte Hebel. Das Sternchen zeigt einem Kind, was zählt.

**Vielbesucher dürfen früh brav sein.** Dass jemand mit fünf Besuchen am Tag um Tag 7 bis 9 volle Erziehung hat, bleibt bis zur Auswertung der Testwoche so. *Warum:* „Das sind aber ja auch kontinuierliche Besuche ohne Fehler. Der Wert kann ja wieder sinken. Das ist doch vor allem für Kinder als Zielgruppe ein gutes Erfolgserlebnis.“

**Folgen niedriger Erziehung.** Mochipo quengelt öfter, lernt Kunststücke langsamer, verweigert bei der Pflege manchmal und braucht einen zweiten Versuch (nie unmöglich), und die Reifeform verlangt eine Mindest-Erziehung. Alles lässt sich mit Beharrlichkeit drehen. *Warum:* Handlungen haben Folgen für das spätere Leben, wie das Gewicht.

**Erziehung sinkt nicht ohne Zuwendung.** *Warum:* „Das klingt doof.“ Ein Abbau träfe nur die, die weg sind.

**Mochipo lacht nie aus.** Kein Spott, auch nicht nach einem verlorenen Spiel. *Warum:* „Ich will nicht ausgelacht werden.“

**Angeborenes Temperament mit Begabung** (Begabung 2026-12-28). Jedes Mochipo bringt aus seinem Startwert einen kleinen Zuschlag je Charakterzug und eine eigene Anfangserziehung mit, dazu eine Begabung: eine zufällige, viel stärker angeborene Vorliebe. Durch Pflege und Erziehung kommt man trotzdem überallhin. *Warum:* Abwechslung und Wiederspielwert; nicht jedes Mochipo beginnt gleich. „Wirklich doof wäre es, wenn dasselbe Kind, ähnlich spielend, bei einem neuen Spiel genau dasselbe bekommt.“ Vorher war das im Simulator bei jedem zweiten Ei so. Der Simulator misst es seitdem bei jedem Lauf (`docs/balancing.md`, „Vielfalt“). Gab die Begabung den Ausschlag, sagt das Spiel es bei der Entwicklung, statt ein Spielen zu nennen, das es nicht war. Laufende Mochipos bekommen ihre Begabung nachträglich, solange ihre Erwachsenenform offen ist (Annahme von Claude): Ohne sie würden sie im Simulator zu 46 % brav, mit ihr zu 16 %.

### Gewicht

**Gewicht mit Stoffwechsel, in Prozent vom Normalgewicht der Stufe.** Essen macht schwerer, Bewegung und Stoffwechsel bringen es zurück zum Normalgewicht, Hunger darunter (Zahlen in `docs/konzept.md`, „Gewicht mit Folgen“). *Warum:* Mit reinem Zunehmen wurde jedes Mochipo rundlich, auch bei guter Pflege; die Waage sagte nichts. In festen Gramm machte ein Kuchen ein Baby 40 % schwerer, einen Erwachsenen 7 %.

**Rundlich hat Folgen, freundlich.** Das Aussehen folgt dem Gewicht stufenlos. Ein rundliches Mochipo ist langsamer, hüpft niedriger, schnauft nach Spielen, nach einer Übungsrunde und nach einer Serie von Balltreffern; es hat nicht seltener Einfälle, sondern öfter solche, die zurückführen (Ball, Spiel). Nach einem Kuchen ist es schneller wieder hungrig und wird von Snacks eher krank. Das Gewicht zählt bei der Wahl der Form („rundlich“). Kein Spott, der Weg zurück ist sichtbar und macht Spaß. *Warum:* „Unterhalten statt Ertrag“: Seltener Einfälle hätten gelangweilt. Wer es dick füttern will, darf das und sieht die Folgen.

### Vorlieben und Formen

**Stil-Baum statt Fehlerleiter.** Die Form zeigt, wie man gespielt hat. Verdeckte Charakterzüge aus dem Spielstil bestimmen die Form bei jedem Stufenwechsel; dazu eine Reifeform im Erwachsenenalter und drei Geheimformen. *Warum:* Entwicklungen sind die Hauptmotivation; die Form soll zeigen, wie man gespielt hat.

**Vorlieben statt Mengen, als Katalog.** Vorlieben: flink, neugierig, Wasserratte, fleißig, verschmust, Genießer; dazu brav oder frech, Nachteule und rundlich. Jede freiwillige Freude (Spiel, Ball, Übung, Streicheln, Kuchen, Gericht, Ort) steht als Daten im Katalog und sagt, worauf sie einzahlt; gelesen wird der Anteil an allem, sodass Viel- und Wenigspieler gleich zählen. Jüngere Tage zählen mehr (Halbwertszeit zwei Tage). Neues wirkt über den Katalog ohne Änderung an den Regeln. *Warum:* „Soll aber nachhaltig sein. Kommt ein neues Spiel, Essen, Ort dazu, soll sich das genauso ins Spiel integrieren und Auswirkungen haben.“ Ein Kind soll durch seinen Spielstil ein eigenes Mochipo bekommen; vorher nahmen fast alle normalen Spieler denselben Weg.

**Der Ball prägt kaum** (2026-12-28). Ballspielen zahlt nur schwach (wie die Wahl eines Gerichts) und höchstens einmal je Stunde auf „flink“ ein; Laune, Abnehmen und Flecken bleiben, wie sie sind. Die Bots des Simulators greifen zu dem, was daliegt, statt erst eine Vorliebe zu wählen, und tippen nebenbei den Ball an. *Warum:* In der Familie hatte jeder denselben Jugendlichen (`teen-wild`). Vier Balltreffer zählten so viel wie ein ganzes Spiel, ohne Grenze; schon vier je Besuch machten im Simulator jedes Mochipo „flink“. Der alte Bot verdeckte das. Laufende Spielstände werden beim Wechsel einmalig umgerechnet, damit die Familie nicht erst mit dem nächsten Ei etwas davon hat.

**Erziehung entscheidet beim Erwachsenen mit** (2026-12-28). Brav und frech treten mit eigenem Gewicht direkt gegen die Vorlieben an, statt nur einzuspringen, wenn keine heraussticht. *Warum:* „Erziehung soll eine deutliche, spürbare Auswirkung haben.“ „Was bringen mir neun Erwachsenenformen, wenn 90 % aller Spieler immer dieselbe Form sehen?“

**Viel Streicheln macht verschmust** (2026-12-28). Wer Mochipo in einer Stunde immer wieder streichelt, zahlt nach den ersten, beiläufigen Malen weiter auf „verschmust“ ein, bis zu einem Deckel; Laune und Zuwendung steigen wie bisher einmal je Stunde. Das Herz verlangt dafür, dass Kuscheln den Alltag deutlich prägt. Laufenden Spielständen wird das bisherige Streicheln einmalig angerechnet. *Warum:* Wer Mochipo ständig antippte, um es zu loben, bekam dieselbe Form wie alle anderen. Der Deckel hält die Abwechslung: Im Simulator wird bei diesem Spielstil rund die Hälfte verschmust.

**Jede Stufe eine echte Wahl, sonst „ausgeglichen“.** Jede Stufe ab dem Kind wählt nach der stärksten Vorliebe; sticht nichts heraus, ist Mochipo „normal“: jede Stufe hat eine neutrale Ersatzform (`child-balanced`, `teen-balanced`, `adult-balanced`; bei den Erwachsenen entscheidet davor noch einmal die Erziehung über brav oder frech). Leichte Vorlieben reichen schon. *Warum:* „Sollte nicht ohnehin normal der Default und Fallback sein, wenn kein Sonderfall eintritt?“

**Was zählt.** Gerichte zahlen schwach auf eine Vorliebe ein (Obst flink, Suppe verschmust, Reis fleißig), weil gegessen werden muss. Waschen bleibt Pflicht und zählt nicht; Wasserratte wird man durch freiwilliges Wasserspiel. Kuchen zählt für „Genießer“ schwach, das Küchenspiel voll: Mit halbem Gewicht wurde fast nur Genießer, wer gern nascht. Streicheln zählt schwach, weil es zu jedem Besuch gehört.

**Formen.** 23 Formen samt drei Geheimformen (Liste in `docs/konzept.md`, „Formen“). Reifeform und Senior sind keine neuen Figuren, sondern Fassungen des Blättchens und Farbe.

**Geheimformen.** Mond: überwiegend am Abend gepflegt. Herz: sehr viel Zuwendung und Streicheln über die ganze Jugend. Stern, die beste: keine Pflegefehler vom Schlüpfen bis zum Erwachsenen, mindestens 95 % Erziehung, fast jeden Tag Zuwendung und ein vielseitiges Spiel. Für Geheimformen und Reifeform zählt nur Erarbeitetes, nicht das Temperament. *Warum:* „Selten“ soll etwas bedeuten; ein normales Spiel ergibt eine normale Form. Zum Stern: „Stern darf ruhig die schwerste Form bleiben und viel Arbeit erfordern. Wie wäre es mit 95 %?“ Bei 100 % wäre er nach einem schlechten Tag weg.

**Reifeform nur für besonders Eifrige** (Bedingungen in `docs/konzept.md`): wenige Fehler, viel Zuwendung, oft gezähltes Streicheln (etwa vier Besuche am Tag), mindestens halbe Erziehung. *Warum:* Gezähltes Streicheln trennt die Profile sauber nach Zahl der Besuche. „Vier Besuche über lange Zeit sind schon viel, und man will Erfolgserlebnisse.“

**Die Statuskarte verrät die stärkste Vorliebe** (2026-12-29). Eine Zeile „Mag gerade besonders …“, in Worten und ohne Zahlen, das Angeborene zählt mit. *Warum:* „Die Spieler wissen nicht, welche Faktoren die Entwicklung beeinflussen.“

**Andenken.** Beim Stufenwechsel bekommt Mochipo ein Andenken aus seiner stärksten Vorliebe, wenn sie deutlich genug ist (Schwelle in `docs/konzept.md`), als kleines Anhängsel an Wangen oder Kopf, das durch alle Stufen bleibt.

**Namen der Formen mit Grund.** Spitznamen, die den Grund verraten (etwa Wundertüte, Pfützenhüpfer, Schleckermaul, Superstern; Liste in `src/i18n/de.ts`). Klein darunter steht der Grund (`formReason`), beim Entwicklungsmoment und in der Galerie bei gesehenen Formen. *Warum:* „Die Namen gefallen mir“; der Grund „steigert auch den Wiederspielwert, um durch dieses Wissen beim nächsten Run andere Dinge zu tun“.

**Galerie.** Ungesehene Formen erscheinen als Silhouette aus dem Vorschaubild mit Hinweis. Eine Form wird erst frei, wenn ihr Moment gespielt ist.

### Lebensdauer

**Lebenslauf von einigen Wochen** (Dauern in `docs/konzept.md`, „Lebensphasen“): Die Erwachsenenzeit hängt an Pflegefehlern und Zuwendung, ein Leben dauert rund drei bis sechs Wochen. *Warum:* Bindung braucht Zeit, aber lieber mehr Leben (mehr Formen in der Galerie) als wochenlang dasselbe. Gegen die Leere nach der Jugend helfen Reifeform und Neues in der Erwachsenenzeit, nicht ein kürzeres Leben allein.

**Ei und erste Schritte.** Niemand starrt zehn Minuten ein Ei an: Der Spieler hilft beim Schlüpfen und lernt dabei die Mechanik; wer sich auskennt, ist schneller. In der Baby-Phase gibt es viel zu tun, ohne zu überfordern. *Warum:* „Man will nicht mit einem Spiel anfangen und nichts zu tun haben.“

**Besondere Momente warten auf den Besuch.** Schlüpfen, Entwicklung, Reifeform, Altwerden und Abschied rechnet der Kern aus; die Szene spielt den Moment beim nächsten Öffnen, als Begrüßung. *Warum:* Niemand soll sie verpassen.

## Beschäftigung

**Unterhalten statt Ertrag.** Wer drin ist, hat immer etwas zu tun und bekommt Abwechslung; belohnt wird das Wiederkommen, nicht das Durchspielen. Keine Währung, kein Tausch, kein Kauf, kein Sammeln von Blüten. *Warum:* „Es geht hauptsächlich darum, den Spieler zu unterhalten … Niemand wird stundenlang den selben Ball werfen.“ Und: „Sonst wird das noch zu einem Rollenspiel.“

**Volle Blasen heißen nicht „fertig“.** Es gibt Dinge, die über Tage wachsen (Kunststücke, mit Deckel je Tag), und bei jedem Besuch Neues (kleine Ereignisse). Neues ist über die Stufen verteilt, damit nicht alles am ersten Tag kommt und die lange Erwachsenenzeit nicht leer bleibt. *Warum:* „Vielleicht ist es mein ‚ok die Blasen sind voll, dann kann ich ja wieder die App zu machen‘.“ Und: „Ich will natürlich auch nicht am Ende der Entwicklung alles vollgestopft haben.“

### Spiele

**Fünf kleine Spiele, je an einem Ort.** „Blüten fangen“ und „Verstecken“ auf der Wiese, „Seifenblasen“ und für Erwachsene das Spiegelspiel im Bad, das Küchenspiel „Rezept“ in der Küche. Gewonnen hebt die Laune mehr als verloren; das Spiel nimmt etwas ab. Ist die Laune voll, zählt eine Runde nicht, gespielt werden darf trotzdem. Verlieren straft nicht, ein Abbruch zählt nicht, krank startet kein Spiel. Eine Entwicklung bricht ein laufendes Spiel ab. Jedes Spiel wird mit dem Können etwas schwerer (Stufe steigt mit jedem Sieg, sinkt mit jeder Niederlage; sie ist je Mochipo gespeichert). Spiele zahlen auf Vorlieben ein und machen manchmal Flecken. *Warum:* Geschick statt Glück, sofort verständlich, Tippen genügt. Spiele sollen unterhalten und an der Stange halten.

**Blüten fangen.** Der Blütenbaum auf der Wiese startet das Spiel in der Szene. Blüten trudeln vom Himmel, Mochipo fängt sie durch Ziehen oder durch Tippen links und rechts. Es wird immer schneller, mit Schüben und goldenen Blüten; drei verpasste beenden die Runde. **Vorläufig:** Spätestens nach 45 Sekunden ist Schluss, damit niemand ein laufendes Spiel abbrechen muss; Philipp entscheidet nach dem Ausprobieren. Der Rekord (die meisten Punkte einer Runde) gilt je Mochipo und wird gefeiert, wenn er fällt; Mochipo reagiert dabei wie sonst auf Sieg oder Niederlage. Auf dem Desktop ist das Spielfeld die ganze Breite. *Warum:* Acht Blüten in 15 Sekunden waren „extrem simpel“. „Auf dem Desktop kann ich doch auch über die ganze Breite spielen.“ Gleiche Reaktion wie sonst, damit es keine gemischten Signale gibt.

**Verstecken.** Ein Hütchenspiel mit drei Büschen auf der Wiese: Man sieht, wohin Mochipo hüpft, dann tauschen die Büsche die Plätze, und man hat einen Versuch; drei Verstecke je Runde, für Geübte mehr und schnellere Tausche. Start als Wunsch von Mochipo. Es tauschen die Büsche und nicht Mochipo, sonst genügte es, den letzten Hüpfer zu sehen. Die Büsche sind so groß, dass jede Form dahinter verschwindet, wenn sie sich klein macht; auf dem Handy überlappen sie wie eine Hecke. Beim Finden verschwinden kurz alle Büsche. *Warum:* Mit Rascheln und drei Versuchen fand man es fast immer; Zuschauen und Merken ist Geschick statt Raten. Nur das Baby passte ganz hinter einen Busch, bei den größeren sah man sofort, wo sie sitzen; am Rand verdeckte der Nachbarbusch das halbe Gesicht.

**Seifenblasen.** Im Bad, Start als Wunsch, Blasen steigen auf und werden zerplatzt. Drei Treffer kurz nacheinander ergeben eine große, die beim Platzen alle in der Nähe mitnimmt. *Warum:* Es lohnt sich, auf eine Gruppe zu warten, statt nur jede einzeln anzutippen.

**Rezept, ab der Jugend.** Start als Wunsch „kochen“. Mochipo denkt nacheinander an zwei bis vier Zutaten, man wirft sie in derselben Reihenfolge in den Topf; eine falsche beendet die Runde, gelungen kostet Mochipo mit Herzen. Wer gewinnt, bekommt längere Rezepte. Zählt für die Laune wie die anderen Spiele und voll auf „Genießer“, macht nicht satt, ändert das Gewicht nicht. *Warum:* Sonst würde man „Genießer“ nur durch Kuchen. Ab der Jugend statt ab erwachsen, weil ein Spiel erst ab erwachsen die Erwachsenenform nicht mehr bestimmt; das Baby behält alle anderen Spiele, weil die Kind-Form nach dem Baby-Tag gewählt wird und an allen Vorlieben hängt.

**Spiegelspiel, für Erwachsene.** Der runde Spiegel im Bad startet das Spiel, auch als Wunsch. Mochipo macht kurz ein Gesicht, danach stellt man es nach: Tipps auf Augen und Mund wechseln sie, ein Tipp auf den Spiegel heißt „fertig“. Mit dem Können kürzer gezeigt, mit ähnlichen Gesichtern und Grimassen. Nach einem Sieg erfindet man selbst ein Gesicht, und Mochipo reagiert darauf. Feuchte Augen kullern dabei sichtbar Tränen. Krank und kritisch kommen nicht vor. Ohne Kamera. *Warum:* Die Idee kommt aus der Familie und nutzt, was schon da ist. Das passende Gesicht nur auszuwählen, wäre zu leicht, mehrere in der richtigen Reihenfolge fast dasselbe wie „Rezept“. Die lange Erwachsenenzeit bekommt etwas Neues.

**Ballspielen.** Ein Ball liegt im Zimmer und auf der Wiese. Jeder Treffer bringt ein wenig Laune, ohne Wartezeit, und zählt als Zuwendung. Vor Mochipo abgelegt fällt der Ball auf den Boden; Mochipo stellt sich zum Anstupsen so hin, dass es ihn berührt, und schubst ihn manchmal zurück. *Warum:* „Ballspielen sollte ihm immer ein wenig Freude bringen, dafür aber nicht so viel auf einmal.“ Spiele bleiben mehr wert.

### Wünsche

**Kleine Wünsche.** Mochipo teilt in einer Gedankenblase kleine Wünsche mit (gekrault werden, Ball, Snack, Verstecken, Blüten fangen, Seifenblasen, kochen, üben); erfüllt wird ein Wunsch durch die Handlung selbst, und Mochipo freut sich. Nur ein angenommenes Streicheln erfüllt einen Wunsch. Das ✕ daneben lehnt einen freundlichen Wunsch ohne Folgen ab. *Warum:* „Die Idee gut, dass Mochipo Wünsche mitteilt, wie bei Sims.“

**Mochipo lebt sichtbar.** Ist es zufrieden und tut niemand etwas, hat es Einfälle: herumhüpfen, allein mit dem Ball spielen, sich im Zimmer hinter der Lampe verstecken und hervorlugen, dösen, auch auf der Turnmatte. Freude zeigt es jedes Mal etwas anders. In der Küche stehen zwei Gerichte zur Wahl, das Essen wechselt, jedes Mochipo hat ein Lieblingsessen (ohne Wirkung im Kern).

### Kunststücke

**Etwas, das wächst.** Auf der Turnmatte im Zimmer übt man Kunststücke in einem kleinen Spiel (im richtigen Moment tippen); über einige Übungstage sitzt eins, ein verpasster Tag kostet nichts, Gelerntes bleibt (Regeln in `docs/konzept.md`, Ablauf in `docs/design.md`). Die Kunststücke gehören zum jeweiligen Mochipo, der Kern kennt sie nicht. *Warum:* Etwas, das über Tage wächst, lohnt das Wiederkommen.

**Turnmatte ab dem Kind.** Die Matte erscheint wortlos mit der Kind-Stufe, als kleine Überraschung; Purzelbaum und Pfannkuchen ab dem Kind, Sternsprung ab der Jugend. Für Erwachsene gibt es drei weitere (Turm, Wackeltanz, Doppelsalto), je Woche der Erwachsenenzeit wird eins neu, Mochipo will es von sich aus üben. *Warum:* Die lange Erwachsenenzeit bringt so immer wieder Neues.

**Kür des Tages.** Ist alles gelernt, was gerade dran ist, turnt Mochipo auf der Matte eine Kür aus seinen Kunststücken, jeden Tag eine andere, von Schritt zu Schritt schneller. Die erste geschaffte am Tag wird groß gefeiert, jede geschaffte zählt wie eine Übung. Keine Serie („fünf Tage in Folge“). *Warum:* Vorher zeigte die Matte dann nur noch ein Kunststück, ohne Laune, Zuwendung und „fleißig“. Philipp: „es passiert nichts mehr, außer dass er sich einmal dreht“. Eine Serie bestrafte Abwesenheit.

**Nach einem Kunststück freut sich Mochipo.** Auf jeder Stufe, nie verwirrt. *Warum:* „Dass Mochipo nach einem erfolgreichen Mattentraining verwirrt schaut, hinterlässt den Eindruck, man hätte etwas falsch gemacht. Kinder könnten das falsch verstehen.“

### Ereignisse

**Neues bei jedem Besuch.** Nach einer Pause bringt ein Besuch ein kleines Ereignis zum Antippen, selten ein zweites, nie zweimal hintereinander dasselbe (Liste in `docs/konzept.md`, Darstellung in `docs/design.md`, „Kleine Ereignisse“). Nur Freude, keine Wirkung im Kern, nichts zu sammeln. *Warum:* Abwechslung ohne Druck. Der Vogel sitzt auf der Lampe, weil das Fenster im Zimmer auf dem Handy im Hochformat nicht zu sehen ist.

### Fundstücke

**Fundstücke ohne Währung.** Nach einer gewonnenen Runde findet Mochipo manchmal ein Fundstück, das im Zimmer liegen bleibt; sechs je Mochipo. Erwachsene finden dazu vier späte Funde (Eichel, Knopf, Schlüssel, Meerglas), selten, auf einem Wandbrett, das ab der Erwachsenenzeit im Zimmer hängt. *Warum:* Sammeln nur als kleine Freude, damit es kein Rollenspiel wird; die späten Funde verteilen sich über die Erwachsenenzeit.

### Baden und Flecken

**Sauberkeit mit zwei Ursachen, eine Blase.** Häufchen macht man im Zimmer weg, Schmutz am Mochipo wäscht man im Bad ab. Die Sauberkeits-Blase zeigt beides zusammen und führt zuerst zu den Häufchen. *Warum:* Eine fünfte Blase „wäre ja Quatsch“.

**Flecken.** Nur durch Spielen (auch Kochen), Ballwürfe und Naschen, also nur, wenn jemand da ist; höchstens drei. Flecken sind kein Pflegefehler und machen nicht krank; ab zwei ist Mochipo etwas unzufrieden. Im Bad gehen sie mit dem Schwamm einzeln ab (kurze Striche oder Antippen), mit Schaum; der letzte bringt Seifenblasen und Freude. Wer beim Quengeln ums Baden nachgibt, kann Mochipo kurz nicht waschen; die Sperre ist im Bad zu sehen. Kurz (2026-12-21: 5 statt 30 Minuten), damit ein Kind es im selben Besuch nach etwas anderem noch einmal versuchen kann: erst das deutliche Nein, dann geht es wieder; bei 30 Minuten gab auf, wer dranblieb. *Warum:* Wer weg ist, wird nicht bestraft; baden soll Freude machen.

## Bedienung und Oberfläche

**Vier Bedürfnis-Blasen, Pflege am Ort.** Unten vier große Blasen (Hunger, Laune, Sauberkeit, Schlaf) zeigen den Füllstand und führen an den passenden Ort: Küche, Wiese, Bad, Zimmer. Gehandelt wird dort mit der Hand: Futter zum Mund ziehen, mit dem Schwamm rubbeln, das Licht ausmachen; Antippen bewirkt dasselbe wie Ziehen. Dazu direktes Anfassen in der Szene (Streicheln, Ziehen, Lichtschalter). Erziehen erscheint nur im passenden Moment bei Mochipo, Medizin nur bei Krankheit. Ausdrücklich vorläufig: Zeigen sich die Blasen als unnötig, ändert sich das. *Warum:* wenig auf dem Bildschirm, ohne Lesen klar, Status immer sichtbar; viermal eine Blase antippen wäre langweilig, selbst etwas tun schafft Bindung.

**Blasen.** Die Blasen haben einen welligen Pegel, die Laune zeigt ein Mochipo-Gesicht. Die Schlaf-Blase zeigt die Kraft: Sie sinkt tagsüber vom Aufwachen bis zur Müdigkeit, steht in der Müdigkeit auf eins und füllt sich im Schlaf bis zum Aufwachen; sie hüpft, solange das Licht an ist und Mochipo müde ist oder schläft, und trägt eine Glühbirne, wenn es bei Licht schläft. Nur Anzeige. *Warum:* Vorher war die Blase bei Licht aus voll und bei Licht an fast leer; „da stimmt gerade etwas nicht“.

**Keine Rückkehr von selbst.** Nach der Pflege bleibt man am Ort; zurück ins Zimmer geht es nur auf Wunsch (Haus, Blase, Escape). *Warum:* Der automatische Wechsel „stört irgendwie den Spielfluss“.

**Navigation ohne Browser-Verlauf.** Die Screens hängen nicht am Verlauf; die Zurück-Geste auf Android verlässt die App, wie das System es vorgibt. Ein Wechsel zwischen Screens lädt nichts nach, außer beim ersten Öffnen der Galerie. *Warum:* „In die History gehören die nicht. Ein Zurück-Wischen auf Android gehört aus meiner Sicht nicht ins Spiel.“

**Overlays statt Seiten.** Status, Einstellungen und „Bisherige Gefährten“ sind Karten über dem Hauptbildschirm. Eine Kartensprache für alle drei, festgehalten in `src/ui/app.css` und `docs/design.md`.

**Knöpfe oben.** Gelee-Knöpfe im Mochipo-Look; der Knopf für die Gefährten ist ein Fotoalbum. Auf dem Desktop stehen die Knöpfe größer in den Fensterecken.

**Status-Karte.** Sie zeigt, was sonst nirgends steht: Stufe, Alter, Gewicht, Erziehung und den Namen der Form. Die Stufe ist ein Weg aus Blättchen, die aktuelle groß im Kreis; ein Ring füllt sich bis zur nächsten, nur bei fester Dauer (nicht bei Erwachsenen und Senioren). Alter in Tagen ab dem Ei, am ersten Tag in Stunden, ohne Pause. Gewicht als Skala mit grünem Bereich „genau richtig“, Zeiger ist Mochipos Silhouette (sie kommt nur einmal vor). Erziehung als Sternchen, ab 95 % ein großer Stern. Die Karte ist deckend, klappt unter dem Herz auf, dunkelt nichts ab, Mochipo bleibt anfassbar; auf breiten Bildschirmen steht sie neben der Figur. Pflegefehler, Zuwendung und Charakterzüge bleiben verborgen. *Warum:* „Das soll ja nicht alles durch Texte erklärt werden müssen.“ Beim Senior verriete ein Ring, wie nah der Abschied ist. Philipp: keine doppelte Silhouette, das Fenster verständlicher und ansprechender.

**Bisherige Gefährten.** Ein Fotoalbum mit einer Seite je Stufe; Vorschaubilder aus Blender.

**Begrüßung statt Bericht.** Nach einer Pause begrüßt Mochipo in der Szene, je länger die Pause, desto größer die Freude, dazu eine kleine Zeile, die nur Schönes sagt (etwa „Mochipo hat 8 Stunden geschlafen“). Keine Liste der Versäumnisse, kein Schmollen wegen Abwesenheit: Ist Mochipo hungrig, traurig oder krank, ist die Freude kürzer und matter, dann zeigt es den Grund. Steht ein Moment an, ist er die Begrüßung. Nach einem Urlaub gibt es keine Zeile. *Warum:* Eine Karte mit Versäumnissen widerspräche „Belohnen statt bestrafen“.

**Abschied ohne eigenen Screen.** Mochipo schläft ein, wird zum Licht, dann kommt die Erinnerungskarte (Alter, Endform, Ursache in freundlichen Worten, Kunststücke), „Neues Ei“ nach ein paar Sekunden.

**Einstellungen.** Zeilen mit Text, farbiger Kachel und Schalter. Ton ist anfangs an; Lautstärke als Regler, die Kachel schaltet stumm. Vibration mit eigenem Schalter, nur auf Touch-Geräten. Dazu Urlaubs-Modus, Installation und „Info und Datenschutz“. *Warum:* „Die Buttons in den Einstellungen brauchen aber einen Text. Und die Lautstärke braucht einen Regler. Das darf ruhig alles schick aussehen.“

**Installationshinweis vor dem ersten Ei.** Eine einmalige Karte, daneben immer „im Browser spielen“; kein dauerhafter Knopf, die Installation bleibt freiwillig und steht in den Einstellungen.
- iPhone und iPad, in jedem Browser, solange ein Ei daliegt (auch bei einem späteren Ei): „Im Browser kann dein Spielstand nach einer Woche ohne Besuch verloren gehen. Besser als App:“ Schlüpft das Ei, tritt die Karte ab und kommt beim nächsten Ei wieder. Wer schon ein Album hat, liest, dass es im Browser bleibt.
- Android, sobald der Browser seinen Dialog anbietet, auch mitten im Leben: „Als App spielt es sich am schönsten: ohne Browser-Leiste, direkt vom Startbildschirm.“ Wird anders installiert oder der Dialog in den Einstellungen benutzt, gilt der Hinweis als beantwortet.
- Die Karte liegt unten, so knapp, dass das Ei sichtbar bleibt, und kommt nur in einem ruhigen Augenblick (Zimmer, nichts darüber, kein Spiel, kein großer Moment), erst wenn das drei Sekunden so war; fehlt die Ruhe später, tritt sie zurück. Ein Tipp zählt erst 0,7 s nach dem Erscheinen. Ohne Antwort kommt sie beim nächsten Start wieder.
- Nie am Desktop, im Zeitraffer oder ohne Speicher.

*Warum:* Auf dem iPhone löscht Safari im Tab den Spielstand nach sieben Tagen ohne Besuch, und wer später installiert, beginnt dort neu (getrennte Speicher); auf Android ist die App das angenehmste Spielerlebnis und teilt den Speicher mit dem Browser. „Die Installation will ich nicht erzwingen.“ Die Karte hängt am Gerät, nicht am Browser; dass Chrome auf dem iPhone ebenso löscht, ist nicht belegt. Die Karte hat Philipp am 2026-12-21 abgenommen („passt für mich“).

**Layout.** Auf dem Handy füllt das Spiel den ganzen Bildschirm, ohne Rahmen; die Statusleiste ist hell passend zur Szene. Bis unter die Leisten des Systems (`viewport-fit=cover`) reicht es nur auf iPhone und iPad; auf Android soll der Browser die Leisten selbst freihalten (2026-12-21; am Gerät ungeprüft, die Testwoche zeigt es). Auf dem Desktop wird der Platz genutzt („mobile first“, aber Spielfeld und Szene in voller Breite). *Warum:* Ein Rahmen verschenkt Platz. Auf Android meldete der Browser eines Freundes (installiert, drei Knöpfe) keine Ränder, Herz-Knopf und Blasen lagen unter den Leisten.

**Schrift.** Nunito (OFL 1.1) als eigene Datei unter `public/fonts/`, nur lateinische Zeichen, Grundstärke 520; Lizenz liegt daneben. *Warum:* „Die Schrift soll halt noch gut lesbar sein. Vielleicht ist eine eigene Schriftdatei, die man kostenfrei verwenden darf, bei unterschiedlichen OS das Beste.“ Fremde Server bleiben tabu.

**Texte über Mochipo** (Sprechblase, Schildchen, kleine Zeilen) haben einen gemeinsamen Stil.

**Mehrsprachig vorbereitet.** Alle Texte laufen über `src/i18n/`; Version 1 nur Deutsch, die Sprache kommt aus dem Browser. Übersetzung per KI kommt später (mindestens Englisch, Französisch, Spanisch); vorbereitet sind Hinweise zu Wortspielen und Ton in `de.ts` sowie Leitfaden und Glossar in `src/i18n/README.md`, „Übersetzen mit KI“. *Warum:* späteres Übersetzen ohne Umbau; „Eine AI-Übersetzung … wird auch kommen. Jetzt schon darauf vorbereiten.“

**Barrierearm, nur das Nötigste.** Streicheln, Loben und das Ei gehen per Tastatur und Vorlesehilfe; der Fokus kehrt zum öffnenden Knopf zurück; die Szene nennt den Ort; alle Bedienelemente haben Namen; bei „Bewegung reduzieren“ keine Endlos-Animation der Bedienung; Kontraste der Kartensprache geprüft. Über jedem Gegenstand der Bühne liegt ein unsichtbarer Knopf, den die Bühne mitführt. Mehr erst später. *Warum:* „Da will ich nicht viel Arbeit und Zeit reinstecken, nur das Nötigste.“ Für die Testwoche in der Familie stört nichts davon die Bedienung.

**Zeitraffer.** `/?zeitraffer` ist das echte Spiel mit eigener Datenbank und schneller Uhr, mit „Moment zeigen“ und „Neu beginnen“; ein Werkzeug zum Ausprobieren, erreichbar nur über die Adresse.

## Figur, Ausdruck und Bühne

### Figur und Formen

**Stil.** Gelee-Mochi mit Flausch-Augen, rund 80 % deckend, der Hintergrund schimmert durch (Look von Testrender 04). Ein „Herzkern“ im Gelee ist verworfen. *Warum:* Gefühle kommen über Animationen.

**Grafikweg: Ebenen, im Browser verformt.** Blender liefert je Form Standbild-Ebenen, der Browser verformt sie mit WebGL 2; Animationen sind Daten und gelten für jede Form. Keine vorgerenderten Vollbild-Sprites (verglichen: 12 Bilder je Sekunde, 512 px). *Warum:* Im Probeaufbau lief das auf MacBook und Android flüssig, die Bildfolge der Sprites ruckelte sichtbar; Formen per Finger gefiel. Sprites hätten rund 100 bis 140 MB bedeutet, und jede Änderung hieße neu rendern.

**Leitmotiv Blättchen.** Das Blättchen auf dem Kopf erzählt den Lebenslauf: Keim (Baby), zwei Blätter (Kind), Knospe (Jugend und Erwachsen), Blüte (Reifeform), Pusteblume (Senior). Es ist eine Ebene mit Fassungen; Senioren blassen im Browser ab. *Warum:* Reifeform und Senior gehen so fast ohne neue Grafik.

**Jede Form ihre eigene Figur.** Größe, Silhouette, Merkmale und Blättchen stecken in den Figuren aus Blender (`blender/formen.py`). Jede Vorliebe hat eine Leitfarbe und ein Leitmerkmal, das von Stufe zu Stufe wächst; Kinderformen, die mehrere Vorlieben bündeln, haben eine Mischfarbe. Jede Form hat ein eigenes, auf Handygröße erkennbares Merkmal. Andenken hängen als kleine Anhängsel an Wangen oder Kopf. *Warum:* „Merkmale sind wichtig. Ich will Fortschritt sehen. Weitere Modelle in Blender sind kein Hinderungsgrund.“ Vorher sprangen Farben zwischen den Stufen, einige Formen waren kaum zu unterscheiden.

**Größe der Figur.** Alle Formen in einem Maßstab, rund 78 % der Größe vom Beginn der Testwoche; Gegenstände schrumpfen nur auf rund 90 % mit. *Warum:* Philipp in der Testwoche: Schon der Jugendliche ist zu groß und nimmt zu viel Platz ein; kleiner wirkt er niedlicher. Nicht nur die großen Stufen verkleinert, sonst flacht das sichtbare Wachsen ab. Viel kleiner nicht, weil die Gesichter das Spiel erklären, vor allem beim Baby.

**Das Ei.** Ein durchscheinendes Gelee-Ei mit pastelligen Tupfen, das Baby sitzt sichtbar darin. Es schläft, schaut beim Antippen kurz heraus, ist ab dem zweiten Riss wach und drückt gegen die Schale. Das Ei atmet nicht, es kippelt auf seiner Standfläche, mit mehr Rissen öfter und kräftiger; Antippen lässt es weg von der Hand kippeln. Ein neuer Riss kommt mit Ruck, Splittern und Knacken. Kein Hinweis-Finger, kein größeres Ei, kein eigenes Muster je Leben. *Warum:* Man sieht schon vor dem Schlüpfen, dass jemand darin wohnt; zum Hinweis-Finger: „Da kommt man auch ohne Hilfe von selbst drauf.“

**Icons.** Favicon und App-Icons zeigen Mochipo groß, deckend, mit kräftiger Kontur und weißem Saum wie ein Sticker, auf durchsichtigem Grund; Apple- und „maskable“-Icon auf dem Hintergrund der Szene. Erzeugt mit `sh blender/icon.sh`. *Warum:* auf hellem und dunklem Grund gut erkennbar; iOS füllt Durchsichtiges schwarz, Android schneidet in eine Maske.

### Ausdruck und Verhalten

**Ausdrucks-Baukasten.** Augenzustände als Bilder aus Blender, Mund als Kurve im Browser (Krümmung, Öffnung, Breite), Effekt-Elemente (Schlaf-Bläschen, Schweißtropfen, Träne, Herz, Funkeln, Dampfwölkchen, Lobestern, Schaum) als kleine Bilder mit eigener Bewegung an Ankerpunkten, dazu die Körperhaltung. Von Emojis inspiriert, aber im Mochipo-Look; keine echten Emoji-Zeichen, keine Schrift in Grafiken. Schlaf zeigen aufsteigende Bläschen, kein „Z“. *Warum:* Aus wenigen Teilen entstehen viele Emotionen, der Mund wechselt fließend; echte Emojis sehen je Gerät anders aus und gehören anderen.

**Augen.** „Halb zu“ ist ein Lid, das das offene Auge von oben abdeckt (mit Lidstrich, stufenlos, auch beim Blinzeln, „ein Auge auf“ im Schlaf). Dazu „groß-feucht“ (`wet`: traurig, geknickt, Bettelblick beim Naschen-Quengeln) und „zusammengekniffen“ (`squint`: Quengeln um Medizin und Baden, Anstrengung, Seife). Glanzpunkte sind eine eigene Ebene, werden nicht mitverzerrt, verschwinden unter dem Lid. Effekte sitzen an Ankerpunkten wie `crown` (über dem Blättchen), `brow`, `tear-right`, `cheek-left`, `cheek-right`. *Warum:* Stauchen wirkte schmal statt müde und quetschte die Glanzpunkte; Effekte am Scheitel verdeckten Knospe und Blüte.

**Charakter im Verhalten.** Die Charakterzüge wirken sichtbar: was Mochipo von sich aus tut, wie es sich bewegt (Tempo, Sprunghöhe, Wabbeligkeit), wie es auf den Finger reagiert und begrüßt; dazu ein kleiner Bewegungs-Fingerabdruck (heute je Bewegungs-Charakter; ob er am Startwert des einzelnen Mochipo hängen soll, ist offen, `docs/stand.md`). Keine starren Charaktere: Drei Bewegungs-Charaktere, und jede Vorliebe zeigt eigene Einfälle und kleine optische Merkmale, je stärker, desto deutlicher; Züge mischen sich. Der Kern berechnet nur die Züge, die Szene setzt sie um. *Warum:* Man soll sich mit seinem Mochipo verbunden fühlen; „starre Charaktere müssen nicht sein – viele können flexibel aufbauen und unterschiedliche Züge zeigen, charakteristisch und gern auch optisch“.

**Brav ist sichtbar.** Ab 50 % Erziehung zeigt Mochipo von sich aus gute Gewohnheiten, mit steigender Erziehung öfter: Verbeugung nach dem Essen, „gute Nacht“-Wiegen mit dem Blättchen beim Licht aus, den Ball nach dem Spielen zur Seite stupsen. *Warum:* „Ist ja beides derselbe Regler“ – nicht nur frech soll man sehen.

**Stimmungen.** Beleidigt ist Mochipo nur, wenn jemand da ist und ein Bedürfnis übergeht, nie wegen Abwesenheit. Nach krank oder kritisch gibt es einen eigenen Moment der Erholung. „Kritisch“ ist sehr blass, kaum Bewegung, Schweißtropfen. Der Senior wird mit jedem Tag ruhiger.

### Große Momente

**Länger und spannend.** Schlüpfen rund acht bis zehn Sekunden (Rütteln, Licht in den Rissen, Stille, Aufspringen mit Schein und Funken, Blinzeln, Umschauen, erster Laut, Willkommensmelodie). Entwicklung rund 12 bis 15 Sekunden mit Ankündigung (Raum dimmt, Lichtpünktchen kreisen, Silhouette wabbelt immer schneller, Schein und Funkenregen, größerer Name, Jubelmelodie), ohne Knopf zum Überspringen; in den letzten Stunden davor Vorboten (Blättchen schimmert, Funkeln, zappelig). Reifeform mit Blüten statt Funken, Altwerden kurz und ruhig. Gegenstände im Bild dimmen im großen Moment mit. Alle Dauern sind Platzhalter (`src/scene/egg.ts`, `src/scene/moments.ts`, Vorboten in `src/ui/game/director.ts`). *Warum:* Man hat viele Tage auf den Moment hingearbeitet, er darf länger dauern und soll gespannt machen.

### Bühne und Orte

**Aufbau der Szene.** Die Hintergründe sind Vektorbilder im Dokument; WebGL zeichnet Schatten, Mochipo, Gegenstände und Effekte, also alles, was sich bewegt oder mit dem Gelee zu tun hat. Gegenstände (Ball, Napf, Lampe, Häufchen, Schwamm …) liegen auf der Bühne, mit Bildern aus Blender. Der Hintergrund überblendet in einer halben Sekunde, die Figur wechselt ohne Überblendung. *Warum:* Vektorbilder sind scharf in jeder Größe und brauchen wenig Grafikspeicher (ein Zimmer als Textur wäre rund 58 MB), Renders aus Blender wären auf dem Handy spürbar. Gegenstände als Elemente im Dokument bewegten sich „als würde man nur nen div rumschieben“.

**Orte.** Zimmer (mit Schlafplatz), Küche, Wiese, Bad, jeder in einer Fassung mit und ohne Licht. Welcher Hintergrund zu sehen ist, hängt am Licht, nicht am Schlaf. Auf der Wiese färbt sich der Himmel bei Licht nach der Uhrzeit (Morgenrot, Tag, Abendrot; Zeiten je Jahreszeit in `balance.ts`). *Warum:* „Wir brauchen jedes Zimmer dann halt auch in der Variante mit Licht und ohne Licht.“

**Gestaltung der Hintergründe.** Eine Farbwelt, weiche Verläufe, Kontur wie bei Mochipo; je Ort ein Erkennungszeichen in der mittleren Spalte. Direkt hinter Mochipo immer eine helle, blasse Fläche; jeder dunkle Ort hat ein sanftes Licht hinter Mochipo (nachts Mondlicht). Bodenschatten in der Farbe des Bodens mit Schimmer in Mochipos Farbe. Nachts dunkeln Gegenstände mit dem Raum ab, Mochipo bleibt hell. *Warum:* Gelee wirkt vor Dunklem trüb und mischt sich mit kräftigen Farben dahinter.

**Jedes Bild für Mochipo** (2026-12-21). Die Bühne zeichnet mit der vollen Bildrate des Bildschirms, auch in Ruhe. Entlastet wird an anderer Stelle: Pixeldichte der Bühne höchstens 2, Blasen und verdeckte Hintergründe zeichnen nicht dauernd neu. Reicht das auf einem Gerät nicht, ist der nächste Hebel eine geringere Pixeldichte. *Warum:* 30 Bilder/s in Ruhe „sind viel zu ruckelig – das sieht man beim Spielen störend. Wenn nötig, muss der Performance-Gewinn woanders hergeholt werden.“ Auf dem Galaxy A16 fühlte sich Android schon mit der übrigen Entlastung „deutlich besser“ an.

**Kleine Effekte.** Schaumhäufchen beim Rubbeln, ein Bissen sinkt als Schatten durchs Gelee, Patchwork-Decke im Urlaubs-Modus. Die Lampe im Zimmer ist ein Gegenstand aus Blender (an und aus), knapp hinter Mochipo und dem Ball. *Warum:* Die Lampe als Bild im Dokument lag über allem und „sieht neben den ganzen Blender-Grafiken doof aus“.

## Klang

**Klänge aus dem Browser.** Alle Klänge entstehen mit Web Audio, ohne Tondateien; Klänge sind Daten wie die Animationen. Kein MIDI-Gepiepe, keine KI-Werkzeuge wie Suno. Einzelne Aufnahmen (etwa eine Fanfare) bleiben später möglich. Der Kern kennt keine Klänge, die Szene löst sie aus. *Warum:* Philipp hat eine Skizze angehört: Web Audio ist das Richtige. Suno nähme Freiheiten.

**Klangbild „Rein“.** Ein fast reiner Ton mit sehr weichem Einsatz, wie eine Okarina; warm und weich, nicht piepsig oder grell. Grundton im Bereich einer hellen Sprechstimme (rund 400 Hz, Baby rund 1,3-mal höher), kein Grundton über 1,2 kHz, Höhen abgesenkt. Jedes Mochipo hat aus Form und Charakter eine eigene Stimme, der Mund bewegt sich zum Ton. *Warum:* Philipp hat fünf Klangbilder verglichen; je weniger Teiltöne und Filter, desto sauberer.

**Musik der großen Momente: Spieluhr.** Zarte, gezupfte Metallzungen über einem leisen Klangteppich, schlichte Tonfolgen in C-Dur. Beim Abschied kehrt das Wiegenlied vom Schlüpfen leise und langsam wieder. *Warum:* „Gefällt mir :)“ Die Melodie, die Mochipo begrüßt hat, verabschiedet es.

**Mochipo ruft selbst.** Die Bedienung hat keine Töne, auch keine Tastentöne; Mochipo ruft selbst, auch bei Laune und Schmutz (je Ruf zwei Fassungen im Wechsel). Bei der Rückkehr geht die Begrüßung vor, die Stimmung wechselt leise. *Warum:* Der Klang gehört zu Mochipo, nicht zur Oberfläche.

**Abwechslung.** Die häufigsten Laute (Kichern, „hm-hm“, „mh“, Gurren) haben mehrere Fassungen. Lob ist ein warmes „oh-ja“. Der Vogel ruft „Tschilp“.

**Dinge der Welt.** Der Lichtschalter klickt, der Ball klingt am Boden wie ein Gummiball, das Rubbeln wie ein Wischen. Kein Geräusch für Regen. *Warum:* Das Rubbeln wiederholt sich oft; ein Quietschen könnte dort am ehesten nerven.

**Ton auf dem iPhone ohne Prüfung.** Ob der Stummschalter dämpft, fremde Musik unterbrochen wird und der Ton nach einem Anruf zurückkommt, wird nicht am Gerät geprüft und nicht vorsorglich programmiert; die Testwoche zeigt es. *Warum:* „Ich wüsste nicht, wieso es nicht gehen sollte.“

## Technik

**Stack.** Vite, TypeScript im `strict`-Modus, Preact mit `@preact/signals`, WebGL 2, IndexedDB über `idb`, eigener Service Worker, Vitest, Playwright. Paketmanager npm, Linter und Formatter Biome. Immer die neuesten Versionen, Node 26. *Warum:* Preact ist klein, JSX wie React, Signals passen zum Datenfluss Simulation → Zustand → Oberfläche; npm ist in Node enthalten; Biome ist ein Werkzeug für beides.

### Kern und Speicher

**Reiner Kern.** `src/core/` greift nicht auf DOM, Speicher, Uhr, Zufall oder Netz zu; alles kommt als Parameter. Alle Balancing-Zahlen stehen in `src/core/balance.ts`. *Warum:* deterministisch und testbar, Zahlen an einer Stelle.

**Snapshot und Log.** Der Snapshot ist die Wahrheit und trägt eine Regelversion; das Log ist Tagebuch, wird nur angehängt und nie über den Snapshot hinaus neu durchgerechnet. Ein Eintrag mit einem Zeitpunkt vor dem Gerechneten wirkt „jetzt“. Ist ein Snapshot neuer als die Regeln der App, rechnet der Kern nicht, und die App lädt sich neu. Ein älterer Zustand wird um fehlende Felder ergänzt. Nach dem Tod bewirken neue Einträge nichts. Bei Regeländerungen nach Spielbeginn steigt die Regelversion. *Warum:* Balancing-Änderungen dürfen ein lebendes Tier nicht rückwirkend verändern; eine Fütterung bei falsch gehender Uhr soll nicht verschwinden; eine alte App aus dem Cache darf keinen Spielstand überschreiben, den sie nicht versteht.

**Zeitzone.** Schlafzeiten gelten in Ortszeit; die Oberfläche schreibt Änderungen des UTC-Versatzes ins Log. *Warum:* Der Kern bleibt rein, auch bei Sommerzeit und Reisen.

**Ereignisse.** Der Kern meldet alle Ereignisse ungefiltert, je einmal in der Minute, in der sie eintreten, auch abgelehnte Aktionen mit Grund. Was gezeigt wird, entscheidet die Szene. `predict` ist nur eine Hülle um `simulate`. *Warum:* Die Szene braucht den Grund ohnehin; über Push ist noch nicht entschieden, also nichts auf Vorrat.

**Was die Oberfläche am Tier merkt.** `shown`: Form, Stufe und Reifung, wie zuletzt gezeigt, samt gesehenem Abschied; weicht der Zustand ab, spielt der Moment, erst dann wird gespeichert. `seen`: Zeitpunkt und Schlaf beim letzten Hinsehen; daran misst die Begrüßung die Pause. Solange die App sichtbar ist, wird `seen` bei jedem Speichern mitgeschrieben, mindestens einmal je Minute. Der Kern liest beide Felder nicht. *Warum:* Ereignisse gehen beim Schließen verloren, das Feld nicht; so spielt das Schlüpfen auch, wenn es bei geschlossener App geschah. Philipp schließt Apps und Browser immer ganz; ohne laufendes Mitschreiben fehlten sonst Begrüßung und erstes Ereignis.

**Stabile IDs englisch.** Formen, Stufen, Ebenen, Ankerpunkte, Augenzustände, Stimmungen, Animationen, Laute, Accessoires: englisch, klein, mit Bindestrich. Sichtbare Namen kommen aus `src/i18n/`. Dateinamen von Bildern sind keine IDs. *Warum:* IDs landen in Spielständen und dürfen nie umbenannt werden.

**Dateinamen.** Zwei Dateien im selben Ordner dürfen sich nicht nur in Groß- und Kleinschreibung unterscheiden. *Warum:* Auf dem Mac scheiterte daran die Typprüfung.

**Kanalnamen des Zufalls nie umbenennen.** Der Name eines Kanals geht in jeden Wurf ein (`hashText(channel)` in `random.ts`); neue Ereignisarten bekommen einen neuen Kanal. *Warum:* Ein umbenannter Kanal würfelt alles neu – Simulator, Tests und `predict` stimmten nicht mehr mit dem Bisherigen überein.

### PWA und Offline

**Eigener, kleiner Service Worker** statt `vite-plugin-pwa`. Neue Versionen kommen ohne Frage: im Hintergrund laden, beim nächsten Wegsehen aktivieren, still neu laden. Die Seite kommt aus dem Speicher (schneller Start). Die Header aus `vercel.json` fließen in die Version des Workers ein. *Warum:* „Ja, ohne Frage.“

**So wenig Daten wie möglich.** Nichts vorab speichern außer der App selbst; Bilder anderer Formen fliegen aus dem Speicher; Vorschaubilder der Galerie laden erst beim Öffnen der Galerie. Ausnahme: Die Bilder der Gegenstände lädt die App nach dem Start im Hintergrund. *Warum:* „Die Datenmenge soll so klein wie möglich bleiben.“ Gegenstände braucht jeder Besuch.

**Offline.** Der Kern rechnet offline weiter. Fehlt das Bild der neuen Form, bleibt Mochipo sichtbar in der alten, und der Moment spielt, sobald das Bild geladen ist. Status und Galerie zeigen bis dahin die gesehene Form. Stirbt Mochipo offline nach einer ungesehenen Entwicklung, steigt die alte Figur als Licht auf. *Warum:* keine Spoiler, nichts verpasst.

**Grafikspeicher.** Nur die aktuelle Figur und die Figuren eines laufenden Moments bleiben im Grafikspeicher, das Ei nicht; eine Figur lädt erst, wenn sie gezeigt wird. Die Gegenstände liegen in vier Bildern nach Anlass: Grundausstattung (mit den Andenken), Ereignisse, Sammlung, Momente und Küche; in den Grafikspeicher kommt ein Bild erst bei Bedarf. Die Oberfläche hat für Blasen und Zähler ein eigenes kleines Symbolbild (160 px je Feld). *Warum:* Ein einziges Bild der Gegenstände belegte rund 22 MB Grafikspeicher, mehr als alle Figuren eines Lebens. Nach Stufe zu teilen brächte wenig, fast alles kommt in jeder Stufe vor. Die Andenken trägt Mochipo ständig. Das Ei sieht man je Spiel nur wenige Minuten.

### Sicherheit

**Sicherheits-Header** in `vercel.json` (`vite preview` liest sie mit): Content-Security-Policy streng nur `'self'`, Schriften nur vom eigenen Server (`font-src 'self'`); keine Trusted Types (mit `require-trusted-types-for 'script'` registrierte sich der Service Worker in der Probe nicht mehr; der Nutzen ist gering, weil Mochipo nirgends HTML aus Text setzt); `Referrer-Policy: no-referrer`, `nosniff`, vollständige `Permissions-Policy`, COOP und CORP `same-origin`, `X-Frame-Options: DENY`; HSTS `max-age=63072000; includeSubDomains`, ohne `preload`, auch domainweit im Repo `tavra`. Der Grundstock der Header ist in allen Projekten unter `tavra.de` gleich, die CSP steht je Projekt in dessen `vercel.json`. *Warum:* „Alles ist https“, „wieso ohne HSTS? Das gehört auf die Domain.“ Eine gemeinsame Schicht vor allen Subdomains gibt es nicht (DNS bei Vercel, kein Cloudflare davor); eine CSP für alle bräche Projekte mit anderen Quellen.

### Tests und Prüfung

**Vor jedem Commit** `npm run check` (Typprüfung, Biome, i18n, Tests). Der Doku-Wächter verlangt bei Änderungen in `src/`, `blender/` oder `tools/` eine Änderung an `docs/stand.md`. Die i18n-Prüfung liest JSX mit einem echten Parser (`parseSync` aus Vite). Jede Logikänderung im Kern braucht Tests. Wächter-Tests prüfen den Katalog der Formen und Beschäftigungen auf Widersprüche (`src/core/catalog-check.ts`), damit ein fehlerhafter Eintrag im Test auffällt und nicht erst im Spiel.

**End-to-End-Test** (`npm run e2e`): Playwright spult die Uhr des Browsers vor (`page.clock`), im echten Spiel, ohne Testcode in der App. Zwei Leben: ein gepflegtes bis zum Abschied aus Altersgründen und ein kurzes vernachlässigtes bis zum Tod. Geprüft werden Schlüpfen, Entwicklungen, Abschied, Stufe im Status, Neuladen, Galerie, neues Ei und Konsolenfehler; keine Bildvergleiche, Knöpfe über ihre Texte. Nicht in `npm run check`, nicht bei jedem Push, nicht nächtlich; auf GitHub nur auf Knopfdruck. Ausgeführt wird er, wenn Philipp ihn ansetzt, etwa beim Abschluss eines Meilensteins. *Warum:* „Sogar nächtlich macht keinen Sinn, wenn man nicht jeden Tag viel am Code ändert.“

**Lebenslauf-Simulator** (`npm run lifesim`). Bots spielen ganze Leben mit 100 Startwerten je Profil: Alltagsprofile (Schulkind, berufstätig, dreimal am Tag, Snack-Fan, vergesslich, Wochenendpause), einseitige Spielstile (Kuschler, Kuschler dreimal, Nascher, Streng, „Lässt alles durchgehen“, Nachteule, Spielkind). Gemessen wird auch, ob es bei einem Besuch etwas zu tun gibt. Der Bericht listet jede Form mit den Profilen, die sie erreichen, und nennt unerreichte. `docs/balancing.md` entsteht nur so, nie von Hand. Die Bots ersetzen Alpha-Tests. *Warum:* „Macht es Spaß?“ lässt sich nur mit Zahlen zum Besuch beantworten; jede Form soll von mindestens einem Bot erreicht werden.

**Ein fertiges Spiel in die Testwoche.** Grafik, Verhalten, Klang und Barrierearmut kommen vor die Testwoche; die Familie testet ein fertiges Spiel. *Warum:* „Ich will kein unfertiges Spiel testen lassen. Für Alpha-Tests haben wir die Bots.“

**Prüfskripte nie ins Repo.** Wegwerf-Skripte für Playwright und Messungen liegen außerhalb des Repos, mit einem Verweis `node_modules` auf das Repo. Commits nennen ihre Dateien einzeln oder prüfen vorher, was `git add -A` mitnähme. *Warum:* Einmal geriet ein Skript so in einen Commit, und die CI schlug fehl.

**Gegenlesen statt Testausbau für Platzhalter.** Bei Prüfaufträgen gegenlesen und berichten; beheben, was wirklich stört. Kein Ausbau von Tests oder Simulator für Zahlen, die noch Platzhalter sind. *Warum:* Der Aufwand war zu hoch für Zahlen, die sich noch ändern.

### Grafik-Pipeline

**Alles per Skript aus Blender.** `blender/base.py` hält den Look (Szene, Materialien, Licht, Kamera, Kontur, Rendern); Formen (`formen.py`), Ebenen, Gegenstände (`gegenstaende.py`), Ei (`ei.py`) und Icons (`icon.py`) liegen in eigenen Dateien; gerendert wird mit `blender/figuren.sh` und `blender/icon.sh`. Jede Form steht an einer Stelle. Die Hintergründe sind keine Renders, sondern Vektorbilder aus einer Farbwelt, erzeugt mit `npm run backdrops` (`tools/backdrops.ts`). Das Ebenen-Format bleibt Version 1; eine ältere App lässt eine unbekannte Ebene weg. *Warum:* eine klare Pipeline, auf der neue Formen und Gegenstände ohne Doppelungen entstehen.

**Shader mit `highp`.** Die Shader in `src/scene/gl.ts` rechnen mit hoher Genauigkeit. *Warum:* Mit geringerer zeichnete Android falsch.

## Vorbilder aus dem Genre

Eine kurze Websuche zum Genre (Quellen nicht einzeln nachgeprüft) lieferte Gründe für einige Entscheidungen:

- **Bedürfnis-Symbole als Anzeige und Weg** gibt es bei My Talking Tom 2 (vier Symbole unten); das Original-Tamagotchi hat sieben Aktionssymbole, Pou eine Leiste. Mochipo nimmt die vier Blasen und lässt die Pflege am Ort geschehen.
- **Status ohne Lesen:** Nintendogs zeigt Wörter wie „Famished“, das setzt Lesen voraus; darum Füllstände, Symbole und Mochipo selbst.
- **Mehrere Räume je Bedürfnis** wie bei Pou und Tom statt einer einzigen Szene wie bei Neko Atsume.
- **Rufe ohne Nerven:** Kritik an klagenden Pieptönen (Tamagotchi Pix) und an sehr vielen Benachrichtigungen (My Tamagotchi Forever); Bitzee pausiert ohne Nachteil, solange es zu ist. Darum ruft Mochipo nur bei offener App, und Abwesenheit wird nicht bestraft.
- **Abschied:** Geist und Grabstein in Japan, ein Engel im Westen; Tamagotchi Paradise kennt ein friedliches Ende mit leuchtendem Stern. Mochipo wird zu einem Licht, ohne Grab.
- **Stolperfallen**, die Mochipo meidet: Werbung, künstlicher Zeitdruck durch Kontrollen alle 20 bis 30 Minuten, unzuverlässige Gesten, überladene Bildschirme, Elemente, die tippbar aussehen und es nicht sind.
- **Kinder:** große Tippflächen (für Kleinkinder 2 × 2 cm), großzügige Ziehziele, Tippen und Ziehen beide anbieten, keine reinen Textknöpfe, Navigation immer sichtbar, Rückmeldung mit Ton und Bild.

Quellen: en.wikipedia.org/wiki/Tamagotchi · tamatalk.com · talkandroid.com (My Talking Tom 2) · commonsensemedia.org/app-reviews/pou · appamped.com (Pou) · en.wikipedia.org/wiki/Nintendogs · en.wikipedia.org/wiki/Neko_Atsume · elternguide.online (Bitzee) · engadget.com (Tamagotchi Pix) · digitaltrends.com (My Tamagotchi Forever) · tamagotchi-official.com · screenwiseapp.com · ixd.prattsi.org (Design-Kritiken zu Neko Atsume und Finch) · nngroup.com/articles/children-ux-physical-development · developers.google.com/building-for-kids
