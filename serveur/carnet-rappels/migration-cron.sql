-- Appliqué après le déploiement de la fonction carnet-rappels.
-- Toutes les 5 minutes : la fonction regarde s'il y a un rappel à envoyer (l'heure de Paris suit l'heure d'été).
select cron.schedule('carnet-rappels', '*/5 * * * *', $cron$
  select net.http_post(
    url := 'https://sgpfwpsuqgtbpauzadxl.supabase.co/functions/v1/carnet-rappels',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-rappels-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'rappels_secret')),
    body := '{}'::jsonb)
$cron$);
