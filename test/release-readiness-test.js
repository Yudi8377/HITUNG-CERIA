'use strict';
const assert=require('node:assert/strict'),{report}=require('../scripts/release-readiness');
const r=report();
assert.equal(r.assetIntegrity,true);assert.equal(r.commercialReady,false);assert.equal(r.readyForRequestedFullRelease,false);
for(const id of ['narration-coverage','dynamic-feedback','human-listening','android-acceptance','commercial-rights','school-pilot','production-verification'])assert.ok(r.blockers.some(b=>b.id===id),id+' must not silently disappear');
for(const id of ['count','compare','pattern','shape'])assert.equal(r.pendingIndonesia.find(row=>row.island===id).pendingUnique,0,'sampled question coverage '+id);
for(const id of ['add','sub','letters','story'])assert.ok(r.pendingIndonesia.find(row=>row.island===id).pendingUnique>0,'remaining narration must remain visible '+id);
console.log('release-readiness-test: asset integrity, four sampled question sets covered, remaining scope visible, release/commercial hold fail-closed PASS. Not a commercial certification.');
