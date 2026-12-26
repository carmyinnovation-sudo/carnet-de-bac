-- Appliqué après le déploiement de la fonction carnet-rappels.
-- Toutes les 5 minutes : la fonction regarde s'il y a un rappel à envoyer (l'heure de Paris suit l'heure d'été).
select cron.schedule('carnet-rappels', '*/5 * * * *', $cron$
  select net.http_post(
    url := 'https://sgpfwpsuqgtbpauzadxl.supabase.co/functions/v1/carnet-rappels',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-rappels-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'rappels_secret')),
    body := '{}'::jsonb)
$cron$);

-- Nettoyage chaque nuit (migration carnet_rappels_nettoyage, 26 déc. 2026) : l'historique de pg_cron grossit de
-- 288 lignes par jour ; on garde 7 jours, ainsi que 7 jours de compteurs d'essais et 60 jours d'envois notés.
select cron.schedule('carnet-rappels-nettoyage', '17 3 * * *', $$
  delete from cron.job_run_details where end_time < now() - interval '7 days';
  delete from carnet.rappels_essais where jour < current_date - 7;
  delete from carnet.rappels_envois where jour < current_date - 60;
$$);
