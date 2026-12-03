begin;

create table if not exists public.kaiwa_leads (
  id uuid primary key,
  name text not null check (char_length(name) between 1 and 120),
  japanese_level text not null check (japanese_level in ('NOT_STARTED', 'N5', 'N4', 'N3', 'N2', 'N1', 'NOT_SURE')),
  zalo_phone text not null check (char_length(zalo_phone) between 1 and 32),
  facebook_url text,
  koc_code text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  utm_term text,
  source text not null default 'kaiwa-landingpage-purple',
  created_at timestamptz not null default now(),
  sheet_synced_at timestamptz
);

create index if not exists kaiwa_leads_created_at_idx
  on public.kaiwa_leads (created_at desc);

create index if not exists kaiwa_leads_sheet_pending_idx
  on public.kaiwa_leads (created_at, id) where sheet_synced_at is null;

alter table public.kaiwa_leads enable row level security;
revoke all on public.kaiwa_leads from public, anon, authenticated;
grant insert (id, name, japanese_level, zalo_phone, facebook_url, koc_code,
              utm_source, utm_medium, utm_campaign, utm_content, utm_term)
  on public.kaiwa_leads to service_role;
grant select (id, created_at, name, japanese_level, zalo_phone, facebook_url, koc_code,
              utm_source, utm_medium, utm_campaign, utm_content, utm_term, sheet_synced_at)
  on public.kaiwa_leads to service_role;
grant update (sheet_synced_at) on public.kaiwa_leads to service_role;

commit;
