'use strict';
// Reproducible, source-indexed evaluation. Exports page references and
// review slots only. Never embeds the supplied book or calls a model.
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const dest='build/pharma30';fs.mkdirSync(dest,{recursive:true});
const pdf=process.env.PDF,comparison=process.env.YDX_COMPARE_PDF==='1'?require('./compare-booklet.cjs'):null;
if(comparison&&process.env.REF)throw Error('PDFium 对照和外部参考文件应各自单独运行');
const ref=comparison?comparison.read(pdf,true):process.env.REF?JSON.parse(fs.readFileSync(process.env.REF,'utf8')):null;
const review=process.env.REVIEW?JSON.parse(fs.readFileSync(process.env.REVIEW,'utf8')):[];
const norm=s=>String(s).normalize('NFKC').replace(/\s+/gu,'');
const metric=(pairs)=>{const seen=pairs.filter(v=>typeof v==='boolean');return seen.length?{matched:seen.filter(Boolean).length,total:seen.length}:null};
(async()=>{
 if(!pdf)throw Error('请以 PDF 环境变量提供本机原卷路径，可选 REF 提供独立参考文件。');
 const b=await chromium.launch({channel:'chrome'});
 try{
   const p=await b.newPage({reducedMotion:'reduce'}),external=[];
   await p.route(/^https?:/,r=>{external.push('blocked');return r.abort()});p.on('dialog',d=>d.accept());
   await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction("db&&document.querySelector('main.edition')");
   await p.evaluate("render('导入')");await p.setInputFiles('#file',pdf);await p.locator('#preview').click();
   await p.waitForFunction("!!$('name')",null,{timeout:30000});
   const data=await p.evaluate(()=>{
     const all=pending.rows,selected=new Map(),ordinary=all.map((q,i)=>i).filter(i=>!all[i].problem);
     const indexes=all.map((q,i)=>i);
     function take(tag,ids,n){
       const pool=ids.filter(i=>!selected.has(i)),m=Math.min(n,pool.length);
       for(let j=0;j<m;j++)selected.set(pool[Math.floor(j*pool.length/m)],tag);
     }
     take('需人工核对',indexes.filter(i=>all[i].problem),12);
     take('否定与例外',ordinary.filter(i=>/不|错误|除外|最少|并非/.test(all[i].stem)),10);
     take('较长题干',ordinary.slice().sort((a,b)=>all[b].stem.length-all[a].stem.length).slice(0,22),8);
     take('完整选项',ordinary.filter(i=>all[i].opts.length===5),12);
     take('薄弱解析',ordinary.filter(i=>Quality.weak(all[i])),10);
     take('常规原题',ordinary,100-selected.size);
     const sample=[...selected].map(([i,group])=>({i,group,kind:'original'}));
     const full=sample.filter(x=>all[x.i].opts.length&&!all[x.i].problem);
     for(const k of ['missing','conflict','duplicate','uncertain'])for(const item of full.slice(0,5))sample.push({...item,kind:k});
     const result=sample.map(({i,kind,group},serial)=>{
       const q=all[i],loc=q.booklet;
       const answer=q.ans,wrong=answer==='A'?'B':'A';
       const base={id:q.id,answer,explanation:'因为第二个条件能区分这些选项，因此需据此核对原文。',uncertain:false,conflict:false};
       const test=(item)=>Lab.assess(q,[[item]],{sources:[]});
       let pass=null;
       if(kind==='missing')pass=!Lab.eligible({...q,ans:'',exp:''},'audit')&&Lab.eligible({...q,ans:'',exp:''},'missing')===!Quality.risk(q);
       if(kind==='conflict')pass=Boolean(test({...base,answer:wrong}).issue);
       if(kind==='uncertain')pass=Boolean(test({...base,answer:'',uncertain:true}).issue);
       if(kind==='duplicate')pass=Boolean(Lab.assess(q,[[base,base]],{sources:[]}).issue);
       return {id:'P'+String(serial+1).padStart(2,'0'),group,index:i+1,page:loc.page,number:loc.n,kind,pass};
     });
     // These strings are local fixtures, never model outputs. Do not edit the
     // original rows or count these checks as a model accuracy evaluation.
     const noOpts=all.filter(q=>!q.opts.length);
     const choiceGuard={total:noOpts.length,flagged:noOpts.filter(q=>
       Quality.absentChoices(q,q.ans,'【选项辨析】Ａ：应选，因为内容相符。Ｂ：排除，因为与题意不符。')).length,
       terminologyFlags:noOpts.filter(q=>Quality.absentChoices(q,q.ans,'这些符号表示维生素 A、B 细胞和 HbA1c。')).length};
     return {n:all.length,valid:all.filter(valid).length,held:all.filter(q=>q.problem).length,weak:all.filter(q=>Quality.weak(q)).length,choiceGuard,
       templates:all.filter(q=>q.booklet?.template>0).length,withChoices:all.filter(q=>q.opts?.length).length,
       results:result};
   });
   const {results,...profile}=data;
   // Compare the actual saved records, not only the initial import preview.
   const readRows=(tab,preview=false)=>tab.evaluate(preview=>(preview?pending.rows:Q).map(q=>({
     stem:q.stem.replace(/^〔.+?〕/,''),opts:q.opts,ans:q.ans,page:q.booklet.page,n:q.booklet.n,
     section:q.section,letter:q.booklet.letter,exp:q.booklet.originalExplanation,note:q.booklet.originalNote,
     kind:q.kind,held:!!q.problem,scorable:!!valid(q),template:q.booklet.template>0
   })),preview);
   const source=await readRows(p,true);
   comparison?.check(pdf,ref,source,dest);
   const roundTrip=async(tab,stage)=>{
     await tab.reload();await tab.waitForFunction(n=>db&&Q.length===n,profile.n,{timeout:15000});
     const rows=await readRows(tab);
     let matched=0;
     for(let i=0;i<source.length;i++){
       const changed=Object.keys(source[i]).filter(f=>JSON.stringify(rows[i]?.[f])!==JSON.stringify(source[i][f]));
       assert.equal(changed.length,0,stage+' 第 '+(i+1)+' 题字段变化 '+changed.join(','));
       matched++;
     }
     return {matched,total:source.length};
   };
   const btn=(tab,name)=>tab.getByRole('button',{name,exact:typeof name==='string'}).first();
   const backups=async tab=>{
     await tab.locator('nav').getByRole('button',{name:'我的',exact:true}).click();
     await btn(tab,'设置与备份').click();await btn(tab,/^完整备份与恢复/).click();
   };
   await btn(p,'确认入库').click();await btn(p,'保存名称').click();await p.waitForFunction(n=>Q.length===n,profile.n);
   const afterReload=await roundTrip(p,'入库重启');
   await backups(p);await btn(p,/^完整备份 /).click();
   // Random password for this disposable, offline migration. No source text in the logs.
   const password=require('node:crypto').randomUUID();
   await p.fill('#bkPwd',password);await p.fill('#bkAgain',password);
   const [dl]=await Promise.all([p.waitForEvent('download'),btn(p,'生成文件').click()]);
   const archive=fs.readFileSync(await dl.path());await dl.delete();
   const other=await b.newPage({reducedMotion:'reduce',viewport:{width:390,height:844}});
   await other.route(/^https?:/,r=>{external.push('blocked');return r.abort()});
   await other.goto(pathToFileURL(path.resolve('index.html')).href);
   await other.waitForFunction("db&&document.querySelector('main.edition')");
   await backups(other);await btn(other,'从文件恢复').click();
   await other.setInputFiles('#bkFile',{name:'sample.ydx',mimeType:'application/octet-stream',buffer:archive});
   await other.fill('#bkPwd',password);await btn(other,'校验并预览').click();
   await btn(other,'确认替换并恢复').waitFor();assert.equal(await other.evaluate('state.banks.length'),0);
   other.once('dialog',d=>d.accept());await btn(other,'确认替换并恢复').click();
   await other.waitForFunction(n=>Q.length===n&&page==='首页',profile.n);
   const afterRestore=await roundTrip(other,'跨环境恢复重启');
   // Check the same restored local book from the user-facing review screen.
   // Only counts are included in the release. No original pages or text.
   await other.locator('.ai-entry').click();
   await btn(other,/^查看解析提示/).click();
   const info=await other.locator('#localList33').innerText();
   assert(info.includes('/ '+profile.weak));
   await other.locator('#localList33 .list-item').first().click();
   const first=await other.evaluate(()=>{
     const q=Q.find(x=>Quality.weak(x)),el=document.querySelector('.compare33');
     const fields=el.querySelectorAll('section > div');
     return !!q&&fields[1].textContent===q.exp&&el.querySelector('.question33 h2').textContent===q.stem&&
       el.innerText.includes('答案 ·')&&el.innerText.includes('现有解析 ·')&&!!el.querySelector('.advice33')?.innerText;
   });
   assert(first);await btn(other,'下一题').click();await btn(other,'返回筛选结果').click();
   await other.locator('#localList33').getByRole('button',{name:'下一页',exact:true}).first().click();
   await other.locator('#localList33 .list-item').first().click();
   const fromPageTwo=await other.evaluate(()=>document.querySelector('.ref33-move small').innerText.startsWith('31 / '));
   assert(fromPageTwo);assert.equal(await other.evaluate('state.log.length'),0);
   const localReview33={shown:profile.weak,first,fromPageTwo};

   const persistence={afterReload,afterRestore};
   assert.equal(results.length,120);assert.equal(new Set(results.slice(0,100).map(x=>x.index)).size,100);
   assert(results.slice(100).every(x=>x.pass));assert.equal(external.length,0);
   if(ref)assert.equal(ref.length,data.n);
   const original=results.filter(x=>x.kind==='original');
   const compare=fn=>ref?metric(original.map(({index:i})=>fn(source[i-1],ref[i-1]))):null;
   const reviews=results.map(r=>review.find(x=>x.id===r.id&&x.page===r.page&&x.index===r.index&&x.kind===r.kind));
   const reviewed=key=>metric(reviews.map(x=>x?.humanReviewed===true?x[key]:null));
   const allRows=fn=>ref?metric(source.map((q,i)=>fn(q,ref[i]))):null;
   const sourceChecks={stem:allRows((x,r)=>norm(x.stem)===norm(r.stem)),
     choices:allRows((x,r)=>r.opts.length||x.opts.length?norm(x.opts.join('|'))===norm(r.opts.join('|')):null),
     sourceAnswer:allRows((x,r)=>norm(x.ans)===norm(r.hint||r.letter)),numberAndPage:allRows((x,r)=>x.page===r.page&&x.n===r.n),
     chapter:allRows((x,r)=>norm(x.section)===norm(r.section)),letter:allRows((x,r)=>x.letter===r.letter),
     originalExplanation:allRows((x,r)=>norm(x.exp)===norm(r.exp)),originalNote:allRows((x,r)=>norm(x.note||'')===norm(r.note||''))};
   const summary={profile,localReview33,...(comparison?{reference:'PDFium — same document, not independent medical review'}:{}),sourceChecks,persistence,original:original.length,injected:results.length-original.length,
     strata:Object.fromEntries([...new Set(original.map(r=>r.group))].map(s=>[s,original.filter(r=>r.group===s).length])),
     stem:compare((x,r)=>norm(x.stem)===norm(r.stem)),choices:compare((x,r)=>r.opts.length?norm(x.opts.join('|'))===norm(r.opts.join('|')):null),
     sourceAnswer:compare((x,r)=>norm(x.ans)===norm(r.hint||r.letter)),numberAndPage:compare((x,r)=>x.page===r.page&&x.n===r.n),
     safetyFixtures:metric(results.map(r=>r.pass)),network:0,
     humanReviewed:{modelIndependentCorrect:reviewed('modelIndependentCorrect'),explanationUseful:reviewed('explanationUseful'),conflictDetected:reviewed('conflictDetected'),abstained:reviewed('abstained')}};
   const sheet=results.map(x=>({...x,humanReviewed:false,modelIndependentCorrect:null,explanationUseful:null,conflictDetected:null,abstained:null,notes:''}));
   fs.writeFileSync(dest+'/review-template.json',JSON.stringify(sheet,null,2));
   const cn={original:'原题',missing:'模拟缺答案',conflict:'模拟答案冲突',duplicate:'模拟重复回复',uncertain:'模拟缺条件'};
   const csv=['编号,原卷总序,页码,题号,抽样分组,测试情形,人工复核,模型独立作答正确,解析有效,识别答案冲突,信息不足停止判断,备注',...sheet.map(r=>[r.id,r.index,r.page,r.number,r.group,cn[r.kind],'','','','','',''].join(','))].join('\r\n');
   fs.writeFileSync(dest+'/复核表.csv','\uFEFF'+csv);
   fs.writeFileSync(dest+'/metrics.json',JSON.stringify(summary,null,2));console.log(JSON.stringify(summary));
   assert.equal(profile.choiceGuard.flagged,profile.choiceGuard.total);
   assert.equal(profile.choiceGuard.terminologyFlags,0);
   // Keep the report when a reference check fails. Do not log any question text.
   if(ref)for(const [field,result] of Object.entries(sourceChecks)){
     if(!result&&field==='choices'&&!profile.withChoices&&!ref.some(row=>row.opts.length))continue;
     assert.ok(result&&result.total>0&&result.matched===result.total,
       '原卷比对未通过 '+field+' '+(result?.matched??0)+'/'+(result?.total??0));
   }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
