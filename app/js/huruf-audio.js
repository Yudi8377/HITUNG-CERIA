/* Jalur rekaman nama huruf dan contoh kata pada modul Belajar Huruf A–Z.
   Bahasa Indonesia berada di folder audio/abc/; 10 bahasa lain punya folder sendiri.
   Arti kata adalah bahasa Indonesia dan dibacakan dengan voice Indonesia tersendiri. */
(function(root, factory){
  const api = factory();
  if (root) root.HCHurufAudio = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis, function(){
  "use strict";
  const LANGUAGES = Object.freeze(["id","en","ar","zh","hi","es","fr","ja","ko","pt","ru"]);
  const KINDS = Object.freeze(["huruf","kata"]);

  function audioPath(kind, language, index){
    if (!KINDS.includes(kind) || !LANGUAGES.includes(language)) return null;
    if (!Number.isInteger(index) || index < 0 || index > 25) return null;
    const file = kind + "-" + String(index).padStart(2, "0") + ".mp3";
    return language === "id"
      ? "audio/abc/" + file
      : "audio/abc/" + language + "/" + file;
  }

  return Object.freeze({
    languages: LANGUAGES,
    huruf: (language, index) => audioPath("huruf", language, index),
    kata: (language, index) => audioPath("kata", language, index)
  });
});
