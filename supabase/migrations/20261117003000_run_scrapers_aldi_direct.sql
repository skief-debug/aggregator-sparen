-- ALDI NORD now comes directly from aldi-nord.de (Marktguru has no ALDI NORD offers for 59329).
create or replace function public.run_scrapers() returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  base text := 'https://xjufavghsfvhltqonhkp.supabase.co/functions/v1/';
  hdr jsonb := '{"Content-Type":"application/json","Authorization":"Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhqdWZhdmdoc2Z2aGx0cW9uaGtwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODczMDI1MjgsImV4cCI6MjEwMjg3ODUyOH0._jnQYf-4swWlZneAdPxjj7emqspV2UO5j9rd3y1tQLY"}';
  s text;
begin
  -- Marktguru API
  foreach s in array array['lidl','penny','netto'] loop
    perform net.http_post(url := base || 'scrape-deals?store=' || s, headers := hdr, body := '{}'::jsonb, timeout_milliseconds := 150000);
  end loop;
  -- Direct from the supermarket
  perform net.http_post(url := base || 'scrape-kaufland', headers := hdr, body := '{}'::jsonb, timeout_milliseconds := 150000);
  perform net.http_post(url := base || 'scrape-aldi', headers := hdr, body := '{}'::jsonb, timeout_milliseconds := 150000);
end $$;
revoke all on function public.run_scrapers() from public, anon, authenticated;
