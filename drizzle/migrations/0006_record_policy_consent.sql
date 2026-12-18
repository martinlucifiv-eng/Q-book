create table public.consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  document_type text not null check (document_type in ('terms', 'privacy', 'provider_terms')),
  document_version text not null check (char_length(document_version) between 1 and 40),
  accepted_at timestamptz not null default now(),
  source text not null check (source in ('signup', 'booking')),
  booking_id uuid references public.bookings(id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((source = 'booking' and booking_id is not null) or (source = 'signup' and booking_id is null))
);

create index consent_records_user_idx on public.consent_records (user_id, created_at desc);
create index consent_records_booking_idx on public.consent_records (booking_id) where booking_id is not null;
create unique index consent_records_booking_document_uidx on public.consent_records (booking_id, document_type) where booking_id is not null;

revoke all on public.consent_records from anon, authenticated;
grant select on public.consent_records to authenticated;
grant all on public.consent_records to service_role;
alter table public.consent_records enable row level security;

create policy "users and admins read consent records" on public.consent_records
for select to authenticated
using (
  user_id = (select auth.uid())
  or (select public.has_role((select auth.uid()), 'admin'::public.app_role))
);

create or replace function public.record_signup_consents()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  account_type text := coalesce(meta ->> 'account_type', 'customer');
begin
  -- Only the new Q signup flow opts into this validation. Existing and social
  -- signups without the marker keep their current behavior.
  if meta ->> 'consent_flow' is distinct from 'q_signup_v1' then
    return new;
  end if;

  if meta ->> 'terms_accepted' is distinct from 'true'
     or meta ->> 'privacy_accepted' is distinct from 'true'
     or meta ->> 'is_adult' is distinct from 'true' then
    raise exception 'signup_consent_required';
  end if;

  if meta ->> 'terms_version' is distinct from '2026-12-18'
     or meta ->> 'privacy_version' is distinct from '2026-12-18' then
    raise exception 'invalid_policy_version';
  end if;

  if account_type = 'provider' then
    if meta ->> 'provider_terms_accepted' is distinct from 'true' then
      raise exception 'signup_consent_required';
    end if;
    if meta ->> 'provider_terms_version' is distinct from '2026-12-18' then
      raise exception 'invalid_policy_version';
    end if;
  end if;

  insert into public.consent_records (user_id, document_type, document_version, source)
  values
    (new.id, 'terms', meta ->> 'terms_version', 'signup'),
    (new.id, 'privacy', meta ->> 'privacy_version', 'signup');

  if account_type = 'provider' then
    insert into public.consent_records (user_id, document_type, document_version, source)
    values (new.id, 'provider_terms', meta ->> 'provider_terms_version', 'signup');
  end if;

  return new;
end;
$$;

revoke execute on function public.record_signup_consents() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_record_consents on auth.users;
create trigger on_auth_user_created_record_consents
after insert on auth.users
for each row execute function public.record_signup_consents();

create or replace function public.create_booking_with_consent(
  p_provider_key text,
  p_service_id text,
  p_date date,
  p_time time,
  p_customer_name text,
  p_customer_phone text,
  p_notes text,
  p_idempotency_key text,
  p_demo_provider_name text,
  p_demo_service_name text,
  p_demo_price numeric,
  p_demo_duration integer,
  p_terms_version text,
  p_privacy_version text,
  p_accept_policies boolean,
  p_confirm_adult boolean
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  b public.bookings%rowtype;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if p_accept_policies is not true or p_confirm_adult is not true then
    raise exception 'consent_required';
  end if;
  if p_terms_version is distinct from '2026-12-18'
     or p_privacy_version is distinct from '2026-12-18' then
    raise exception 'invalid_policy_version';
  end if;

  b := public.create_booking(
    p_provider_key,
    p_service_id,
    p_date,
    p_time,
    p_customer_name,
    p_customer_phone,
    p_notes,
    p_idempotency_key,
    p_demo_provider_name,
    p_demo_service_name,
    p_demo_price,
    p_demo_duration
  );

  insert into public.consent_records (user_id, document_type, document_version, source, booking_id)
  values
    (auth.uid(), 'terms', p_terms_version, 'booking', b.id),
    (auth.uid(), 'privacy', p_privacy_version, 'booking', b.id)
  on conflict (booking_id, document_type) do nothing;

  return b;
end;
$$;

revoke execute on function public.create_booking_with_consent(text, text, date, time, text, text, text, text, text, text, numeric, integer, text, text, boolean, boolean) from public, anon;
grant execute on function public.create_booking_with_consent(text, text, date, time, text, text, text, text, text, text, numeric, integer, text, text, boolean, boolean) to authenticated;

comment on table public.consent_records is 'Q policy acceptance history. Writes are restricted to the signup trigger and consent-aware booking function.';
comment on function public.create_booking(text, text, date, time, text, text, text, text, text, text, numeric, integer) is 'DEPRECATED for new UI: use create_booking_with_consent so policy acceptance is recorded. Retained for published-client compatibility.';
