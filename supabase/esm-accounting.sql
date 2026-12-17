-- Accounting subledger v1: one company, IDR, explicit posting permissions, no automatic tax filing/payment.
-- Run after esm-workspace.sql. No example accounts, fiscal periods or transactions are seeded.
begin;
create table public.hc_acc_accounts(code text primary key check(code ~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,29}$'),name text not null check(length(trim(name)) between 3 and 160),kind text not null check(kind in ('asset','liability','equity','revenue','expense')),created_by uuid not null references auth.users(id));
create table public.hc_acc_periods(code text primary key check(length(trim(code)) between 3 and 40),starts date not null,ends date not null,closed boolean not null default false,check(ends>=starts and ends-starts<=366));
create table public.hc_acc_journals(id uuid primary key default gen_random_uuid(),code text not null unique check(length(trim(code)) between 3 and 60),day date not null,period text not null references public.hc_acc_periods(code),description text not null check(length(trim(description)) between 10 and 1000),reference text not null default '' check(length(reference)<=200),status text not null default 'draft' check(status in ('draft','posted','void')),author uuid not null references auth.users(id),posted_by uuid references auth.users(id),posted_at timestamptz,review_note text,created_at timestamptz not null default now());
create unique index hc_acc_journals_code_normalized on public.hc_acc_journals(lower(trim(code)));
create table public.hc_acc_lines(id bigint generated always as identity primary key,journal_id uuid not null references public.hc_acc_journals(id),position integer not null,account text not null references public.hc_acc_accounts(code),memo text not null default '' check(length(memo)<=300),debit numeric(20,0) not null default 0,credit numeric(20,0) not null default 0,tax_kind text check(tax_kind in ('PPN-masukan','PPN-keluaran','PPh-dipotong','PPh-dipungut')),tax_base numeric(20,0),tax_rate numeric(9,4),tax_amount numeric(20,0),unique(journal_id,position),check(debit>=0 and credit>=0 and debit+credit<=1000000000000000 and ((debit>0 and credit=0) or (credit>0 and debit=0))),check((tax_kind is null and tax_base is null and tax_rate is null and tax_amount is null) or (tax_kind is not null and tax_base is not null and tax_rate is not null and tax_amount is not null and tax_base>=0 and tax_rate>=0 and tax_rate<=100 and tax_amount=round(tax_base*tax_rate/100) and tax_amount=debit+credit)));
create table public.hc_acc_audit(id bigint generated always as identity primary key,actor uuid not null references auth.users(id),action text not null,record_key text not null,at timestamptz not null default now(),details jsonb not null);
alter table public.hc_acc_accounts enable row level security;alter table public.hc_acc_periods enable row level security;alter table public.hc_acc_journals enable row level security;alter table public.hc_acc_lines enable row level security;alter table public.hc_acc_audit enable row level security;
revoke all on public.hc_acc_accounts,public.hc_acc_periods,public.hc_acc_journals,public.hc_acc_lines,public.hc_acc_audit from public,anon,authenticated;
revoke all on sequence public.hc_acc_lines_id_seq,public.hc_acc_audit_id_seq from public,anon,authenticated;
create function public.hc_acc_setup(p_kind text,p_data jsonb) returns void language plpgsql security definer set search_path=pg_catalog,public as $$
declare c text; s date; e date;
begin
if not public.hc_esm_allowed('accounting','write') then raise exception 'Accounting writer required';end if;
if p_data is null or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>2000 then raise exception 'Invalid setup';end if;
c:=trim(p_data->>'code');
if p_kind='account' then
insert into public.hc_acc_accounts(code,name,kind,created_by) values(c,trim(p_data->>'name'),p_data->>'kind',auth.uid());
elsif p_kind='period' then
s:=(p_data->>'starts')::date;e:=(p_data->>'ends')::date;
-- Serialize period creation to prevent overlapping ranges under concurrency.
perform pg_advisory_xact_lock(748216901);
if s is null or e is null or exists(select 1 from public.hc_acc_periods where starts<=e and ends>=s) then raise exception 'Invalid or overlapping fiscal period';end if;
insert into public.hc_acc_periods(code,starts,ends) values(c,s,e);
elsif p_kind='close' then
if not public.hc_esm_allowed('accounting','review') then raise exception 'Accounting reviewer required';end if;
perform 1 from public.hc_acc_periods where code=c and not closed for update;
if not found then raise exception 'Open period required';end if;
if exists(select 1 from public.hc_acc_journals where period=c and status='draft') then raise exception 'Unposted journals remain';end if;
if length(trim(coalesce(p_data->>'note','')))<20 then raise exception 'Closing evidence required';end if;
update public.hc_acc_periods set closed=true where code=c;
else raise exception 'Unknown setup operation';end if;
insert into public.hc_acc_audit(actor,action,record_key,details) values(auth.uid(),p_kind,c,p_data);
end $$;
create function public.hc_acc_journal_create(p_header jsonb,p_lines jsonb) returns uuid language plpgsql security definer set search_path=pg_catalog,public as $$
declare jid uuid; per public.hc_acc_periods; l jsonb; idx integer:=0; d numeric; c numeric; ds numeric:=0; cs numeric:=0; dd date;
begin
if not public.hc_esm_allowed('accounting','write') then raise exception 'Accounting writer required';end if;
if p_header is null or jsonb_typeof(p_header)<>'object' or p_lines is null or jsonb_typeof(p_lines)<>'array' or octet_length(p_header::text)>4000 or octet_length(p_lines::text)>60000 then raise exception 'Invalid journal';end if;
if jsonb_array_length(p_lines) not between 2 and 100 then raise exception 'Journal requires 2 to 100 lines';end if;
select * into per from public.hc_acc_periods where code=p_header->>'period' for update;
dd:=(p_header->>'day')::date;
if per.code is null or per.closed or dd is null or dd<per.starts or dd>per.ends then raise exception 'Journal date must belong to an open period';end if;
insert into public.hc_acc_journals(code,day,period,description,reference,author) values(trim(p_header->>'code'),dd,per.code,trim(p_header->>'description'),coalesce(p_header->>'reference',''),auth.uid()) returning id into jid;
for l in select * from jsonb_array_elements(p_lines) loop
idx:=idx+1;
if jsonb_typeof(l)<>'object' or coalesce(l->>'debit','') !~ '^[0-9]{1,16}$' or coalesce(l->>'credit','') !~ '^[0-9]{1,16}$' then raise exception 'Whole non-negative IDR amounts required';end if;
d:=(l->>'debit')::numeric;c:=(l->>'credit')::numeric;ds:=ds+d;cs:=cs+c;
if nullif(l->>'tax_kind','') is not null and (coalesce(l->>'tax_base','') !~ '^[0-9]{1,16}$' or coalesce(l->>'tax_amount','') !~ '^[0-9]{1,16}$' or coalesce(l->>'tax_rate','') !~ '^[0-9]{1,3}(\.[0-9]{1,4})?$') then raise exception 'Invalid tax metadata';end if;
insert into public.hc_acc_lines(journal_id,position,account,memo,debit,credit,tax_kind,tax_base,tax_rate,tax_amount) values(jid,idx,l->>'account',coalesce(l->>'memo',''),d,c,nullif(l->>'tax_kind',''),case when nullif(l->>'tax_kind','') is not null then (l->>'tax_base')::numeric end,case when nullif(l->>'tax_kind','') is not null then (l->>'tax_rate')::numeric end,case when nullif(l->>'tax_kind','') is not null then (l->>'tax_amount')::numeric end);
end loop;
if ds<>cs or ds<=0 or ds>1000000000000000 then raise exception 'Journal debit and credit must balance and be positive';end if;
insert into public.hc_acc_audit(actor,action,record_key,details) values(auth.uid(),'journal-created',jid::text,jsonb_build_object('header',p_header,'lines',p_lines));return jid;
end $$;
create function public.hc_acc_post(p_id uuid,p_note text) returns void language plpgsql security definer set search_path=pg_catalog,public as $$
declare j public.hc_acc_journals; per public.hc_acc_periods; ds numeric; cs numeric;
begin
if not public.hc_esm_allowed('accounting','review') then raise exception 'Explicit accounting reviewer required';end if;
-- Same period->journal lock order as creation and closing.
select * into j from public.hc_acc_journals where id=p_id;
select * into per from public.hc_acc_periods where code=j.period for update;
select * into j from public.hc_acc_journals where id=p_id for update;
if j.id is null or j.status<>'draft' or j.author=auth.uid() or per.closed or length(trim(coalesce(p_note,''))) not between 20 and 1500 then raise exception 'Independent reviewer, open period, draft and evidence required';end if;
select sum(debit),sum(credit) into ds,cs from public.hc_acc_lines where journal_id=j.id;
if ds is null or ds<>cs or ds<=0 then raise exception 'Unbalanced journal';end if;
update public.hc_acc_journals set status='posted',posted_by=auth.uid(),posted_at=now(),review_note=trim(p_note) where id=j.id;
insert into public.hc_acc_audit(actor,action,record_key,details) values(auth.uid(),'journal-posted',j.id::text,jsonb_build_object('note',trim(p_note),'debit',ds,'credit',cs));
end $$;
create function public.hc_acc_home() returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$ begin
if not public.hc_esm_allowed('accounting','read') then raise exception 'Accounting reader required';end if;
return jsonb_build_object('accounts',(select coalesce(jsonb_agg(to_jsonb(a) order by code),'[]'::jsonb) from public.hc_acc_accounts a),'periods',(select coalesce(jsonb_agg(to_jsonb(p) order by starts desc),'[]'::jsonb) from public.hc_acc_periods p),'journals',(select coalesce(jsonb_agg(to_jsonb(j) order by day desc,code),'[]'::jsonb) from (select * from public.hc_acc_journals order by day desc,code limit 200) j),'currency','IDR','scope','single-company','tax_filing',false,'bank_payment',false);end $$;
create function public.hc_acc_report(p_from date,p_to date,p_account text default '') returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$
declare opening numeric; result jsonb;
begin
if not public.hc_esm_allowed('accounting','read') then raise exception 'Accounting reader required';end if;
if p_from is null or p_to is null or p_to<p_from or p_to-p_from>366 or p_account is null then raise exception 'Report range: up to 367 days';end if;
if p_account<>'' and not exists(select 1 from public.hc_acc_accounts where code=p_account) then raise exception 'Account not found';end if;
if (select count(*) from public.hc_acc_lines l join public.hc_acc_journals j on j.id=l.journal_id where j.status='posted' and j.day between p_from and p_to and (p_account='' or l.account=p_account))>5000 then raise exception 'More than 5000 report lines; narrow date/account scope';end if;
select coalesce(sum(debit-credit),0) into opening from public.hc_acc_lines l join public.hc_acc_journals j on j.id=l.journal_id where j.status='posted' and j.day<p_from and (p_account='' or l.account=p_account);
select jsonb_build_object('opening',opening::text,'from',p_from,'to',p_to,'account',p_account,'lines',(select coalesce(jsonb_agg(jsonb_build_object('id',l.id,'journal',j.code,'day',j.day,'account',l.account,'memo',l.memo,'debit',l.debit::text,'credit',l.credit::text,'tax_kind',l.tax_kind,'tax_base',l.tax_base::text,'tax_rate',l.tax_rate::text,'tax_amount',l.tax_amount::text) order by j.day,j.created_at,j.id,l.position),'[]'::jsonb) from public.hc_acc_lines l join public.hc_acc_journals j on j.id=l.journal_id where j.status='posted' and j.day between p_from and p_to and (p_account='' or l.account=p_account)),'trial_balance',(select coalesce(jsonb_agg(to_jsonb(t) order by code),'[]'::jsonb) from (select a.code,a.name,a.kind,coalesce(sum(l.debit-l.credit) filter(where j.day<p_from),0)::text opening,coalesce(sum(l.debit) filter(where j.day between p_from and p_to),0)::text debit,coalesce(sum(l.credit) filter(where j.day between p_from and p_to),0)::text credit,coalesce(sum(l.debit-l.credit),0)::text closing from public.hc_acc_accounts a left join (public.hc_acc_lines l join public.hc_acc_journals j on j.id=l.journal_id and j.status='posted' and j.day<=p_to) on l.account=a.code group by a.code,a.name,a.kind) t),'tax_filing',false) into result;
return result;
end $$;
create function public.hc_acc_void(p_id uuid,p_note text) returns void language plpgsql security definer set search_path=pg_catalog,public as $$ declare j public.hc_acc_journals; begin
select * into j from public.hc_acc_journals where id=p_id for update;
if j.id is null or j.status<>'draft' or not(public.hc_esm_allowed('accounting','review') or (public.hc_esm_allowed('accounting','write') and j.author=auth.uid())) or length(trim(coalesce(p_note,''))) not between 20 and 1500 then raise exception 'Draft owner or accounting reviewer and cancellation evidence required';end if;
update public.hc_acc_journals set status='void' where id=p_id;
insert into public.hc_acc_audit(actor,action,record_key,details) values(auth.uid(),'journal-voided',p_id::text,jsonb_build_object('note',trim(p_note)));end $$;
revoke all on function public.hc_acc_void(uuid,text) from public,anon,authenticated;
grant execute on function public.hc_acc_void(uuid,text) to authenticated;
create function public.hc_acc_detail(p_id uuid) returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$ begin
if not public.hc_esm_allowed('accounting','read') then raise exception 'Accounting reader required';end if;
if not exists(select 1 from public.hc_acc_journals where id=p_id) then raise exception 'Journal not found';end if;
return jsonb_build_object('header',(select to_jsonb(j) from public.hc_acc_journals j where id=p_id),'lines',(select jsonb_agg(jsonb_build_object('account',account,'memo',memo,'debit',debit::text,'credit',credit::text,'tax_kind',tax_kind,'tax_base',tax_base::text,'tax_rate',tax_rate::text,'tax_amount',tax_amount::text) order by position) from public.hc_acc_lines where journal_id=p_id),'audit',(select coalesce(jsonb_agg(jsonb_build_object('actor',actor,'action',action,'at',at,'details',details) order by id),'[]'::jsonb) from public.hc_acc_audit where record_key=p_id::text));end $$;
revoke all on function public.hc_acc_detail(uuid) from public,anon,authenticated;
grant execute on function public.hc_acc_detail(uuid) to authenticated;
revoke all on function public.hc_acc_setup(text,jsonb),public.hc_acc_journal_create(jsonb,jsonb),public.hc_acc_post(uuid,text),public.hc_acc_home(),public.hc_acc_report(date,date,text) from public,anon,authenticated;
grant execute on function public.hc_acc_setup(text,jsonb),public.hc_acc_journal_create(jsonb,jsonb),public.hc_acc_post(uuid,text),public.hc_acc_home(),public.hc_acc_report(date,date,text) to authenticated;
commit;
