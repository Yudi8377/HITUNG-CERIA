-- ============================================================================
-- HITUNG CERIA — Fondasi peran platform, audit, dan CMS publik satu arah
--
-- File ini belum diterapkan ke project Supabase. Tinjau, uji di staging, lalu
-- jalankan sebagai migration terpisah setelah schema.sql. Jangan tempel ke situs
-- atau aplikasi publik. Tidak ada kebijakan/grant anon untuk tabel EMS/CMS.
--
-- Prasyarat: Supabase Auth dan tabel public.schools/teachers dari schema.sql.
-- Akun platform harus dibuat oleh operator tepercaya; pengguna tidak dapat
-- menaikkan peran sendiri melalui API.
-- ============================================================================

begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Keanggotaan platform berbeda dari peran guru/sekolah.
-- Provisioning keanggotaan hanya melalui operator tepercaya (bukan browser).
-- ---------------------------------------------------------------------------
create table if not exists public.platform_memberships (
  user_id    uuid not null references auth.users(id) on delete cascade,
  role       text not null check (role in (
               'platform_superadmin', 'cms_editor', 'cms_publisher',
               'finance', 'support', 'platform_auditor'
             )),
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null,
  primary key (user_id, role)
);

alter table public.platform_memberships enable row level security;
revoke all on table public.platform_memberships from public, anon, authenticated;
comment on table public.platform_memberships is
  'Peran internal platform; terpisah dari public.teachers.role dan hanya dikelola operator tepercaya.';

create or replace function public.platform_has_role(p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
as $$
  select exists (
    select 1
    from public.platform_memberships as membership
    where membership.user_id = auth.uid()
      and membership.role = any (p_roles)
  );
$$;
revoke all on function public.platform_has_role(text[]) from public, anon, authenticated;
grant execute on function public.platform_has_role(text[]) to authenticated;

-- Log append-only untuk aktivitas internal. Tidak menyimpan isi data anak.
create table if not exists public.platform_audit_log (
  id            uuid primary key default gen_random_uuid(),
  actor_id      uuid references auth.users(id) on delete set null,
  action        text not null,
  resource_type text not null,
  resource_id   text,
  metadata      jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at    timestamptz not null default now()
);

alter table public.platform_audit_log enable row level security;
revoke all on table public.platform_audit_log from public, anon, authenticated;
grant select on table public.platform_audit_log to authenticated;
drop policy if exists p_platform_audit_read on public.platform_audit_log;
create policy p_platform_audit_read on public.platform_audit_log
  for select to authenticated
  using (public.platform_has_role(array['platform_superadmin', 'platform_auditor']::text[]));
comment on table public.platform_audit_log is
  'Jejak audit append-only; klien tidak mendapat hak insert/update/delete.';

-- ---------------------------------------------------------------------------
-- CMS: editor hanya menyimpan draf; publisher menerbitkan snapshot baru.
-- Export hanya untuk pemanggil internal terautentikasi, bukan untuk browser situs.
-- ---------------------------------------------------------------------------
create table if not exists public.cms_site_drafts (
  slug       text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  payload    jsonb not null check (
               jsonb_typeof(payload) = 'object'
               and octet_length(payload::text) <= 65536
             ),
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cms_site_releases (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  version      integer not null check (version > 0),
  payload      jsonb not null check (
                 jsonb_typeof(payload) = 'object'
                 and octet_length(payload::text) <= 65536
               ),
  published_by uuid references auth.users(id) on delete set null,
  published_at timestamptz not null default now(),
  unique (slug, version)
);

alter table public.cms_site_drafts enable row level security;
alter table public.cms_site_releases enable row level security;
revoke all on table public.cms_site_drafts, public.cms_site_releases from public, anon, authenticated;

-- Kolom identitas/waktu dikelola trigger, bukan nilai yang dikirim browser.
grant select on table public.cms_site_drafts to authenticated;
grant insert (slug, payload) on table public.cms_site_drafts to authenticated;
grant update (payload) on table public.cms_site_drafts to authenticated;
grant select on table public.cms_site_releases to authenticated;

drop policy if exists p_cms_drafts_read on public.cms_site_drafts;
create policy p_cms_drafts_read on public.cms_site_drafts
  for select to authenticated
  using (public.platform_has_role(array[
    'platform_superadmin', 'cms_editor', 'cms_publisher', 'platform_auditor'
  ]::text[]));

drop policy if exists p_cms_drafts_insert on public.cms_site_drafts;
create policy p_cms_drafts_insert on public.cms_site_drafts
  for insert to authenticated
  with check (public.platform_has_role(array[
    'platform_superadmin', 'cms_editor'
  ]::text[]));

drop policy if exists p_cms_drafts_update on public.cms_site_drafts;
create policy p_cms_drafts_update on public.cms_site_drafts
  for update to authenticated
  using (public.platform_has_role(array[
    'platform_superadmin', 'cms_editor'
  ]::text[]))
  with check (public.platform_has_role(array[
    'platform_superadmin', 'cms_editor'
  ]::text[]));

drop policy if exists p_cms_releases_read on public.cms_site_releases;
create policy p_cms_releases_read on public.cms_site_releases
  for select to authenticated
  using (public.platform_has_role(array[
    'platform_superadmin', 'cms_editor', 'cms_publisher', 'platform_auditor'
  ]::text[]));

create or replace function private.cms_stamp_draft()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := auth.uid();
    new.created_at := pg_catalog.clock_timestamp();
  else
    new.created_by := old.created_by;
    new.created_at := old.created_at;
  end if;
  new.updated_by := auth.uid();
  new.updated_at := pg_catalog.clock_timestamp();
  return new;
end;
$$;
revoke all on function private.cms_stamp_draft() from public, anon, authenticated;
drop trigger if exists trg_cms_stamp_draft on public.cms_site_drafts;
create trigger trg_cms_stamp_draft
  before insert or update on public.cms_site_drafts
  for each row execute function private.cms_stamp_draft();

-- Hanya field yang dirender situs publik yang dapat diterbitkan. HTML selalu
-- ditulis sebagai teks oleh scripts/build-public-site.js, bukan sebagai markup.
create or replace function private.cms_valid_public_site_payload(p_payload jsonb)
returns boolean
language plpgsql
immutable
set search_path = pg_catalog
as $$
declare
  v_action jsonb;
  v_features jsonb;
  v_links jsonb;
  v_item jsonb;
  v_href text;
begin
  if jsonb_typeof(p_payload) is distinct from 'object' then return false; end if;
  if exists (
    select 1 from jsonb_object_keys(p_payload) as fields(field_name)
    where field_name not in ('schemaVersion', 'brand', 'headline', 'intro', 'primaryAction', 'features', 'footerLinks')
  ) then return false; end if;
  if jsonb_typeof(p_payload->'schemaVersion') is distinct from 'number'
     or p_payload->'schemaVersion' <> '1'::jsonb then return false; end if;
  if jsonb_typeof(p_payload->'brand') is distinct from 'string'
     or char_length(btrim(p_payload->>'brand')) not between 1 and 80 then return false; end if;
  if jsonb_typeof(p_payload->'headline') is distinct from 'string'
     or char_length(btrim(p_payload->>'headline')) not between 1 and 140 then return false; end if;
  if jsonb_typeof(p_payload->'intro') is distinct from 'string'
     or char_length(btrim(p_payload->>'intro')) not between 1 and 500 then return false; end if;

  v_action := p_payload->'primaryAction';
  if jsonb_typeof(v_action) is distinct from 'object' then return false; end if;
  if exists (
    select 1 from jsonb_object_keys(v_action) as fields(field_name)
    where field_name not in ('label', 'href')
  ) then return false; end if;
  if jsonb_typeof(v_action->'label') is distinct from 'string'
     or char_length(btrim(v_action->>'label')) not between 1 and 80 then return false; end if;
  if jsonb_typeof(v_action->'href') is distinct from 'string'
     or char_length(btrim(v_action->>'href')) not between 1 and 500 then return false; end if;
  v_href := btrim(v_action->>'href');
  if not (
    v_href ~* '^https://[a-z0-9.-]+(:[0-9]+)?([/?#][^[:space:]]*)?$'
    or (
      v_href ~ '^[A-Za-z0-9._/?#=&%-]+$'
      and v_href !~ '^/'
      and v_href !~ '^[A-Za-z][A-Za-z0-9+.-]*:'
      and v_href !~ '(^|/)\.\.(/|$)'
    )
  ) then return false; end if;

  v_features := p_payload->'features';
  if jsonb_typeof(v_features) is distinct from 'array'
     or jsonb_array_length(v_features) not between 1 and 8 then return false; end if;
  for v_item in select value from jsonb_array_elements(v_features) as entry(value) loop
    if jsonb_typeof(v_item) is distinct from 'object' then return false; end if;
    if exists (
      select 1 from jsonb_object_keys(v_item) as fields(field_name)
      where field_name not in ('title', 'description')
    ) then return false; end if;
    if jsonb_typeof(v_item->'title') is distinct from 'string'
       or char_length(btrim(v_item->>'title')) not between 1 and 100 then return false; end if;
    if jsonb_typeof(v_item->'description') is distinct from 'string'
       or char_length(btrim(v_item->>'description')) not between 1 and 320 then return false; end if;
  end loop;

  v_links := p_payload->'footerLinks';
  if jsonb_typeof(v_links) is distinct from 'array'
     or jsonb_array_length(v_links) > 8 then return false; end if;
  for v_item in select value from jsonb_array_elements(v_links) as entry(value) loop
    if jsonb_typeof(v_item) is distinct from 'object' then return false; end if;
    if exists (
      select 1 from jsonb_object_keys(v_item) as fields(field_name)
      where field_name not in ('label', 'href')
    ) then return false; end if;
    if jsonb_typeof(v_item->'label') is distinct from 'string'
       or char_length(btrim(v_item->>'label')) not between 1 and 60 then return false; end if;
    if jsonb_typeof(v_item->'href') is distinct from 'string'
       or char_length(btrim(v_item->>'href')) not between 1 and 500 then return false; end if;
    v_href := btrim(v_item->>'href');
    if not (
      v_href ~* '^https://[a-z0-9.-]+(:[0-9]+)?([/?#][^[:space:]]*)?$'
      or (
        v_href ~ '^[A-Za-z0-9._/?#=&%-]+$'
        and v_href !~ '^/'
        and v_href !~ '^[A-Za-z][A-Za-z0-9+.-]*:'
        and v_href !~ '(^|/)\.\.(/|$)'
      )
    ) then return false; end if;
  end loop;

  return true;
exception when others then
  -- Malformed JSON shapes must fail closed, never publish on validation errors.
  return false;
end;
$$;
revoke all on function private.cms_valid_public_site_payload(jsonb) from public, anon, authenticated;

create or replace function public.cms_publish_public_site_home()
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  v_payload jsonb;
  v_version integer;
  v_release_id uuid;
  v_published_at timestamptz := pg_catalog.clock_timestamp();
begin
  if not public.platform_has_role(array['platform_superadmin', 'cms_publisher']::text[]) then
    raise exception 'CMS publisher role required' using errcode = '42501';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('hitung_ceria_public_site_home', 0)
  );

  select payload into v_payload
  from public.cms_site_drafts
  where slug = 'home'
  for update;
  if not found then
    raise exception 'Home page draft not found' using errcode = 'P0002';
  end if;
  if not private.cms_valid_public_site_payload(v_payload) then
    raise exception 'Draft does not match the public-site allowlist' using errcode = '22023';
  end if;

  select coalesce(max(version), 0) + 1 into v_version
  from public.cms_site_releases
  where slug = 'home';

  insert into public.cms_site_releases (slug, version, payload, published_by, published_at)
  values ('home', v_version, v_payload, auth.uid(), v_published_at)
  returning id into v_release_id;

  insert into public.platform_audit_log (actor_id, action, resource_type, resource_id, metadata)
  values (
    auth.uid(), 'cms.publish', 'public_site_page', 'home',
    jsonb_build_object('release_id', v_release_id, 'version', v_version)
  );

  return jsonb_build_object(
    'ok', true,
    'slug', 'home',
    'version', v_version,
    'release_id', v_release_id,
    'published_at', v_published_at
  );
end;
$$;
revoke all on function public.cms_publish_public_site_home() from public, anon, authenticated;
grant execute on function public.cms_publish_public_site_home() to authenticated;

-- Untuk pipeline tepercaya yang mengekspor artefak statis. Situs umum tidak
-- memanggil RPC ini; hanya publisher/superadmin dapat membaca payload terakhir.
create or replace function public.cms_export_public_site_home()
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  v_payload jsonb;
begin
  if not public.platform_has_role(array['platform_superadmin', 'cms_publisher']::text[]) then
    raise exception 'CMS publisher role required' using errcode = '42501';
  end if;

  select payload into v_payload
  from public.cms_site_releases
  where slug = 'home'
  order by version desc
  limit 1;
  if v_payload is null then
    raise exception 'No published public-site content exists' using errcode = 'P0002';
  end if;

  insert into public.platform_audit_log (actor_id, action, resource_type, resource_id, metadata)
  values (auth.uid(), 'cms.export', 'public_site_page', 'home', '{}'::jsonb);
  return v_payload;
end;
$$;
revoke all on function public.cms_export_public_site_home() from public, anon, authenticated;
grant execute on function public.cms_export_public_site_home() to authenticated;

comment on function public.cms_export_public_site_home() is
  'Internal-only export RPC; it is not a public-site API and requires a CMS publisher or platform superadmin JWT.';
comment on table public.cms_site_releases is
  'Immutable approved CMS snapshots. No anon grants; public website consumes a generated static artifact only.';

commit;

-- Provisioning pattern (execute only as a trusted database operator):
-- insert into public.platform_memberships (user_id, role, created_by)
-- values ('<AUTH-USER-UUID>', 'platform_superadmin', '<OPERATOR-UUID>');
--
-- CMS flow: authenticated editor upserts the `home` row in cms_site_drafts;
-- a publisher invokes cms_publish_public_site_home(); a trusted internal
-- release pipeline invokes cms_export_public_site_home(), validates the JSON
-- using scripts/build-public-site.js, and publishes only the generated static
-- artifact. Never expose the RPC or a service_role key to the public website.
