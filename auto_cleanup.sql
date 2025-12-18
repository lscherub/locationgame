-- 1. Enable the Scheduler Extension (if not enabled)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- 2. Schedule a job to run every day at 3:00 AM (UTC)
-- This deletes files from the 'quest-photos' bucket older than 24 hours.
SELECT cron.schedule(
  'purge-old-photos', -- Unique name for the job
  '0 3 * * *',        -- Cron syntax (3 AM daily)
  $$
    DELETE FROM storage.objects 
    WHERE bucket_id = 'quest-photos' 
    AND created_at < (now() - interval '1 day');
  $$
);

-- Note: To check your scheduled jobs, run: SELECT * FROM cron.job;
