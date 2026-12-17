-- 0004: security hardening + real bookings, reviews, favourites and category settings.
-- Everything here is idempotent where practical so it is safe to re-run in a preview database.

-- ============================================================================
-- 1. provider_applications: close the self-approval hole and the PII leak
-- ============================================================================

-- BEFORE: any signed-in user could INSERT a row with status = 'approved' (the insert
-- policy only checked user_id), which published their listing without review, and the
-- public SELECT policy exposed user_id / owner_name / phone of every approved row to anon.

drop policy if exists "authenticated users can submit their own application" on public.provider_applications;
create policy "applicants can submit a pending application"
  on public.provider_applications for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending' and reviewed_at is null);

drop policy if exists "approved applications are public" on public.provider_applications;
revoke select on public.provider_applications from anon;

drop policy if exists "admins can review applications" on public.provider_applications;
create policy "admins can review applications"
  on public.provider_applications for update to authenticated
  using (public.has_role(auth.uid(), 'admin'::public.app_role))
  with check (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Owners may edit the non-identity parts of their own listing. Column grants stop them from
-- touching status / reviewed_at / user_id / category / business_name / city.
drop policy if exists "owners can edit their application" on public.provider_applications;
create policy "owners can edit their application"
  on public.provider_applications for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

revoke update on public.provider_applications from authenticated;
grant update (owner_name, phone, about, area, services, open_days, open_time, close_time)
  on public.provider_applications to authenticated;
-- Admins change status only through approve_/reject_provider_application (security definer).

-- Data-integrity constraints (NOT VALID so existing rows never block the migration).
do $$ begin
  alter table public.provider_applications
    add constraint provider_applications_services_is_array
    check (jsonb_typeof(services) = 'array' and jsonb_array_length(services) <= 50) not valid;
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.provider_applications
    add constraint provider_applications_phone_format
    check (phone is null or phone ~ '^\+?[0-9 ()-]{10,16}$') not valid;
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.provider_applications
    add constraint provider_applications_text_lengths
    check (char_length(business_name) between 2 and 120
       and (about is null or char_length(about) <= 2000)
       and (area is null or char_length(area) <= 120)) not valid;
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.provider_applications
    add constraint provider_applications_user_fk
    foreign key (user_id) references auth.users(id) on delete cascade not valid;
exception when duplicate_object then null; end $$;

create index if not exists provider_applications_user_idx on public.provider_applications (user_id);
create index if not exists provider_applications_listing_idx
  on public.provider_applications (status, category, city);

-- One live (pending/approved) listing per account stops double submits. Skipped with a
-- notice if legacy duplicates already exist, so the migration never fails on real data.
do $$ begin
  create unique index provider_applications_one_active_per_user
    on public.provider_applications (user_id) where status in ('pending', 'approved');
exception when unique_violation then
  raise notice 'Duplicate active applications exist; unique index skipped. Resolve them and re-run.';
end $$;

-- ============================================================================
-- 2. role functions: no race on the first-admin bootstrap, no anon execution
-- ============================================================================

create or replace function public.handle_new_user_roles()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  -- Serialise concurrent signups so two simultaneous "first" accounts cannot both become admin.
  perform pg_advisory_xact_lock(727401);
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;
  insert into public.user_roles (user_id, role) values (new.id, 'customer') on conflict do nothing;
  if coalesce(new.raw_user_meta_data->>'account_type', '') = 'provider' then
    insert into public.user_roles (user_id, role) values (new.id, 'provider') on conflict do nothing;
  end if;
  return new;
end $$;

revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated;

-- approve / reject: explicit state checks, not callable by anon.
create or replace function public.approve_provider_application(p_app_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare app_user uuid;
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin'::public.app_role) then
    raise exception 'not_allowed';
  end if;
  select user_id into app_user from public.provider_applications where id = p_app_id for update;
  if app_user is null then raise exception 'not_found'; end if;
  update public.provider_applications set status = 'approved', reviewed_at = now() where id = p_app_id;
  insert into public.user_roles (user_id, role) values (app_user, 'provider'::public.app_role)
    on conflict (user_id, role) do nothing;
end $$;

create or replace function public.reject_provider_application(p_app_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin'::public.app_role) then
    raise exception 'not_allowed';
  end if;
  update public.provider_applications set status = 'rejected', reviewed_at = now() where id = p_app_id;
  if not found then raise exception 'not_found'; end if;
end $$;

revoke execute on function public.approve_provider_application(uuid) from public, anon;
revoke execute on function public.reject_provider_application(uuid) from public, anon;
grant execute on function public.approve_provider_application(uuid) to authenticated;
grant execute on function public.reject_provider_application(uuid) to authenticated;
revoke execute on function public.become_provider() from public, anon;
grant execute on function public.become_provider() to authenticated;

-- ============================================================================
-- 3. bookings
-- ============================================================================

do $$ begin
  create type public.booking_status as enum ('pending', 'confirmed', 'completed', 'cancelled');
exception when duplicate_object then null; end $$;

create sequence if not exists public.booking_ref_seq start 100000;

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('QB-' || nextval('public.booking_ref_seq')::text),
  customer_id uuid not null references auth.users(id) on delete cascade,
  -- Either the slug of a built-in demo listing or the uuid (as text) of an approved application.
  provider_key text not null check (char_length(provider_key) between 1 and 64),
  provider_application_id uuid references public.provider_applications(id) on delete set null,
  provider_name text not null,
  service_id text not null,
  service_name text not null,
  price numeric(10, 2) not null check (price >= 0 and price <= 1000000),
  duration_min integer not null default 45 check (duration_min between 5 and 720),
  booking_date date not null,
  slot_time time not null,
  status public.booking_status not null default 'pending',
  customer_name text not null check (char_length(customer_name) between 2 and 100),
  customer_phone text check (customer_phone is null or customer_phone ~ '^\+?[0-9 ()-]{10,16}$'),
  notes text check (notes is null or char_length(notes) <= 500),
  idempotency_key text check (idempotency_key is null or char_length(idempotency_key) <= 80),
  cancelled_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (customer_id, idempotency_key)
);

-- The database, not the UI, is what prevents double booking.
create unique index if not exists bookings_active_slot_uidx
  on public.bookings (provider_key, booking_date, slot_time)
  where status in ('pending', 'confirmed');
create index if not exists bookings_customer_idx on public.bookings (customer_id, booking_date desc);
create index if not exists bookings_provider_app_idx on public.bookings (provider_application_id, booking_date);
create index if not exists bookings_status_idx on public.bookings (status, booking_date);

-- Stronger than the unique index above: no two active bookings for the same provider may
-- overlap in time, even when their start times differ. Wrapped so a database without
-- btree_gist (or with a restricted search_path) still gets the unique-index protection.
do $$ begin
  create extension if not exists btree_gist;
  alter table public.bookings add constraint bookings_no_overlap
    exclude using gist (
      provider_key with =,
      tsrange(booking_date + slot_time, booking_date + slot_time + make_interval(mins => duration_min)) with &&
    ) where (status in ('pending', 'confirmed'));
exception
  when duplicate_object then null;
  when others then raise notice 'bookings_no_overlap not created (%). Unique slot index still applies.', sqlerrm;
end $$;

alter table public.bookings enable row level security;
revoke all on public.bookings from anon, authenticated;
grant select on public.bookings to authenticated;
grant all on public.bookings to service_role;

create policy "customers read own bookings" on public.bookings for select to authenticated
  using (customer_id = auth.uid());
create policy "providers read bookings for their listing" on public.bookings for select to authenticated
  using (exists (
    select 1 from public.provider_applications a
    where a.id = bookings.provider_application_id and a.user_id = auth.uid()));
create policy "admins read all bookings" on public.bookings for select to authenticated
  using (public.has_role(auth.uid(), 'admin'::public.app_role));
-- No insert/update/delete policies: every write goes through the functions below.

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists bookings_touch on public.bookings;
create trigger bookings_touch before update on public.bookings
  for each row execute function public.touch_updated_at();

-- Helper: is this slot start in the past (IST) or less than 30 minutes away?
create or replace function public.slot_is_bookable(p_date date, p_time time)
returns boolean language sql stable as $$
  select (p_date + p_time) > ((now() at time zone 'Asia/Kolkata') + interval '30 minutes')
     and p_date <= ((now() at time zone 'Asia/Kolkata')::date + 60)
$$;

drop function if exists public.get_booked_slots(text, date);
-- Public, PII-free: which slot start times are already taken for a provider on a date.
create or replace function public.get_booked_slots(p_provider_key text, p_date date)
returns table (slot_time time, duration_min integer)
language sql stable security definer set search_path = public as $$
  select b.slot_time, b.duration_min from public.bookings b
  where b.provider_key = p_provider_key and b.booking_date = p_date
    and b.status in ('pending', 'confirmed')
$$;
grant execute on function public.get_booked_slots(text, date) to anon, authenticated;

create or replace function public.create_booking(
  p_provider_key text,
  p_service_id text,
  p_date date,
  p_time time,
  p_customer_name text,
  p_customer_phone text,
  p_notes text,
  p_idempotency_key text,
  p_demo_provider_name text default null,
  p_demo_service_name text default null,
  p_demo_price numeric default null,
  p_demo_duration integer default null
)
returns public.bookings
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  app public.provider_applications%rowtype;
  svc jsonb;
  idx integer;
  b public.bookings%rowtype;
  v_name text; v_price numeric; v_dur integer; v_app_id uuid; v_status public.booking_status;
  demo_slugs text[] := array['lumiere-salon','smilecraft-dental','apex-ielts','iron-yard-fitness',
    'freshnest-home','torque-motors','shaadi-lens','ledgerly-ca','glow-room','sunrise-physio',
    'clean-drive-detailing','little-scholars'];
  open_t time; close_t time;
begin
  if uid is null then raise exception 'not_signed_in'; end if;

  -- Idempotent retry: same key returns the original booking rather than a duplicate.
  if p_idempotency_key is not null then
    select * into b from public.bookings where customer_id = uid and idempotency_key = p_idempotency_key;
    if found then return b; end if;
  end if;

  if p_customer_name is null or char_length(trim(p_customer_name)) < 2 then raise exception 'invalid_input'; end if;
  if p_date is null or p_time is null or not public.slot_is_bookable(p_date, p_time) then
    raise exception 'invalid_date';
  end if;
  if (select count(*) from public.bookings
        where customer_id = uid and status in ('pending', 'confirmed')) >= 20 then
    raise exception 'too_many_bookings';
  end if;

  if p_provider_key ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    -- Live listing: price, name and hours come from the database, never from the client.
    select * into app from public.provider_applications
      where id = p_provider_key::uuid and status = 'approved';
    if not found then raise exception 'provider_unavailable'; end if;
    if app.user_id = uid then raise exception 'own_listing'; end if;
    if p_service_id !~ '^s[0-9]+$' then raise exception 'invalid_input'; end if;
    idx := substring(p_service_id from 2)::integer - 1;
    svc := app.services -> idx;
    if svc is null or coalesce(svc->>'name', '') = '' then raise exception 'invalid_input'; end if;
    v_name := svc->>'name';
    v_price := coalesce((svc->>'price')::numeric, 0);
    v_dur := coalesce((svc->>'duration')::integer, 45);
    v_app_id := app.id;
    v_status := 'pending';
    if not (to_char(p_date, 'Dy') = any (app.open_days)) then raise exception 'provider_closed'; end if;
    open_t := coalesce(nullif(app.open_time, '')::time, time '00:00');
    close_t := coalesce(nullif(app.close_time, '')::time, time '23:59');
    if p_time < open_t or (p_time + make_interval(mins => v_dur)) > close_t then
      raise exception 'provider_closed';
    end if;
    p_demo_provider_name := app.business_name;
  else
    -- Built-in demo listing: no owner exists, so the booking is auto-confirmed.
    if not (p_provider_key = any (demo_slugs)) then raise exception 'provider_unavailable'; end if;
    if p_demo_service_name is null or p_demo_price is null or p_demo_price < 0 or p_demo_price > 1000000 then
      raise exception 'invalid_input';
    end if;
    v_name := p_demo_service_name;
    v_price := p_demo_price;
    v_dur := coalesce(p_demo_duration, 45);
    v_app_id := null;
    v_status := 'confirmed';
  end if;

  begin
    insert into public.bookings (customer_id, provider_key, provider_application_id, provider_name,
      service_id, service_name, price, duration_min, booking_date, slot_time, status,
      customer_name, customer_phone, notes, idempotency_key)
    values (uid, p_provider_key, v_app_id, coalesce(p_demo_provider_name, 'Provider'),
      p_service_id, v_name, v_price, v_dur, p_date, p_time, v_status,
      trim(p_customer_name), nullif(trim(coalesce(p_customer_phone, '')), ''),
      nullif(trim(coalesce(p_notes, '')), ''), p_idempotency_key)
    returning * into b;
  exception when unique_violation or exclusion_violation then
    -- Either the same idempotency key raced with itself, or someone else took the slot first.
    if p_idempotency_key is not null then
      select * into b from public.bookings where customer_id = uid and idempotency_key = p_idempotency_key;
      if found then return b; end if;
    end if;
    raise exception 'slot_taken';
  end;
  return b;
end $$;
revoke execute on function public.create_booking from public, anon;
grant execute on function public.create_booking to authenticated;

create or replace function public.cancel_booking(p_booking_id uuid)
returns public.bookings
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); b public.bookings%rowtype; is_owner boolean; is_admin boolean;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  select * into b from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'not_found'; end if;
  is_admin := public.has_role(uid, 'admin'::public.app_role);
  is_owner := exists (select 1 from public.provider_applications a
    where a.id = b.provider_application_id and a.user_id = uid);
  if not (b.customer_id = uid or is_owner or is_admin) then raise exception 'not_allowed'; end if;
  if b.status not in ('pending', 'confirmed') then raise exception 'invalid_transition'; end if;
  if b.customer_id = uid and not is_owner and not is_admin
     and (b.booking_date + b.slot_time) <= (now() at time zone 'Asia/Kolkata') then
    raise exception 'too_late';
  end if;
  update public.bookings set status = 'cancelled', cancelled_by = uid where id = b.id returning * into b;
  return b;
end $$;
revoke execute on function public.cancel_booking(uuid) from public, anon;
grant execute on function public.cancel_booking(uuid) to authenticated;

create or replace function public.reschedule_booking(p_booking_id uuid, p_date date, p_time time)
returns public.bookings
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); b public.bookings%rowtype; app public.provider_applications%rowtype;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  select * into b from public.bookings where id = p_booking_id and customer_id = uid for update;
  if not found then raise exception 'not_found'; end if;
  if b.status not in ('pending', 'confirmed') then raise exception 'invalid_transition'; end if;
  if (b.booking_date + b.slot_time) <= (now() at time zone 'Asia/Kolkata') then raise exception 'too_late'; end if;
  if p_date is null or p_time is null or not public.slot_is_bookable(p_date, p_time) then
    raise exception 'invalid_date';
  end if;
  if b.provider_application_id is not null then
    select * into app from public.provider_applications where id = b.provider_application_id and status = 'approved';
    if not found then raise exception 'provider_unavailable'; end if;
    if not (to_char(p_date, 'Dy') = any (app.open_days))
       or p_time < coalesce(nullif(app.open_time, '')::time, time '00:00')
       or (p_time + make_interval(mins => b.duration_min)) > coalesce(nullif(app.close_time, '')::time, time '23:59') then
      raise exception 'provider_closed';
    end if;
  end if;
  begin
    update public.bookings
      set booking_date = p_date, slot_time = p_time,
          status = case when b.provider_application_id is null then 'confirmed'::public.booking_status
                        else 'pending'::public.booking_status end
      where id = b.id returning * into b;
  exception when unique_violation or exclusion_violation then
    raise exception 'slot_taken';
  end;
  return b;
end $$;
revoke execute on function public.reschedule_booking(uuid, date, time) from public, anon;
grant execute on function public.reschedule_booking(uuid, date, time) to authenticated;

-- Provider (or admin) moves a booking forward: pending -> confirmed -> completed.
create or replace function public.set_booking_status(p_booking_id uuid, p_status public.booking_status)
returns public.bookings
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); b public.bookings%rowtype; is_owner boolean; is_admin boolean;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  select * into b from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'not_found'; end if;
  is_admin := public.has_role(uid, 'admin'::public.app_role);
  is_owner := exists (select 1 from public.provider_applications a
    where a.id = b.provider_application_id and a.user_id = uid);
  if not (is_owner or is_admin) then raise exception 'not_allowed'; end if;
  if not ((b.status = 'pending' and p_status = 'confirmed')
       or (b.status = 'confirmed' and p_status = 'completed')) then
    raise exception 'invalid_transition';
  end if;
  update public.bookings set status = p_status where id = b.id returning * into b;
  return b;
end $$;
revoke execute on function public.set_booking_status(uuid, public.booking_status) from public, anon;
grant execute on function public.set_booking_status(uuid, public.booking_status) to authenticated;

-- ============================================================================
-- 4. reviews (only for the customer's own completed booking, one per booking)
-- ============================================================================

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  customer_id uuid not null references auth.users(id) on delete cascade,
  provider_key text not null,
  provider_application_id uuid references public.provider_applications(id) on delete set null,
  author_name text not null,
  rating smallint not null check (rating between 1 and 5),
  punctuality smallint check (punctuality between 1 and 5),
  quality smallint check (quality between 1 and 5),
  value smallint check (value between 1 and 5),
  body text check (body is null or char_length(body) <= 1000),
  created_at timestamptz not null default now()
);
create index if not exists reviews_provider_idx on public.reviews (provider_key, created_at desc);

alter table public.reviews enable row level security;
revoke all on public.reviews from anon, authenticated;
-- Public read, but customer_id is deliberately not granted.
grant select (id, booking_id, provider_key, provider_application_id, author_name, rating,
              punctuality, quality, value, body, created_at)
  on public.reviews to anon, authenticated;
grant all on public.reviews to service_role;
create policy "reviews are public" on public.reviews for select to anon, authenticated using (true);

create or replace function public.submit_review(
  p_booking_id uuid, p_rating integer, p_punctuality integer, p_quality integer, p_value integer, p_body text)
returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); b public.bookings%rowtype; shown text;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  select * into b from public.bookings where id = p_booking_id and customer_id = uid;
  if not found then raise exception 'not_found'; end if;
  if b.status <> 'completed' then raise exception 'invalid_transition'; end if;
  if p_rating is null or p_rating not between 1 and 5 then raise exception 'invalid_input'; end if;
  shown := split_part(b.customer_name, ' ', 1)
    || coalesce(' ' || nullif(left(split_part(b.customer_name, ' ', 2), 1), '') || '.', '');
  begin
    insert into public.reviews (booking_id, customer_id, provider_key, provider_application_id, author_name,
      rating, punctuality, quality, value, body)
    values (b.id, uid, b.provider_key, b.provider_application_id, shown, p_rating,
      nullif(p_punctuality, 0), nullif(p_quality, 0), nullif(p_value, 0), nullif(trim(coalesce(p_body, '')), ''));
  exception when unique_violation then
    raise exception 'already_reviewed';
  end;
end $$;
revoke execute on function public.submit_review from public, anon;
grant execute on function public.submit_review to authenticated;

-- ============================================================================
-- 5. public listing view (safe columns only) with live rating aggregates
-- ============================================================================

drop view if exists public.provider_listings;
create view public.provider_listings as
select a.id, a.business_name, a.category, a.about, a.city, a.area, a.phone, a.services,
       a.open_days, a.open_time, a.close_time, a.created_at,
       coalesce((select round(avg(r.rating)::numeric, 1) from public.reviews r
                  where r.provider_application_id = a.id), 0) as avg_rating,
       (select count(*) from public.reviews r where r.provider_application_id = a.id)::integer as review_count
from public.provider_applications a
where a.status = 'approved';
grant select on public.provider_listings to anon, authenticated;

-- ============================================================================
-- 6. favourites (per user)
-- ============================================================================

create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  provider_key text not null check (char_length(provider_key) between 1 and 64),
  created_at timestamptz not null default now(),
  primary key (user_id, provider_key)
);
alter table public.favorites enable row level security;
revoke all on public.favorites from anon, authenticated;
grant select, insert, delete on public.favorites to authenticated;
grant all on public.favorites to service_role;
create policy "own favourites read" on public.favorites for select to authenticated using (user_id = auth.uid());
create policy "own favourites add" on public.favorites for insert to authenticated with check (user_id = auth.uid());
create policy "own favourites remove" on public.favorites for delete to authenticated using (user_id = auth.uid());

-- ============================================================================
-- 7. category visibility (admin-managed)
-- ============================================================================

create table if not exists public.category_settings (
  category_id text primary key check (char_length(category_id) <= 40),
  visible boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.category_settings enable row level security;
revoke all on public.category_settings from anon, authenticated;
grant select on public.category_settings to anon, authenticated;
grant insert, update on public.category_settings to authenticated;
grant all on public.category_settings to service_role;
create policy "category settings are public" on public.category_settings for select to anon, authenticated using (true);
create policy "admins add category settings" on public.category_settings for insert to authenticated
  with check (public.has_role(auth.uid(), 'admin'::public.app_role));
create policy "admins edit category settings" on public.category_settings for update to authenticated
  using (public.has_role(auth.uid(), 'admin'::public.app_role))
  with check (public.has_role(auth.uid(), 'admin'::public.app_role));

-- ============================================================================
-- 8. admin statistics computed from real rows
-- ============================================================================

create or replace function public.admin_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin'::public.app_role) then
    raise exception 'not_allowed';
  end if;
  return jsonb_build_object(
    'approved_providers', (select count(*) from public.provider_applications where status = 'approved'),
    'pending_providers', (select count(*) from public.provider_applications where status = 'pending'),
    'bookings_total', (select count(*) from public.bookings),
    'bookings_today', (select count(*) from public.bookings where created_at >= today::timestamptz),
    'bookings_upcoming', (select count(*) from public.bookings where status in ('pending','confirmed') and booking_date >= today),
    'gmv_completed', (select coalesce(sum(price), 0) from public.bookings where status = 'completed'),
    'customers', (select count(*) from public.user_roles where role = 'customer')
  );
end $$;
revoke execute on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated;
