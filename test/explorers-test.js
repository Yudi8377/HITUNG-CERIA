'use strict';
const assert=require('node:assert/strict'),D=require('../internal/platform/explorers-domain');
assert.equal(D.modules.length,7);assert.equal(new Set(D.modules.map(x=>x.id)).size,7);
assert.deepEqual(D.route(['gerbang','taman','ramp','perpus']),{valid:true,accessible:true,arrived:true});assert.equal(D.route(['gerbang','tangga','perpus']).accessible,false);assert.equal(D.route(['gerbang','perpus']).valid,false);assert.equal(D.route(['invalid']).valid,false);
assert.equal(D.total({pisang:2,jagung:2}),10);assert.deepEqual(D.checkout({pisang:2,jagung:2},10),{ok:true,total:10,change:0});assert.equal(D.checkout({buku:3},10).ok,false);assert.throws(()=>D.total({pisang:-1}));assert.throws(()=>D.total({foo:1}));assert.throws(()=>D.checkout({},10));
assert.equal(D.observation({date:'2026-12-01',stage:'Ada daun',height:'2.5',note:'uji'},'2026-12-14').height,2.5);for(const entry of [{date:'2026-12-20',stage:'Ada daun',height:'3'},{date:'2026-02-30',stage:'Ada daun',height:''},{date:'2026-12-01',stage:'Ada daun',height:'-2'}])assert.throws(()=>D.observation(entry,'2026-12-14'));
for(const e of D.experiments){assert.ok(e.safety.length>80);assert.equal(e.steps.length,3);assert.ok(e.explain.length>100);}
console.log('explorers-test: seven module registry, inclusive-route graph, exact toy-money arithmetic, observation dates/measurements and experiment safety metadata pass');
