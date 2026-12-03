begin;

alter table public.kaiwa_leads
  add column if not exists facebook_url text,
  add column if not exists koc_code text,
  add column if not exists utm_source text,
  add column if not exists utm_medium text,
  add column if not exists utm_campaign text,
  add column if not exists utm_content text,
  add column if not exists utm_term text,
  add column if not exists sheet_synced_at timestamptz;

create index if not exists kaiwa_leads_sheet_pending_idx
  on public.kaiwa_leads (created_at, id) where sheet_synced_at is null;

grant insert (facebook_url, koc_code, utm_source, utm_medium, utm_campaign, utm_content, utm_term)
  on public.kaiwa_leads to service_role;
grant select (id, created_at, name, email, phone, residence, zalo_line, facebook_url, koc_code,
              utm_source, utm_medium, utm_campaign, utm_content, utm_term, sheet_synced_at)
  on public.kaiwa_leads to service_role;
grant update (sheet_synced_at) on public.kaiwa_leads to service_role;

commit;
