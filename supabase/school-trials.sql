-- Additive trial lifecycle foundation. Review before applying to production.
-- Requires public.schools and auth.users. No accounts/memberships seeded.
-- This does NOT replace existing teacher/student RLS or license checks.
begin;
create table public.hc_trial_operators(user_id uuid primary key references auth.users(id));
create table public.hc_trial_memberships(
 school_id uuid references public.schools(id), user_id uuid references auth.users(id),
 role text not null check(role in ('school_admin','teacher')), primary key(school_id,user_id)
);
create table public.hc_school_trials(
 school_id uuid primary key references public.schools(id),
 revision integer not null default 1,
 state text not null check(state in ('scheduled','active','stopped','converted')),
 starts_at timestamptz not null, ends_at timestamptz not null,
 modules text[] not null, languages text[] not null,
 teacher_limit integer not null check(teacher_limit between 1 and 1000),
 class_limit integer not null check(class_limit between 1 and 1000),
 device_limit integer not null check(device_limit between 1 and 10000),
 check(ends_at>starts_at and ends_at<=starts_at+interval '90 days'),
 check(cardinality(modules) between 1 and 20),check(cardinality(languages) between 1 and 11)
);
create table public.hc_trial_audit(
 id bigint generated always as identity primary key,school_id uuid not null references public.schools(id),
 actor uuid not null references auth.users(id),action text not null,reason text not null,
 before_state jsonb,after_state jsonb,created_at timestamptz not null default now()
);
alter table public.hc_trial_operators enable row level security;
alter table public.hc_trial_memberships enable row level security;
alter table public.hc_school_trials enable row level security;
alter table public.hc_trial_audit enable row level security;
revoke all on public.hc_trial_operators,public.hc_trial_memberships,public.hc_school_trials,public.hc_trial_audit from public,anon,authenticated;
revoke all on sequence public.hc_trial_audit_id_seq from public,anon,authenticated;

create function public.hc_trial_configure(p_school uuid,p_revision integer,p_start timestamptz,p_end timestamptz,p_modules text[],p_languages text[],p_teachers integer,p_classes integer,p_devices integer,p_reason text)
returns integer language plpgsql security definer set search_path=pg_catalog,public as $$
declare old public.hc_school_trials; fresh public.hc_school_trials; allowed_modules text[]:=array['numeracy','alphabet','vocabulary','stories','teacher-dashboard','school-dashboard']; allowed_languages text[]:=array['id','en','ar','zh','hi','es','fr','ja','ko','pt','ru'];
begin
 if auth.uid() is null or not exists(select 1 from public.hc_trial_operators where user_id=auth.uid()) then raise exception 'Operator required';end if;
 if p_reason is null or length(trim(p_reason)) not between 10 and 1000 then raise exception 'Reason required (10-1000 chars)';end if;
 if p_modules is null or p_languages is null or not(p_modules<@allowed_modules) or not(p_languages<@allowed_languages) or array_position(p_modules,null) is not null or array_position(p_languages,null) is not null then raise exception 'Invalid module or language';end if;
 -- Lock parent, including initial creation, so concurrent creates cannot overwrite.
 perform 1 from public.schools where id=p_school for update;
 if not found then raise exception 'School not found';end if;
 select * into old from public.hc_school_trials where school_id=p_school for update;
 if coalesce(old.revision,0) is distinct from p_revision then raise exception 'Stale revision';end if;
 if old.state='converted' then raise exception 'Converted trial is immutable';end if;
 if p_end<=now() then raise exception 'Trial must end in future';end if;
 insert into public.hc_school_trials values(p_school,coalesce(old.revision,0)+1,case when p_start>now() then 'scheduled' else 'active' end,p_start,p_end,p_modules,p_languages,p_teachers,p_classes,p_devices)
 on conflict(school_id) do update set revision=excluded.revision,state=excluded.state,starts_at=excluded.starts_at,ends_at=excluded.ends_at,modules=excluded.modules,languages=excluded.languages,teacher_limit=excluded.teacher_limit,class_limit=excluded.class_limit,device_limit=excluded.device_limit
 returning * into fresh;
 insert into public.hc_trial_audit(school_id,actor,action,reason,before_state,after_state) values(p_school,auth.uid(),'configure',trim(p_reason),case when old.school_id is null then null else to_jsonb(old) end,to_jsonb(fresh));
 return fresh.revision;
end $$;

create function public.hc_trial_transition(p_school uuid,p_revision integer,p_action text,p_reason text)
returns integer language plpgsql security definer set search_path=pg_catalog,public as $$
declare old public.hc_school_trials; fresh public.hc_school_trials;
begin
 if auth.uid() is null or not exists(select 1 from public.hc_trial_operators where user_id=auth.uid()) then raise exception 'Operator required';end if;
 if p_action is null or p_action not in ('stopped','converted') or p_reason is null or length(trim(p_reason)) not between 10 and 1000 then raise exception 'Invalid transition/reason';end if;
 select * into old from public.hc_school_trials where school_id=p_school for update;
 if old.school_id is null or old.revision is distinct from p_revision then raise exception 'Stale/missing trial';end if;
 if old.state in ('stopped','converted') then raise exception 'Trial is already terminal; stopped trials can be explicitly reconfigured';end if;
 update public.hc_school_trials set state=p_action,revision=revision+1 where school_id=p_school returning * into fresh;
 insert into public.hc_trial_audit(school_id,actor,action,reason,before_state,after_state) values(p_school,auth.uid(),p_action,trim(p_reason),to_jsonb(old),to_jsonb(fresh));
 -- Conversion is an audit status only; paid entitlements require separate activation.
 return fresh.revision;
end $$;

create function public.hc_trial_status(p_school uuid) returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$
declare t public.hc_school_trials; label text;
begin
 if auth.uid() is null or not(exists(select 1 from public.hc_trial_operators where user_id=auth.uid()) or exists(select 1 from public.hc_trial_memberships where school_id=p_school and user_id=auth.uid())) then raise exception 'School access denied';end if;
 select * into t from public.hc_school_trials where school_id=p_school;
 if not found then return jsonb_build_object('school_id',p_school,'status','not_configured','server_time',now());end if;
 label:=case when t.state in ('stopped','converted') then t.state when now()>=t.ends_at then 'expired' when now()<t.starts_at then 'scheduled' else 'active' end;
 return to_jsonb(t)||jsonb_build_object('status',label,'server_time',now(),'offline_revocation',false,'limits_enforced',false);
end $$;

-- Call inside EVERY protected RPC/policy before trial-gated data access.
-- Deliberately excludes operators: being a publisher is not access to student data.
create function public.hc_trial_require(p_school uuid,p_module text,p_role text) returns boolean language plpgsql stable security definer set search_path=pg_catalog,public as $$
declare t public.hc_school_trials;
begin
 if p_role is null or p_role not in ('teacher','school_admin') or not exists(select 1 from public.hc_trial_memberships where school_id=p_school and user_id=auth.uid() and role=p_role) then raise exception 'School role required';end if;
 select * into t from public.hc_school_trials where school_id=p_school;
 if t.school_id is null or t.state not in ('active','scheduled') or now()<t.starts_at or now()>=t.ends_at or p_module is null or not(p_module=any(t.modules)) then raise exception 'Trial/module unavailable';end if;
 return true;
end $$;
revoke all on function public.hc_trial_configure(uuid,integer,timestamptz,timestamptz,text[],text[],integer,integer,integer,text),public.hc_trial_transition(uuid,integer,text,text),public.hc_trial_status(uuid),public.hc_trial_require(uuid,text,text) from public,anon;
grant execute on function public.hc_trial_configure(uuid,integer,timestamptz,timestamptz,text[],text[],integer,integer,integer,text),public.hc_trial_transition(uuid,integer,text,text),public.hc_trial_status(uuid),public.hc_trial_require(uuid,text,text) to authenticated;
commit;
