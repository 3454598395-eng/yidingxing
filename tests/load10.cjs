'use strict';
// Deterministic, non-clinical synthetic data. All operations are local.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const C=require('../web/core.js');
const state={i:0,banks:[],log:[],url:'https://no-model.invalid',keepKey:true,pendingAI:{text:'SECRET_DRAFT'}};
const ctx=vm.createContext({C,TextDecoder,TextEncoder,Blob,btoa,atob,console,URL,state,document:{addEventListener(){}},setInterval(){}});
const read=f=>fs.readFileSync(path.join(__dirname,'../web',f+'.js'),'utf8');
vm.runInContext(['files','study','backup','migrate','transfer','lab'].map(read).join('\n')+'\nthis.api={Transfer,YdxBackup,Lab}',ctx);
const {Transfer,YdxBackup,Lab}=ctx.api,times={},measure=(name,fn)=>{
 const t=performance.now(),res=fn();times[name]=Math.round(performance.now()-t);return res;
};
const n=10000,total=50000,questions=Array.from({length:n},(_,i)=>`${i+1}. 记录编号 ${i+1}，请选出指定项。\\nA. 甲 B. 乙 C. 丙 D. 丁`.replace('\\n','\n')).join('\n');
const rows=measure('parse10k',()=>C.parseText(questions));
assert.equal(rows.length,n);
const keys=rows.map((_,i)=>`${i+1}. ${i%2?'B':'A'}`).join('\n');
assert.equal(measure('key10k',()=>C.mergeKey(rows,keys)),n);
assert.ok(rows.every((q,i)=>q.ans===(i%2?'B':'A')&&q.opts.length===4));
const result=measure('dedupe11k',()=>C.dedupe([...rows,...rows.slice(0,1000)]));
assert.equal(result.rows.length,n);assert.equal(result.duplicates,1000);
for(let i=n;i<total;i++)rows.push(C.make({n:i+1,stem:'题干记录 '+i,opts:['项1','项2','项3'],ans:'B',exp:'示例解析'}));
const bank={name:'容量测试',rows,references:[{unit:'段',title:'SECRET_BOOK',pages:Array.from({length:3000},(_,i)=>('课堂记录编号 '+(i%50)+' 学习示例。').repeat(15))}]};
state.banks.push(bank);
measure('match1000',()=>{for(let i=0;i<1000;i++)assert.ok(Lab.sources(rows[i],bank)[0]?.text.includes('记录'))});
measure('review100k',()=>{
 for(let i=0;i<100000;i++){
   const q=rows[i%total],at=1760000000000+i*2000,ok=!!(i%3);
   q.r=C.review(q.r,ok,at);state.log.push({id:q.id,day:C.day(at),ok,at});
 }
});
const raw=measure('backup50k',()=>YdxBackup.serialize());
assert(!/SECRET_|no-model|keepKey/.test(raw));
const restored=measure('restore50k',()=>YdxBackup.parse(raw));
assert.equal(restored.banks[0].rows.length,total);assert.equal(restored.log.length,100000);
assert.notEqual(restored.banks[0].rows[0].id,rows[0].id);
const merged=measure('merge50k',()=>Transfer.combine(state,restored));
assert.equal(merged.banks.length,1);assert.equal(merged.log.length,state.log.length);
assert.equal(merged.events,0);assert.equal(merged.conflicts,0);assert.equal(merged.added,0);
const incoming=restored.banks[0].rows[0];incoming.ans='D';
const flagged=Transfer.combine({banks:[{name:bank.name,rows:rows.slice(0,1)}],log:[]},{banks:[{name:bank.name,rows:[incoming]}],log:[]});
assert.equal(flagged.conflicts,1);assert.equal(flagged.banks[0].rows[0].ans,'A');assert(flagged.banks[0].rows[0].flagReview);
console.log('PASS · 1 万题文本与答案、1000 条重复、1000 题教材匹配、5 万题与 10 万条记录备份还原、合并去重与答案冲突隔离');
console.log(JSON.stringify({measurements_ms:times,size_bytes:Buffer.byteLength(raw),node:process.version,platform:process.platform,arch:process.arch}));
