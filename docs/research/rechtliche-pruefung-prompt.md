# Deep-Research-Prompt: Rechtliche Prüfung der Datenbeschaffung (SparGator / aggreGATOR)

Rolle: Du bist ein erfahrener Rechercheur für deutsches und EU-IT-Recht, Urheber-/Datenbankrecht und Wettbewerbsrecht, mit Blick auf App-Startups. Recherchiere gründlich, belege jede Aussage mit Quellen (Gesetzestext, Urteile mit Aktenzeichen, seriöse Fachartikel) und kennzeichne klar, wo die Rechtslage unklar oder umstritten ist. Keine Rechtsberatung im engeren Sinn, aber eine Entscheidungsgrundlage, mit der ich gezielt einen Fachanwalt beauftragen kann.

## Kontext: Was wir bauen
- Smartphone-App (Android, später iOS) für Deutschland, die die Wochenangebote mehrerer Supermärkte (Lidl, ALDI NORD, Penny, Netto Marken-Discount, Kaufland; später z. B. REWE, Edeka) in einer gemeinsamen, neutralen Ansicht zusammenführt.
- Kernnutzen: Suche und Filter über alle Läden (z. B. „Brokkoli“ → alle Brokkoli-Angebote aller Läden), Vergleich dieser und nächster Woche, eigene Einkaufslisten, gespeicherte Suchen.
- Geschäftsmodell: Freemium. Free-Version mit allgemeiner Werbung (z. B. Google AdMob), Pro-Abo (~5 €/Monat, über RevenueCat oder Superwall) ohne Werbung und mit Zusatzfunktionen. Keine bezahlten Platzierungen von Händlern, keine Empfehlung eines bestimmten Ladens.
- Login über Supabase Auth (E-Mail/Passwort, Google, später Apple), Datenbank Supabase (EU). Android-APK zuerst, später Google Play und Apple App Store.
- Daten werden jede Woche neu erhoben (Angebote ändern sich wöchentlich), täglich automatisiert abgerufen, in einer eigenen Datenbank gespeichert und in der App angezeigt.

## Aktuelle Datenquellen (Ist-Zustand, technisch)
1. **Marktguru:** Abruf über die nicht-öffentliche JSON-API, die die Marktguru-Website selbst nutzt (Schlüssel aus dem Web-Client). Übernommen werden Produktname, Marke, Preis, Streichpreis, Grundpreis, Gültigkeit, Kategorie und ein Link zum Produktbild auf dem Marktguru-CDN. Zusätzlich zeigt die App Prospekt-Seiten (Bilder) live von Marktguru an.
2. **Kaufland:** Auslesen der öffentlichen Angebotsseite filiale.kaufland.de (HTML) – Titel, Preis, Streichpreis, Kaufland-Card-Preis, Grundpreis, Gültigkeit, Link zum Produktbild.
3. **ALDI NORD:** Auslesen des in die öffentliche Angebotsseite aldi-nord.de eingebetteten JSON (Next.js) – gleiche Felder plus Kurzbeschreibung.
4. **Netto:** Die Website blockiert Server-Zugriffe technisch (Bot-Schutz). Wir umgehen diesen Schutz NICHT; Netto kommt derzeit über Marktguru.
5. Geplant: Penny und Lidl direkt von deren Websites; ggf. Auswertung öffentlich verfügbarer Prospekt-PDFs.

## Fragen, die beantwortet werden sollen
### A. Datenbankrecht und Urheberrecht
1. Genießen die Angebotsdaten der Händler bzw. von Marktguru Schutz als Datenbank (§§ 87a ff. UrhG, EU-Datenbankrichtlinie 96/9/EG)? Wer ist Datenbankhersteller (wesentliche Investition)?
2. Ist das wöchentliche, automatisierte Auslesen eine Entnahme/Weiterverwendung „wesentlicher Teile“ oder die wiederholte systematische Entnahme unwesentlicher Teile? Relevante Rechtsprechung prüfen, u. a. EuGH C-762/19 (CV-Online Latvia, Metasuchmaschine), EuGH C-30/14 (Ryanair/PR Aviation, vertragliche Beschränkungen bei nicht geschützten Datenbanken), EuGH C-203/02 (British Horseracing), EuGH C-202/12 (Innoweb/Wegener), BGH-Rechtsprechung zu Screen Scraping (z. B. I ZR 224/12).
3. Text- und Data-Mining-Schranke § 44b UrhG / Art. 4 DSM-Richtlinie: Greift sie für unseren Zweck (dauerhafte Speicherung und Anzeige)? Was bedeutet ein maschinenlesbarer Nutzungsvorbehalt (robots.txt, AGB, TDM-Reservation-Protocol) – prüfe konkret, ob Lidl, ALDI NORD, Penny, Netto, Kaufland, Marktguru einen solchen Vorbehalt erklärt haben.
4. Sind reine Fakten (Produktbezeichnung, Preis, Zeitraum) frei? Ab wann sind Produktbeschreibungen/Werbetexte urheberrechtlich geschützt?
5. Produktfotos: Schutz als Lichtbild (§ 72 UrhG) oder Werk. Ist Hotlinking/Einbetten (Link auf das Bild beim Händler) zulässig (EuGH C-466/12 Svensson, C-160/15 GS Media, C-392/19 VG Bild-Kunst)? Was ist mit Speichern/Kopieren? Welche Alternativen sind sauber (eigene Fotos, Symbolbilder, lizenzierte Produktbild-Datenbanken, Herstellerbilder über GS1/Produktdatenbanken)?
6. Prospekt-PDFs: Darf man sie anzeigen, verlinken, auswerten (Text/Preise extrahieren)?

### B. Vertragsrecht, Nutzungsbedingungen, technische Schutzmaßnahmen
7. Binden AGB/Nutzungsbedingungen der Websites (Scraping-Verbote) uns rechtlich, wenn wir nur öffentliche Seiten abrufen, ohne Login/Zustimmung (Browsewrap)? Unterschied zu Marktguru-API mit aus dem Web-Client entnommenen Schlüsseln.
8. Strafrechtliche Risiken: § 202a StGB (Ausspähen von Daten), § 303a/b StGB – relevant bei Nutzung nicht-öffentlicher API-Schlüssel oder beim Umgehen von Bot-Schutz? Klare Grenze ziehen, was technisch erlaubt ist.
9. § 95a UrhG (Umgehung technischer Schutzmaßnahmen) und Hausrecht/virtuelles Hausrecht.

### C. Wettbewerbs- und Markenrecht
10. UWG: Gezielte Behinderung (§ 4 Nr. 4), unlautere Nachahmung/Ausbeutung (§ 4 Nr. 3), vergleichende Werbung (§ 6) – fällt eine neutrale Gegenüberstellung von Angeboten darunter, und was müssen wir dann beachten?
11. Markenrecht: Dürfen wir Händlernamen, Logos, Ladenfarben verwenden (§ 23 MarkenG, beschreibende/nominative Nutzung)?
12. Preisangaben: Pflichten nach Preisangabenverordnung (PAngV, inkl. Grundpreis, § 11 PAngV Streichpreis/„niedrigster Preis der letzten 30 Tage“), Haftung für falsche/veraltete Preise, nötige Hinweise („ohne Gewähr“, Stand, Quelle).

### D. Saubere Alternativen und Marktpraxis
13. Wie beschaffen bestehende Anbieter ihre Daten (Marktguru, kaufDA/Bonial, Offerista, MeinProspekt, Smhaggle, Bring!, Supermarkt-Apps von Preisvergleichern)? Welche Geschäftsmodelle stehen dahinter (Händler zahlen für Reichweite?)?
14. Gibt es lizenzierbare Datenfeeds für Supermarkt-Angebote in Deutschland? Anbieter, ungefähre Kosten, Konditionen, Mindestvertragslaufzeiten, Eignung für ein Startup.
15. Partnerschaften mit Händlern: Realistisch für ein werbefreies, nutzerfinanziertes Modell? Welche Argumente/Modelle funktionieren (z. B. Affiliate, anonyme Nachfrage-Insights)?
16. Gibt es Präzedenzfälle, in denen Händler oder Prospekt-Plattformen gegen Aggregatoren/Scraper vorgegangen sind (Abmahnungen, Urteile, Vergleiche)? Was war die typische Konsequenz (Unterlassung, Schadensersatz, Höhe)?

### E. Werbung, Login, App-Stores, Datenschutz
19. Werbung (AdMob o. ä.) in einer App, die Händlerdaten zeigt: Ändert Werbung die rechtliche Bewertung der Datennutzung (kommerzielle Verwertung, UWG)? Was, wenn Werbenetzwerke Anzeigen von Supermärkten ausspielen (Neutralität, Ausschluss von Kategorien)?
20. Consent für Werbung (TTDSG/TDDDG § 25, DSGVO, Consent-Banner/CMP, personalisierte vs. nicht personalisierte Anzeigen), Pflichtangaben.
21. Abo-Recht: Kündigungsbutton, Preisangaben im Abo, Widerrufsrecht bei In-App-Käufen über Google/Apple, Pflichtangaben auf der Paywall.
22. Login und Konto: Pflichten zu Kontolöschung und Datenexport (DSGVO Art. 17/20, Google-Play- und Apple-Vorgaben zur Kontolöschung in der App).

### F. Datenfeed und Anfragen an Händler
23. Erstelle eine Liste der zuständigen Stellen/Kontakte (Presse, Partnerschaften, Digital/E-Commerce) bei Lidl, ALDI NORD, Penny (REWE Group), Netto Marken-Discount (Edeka), Kaufland sowie bei Datenanbietern (Marktguru, Offerista/Bonial/kaufDA u. a.), soweit öffentlich auffindbar.
24. Entwirf eine kurze, professionelle Anfrage-E-Mail (Deutsch), mit der wir um Erlaubnis oder Lizenz für die Nutzung der Angebotsdaten bitten.

### G. App-Store und Datenschutz (kurz)
17. Apple App Store / Google Play: Richtlinien zu Inhalten Dritter und geistigem Eigentum – was verlangen sie bei aggregierten Händlerdaten?
18. DSGVO nur für Nutzerdaten (Konto, Listen, Präferenzen): Mindestanforderungen für ein MVP mit Abo (Supabase in der EU, RevenueCat).

## Gewünschtes Ergebnis
1. **Kurzfazit (max. 10 Zeilen):** Was ist für ein MVP mit zahlenden Nutzern vertretbar, was nicht.
2. **Risikomatrix** pro Quelle (Marktguru-API, Kaufland-Website, ALDI-NORD-Website, Penny, Lidl, Netto, Prospekt-PDFs) und pro Datenart (Fakten, Texte, Bilder, Logos): Risiko niedrig/mittel/hoch, Begründung, Quelle.
3. **Grüne Zone:** konkrete Regeln, was wir technisch tun dürfen (z. B. nur öffentliche Seiten, Abrufhäufigkeit, robots.txt beachten, nur Fakten speichern, eigene Bilder, Quellenangabe, Löschung abgelaufener Daten).
4. **Rote Zone:** was wir sofort lassen oder umbauen sollten.
5. **Optionen für eine saubere Datenquelle** mit Vor-/Nachteilen und groben Kosten.
6. **Fragenliste für den Fachanwalt** (IT-/Urheber-/Wettbewerbsrecht), priorisiert, plus grobe Kosten einer solchen Erstberatung.
7. Kontaktliste und E-Mail-Entwurf (Fragen 23–24).
8. Alle Quellen mit Link; Urteile mit Gericht, Datum, Aktenzeichen. Wo du dir unsicher bist, schreibe das ausdrücklich.

## Ablage des Ergebnisses (wichtig)
- Schreibe das vollständige Ergebnis als Markdown in **`docs/research/rechtliche-pruefung.md`** im GitHub-Repo `skief-debug/aggregator-sparen`
  (Branch `master`), wenn du Schreibzugriff hast. Sonst gib es als ein einziges Markdown-Dokument aus, das ich dort ablege.
- Ergänze in `docs/roadmap.md` unter „Offene Recherchen“ das Datum und hake den Punkt ab.
- Lies vorher `CLAUDE.md` im Repo, um den Projektkontext zu kennen. Wenn du beim Recherchieren auf neue offene Fragen stößt, liste sie am Ende
  unter „Offene Folgefragen“ und beantworte sie, soweit möglich, selbst in einer zweiten Runde.
