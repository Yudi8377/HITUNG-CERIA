#!/usr/bin/env node
/*
 * Generate offline Arabic audio for all 47 Kata Kerja cards.
 * Run with Node + npm: `node tools/gen-kosakata-kerja-ar.js`.
 * The generator obtains text2wav from the npm registry; playback itself is offline.
 *
 * Uses the bundled eSpeak NG Arabic voice through the dev-only text2wav package.
 * The web app consumes these WAV files directly; no online TTS or Android voice
 * pack is needed at playback time. The synthesized clips still need a human
 * listening review before being represented as pronunciation-verified.
 */
"use strict";

const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";

const root = path.resolve(__dirname, "..");
const dataPath = path.join(root, "app/js/kosakata-kerja-11.js");
const outputDir = path.join(root, "app/audio/kosakata11/ar/kerja");
const context = vm.createContext({});
vm.runInContext(fs.readFileSync(dataPath, "utf8"), context, { filename: dataPath });
const verbs = vm.runInContext("HC_KERJA_11", context);

async function main() {
  if (!Array.isArray(verbs) || verbs.length !== 47) {
    throw new Error(`Expected 47 Arabic verb entries; found ${verbs && verbs.length}`);
  }
  fs.mkdirSync(outputDir, { recursive: true });
  let totalBytes = 0;
  for (const [index, verb] of verbs.entries()) {
    const [arabic] = verb.kata.ar || [];
    const stem = String(verb.k || "").trim().replace(/\s+/g, "-");
    if (!/^[a-z0-9-]+$/i.test(stem) || !arabic || !arabic.trim()) {
      throw new Error(`Invalid Arabic verb data at index ${index}`);
    }
    const audio = execFileSync(npmCommand, [
      "exec", "--yes", "--package=text2wav@0.0.14", "--", "text2wav", arabic,
      "-v", "ar", "-s", "140", "-a", "90", "-p", "52", "-z"
    ], { maxBuffer: 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] });
    if (audio.length < 1000 || audio.toString("ascii", 0, 4) !== "RIFF" ||
        audio.toString("ascii", 8, 12) !== "WAVE") {
      throw new Error(`TTS did not produce a valid WAV for ${verb.k}`);
    }
    const target = path.join(outputDir, `${stem}.wav`);
    const temporary = `${target}.tmp`;
    fs.writeFileSync(temporary, audio);
    fs.renameSync(temporary, target);
    totalBytes += audio.length;
    console.log(`${index + 1}/47 ${verb.k} ${audio.length} bytes`);
  }
  console.log(`Generated ${verbs.length} Arabic verb clips (${totalBytes} bytes) in ${path.relative(root, outputDir)}`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
