create extension if not exists pg_cron;

-- Starts all scrapers. Kaufland comes directly from kaufland.de, the rest from Marktguru.
-- The anon key is the public app key; the functions write with their own server-side rights.
create or replace function public.run_scrapers() returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  base text := 'https://xjufavghsfvhltqonhkp.supabase.co/functions/v1/';
  hdr jsonb := '{"Content-Type":"application/json","Authorization":"Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhqdWZhdmdoc2Z2aGx0cW9uaGtwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODczMDI1MjgsImV4cCI6MjEwMjg3ODUyOH0._jnQYf-4swWlZneAdPxjj7emqspV2UO5j9rd3y1tQLY"}';
  s text;
begin
  foreach s in array array['lidl','penny','netto','aldi'] loop
    perform net.http_post(url := base || 'scrape-deals?store=' || s, headers := hdr, body := '{}'::jsonb, timeout_milliseconds := 150000);
  end loop;
  perform net.http_post(url := base || 'scrape-kaufland', headers := hdr, body := '{}'::jsonb, timeout_milliseconds := 150000);
end $$;
revoke all on function public.run_scrapers() from public, anon, authenticated;

-- Sunday + Wednesday, 05:00 UTC (= 06:00 German winter time / 07:00 summer time)
select cron.schedule('scrape-deals-sun-wed', '0 5 * * 0,3', 'select public.run_scrapers()');
