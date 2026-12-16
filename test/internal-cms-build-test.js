"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const assert = require("node:assert/strict");
const { buildInternalCms, readConfig } = require("../scripts/build-internal-cms");

const output = fs.mkdtempSync(path.join(os.tmpdir(), "hitung-ceria-cms-test-"));
const env = {
  CMS_SUPABASE_URL:"https://test-project.supabase.co/",
  CMS_SUPABASE_ANON_KEY:"sb_publishable_test_key"
};
try{
  const built = buildInternalCms({ env, outputDir:output });
  assert.equal(built, output, "CMS output path is returned");
  assert.ok(fs.existsSync(path.join(output, "index.html")), "internal CMS page is built");
  assert.ok(fs.existsSync(path.join(output, "cms.js")), "CMS runtime is built separately");
  assert.ok(fs.existsSync(path.join(output, "starter-content.json")), "CMS includes the public content starter contract");
  assert.equal(fs.existsSync(path.join(output, "README.md")), false, "internal deployment output contains only runtime files");
  const config = fs.readFileSync(path.join(output, "config.js"), "utf8");
  assert.match(config, /test-project\.supabase\.co/, "project config is generated for the internal build");
  assert.match(config, /sb_publishable_test_key/, "only a publishable key is passed to the build output");
  assert.doesNotMatch(config, /service_role|sb_secret_/i, "generated config contains no service-role secret");
  assert.match(fs.readFileSync(path.join(output, "index.html"), "utf8"), /connect-src 'self' https:\/\/\*\.supabase\.co/,
    "CMS origin allows only its own origin and Supabase API connections");
  assert.throws(() => readConfig({
    CMS_SUPABASE_URL:"http://test-project.supabase.co",
    CMS_SUPABASE_ANON_KEY:"public-key"
  }), /HTTPS/, "remote CMS config must use TLS");
  assert.throws(() => readConfig({
    CMS_SUPABASE_URL:"https://example.invalid",
    CMS_SUPABASE_ANON_KEY:"public-key"
  }), /domain project Supabase/, "CMS build is pinned to Supabase project hosts");
  assert.throws(() => readConfig({
    CMS_SUPABASE_URL:"https://test-project.supabase.co",
    CMS_SUPABASE_ANON_KEY:"sb_secret_do_not_use"
  }), /service_role\/sb_secret/, "service keys are rejected at build time");
  assert.throws(() => buildInternalCms({ env, outputDir:path.join(__dirname, "..") }), /hanya boleh internal-cms-dist/,
    "build cannot overwrite the repository source tree");
  console.log("internal-cms-build-test: separate authenticated output, safe config, TLS and source-tree guards pass");
}finally{
  fs.rmSync(output, { recursive:true, force:true });
}
