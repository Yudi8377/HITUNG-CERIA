"use strict";

(() => {
  const cfg = window.HC_CMS_CONFIG || {};
  const $ = id => document.getElementById(id);
  const ui = {
    configNotice:$("configNotice"), loginPanel:$("loginPanel"), loginForm:$("loginForm"),
    loginButton:$("loginButton"), loginMessage:$("loginMessage"), password:$("password"),
    workspace:$("workspace"), identity:$("identity"), roleBadge:$("roleBadge"),
    contentJson:$("contentJson"), workspaceMessage:$("workspaceMessage"),
    reloadButton:$("reloadButton"), saveButton:$("saveButton"), publishButton:$("publishButton"),
    exportButton:$("exportButton"), logoutButton:$("logoutButton"), releaseStatus:$("releaseStatus")
  };
  let session = null;
  let draftExists = false;
  let canEdit = false;
  let canPublish = false;
  let busy = false;

  function normalizedConfig(){
    try{
      const url = new URL(String(cfg.url || "").trim());
      const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname.toLowerCase());
      if ((url.protocol !== "https:" && !(url.protocol === "http:" && local))
          || url.username || url.password || url.search || url.hash) return null;
      const key = String(cfg.anonKey || "").trim();
      if (!key || /[\r\n]/.test(key) || isSecretKey(key)) return null;
      return { url:url.href.replace(/\/+$/, ""), key };
    }catch(_error){ return null; }
  }

  function isSecretKey(value){
    const key = String(value || "").trim();
    if (/^sb_secret_/i.test(key)) return true;
    const parts = key.split(".");
    if (parts.length !== 3) return false;
    try{
      const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      return JSON.parse(atob(payload)).role === "service_role";
    }catch(_error){ return false; }
  }

  const project = normalizedConfig();
  function message(target, value, type){
    target.textContent = value || "";
    target.className = "message" + (type ? ` ${type}` : "");
  }
  function reportError(error){
    const value = error && error.message ? error.message : "Terjadi kesalahan. Coba lagi.";
    message(ui.workspace.hidden ? ui.loginMessage : ui.workspaceMessage, value, "error");
  }

  async function readResponse(response){
    const raw = await response.text();
    let body = null;
    try{ body = raw ? JSON.parse(raw) : null; }catch(_error){ body = raw; }
    if (!response.ok){
      if (response.status === 401){ endSession(); }
      const detail = body && (body.message || body.error_description || body.msg || body.error);
      throw new Error(detail || `Permintaan ditolak (HTTP ${response.status}).`);
    }
    return body;
  }

  async function signIn(email, password){
    const response = await fetch(project.url + "/auth/v1/token?grant_type=password", {
      method:"POST",
      headers:{ apikey:project.key, "Content-Type":"application/json" },
      body:JSON.stringify({ email, password }),
      credentials:"omit",
      redirect:"error",
      cache:"no-store"
    });
    const data = await readResponse(response);
    if (!data || typeof data.access_token !== "string" || !data.access_token) throw new Error("Sesi login tidak diterima.");
    const expiresIn = Number(data.expires_in || 3600);
    if (!Number.isFinite(expiresIn) || expiresIn <= 0) throw new Error("Masa sesi dari Auth tidak valid.");
    session = { token:data.access_token, expiresAt:Date.now() + expiresIn * 1000 };
    return data.user || null;
  }

  async function api(path, options){
    if (!session || session.expiresAt <= Date.now() + 15000){
      endSession();
      throw new Error("Sesi berakhir. Silakan masuk kembali.");
    }
    const opts = options || {};
    const headers = Object.assign({
      apikey:project.key,
      Authorization:"Bearer " + session.token,
      "Content-Type":"application/json"
    }, opts.headers || {});
    const response = await fetch(project.url + path, Object.assign({}, opts, {
      headers,
      credentials:"omit",
      redirect:"error",
      cache:"no-store"
    }));
    return readResponse(response);
  }

  async function hasAnyRole(roles){
    const value = await api("/rest/v1/rpc/platform_has_role", {
      method:"POST",
      body:JSON.stringify({ p_roles:roles })
    });
    return value === true;
  }

  function validateContent(value){
    const allowed = ["schemaVersion", "brand", "headline", "intro", "primaryAction", "features", "footerLinks"];
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Konten harus berupa objek JSON.");
    if (Object.keys(value).some(key => !allowed.includes(key))) throw new Error("Konten memiliki field yang tidak diizinkan.");
    const str = (item, label, max) => {
      if (typeof item !== "string" || !item.trim() || item.length > max) throw new Error(`${label}: isi 1–${max} karakter.`);
    };
    const href = (item, label) => {
      str(item, label, 500);
      const relative = /^[a-z0-9._/?#=&%-]+$/i.test(item)
        && !item.startsWith("/")
        && !item.includes("..")
        && !/^[a-z][a-z0-9+.-]*:/i.test(item);
      const external = /^https:\/\/[a-z0-9.-]+(?::\d+)?(?:[/?#][^\s]*)?$/i.test(item);
      if (!relative && !external) throw new Error(`${label}: gunakan tautan relatif aman atau HTTPS.`);
    };
    if (value.schemaVersion !== 1) throw new Error("schemaVersion harus 1.");
    str(value.brand, "brand", 80); str(value.headline, "headline", 140); str(value.intro, "intro", 500);
    if (!value.primaryAction || typeof value.primaryAction !== "object" || Array.isArray(value.primaryAction)
      || Object.keys(value.primaryAction).some(key => !["label", "href"].includes(key)))
      throw new Error("primaryAction hanya boleh memiliki label dan href.");
    str(value.primaryAction.label, "primaryAction.label", 80); href(value.primaryAction.href, "primaryAction.href");
    if (!Array.isArray(value.features) || value.features.length < 1 || value.features.length > 8)
      throw new Error("features harus berisi 1–8 bagian.");
    value.features.forEach((item, index) => {
      if (!item || typeof item !== "object" || Array.isArray(item)
        || Object.keys(item).some(key => !["title", "description"].includes(key)))
        throw new Error(`features[${index}] hanya boleh memiliki title dan description.`);
      str(item.title, `features[${index}].title`, 100);
      str(item.description, `features[${index}].description`, 320);
    });
    if (!Array.isArray(value.footerLinks) || value.footerLinks.length > 8)
      throw new Error("footerLinks maksimal berisi 8 tautan.");
    value.footerLinks.forEach((item, index) => {
      if (!item || typeof item !== "object" || Array.isArray(item)
        || Object.keys(item).some(key => !["label", "href"].includes(key)))
        throw new Error(`footerLinks[${index}] hanya boleh memiliki label dan href.`);
      str(item.label, `footerLinks[${index}].label`, 60);
      href(item.href, `footerLinks[${index}].href`);
    });
    return value;
  }

  function readEditor(){
    let value;
    try{ value = JSON.parse(ui.contentJson.value); }
    catch(error){ throw new Error(`JSON tidak valid: ${error.message}`); }
    return validateContent(value);
  }

  async function starterContent(){
    const response = await fetch("./starter-content.json", { credentials:"omit", cache:"no-store" });
    if (!response.ok) throw new Error("Konten awal tidak tersedia pada paket CMS.");
    return validateContent(await response.json());
  }

  async function loadDraft(){
    const rows = await api("/rest/v1/cms_site_drafts?slug=eq.home&select=payload,updated_at", { method:"GET" });
    if (Array.isArray(rows) && rows.length){
      draftExists = true;
      ui.contentJson.value = JSON.stringify(validateContent(rows[0].payload), null, 2);
      ui.releaseStatus.textContent = rows[0].updated_at
        ? `Draf terakhir disimpan ${new Date(rows[0].updated_at).toLocaleString("id-ID")}.`
        : "Draf dimuat.";
      return;
    }
    draftExists = false;
    ui.contentJson.value = JSON.stringify(await starterContent(), null, 2);
    ui.releaseStatus.textContent = "Belum ada draf CMS. Konten awal dimuat sebagai dasar.";
  }

  function setBusy(value){
    busy = value;
    for (const button of [ui.reloadButton, ui.saveButton, ui.publishButton, ui.exportButton, ui.logoutButton])
      button.disabled = value || (button === ui.saveButton && !canEdit)
        || (button === ui.publishButton && !canPublish)
        || (button === ui.exportButton && !canPublish);
  }

  async function runTask(task, success){
    if (busy) return;
    setBusy(true); message(ui.workspaceMessage, "Memproses…");
    try{
      await task();
      message(ui.workspaceMessage, success, "success");
    }catch(error){ reportError(error); }
    finally{ setBusy(false); }
  }

  function makePreview(value){
    const nodes = ["previewHeadline", "previewIntro", "previewAction", "previewFeatures"].map($);
    for (const node of nodes) while (node.firstChild) node.removeChild(node.firstChild);
    $("previewHeadline").textContent = value.headline;
    $("previewIntro").textContent = value.intro;
    $("previewAction").textContent = `${value.primaryAction.label} → ${value.primaryAction.href}`;
    value.features.forEach(item => {
      const card = document.createElement("div"); card.className = "preview-feature";
      const title = document.createElement("strong"); title.textContent = item.title;
      const description = document.createElement("span"); description.textContent = item.description;
      card.append(title, description); $("previewFeatures").append(card);
    });
  }

  async function openWorkspace(user){
    canEdit = await hasAnyRole(["platform_superadmin", "cms_editor"]);
    canPublish = await hasAnyRole(["platform_superadmin", "cms_publisher"]);
    if (!canEdit && !canPublish) throw new Error("Akun tidak memiliki peran CMS yang diizinkan.");
    ui.loginPanel.hidden = true;
    ui.workspace.hidden = false;
    ui.identity.textContent = user && user.email ? `Masuk sebagai ${user.email}` : "Sesi internal aktif";
    ui.roleBadge.textContent = canPublish ? (canEdit ? "Editor + publisher" : "Publisher") : "Editor";
    ui.contentJson.readOnly = !canEdit;
    ui.saveButton.hidden = !canEdit;
    ui.publishButton.hidden = !canPublish;
    ui.exportButton.hidden = !canPublish;
    await loadDraft();
    makePreview(readEditor());
    setBusy(false);
  }

  function endSession(){
    session = null; draftExists = false; canEdit = false; canPublish = false;
    ui.workspace.hidden = true;
    ui.loginPanel.hidden = false;
    ui.password.value = "";
    ui.contentJson.value = "";
    ui.identity.textContent = "";
    setBusy(false);
  }

  async function logout(){
    const active = session;
    endSession();
    if (!active || !project) return;
    try{
      await fetch(project.url + "/auth/v1/logout", {
        method:"POST",
        headers:{ apikey:project.key, Authorization:"Bearer " + active.token },
        credentials:"omit",
        redirect:"error",
        cache:"no-store"
      });
    }catch(_error){ /* access token stays only in memory and expires normally */ }
  }

  ui.loginForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (!project){ message(ui.loginMessage, "Build CMS tidak memiliki URL HTTPS dan anon/publishable key yang valid.", "error"); return; }
    ui.loginButton.disabled = true; message(ui.loginMessage, "Memverifikasi akun…");
    try{
      const user = await signIn($("email").value.trim(), ui.password.value);
      ui.password.value = "";
      await openWorkspace(user);
      message(ui.loginMessage, "");
    }catch(error){
      endSession();
      message(ui.loginMessage, error.message, "error");
    }finally{ ui.loginButton.disabled = false; }
  });

  ui.reloadButton.addEventListener("click", () => runTask(loadDraft, "Draf dimuat ulang."));
  ui.saveButton.addEventListener("click", () => runTask(async()=>{
    if (!canEdit) throw new Error("Peran editor diperlukan untuk menyimpan draf.");
    const payload = readEditor();
    let saved;
    if (draftExists){
      saved = await api("/rest/v1/cms_site_drafts?slug=eq.home", {
        method:"PATCH",
        headers:{ Prefer:"return=representation" },
        body:JSON.stringify({ payload })
      });
    } else {
      saved = await api("/rest/v1/cms_site_drafts", {
        method:"POST",
        headers:{ Prefer:"return=representation" },
        body:JSON.stringify([{ slug:"home", payload }])
      });
    }
    if (!Array.isArray(saved) || !saved.length) throw new Error("Draf tidak tersimpan; periksa role dan policy RLS.");
    draftExists = true;
    makePreview(payload);
    await loadDraft();
  }, "Draf tersimpan. Situs publik belum berubah."));

  ui.publishButton.addEventListener("click", () => runTask(async()=>{
    if (!canPublish) throw new Error("Peran publisher diperlukan.");
    const result = await api("/rest/v1/rpc/cms_publish_public_site_home", { method:"POST", body:"{}" });
    if (!result || result.ok !== true) throw new Error("Supabase tidak mengonfirmasi publikasi.");
    ui.releaseStatus.textContent = `Rilis v${result.version} tersimpan pada ${new Date(result.published_at).toLocaleString("id-ID")}.`;
  }, "Snapshot CMS diterbitkan. Unduh ekspor dan ajukan melalui PR untuk memperbarui situs statis."));

  ui.exportButton.addEventListener("click", () => runTask(async()=>{
    if (!canPublish) throw new Error("Peran publisher diperlukan.");
    const result = await api("/rest/v1/rpc/cms_export_public_site_home", { method:"POST", body:"{}" });
    const payload = validateContent(result);
    const blob = new Blob([JSON.stringify(payload, null, 2) + "\n"], { type:"application/json;charset=utf-8" });
    const href = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = href; link.download = "content.json"; link.click();
    URL.revokeObjectURL(href);
    makePreview(payload);
  }, "Ekspor terbit diunduh sebagai content.json. Situs publik belum berubah sampai PR diterima."));

  ui.contentJson.addEventListener("input", () => {
    try{ makePreview(readEditor()); message(ui.workspaceMessage, "Preview diperbarui."); }
    catch(error){ message(ui.workspaceMessage, error.message, "error"); }
  });
  ui.logoutButton.addEventListener("click", logout);

  if (!project){
    ui.configNotice.hidden = false;
    ui.configNotice.textContent = "Konfigurasi build tidak valid. Bangun panel internal dengan CMS_SUPABASE_URL dan CMS_SUPABASE_ANON_KEY. Jangan gunakan secret/service_role key.";
    ui.loginButton.disabled = true;
  }
})();
