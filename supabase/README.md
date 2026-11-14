# Supabase backend (project "SparGator")

## Data pipeline
```
pg_cron  (Sun + Wed, 05:00 UTC)
  -> public.run_scrapers()            (sends HTTP requests via pg_net)
     -> functions/scrape-deals?store=lidl|penny|netto|aldi   (Marktguru API)
     -> functions/scrape-kaufland                            (filiale.kaufland.de, this + next week)
        -> table deals  -> view deals_with_store (security_invoker, RLS read-only) -> app
```

- Edge functions write with the service role available on the server; no secret keys live in the app or repo.
- A store is only replaced when its fetch returned data, so a failing source never empties the app.
- Kaufland is excluded from the Marktguru run: Marktguru stopped carrying Kaufland leaflets (last: KW44/2026).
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
```
The `migrations/` folder mirrors what is already applied to the live project.
