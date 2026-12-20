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

## Geklärte Fragen (12/2026)
1. Name: egal, später festlegen.
2. Läden: Herz = Favoriten. Im Discovery-Tab (unten links) Favoriten mit einem Tipp alle wählen, einzelne ab-/zuwählen
   oder weitere Läden dazunehmen. Auswahl wird gespeichert.
3. Suche: über die aktuell gewählten Läden (Details beim Prototyp).
4. Kategorisierung (Produkt-Routing: Aufschnitt/Fleisch/roh/fertig …): später, nicht parallel zum UX-Umbau.
5. Meine Suchen: gespeicherte Filter-Sets, ohne Suchbegriff, ohne agentische KI. Details beim Prototyp.
6. Abgelaufene Angebote verschwinden (auch von der Liste). Einkaufsliste (Tab unten rechts davon): Abhaken + Wegwischen,
   genaue Gesten beim Prototyp.
7. 5 Tabs: Discovery (links) · … · Meine Suchen (Mitte) · Einkaufsliste · Menü/Account (rechts).
8. Login/Onboarding/Paywall: nach dem UX-Umbau (siehe `docs/roadmap.md`).

## Feedback Prototyp v3 (20.12.)
- Läden-Dropdown oben: passt.
- Kategorie-Chips müssen auch am PC seitlich scrollbar sein (Maus/Drag), nicht nur per Swipe.
- **Mehrfachauswahl** bei Kategorien/Unterkategorien (z. B. Obst & Gemüse + TK-Pizza gleichzeitig).
- **Meine Suchen = eigener Editor:** „Neue Suche“ → Name (z. B. „Wocheneinkauf“) → Positiv-Liste aus Produkten/Unterkategorien
  (Nudeln, Rinderhack, TK-Gemüse, TK-Pizza …). Nur Positivfilter: Was nicht gewählt ist, erscheint nicht
  (TK-Pizza gewählt → andere TK-Produkte bleiben weg). Öffnen = Entdecken mit diesen Filtern vorbelegt.
- **Themen-Suche** „High Protein“: Tag-basiert (Hähnchen, Rind, Skyr, Magerquark, Harzer, Mozzarella light …) → braucht Tags aus der Kategorisierung.
- Später: Interessen aus Ernährungs-App (z. B. Yazio-Export) als Vorlage für Meine Suchen.
- Spalten: Standard 3; 2/3-Umschalter darf ins Menü → Einstellungen statt in die Kopfzeile.
- Prospekte-Herz = Favorit, erscheint im Läden-Dropdown unter Favoriten.
- Alle 5 Läden müssen drin sein (Lidl/Netto über Test-Quelle).
- Paid-Features im Test nur simulieren.
- Ziel: schnell **echte App auf dem Handy mit Live-Daten** testen, statt weiter nur Artefakt.
