'use strict';
// A real temporary IndexedDB, local file chooser and two isolated profiles.
// Never bundle the user's test PDF. Only print aggregate numbers.
const assert=require('node:assert/strict'),{chromium}=require('playwright-core');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{
 const br=await chromium.launch({channel:'chrome'}),errors=[];
 const dir=path.resolve('build/round34');fs.mkdirSync(dir,{recursive:true});
 const url=pathToFileURL(path.resolve(process.env.APP||'index.html')).href;
 async function open(){
   const p=await br.newPage({viewport:{width:371,height:805},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
   await p.route(/^https?:/,r=>{errors.push('Unexpected request');return r.abort()});
   await p.goto(url);await ready(p);
   return p;
 }
 async function ready(p){
   await p.waitForFunction('db&&document.querySelector("main.edition")');
   if(await p.locator('.xh-skip').isVisible())await p.locator('.xh-skip').tap();
   await p.locator('body>main:not([inert])').waitFor();
   if(await p.evaluate("page==='教务'"))await p.locator('nav [aria-label=刷题]').tap();
 }
 const tap=(p,name)=>p.getByRole('button',{name,exact:typeof name==='string'}).first().tap();
 async function importFile(p,file){
   await tap(p,'导入题库');await p.setInputFiles('#file',file);await tap(p,/^识别并预览/);
   await p.getByRole('button',{name:'确认入库',exact:true}).tap({timeout:40000});
   await p.locator('#bankName34').waitFor();
 }
 const check=async(p,s)=>assert(await p.evaluate(s),s);
 const shape="JSON.stringify([idx,session.options.random34,session.rows.map((q,i)=>[q.id,session.res[i].order,session.res[i].v])])";
 try{
   const a=await open();
   const questions=Array.from({length:65},(_,i)=>({n:i+1,kind:'single',stem:'第 '+(i+1)+' 个书架的层数是 '+(i+1)+'，层数加一等于多少？',opts:[String(i+2),String(i+10),String(i+20)],ans:'A',exp:'本题答案为 A。加一得到 '+(i+2)+'。'}));
   await importFile(a,{name:'Shelf.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({name:'楼层索引',questions}))});
   await check(a,"Q.length===65");
   await a.locator('#bankName34').fill('期末模拟');
   await a.evaluate(()=>{const old=IDBTransaction.prototype.commit;IDBTransaction.prototype.commit=function(){
      IDBTransaction.prototype.commit=old;this.abort();
   }});
   await tap(a,'保存名称');await a.waitForFunction("$('nameHelp34').textContent.includes('未能保存')");
   await check(a,"b.name==='楼层索引'&&!$('bankName34').disabled&&$('bankName34').value==='期末模拟'");
   await tap(a,'保存名称');await a.waitForFunction("$('overlay').hidden");
   await a.reload();await ready(a);await check(a,"b.name==='期末模拟'&&Q.length===65&&state.banks.length===1");
   console.log('PASS forced rename transaction abort, retained name and 65 items, retry saved once across reload');
   await tap(a,'练习方式');
   for(const k of ['order34','feedback34'])await a.locator('#overlay input[name='+k+'][value="1"]').check();
   await a.locator('#practiceShuffle').check();await tap(a,'开始自测');
   const answerCorrect=async p=>{const pos=await p.evaluate("session.res[idx].order.indexOf(0)");await p.locator('main .opt').nth(pos).tap()};
   await answerCorrect(a);await tap(a,'下一题');await tap(a,'下一题');
   const stamp=await a.evaluate(shape);await tap(a,'交卷');await tap(a,'保存进度，回到首页');
   await check(a,"!state.log.length&&document.querySelector('.folio-info progress').value===1&&b.draft30.options.random34");
   await a.evaluate("Backup30.form('full')");
   const pending=a.waitForEvent('download');await a.locator('#bkForm .primary').click();
   const file=path.join(dir,'draft.ydx');await (await pending).saveAs(file);
   const b=await open();await b.evaluate('Backup30.form()');await b.setInputFiles('#bkFile',file);
   await b.locator('#bkForm .primary').click();await b.locator('#bkReview .primary').click();
   await b.waitForFunction("!$('bkReview')&&b?.name==='期末模拟'");
   await b.reload();await ready(b);
   await check(b,"document.querySelector('.folio-info small').innerText.includes('自测已答 1 / 65')&&!state.log.length");
   await tap(b,'继续练习');assert.equal(await b.evaluate(shape),stamp);
   await check(b,"idx===2&&session.res.every(x=>!x.done)&&session.mode==='整卷自测'");
   console.log('PASS full .ydx transfer to clean profile preserves active self-test, cursor, permutations and unsent answers, no premature grade');
   await answerCorrect(b);await tap(b,'交卷');await tap(b,'确认交卷');
   await check(b,"state.log.length===2&&state.log.filter(r=>r.ok).length===2&&!b.draft30");
   await b.evaluate("Modes34.deliver();finish()");
   await check(b,"state.log.length===2&&page==='结果'");
   await check(b,"state.papers40.length===1&&state.papers40[0].items.filter(x=>x.status==='未答').length===63&&!state.papers40[0].items.some(x=>x.status==='答错')");
   for(const [key,total] of [['全部 65',65],['未答 63',63]]){
     await tap(b,key);
     const seen=[];
     for(let i=0;i<3;i++){
       await tap(b,'展开本页');
       const rows=await b.locator('#paper34 .m34-question[open] summary b').allTextContents();
       assert.equal(rows.length,Math.min(total-30*i,30));
       seen.push(...rows.map(s=>parseInt(s,10)));
       if(i<2)await tap(b,'下一页');
     }
     const numbers=Array.from({length:65},(_,j)=>j+1).filter(n=>total===65||(n!==1&&n!==3));
     assert.deepEqual(seen,numbers);
     await tap(b,'上一页');assert.equal(await b.locator('#paper34 .m34-question').count(),30);
   }
   await tap(b,'完成');await b.reload();await ready(b);
   await check(b,"state.log.length===2&&!b.draft30&&document.querySelector('.folio-info small').innerText.includes('已练 2 / 65')");
   console.log('PASS 65 rows, double hand-in guard, 3 result pages per filter, all answers in order, no duplicates, reload');
   if(process.env.PHARMA34){
     const p=await open();await importFile(p,process.env.PHARMA34);
     await check(p,'Q.length===778&&Q.filter(valid).length===766');
     await p.locator('#bankName34').fill('药理自测');await tap(p,'保存名称');
     const counts=await p.evaluate("({timed:Flow.assemble(Q,false,0,true).length, manual:Q.filter(q=>valid(q)&&q.kind==='short').length, withheld:Q.filter(q=>!valid(q)).length})");
     console.log('Available timed, self-rated and unconfirmed items',counts);
     await tap(p,'限时考试');assert((await p.locator('#overlay').innerText()).includes('可计分客观题 '+counts.timed+' 道'));await tap(p,'关闭');
     await tap(p,'整卷自测');await p.fill('#limit34','10');await tap(p,'开始自测');
     const first=await p.evaluate("session.rows.map(q=>q.id)");assert.deepEqual(first,await p.evaluate('Q.slice(0,10).map(q=>q.id)'));
     await check(p,"!document.querySelector('main .q-feedback')&&!state.log.length");
     await tap(p,'下一题');await tap(p,'交卷');await tap(p,'确认交卷');await tap(p,'展开本页');
     await check(p,"document.querySelectorAll('.m34-question[open]').length===10&&state.log.length===0&&state.papers40[0].items.every(x=>['未答','待核对'].includes(x.status))");
     const stats=await p.evaluate("({graded:state.log.length,manual:session.rows.filter(q=>valid(q)&&q.kind==='short').length,held:session.rows.filter(q=>!valid(q)).length})");
     console.log('PASS local PDF, 778 rows, ordered 10-item submission, no AI calls',stats);
   }
   assert.deepEqual(errors,[]);
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
