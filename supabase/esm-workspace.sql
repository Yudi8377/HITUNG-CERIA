-- ESM document workflow, not a payroll engine, inventory ledger or general ledger.
-- Requires school-trials.sql for explicit developer operator identities.
begin;
create table public.hc_esm_schema(module text primary key,definition jsonb not null);
create table public.hc_esm_roles(user_id uuid references auth.users(id),module text references public.hc_esm_schema(module),permission text check(permission in ('read','write','review')),primary key(user_id,module,permission));
create table public.hc_esm_documents(id uuid primary key default gen_random_uuid(),module text not null references public.hc_esm_schema(module),payload jsonb not null,code text generated always as (lower(trim(payload->>'code'))) stored,status text not null default 'draft' check(status in ('draft','submitted','returned','approved','archived')),revision integer not null default 1,author uuid not null references auth.users(id),created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create unique index hc_esm_document_code on public.hc_esm_documents(module,code) where code is not null and code<>'';
create table public.hc_esm_audit(id bigint generated always as identity primary key,document_id uuid not null references public.hc_esm_documents(id),module text not null references public.hc_esm_schema(module),actor uuid not null references auth.users(id),action text not null,note text not null default '',revision integer not null,at timestamptz not null default now(),before_state jsonb,after_state jsonb);
alter table public.hc_esm_schema enable row level security;
alter table public.hc_esm_roles enable row level security;
alter table public.hc_esm_documents enable row level security;
alter table public.hc_esm_audit enable row level security;
revoke all on public.hc_esm_schema,public.hc_esm_roles,public.hc_esm_documents,public.hc_esm_audit from public,anon,authenticated;
revoke all on sequence public.hc_esm_audit_id_seq from public,anon,authenticated;
create function public.hc_esm_allowed(p_module text,p_action text) returns boolean language sql stable security definer set search_path=pg_catalog,public as $$
 select auth.uid() is not null and p_action in ('read','write','review') and exists(select 1 from public.hc_esm_schema where module=p_module) and ((p_action in ('read','write') and exists(select 1 from public.hc_trial_operators where user_id=auth.uid())) or exists(select 1 from public.hc_esm_roles where user_id=auth.uid() and module=p_module and (permission=p_action or p_action='read')))
$$;
create function public.hc_esm_validate(p_module text,p_values jsonb,p_complete boolean) returns void language plpgsql security definer set search_path=pg_catalog,public as $$
declare spec jsonb; field jsonb; k text; v text; n numeric; first_date date; second_date date;
begin
 select definition into spec from public.hc_esm_schema where module=p_module;
 if spec is null or p_values is null or jsonb_typeof(p_values)<>'object' or octet_length(p_values::text)>64000 then raise exception 'Invalid document';end if;
 for k in select jsonb_object_keys(p_values) loop if not exists(select 1 from jsonb_array_elements(spec->'fields') f where f->>'key'=k) or jsonb_typeof(p_values->k)<>'string' then raise exception 'Unknown field or non-text value: %',k;end if;end loop;
 for field in select * from jsonb_array_elements(spec->'fields') loop
 k:=field->>'key';v:=trim(coalesce(p_values->>k,''));
 if v='' then if p_complete and coalesce((field->>'required')::boolean,false) then raise exception 'Required field: %',k;end if;continue;end if;
 if length(v)>(case when field->>'type' in ('number','money') then 100 else coalesce((field->>'max')::integer,case when field->>'type'='textarea' then 1500 else 200 end) end) then raise exception 'Field too long: %',k;end if;
 if p_complete and field->>'type'='textarea' and length(v)<coalesce((field->>'min')::integer,0) then raise exception 'Insufficient detail: %',k;end if;
 if field->>'type' in ('number','money') then
 if v !~ '^[0-9]+(\.[0-9]+)?$' then raise exception 'Invalid number: %',k;end if;n:=v::numeric;
 if n<coalesce((field->>'min')::numeric,0) or n>coalesce((field->>'max')::numeric,1000000000000) or field->>'type'='money' and trunc(n)<>n then raise exception 'Number out of range: %',k;end if;
 elsif field->>'type'='select' then if not(field->'options' ? v) then raise exception 'Invalid option: %',k;end if;
 elsif field->>'type'='date' then if v !~ '^\d{4}-\d{2}-\d{2}$' or to_char(v::date,'YYYY-MM-DD')<>v then raise exception 'Invalid date: %',k;end if;
 elsif field->>'type'='month' then if v !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Invalid month: %',k;end if;
 elsif field->>'type'='url' then if position('@' in v)>0 or v !~ '^https://[^/@[:space:]]+([/:?#][^[:space:]]*)?$' then raise exception 'HTTPS URL required: %',k;end if;
 end if;
 end loop;
 if coalesce(p_values->>'start','')<>'' then first_date:=(p_values->>'start')::date;foreach k in array array['end','due'] loop if coalesce(p_values->>k,'')<>'' and (p_values->>k)::date<first_date then raise exception 'Invalid date sequence';end if;end loop;end if;
 if p_module='accounting' then
 if coalesce(p_values->>'debit','')<>'' and coalesce(p_values->>'credit','')<>'' and (p_values->>'debit')::numeric<>(p_values->>'credit')::numeric then raise exception 'Debit and credit must balance';end if;
 if coalesce(p_values->>'debitAccount','')<>'' and p_values->>'debitAccount'=p_values->>'creditAccount' then raise exception 'Different accounts required';end if;
 if p_complete and coalesce(nullif(p_values->>'debit',''),'0')::numeric<=0 then raise exception 'Positive amount required';end if;
 end if;
 if p_module='hr' and coalesce(nullif(p_values->>'deduction',''),'0')::numeric>coalesce(nullif(p_values->>'base',''),'0')::numeric+coalesce(nullif(p_values->>'allowance',''),'0')::numeric then raise exception 'Deduction exceeds gross proposal';end if;
 if p_module='catalog' and coalesce(p_values->>'version','')<>'' and p_values->>'version' !~ '^\d{1,4}\.\d{1,4}\.\d{1,4}$' then raise exception 'Invalid version';end if;
end $$;
create function public.hc_esm_home() returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$
declare result jsonb;
begin
 if auth.uid() is null then raise exception 'Login required';end if;
 select coalesce(jsonb_agg(jsonb_build_object('module',s.module,'definition',s.definition,'can_write',public.hc_esm_allowed(s.module,'write'),'can_review',public.hc_esm_allowed(s.module,'review'),'total',(select count(*) from public.hc_esm_documents d where d.module=s.module),'submitted',(select count(*) from public.hc_esm_documents d where d.module=s.module and status='submitted')) order by s.module),'[]'::jsonb) into result from public.hc_esm_schema s where public.hc_esm_allowed(s.module,'read');
 return jsonb_build_object('modules',result,'user_id',auth.uid(),'commercial_ready',false,'ledger_posting',false,'payroll_payment',false,'inventory_posting',false);
end $$;
create function public.hc_esm_list(p_module text,p_search text default '',p_status text default '') returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$
begin
 if not public.hc_esm_allowed(p_module,'read') then raise exception 'Module access denied';end if;
 if p_search is null or length(p_search)>120 or p_status is null or p_status not in ('','draft','submitted','returned','approved','archived') then raise exception 'Invalid filter';end if;
 return (select coalesce(jsonb_agg(to_jsonb(d) order by d.updated_at desc),'[]'::jsonb) from (select * from public.hc_esm_documents where module=p_module and (p_status='' or status=p_status) and (p_search='' or concat_ws(' ',payload->>'code',payload->>'title',payload->>'entity',payload->>'owner') ilike '%'||p_search||'%') order by updated_at desc,id limit 200) d);
end $$;
create function public.hc_esm_save(p_module text,p_values jsonb,p_id uuid default null,p_revision integer default 0) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare old public.hc_esm_documents; fresh public.hc_esm_documents;
begin
 if not public.hc_esm_allowed(p_module,'write') then raise exception 'Writer required';end if;
 perform public.hc_esm_validate(p_module,p_values,false);
 if p_id is null then
 if p_revision is distinct from 0 then raise exception 'Invalid initial revision';end if;
 insert into public.hc_esm_documents(module,payload,author) values(p_module,p_values,auth.uid()) returning * into fresh;
 else
 select * into old from public.hc_esm_documents where id=p_id for update;
 if old.id is null or old.module<>p_module or old.author<>auth.uid() or old.revision is distinct from p_revision or old.status not in ('draft','returned') then raise exception 'Document locked, stale or not owned';end if;
 update public.hc_esm_documents set payload=p_values,revision=revision+1,updated_at=now() where id=p_id returning * into fresh;
 end if;
 insert into public.hc_esm_audit(document_id,module,actor,action,revision,before_state,after_state) values(fresh.id,p_module,auth.uid(),'saved',fresh.revision,case when old.id is null then null else to_jsonb(old) end,to_jsonb(fresh));
 return to_jsonb(fresh);
end $$;
create function public.hc_esm_change(p_id uuid,p_revision integer,p_action text,p_note text default '') returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare old public.hc_esm_documents; fresh public.hc_esm_documents; next_status text;
begin
 select * into old from public.hc_esm_documents where id=p_id for update;
 if old.id is null or old.revision is distinct from p_revision then raise exception 'Stale or missing document';end if;
 if p_note is null or length(p_note)>1500 then raise exception 'Invalid note';end if;
 if p_action='submit' then
 if not public.hc_esm_allowed(old.module,'write') or old.author<>auth.uid() or old.status not in ('draft','returned') then raise exception 'Author required';end if;
 perform public.hc_esm_validate(old.module,old.payload,true);next_status:='submitted';
 elsif p_action in ('approve','return') then
 if not public.hc_esm_allowed(old.module,'review') or old.author=auth.uid() or old.status<>'submitted' or length(trim(p_note))<20 then raise exception 'Independent reviewer and evidence note required';end if;
 next_status:=case when p_action='approve' then 'approved' else 'returned' end;
 elsif p_action='archive' then
 if not public.hc_esm_allowed(old.module,'write') or old.author<>auth.uid() or old.status not in ('draft','returned','approved') then raise exception 'Cannot archive document';end if;next_status:='archived';
 else raise exception 'Invalid action';end if;
 update public.hc_esm_documents set status=next_status,revision=revision+1,updated_at=now() where id=p_id returning * into fresh;
 insert into public.hc_esm_audit(document_id,module,actor,action,note,revision,before_state,after_state) values(old.id,old.module,auth.uid(),p_action,trim(p_note),fresh.revision,to_jsonb(old),to_jsonb(fresh));
 return to_jsonb(fresh);
end $$;
create function public.hc_esm_history(p_id uuid) returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$
declare area text;
begin
 select module into area from public.hc_esm_documents where id=p_id;
 if area is null or not public.hc_esm_allowed(area,'read') then raise exception 'Access denied';end if;
 return (select coalesce(jsonb_agg(jsonb_build_object('actor',actor,'action',action,'note',note,'revision',revision,'at',at) order by id),'[]'::jsonb) from public.hc_esm_audit where document_id=p_id);
end $$;
revoke all on function public.hc_esm_allowed(text,text),public.hc_esm_validate(text,jsonb,boolean),public.hc_esm_home(),public.hc_esm_list(text,text,text),public.hc_esm_save(text,jsonb,uuid,integer),public.hc_esm_change(uuid,integer,text,text),public.hc_esm_history(uuid) from public,anon,authenticated;
grant execute on function public.hc_esm_home(),public.hc_esm_list(text,text,text),public.hc_esm_save(text,jsonb,uuid,integer),public.hc_esm_change(uuid,integer,text,text),public.hc_esm_history(uuid) to authenticated;

with shared as (select '[{"key":"code","type":"text","required":true,"max":60},{"key":"title","type":"text","required":true,"max":160},{"key":"entity","type":"text","required":true,"max":160},{"key":"owner","type":"text","required":true,"max":100},{"key":"department","type":"select","required":true,"options":["Direksi","Operasional","Produk & Kurikulum","Sales","Keuangan","SDM"]},{"key":"date","type":"date","required":true},{"key":"priority","type":"select","required":true,"options":["Normal","Tinggi","Mendesak"]},{"key":"costCenter","type":"text","required":false,"max":80}]'::jsonb c, '[{"key":"currency","type":"select","required":true,"options":["IDR"]},{"key":"budget","type":"money","required":false},{"key":"reference","type":"text","required":false,"max":120},{"key":"reason","type":"textarea","required":true,"min":20,"max":1500},{"key":"risks","type":"textarea","required":false,"max":1500},{"key":"documentUrl","type":"url","required":false,"max":500},{"key":"documentNote","type":"textarea","required":false,"max":1500}]'::jsonb t), areas(module,title,fields) as (values ('overview','Ringkasan · Rencana Manajemen','[{"key":"period","type":"month","required":true},{"key":"objective","type":"textarea","required":true,"min":20,"max":1000},{"key":"indicator","type":"text","required":true,"max":200},{"key":"baseline","type":"number","required":false,"min":0,"max":1000000000000},{"key":"target","type":"number","required":true,"min":0,"max":1000000000000},{"key":"actual","type":"number","required":false,"min":0,"max":1000000000000},{"key":"dependency","type":"textarea","required":false},{"key":"nextReview","type":"date","required":true}]'::jsonb),('erp','ERP · Implementasi & Operasional','[{"key":"workType","type":"select","required":true,"options":["Implementasi sekolah","Pengadaan","Produksi materi","Pemeliharaan","Dukungan layanan"]},{"key":"school","type":"text","required":false,"max":80},{"key":"vendor","type":"text","required":false,"max":120},{"key":"start","type":"date","required":true},{"key":"due","type":"date","required":true},{"key":"quantity","type":"number","required":true,"min":1,"max":1000000},{"key":"unit","type":"text","required":true,"max":40},{"key":"deliverable","type":"textarea","required":true,"min":20,"max":1500},{"key":"sla","type":"textarea","required":false},{"key":"dependencies","type":"textarea","required":false}]'::jsonb),('crm','CRM · Akun & Peluang Sekolah','[{"key":"school","type":"text","required":true,"max":160},{"key":"segment","type":"select","required":true,"options":["PAUD","TK","Yayasan","Dinas / Mitra","Lainnya"]},{"key":"leadSource","type":"select","required":true,"options":["Referensi","Website","Acara","Outbound","Mitra"]},{"key":"territory","type":"text","required":true,"max":120},{"key":"contactRole","type":"text","required":true,"max":100},{"key":"stage","type":"select","required":true,"options":["Prospek","Kualifikasi","Demo","Proposal","Negosiasi","Menang","Tidak lanjut"]},{"key":"probability","type":"number","required":true,"min":0,"max":100},{"key":"expectedClose","type":"date","required":false},{"key":"needs","type":"textarea","required":true,"min":20,"max":1500},{"key":"nextAction","type":"textarea","required":true,"min":10,"max":1000},{"key":"nextContact","type":"date","required":true},{"key":"lossReason","type":"textarea","required":false}]'::jsonb),('accounting','Accounting · Permohonan Dokumen Keuangan','[{"key":"documentType","type":"select","required":true,"options":["Permohonan invoice","Permohonan pembayaran","Memo jurnal","Nota kredit","Rekonsiliasi"]},{"key":"counterparty","type":"text","required":true,"max":160},{"key":"invoiceDate","type":"date","required":true},{"key":"due","type":"date","required":true},{"key":"debitAccount","type":"text","required":true,"max":80},{"key":"creditAccount","type":"text","required":true,"max":80},{"key":"debit","type":"money","required":true},{"key":"credit","type":"money","required":true},{"key":"taxNote","type":"textarea","required":false},{"key":"paymentTerm","type":"text","required":true,"max":160},{"key":"reconciliation","type":"textarea","required":false}]'::jsonb),('hr','HRD & Payroll · Permohonan Kepegawaian','[{"key":"employeeCode","type":"text","required":true,"max":60},{"key":"job","type":"text","required":true,"max":100},{"key":"employment","type":"select","required":true,"options":["Tetap","Kontrak","Paruh waktu","Konsultan"]},{"key":"start","type":"date","required":true},{"key":"end","type":"date","required":false},{"key":"period","type":"month","required":true},{"key":"base","type":"money","required":true},{"key":"allowance","type":"money","required":true},{"key":"deduction","type":"money","required":true},{"key":"workDays","type":"number","required":true,"min":0,"max":31},{"key":"benefitNote","type":"textarea","required":false},{"key":"employmentNote","type":"textarea","required":false}]'::jsonb),('catalog','Modul & Submodul · Spesifikasi Produk','[{"key":"moduleId","type":"text","required":true,"max":80},{"key":"parent","type":"text","required":false,"max":80},{"key":"version","type":"text","required":true,"max":30},{"key":"age","type":"text","required":true,"max":200},{"key":"curriculum","type":"text","required":true,"max":200},{"key":"objective","type":"textarea","required":true,"min":20,"max":1500},{"key":"theme","type":"textarea","required":true,"min":10,"max":1000},{"key":"languages","type":"text","required":true,"max":160},{"key":"dependencies","type":"textarea","required":false},{"key":"safety","type":"textarea","required":true,"min":20,"max":1500},{"key":"license","type":"textarea","required":true,"min":10,"max":1000},{"key":"acceptance","type":"textarea","required":true,"min":20,"max":1500}]'::jsonb),('schools','Sekolah · Onboarding & Konfigurasi Tenant','[{"key":"school","type":"text","required":true,"max":160},{"key":"schoolCode","type":"text","required":true,"max":60},{"key":"registry","type":"text","required":false,"max":100},{"key":"foundation","type":"text","required":false,"max":160},{"key":"region","type":"text","required":true,"max":160},{"key":"address","type":"textarea","required":true,"min":10,"max":500},{"key":"contactRole","type":"text","required":true,"max":100},{"key":"seats","type":"number","required":true,"min":1,"max":100000},{"key":"start","type":"date","required":true},{"key":"end","type":"date","required":true},{"key":"curriculum","type":"text","required":true,"max":200},{"key":"package","type":"textarea","required":true,"min":10,"max":1500},{"key":"customization","type":"textarea","required":false},{"key":"privacy","type":"textarea","required":true,"min":20,"max":1500}]'::jsonb),('sales','Sales · Penugasan & Kebijakan Komisi','[{"key":"salesCode","type":"text","required":true,"max":60},{"key":"salesName","type":"text","required":true,"max":120},{"key":"territory","type":"text","required":true,"max":160},{"key":"manager","type":"text","required":true,"max":100},{"key":"start","type":"date","required":true},{"key":"end","type":"date","required":true},{"key":"target","type":"money","required":true},{"key":"rate","type":"number","required":true,"min":0,"max":100},{"key":"basis","type":"select","required":true,"options":["Kas masuk terverifikasi","Pendapatan neto terverifikasi"]},{"key":"exclusions","type":"textarea","required":true,"min":10,"max":1000},{"key":"clawback","type":"textarea","required":true,"min":10,"max":1000},{"key":"paymentTerm","type":"textarea","required":true,"min":10,"max":1000}]'::jsonb),('inventory','Inventory · Dokumen Mutasi','[{"key":"sku","type":"text","required":true,"max":80},{"key":"itemName","type":"text","required":true,"max":160},{"key":"warehouse","type":"text","required":true,"max":120},{"key":"movement","type":"select","required":true,"options":["Penerimaan","Pengeluaran","Penyesuaian"]},{"key":"quantity","type":"number","required":true,"min":0.001,"max":1000000},{"key":"unit","type":"text","required":true,"max":40},{"key":"unitCost","type":"money","required":true},{"key":"reference","type":"text","required":true,"max":120},{"key":"inspection","type":"textarea","required":true,"min":20,"max":1500}]'::jsonb)) insert into public.hc_esm_schema select module,jsonb_build_object('title',title,'fields',(select jsonb_agg(f order by ord) from (select distinct on (f->>'key') f,ord from jsonb_array_elements(c||fields||t) with ordinality e(f,ord) order by f->>'key',ord) dedup)) from areas cross join shared;
commit;
