select cron.unschedule('scrape-deals-sun-wed');
-- Daily 04:00 UTC = 05:00 German winter time / 06:00 summer time
select cron.schedule('scrape-deals-daily', '0 4 * * *', 'select public.run_scrapers()');
