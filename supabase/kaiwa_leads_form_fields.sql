begin;

alter table public.kaiwa_leads
  add column if not exists japanese_level text
    check (japanese_level in ('NOT_STARTED', 'N5', 'N4', 'N3', 'N2', 'N1', 'NOT_SURE')),
  add column if not exists zalo_phone text
    check (char_length(zalo_phone) between 1 and 32),
  add column if not exists facebook_url text,
  add column if not exists koc_code text,
  add column if not exists utm_source text,
  add column if not exists utm_medium text,
  add column if not exists utm_campaign text,
  add column if not exists utm_content text,
  add column if not exists utm_term text,
  add column if not exists sheet_synced_at timestamptz,
  alter column email drop not null,
  alter column phone drop not null,
  alter column residence drop not null,
  alter column zalo_line drop not null;

-- Keep the previous deployment working while this migration and the Vercel release are applied.
create or replace function public.kaiwa_leads_fill_zalo_phone()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.zalo_phone := coalesce(new.zalo_phone, new.zalo_line);
  return new;
end;
$$;

drop trigger if exists kaiwa_leads_fill_zalo_phone on public.kaiwa_leads;
create trigger kaiwa_leads_fill_zalo_phone
  before insert on public.kaiwa_leads
  for each row execute function public.kaiwa_leads_fill_zalo_phone();

update public.kaiwa_leads
set zalo_phone = zalo_line
where zalo_phone is null;

alter table public.kaiwa_leads
  alter column zalo_phone set not null;

alter table public.kaiwa_leads drop constraint if exists kaiwa_leads_level_or_legacy_check;
alter table public.kaiwa_leads add constraint kaiwa_leads_level_or_legacy_check
  check (japanese_level is not null or zalo_line is not null);

create index if not exists kaiwa_leads_sheet_pending_idx
  on public.kaiwa_leads (created_at, id) where sheet_synced_at is null;

grant insert (japanese_level, zalo_phone, facebook_url, koc_code,
              utm_source, utm_medium, utm_campaign, utm_content, utm_term)
  on public.kaiwa_leads to service_role;
grant select (id, created_at, name, japanese_level, zalo_phone, facebook_url, koc_code,
              utm_source, utm_medium, utm_campaign, utm_content, utm_term, sheet_synced_at)
  on public.kaiwa_leads to service_role;
grant update (sheet_synced_at) on public.kaiwa_leads to service_role;

notify pgrst, 'reload schema';

commit;
