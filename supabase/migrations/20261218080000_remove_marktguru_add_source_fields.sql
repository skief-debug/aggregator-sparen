-- 1) Red zone: no more Marktguru data. Remove all deals of stores that only came via Marktguru.
delete from public.deals d using public.stores s
 where d.store_id = s.id and s.slug in ('lidl','penny','netto');

-- 2) Facts + provenance on every offer
alter table public.deals
  add column if not exists source_url text,
  add column if not exists reference_price_type text,      -- 'lowest_30d' (Händler-Referenz §11 PAngV), 'uvp', or null = unknown -> app shows no strike price
  add column if not exists app_price_condition text;       -- e.g. 'Mit Kaufland Card XTRA'

-- 3) Scheduler: only direct, public retailer pages; delete expired offers daily
create or replace function public.run_scrapers() returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  base text := 'https://xjufavghsfvhltqonhkp.supabase.co/functions/v1/';
  hdr jsonb := '{"Content-Type":"application/json","Authorization":"Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhqdWZhdmdoc2Z2aGx0cW9uaGtwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODczMDI1MjgsImV4cCI6MjEwMjg3ODUyOH0._jnQYf-4swWlZneAdPxjj7emqspV2UO5j9rd3y1tQLY"}';
begin
  delete from public.deals where valid_to < (now() at time zone 'Europe/Berlin')::date;
  perform net.http_post(url := base || 'scrape-kaufland', headers := hdr, body := '{}'::jsonb, timeout_milliseconds := 150000);
  perform net.http_post(url := base || 'scrape-aldi',     headers := hdr, body := '{}'::jsonb, timeout_milliseconds := 150000);
end $$;
revoke all on function public.run_scrapers() from public, anon, authenticated;
