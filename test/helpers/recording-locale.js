'use strict';
// The pinned production pack uses opaque filenames. Language evidence is its
// verified manifest key, not the presence of /id/ (or another code) in the path.
function isRecordingForLanguage(language, source, manifest, curated) {
  if (typeof language !== 'string' || typeof source !== 'string' || !source) return false;
  const prefix = language + '\u0000';
  return Object.entries(manifest || {}).some(([key, file]) => key.startsWith(prefix) && file === source)
    || (curated || []).some(file => file.language === language && file.file === source);
}
module.exports = { isRecordingForLanguage };
