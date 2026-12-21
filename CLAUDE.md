# SparGator – Projektkontext

## Produktvision (der Kern, an dem sich jede Entscheidung misst)
SparGator führt die Wochenangebote aller Supermärkte (aktuell Lidl, ALDI NORD, Penny, Netto, Kaufland; später z. B. REWE)
**in einer gemeinsamen Produktlogik** zusammen. Das ist der Mehrwert und das MVP:

- Suche „Brokkoli“ → alle Brokkoli-Angebote **aller** Läden nebeneinander.
- Suche „Steak“ → zuerst direkte Treffer (Steak), dann verwandte (Rind), dann die Oberkategorie (Fleisch);
  z. B. Putensteak erscheint, Hähnchenschenkel weiter unten. Ranking in Stufen A (Produkttyp) → B (Unterkategorie) → C (Kategorie).
- Gleiche Filter für alle Läden: Jeder Markt benennt Produkte anders („Rinderhack“ vs. „Hackfleisch gemischt“),
  in der App landen sie unter **derselben** Kategorie. Andere Prospekt-Apps mischen die Läden nicht – genau das tun wir.
- Zwei-Wochen-Planung: Angebote dieser **und** nächster Woche vergleichbar („Steaks nächste Woche -30 % → jetzt nur 1 kaufen“).
- **Geschäftsmodell: Freemium, neutral.** Free mit allgemeiner Werbung (z. B. Google AdMob); Pro-Abo (Ziel ~5 €/Monat)
  entfernt Werbung und schaltet Pro-Funktionen frei (mehr gespeicherte Suchen/Listen usw.). Kunde zahlt für Zeit- und Geldersparnis.
  Neutralität bleibt: keine gekauften Platzierungen, keine Empfehlung „geh lieber zu Penny“. Fertiges Produkt statt „bau dir das selbst mit KI“.
  Roadmap: `docs/roadmap.md`.
- Später: persönliche Wochenberichte (Ernährungsziel, feste Einkaufsliste, bevorzugte Läden), Monetarisierung als Abo.

## Aktueller Fokus: UX-Umbau zum MVP
Verbindlicher Plan: `docs/ux-plan.md` (Kurator-Prinzip, Laden-Dropdown mit Favoriten, „Meine Suchen“,
Wochen-Vorschau mit Platzhaltern, kein Store-übergreifendes Merging, Einkaufsliste nach Markt/Woche).
Vorgehen: klickbare Prototypen (Artefakte, Varianten-Umschalter, echte Daten) → Nutzer wählt → Umsetzung in `apps/mobile`.
Danach: Login, kurzes Onboarding, Free + Paywall (Pro nur für messbaren Spar-Mehrwert), Store-Launch, Investoren.

## Daten-Pipeline (Supabase-Projekt „SparGator“, ref `xjufavghsfvhltqonhkp`)
Details: `supabase/README.md`. Kurz:
- `pg_cron` täglich 04:00 UTC → `public.run_scrapers()` → Edge Functions → Tabelle `deals` → View `deals_with_store` → App.
- Pro Markt ein Lese-Modul, alle liefern dasselbe `deals`-Format (Titel, Marke, Preis, Streichpreis, Grundpreis, Bild, gültig von/bis).
- Region: PLZ **59329** (Wadersloh) → **ALDI NORD**, nicht ALDI SÜD.
- Quellen: **nur öffentliche Händler-Seiten, nur Fakten** (Regeln + Status pro Markt: `docs/datenquellen.md`).
  Direkt (sauber): Kaufland, ALDI NORD, Penny. **⚠️ Lidl + Netto laufen vorübergehend über Marktguru (`scrape-marktguru-test`, `data_source='marktguru'`) – NUR für private Tests, rote Zone, NICHT für den Store-Rollout.** Vor dem Launch entfernen (Befehl in `docs/datenquellen.md`) oder durch Lizenz/Freigabe ersetzen.
- Pflichtfelder je Angebot: `source_url`, `scraped_at`, `reference_price_type` (Streichpreis nur bei `lowest_30d`), `app_price_condition`.
- Schutzregel: Liefert eine Quelle (fast) nichts, bleiben die alten Daten stehen – die App wird nie leer.
- Daten sind in deutscher Zeit (Marktguru liefert UTC, Montag 00:00 = Sonntag 23:00Z).

## Kategorisierung (geplant, nicht gebaut)
- KI wird **nur** zum Einordnen/Clustern der Kacheln genutzt, nicht zum Auslesen der Prospekte.
- Regeln für alle Märkte: `supabase/functions/_shared/categorize.ts`.
- 3 Stufen: Gedächtnis (Produkt schon bekannt) → deterministische Regeln → KI nur für den Rest (Text, keine Bilder).
- Pro Produkt: 1 Hauptkategorie + 1 Unterkategorie (Filter), Produkttyp + Tags (Suche, z. B. `vegan`, `proteinreich`).
- Unterkategorien-Basis: die Liste in der View `deals_with_store` (`category_order`).
- Manuelle Korrekturen überschreiben KI dauerhaft. Ziel ≥ 99 % korrekt, gemessen an Stichproben.

## App
- Expo / React Native unter `apps/mobile`. Liest `deals_with_store` mit dem öffentlichen Anon-Key (RLS: nur lesen).
- Prospekte-Tab verlinkt nur auf die offiziellen Prospekt-Seiten der Händler (`app/(tabs)/prospekte.tsx`). Preisregeln: `lib/pricing.ts`.
- Releases: Tag `v*` → GitHub Action baut APK → Auto-Updater in der App (`UPDATE_LOGIC.md`).
  Der Action-Schritt „Build APK (Local)“ braucht das GitHub-Secret `EXPO_TOKEN` (Expo-Konto `ansgarsl`, dort liegt der Signaturschlüssel). Fehlt noch → Action rot.
  Funktionierender Weg (seit 1.0.9): EAS-Build über den Expo-Connector (`@ansgarsl/spargator`, Profil `apk`, baseDirectory `apps/mobile`, Repo in Expo verknüpft).
  Releases anlegen darf ein Agent nicht (GitHub-Proxy 403) → APK-Link direkt geben oder Nutzer lädt sie ins Release hoch.
- Backend-Änderungen (Supabase) wirken sofort, ohne App-Update.

## Zusammenarbeit mehrerer KI-Agenten
- **Diese Datei ist die einzige Quelle der Wahrheit.** `AGENTS.md` und `GEMINI.md` verweisen nur hierher.
- Pläne, Entscheidungen, Recherchen liegen in `docs/` (nicht nur im Chat). Jeder Agent liest vor der Arbeit CLAUDE.md + `docs/roadmap.md`
  und hakt dort erledigte Punkte ab.

## Arbeitsweise
- Nutzer will lernen: Schlussfolgerungen logisch herleiten, direkt auf den Punkt, 1–2 Schritte vorausdenken.
- Erst planen, dann nach Freigabe umsetzen, wenn es um größere Bausteine geht (z. B. KI-Kategorisierung).
