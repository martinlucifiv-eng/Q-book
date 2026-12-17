create table public.provider_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  business_name text not null,
  owner_name text,
  phone text,
  category text not null,
  about text,
  city text not null,
  area text,
  services jsonb not null default '[]'::jsonb,
  open_days text[] not null default '{}'::text[],
  open_time text,
  close_time text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create index provider_applications_status_idx on public.provider_applications (status, created_at);

grant select, insert, update on public.provider_applications to authenticated;
grant select on public.provider_applications to anon;
grant all on public.provider_applications to service_role;

alter table public.provider_applications enable row level security;

create policy "approved applications are public"
  on public.provider_applications for select
  using (status = 'approved');

create policy "applicants and admins can view applications"
  on public.provider_applications for select
  to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'::app_role));

create policy "authenticated users can submit their own application"
  on public.provider_applications for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "admins can review applications"
  on public.provider_applications for update
  to authenticated
  using (public.has_role(auth.uid(), 'admin'::app_role));

create or replace function public.approve_provider_application(p_app_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  app_user uuid;
begin
  if not public.has_role(auth.uid(), 'admin'::app_role) then
    raise exception 'Only admins can approve applications';
  end if;
  select user_id into app_user from public.provider_applications where id = p_app_id;
  if app_user is null then
    raise exception 'Application not found';
  end if;
  update public.provider_applications
    set status = 'approved', reviewed_at = now()
    where id = p_app_id;
  insert into public.user_roles (user_id, role)
    values (app_user, 'provider'::app_role)
    on conflict (user_id, role) do nothing;
end;
$$;

create or replace function public.reject_provider_application(p_app_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.has_role(auth.uid(), 'admin'::app_role) then
    raise exception 'Only admins can reject applications';
  end if;
  update public.provider_applications
    set status = 'rejected', reviewed_at = now()
    where id = p_app_id;
end;
$$;

grant execute on function public.approve_provider_application(uuid) to authenticated;
grant execute on function public.reject_provider_application(uuid) to authenticated;
