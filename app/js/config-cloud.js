/* ============================================================
   config-cloud.js — diisi otomatis saat deploy (scripts/deploy.js)
   Kosongkan bila aplikasi hanya dipakai offline.
   Aman dipublikasikan: hanya URL project + anon public key.
   ============================================================ */
window.HC_CLOUD_CONFIG = {
  url: "",            // contoh: https://zwnmvxxeslgebocqkwwv.supabase.co
  key: "",            // anon public key (bukan service_role!)
  anonTelemetry: true
};
