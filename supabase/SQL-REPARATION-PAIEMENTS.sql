-- =====================================================================================
-- STUDY HELPER — RÉPARATION DE LA TABLE « payments » (à copier-coller dans Supabase > SQL Editor > Run)
-- Ajoute UNIQUEMENT les colonnes manquantes que le code lit / écrit (sans danger : « if not exists », aucune donnée modifiée),
-- puis affiche deux contrôles : (1) colonnes encore manquantes (doit être VIDE), (2) fonctions SQL présentes (doit lister les 2 noms).
-- Si une fonction manque, exécute SQL-PAIEMENTS.sql (migrations v1.8 → v2.1) puis relance ce fichier.
-- =====================================================================================

alter table public.payments add column if not exists user_id uuid references public.profiles(id) on delete cascade;
alter table public.payments add column if not exists type text not null default 'premium';
alter table public.payments add column if not exists provider text default 'monetbil';
alter table public.payments add column if not exists provider_ref text;
alter table public.payments add column if not exists plan text;
alter table public.payments add column if not exists amount integer;
alter table public.payments add column if not exists currency text not null default 'XAF';
alter table public.payments add column if not exists meta jsonb not null default '{}'::jsonb;
alter table public.payments add column if not exists updated_at timestamptz not null default now();
alter table public.payments add column if not exists method text;
alter table public.payments add column if not exists activated_at timestamptz;
alter table public.payments add column if not exists provider_txn_id text;
alter table public.payments add column if not exists duration_days integer;
alter table public.payments add column if not exists period_start timestamptz;
alter table public.payments add column if not exists period_end timestamptz;
alter table public.payments add column if not exists renewal boolean not null default false;
alter table public.payments add column if not exists paid_amount integer;
alter table public.payments add column if not exists expires_at timestamptz;
alter table public.payments add column if not exists failure_reason text;

-- Une transaction ne sert qu'une fois par prestataire ; une référence est unique.
create unique index if not exists payments_provider_txn_key on public.payments (provider, provider_txn_id) where provider_txn_id is not null;
create unique index if not exists payments_provider_ref_key on public.payments (provider_ref) where provider_ref is not null;

-- CONTRÔLE 1 : colonnes encore manquantes (résultat attendu : aucune ligne)
select c as colonne_manquante
from unnest(array['id','user_id','provider','provider_ref','type','status','amount','currency','plan','method','activated_at','created_at','updated_at','expires_at','duration_days','period_start','period_end','renewal','paid_amount','provider_txn_id','failure_reason','meta']) as c
where c not in (select column_name from information_schema.columns where table_schema = 'public' and table_name = 'payments');

-- CONTRÔLE 2 : fonctions d'activation et d'expiration (résultat attendu : apply_payment_success et expire_stale_payments)
select proname as fonction_presente from pg_proc where proname in ('apply_payment_success', 'expire_stale_payments');
