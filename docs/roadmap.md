# Roadmap aggreGATOR / SparGator

Jeder Agent: erledigte Punkte abhaken (`[x]`), neue Erkenntnisse mit Datum ergänzen.

## UX-Prototyp (aktuell)
- [x] Ganze App als klickbarer Prototyp: `docs/prototypes/app-prototyp.html` (Artefakt: https://claude.ai/artifact/UnaWPMShpQW4a1Bc6Q3qi2)
- [ ] Ansgar klickt durch → Feedback → Iteration → erst dann Umsetzung in `apps/mobile`

## Woche 1 (ab 18.12.): Daten sauber
- [x] Marktguru komplett raus (Scraper deaktiviert, Daten gelöscht, Altcode entfernt)
- [x] Pflichtfelder Quelle/Stand/Referenzpreis-Typ/Card-Bedingung, tägliches Löschen abgelaufener Angebote
- [x] Gemeinsame Kategorisierung (Regeln) für alle Märkte
- [x] robots.txt dokumentiert (`docs/datenquellen.md`)
- [x] Penny direkt (schema.org-Daten der regionalen Angebotsseite, inkl. nächster Woche)
- [x] Lidl geprüft: Lebensmittel-Angebote nicht öffentlich als Kacheln → vorerst nicht dabei
- [x] App: Prospekte-Tab ohne Marktguru, Grundpreis neben Preis, Streichpreis nur bei `lowest_30d`, Quelle/Stand/Melde-Button (Code fertig, noch kein Release)
- [ ] App: Lidl/Netto-Filter in der App als „derzeit nicht verfügbar“ kennzeichnen
- [ ] Erweiterte Kategorie-Regeln + `discount_pct` nur bei `lowest_30d` in Kaufland/ALDI-Scraper deployen
- [ ] TDM-Vorbehalt je Händler prüfen, Takedown-Kontakt

## Woche 2: Recht/Auth/Monetarisierung
- [ ] Impressum, Datenschutz, AGB in App + Web; Konto löschen (App + Web-Link); Kündigungsbutton; Widerruf
- [ ] Supabase Auth (E-Mail-Bestätigung, Passwort-Reset), RLS Nutzer-Tabellen, Lösch-Edge-Function inkl. RevenueCat
- [ ] UMP-Consent + AdMob (Nein = nicht personalisiert, Widerruf in Einstellungen)
- [ ] RevenueCat (Entitlement `premium`, 6,99 €/Monat, 7 Tage Test, Restore) + Paywall v1; Free-Limits
- [ ] Onboarding-Quiz → Ersparnis zeigen → Paywall

## Woche 3: Play-Test
- [ ] Data Safety, Store-Listing, geschlossener Test, Bugfix Datenqualität

## Nächste Sitzung (Fr)
- [ ] **Zuerst:** Ansgar macht Screenshots aller App-Ansichten (Discovery, Filter/Läden, Meine Suchen, Liste, Prospekte, Menü)
- [ ] Ganze App als klickbares Artefakt nachbauen (aus Code + Screenshots), mit Kachel 1 + 2/3-Spalten-Umschalter
- [ ] User-Flow live durchklicken, UI/UX/Logik schärfen (siehe `docs/ux-plan.md`)
- [ ] Automatischen APK-Build reparieren (Action-Schritt „Build APK (Local)“ schlägt seit 10/2026 fehl)
- [ ] Updater als wiederverwendbaren Baustein klären (wird in mehreren Repos genutzt)

## Danach, in dieser Reihenfolge
- [ ] Gewählte UX in `apps/mobile` umsetzen → Release → Test auf dem Handy
- [ ] Login: Supabase Auth (E-Mail/Passwort, Google; Apple für iOS)
- [ ] Menü/Account-Tab: Konto löschen, Datenexport, Datenschutzerklärung, Impressum
- [ ] Kurzes Onboarding (Läden/Favoriten, PLZ)
- [ ] Monetarisierung: Free mit Werbung (AdMob) · Pro ~5 €/Monat ohne Werbung + Pro-Funktionen (RevenueCat oder Superwall)
- [ ] Kategorisierung/Produkt-Routing (Regeln → KI, ggf. Bild, menschliche Stichprobe), siehe CLAUDE.md
- [ ] Datenquellen: Penny/Lidl direkt, nächste Woche früher; rechtliche Klärung (`docs/research/`)
- [ ] Play Store (geschlossener Test), später iOS
- [ ] Investoren-Material (Traction, Ersparnis pro Nutzer)

## Offene Recherchen
- [ ] Konkurrenz-/UX-Analyse → Prompt: `docs/research/konkurrenz-ux-prompt.md`, Ergebnis nach `docs/research/konkurrenz-ux.md`
- [ ] Rechtliche Prüfung Datenbeschaffung + Werbung + Login → Prompt: `docs/research/rechtliche-pruefung-prompt.md`,
      Ergebnis nach `docs/research/rechtliche-pruefung.md`

## App v1.0.9 – UX-Umbau (20.12., Code fertig)
- [x] Entdecken: Läden-Dropdown (Haken = sichtbar, Herz = Favorit), Woche (diese/nächste/beide), Kategorien + Unterkategorien mit Mehrfachauswahl, Hinweis wenn ein Markt nächste Woche noch fehlt
- [x] Kachel 1, Standard 3 Spalten, 2/3 im Menü umschaltbar
- [x] Meine Suchen: Editor (Name, Kategorien/Unterkategorien, eigene Begriffe, Läden), nur Positivfilter, Zähler diese/nächste Woche
- [x] Liste: nach Markt + Woche, Abhaken, Menge, „Erledigte weg“, abgelaufene fallen raus, Gratis-Limit 20
- [x] Menü: Pro simulieren (Test), Datenstand, Platzhalter Konto/Rechtliches
- [x] Alle Angebote einmal laden (≈2k), Filtern auf dem Gerät → Mehrfachauswahl/Zähler sofort
- [x] APK-Build 1.0.9 über Expo-Connector (EAS, Build 2396a9af, 21.12.) – Fixes: .npmrc legacy-peer-deps, Lockfile neu, @expo/metro-runtime + expo-asset
- [ ] GitHub-Release v1.0.9 mit APK (Agent darf keine Releases anlegen → Nutzer) / GitHub-Action mit `EXPO_TOKEN` reparieren
- [ ] Themen-Suche „High Protein“ (braucht Tags aus der Kategorisierung)
