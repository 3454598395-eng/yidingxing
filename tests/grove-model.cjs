'use strict';
const assert=require('node:assert/strict');
const M=require('../web/grove-model.js');
const min=M.MIN;
const fresh=(extra,t)=>M.start({...M.standard,...extra},t);
const start=new Date(2026,11,31,23,50).getTime();
let r=fresh({},start);
assert.equal(M.spent(r,start-5000),0);
M.pause(r,start+5*min);
M.pause(r,start+7*min);
assert.equal(M.spent(r,start+100*min),5*min);
assert.throws(()=>M.resume(r,start+1));
M.resume(r,start+15*min);
M.resume(r,start+16*min);
const x=M.finish(r,start+234*min);
assert.equal(x.ms,25*min);assert.equal(x.end,start+35*min);assert(x.ok);
const before=M.stats([x],start,'day'),after=M.stats([x],x.end,'day');
assert.equal(before.total,5*min);assert.equal(after.total,20*min);assert.equal(before.done.length,0);assert.equal(after.done.length,1);
assert.equal(before.bars[23],5*min);assert.equal(after.bars[0],20*min);
assert.equal(M.stats([x],start,'year').total,5*min);
assert.equal(M.stats([x],x.end,'year').total,20*min);
assert.equal(M.stats([x],start,'week').total,25*min);
assert.equal(M.stats([x],x.end,'month').bars[0],20*min);
assert.deepEqual(M.validate([x]),[x]);
for(const corrupt of [{parts:[[start,start+90*min]]},{kind:13},{end:-2},{tag:'\u0000'},{mode:'plus'},{ok:false},{ms:NaN},{minutes:500},{parts:[[start,start+10*min],[start,start+15*min]]}])assert.throws(()=>M.validate([{...x,...corrupt}]));
r=fresh({mode:'up'},start);
assert.equal(M.finish(r,start+min*5-1).ok,false);
assert.equal(M.finish(fresh({mode:'up'},start),start+min*5).ok,true);
assert.equal(M.finish(fresh({mode:'up'},start),start+min*543).ms,M.MAX);
assert.equal(M.finish(fresh({extend:true},start),start+min*30).ms,30*min);
assert.equal(M.finish(fresh({minutes:10},start),start+min*10).end,start+min*10);
assert.equal(M.finish(fresh({},start),start),null);
const log=Array.from({length:12},(_,i)=>{const a=M.plus(start,'day',i);return M.finish(fresh({kind:i%6},a),a+min*25)});
const medals=M.achievements(log);
assert.equal(medals[4][2],12);assert.equal(medals[5][2],6);
for(const m of ['week','day','month','year']){
 for(const x of log){
   const stat=M.stats(log,x.at,m);assert.equal(stat.total,stat.bars.reduce((a,b)=>a+b,0));assert.equal(stat.total,[...stat.tags.values()].reduce((a,b)=>a+b,0));
 }
}
const leap=new Date(2024,1,29,23,45).getTime();
assert.equal(M.period(leap,'month').count,29);
assert.equal(M.stats([M.finish(fresh({},leap),leap+60*min)],leap,'month').total,15*min);
for(const d of [new Date(2026,2,8,0,55),new Date(2026,10,1,0,59)]){
 const t=+d,v=M.finish(fresh({minutes:180},t),t+M.MAX);
 assert.equal(M.stats([v],t,'day').bars.reduce((a,b)=>a+b),M.MAX);
}
console.log('PASS',process.env.TZ,'timing, limits, pause, midnight, week, leap and year boundaries, DST, badges and invalid history.');

