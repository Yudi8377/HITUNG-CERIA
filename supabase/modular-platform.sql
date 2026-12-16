-- Additive platform package backend. No demo accounts, no existing pupil changes.
-- Apply after public.schools and Supabase Auth exist. Provision memberships only
-- through a trusted operator. Tariffs below are inactive examples by default.
begin;
create table if not exists public.platform_memberships (
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null check(role in ('platform_superadmin','cms_editor','cms_publisher','finance','support','platform_auditor')),
 created_at timestamptz not null default now(), created_by uuid references auth.users(id) on delete set null,
 primary key(user_id,role)
);
alter table public.platform_memberships enable row level security;
revoke all on public.platform_memberships from public,anon,authenticated;
create table public.hc_school_memberships (
 school_id uuid references public.schools(id) on delete cascade,
 user_id uuid references auth.users(id) on delete cascade,
 role text not null check(role in ('school_admin','school_viewer')),
 primary key(school_id,user_id)
);
create table public.hc_module_catalog (
 id text primary key check(id ~ '^[a-z0-9-]+$'), parent_id text references public.hc_module_catalog(id),
 name text not null, status text not null check(status in ('draft','review','ready','retired')),
 version text not null, monthly_price bigint not null check(monthly_price between 0 and 1000000000),
 dependencies text[] not null default '{}'
);
create table public.hc_tariffs (
 id bigint generated always as identity primary key, label text not null,
 base_monthly bigint not null check(base_monthly between 0 and 1000000000),
 seat_monthly bigint not null check(seat_monthly between 0 and 1000000),
 active boolean not null default false
);
create unique index hc_one_tariff on public.hc_tariffs(active) where active;
create table public.hc_school_packages (
 school_id uuid primary key references public.schools(id),
 revision integer not null default 0, modules text[] not null default '{}',
 seats integer not null default 0, valid_until timestamptz
);
create table public.hc_package_requests (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id),
 modules text[] not null, seats integer not null check(seats between 1 and 10000), months integer not null check(months in (1,12)),
 status text not null default 'submitted' check(status in ('submitted','quoted','accepted','active','rejected','cancelled')),
 note text not null default '' check(length(note)<=1000), base_revision integer not null,
 estimate jsonb not null, quote jsonb, expires_at timestamptz,
 submitted_by uuid not null references auth.users(id), accepted_by uuid references auth.users(id),
 created_at timestamptz not null default now(), activated_at timestamptz
);
create unique index hc_one_open_request on public.hc_package_requests(school_id) where status in ('submitted','quoted','accepted');
create table public.hc_package_audit (
 id bigint generated always as identity primary key, school_id uuid not null references public.schools(id),
 request_id uuid not null references public.hc_package_requests(id),actor uuid not null references auth.users(id),
 action text not null, at timestamptz not null default now(), detail jsonb not null default '{}'
);
create or replace function public.hc_is_operator() returns boolean language sql stable security definer set search_path=pg_catalog as $$
 select exists(select 1 from public.platform_memberships where user_id=auth.uid() and role='platform_superadmin');
$$;
create or replace function public.hc_school_access(p_school uuid,p_write boolean default false) returns boolean language sql stable security definer set search_path=pg_catalog as $$
 select exists(select 1 from public.hc_school_memberships where school_id=p_school and user_id=auth.uid() and (not p_write or role='school_admin'));
$$;
revoke all on function public.hc_is_operator(), public.hc_school_access(uuid,boolean) from public,anon;
grant execute on function public.hc_is_operator(), public.hc_school_access(uuid,boolean) to authenticated;
-- All business writes go through checked RPC; read-only grants are tenant scoped.
alter table public.hc_school_memberships enable row level security;
alter table public.hc_module_catalog enable row level security;
alter table public.hc_tariffs enable row level security;
alter table public.hc_school_packages enable row level security;
alter table public.hc_package_requests enable row level security;
alter table public.hc_package_audit enable row level security;
revoke all on public.hc_school_memberships,public.hc_module_catalog,public.hc_tariffs,public.hc_school_packages,public.hc_package_requests,public.hc_package_audit from public,anon,authenticated;
grant select on public.hc_school_memberships,public.hc_module_catalog,public.hc_tariffs,public.hc_school_packages,public.hc_package_requests,public.hc_package_audit to authenticated;
create policy hc_member_read on public.hc_school_memberships for select to authenticated using(user_id=auth.uid() or public.hc_is_operator());
create policy hc_catalog_read on public.hc_module_catalog for select to authenticated using(public.hc_is_operator() or status='ready');
create policy hc_tariff_read on public.hc_tariffs for select to authenticated using(public.hc_is_operator() or active);
create policy hc_package_read on public.hc_school_packages for select to authenticated using(public.hc_is_operator() or public.hc_school_access(school_id));
create policy hc_request_read on public.hc_package_requests for select to authenticated using(public.hc_is_operator() or public.hc_school_access(school_id));
create policy hc_audit_read on public.hc_package_audit for select to authenticated using(public.hc_is_operator() or public.hc_school_access(school_id));
create or replace function public.hc_submit_package(p_school uuid,p_modules text[],p_seats integer,p_months integer,p_note text default '') returns uuid
language plpgsql security definer set search_path=pg_catalog as $$
declare v_tariff public.hc_tariffs%rowtype; v_id uuid; v_revision integer; v_modules bigint; v_total bigint; v_items jsonb;
begin
 if auth.uid() is null or not public.hc_school_access(p_school,true) then raise exception 'School administrator required' using errcode='42501'; end if;
 if p_modules is null or cardinality(p_modules)=0 or cardinality(p_modules)>100 or p_seats is null or p_seats not between 1 and 10000 or p_months is null or p_months not in (1,12) or p_note is null or length(p_note)>1000 then raise exception 'Invalid package'; end if;
 if (select count(distinct x) from unnest(p_modules) x)<>cardinality(p_modules) then raise exception 'Duplicate modules'; end if;
 -- Lock the existing school row, including the first request before a package exists.
 perform 1 from public.schools where id=p_school and is_active for update;
 if not found then raise exception 'Inactive school'; end if;
 perform 1 from public.hc_module_catalog where id=any(p_modules) order by id for share;
 if exists(select 1 from unnest(p_modules) x left join public.hc_module_catalog m on m.id=x where m.id is null or m.status<>'ready') then raise exception 'Module not released'; end if;
 if exists(select 1 from public.hc_module_catalog m,unnest(m.dependencies) d where m.id=any(p_modules) and not d=any(p_modules)) then raise exception 'Missing module dependency'; end if;
 if exists(select 1 from public.hc_module_catalog m where m.id=any(p_modules) and m.parent_id is not null and not m.parent_id=any(p_modules)) then raise exception 'Missing parent module'; end if;
 select * into v_tariff from public.hc_tariffs where active for share;
 if not found then raise exception 'No active tariff: operator must approve pricing'; end if;
 insert into public.hc_school_packages(school_id) values(p_school) on conflict do nothing;
 select revision into v_revision from public.hc_school_packages where school_id=p_school for update;
 select sum(monthly_price) into v_modules from public.hc_module_catalog where id=any(p_modules);
 select jsonb_agg(jsonb_build_object('id',id,'name',name,'version',version,'monthlyPrice',monthly_price) order by id) into v_items from public.hc_module_catalog where id=any(p_modules);
 v_total:=(v_tariff.base_monthly+v_tariff.seat_monthly*p_seats+v_modules)*p_months;
 insert into public.hc_package_requests(school_id,modules,seats,months,note,base_revision,estimate,submitted_by)
 values(p_school,p_modules,p_seats,p_months,p_note,v_revision,jsonb_build_object('tariffId',v_tariff.id,'baseMonthly',v_tariff.base_monthly,'seatMonthly',v_tariff.seat_monthly,'moduleMonthly',v_modules,'months',p_months,'total',v_total,'currency','IDR','items',v_items,'termStarts','activation','replacesExistingPackage',true,'taxIncluded',false),auth.uid()) returning id into v_id;
 insert into public.hc_package_audit(school_id,request_id,actor,action) values(p_school,v_id,auth.uid(),'submitted');
 return v_id;
end;$$;
create or replace function public.hc_change_package(p_request uuid,p_action text,p_adjustment bigint default 0,p_reason text default '') returns text
language plpgsql security definer set search_path=pg_catalog as $$
declare r public.hc_package_requests%rowtype; v_status text; v_revision integer; v_valid timestamptz;
begin
 if auth.uid() is null then raise exception 'Sign in required' using errcode='42501'; end if;
 select * into r from public.hc_package_requests where id=p_request;
 if not found then raise exception 'Request not found or forbidden' using errcode='42501'; end if;
 if p_action in ('quote','reject','activate') then
   if not public.hc_is_operator() then raise exception 'Operator required' using errcode='42501'; end if;
 elsif p_action in ('accept','cancel') then
   if not public.hc_school_access(r.school_id,true) then raise exception 'School administrator required' using errcode='42501'; end if;
 else raise exception 'Invalid action'; end if;
 -- Consistent lock order with submit: school first, request/package second.
 perform 1 from public.schools where id=r.school_id for update;
 select * into r from public.hc_package_requests where id=p_request for update;
 if p_reason is null or length(p_reason)>1000 then raise exception 'Invalid reason'; end if;
 if p_action='quote' then
   if r.status<>'submitted' then raise exception 'Invalid state'; end if;
   if p_adjustment is null or abs(p_adjustment::numeric)>(r.estimate->>'total')::numeric or (p_adjustment<>0 and length(trim(p_reason))=0) then raise exception 'Invalid price adjustment'; end if;
   v_status:='quoted';
   update public.hc_package_requests set quote=estimate||jsonb_build_object('adjustment',p_adjustment,'total',(estimate->>'total')::bigint+p_adjustment,'reason',p_reason),expires_at=now()+interval '7 days' where id=r.id;
 elsif p_action='reject' then
   if r.status<>'submitted' or length(trim(p_reason))=0 then raise exception 'Reason and submitted state required'; end if; v_status:='rejected';
 elsif p_action='accept' then
   if r.status<>'quoted' or r.expires_at<=now() then raise exception 'Quote unavailable or expired'; end if;
   v_status:='accepted';update public.hc_package_requests set accepted_by=auth.uid() where id=r.id;
 elsif p_action='cancel' then
   if r.status not in ('submitted','quoted','accepted') then raise exception 'Invalid state'; end if;v_status:='cancelled';
 elsif p_action='activate' then
   if r.status='active' then return 'active'; end if; -- retry is idempotent; no second extension
   if r.status<>'accepted' or r.expires_at<=now() then raise exception 'Consent missing or expired'; end if;
   perform 1 from public.schools where id=r.school_id and is_active for update;
   if not found then raise exception 'Inactive school'; end if;
   select revision into v_revision from public.hc_school_packages where school_id=r.school_id for update;
   if v_revision<>r.base_revision then raise exception 'Stale configuration'; end if;
   perform 1 from public.hc_module_catalog where id=any(r.modules) order by id for share;
   if exists(select 1 from public.hc_module_catalog where id=any(r.modules) and status<>'ready') then raise exception 'Module retired since quote'; end if;
   if exists(select 1 from jsonb_array_elements(r.estimate->'items') i left join public.hc_module_catalog m on m.id=i->>'id' where m.id is null or m.version<>i->>'version') then raise exception 'Module version changed; new consent required'; end if;
   v_valid:=now()+make_interval(months=>r.months);
   update public.hc_school_packages set modules=r.modules,seats=r.seats,revision=revision+1,valid_until=v_valid where school_id=r.school_id;
   update public.hc_package_requests set activated_at=now() where id=r.id;v_status:='active';
 end if;
 update public.hc_package_requests set status=v_status where id=r.id;
 insert into public.hc_package_audit(school_id,request_id,actor,action,detail) values(r.school_id,r.id,auth.uid(),p_action,jsonb_build_object('reason',p_reason));
 return v_status;
end;$$;
revoke all on function public.hc_submit_package(uuid,text[],integer,integer,text),public.hc_change_package(uuid,text,bigint,text) from public,anon;
grant execute on function public.hc_submit_package(uuid,text[],integer,integer,text),public.hc_change_package(uuid,text,bigint,text) to authenticated;
-- No tariffs/memberships/accounts auto-seeded: prevent accidental commercial terms.
commit;
