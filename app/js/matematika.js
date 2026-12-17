(function () {
  "use strict";
  const LP = window.HCLearningLanguage;
  if (!LP) return;
  const $ = id => document.getElementById(id);
  const lessonKeys = ["angka", "tambah", "kurang", "banding"];
  const lessonLabels = ["stageNumber", "stageAdd", "stageSubtract", "stageCompare"];
  const lessonHref = new URL(window.location.href);
  let lesson = lessonKeys.includes(lessonHref.searchParams.get("lesson"))
    ? lessonHref.searchParams.get("lesson") : "angka";
  let lang = LP.current();
  let question = null;
  let asked = 0;
  let score = 0;
  let locked = false;
  const TOTAL = 10;

  function shuffle(list) {
    const result = list.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
  function randomInt(min, max) { return min + Math.floor(Math.random() * (max - min + 1)); }
  function label(key) { return LP.text(lang, key); }
  function makeNumberChoices(answer) {
    const others = shuffle(Array.from({ length: 11 }, (_, i) => i).filter(n => n !== answer)).slice(0, 3);
    return shuffle([answer].concat(others));
  }
  function setLessonUrl() {
    const url = new URL(window.location.href);
    url.searchParams.set("lesson", lesson);
    url.searchParams.delete("lang");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }
  function renderLanguageSelect() {
    const select = $("math-language");
    select.innerHTML = LP.LANGUAGES.map(item =>
      `<option value="${item.code}">${item.flag} ${item.native}</option>`
    ).join("");
    select.value = lang;
    select.setAttribute("aria-label", label("choose"));
  }
  function renderTabs() {
    const nav = $("math-tabs");
    nav.innerHTML = "";
    lessonKeys.forEach((key, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "lesson-tab" + (key === lesson ? " active" : "");
      button.dataset.lesson = key;
      button.textContent = label(lessonLabels[index]);
      button.setAttribute("aria-current", key === lesson ? "step" : "false");
      nav.appendChild(button);
    });
  }
  function format(n) { return LP.number(n, lang); }
  function countArtwork(n, image) {
    if (!n) return '<span class="empty-count">○</span>';
    const source = LP.artwork(image === "apple" ? "apel" : "bebek", "benda", image);
    return Array.from({length:n}, () => `<img class="count-art" src="${source}" alt="">`).join("");
  }
  function makePrompt(text) {
    const prompt = document.createElement("div");
    prompt.className = "practice-prompt";
    prompt.textContent = text;
    prompt.lang = lang;
    prompt.dir = lang === "ar" ? "rtl" : "auto";
    $("math-question").appendChild(prompt);
  }
  function setQuestionDirection() {
    $("math-question").dir = lang === "ar" ? "rtl" : "ltr";
    $("math-question").lang = lang;
    $("math-answers").dir = lang === "ar" ? "rtl" : "ltr";
  }
  function updateStatus() {
    $("math-round").textContent = `${label("round")} ${format(Math.min(asked + 1, TOTAL))} / ${format(TOTAL)}`;
    $("math-score").textContent = `⭐ ${format(score)}`;
  }
  function makeQuestion() {
    if (lesson === "angka") {
      const number = randomInt(0, 10);
      const entry = HC_ANGKA.find(item => item.n === number);
      return { kind: "number", answer: number, word: entry && entry.v[lang] ? entry.v[lang][0] : String(number) };
    }
    if (lesson === "tambah") {
      const a = randomInt(1, 5);
      const b = randomInt(1, 10 - a);
      return { kind: "operation", a, b, answer: a + b };
    }
    if (lesson === "kurang") {
      const a = randomInt(2, 10);
      const b = randomInt(1, a - 1);
      return { kind: "operation", a, b, answer: a - b };
    }
    let a = randomInt(1, 10), b = randomInt(1, 10);
    while (a === b) b = randomInt(1, 10);
    const groups = shuffle([{ id: "left", value: a }, { id: "right", value: b }]);
    return { kind: "compare", groups, answer: groups[0].value > groups[1].value ? "left" : "right" };
  }
  function renderQuestion() {
    locked = false;
    question = makeQuestion();
    $("math-question").innerHTML = "";
    $("math-answers").innerHTML = "";
    $("math-answers").classList.remove("compare-answers");
    $("math-feedback").textContent = "";
    setQuestionDirection();
    updateStatus();

    if (question.kind === "number") {
      makePrompt(label("askNumber"));
      const target = document.createElement("div");
      target.className = "math-target";
      const word = document.createElement("span");
      word.className = "math-target-word";
      word.textContent = question.word;
      word.lang = lang;
      word.dir = lang === "ar" ? "rtl" : "auto";
      const say = document.createElement("button");
      say.type = "button";
      say.className = "listen-button";
      say.textContent = "🔊";
      say.setAttribute("aria-label", label("listen"));
      say.addEventListener("click", () => speakNumber(question.answer));
      target.append(word, say);
      $("math-question").appendChild(target);
      renderNumberAnswers(makeNumberChoices(question.answer));
      $("math-footer-tip").textContent = label("askNumber");
      return;
    }

    if (question.kind === "operation") {
      makePrompt(label(lesson === "tambah" ? "askAdd" : "askSubtract"));
      const equation = document.createElement("div");
      equation.className = "math-equation";
      equation.dir = "ltr";
      equation.textContent = lesson === "tambah"
        ? `${format(question.a)} + ${format(question.b)} = ?`
        : `${format(question.a)} − ${format(question.b)} = ?`;
      $("math-question").appendChild(equation);
      const visuals = document.createElement("div");
      visuals.className = "math-visual";
      const first = document.createElement("span");
      first.className = "visual-group";
      first.innerHTML = countArtwork(question.a, "apple");
      const operator = document.createElement("span");
      operator.textContent = lesson === "tambah" ? "＋" : "−";
      const second = document.createElement("span");
      second.className = "visual-group";
      second.innerHTML = countArtwork(question.b, "apple");
      visuals.append(first, operator, second);
      $("math-question").appendChild(visuals);
      renderNumberAnswers(makeNumberChoices(question.answer));
      $("math-footer-tip").textContent = label(lesson === "tambah" ? "askAdd" : "askSubtract");
      return;
    }

    makePrompt(label("askCompare"));
    $("math-answers").classList.add("compare-answers");
    question.groups.forEach(group => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "answer-choice compare-choice";
      button.dataset.answer = group.id;
      const objects = document.createElement("span");
      objects.className = "visual-group";
      objects.innerHTML = countArtwork(group.value, "duck");
      const count = document.createElement("small");
      count.textContent = format(group.value);
      button.append(objects, count);
      button.setAttribute("aria-label", format(group.value));
      button.addEventListener("click", () => chooseAnswer(group.id, button));
      $("math-answers").appendChild(button);
    });
    $("math-footer-tip").textContent = label("askCompare");
  }
  function renderNumberAnswers(answers) {
    answers.forEach(number => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "answer-choice";
      button.dataset.answer = String(number);
      button.textContent = format(number);
      button.addEventListener("click", () => chooseAnswer(number, button));
      $("math-answers").appendChild(button);
    });
  }
  function chooseAnswer(answer, button) {
    if (locked || !question) return;
    const correct = String(answer) === String(question.answer);
    if (!correct) {
      button.classList.add("incorrect");
      button.disabled = true;
      $("math-feedback").textContent = label("retry");
      $("math-feedback").style.color = "#c64b40";
      return;
    }
    locked = true;
    score++;
    button.classList.add("correct");
    $("math-feedback").textContent = label("correct");
    $("math-feedback").style.color = "#23946e";
    $("math-score").textContent = `⭐ ${format(score)}`;
    $("math-answers").querySelectorAll("button").forEach(item => { item.disabled = true; });
    window.setTimeout(() => {
      asked++;
      if (asked >= TOTAL) finish();
      else renderQuestion();
    }, 650);
  }
  function speakNumber(number) {
    if(window.HCOfflineSpeech&&window.HCOfflineSpeech.play(lang,String(number)))return;
    const url = `audio/kamus/${lang}/angka-n${number}.mp3`;
    const audio = new Audio(url);
    audio.play().catch(() => {
      if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
      const voice = new SpeechSynthesisUtterance(question && question.word || String(number));
      voice.lang = LP.language(lang).locale;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(voice);
    });
  }
  function finish() {
    $("math-card").classList.add("hidden");
    $("math-finish").classList.remove("hidden");
    $("math-finish-stars").textContent = "⭐".repeat(Math.max(1, Math.min(3, Math.ceil(score / 4))));
    $("math-final-score").textContent = `${label("score")}: ${format(score)} / ${format(TOTAL)}`;
  }
  function reset() {
    asked = 0;
    score = 0;
    $("math-card").classList.remove("hidden");
    $("math-finish").classList.add("hidden");
    renderQuestion();
  }
  function selectLesson(key) {
    if (!lessonKeys.includes(key)) return;
    lesson = key;
    renderTabs();
    setLessonUrl();
    reset();
  }
  function selectLanguage(code) {
    if (!LP.valid(code)) return;
    lang = code;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.body.dir = lang === "ar" ? "rtl" : "ltr";
    document.querySelectorAll("[data-lp]").forEach(element => {
      element.textContent = LP.text(lang, element.dataset.lp);
    });
    renderLanguageSelect();
    renderTabs();
    setLessonUrl();
    reset();
  }

  $("math-tabs").addEventListener("click", event => {
    const tab = event.target.closest("[data-lesson]");
    if (tab) selectLesson(tab.dataset.lesson);
  });
  $("math-language").addEventListener("change", event => selectLanguage(event.target.value));
  $("math-again").addEventListener("click", reset);

  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document.body.dir = lang === "ar" ? "rtl" : "ltr";
  document.querySelectorAll("[data-lp]").forEach(element => {
    element.textContent = LP.text(lang, element.dataset.lp);
  });
  renderLanguageSelect();
  renderTabs();
  setLessonUrl();
  reset();
})();
