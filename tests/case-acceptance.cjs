'use strict';
// Run from project root after python3 build.py with Node, playwright-core and Chrome.
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const output=path.resolve(process.env.CASES_DIR||'build/cases');
const file=path.resolve(__dirname,'长病例练习.json');
const source=JSON.parse(fs.readFileSync(file,'utf8')).questions;
const rows=[],problems=[],requests=[];
fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  for(const [width,height] of [[430,839],[390,753],[375,667],[320,608],[412,850],[768,1000],[844,390],[1350,860]]){
   const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',deviceScaleFactor:1});
   p.setDefaultTimeout(5000);
   p.on('pageerror',err=>problems.push(err.message));
   await p.route(/^https?:/,r=>{requests.push(r.request().url());return r.abort()});
   const snap=async n=>{if(width===430)await p.screenshot({path:path.join(output,n+'.png'),animations:'disabled'})};
   const click=async name=>p.getByRole('button',{name}).first().click();
   await p.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);
   await p.waitForFunction('db && document.querySelector(".start-screen")');
   await click('导入题库');await p.setInputFiles('#file',file);await click('识别并预览');await click('确认入库');await click('保存名称');
   assert.equal(await p.evaluate('Q.length'),4);await snap('01-home');
   await click('开始练习');
   const readings=[];
   for(let i=0;i<source.length;i++){
    const q=source[i];
    await p.waitForFunction(i=>idx===i&&document.querySelectorAll('.opt').length===5,i);
    await p.evaluate(()=>document.fonts.ready);
    const r=await p.evaluate(()=>{
     let sel=s=>document.querySelector(s),rect=s=>sel(s).getBoundingClientRect();
     let read=rect('.q-reader'),button=rect('.q-move .primary'),last=rect('.opt:last-child');
     return {split:!!sel(".v-split"),caseScroll:sel(".v-source")?sel(".v-source").scrollHeight-sel(".v-source").clientHeight:0,width:innerWidth,height:innerHeight,question:idx+1,chars:session.rows[idx].stem.length,scroll:Math.ceil(Math.max(0,last.bottom-read.bottom)),buttonBottom:Math.round(button.bottom),buttonVisible:button.bottom<=innerHeight+.5&&button.top>=read.bottom-.5,outer:scrollY,overflow:sel('.q-reader').scrollWidth>sel('.q-reader').clientWidth+1||document.documentElement.scrollWidth>innerWidth+1};
    });
    assert.equal(r.chars,q.stem.length);assert.equal(r.overflow,false);assert.equal(r.buttonVisible,true);assert.equal(r.outer,0);
    rows.push(r);readings.push(r.scroll);
    if(i===3)await snap('03-long');
    if(r.split){
      await click('展开');await p.locator('.v-split.expanded').waitFor();
      await click('收起');await p.locator('.v-split:not(.expanded)').waitFor();
      await p.locator('.v-source').evaluate(e=>e.scrollTop=e.scrollHeight);
      if(i===3)await snap('04-options');
    }else if(r.scroll>0){
     await click('看选项');await p.waitForFunction("document.querySelector('.q-reader').scrollTop>0");
     if(i===3)await snap('04-options');
     await click('回题干');await p.waitForFunction("document.querySelector('.q-reader').scrollTop===0");
     await click('看选项');
    }
    for(const c of q.ans)await p.locator('.opt').nth(c.charCodeAt(0)-65).click();
    assert.equal(await p.evaluate('session.res[idx].v'),q.ans);
    if(i===2)await snap('02-multi');
    await click('提交答案');await p.locator('.q-feedback.ok').waitFor();
    assert.ok((await p.locator('.q-feedback').innerText()).includes(q.exp));
    assert.equal(await p.evaluate('window.scrollY'),0);
    if(i===0){
     await p.reload();await p.waitForFunction('db && Q.length===4');await click('继续练习');
     assert.deepEqual(await p.evaluate('[idx,session.res[0].v,state.log.length]'),[1,'C',1]);
    }else if(i===3){await click('查看结果')}else{await click('下一题')}
   }
   assert.ok((await p.locator('.metrics').first().innerText()).includes('4 / 4'));
   await snap('05-result');await p.reload();await p.waitForFunction('db && state.log.length===4');
   assert.ok(await p.evaluate('Q.length===4&&state.log.every(x=>x.ok)'));
   console.log(width,height,'PASS',readings);
   await p.close();
  }
  assert.deepEqual(problems,[]);assert.deepEqual(requests,[]);
  fs.writeFileSync(path.join(output,'cases.json'),JSON.stringify({chrome:browser.version(),rows,problems,requests},null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
