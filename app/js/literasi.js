(function () {
  "use strict";
  const LP = window.HCLearningLanguage;
  if (!LP) return;
  const $ = id => document.getElementById(id);
  const activities = ["objects", "word", "sentence"];
  const activityLabels = { objects: "objectsTitle", word: "wordTitle", sentence: "sentenceTitle" };
  const activityPrompts = { objects: "objectsPrompt", word: "wordPrompt", sentence: "sentencePrompt" };
  const NO_SPACE_LANGUAGES = new Set(["zh", "ja"]);
  const SENTENCES = Object.freeze({
    id: [
      { tokens: ["Kucing", "sedang", "tidur."], text: "Kucing sedang tidur." },
      { tokens: ["Burung", "terbang", "tinggi."], text: "Burung terbang tinggi." }
    ],
    en: [
      { tokens: ["The", "cat", "is", "sleeping."], text: "The cat is sleeping." },
      { tokens: ["A", "bird", "can", "fly."], text: "A bird can fly." }
    ],
    ar: [
      { tokens: ["القطة", "تنام."], text: "القطة تنام." },
      { tokens: ["الطائر", "يطير."], text: "الطائر يطير." }
    ],
    zh: [
      { tokens: ["小猫", "在", "睡觉。"], text: "小猫在睡觉。" },
      { tokens: ["小鸟", "会", "飞。"], text: "小鸟会飞。" }
    ],
    hi: [
      { tokens: ["बिल्ली", "सो", "रही", "है।"], text: "बिल्ली सो रही है।" },
      { tokens: ["चिड़िया", "उड़", "रही", "है।"], text: "चिड़िया उड़ रही है।" }
    ],
    es: [
      { tokens: ["El", "gato", "duerme."], text: "El gato duerme." },
      { tokens: ["El", "pájaro", "vuela."], text: "El pájaro vuela." }
    ],
    fr: [
      { tokens: ["Le", "chat", "dort."], text: "Le chat dort." },
      { tokens: ["L’oiseau", "vole."], text: "L’oiseau vole." }
    ],
    ja: [
      { tokens: ["猫", "が", "寝て", "います。"], text: "猫が寝ています。" },
      { tokens: ["鳥", "が", "飛び", "ます。"], text: "鳥が飛びます。" }
    ],
    ko: [
      { tokens: ["고양이가", "자고", "있어요."], text: "고양이가 자고 있어요." },
      { tokens: ["새가", "날아요."], text: "새가 날아요." }
    ],
    pt: [
      { tokens: ["O", "gato", "está", "dormindo."], text: "O gato está dormindo." },
      { tokens: ["O", "pássaro", "voa."], text: "O pássaro voa." }
    ],
    ru: [
      { tokens: ["Кошка", "спит."], text: "Кошка спит." },
      { tokens: ["Птица", "летит."], text: "Птица летит." }
    ]
  });

  let lang = LP.current();
  let activity = "objects";
  let objectOrder = [];
  let objectIndex = 0;
  let wordEntry = null;
  let wordParts = [];
  let wordSlots = [];
  let sentenceIndex = 0;
  let sentenceParts = [];
  let sentenceSlots = [];
  let activitySolved = false;
  let activeAudio = null;
  let audioRequest = 0;

  function shuffle(list) {
    const output = list.slice();
    for (let i = output.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [output[i], output[j]] = [output[j], output[i]];
    }
    return output;
  }
  function label(key) { return LP.text(lang, key); }
  function readSentence() {
    const list = SENTENCES[lang] || SENTENCES.id;
    return list[sentenceIndex % list.length];
  }
  function setUrl() {
    const url = new URL(window.location.href);
    url.searchParams.set("activity", activity);
    url.searchParams.delete("lang");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }
  function renderLanguageSelect() {
    const select = $("literacy-language");
    select.innerHTML = LP.LANGUAGES.map(item =>
      `<option value="${item.code}">${item.flag} ${item.native}</option>`
    ).join("");
    select.value = lang;
    select.setAttribute("aria-label", label("choose"));
    const meta = LP.language(lang);
    $("literacy-language-badge").textContent = `${meta.flag} ${meta.native}`;
    $("literacy-language-badge").lang = lang;
    $("literacy-language-badge").dir = meta.rtl ? "rtl" : "auto";
  }
  function setCopy() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.body.dir = lang === "ar" ? "rtl" : "ltr";
    document.querySelectorAll("[data-lp]").forEach(element => {
      element.textContent = LP.text(lang, element.dataset.lp);
    });
    $("literacy-kicker").textContent = LP.text(lang, "phaseWords");
    $("literacy-kicker-small").textContent = LP.text(lang, "phaseWords");
    $("literacy-prompt").textContent = label(activityPrompts[activity]);
    $("literacy-prompt").lang = lang;
    $("literacy-prompt").dir = lang === "ar" ? "rtl" : "auto";
    $("literacy-title").textContent = label(activityLabels[activity]);
    $("literacy-title").lang = lang;
    $("literacy-subtitle").textContent = label(activityPrompts[activity]);
    $("literacy-subtitle").lang = lang;
    $("literacy-footer-tip").textContent = label(activityPrompts[activity]);
    $("object-next").textContent = label("next");
    $("word-clear").textContent = label("clear");
    $("word-check").textContent = label("check");
    $("sentence-clear").textContent = label("clear");
    $("sentence-check").textContent = label("check");
    $("object-listen").setAttribute("aria-label", label("listen"));
    $("word-listen").setAttribute("aria-label", label("listen"));
    $("sentence-example-label").textContent = label("example") + ":";
  }
  function renderTabs() {
    const nav = $("literacy-tabs");
    nav.innerHTML = "";
    activities.forEach(key => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "lesson-tab" + (activity === key ? " active" : "");
      button.dataset.activity = key;
      button.textContent = label(activityLabels[key]);
      button.setAttribute("aria-current", activity === key ? "step" : "false");
      nav.appendChild(button);
    });
  }
  function setActivity(next) {
    stopAudio();
    activity = activities.includes(next) ? next : "objects";
    $("object-activity").classList.toggle("hidden", activity !== "objects");
    $("word-activity").classList.toggle("hidden", activity !== "word");
    $("sentence-activity").classList.toggle("hidden", activity !== "sentence");
    $("literacy-feedback").textContent = "";
    activitySolved = false;
    setCopy();
    renderTabs();
    if (activity === "objects") renderObject();
    else if (activity === "word") newWord();
    else newSentence(true);
    setUrl();
  }
  function artworkFor(entry) {
    const row = HC_KOSAKATA.find(item => item[0] === entry.k);
    return LP.artwork(entry.k, "benda", row && row[5]);
  }
  function renderArtwork(id, entry) {
    const target = $(id);
    const source = artworkFor(entry);
    target.innerHTML = "";
    target.textContent = "";
    if (source) {
      const image = document.createElement("img");
      image.src = source;
      image.alt = "";
      image.className = "learning-object-art";
      target.appendChild(image);
    } else target.textContent = emojiFor(entry);
  }
  function emojiFor(entry) {
    const row = Array.isArray(HC_KOSAKATA) ? HC_KOSAKATA.find(item => item[0] === entry.k) : null;
    return row && row[4] ? row[4] : (entry.emoji || "🧸");
  }
  function renderObject() {
    if (!objectOrder.length) objectOrder = shuffle(HC_KOSAKATA_11.map((_, index) => index));
    const index = objectOrder[objectIndex % objectOrder.length];
    const entry = HC_KOSAKATA_11[index];
    const source = entry && entry.kata && (entry.kata[lang] || entry.kata.id);
    if (!entry || !source) return;
    renderArtwork("object-emoji", entry);
    $("object-word").textContent = source[0];
    $("object-word").lang = lang;
    $("object-word").dir = lang === "ar" ? "rtl" : "auto";
    $("object-copy").dir = lang === "ar" ? "rtl" : "auto";
    $("object-pronunciation").textContent = source[1] || " ";
    const base = HC_KOSAKATA.find(row => row[0] === entry.k);
    const meaning = base ? base[3] : entry.k;
    $("object-meaning").textContent = lang === "id" ? "" : `${label("wordHint")}: ${meaning}`;
    $("object-meaning").parentElement.classList.toggle("hidden", lang === "id");
    $("object-counter").textContent = `${LP.number((objectIndex % objectOrder.length) + 1, lang)} / ${LP.number(objectOrder.length, lang)}`;
    $("literacy-progress").textContent = `${LP.number((objectIndex % objectOrder.length) + 1, lang)} / ${LP.number(objectOrder.length, lang)}`;
  }
  function stopAudio() {
    audioRequest++;
    if (activeAudio) { activeAudio.pause(); activeAudio = null; }
    HCKosakataAudio.stop?.(window); if (window.speechSynthesis) window.speechSynthesis.cancel(); if(window.HCOfflineSpeech)window.HCOfflineSpeech.stop();
  }
  function playWordAudio(entry, word) {
    stopAudio();
    const request = audioRequest;
    const spokenLanguage = lang;
    const isCurrent = () => request === audioRequest && lang === spokenLanguage;
    const key = entry && entry.k;
    const src = key && HCKosakataAudio.source(spokenLanguage, key, "benda");
    let fellBack = false;
    const fallback = () => {
      if (fellBack || !isCurrent()) return;
      fellBack = true;
      const unavailable=()=>{if(isCurrent())$("literacy-feedback").textContent=LP.unavailableText(spokenLanguage);};
      if(HCKosakataAudio.speak(spokenLanguage,word,window,unavailable,isCurrent)===false)unavailable();
    };
    if (!src) { fallback(); return; }
    const audio = activeAudio = new Audio(src);
    audio.onerror = fallback;
    const play = audio.play();
    if (play && typeof play.catch === "function") play.catch(fallback);
  }
  window.addEventListener("pagehide", stopAudio);
  function newObject() {
    stopAudio();
    objectIndex = (objectIndex + 1) % Math.max(1, objectOrder.length);
    renderObject();
  }
  function goodFeedback(kind) {
    $("literacy-feedback").textContent = label(kind === "word" ? "wordCorrect" : "sentenceCorrect");
    $("literacy-feedback").style.color = "#23946e";
    activitySolved = true;
    if (kind === "word") {
      $("word-check").classList.add("hidden");
      $("word-clear").classList.add("hidden");
      $("word-next").classList.remove("hidden");
    } else {
      $("sentence-check").classList.add("hidden");
      $("sentence-clear").classList.add("hidden");
      $("sentence-next").classList.remove("hidden");
      const sentence = readSentence();
      $("sentence-answer").textContent = sentence.text;
      $("sentence-answer").lang = lang;
      $("sentence-answer").dir = lang === "ar" ? "rtl" : "auto";
      $("sentence-answer").classList.remove("hidden");
    }
  }
  function tryFeedback() {
    $("literacy-feedback").textContent = label("retry");
    $("literacy-feedback").style.color = "#c64b40";
  }
  function targetWord(entry) {
    const source = entry.kata[lang] || entry.kata.id;
    return String(source && source[0] || "").normalize("NFC");
  }
  function chooseWord() {
    const candidates = HC_KOSAKATA_11.filter(entry => {
      const word = targetWord(entry);
      return word && !/\s/.test(word) && LP.graphemes(word, lang).length >= 2 && LP.graphemes(word, lang).length <= 8;
    });
    if (!candidates.length) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
  function newWord() {
    wordEntry = chooseWord();
    if (!wordEntry) return;
    const word = targetWord(wordEntry);
    const chars = LP.graphemes(word, lang);
    wordParts = shuffle(chars.map((char, index) => ({ id: index, char })));
    if (wordParts.map(part => part.char).join("") === word && wordParts.length > 1)
      wordParts.push(wordParts.shift());
    wordSlots = new Array(chars.length).fill(null);
    activitySolved = false;
    renderArtwork("word-emoji", wordEntry);
    const base = HC_KOSAKATA.find(row => row[0] === wordEntry.k);
    $("word-meaning").textContent = base ? `${label("wordHint")}: ${base[3]}` : wordEntry.k;
    $("word-meaning").dir = "auto";
    $("word-meaning").lang = "id";
    $("literacy-progress").textContent = "🔤";
    $("literacy-feedback").textContent = "";
    $("word-check").classList.remove("hidden");
    $("word-clear").classList.remove("hidden");
    $("word-next").classList.add("hidden");
    renderWordBuilder();
  }
  function renderWordBuilder() {
    const slots = $("word-slots");
    const tiles = $("word-tiles");
    slots.innerHTML = "";
    tiles.innerHTML = "";
    slots.dir = lang === "ar" ? "rtl" : "ltr";
    tiles.dir = lang === "ar" ? "rtl" : "ltr";
    wordSlots.forEach((partId, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "word-slot" + (partId !== null ? " filled" : "");
      button.dataset.slot = String(index);
      button.textContent = partId === null ? "" : wordParts.find(part => part.id === partId).char;
      button.lang = lang;
      button.dir = lang === "ar" ? "rtl" : "auto";
      button.setAttribute("aria-label", `${LP.number(index + 1, lang)} ${button.textContent}`);
      slots.appendChild(button);
    });
    wordParts.forEach(part => {
      const used = wordSlots.includes(part.id);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "word-tile";
      button.dataset.tile = String(part.id);
      button.textContent = part.char;
      button.lang = lang;
      button.dir = lang === "ar" ? "rtl" : "auto";
      button.disabled = used || activitySolved;
      tiles.appendChild(button);
    });
    $("word-check").disabled = wordSlots.some(part => part === null) || activitySolved;
  }
  function putWordTile(id) {
    if (activitySolved || wordSlots.includes(id)) return;
    const slot = wordSlots.indexOf(null);
    if (slot < 0) return;
    wordSlots[slot] = id;
    $("literacy-feedback").textContent = "";
    renderWordBuilder();
  }
  function removeWordTile(index) {
    if (activitySolved) return;
    wordSlots[index] = null;
    renderWordBuilder();
  }
  function resetWord() {
    wordSlots = new Array(wordParts.length).fill(null);
    $("literacy-feedback").textContent = "";
    renderWordBuilder();
  }
  function checkWord() {
    if (wordSlots.some(part => part === null)) return;
    const answer = wordSlots.map(id => wordParts.find(part => part.id === id).char).join("").normalize("NFC");
    if (answer === targetWord(wordEntry)) goodFeedback("word");
    else tryFeedback();
    renderWordBuilder();
  }
  function sentenceJoin(tokens) { return NO_SPACE_LANGUAGES.has(lang) ? tokens.join("") : tokens.join(" "); }
  function newSentence(keepCurrent) {
    if (!keepCurrent) sentenceIndex++;
    const sentence = readSentence();
    sentenceParts = shuffle(sentence.tokens.map((text, index) => ({ id: index, text })));
    if (sentenceJoin(sentenceParts.map(part => part.text)) === sentence.text && sentenceParts.length > 1)
      sentenceParts.push(sentenceParts.shift());
    sentenceSlots = new Array(sentence.tokens.length).fill(null);
    activitySolved = false;
    $("sentence-example-label").textContent = label("example") + ":";
    $("sentence-answer").textContent = "";
    $("sentence-answer").classList.add("hidden");
    $("sentence-check").classList.remove("hidden");
    $("sentence-clear").classList.remove("hidden");
    $("sentence-next").classList.add("hidden");
    $("literacy-progress").textContent = "💬";
    $("literacy-feedback").textContent = "";
    renderSentenceBuilder();
  }
  function renderSentenceBuilder() {
    const slots = $("sentence-slots");
    const tiles = $("sentence-tiles");
    slots.innerHTML = "";
    tiles.innerHTML = "";
    slots.dir = lang === "ar" ? "rtl" : "ltr";
    tiles.dir = lang === "ar" ? "rtl" : "ltr";
    sentenceSlots.forEach((partId, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "sentence-slot" + (partId !== null ? " filled" : "");
      button.dataset.slot = String(index);
      button.textContent = partId === null ? "···" : sentenceParts.find(part => part.id === partId).text;
      button.lang = lang;
      button.dir = lang === "ar" ? "rtl" : "auto";
      button.setAttribute("aria-label", `${LP.number(index + 1, lang)} ${button.textContent}`);
      slots.appendChild(button);
    });
    sentenceParts.forEach(part => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "sentence-tile";
      button.dataset.tile = String(part.id);
      button.textContent = part.text;
      button.lang = lang;
      button.dir = lang === "ar" ? "rtl" : "auto";
      button.disabled = sentenceSlots.includes(part.id) || activitySolved;
      tiles.appendChild(button);
    });
    $("sentence-check").disabled = sentenceSlots.some(part => part === null) || activitySolved;
  }
  function putSentenceTile(id) {
    if (activitySolved || sentenceSlots.includes(id)) return;
    const slot = sentenceSlots.indexOf(null);
    if (slot < 0) return;
    sentenceSlots[slot] = id;
    $("literacy-feedback").textContent = "";
    renderSentenceBuilder();
  }
  function removeSentenceTile(index) {
    if (activitySolved) return;
    sentenceSlots[index] = null;
    renderSentenceBuilder();
  }
  function resetSentence() {
    sentenceSlots = new Array(sentenceParts.length).fill(null);
    $("literacy-feedback").textContent = "";
    renderSentenceBuilder();
  }
  function checkSentence() {
    if (sentenceSlots.some(part => part === null)) return;
    const built = sentenceSlots.map(id => sentenceParts.find(part => part.id === id).text);
    if (sentenceJoin(built) === readSentence().text) goodFeedback("sentence");
    else tryFeedback();
    renderSentenceBuilder();
  }
  function selectLanguage(code) {
    if (!LP.valid(code)) return;
    stopAudio();
    lang = code;
    objectOrder = [];
    objectIndex = 0;
    setCopy();
    renderLanguageSelect();
    renderTabs();
    if (activity === "objects") renderObject();
    else if (activity === "word") newWord();
    else newSentence(true);
    setUrl();
  }
  $("literacy-language").addEventListener("change", event => selectLanguage(event.target.value));
  $("literacy-tabs").addEventListener("click", event => {
    const button = event.target.closest("[data-activity]");
    if (button) setActivity(button.dataset.activity);
  });
  $("object-next").addEventListener("click", newObject);
  $("object-listen").addEventListener("click", () => {
    const entry = HC_KOSAKATA_11[objectOrder[objectIndex % objectOrder.length]];
    const source = entry && entry.kata[lang];
    if (entry && source) playWordAudio(entry, source[0]);
  });
  $("word-tiles").addEventListener("click", event => {
    const tile = event.target.closest("[data-tile]");
    if (tile) putWordTile(Number(tile.dataset.tile));
  });
  $("word-slots").addEventListener("click", event => {
    const slot = event.target.closest("[data-slot]");
    if (slot) removeWordTile(Number(slot.dataset.slot));
  });
  $("word-clear").addEventListener("click", resetWord);
  $("word-check").addEventListener("click", checkWord);
  $("word-next").addEventListener("click", newWord);
  $("word-listen").addEventListener("click", () => {
    if (wordEntry) playWordAudio(wordEntry, targetWord(wordEntry));
  });
  $("sentence-tiles").addEventListener("click", event => {
    const tile = event.target.closest("[data-tile]");
    if (tile) putSentenceTile(Number(tile.dataset.tile));
  });
  $("sentence-slots").addEventListener("click", event => {
    const slot = event.target.closest("[data-slot]");
    if (slot) removeSentenceTile(Number(slot.dataset.slot));
  });
  $("sentence-clear").addEventListener("click", resetSentence);
  $("sentence-check").addEventListener("click", checkSentence);
  $("sentence-next").addEventListener("click", () => newSentence(false));

  const params = new URLSearchParams(window.location.search);
  lang = LP.current();
  const requested = params.get("activity");
  activity = activities.includes(requested) ? requested : "objects";
  objectOrder = shuffle(HC_KOSAKATA_11.map((_, index) => index));
  setCopy();
  renderLanguageSelect();
  setActivity(activity);
})();
