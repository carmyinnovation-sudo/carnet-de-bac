-- Rappels des carnets (notifications Web Push). Appliqué sur le projet Supabase des carnets le 23 déc. 2026.
-- Les secrets (clé de la fonction, clés VAPID) restent dans le coffre (vault) : la clé de la fonction est tirée au
-- hasard ici, les clés VAPID sont créées par la fonction elle-même au premier appel. Aucun ne passe par le dépôt.

create extension if not exists pg_net;
create extension if not exists pg_cron;

-- Les horaires de chaque carnet (liste explicite) et leur texte.
-- sauter_si : 'journee' = pas de rappel si la journée est déjà faite (perchoir « mangé ») ;
--             'seance'  = pas de rappel si une séance a déjà été faite aujourd'hui.
create table carnet.rappels (
  carnet_id uuid not null references carnet.carnets(id) on delete cascade,
  heure time not null,
  titre text not null check (char_length(titre) between 1 and 80),
  corps text not null check (char_length(corps) between 1 and 200),
  sauter_si text not null default 'journee' check (sauter_si in ('journee', 'seance', 'jamais')),
  primary key (carnet_id, heure)
);
-- Les téléphones abonnés (un abonnement Web Push par appareil).
create table carnet.rappels_abonnements (
  endpoint text primary key check (char_length(endpoint) < 1000),
  carnet_id uuid not null references carnet.carnets(id) on delete cascade,
  p256dh text not null check (char_length(p256dh) between 80 and 100),
  auth text not null check (char_length(auth) between 16 and 30),
  cree_le timestamptz not null default now(),
  vu_le timestamptz not null default now()
);
create index on carnet.rappels_abonnements (carnet_id);
-- Un rappel n'est traité qu'une fois par jour et par horaire (et on garde le résultat).
create table carnet.rappels_envois (
  carnet_id uuid not null references carnet.carnets(id) on delete cascade,
  jour date not null,
  heure time not null,
  traite_le timestamptz not null default now(),
  envoyes int,
  echecs int,
  detail text,
  primary key (carnet_id, jour, heure)
);
-- Les rappels d'essai (après activation), limités à 5 par jour et par carnet.
create table carnet.rappels_essais (
  carnet_id uuid not null references carnet.carnets(id) on delete cascade,
  jour date not null,
  n int not null default 0,
  primary key (carnet_id, jour)
);
-- Les adresses que le service d'envoi a rendues (404, 410, BadDeviceToken d'Apple) : si le téléphone en redonne une,
-- le serveur ne la reprend pas et répond { mort: true } ; le carnet se réabonne tout seul (migration carnet_rappels_adresses_mortes).
create table carnet.rappels_morts (
  endpoint text primary key check (char_length(endpoint) < 1000),
  carnet_id uuid references carnet.carnets(id) on delete cascade,
  le timestamptz not null default now()
);
alter table carnet.rappels_morts enable row level security;
revoke all on carnet.rappels_morts from anon, authenticated;
-- Les jours sans rappel de chaque carnet (jours d'épreuve, jours de repos), calculés et envoyés par le carnet,
-- et la fin (sa dernière épreuve) : après, plus rien (migration carnet_rappels_calendrier, 26 déc. 2026).
create table carnet.rappels_calendrier (
  carnet_id uuid primary key references carnet.carnets(id) on delete cascade,
  sans_rappel date[] not null default '{}',
  fin date,
  maj timestamptz not null default now()
);
alter table carnet.rappels_calendrier enable row level security;
revoke all on carnet.rappels_calendrier from anon, authenticated;
alter table carnet.rappels enable row level security;
alter table carnet.rappels_abonnements enable row level security;
alter table carnet.rappels_envois enable row level security;
alter table carnet.rappels_essais enable row level security;
revoke all on carnet.rappels, carnet.rappels_abonnements, carnet.rappels_envois, carnet.rappels_essais from anon, authenticated;

-- La clé qui protège la fonction d'envoi, tirée au hasard, gardée dans le coffre.
select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'rappels_secret', 'Clé de la fonction carnet-rappels');

-- « à 10 h et à 18 h »
create function carnet.rappels_libelle(p_carnet uuid) returns text
language sql stable set search_path = '' as $$
  with t as (select heure, 'à ' || to_char(heure, 'FMHH24') || ' h' || case when extract(minute from heure) > 0 then ' ' || to_char(heure, 'MI') else '' end as l
             from carnet.rappels where carnet_id = p_carnet),
       n as (select l, row_number() over (order by heure) as i, count(*) over () as total from t)
  select coalesce(string_agg(case when i = 1 then l when i = total then ' et ' || l else ', ' || l end, '' order by i), '') from n
$$;

-- Pour le carnet : ses horaires et la clé publique d'abonnement (rien d'autre).
create function public.carnet_rappels_horaires(p_cle uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when exists (select 1 from carnet.rappels where carnet_id = p_cle) then jsonb_build_object(
    'horaires', (select jsonb_agg(to_char(heure, 'HH24:MI') order by heure) from carnet.rappels where carnet_id = p_cle),
    'libelle', carnet.rappels_libelle(p_cle),
    'cle', (select decrypted_secret from vault.decrypted_secrets where name = 'rappels_vapid_publique'))
  else null end
$$;

-- Abonner ce téléphone (seulement vers un vrai service de notification), au plus 5 appareils par carnet.
create function public.carnet_rappels_abonner(p_cle uuid, p_endpoint text, p_p256dh text, p_auth text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from carnet.rappels where carnet_id = p_cle) then return null; end if;
  if p_endpoint !~ '^https://(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)/' then
    raise exception 'service de notification inconnu';
  end if;
  if exists (select 1 from carnet.rappels_morts where endpoint = p_endpoint) then
    return public.carnet_rappels_horaires(p_cle) || jsonb_build_object('mort', true);
  end if;
  insert into carnet.rappels_abonnements (endpoint, carnet_id, p256dh, auth) values (p_endpoint, p_cle, p_p256dh, p_auth)
  on conflict (endpoint) do update set carnet_id = excluded.carnet_id, p256dh = excluded.p256dh, auth = excluded.auth, vu_le = now();
  delete from carnet.rappels_abonnements where carnet_id = p_cle and endpoint not in
    (select endpoint from carnet.rappels_abonnements where carnet_id = p_cle order by vu_le desc limit 5);
  return public.carnet_rappels_horaires(p_cle);
end $$;

-- Renvoie vrai/faux (le carnet attend toujours une réponse JSON ; migration carnet_rappels_desabonner_booleen).
create function public.carnet_rappels_desabonner(p_cle uuid, p_endpoint text) returns boolean
language sql security definer set search_path = '' as $$
  with d as (delete from carnet.rappels_abonnements where carnet_id = p_cle and endpoint = p_endpoint returning 1)
  select exists (select 1 from d)
$$;

-- Un rappel d'essai tout de suite (après l'activation), 5 par jour au plus.
create function public.carnet_rappels_essai(p_cle uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_n int;
begin
  if not exists (select 1 from carnet.rappels_abonnements where carnet_id = p_cle) then return false; end if;
  insert into carnet.rappels_essais as e (carnet_id, jour, n) values (p_cle, (now() at time zone 'Europe/Paris')::date, 1)
  on conflict (carnet_id, jour) do update set n = e.n + 1 returning n into v_n;
  if v_n > 5 then return false; end if;
  perform net.http_post(
    url := 'https://sgpfwpsuqgtbpauzadxl.supabase.co/functions/v1/carnet-rappels',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-rappels-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'rappels_secret')),
    body := jsonb_build_object('essai', p_cle));
  return true;
end $$;

-- Réservé à la fonction d'envoi (rôle de service) : ses réglages, gardés dans le coffre.
create function public.carnet_rappels_config() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'secret', (select decrypted_secret from vault.decrypted_secrets where name = 'rappels_secret'),
    'publique', (select decrypted_secret from vault.decrypted_secrets where name = 'rappels_vapid_publique'),
    'privee', (select decrypted_secret from vault.decrypted_secrets where name = 'rappels_vapid_privee'))
$$;
-- Les clés VAPID, créées une seule fois par la fonction (la première écrite gagne).
create function public.carnet_rappels_config_init(p_publique text, p_privee text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('carnet_rappels_config_init'));
  if not exists (select 1 from vault.secrets where name = 'rappels_vapid_publique') then
    perform vault.create_secret(p_publique, 'rappels_vapid_publique', 'Clé publique VAPID des rappels');
    perform vault.create_secret(p_privee, 'rappels_vapid_privee', 'Clé privée VAPID des rappels');
  end if;
  return public.carnet_rappels_config();
end $$;

-- Les rappels à envoyer maintenant (heure de Paris, dans les 20 minutes qui suivent l'horaire), chacun marqué
-- traité une seule fois ; ou, pour un essai, les téléphones d'un carnet.
create function public.carnet_rappels_a_envoyer(p_essai uuid default null)
returns table (carnet_id uuid, jour date, heure time, titre text, corps text, tag text, endpoint text, p256dh text, auth text)
language plpgsql security definer set search_path = '' as $$
declare
  v_local timestamp := now() at time zone 'Europe/Paris';
  v_jour date := v_local::date;
  v_heure time := v_local::time;
begin
  if p_essai is not null then
    -- « un rappel chaque jour à 10 h » / « tes rappels chaque jour à 10 h et à 18 h » (migration carnet_rappels_essai_texte)
    return query select a.carnet_id, v_jour, null::time, 'Rappels activés'::text,
      ('C’est bon : tu recevras ' || case when (select count(*) from carnet.rappels r where r.carnet_id = a.carnet_id) > 1 then 'tes rappels' else 'un rappel' end
        || ' chaque jour ' || carnet.rappels_libelle(a.carnet_id) || '.')::text, 'essai'::text, a.endpoint, a.p256dh, a.auth
      from carnet.rappels_abonnements a where a.carnet_id = p_essai;
    return;
  end if;
  return query
  with dus as (
    select r.carnet_id, r.heure, r.titre, r.corps from carnet.rappels r
    where v_heure >= r.heure and v_heure < r.heure + interval '20 minutes'
      and not exists (select 1 from carnet.rappels_calendrier k where k.carnet_id = r.carnet_id
               and (v_jour = any(k.sans_rappel) or v_jour > k.fin))
      and not (r.sauter_si = 'journee' and exists (select 1 from carnet.docs d where d.carnet_id = r.carnet_id and d.coll = 'perchoir'
               and d.doc_id = to_char(v_jour, 'YYYY-MM-DD') and not d.supprime and d.data->'mange' = 'true'::jsonb))
      and not (r.sauter_si = 'seance' and exists (select 1 from carnet.docs d where d.carnet_id = r.carnet_id and d.coll = 'sessions'
               and not d.supprime and d.data->>'date' = to_char(v_jour, 'YYYY-MM-DD') and d.data->>'origine' = 'soiree'
               and coalesce((d.data->'blocs'->>'faits')::int, 0) >= 1))
  ), marques as (
    insert into carnet.rappels_envois as e (carnet_id, jour, heure)
    select dus.carnet_id, v_jour, dus.heure from dus
    on conflict do nothing
    returning e.carnet_id, e.heure
  )
  select m.carnet_id, v_jour, m.heure, d.titre, d.corps, ('rappel-' || to_char(m.heure, 'HH24MI'))::text, a.endpoint, a.p256dh, a.auth
  from marques m join dus d on d.carnet_id = m.carnet_id and d.heure = m.heure
  join carnet.rappels_abonnements a on a.carnet_id = m.carnet_id;
end $$;

create function public.carnet_rappels_oublier(p_endpoint text) returns void
language sql security definer set search_path = '' as $$
  with d as (delete from carnet.rappels_abonnements where endpoint = p_endpoint returning endpoint, carnet_id)
  insert into carnet.rappels_morts (endpoint, carnet_id) select endpoint, carnet_id from d
  on conflict (endpoint) do update set le = now()
$$;
create function public.carnet_rappels_resultat(p_carnet uuid, p_jour date, p_heure time, p_envoyes int, p_echecs int, p_detail text) returns void
language sql security definer set search_path = '' as $$
  update carnet.rappels_envois set envoyes = p_envoyes, echecs = p_echecs, detail = left(p_detail, 500)
  where carnet_id = p_carnet and jour = p_jour and heure = p_heure
$$;

revoke all on function public.carnet_rappels_horaires(uuid), public.carnet_rappels_abonner(uuid, text, text, text), public.carnet_rappels_desabonner(uuid, text),
  public.carnet_rappels_essai(uuid), public.carnet_rappels_config(), public.carnet_rappels_config_init(text, text), public.carnet_rappels_a_envoyer(uuid),
  public.carnet_rappels_oublier(text), public.carnet_rappels_resultat(uuid, date, time, int, int, text), carnet.rappels_libelle(uuid) from public, anon, authenticated;
grant execute on function public.carnet_rappels_horaires(uuid), public.carnet_rappels_abonner(uuid, text, text, text), public.carnet_rappels_desabonner(uuid, text),
  public.carnet_rappels_essai(uuid) to anon, authenticated;
grant execute on function public.carnet_rappels_config(), public.carnet_rappels_config_init(text, text), public.carnet_rappels_a_envoyer(uuid),
  public.carnet_rappels_oublier(text), public.carnet_rappels_resultat(uuid, date, time, int, int, text) to service_role;

-- Le carnet envoie ses jours sans rappel et sa fin (au plus une fois par heure, seulement s'ils ont changé).
create function public.carnet_rappels_calendrier(p_cle uuid, p_sans_rappel date[], p_fin date) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_auj date := (now() at time zone 'Europe/Paris')::date;
begin
  if not exists (select 1 from carnet.rappels where carnet_id = p_cle) then return false; end if;
  if coalesce(array_length(p_sans_rappel, 1), 0) > 400 then raise exception 'trop de jours'; end if;
  if p_fin is not null and p_fin > v_auj + 1000 then raise exception 'fin trop lointaine'; end if;
  insert into carnet.rappels_calendrier (carnet_id, sans_rappel, fin, maj)
  values (p_cle, coalesce((select array_agg(distinct j order by j) from unnest(p_sans_rappel) j where j between v_auj - 1 and v_auj + 1000), '{}'), p_fin, now())
  on conflict (carnet_id) do update set sans_rappel = excluded.sans_rappel, fin = excluded.fin, maj = now();
  return true;
end $$;
revoke all on function public.carnet_rappels_calendrier(uuid, date[], date) from public, anon, authenticated;
grant execute on function public.carnet_rappels_calendrier(uuid, date[], date) to anon, authenticated;

-- Les horaires voulus par Will (23 déc. 2026) : Mathieu 10 h ; Louise 10 h et 18 h. Le 26 déc. : Mathieu aussi à 22 h.
-- Les identifiants des carnets sont secrets (ce sont les clés des liens) : ils ne sont jamais écrits dans le dépôt.
-- Pour rejouer ce fichier : psql -v carnet_mathieu=… -v carnet_louise=… (ou les remplacer dans l'éditeur SQL du projet).
insert into carnet.rappels (carnet_id, heure, titre, corps, sauter_si) values
  (:'carnet_mathieu', '10:00', 'Ta séance de ce soir', 'Mathieu, ce soir c’est séance. Coco compte sur toi !', 'journee'),
  (:'carnet_mathieu', '22:00', 'Ta journée n’est pas finie', 'Mathieu, ta journée n’est pas encore validée : il est encore temps. Coco compte sur toi !', 'journee'),
  (:'carnet_louise', '10:00', 'C’est l’heure de ta séance', 'Louise, ta première séance du jour t’attend. Coco a faim !', 'seance'),
  (:'carnet_louise', '18:00', 'Ta journée n’est pas finie', 'Louise, il te reste du travail aujourd’hui : ouvre ton carnet, Coco attend son repas.', 'journee');
