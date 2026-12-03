begin;

create table if not exists public.kaiwa_leads (
  id uuid primary key,
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 254),
  phone text not null check (char_length(phone) between 1 and 32),
  residence text not null check (residence in ('VN', 'JP')),
  zalo_line text not null check (char_length(zalo_line) between 1 and 32),
  source text not null default 'kaiwa-landingpage-purple',
  created_at timestamptz not null default now()
);

create index if not exists kaiwa_leads_created_at_idx
  on public.kaiwa_leads (created_at desc);

alter table public.kaiwa_leads enable row level security;
revoke all on public.kaiwa_leads from public, anon, authenticated;
grant insert (id, name, email, phone, residence, zalo_line) on public.kaiwa_leads to service_role;
grant select (id) on public.kaiwa_leads to service_role;

commit;
