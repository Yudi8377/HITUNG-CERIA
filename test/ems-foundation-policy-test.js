"use strict";

const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const sql = fs.readFileSync(path.join(__dirname, "../supabase/ems-platform-foundation.sql"), "utf8");

assert.match(sql, /create table if not exists public\.platform_memberships/i,
  "platform roles have a distinct membership table");
assert.match(sql, /references auth\.users\(id\)/i,
  "platform memberships are tied to authenticated users");
assert.match(sql, /role\s+text not null check \(role in \([\s\S]*'platform_superadmin'[\s\S]*'cms_editor'[\s\S]*'cms_publisher'/i,
  "platform roles explicitly separate superadmin, editor and publisher");
assert.match(sql, /alter table public\.cms_site_drafts enable row level security/i,
  "CMS drafts require RLS");
assert.match(sql, /alter table public\.cms_site_releases enable row level security/i,
  "CMS releases require RLS");
assert.match(sql, /revoke all on table public\.cms_site_drafts, public\.cms_site_releases from public, anon, authenticated/i,
  "CMS tables are not directly granted to anonymous or authenticated clients");
assert.doesNotMatch(sql, /\bgrant\b[^;]*\bto\s+[^;]*\banon\b/i,
  "the EMS/CMS migration must not grant anonymous access");
assert.match(sql, /create or replace function public\.cms_publish_public_site_home\(\)/i,
  "publishing happens through a dedicated server-side RPC");
assert.match(sql, /private\.cms_valid_public_site_payload\(v_payload\)/i,
  "only validated allowlisted content can be published");
assert.match(sql, /create or replace function public\.cms_export_public_site_home\(\)/i,
  "trusted internal tooling has a distinct export RPC");
assert.match(sql, /revoke all on function public\.cms_export_public_site_home\(\) from public, anon, authenticated;\s*grant execute on function public\.cms_export_public_site_home\(\) to authenticated;/i,
  "the export RPC is not public and is executable only by authenticated callers before role checks");
assert.match(sql, /platform_audit_log/i,
  "CMS publish/export operations have a database audit target");

console.log("ems-foundation-policy-test: distinct internal roles, RLS, non-public CMS and guarded publish/export pass");
