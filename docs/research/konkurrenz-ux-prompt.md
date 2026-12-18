# Prompt: Konkurrenz- und UX-Analyse (für Muse / Gemini Deep Research)

Lies zuerst `CLAUDE.md`, `docs/ux-plan.md` und `docs/roadmap.md` im Repo `skief-debug/aggregator-sparen`, damit du Produkt und MVP kennst.
Den klickbaren Prototyp findest du unter `docs/prototypes/app-prototyp.html`.

## Auftrag
Analysiere die Apps, mit denen SparGator konkurriert oder von denen es lernen kann, mit Fokus auf **UI/UX und einzelne Funktionen**:
- Händler-Apps: Lidl Plus, Kaufland, ALDI Nord, Penny, Netto, REWE
- Prospekt-/Angebots-Apps: Marktguru, kaufDA, MeinProspekt, Smhaggle
- Einkaufslisten-Apps: Bring!, Listonic, AnyList (Benchmark für die Einkaufsliste)

Pro App:
1. Startbildschirm und Navigation (Tabs, Menüs), wie wird gefiltert (Markt, Kategorie, Woche)?
2. Angebotskachel: Was steht drauf, wo sitzt der Rabatt, wie werden Grundpreis und Gültigkeit gezeigt?
3. Suche: Wie gut findet sie verwandte Produkte (z. B. „Steak“ → Rind)? Gibt es Synonyme/Vorschläge?
4. Einkaufsliste: Gruppierung, Abhaken, Wischen, Teilen, Sortierung nach Laden/Gang.
5. Personalisierung: Favoriten, Benachrichtigungen, Preisalarme, gespeicherte Suchen.
6. Monetarisierung: Werbung (wo, wie aufdringlich), Abo/Pro, Paywall-Zeitpunkt, Onboarding.
7. **Clevere Funktionen, die SparGator übernehmen könnte** – mit Aufwand (klein/mittel/groß) und Nutzen für das MVP.
8. Was nervt Nutzer (App-Store-Bewertungen auswerten: häufigste Beschwerden)?

## Rahmen
- Nur öffentlich sichtbare Informationen (Store-Seiten, Screenshots, Bewertungen, eigene Nutzung). Kein Reverse Engineering von Code oder Schnittstellen.
- SparGator bleibt neutral (keine gekauften Platzierungen) und führt alle Läden in einer gemeinsamen Kategorielogik zusammen – bewerte Ideen daran.

## Ergebnis
Schreibe das Ergebnis als Markdown nach **`docs/research/konkurrenz-ux.md`** (wenn du Schreibzugriff hast, sonst als ein Dokument ausgeben):
1. Kurzfazit (max. 10 Zeilen): Was machen die Besten, wo ist die Lücke für SparGator?
2. Tabelle pro App (Punkte 1–6 kurz).
3. Top-10-Ideen zum Übernehmen, priorisiert nach Nutzen/Aufwand, jeweils mit Bezug zu einem Tab im Prototyp.
4. Top-5-Fehler der Konkurrenz, die wir vermeiden.
Hake danach in `docs/roadmap.md` unter „Offene Recherchen“ den Punkt ab.
