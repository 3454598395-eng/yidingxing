'use strict';
const {chromium}=require('playwright-core'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const br=await chromium.launch({channel:'chrome'}),errors=[];
 try{
   const p=await br.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   p.on('pageerror',e=>errors.push(e.message));
   await p.route(/^https?:/,r=>{errors.push('unexpected network');return r.abort()});
   await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);await p.waitForFunction("db&&document.querySelector('main.edition')");
   p.setDefaultTimeout(8000);
   const read=s=>p.evaluate(s),ok=async c=>assert(await read(c),c);
   const out='build/review31';fs.mkdirSync(out,{recursive:true});
   const result=await p.evaluate(()=>{
     Opening.close();demo();
     const q=C.make({stem:'下列哪个编号不在清单中？',opts:['甲','乙','丙','丁'],ans:'A'});
     const key=C.ABC.slice(0,4);
     const perm=xs=>xs.length<2?[xs]:xs.flatMap(k=>perm(xs.filter(x=>x!==k)).map(v=>[k,...v]));
     let mappings=0;
     const check=(a,b)=>{if(a!==b)throw Error(JSON.stringify({a,b}));mappings++};
     for(const order of perm([0,1,2,3])){
       const r={order},translate=t=>Flow.project(t,r),at=i=>key[order.indexOf(i)];
       const literal='维生素A、C反应蛋白、B细胞、HbA1c、AB型、IgG、ATP、DNA、500 mg、0.5 g';
       check(translate(literal),literal);
       check(translate('答案为AC。'), '答案为'+[at(0),at(2)].sort().join('')+'。');
       check(translate('故选 A、C。'),'故选 '+at(0)+'、'+at(2)+'。');
       check(translate('Ａ项正确，选项 B 不符。'),at(0)+'项正确，选项 '+at(1)+' 不符。');
       check(translate('【选项辨析】A：第一项。\nB：第二项。'),'【选项辨析】'+at(0)+'：第一项。\n'+at(1)+'：第二项。');
       for(const i of order)check(translate('故选 '+key[i]+'。'),'故选 '+at(i)+'。');
     }
     const test=(q,exp,answer=q.ans,style='standard')=>Lab.assess(q,[[{id:q.id,answer,explanation:exp,uncertain:false,conflict:false}]],{sources:[]},style);
     const variants=[
       [q,'【判断依据】因为该符号不在清单内，所以选择了例外项，正确答案：Ｂ。',true],
       [q,'【判断依据】这是一个例外项，符合所问，因此选 A。\n【选项辨析】\nA：排除，因为不在清单。',true],
       [q,'【判断依据】因为要反向判断，故选 A。\n【选项辨析】\nB：应选，只有该项符合。',true],
       [q,'【判断依据】本题要求选择正确说法，因此应选 A。',true],
       [q,'【判断依据】因为只有甲不在清单中，故选 A。B 项应当排除，不应选 B。',false],
       [q,'【判断依据】因为甲不在清单中，故选 A。\n【考试提醒】若改为问另一种情况，则应选 B。',false],
       [q,'【判断依据】因为甲不在清单中，故选 A。\n【选项辨析】\nA：错误，清单没有该项。\nB：正确，清单中包含乙。',false],
       [q,'【判断依据】因为只有甲不在清单，故选 A。\n【选项辨析】\nA：应选，清单不含此项。\nA：排除，清单包含甲。',true],
       [{...q,kind:'multi',ans:'AC'},'【判断依据】因为甲和丙不在原来的清单，正确答案为 A、C。',false],
       [{...q,kind:'multi',ans:'AC'},'【判断依据】因为甲和丙不在原来的清单，正确答案为 A、D。',true],
       [{...q,stem:'患者，20岁，材料编号 6。'},'【判断依据】患者30岁，所以应选 A。',true],
       [{...q,stem:'包装标签写着 5 mg，选择同一标签。'},'【判断依据】根据包装标签 5 g，故选 A。',true],
       [{...q,stem:'包装标签写着 5 mg，选择同一标签。'},'【判断依据】因为标签上 5 mg 等于 0.005 g，故选 A。',false]
     ];
     const results=variants.map(([q,e,block],i)=>({i,block,issue:test(q,e).issue}));
     return {mappings,results};
   });
   for(const r of result.results)assert.equal(!!r.issue,r.block,JSON.stringify(r));
   fs.writeFileSync(out+'/checks.json',JSON.stringify(result,null,2));
   console.log('PASS all 24 four-option orders, '+result.mappings+' projections with control strings; '+result.results.length+' local review cases including negative questions and control cases. No remote model.');
   await read(`Q.splice(0,Q.length,C.make({stem:'匹配第一个编号。',opts:['甲','乙','丙']}));render('AI 核对');AIReview.receive(Q[0],JSON.stringify({answer:'A',explanation:'第一个字是甲，因此应选 A。',uncertain:false}),'模型草稿',false,'deepseek-fixture')`);
   await ok("Migrate30.study(state).pendingAI[Q[0].id]?.model==='deepseek-fixture'&&Q[0].ans===''");
   await p.fill('#exp','选项乙是第二个字，因此故选 B。');await ok("!$('field31').hidden&&$('field31').innerText.includes('不一致')");
   await p.screenshot({path:out+'/issue.png'});p.once('dialog',d=>d.dismiss());await p.getByRole('button',{name:/确认采纳/}).tap();
   await ok("!Q[0].ans&&!Q[0].verified");
   await p.fill('#exp','题干问第一个编号，按排列顺序甲在首位，因此应选 A。');await ok("$('field31').hidden");
   await read(`window.previousCommit=IDBTransaction.prototype.commit;IDBTransaction.prototype.commit=function(){
      if(this.mode==='readwrite'){IDBTransaction.prototype.commit=window.previousCommit;this.abort();return}
      return window.previousCommit.call(this)
   }`);
   await p.getByRole('button',{name:/确认采纳/}).tap();
   await p.waitForFunction("!AIReview.busy()&&$('msg').innerText.includes('写入失败')");
   await ok("!Q[0].ans&&!Q[0].versions&&!!drafts[Q[0].id]&&$('exp').value.includes('甲在首位')&&!document.querySelector('main').inert");
   await p.getByRole('button',{name:/确认采纳/}).tap();
   await p.getByText('核对完成',{exact:true}).waitFor();
   await ok("Q[0].answerSource.includes('deepseek-fixture')&&Q[0].explanationSource==='人工修改'");
   await p.reload();await p.waitForFunction("db&&document.querySelector('main.edition')");await ok("Q[0].ans==='A'&&Q[0].answerSource.includes('DeepSeek')&&Q[0].explanationSource==='人工修改'");
   console.log('PASS reject conflicting edit, abort save without changes, retry and save corrected explanation, separate model answer and human explanation sources after reload.');
   await read("demo();start();pick('B');submit();jump(1);pick('A');render('首页');start('专项',0,[Q[2]]);pick('B');render('首页');Q[0].ans='B';Q.unshift(C.make({stem:'新题',opts:['甲','乙'],ans:'B'}));start()");
   await ok("!session.mode&&idx===2&&session.rows.length===7&&!session.res[0].v&&!session.res[1].done&&!session.res[1].v&&session.res[2].v==='A'&&state.log.length===1");
   await read("render('首页');Sessions31.select(b.paused31[0].token)");
   await ok("session.mode==='专项'&&session.res[0].v==='B'&&state.log.length===1");
   await read("finish();render('首页');Practice30.resume(true)");
   await ok("idx===2&&!session.mode&&Sessions31.size()===1&&session.res[2].v==='A'");
   await ok(`(()=>{const one=Q[0];one.exp='故选B。';if(!Quality.weak(one))return false;one.exp='乙在给定清单的最后一位，按先后顺序选择。';if(Quality.weak(one))return false;one.opts[1]=one.exp;if(!Quality.weak(one))return false;one.ans='A';return !Quality.weak(one)})()`);
   await read(`render('首页');window.resumeIdle31=window.requestIdleCallback;window.jobs31=[];
     window.requestIdleCallback=f=>jobs31.push(f);
     b.rows=Array.from({length:1800},(_,i)=>C.make({stem:'字卡'+i,opts:['甲','乙'],ans:'A',exp:'故选A。'}));
     render('首页');window.oldSummary31=document.querySelector('[data-checking31]');demo();`);
   await ok("!!oldSummary31&&!oldSummary31.isConnected&&Q.length===6");
   await read("for(const f of jobs31.splice(0))f({timeRemaining:()=>8});window.requestIdleCallback=undefined");
   await ok("!document.querySelector('[data-checking31]')&&document.querySelector('.ai-entry').innerText.includes('2 题缺答案')");
   await read("choose(state.banks.length-2)");
   await p.waitForFunction("document.querySelector('.ai-entry').innerText.includes('1800 题建议优化解析')");
   await read("Q[24].exp='甲位于列表的第一位，乙在末位。';render('首页')");
   await p.waitForFunction("document.querySelector('.ai-entry').innerText.includes('1799 题建议优化解析')");
   await read("window.requestIdleCallback=resumeIdle31;Q[99].ans='';render('首页')");
   await ok("!document.querySelector('[data-checking31]')&&document.querySelector('.ai-entry').innerText.includes('1 题缺答案')");
   console.log('PASS canceled idle work for previous subject; timer fallback, in-place edit, and missing-answer priority on a 1,800-item bank.');
   assert.deepEqual(errors,[]);
   console.log('PASS new questions, shifted ID, corrected answer, keep sibling selection, no repeat grade; cache invalidation for explanation, option and answer edits.');
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
