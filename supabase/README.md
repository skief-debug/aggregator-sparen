# Supabase backend (project "SparGator")

## Data pipeline
```
pg_cron  (daily, 04:00 UTC)
  -> public.run_scrapers()            (sends HTTP requests via pg_net)
     -> functions/scrape-deals?store=lidl|penny|netto   (Marktguru API)
     -> functions/scrape-kaufland                       (filiale.kaufland.de, HTML tiles, this + next week)
     -> functions/scrape-aldi                           (aldi-nord.de, JSON embedded in __NEXT_DATA__)
     -> functions/scrape-penny                          (penny.de regional offers page, schema.org JSON-LD)
        -> table deals  -> view deals_with_store (security_invoker, RLS read-only) -> app
```

- Edge functions write with the service role available on the server; no secret keys live in the app or repo.
- A store is only replaced when its fetch returned data, so a failing source never empties the app.
- Kaufland and ALDI come directly from the retailer: Marktguru stopped carrying Kaufland (last: KW44/2026)
  and has no ALDI NORD offers for ZIP 59329 (only leaflets).
- Region ZIP 59329 (Wadersloh) = ALDI NORD territory. Netto blocks server requests (Akamai), Lidl/Penny load
  offers via JavaScript; those stay on Marktguru for now.
- Dates are converted to German time (Marktguru sends UTC, e.g. Monday 00:00 Berlin = Sunday 23:00Z).

## Run manually
```sql
select public.run_scrapers();
```
Results: `select id, status_code, left(content, 300) from net._http_response order by id desc limit 5;`

## Deploy
```bash
supabase functions deploy scrape-deals --project-ref xjufavghsfvhltqonhkp
supabase functions deploy scrape-kaufland --project-ref xjufavghsfvhltqonhkp
supabase functions deploy scrape-aldi --project-ref xjufavghsfvhltqonhkp
```
The `migrations/` folder mirrors what is already applied to the live project.
