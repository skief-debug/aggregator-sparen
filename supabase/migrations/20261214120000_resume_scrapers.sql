-- Scraper resumed (daily 04:00 UTC). Pause again with active := false.
select cron.alter_job(jobid, active := true) from cron.job where jobname = 'scrape-deals-daily';
