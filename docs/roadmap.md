# Roadmap aggreGATOR / SparGator

Jeder Agent: erledigte Punkte abhaken (`[x]`), neue Erkenntnisse mit Datum ergänzen.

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
- [ ] Rechtliche Prüfung Datenbeschaffung + Werbung + Login → Prompt: `docs/research/rechtliche-pruefung-prompt.md`,
      Ergebnis nach `docs/research/rechtliche-pruefung.md`
