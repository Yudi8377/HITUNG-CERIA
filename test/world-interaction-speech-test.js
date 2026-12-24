'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),acorn=require('acorn');
(async()=>{
const source=fs.readFileSync('app/js/game.js','utf8'),ast=acorn.parse(source,{ecmaVersion:'latest'}),names=['animasiSentuh','onPropPick','afterInteractionSpeech','handleBuildTap','checkBuild','bunyiKataSusun','handleOrderTap','checkOrder','displayAnswer','spokenAnswer'];
const functions=new Map();let automatic;
function walk(node){if(!node||typeof node!=='object')return;
 if(node.type==='FunctionDeclaration'&&names.includes(node.id?.name))functions.set(node.id.name,source.slice(node.start,node.end));
 if(node.type==='FunctionDeclaration'&&node.id?.name==='nextQuestion')for(const statement of node.body.body){const call=statement.expression;if(call?.callee?.name==='setTimeout'&&call.arguments[1]?.value===260)automatic=source.slice(call.arguments[0].start,call.arguments[0].end);}
 for(const [key,value]of Object.entries(node))if(key!=='start'&&key!=='end'){if(Array.isArray(value))value.forEach(walk);else if(value&&typeof value==='object')walk(value);}}
walk(ast);assert.equal(functions.size,names.length);assert.ok(automatic);
let question,settings={lang:'id',voice:true},events=[],pending=[],timers=[],floats=[],resolutions=[];
const state={screen:'scr-play',questionEpoch:1,busy:false,interacted:false,taps:0,markers:[],built:[],slots:[],order:[],groupTaps:{}};
function speak(text,options={}){events.push({text:String(text),options});let done;const promise=new Promise(resolve=>done=resolve);pending.push(done);return promise;}
const context=vm.createContext({state,currentQ:()=>question,Store:{settings:()=>settings},Audio3:{speak,sfx:{count(){},pop(){}}},World:{hopProp(){},pressTile(){},goyang(){},markProp(p){p.userData.marked=true;},unmarkProp(){},floatText:t=>floats.push(t),sparkleBurst(){}},THREE:{Vector3:class{}},namaBenda:()=> 'bebek',namaBentuk:()=> 'lingkaran',answerChoice:v=>resolutions.push({answer:v}),resolve:(correct,value)=>{state.busy=true;resolutions.push({correct,value});},bunyiHuruf:ch=>speak('huruf '+ch),HC_KATA_PETA:{apel:{}},Lang:{t:key=>key},toast(){},setTimeout:(fn,delay)=>{const timer={fn,delay};timers.push(timer);return timer;},clearTimeout:t=>{t.cancelled=true;},console});
vm.runInContext([...functions.values()].join('\n'),context);
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const prop=()=>({userData:{},position:{x:0,y:0,z:0}});
function reset(q){question=q;state.questionEpoch++;Object.assign(state,{busy:false,interacted:false,taps:0,markers:[],built:[],slots:[],order:[],groupTaps:{}});events=[];pending=[];timers=[];resolutions=[];floats=[];}
reset({mode:'tapAll',scene:{t:'counters'},answer:2});
context.onPropPick({type:'prop',kind:'duck'},prop());assert.deepEqual(events.map(e=>e.text),['1'],'one touch must not start a name utterance then cancel it for a number');
pending.shift()(true);await flush();
context.onPropPick({type:'prop',kind:'duck'},prop());assert.deepEqual(events.map(e=>e.text),['1','2']);assert.equal(state.busy,true);assert.equal(resolutions.length,0);
assert.ok(!timers.some(t=>t.delay===420));context.onPropPick({type:'prop',kind:'duck'},prop());assert.equal(events.length,2,'accepted final count blocks duplicate taps');
pending.shift()(true);await flush();assert.equal(resolutions.length,1);assert.equal(resolutions[0].correct,true);
reset({mode:'tapAll',scene:{t:'counters'},answer:1});context.onPropPick({type:'prop'},prop());state.questionEpoch++;pending.shift()(false);await flush();assert.equal(resolutions.length,0,'navigating away invalidates final-count callback');
reset({mode:'tapAll',scene:{t:'counters'},answer:1});context.onPropPick({type:'prop'},prop());timers.find(t=>t.delay===8000).fn();await flush();assert.equal(resolutions.length,1,'hung engine must not trap accepted answer');
assert.equal(context.displayAnswer({answerType:'shape',answer:'circle'}),'lingkaran','second-error answer must not display an internal English shape name');
reset({mode:'choice',scene:{t:'shapes'},answer:'circle'});context.onPropPick({type:'shape',shape:'circle'},prop());assert.deepEqual(floats,['lingkaran'],'Indonesian labels cannot leak internal English shape IDs');
reset({mode:'choice',scene:{t:'letters'},answer:'B'});context.onPropPick({type:'letter',value:'B'},prop());assert.equal(events.length,0,'choice feedback must not instantly truncate a separately started letter');
reset({mode:'build',scene:{t:'wordbuild'},answer:'AB'});const used=prop();used.userData.used=true;context.onPropPick({type:'letter',value:'A'},used);assert.equal(events.length,0,'used letter cannot start another recording');
context.onPropPick({type:'letter',value:'A'},prop());pending.shift()(true);await flush();context.onPropPick({type:'letter',value:'X'},prop());assert.deepEqual(events.map(e=>e.text),['huruf A','huruf X']);assert.equal(resolutions.length,0);pending.shift()(true);await flush();assert.equal(resolutions[0].correct,false);assert.ok(!events.some(e=>e.text==='ab'),'wrong build must not pronounce the correct target as if built');
reset({mode:'build',scene:{t:'wordbuild'},answer:'APEL'});state.built=[{ch:'A'},{ch:'P'},{ch:'E'}];context.onPropPick({type:'letter',value:'L'},prop());assert.deepEqual(events.map(e=>e.text),['huruf L']);pending.shift()(true);await flush();assert.deepEqual(events.map(e=>e.text),['huruf L','apel']);assert.equal(events[1].options.language,'id');assert.equal(events[1].options.file,'audio/kata/apel.mp3');assert.equal(resolutions.length,0);pending.shift()(true);await flush();assert.equal(resolutions[0].correct,true,'last letter, whole word and feedback must be sequential');
reset({mode:'order',groups:[3,1,2]});for(const gi of [1,2,0])context.onPropPick({type:'prop',groupIndex:gi},Object.assign(prop(),{userData:{pickPayload:{groupIndex:gi}}}));assert.deepEqual(events.map(e=>e.text),['1','2','3']);assert.equal(resolutions.length,0);pending.at(-1)(true);await flush();assert.equal(resolutions[0].correct,true);assert.ok(!timers.some(t=>t.delay===350));
// Execute the real initial-prompt timer callback under early-touch and untouched states.
let prompts=0;context.epoch=state.questionEpoch;context.speakCurrent=()=>prompts++;
state.busy=false;state.interacted=true;vm.runInContext('('+automatic+')()',context);assert.equal(prompts,0);state.interacted=false;vm.runInContext('('+automatic+')()',context);assert.equal(prompts,1);
settings.lang='ar';assert.equal(context.spokenAnswer({mode:'build',answer:'APEL'}),'الكلمة المعروضة');assert.equal(context.spokenAnswer({answer:'B'}),'بي');settings.lang='id';
console.log('world-interaction-speech-test: one utterance per touch, count/order/letter completion before feedback, no incorrect target-word playback, duplicate-touch and navigation guards, hung-engine bound, Indonesian shape labels and no delayed prompt interruption PASS.');
})().catch(error=>{console.error(error);process.exitCode=1;});
