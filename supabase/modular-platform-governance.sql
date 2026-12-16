-- Apply ONCE after modular-platform.sql. No catalog/account/tariff production seed.
begin;
create table public.hc_admin_control(id integer primary key check(id=1));
insert into public.hc_admin_control values(1);
create table public.hc_admin_audit(
 id bigint generated always as identity primary key,actor uuid not null references auth.users(id),
 action text not null,target text not null,detail jsonb not null,created_at timestamptz not null default now()
);
create table public.hc_module_releases(
 id uuid primary key default gen_random_uuid(),module_id text not null references public.hc_module_catalog(id),
 version text not null check(version ~ '^[0-9]{1,4}\.[0-9]{1,4}\.[0-9]{1,4}$'),
 manifest jsonb not null,status text not null default 'draft' check(status in ('draft','review','approved','published')),
 author uuid not null references auth.users(id),reviewer uuid references auth.users(id),
 checklist jsonb,review_note text,published_at timestamptz,created_at timestamptz not null default now(),
 unique(module_id,version)
);
create function public.hc_has_staff_role(p_roles text[]) returns boolean language sql stable security definer set search_path=pg_catalog as $$
 select exists(select 1 from public.platform_memberships where user_id=auth.uid() and role=any(p_roles));
$$;
revoke all on function public.hc_has_staff_role(text[]) from public,anon;
grant execute on function public.hc_has_staff_role(text[]) to authenticated;
alter table public.hc_admin_control enable row level security;
alter table public.hc_admin_audit enable row level security;
alter table public.hc_module_releases enable row level security;
revoke all on public.hc_admin_control,public.hc_admin_audit,public.hc_module_releases from public,anon,authenticated;
grant select on public.hc_admin_audit,public.hc_module_releases to authenticated;
create policy hc_admin_audit_read on public.hc_admin_audit for select to authenticated using(public.hc_has_staff_role(array['platform_superadmin','finance','platform_auditor']));
create policy hc_release_read on public.hc_module_releases for select to authenticated using(public.hc_has_staff_role(array['platform_superadmin','cms_editor','cms_publisher','platform_auditor']));
-- Content staff need the unreleased catalog, but still have no direct write grant.
create policy hc_catalog_staff_read on public.hc_module_catalog for select to authenticated using(public.hc_has_staff_role(array['cms_editor','cms_publisher','platform_auditor']));
create function public.hc_admin_tariff(p_label text,p_base bigint,p_seat bigint,p_reason text) returns bigint
language plpgsql security definer set search_path=pg_catalog as $$
declare v_id bigint;v_old bigint;
begin
 if not public.hc_is_operator() then raise exception 'Operator required' using errcode='42501';end if;
 if p_label is null or length(trim(p_label)) not between 1 and 80 or p_base is null or p_base not between 0 and 1000000000 or p_seat is null or p_seat not between 0 and 1000000 or p_reason is null or length(trim(p_reason)) not between 5 and 1000 then raise exception 'Invalid tariff or reason';end if;
 perform 1 from public.hc_admin_control where id=1 for update;
 select id into v_old from public.hc_tariffs where active;
 update public.hc_tariffs set active=false where active;
 insert into public.hc_tariffs(label,base_monthly,seat_monthly,active) values(trim(p_label),p_base,p_seat,true) returning id into v_id;
 insert into public.hc_admin_audit(actor,action,target,detail) values(auth.uid(),'tariff.created',v_id::text,jsonb_build_object('previous',v_old,'label',p_label,'baseMonthly',p_base,'seatMonthly',p_seat,'reason',p_reason));return v_id;
end;$$;
create function public.hc_admin_module_price(p_module text,p_price bigint,p_reason text) returns void
language plpgsql security definer set search_path=pg_catalog as $$
declare v_old bigint;
begin
 if not public.hc_is_operator() then raise exception 'Operator required' using errcode='42501';end if;
 if p_price is null or p_price not between 0 and 1000000000 or p_reason is null or length(trim(p_reason)) not between 5 and 1000 then raise exception 'Invalid price or reason';end if;
 select monthly_price into v_old from public.hc_module_catalog where id=p_module for update;
 if not found then raise exception 'Unknown module';end if;
 update public.hc_module_catalog set monthly_price=p_price where id=p_module;
 insert into public.hc_admin_audit(actor,action,target,detail) values(auth.uid(),'module.price',p_module,jsonb_build_object('before',v_old,'after',p_price,'reason',p_reason));
end;$$;
create function public.hc_release_draft(p_module text,p_version text,p_manifest jsonb) returns uuid
language plpgsql security definer set search_path=pg_catalog as $$
declare v_id uuid;
begin
 if not public.hc_has_staff_role(array['platform_superadmin','cms_editor']) then raise exception 'Content author required' using errcode='42501';end if;
 if p_version is null or p_version !~ '^[0-9]{1,4}\.[0-9]{1,4}\.[0-9]{1,4}$' or p_manifest is null or jsonb_typeof(p_manifest)<>'object' or octet_length(p_manifest::text)>131072 then raise exception 'Invalid release';end if;
 if jsonb_typeof(p_manifest->'files') is distinct from 'array' or jsonb_typeof(p_manifest->'languages') is distinct from 'array' then raise exception 'Files and languages required';end if;
 if jsonb_array_length(p_manifest->'files') not between 1 and 500 or jsonb_array_length(p_manifest->'languages') not between 1 and 11 or jsonb_typeof(p_manifest->'objective') is distinct from 'string' or length(coalesce(p_manifest->>'objective','')) not between 20 and 500 then raise exception 'Incomplete manifest';end if;
 if exists(select 1 from jsonb_array_elements(p_manifest->'files') f where jsonb_typeof(f)<>'object' or coalesce(f->>'path','') !~ '^([a-zA-Z0-9_-]+/)*[a-zA-Z0-9_.-]+$' or strpos(f->>'path','..')>0 or coalesce(f->>'sha256','') !~ '^[a-f0-9]{64}$') then raise exception 'Unsafe path or invalid checksum';end if;
 if (select count(distinct f->>'path') from jsonb_array_elements(p_manifest->'files') f)<>jsonb_array_length(p_manifest->'files') then raise exception 'Duplicate file paths';end if;
 if exists(select 1 from jsonb_array_elements_text(p_manifest->'languages') l where l not in ('id','en','ar','zh','hi','es','fr','ja','ko','pt','ru')) or (select count(distinct l) from jsonb_array_elements_text(p_manifest->'languages') l)<>jsonb_array_length(p_manifest->'languages') then raise exception 'Invalid declared languages';end if;
 insert into public.hc_module_releases(module_id,version,manifest,author) values(p_module,p_version,p_manifest,auth.uid()) returning id into v_id;
 insert into public.hc_admin_audit(actor,action,target,detail) values(auth.uid(),'release.draft',v_id::text,jsonb_build_object('module',p_module,'version',p_version));return v_id;
end;$$;
create function public.hc_release_action(p_release uuid,p_action text,p_checklist jsonb default '{}'::jsonb,p_note text default '') returns text
language plpgsql security definer set search_path=pg_catalog as $$
declare r public.hc_module_releases%rowtype;v_status text;
begin
 -- Global order: catalog row first, release second (same as package shared locks).
 select * into r from public.hc_module_releases where id=p_release;
 if not found then raise exception 'Unknown release';end if;
 if p_action='submit' then
   if auth.uid() is distinct from r.author or not public.hc_has_staff_role(array['platform_superadmin','cms_editor']) then raise exception 'Author required' using errcode='42501';end if;
 elsif p_action='approve' then
   if not public.hc_has_staff_role(array['cms_publisher']) or auth.uid()=r.author then raise exception 'Independent publisher review required' using errcode='42501';end if;
 elsif p_action='publish' then
   if not public.hc_is_operator() then raise exception 'Operator required' using errcode='42501';end if;
 else raise exception 'Invalid release action';end if;
 perform 1 from public.hc_module_catalog where id=r.module_id for update;
 select * into r from public.hc_module_releases where id=p_release for update;
 if p_action='submit' then
   if r.status<>'draft' then raise exception 'Invalid release state';end if;v_status:='review';
 elsif p_action='approve' then
   if r.status<>'review' or p_note is null or length(trim(p_note)) not between 20 and 1000 then raise exception 'Review evidence note required';end if;
   if p_checklist is null or jsonb_typeof(p_checklist)<>'object' or p_checklist <> jsonb_build_object('pedagogy',true,'safety',true,'technical',true,'license',true,'languages',true) then raise exception 'All five review attestations required';end if;
   update public.hc_module_releases set reviewer=auth.uid(),checklist=p_checklist,review_note=p_note where id=r.id;v_status:='approved';
 elsif p_action='publish' then
   if r.status='published' then return 'published';end if;
   if r.status<>'approved' then raise exception 'Review approval required';end if;
   if r.manifest->'prototype' is distinct from 'false'::jsonb then raise exception 'Prototype cannot be published as ready';end if;
   -- Require all declared parent/dependency modules to already be released.
   if exists(select 1 from public.hc_module_catalog m where m.id=r.module_id and ((m.parent_id is not null and not exists(select 1 from public.hc_module_catalog p where p.id=m.parent_id and p.status='ready')) or exists(select 1 from unnest(m.dependencies) d left join public.hc_module_catalog dep on dep.id=d where dep.id is null or dep.status<>'ready'))) then raise exception 'Unreleased dependency';end if;
   if exists(select 1 from public.hc_module_catalog where id=r.module_id and status='ready' and version ~ '^[0-9]{1,4}\.[0-9]{1,4}\.[0-9]{1,4}$' and string_to_array(version,'.')::integer[] >= string_to_array(r.version,'.')::integer[]) then raise exception 'Version must increase; rollback requires a separate reviewed release';end if;
   update public.hc_module_catalog set status='ready',version=r.version where id=r.module_id;
   update public.hc_module_releases set published_at=now() where id=r.id;v_status:='published';
 end if;
 update public.hc_module_releases set status=v_status where id=r.id;
 insert into public.hc_admin_audit(actor,action,target,detail) values(auth.uid(),'release.'||p_action,r.id::text,jsonb_build_object('module',r.module_id,'version',r.version));return v_status;
end;$$;
revoke all on function public.hc_admin_tariff(text,bigint,bigint,text),public.hc_admin_module_price(text,bigint,text),public.hc_release_draft(text,text,jsonb),public.hc_release_action(uuid,text,jsonb,text) from public,anon;
grant execute on function public.hc_admin_tariff(text,bigint,bigint,text),public.hc_admin_module_price(text,bigint,text),public.hc_release_draft(text,text,jsonb),public.hc_release_action(uuid,text,jsonb,text) to authenticated;
commit;
