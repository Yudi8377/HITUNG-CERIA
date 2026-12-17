-- Apply after school-trials.sql. No role/account seeds, no student data access.
begin;
create table public.hc_workspace_requests(
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id),
 requested_by uuid not null references auth.users(id), package_id text not null check(package_id ~ '^(kosakata-(id|en|ar|zh|hi|es|fr|ja|ko|pt|ru)|cerita-[a-z0-9-]{2,40})$'),
 note text not null check(length(trim(note)) between 10 and 1000),
 status text not null default 'submitted' check(status in ('submitted','reviewing','approved','rejected','published')),
 revision integer not null default 1, reviewed_by uuid references auth.users(id), reason text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index hc_workspace_pending_unique on public.hc_workspace_requests(school_id,package_id) where status in ('submitted','reviewing','approved');
alter table public.hc_workspace_requests enable row level security;
revoke all on public.hc_workspace_requests from public,anon,authenticated;
create function public.hc_workspace_home() returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$
declare op boolean; scopes jsonb; requests jsonb;
begin
 if auth.uid() is null then raise exception 'Login required';end if;
 op:=exists(select 1 from public.hc_trial_operators where user_id=auth.uid());
 select coalesce(jsonb_agg(jsonb_build_object('school_id',s.id,'name',s.name,'role',case when op then 'developer' else m.role end,'active',s.is_active,'trial',(select public.hc_trial_status(s.id)))), '[]'::jsonb) into scopes from public.schools s left join public.hc_trial_memberships m on m.school_id=s.id and m.user_id=auth.uid() where op or m.user_id is not null;
 select coalesce(jsonb_agg(to_jsonb(r) order by r.updated_at desc),'[]'::jsonb) into requests from (select * from public.hc_workspace_requests r where op or exists(select 1 from public.hc_trial_memberships m where m.school_id=r.school_id and m.user_id=auth.uid() and m.role='school_admin') order by r.updated_at desc limit 200) r;
 return jsonb_build_object('operator',op,'schools',scopes,'requests',requests,'commercial_ready',false,'installation_enabled',false,'server_time',now());
end $$;
create function public.hc_workspace_request(p_school uuid,p_package text,p_note text) returns uuid language plpgsql security definer set search_path=pg_catalog,public as $$
declare result uuid;
begin
 if auth.uid() is null or not exists(select 1 from public.hc_trial_memberships where user_id=auth.uid() and school_id=p_school and role='school_admin') then raise exception 'School admin required';end if;
 insert into public.hc_workspace_requests(school_id,requested_by,package_id,note) values(p_school,auth.uid(),p_package,p_note) returning id into result;
 insert into public.hc_trial_audit(school_id,actor,action,reason,after_state) values(p_school,auth.uid(),'package.request',p_note,jsonb_build_object('request_id',result,'package_id',p_package));
 return result;
end $$;
create function public.hc_workspace_review(p_request uuid,p_revision integer,p_action text,p_reason text) returns integer language plpgsql security definer set search_path=pg_catalog,public as $$
declare old public.hc_workspace_requests; fresh public.hc_workspace_requests;
begin
 if auth.uid() is null or not exists(select 1 from public.hc_trial_operators where user_id=auth.uid()) then raise exception 'Developer required';end if;
 if p_reason is null or length(trim(p_reason)) not between 10 and 1000 then raise exception 'Review reason required';end if;
 select * into old from public.hc_workspace_requests where id=p_request for update;
 if old.id is null or old.revision is distinct from p_revision then raise exception 'Stale request';end if;
 if p_action is null or not((old.status='submitted' and p_action in ('reviewing','rejected')) or (old.status='reviewing' and p_action in ('approved','rejected'))) then raise exception 'Invalid transition; publication requires separate tested artifact release';end if;
 update public.hc_workspace_requests set status=p_action,revision=revision+1,reason=trim(p_reason),reviewed_by=auth.uid(),updated_at=now() where id=p_request returning * into fresh;
 insert into public.hc_trial_audit(school_id,actor,action,reason,before_state,after_state) values(old.school_id,auth.uid(),'package.'||p_action,p_reason,to_jsonb(old),to_jsonb(fresh));
 return fresh.revision;
end $$;
revoke all on function public.hc_workspace_home(),public.hc_workspace_request(uuid,text,text),public.hc_workspace_review(uuid,integer,text,text) from public,anon;
grant execute on function public.hc_workspace_home(),public.hc_workspace_request(uuid,text,text),public.hc_workspace_review(uuid,integer,text,text) to authenticated;
commit;
