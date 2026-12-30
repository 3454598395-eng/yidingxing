'use strict';
// Simulate a new WebView, a stale WebView, an empty restore and corrupt copies.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const M=require('../web/grove-model.js');
const script=fs.readFileSync('web/grove-checkpoint.js','utf8')+'\nthis.cp=GroveCheckpoint';
let meta,history,writes=0,notifications=[];
const bridge={groveCheckpoint(op,a,b){
 if(op==='save'){
    meta=a;if(b)history=b;writes++;return 'ok';
 }
 return op==='read'?meta:history;
}};
function open(local,db=true){
 const ctx={window:{YdxAndroid:bridge},db,GroveModel:M,toast:s=>notifications.push(s)};
 vm.runInNewContext(script,ctx);ctx.cp.load(local);return ctx.cp;
}
const d=new Date(2026,4,12,11).getTime(),t=M.start(M.standard,d),s={banks:[{name:'study-only'}],grove35:[M.finish(t,d+1800000)]};
let cp=open(s);
assert.equal(writes,1);
s.sprout35=M.start({...M.standard,kind:2,minutes:10},d+2600000);
cp.store(s);
const stale=structuredClone(s);
M.pause(s.sprout35,s.sprout35.started+15000);cp.store(s);
assert(!meta.includes('study-only')&&!history.includes('study-only'));
for(const candidate of [stale,{},{}]){
 cp=open(candidate);
 assert.equal(candidate.sprout35.elapsed,15000);
 assert.equal(candidate.sprout35.from,0);
 assert.equal(candidate.grove35.length,1);
}
console.log('PASS missing or stale WebView state restored from Android snapshot with paused interval, without bank contents.');
const temp={};cp=open(temp,false);cp.store(temp);
assert(cp.needsRetry());
const resumed={};cp=open(resumed);
M.resume(resumed.sprout35,d+4000000);
resumed.grove35.push(M.finish(resumed.sprout35,d+4900000));delete resumed.sprout35;cp.store(resumed);
const newer={};cp=open(newer);assert.equal(newer.grove35.length,2);assert(!newer.sprout35);
newer.grove35.splice(0,1);cp.store(newer);
const deleted={};cp=open(deleted);assert.equal(deleted.grove35.length,1);assert.equal(deleted.grove35[0].kind,2);
deleted.grove35=[];cp.store(deleted,true);
const cleared={};cp=open(cleared);assert.equal(cleared.grove35.length,0);
const newerThanNative={groveRevision36:cleared.groveRevision36+1,grove35:s.grove35};
open(newerThanNative);const recovered={};open(recovered);assert.equal(recovered.grove35.length,1);
console.log('PASS restore, settlement, deletion, empty restore and a newer primary save. No removed tree reappears.');
history='[{';const untouched={grove35:s.grove35};open(untouched);assert.equal(untouched.grove35[0].kind,0);
assert.equal(notifications.length,1);
console.log('PASS invalid history refused, original preserved.');

