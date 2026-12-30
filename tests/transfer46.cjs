'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const out=process.env.SHOTS46||'build/transfer46';fs.mkdirSync(out,{recursive:true});
(async()=>{
 const br=await chromium.launch({channel:'chrome'});
 try{
  const errors=[];
  async function boot(width,height,source){
    const p=await br.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:true,isMobile:width<800,serviceWorkers:'block',locale:'zh-CN'});
    p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>{errors.push('request');return r.abort()});p.on('dialog',d=>d.accept());
    const html=path.resolve(source||process.env.APP||'index.html');
    if(process.env.FROM_46){
      const version=source?(process.env.PREV_VERSION||'4.7'):'4.8';
      assert(fs.readFileSync(html,'utf8').includes('医定行　·　'+version));
      console.log('Isolated offline page',width,version);
    }
    p.setDefaultTimeout(6500);await p.goto(pathToFileURL(html).href);await p.waitForFunction('db&&document.querySelector("main.edition")');await p.evaluate('Opening.close()');
    return p;
  }
  const A=await boot(375,792,process.env.FROM_46),B=await boot(1024,768),a=s=>A.evaluate(s),b=s=>B.evaluate(s);
  await a(`demo();b.name='备份测试';
    const body46=Array.from({length:32},(_,i)=>'记录 '+(i+1)+'　上午阅读小组，先找到原始资料，在记录中核对同一行的时间和编号。').join('\\n');
    for(const q of Q.slice(0,2)){q.material=body46;q.stem=body46+'\\n请核对不同段落。'}
    start('整卷自测',0,Q.slice(0,2));jump(1);pick('A');pick('C')`);
  await A.locator('.flag46').tap();
  const at=async(p,scroll=false)=>p.locator('main .v-source').evaluate((el,go)=>{
    const n=el.firstElementChild.firstChild,offset=n.textContent.indexOf('记录 18');
    const range=document.createRange();range.setStart(n,offset);range.setEnd(n,offset+1);
    const top=()=>range.getBoundingClientRect().top-el.getBoundingClientRect().top;
    if(go)el.scrollTop+=top()-3;
    return Math.round(top());
  },scroll);
  const first=await at(A,true);await A.waitForTimeout(350);
  if(process.env.FROM_46)await A.waitForFunction("!document.getElementById('msg')?.textContent");
  await A.screenshot({path:out+'/before.png'});
  await a("render('首页');start('专项',0,Q.slice(2,5));pick('A');render('首页');Backup30.form('full')");
  assert(await a("b.paused31[0].res[1].casePos46?.offset>0"));
  const exported=A.waitForEvent('download');await A.locator('#bkForm .primary').tap();
  const file=await (await exported).path();
  await b('Backup30.form()');await B.locator('#bkFile').setInputFiles({name:'练习.ydx',mimeType:'application/octet-stream',buffer:fs.readFileSync(file)});
  await B.locator('#bkForm .primary').tap();await B.waitForFunction("!!$('bkReview')");
  assert(await b("!state.banks.length&&$('bkReview').innerText.includes('2 组练习草稿')"));
  await B.locator('#bkReview .primary').tap();await B.waitForFunction("b?.draft30&&!$('bkReview')");
  await B.reload();await B.waitForFunction("db&&b?.draft30");await b("Opening.close()");
  await B.locator('.s30-resume-mode').tap();await B.locator('[data-key=paper]').tap();await B.locator('.run31-pick').tap();
  await B.waitForTimeout(370);const final=await at(B);
  await B.screenshot({path:out+'/after.png'});
  assert(Math.abs(final-first)<=3,'reading offset '+first+' -> '+final);
  assert(await b("idx===1&&session.res[1].review40&&session.res[1].v==='AC'&&state.log.length===0&&b.paused31[0].res[0].v==='A'&&!document.querySelector('main .q-feedback')"));
  assert.deepEqual(errors,[]);console.log('PASS 375 to 1024, full file download and preview, 2 independent drafts, same paragraph',first,final,'unsubmitted AC and flag preserved');
  await b("render('首页');Practice30.options(); window.fail46=true; const orig46=IDBObjectStore.prototype.put; IDBObjectStore.prototype.put=function(val,k){if(window.fail46&&k==='main'){window.fail46=false;throw Error('fixture')}return orig46.apply(this,arguments)}");
  await B.locator('.active46 .run31-remove').tap();await B.waitForTimeout(220);
  assert(await b("!!$('continue46')&&!$('continue46').inert&&Sessions31.total()===2&&b.draft30.mode==='整卷自测'&&!document.querySelector('.undo46')"));
  await B.reload();await B.waitForFunction("db&&b?.draft30");assert(await b("Sessions31.total()===2&&b.draft30.res[1].v==='AC'"));
  console.log('PASS failed progress removal reverts and preserves review flag and answers across reload');
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
