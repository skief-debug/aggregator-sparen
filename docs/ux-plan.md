# UX-Plan „aggreGATOR“ (Stand 12/2026)

Quelle: Google Doc „MASTER-PROMPT: UI/UX-Optimierung aggreGATOR & 10-Varianten-Challenge“,
erarbeitet im Gemini-Live-Chat (https://share.gemini.google/PS14LM2Um31H). Hier die verbindlichen Punkte.

## Leitbild
Persönlicher Einkaufs-Kurator: maximale Reduktion von visuellem Rauschen. Nutzer sehen nur Relevantes
(eigene Präferenzen) und speichern feste Such-Konfigurationen.

## Entscheidungen
1. **Laden-Auswahl:** horizontale Store-Leiste fällt weg → kompaktes Dropdown „Läden“. Läden per Herz favorisieren;
   nur Favoriten fließen in den Discovery-Feed. Prospekte-Tab: Favoriten oben, Trennlinie, Rest darunter.
2. **Suche vor Filter:** Suche überschreibt eine aktive Kategorie temporär. Beim Löschen (X) zurück in den
   **vorherigen Filterzustand**, nicht auf den Startbildschirm.
3. **„Meine Suchen“ (eigener Tab):** im Feed konfigurierte Kriterien (Läden + Kategorien + Zeitraum) speichern;
   Tippen lädt die Filterlogik und springt in den Feed.
4. **Wochen-Vorschau:** aktuelle + nächste Woche in **einer** chronologischen Liste. Fehlende Vorschau-Daten eines Markts
   nie ausblenden, sondern als Platzhalter zeigen („Vorschau für ALDI folgt in Kürze“).
5. **Kacheln:** gut sichtbares Rabatt-Badge in %.
6. **Kein Store-übergreifendes Merging** gleicher Produkte (verwirrt beim Preisvergleich). Clustering innerhalb einer
   Kategorie später (z. B. alle Tomaten zusammen). Start: saubere Kategorisierung und Filter, kein KI-Product-Matching.
7. **Einkaufsliste:** gruppiert nach Markt (kein Marktname auf der Kachel), darin nach Woche (aktuell / nächste).
   Kachel: Bild, exakte Bezeichnung, Gültigkeit. Wischen rechts→links entfernt; Button „Liste leeren“.

## Entschieden über Prototypen
- **Kachel (12/2026):** Variante 1 „Klassisch“ (Bild, Rabatt-Badge oben links, Laden-Chip, Preis groß, Streichpreis, „bis Sa“).
  Dazu **umschaltbare Dichte**: 2 Spalten (Variante 1) oder 3 Spalten (Variante 8 „Dichtes Raster“), Wahl wird gespeichert.
  Verworfen: 2–7, 9, 10 (u. a. Laden-Kopf, weil 5 Ladenfarben mit dem Rabatt konkurrieren).
- **Filter/Läden-Auswahl wird gespeichert:** App öffnet so, wie der Nutzer sie verlassen hat.
- **Tabs: 5**, Discovery unten links, „Meine Suchen“ unten in der Mitte (gespeicherte Filter-Sets, z. B. „Süßigkeiten“).

## Prototyp-Challenge (Artefakte, je 10 Varianten)
1. Laden-Auswahl (Dropdown, Multi-Select)  2. Übergang „Meine Suchen“ → Feed  3. Hinweise fehlende Wochen-Daten
4. Kachel-Hierarchie (Rabatt, Ablaufdatum)  5. Einkaufsliste (Markt-Trenner, Swipe-Feedback)

## Offene Fragen (werden über die Prototypen entschieden)
1. Name: aggreGATOR (Plan) vs. SparGator (app.json)
2. Dropdown = dauerhafte Favoriten oder temporärer Filter innerhalb der Favoriten?
3. Suche nur in Favoriten oder in allen Läden (Vision: „Brokkoli → alle Läden“)?
4. „Manuelle Kategorisierung“ = eigene Kategorienliste, automatische Einordnung?
5. „Meine Suchen“ wöchentlich neu ausgewertet, mit Suchbegriff? (Grundlage für Pro-Preisalarm)
6. Abgelaufene Listen-Artikel: ausgrauen / entfernen / warnen? Abhaken zusätzlich zu Wischen?
7. Tabs: Entdecken · Meine Suchen · Liste · Prospekte?
8. Login / Onboarding / Paywall in dieser Runde?
