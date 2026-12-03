-- Run after kaiwa_leads_form_fields.sql and the four-field Vercel release.
begin;

-- This fails before any column is dropped if the Zalo backfill has not run.
alter table public.kaiwa_leads
  alter column zalo_phone set not null;

drop trigger if exists kaiwa_leads_fill_zalo_phone on public.kaiwa_leads;
drop function if exists public.kaiwa_leads_fill_zalo_phone();

alter table public.kaiwa_leads
  drop constraint if exists kaiwa_leads_level_or_legacy_check,
  drop column if exists email,
  drop column if exists phone,
  drop column if exists residence,
  drop column if exists zalo_line;

notify pgrst, 'reload schema';

commit;
