-- Scraper paused (project on hold). Re-enable with:
--   select cron.alter_job(jobid, active := true) from cron.job where jobname = 'scrape-deals-daily';
select cron.alter_job(jobid, active := false) from cron.job where jobname = 'scrape-deals-daily';
