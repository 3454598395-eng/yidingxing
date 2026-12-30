'use strict';
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const dir='build/source32';fs.mkdirSync(dir,{recursive:true});
 const br=await chromium.launch({channel:'chrome'}),errors=[];
 try{
   const p=await br.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
   p.setDefaultTimeout(7500);await p.route(/^https?:/,r=>{errors.push('external');r.abort()});p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);
   await p.waitForFunction('db&&document.querySelector("main.edition")');
   const cases=await p.evaluate(()=>{
     Opening.close();demo();
     const q=C.make({n:1,kind:'short',stem:'阅览室每天开放到几点？',ans:'九点半',opts:[]});
     q.booklet={page:7,n:'01',letter:'A',template:0,originalExplanation:'参考要点为九点半。',issues:[]};
     const bad=['【选项辨析】Ａ：应选，因为题干限定时间。\nＢ：排除，因为不符。','【选项辨析】A：九点。B：八点。','选项 A 正确，其他选项均不符合。','B 项应排除。','本题应选Ａ。','因此选 C。','Ａ．九点。','A：应选，因为时间一致。','其余选项均错误。','根据给定条件，故选B。','A：九点。\nB：十点。'];
     const good=['因为这是 C 反应蛋白的缩写，故选 C 反应蛋白。','A、B、C 表示三个分组，按字母排序。','A.1 这一段说明了编号规则。','根据原文的时间安排，阅览室在九点半关闭。','因为原文只给出要点，没有选项，无法对照其他选项。','因为标签中列出了维生素 A、B 和 C，注意区分大小写。','题干中的 A 型、B 细胞、HbA1c 和 DNA 都是术语。','根据样本 A 的标签，故选 A 型。','材料中同时出现 0.5 g、500 mg 和 10 mL。','因为题中给出了开放时间，应该依据文字要点判断。'];
     const check=(text,block,answer=q.ans)=>{const item={id:q.id,answer,explanation:text,uncertain:false,conflict:false};return {text,block,issue:Lab.assess(q,[[item]],{sources:[]},'standard').issue||''}};
     const results=[...bad.map(t=>check(t,true)),...good.map(t=>check(t,false)),check(good[0],true,'选项Ａ')];
     const choice={...q,kind:'single',opts:['甲','乙'],ans:'A'};
     if(Quality.absentChoices(choice,'A',bad[0]))throw Error('误报完整选择题');
     Q.splice(0,Q.length,q);drafts[q.id]={ans:q.ans,exp:bad[0],source:'测试草稿'};
     render('AI 核对');Lab.compare();
     if(!$('overlay').hidden||!$('msg').textContent.includes('没有可直接对照'))throw Error('草稿误入批量采纳');
     return results;
   });
   fs.writeFileSync(dir+'/cases.json',JSON.stringify(cases,null,2));
   for(const x of cases)assert.equal(!!x.issue,x.block,JSON.stringify(x));
   await p.fill('#exp','【判断依据】完整信息未列出，故选 A。');
   assert(await p.locator('#field31').isVisible());
   await p.locator('#field31').scrollIntoViewIfNeeded();await p.screenshot({path:dir+'/warning.png'});
   p.once('dialog',d=>d.dismiss());await p.getByRole('button',{name:/确认采纳/}).tap();
   assert(await p.evaluate("!Q[0].exp&&Q[0].ans==='九点半'&&!Q[0].verified"));
   assert.deepEqual(errors,[]);
   console.log('PASS',cases.length,'missing-option and terminology controls, normal choice allowed, prior draft blocked from batch, inline warning, cancel keeps source. 0 external requests');
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
