'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(p,'utf8');
const manifest=read('android/app/src/main/AndroidManifest.xml'),gradle=read('android/app/build.gradle');
assert.match(manifest,/screenOrientation="fullUser"/);assert.doesNotMatch(manifest,/screenOrientation="landscape"/);assert.match(manifest,/windowSoftInputMode="adjustResize"/);
for(const code of ['id','en','ar','zh','hi','es','fr','ja','ko','pt','ru'])assert.ok(gradle.includes('"'+code+'"'));
assert.match(gradle,/versionCode 101/);assert.match(gradle,/enableSplit = false/);
for(const name of ['index','belajar','matematika','literasi','huruf','kosakata','hijaiyah','flashcard','tracing','mewarnai','story','print','dashboard','report']){const html=read('app/'+name+'.html');assert.match(html,/width=device-width/);assert.match(html,/css\/adaptive-layout.css/);assert.match(html,/js\/adaptive-layout.js/);assert.match(html,/css\/language-fonts.css/);}
const css=read('app/css/language-fonts.css');for(const [,file]of css.matchAll(/url\(([^)]+)\)/g))assert.ok(fs.existsSync(path.resolve('app/css',file)),file);
assert.equal([...css.matchAll(/\.woff2/g)].length,352);
const native=read('android/app/src/main/java/id/hitungceria/app/MainActivity.java');assert.match(native,/unregister/);assert.doesNotMatch(native,/deleteAllData|localStorage\.clear|indexedDB\.deleteDatabase/);
assert.match(read('app/js/perbarui.js'),/isNativePlatform/);
console.log('android-package-test: adaptable orientation, 11 locales, 14 responsive pages, 352 bundled font subsets and non-destructive APK cache migration pass');
