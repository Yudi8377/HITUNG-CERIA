-- Separate family-report contract. UNAPPLIED: requires trusted school provisioning,
-- guardian verification, retention policy and staging review before real child data.
begin;
create table public.hc_family_learners(id uuid primary key default gen_random_uuid(),school_id uuid not null references public.schools(id),display_label text not null check(length(display_label) between 1 and 100));
create table public.hc_family_staff(school_id uuid references public.schools(id),user_id uuid references auth.users(id),role text not null check(role in ('teacher','school_admin')),primary key(school_id,user_id));
create table public.hc_family_links(learner_id uuid references public.hc_family_learners(id),guardian_id uuid references auth.users(id),active boolean not null default false,verified_at timestamptz,primary key(learner_id,guardian_id),check(not active or verified_at is not null));
create table public.hc_family_reports(
 id uuid primary key default gen_random_uuid(),learner_id uuid not null references public.hc_family_learners(id),author uuid not null references auth.users(id),
 period_start date not null,period_end date not null check(period_end>=period_start),
 activity text not null check(length(activity) between 3 and 160),goal text not null check(length(goal) between 10 and 1000),
 evidence text not null check(length(evidence) between 20 and 3000),support text not null check(length(support) between 5 and 1000),next_steps text not null check(length(next_steps) between 10 and 1500),curriculum_label text not null check(length(curriculum_label) between 5 and 500),
 status text not null default 'draft' check(status in ('draft','published')),approved_by uuid references auth.users(id),review_note text,published_at timestamptz,
 check(status<>'published' or (approved_by is not null and approved_by<>author and length(review_note)>=20 and published_at is not null))
);
create index hc_family_reports_learner on public.hc_family_reports(learner_id,published_at desc);
create table public.hc_family_audit(id bigint generated always as identity primary key,actor uuid not null references auth.users(id),action text not null,report_id uuid not null references public.hc_family_reports(id),created_at timestamptz not null default now());
alter table public.hc_family_learners enable row level security;
alter table public.hc_family_staff enable row level security;
alter table public.hc_family_links enable row level security;
alter table public.hc_family_reports enable row level security;
alter table public.hc_family_audit enable row level security;
revoke all on public.hc_family_learners,public.hc_family_staff,public.hc_family_links,public.hc_family_reports,public.hc_family_audit from public,anon,authenticated;
create function public.hc_family_draft(p_learner uuid,p_start date,p_end date,p_activity text,p_goal text,p_evidence text,p_support text,p_next text,p_curriculum text) returns uuid language plpgsql security definer set search_path=pg_catalog as $$
declare v_school uuid;v_report uuid;
begin
 select school_id into v_school from public.hc_family_learners where id=p_learner;
 if auth.uid() is null or not exists(select 1 from public.hc_family_staff where school_id=v_school and user_id=auth.uid()) then raise exception 'Teacher access required' using errcode='42501';end if;
 if p_start is null or p_end is null or p_end>current_date then raise exception 'Invalid report period';end if;
 insert into public.hc_family_reports(learner_id,author,period_start,period_end,activity,goal,evidence,support,next_steps,curriculum_label) values(p_learner,auth.uid(),p_start,p_end,trim(p_activity),trim(p_goal),trim(p_evidence),trim(p_support),trim(p_next),trim(p_curriculum)) returning id into v_report;
 insert into public.hc_family_audit(actor,action,report_id) values(auth.uid(),'report.draft',v_report);return v_report;
end;$$;
create function public.hc_family_publish(p_report uuid,p_review_note text) returns void language plpgsql security definer set search_path=pg_catalog as $$
declare r public.hc_family_reports%rowtype;v_school uuid;
begin
 select * into r from public.hc_family_reports where id=p_report for update;
 select school_id into v_school from public.hc_family_learners where id=r.learner_id;
 if auth.uid() is null or auth.uid()=r.author or not exists(select 1 from public.hc_family_staff where school_id=v_school and user_id=auth.uid() and role='school_admin') then raise exception 'Independent school reviewer required' using errcode='42501';end if;
 if p_review_note is null or length(trim(p_review_note)) not between 20 and 1500 then raise exception 'Review evidence required';end if;
 if r.status='published' then return;end if;
 update public.hc_family_reports set status='published',approved_by=auth.uid(),review_note=trim(p_review_note),published_at=now() where id=r.id;
 insert into public.hc_family_audit(actor,action,report_id) values(auth.uid(),'report.published',r.id);
end;$$;
create function public.hc_family_feed() returns table(id uuid,learner_id uuid,learner_label text,school_label text,period_start date,period_end date,activity text,goal text,evidence text,support text,next_steps text,curriculum_label text,published_at timestamptz) language sql stable security definer set search_path=pg_catalog as $$
 select r.id,l.id,l.display_label,'Sekolah terhubung'::text,r.period_start,r.period_end,r.activity,r.goal,r.evidence,r.support,r.next_steps,r.curriculum_label,r.published_at
 from public.hc_family_reports r join public.hc_family_learners l on l.id=r.learner_id join public.hc_family_links g on g.learner_id=l.id
 where auth.uid() is not null and g.guardian_id=auth.uid() and g.active and g.verified_at is not null and r.status='published'
 order by r.published_at desc,r.id limit 200;
$$;
revoke all on function public.hc_family_draft(uuid,date,date,text,text,text,text,text,text),public.hc_family_publish(uuid,text),public.hc_family_feed() from public,anon;
grant execute on function public.hc_family_draft(uuid,date,date,text,text,text,text,text,text),public.hc_family_publish(uuid,text),public.hc_family_feed() to authenticated;
commit;
