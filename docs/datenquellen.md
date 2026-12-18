# Datenquellen und Regeln (Stand 18.12.2026)

## Grundregeln (verbindlich, siehe Recht-Recherche)
- **Keine Marktguru-Daten** (nicht-öffentliche API, Web-Client-Schlüssel, Prospekt-/Bild-CDN) – vollständig entfernt.
- Nur **öffentliche Händler-Seiten**, nur **Fakten**: Produktname, Marke, Packungsgröße, Preis, Grundpreis, Gültigkeit, Markt, Quelle (`source_url`), Stand (`scraped_at`).
- Keine Werbetexte, keine Prospekt-Seiten/Bilder kopieren. Produktbild nur als **Hotlink** auf die Händler-URL (keine Kopie, keine Schutzumgehung).
- **Bot-Schutz, Captcha, Login nie umgehen.** Niedrige Frequenz: 1 Lauf täglich 04:00 UTC, je Markt 1–2 Seitenabrufe.
- Abgelaufene Angebote werden täglich gelöscht (`run_scrapers()`).
- **Streichpreis** nur, wenn der Händler ihn als Referenz ausweist: `reference_price_type = 'lowest_30d'`. `uvp` oder unbekannt → App zeigt nur den aktuellen Preis.
- **Card-Preis** nur zusammen mit Bedingung (`app_price_condition`, z. B. „Mit Kaufland Card XTRA“).

## Status pro Markt
| Markt | Quelle | robots.txt (18.12.) | Status |
|---|---|---|---|
| Kaufland | filiale.kaufland.de/angebote/aktuelle-woche.html + naechste-woche.html (HTML-Kacheln) | erlaubt; gesperrt nur `/angebote/*/detail` (nutzen wir nicht) | ✅ aktiv |
| ALDI NORD | aldi-nord.de/angebote.html (eingebettetes JSON `__NEXT_DATA__`) | erlaubt; gesperrt nur `?filters` u. a. | ✅ aktiv (nur aktuelle Woche) |
| Penny | `/.rest/market` → Region der Filiale Wadersloh (230430) → penny.de/angebote/<Region>, schema.org-JSON-LD (Name, Packung, Grundpreis, Preis, Gültigkeit, Bild, Produkt-URL) | `Allow: /` | ✅ aktiv inkl. nächster Woche (kein Streichpreis auf der Seite) |
| Lidl | lidl.de | erlaubt; gesperrt u. a. `search?q=`, `?offset=`, `?id=` | ⛔ Lebensmittel-Wochenangebote nicht als Kacheln auf der Website (nur Prospekt-Viewer = tabu, und Lidl-Plus-App). Strukturierte Daten (`data-grid-data`) nur für Non-Food-Aktionen. ⚠️ Test: via Marktguru (nicht für Rollout). |
| Netto | – | `/media/handzettel/` gesperrt + Bot-Schutz (Akamai) | ⛔ direkt nicht verfügbar, kein Umgehen. ⚠️ Test: via Marktguru (nicht für Rollout). |

Offen: TDM-Nutzungsvorbehalt (§ 44b UrhG) in AGB/Impressum je Händler prüfen und hier eintragen; Takedown-Kontakt in App/Impressum.

## Kategorisierung
Gemeinsame Regeln für alle Märkte: `supabase/functions/_shared/categorize.ts` (Kategorie + Unterkategorie, Alkohol-/Non-Food-Flag).
Stand 18.12.: ALDI 32 % „Sonstiges“, Kaufland 38 % → nach Regel-Erweiterung niedriger (nächster Lauf). Rest → KI-Stufe (geplant).

## App-Darstellung (umgesetzt 18.12.)
- `apps/mobile/lib/pricing.ts`: Streichpreis/Rabatt nur bei `lowest_30d`, Grundpreis direkt neben dem Preis „1,99 € (3,98 €/kg)“, Card-Preis nur mit Bedingung.
- Detailseite: Quelle (Händler-Website + Link zum Angebot), Datenstand, Hinweis „ohne Gewähr, keine Partnerschaft“, Button „Falschen Preis melden“ → Tabelle `price_reports` (nur Einfügen erlaubt).
- Prospekte-Tab: nur Links auf die offiziellen Prospekt-Seiten der Händler, keine Marktguru-Bilder mehr.
- Offen: `discount_pct` in der DB wird noch aus UVP berechnet (nur für Sortierung genutzt, nicht angezeigt) → beim nächsten Scraper-Deploy nur noch bei `lowest_30d` setzen.

## Lidl im Detail (geprüft 18.12.)
- Prospekt-Plattform der Schwarz-Gruppe: `endpoints.leaflets.schwarz/v4/flyer?flyer_identifier=<id>&region_id=0` (öffentlich, ohne Login),
  Prospekt-IDs von lidl.de/c/online-prospekte.
- Strukturierte Produkte (Titel, Marke, Preis, Bild-URL, Lidl-Kategorie): nur **Wein/Spirituosen + Non-Food** (z. B. 188 Stück, KW 51).
- **Lebensmittel** nur als Prospektseiten-Bild; `keyWords` enthält OCR-Text (Produktnamen, Rabatte), aber **ohne verlässliche Preis-Zuordnung**.
- Folge: Lebensmittel-Angebote von Lidl gibt es nur über (a) Lizenz/Freigabe oder (b) Auswertung der Prospektbilder (rechtlich offen, Anwalt).

## Netto im Detail
- Alle Seiten liefern Servern 403 (Akamai-Bot-Schutz); Prospekte in robots.txt gesperrt. Umgehen ist verboten.
- Folge: Netto nur über Lizenz/Freigabe (Netto direkt oder Datenanbieter).

## Woher Prospekt-Plattformen ihre Daten haben
Händler liefern Prospekte + Angebotsdaten freiwillig an Plattformen (Marktguru, kaufDA/Bonial, Offerista …) und bezahlen für die Reichweite (Werbekanal).
Dauerhaft und sauber für alle Märkte → Lizenz bei einem Datenanbieter oder direkte Freigabe der Händler.

## ⚠️ Test-Quelle Marktguru (Lidl + Netto, seit 18.12.)
- Zweck: MVP privat testen, solange es für Lidl/Netto keine saubere Quelle gibt. **Rote Zone – nicht für Store-Rollout.**
- Funktion `scrape-marktguru-test` (täglich in `run_scrapers()`), jedes Angebot hat `data_source = 'marktguru'`, keine Streichpreise (30-Tage-Referenz unbekannt).
- Stand 18.12.: Lidl 827 (davon 303 nächste Woche), Netto 383.
- Vor dem Launch entfernen:
  ```sql
  -- in run_scrapers() 'scrape-marktguru-test' aus dem Array streichen, dann:
  delete from deals where data_source = 'marktguru';
  ```
