-- Optional. Run once in a configured staging project after enabling Cron, pg_net and Vault.
-- Vault entries fitreak_function_url (full reminders URL) and fitreak_cron_secret must already exist.
select cron.schedule('fitreak-reminders','* * * * *',$job$
 select net.http_post(
   url := (select decrypted_secret from vault.decrypted_secrets where name='fitreak_function_url'),
   headers := jsonb_build_object('Content-Type','application/json','x-cron-secret',
     (select decrypted_secret from vault.decrypted_secrets where name='fitreak_cron_secret')),
   body := '{}'::jsonb,
   timeout_milliseconds := 50000
 );
$job$);
