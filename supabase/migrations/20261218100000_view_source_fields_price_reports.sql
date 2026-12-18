-- Expose provenance fields to the app; allow anonymous "wrong price" reports (insert-only).
create or replace view public.deals_with_store with (security_invoker = true) as
with t as (select (now() at time zone 'Europe/Berlin')::date as today)
SELECT d.id, d.store_id, d.title, d.brand, d.subtitle, d.price, d.original_price, d.app_price, d.is_app_exclusive,
    d.unit, d.price_per_unit, d.price_per_unit_label, d.discount_pct, d.valid_from, d.valid_to,
    (CASE
        WHEN d.valid_to < t.today THEN 'expired'::text
        WHEN d.valid_from < date_trunc('week', t.today)::date + 7 THEN 'current_week'::text
        WHEN d.valid_from < date_trunc('week', t.today)::date + 14 THEN 'next_week'::text
        ELSE 'upcoming'::text
    END)::character varying(20) AS timing_tag,
    d.image_url, d.category, d.subcategory, d.tags, d.is_non_food, d.is_junk_food, d.is_alcohol, d.scraped_at, d.created_at,
    s.name AS store_name, s.slug AS store_slug, s.primary_color AS store_color, s.text_color AS store_text_color,
    (CASE d.category
        WHEN 'Obst & Gemüse' THEN 1000 WHEN 'Süßes & Snacks' THEN 2000 WHEN 'Fleisch & Fisch' THEN 3000
        WHEN 'Milch & Käse' THEN 4000 WHEN 'Brot & Backwaren' THEN 5000 WHEN 'Tiefkühl' THEN 6000
        WHEN 'Getränke' THEN 7000 WHEN 'Haushalt & Pflege' THEN 8000 WHEN 'Non-Food' THEN 9000 ELSE 10000
    END + COALESCE(CASE d.subcategory
        WHEN 'Gurken' THEN 10 WHEN 'Tomaten' THEN 20 WHEN 'Kartoffeln' THEN 30 WHEN 'Äpfel' THEN 40 WHEN 'Bananen' THEN 50
        WHEN 'Paprika' THEN 60 WHEN 'Salate' THEN 70 WHEN 'Kohl & Brokkoli' THEN 80 WHEN 'Beeren' THEN 90 WHEN 'Zitrusfrüchte' THEN 100
        WHEN 'Trauben' THEN 110 WHEN 'Zwiebeln & Knoblauch' THEN 120 WHEN 'Pilze' THEN 130 WHEN 'Karotten & Möhren' THEN 140 WHEN 'Avocados' THEN 150
        WHEN 'Schokolade' THEN 10 WHEN 'Chips & Salziges' THEN 20 WHEN 'Eis & Desserts' THEN 30 WHEN 'Gummibärchen & Bonbons' THEN 40 WHEN 'Kekse & Waffeln' THEN 50
        WHEN 'Hähnchen & Geflügel' THEN 10 WHEN 'Hackfleisch & Rind' THEN 20 WHEN 'Schwein & Schnitzel' THEN 30 WHEN 'Wurst & Schinken' THEN 40
        WHEN 'Fisch & Meeresfrüchte' THEN 50 WHEN 'Vegetarisch & Vegan' THEN 60
        WHEN 'Butter & Margarine' THEN 10 WHEN 'Käse & Aufschnitt' THEN 20 WHEN 'Joghurt & Quark' THEN 30 WHEN 'Milch & Sahne' THEN 40
        WHEN 'Brot' THEN 10 WHEN 'Brötchen & Baguette' THEN 20 WHEN 'Kuchen & Gebäck' THEN 30
        WHEN 'Pizza' THEN 10 WHEN 'Pommes & Kartoffelprodukte' THEN 20 WHEN 'TK Fisch & Fleisch' THEN 30 WHEN 'TK Gemüse & Fertiggerichte' THEN 40
        WHEN 'Energy Drinks' THEN 10 WHEN 'Cola & Limonade' THEN 20 WHEN 'Wasser' THEN 30 WHEN 'Kaffee & Espresso' THEN 40
        WHEN 'Bier' THEN 50 WHEN 'Saft' THEN 60 WHEN 'Wein & Sekt' THEN 70 ELSE 500
    END, 500)) AS category_order,
    d.source_url, d.reference_price_type, d.app_price_condition
FROM deals d JOIN stores s ON d.store_id = s.id CROSS JOIN t;

create table if not exists public.price_reports (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid,
  store_slug text,
  title text,
  shown_price numeric,
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now()
);
alter table public.price_reports enable row level security;
create policy "Anyone can report a wrong price" on public.price_reports
  for insert to anon, authenticated with check (true);
-- no select/update/delete policies: reports are readable only server-side
