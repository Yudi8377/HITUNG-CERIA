/* Language-first home screen and the ordered learning trail. */
(function (root) {
  "use strict";

  const LP = root.HCLearningLanguage;
  if (!LP || !root.document) return;

  const $ = id => root.document.getElementById(id);
  const ICONS = [
    "learn-numbers.png", "module-add.png", "module-subtract.png", "module-compare.png",
    "learn-letters.png", "learn-bear.png", "module-flashcards.png", "action-run.png",
    "module-writing.png", "module-story.png"
  ].map(file => `<img src="assets3d/${file}" alt="" width="42" height="38">`);
  const MATH_HREFS = [
    "matematika.html?lesson=angka",
    "matematika.html?lesson=tambah",
    "matematika.html?lesson=kurang",
    "matematika.html?lesson=banding"
  ];
  const WORD_HREFS = [
    "huruf.html",
    "literasi.html?activity=objects",
    "kosakata.html#benda",
    "kosakata.html#kerja",
    "literasi.html?activity=word",
    "literasi.html?activity=sentence"
  ];
  const META = ["0–10", "+", "−", ">  <", "A–Z", "11", "115", "47", "🔤", "💬"];
  let selected = "id";
  let ready = false;

  function setText(lang) {
    root.document.querySelectorAll("[data-lp]").forEach(element => {
      element.textContent = LP.text(lang, element.dataset.lp);
      element.lang = lang;
      element.dir = lang === "ar" ? "rtl" : "auto";
    });
  }

  function showScreen(which) {
    root.document.documentElement.dataset.homeView = which;
    ["language-step", "learning-step", "profile-step"].forEach(id => {
      const view = $(id);
      if (view) view.classList.toggle("hidden", id !== which);
    });
    const screen = $("scr-profiles");
    if (screen) screen.classList.remove("hidden");
    const hud = $("hud");
    if (hud) hud.classList.add("hidden");
    const shell = $("home-shell");
    if (shell) shell.dir = selected === "ar" ? "rtl" : "ltr";
    root.HCKabiGuide?.mount(selected,which);
  }

  function makeLanguageButtons() {
    const grid = $("lp-language-grid");
    if (!grid) return;
    grid.innerHTML = "";
    LP.LANGUAGES.forEach(item => {
      const button = root.document.createElement("button");
      button.type = "button";
      button.className = "language-card";
      button.dataset.lpLang = item.code;
      button.setAttribute("aria-label", item.native);
      button.innerHTML = `<span class="language-flag" aria-hidden="true">${item.flag}</span>` +
        `<span class="language-name" lang="${item.code}" dir="${item.rtl ? "rtl" : "auto"}">${item.name}</span>` +
        `<span class="language-check" aria-hidden="true">›</span>`;
      grid.appendChild(button);
    });
  }

  function makeStep(index, title, href, tone, icon, meta) {
    const link = root.document.createElement("a");
    link.className = `trail-card ${tone}`;
    link.href = href;
    link.dataset.lpRoute = "true";
    link.dataset.step = String(index + 1);
    link.innerHTML = `<span class="trail-card-top"><span class="trail-number">${String(index + 1).padStart(2, "0")}</span>` +
      `<span class="trail-icon">${icon}</span></span>` +
      `<strong>${title}</strong><small>${meta}</small><span class="trail-arrow" aria-hidden="true">›</span>`;
    return link;
  }

  function renderTrail(lang) {
    const names = LP.STEPS[lang] || LP.STEPS.id;
    const math = $("lp-math-steps");
    const words = $("lp-word-steps");
    if (!math || !words) return;
    math.innerHTML = "";
    words.innerHTML = "";
    names.math.forEach((name, index) => {
      math.appendChild(makeStep(index, name, MATH_HREFS[index], `trail-math tone-${index + 1}`,
        ICONS[index], META[index]));
    });
    names.words.forEach((name, index) => {
      const globalIndex = index + names.math.length;
      words.appendChild(makeStep(globalIndex, name, WORD_HREFS[index], `trail-literacy tone-${index + 5}`,
        ICONS[globalIndex], META[globalIndex]));
    });
  }

  function showLanguage() {
    selected=LP.current();
    setText(selected);
    showScreen("language-step");
    const grid = $("lp-language-grid");
    if (grid) {
      grid.querySelectorAll(".language-card").forEach(button => {
        button.classList.toggle("is-current", button.dataset.lpLang === selected);
      });
    }
    const heading = $("lp-language-title");
    if (heading) heading.lang = selected;
  }

  function showTrail(lang, save) {
    selected = LP.valid(lang) || "id";
    if (save !== false) LP.set(selected);
    root.App?.setNarrationLanguage?.(selected);
    setText(selected);
    renderTrail(selected);
    showScreen("learning-step");
    const meta = LP.language(selected);
    const flag = $("lp-current-flag");
    const label = $("lp-current-name");
    if (flag) flag.textContent = meta.flag;
    if (label) {
      label.textContent = meta.native;
      label.lang = selected;
      label.dir = meta.rtl ? "rtl" : "auto";
    }
    const stepTitle = $("lp-trail-title");
    if (stepTitle) stepTitle.lang = selected;
    root.document.documentElement.lang = selected;
  }

  function showProfiles() {
    selected=LP.current();
    setText(selected);
    showScreen("profile-step");
  }

  function launch(link) {
    root.HCKabiGuide?.stop(false);
    const url = new URL(link.href, root.location.href);
    url.searchParams.delete("lang");
    root.location.href = url.pathname + url.search + url.hash;
  }

  function start() {
    if (!$("scr-profiles") || ready) return;
    ready = true;
    makeLanguageButtons();
    let saved = null;
    try {
      saved = LP.valid(root.localStorage.getItem(LP.KEYS.selected));
    } catch (_) {}
    selected = saved || "id";
    if (saved) LP.set(saved);
    const screen = $("scr-profiles");
    root.document.querySelectorAll(".screen").forEach(element => element.classList.add("hidden"));
    if (screen) screen.classList.remove("hidden");
    const hud = $("hud");
    if (hud) hud.classList.add("hidden");
    if (saved) showTrail(saved, false);
    else showLanguage();
  }

  root.document.addEventListener("click", event => {
    const languageButton = event.target.closest("[data-lp-lang]");
    if (languageButton) {
      showTrail(languageButton.dataset.lpLang, true);
      root.HCKabiGuide?.play();
      return;
    }
    if (event.target.closest("#lp-change-language")) {
      showLanguage();
      return;
    }
    if (event.target.closest("#lp-profile-back")) {
      root.HCKabiGuide?.stop(false);
      showTrail(LP.current(), false);
      const heading=$("lp-trail-title");
      if(heading){heading.setAttribute("tabindex","-1");heading.focus({preventScroll:true});}
      return;
    }
    if (event.target.closest("#lp-open-profile")) {
      root.HCKabiGuide?.stop(false);
      if (root.App) { root.App.setNarrationLanguage?.(selected); root.App.openProfiles(); } else showProfiles();
      return;
    }
    if (event.target.closest("#lp-open-world")) {
      root.HCKabiGuide?.stop(false);
      if (root.App) { root.App.setNarrationLanguage?.(selected); root.App.openMap(); }
      return;
    }
    const route = event.target.closest("a[data-lp-route]");
    if (route) {
      event.preventDefault();
      launch(route);
    }
  });

  root.addEventListener("pageshow", event => {
    if (ready && event.persisted) showTrail(LP.current(), false);
  });
  root.HCLearningPath = Object.freeze({ start, showProfiles, showTrail, showLanguage, getLanguage: () => selected });
})(typeof window !== "undefined" ? window : globalThis);
