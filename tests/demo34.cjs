'use strict';
// Film the actual offline page with an isolated profile and an included sample.
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const dir=path.resolve('build/demo34');fs.mkdirSync(dir,{recursive:true});
 const browser=await chromium.launch({channel:'chrome'});
 try{
   const page=await browser.newPage({viewport:{width:430,height:932},isMobile:true,hasTouch:true,deviceScaleFactor:2});
   page.setDefaultTimeout(6600);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route(/^https?:/,r=>{errors.push('outbound');return r.abort()});
   const pause=(ms=900)=>page.waitForTimeout(ms);
   const tap=async(name,t)=>{await page.getByRole('button',{name,exact:typeof name==='string'}).tap();await pause(t)};
   await page.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);
   await page.waitForFunction('db&&document.querySelector("main.edition")');
   if(await page.locator('.xh-skip').isVisible())await page.locator('.xh-skip').tap();
   await page.locator('body>main:not([inert])').waitFor();
   const stop=await require('./capture30.cjs')(page,dir,'自测');
   await pause(1000);await tap('导入题库');
   await page.setInputFiles('#file',path.resolve(__dirname,'选项辨析.json'));await pause();
   await tap(/^识别并预览/,1200);await tap('确认入库',1250);
   const field=page.locator('#bankName34');await field.fill('第一周随堂测验');await pause();
   await tap('保存名称',1500);await tap('练习方式',1420);
   for(const k of ['order34','feedback34']){
     await page.locator('#overlay input[name="'+k+'"][value="1"]').tap();await pause(1150);
   }
   await tap('开始自测',1300);
   for(let i=0;i<3;i++){
     const matches=await page.evaluate(()=>{const q=session.rows[idx];return q.ans.split('').map(x=>q.opts[C.ABC.indexOf(x)])});
     for(const text of i===1?[await page.locator('main .opt').first().innerText()]:matches){
       if(i===1)await page.locator('main .opt').first().tap();
       else await page.locator('main .opt').filter({hasText:text}).tap();
       await pause(750);
     }
     assert.equal(await page.locator('main .q-feedback,main .correct,main .mistake').count(),0);
     if(!i){await tap('答题卡',1110);await tap('关闭',500)}
     if(i<2)await tap('下一题',1030);
   }
   await tap('检查并交卷',1530);await tap('确认交卷',1850);
   assert(await page.evaluate(()=>page==='结果'&&state.log.length===3));
   await tap('展开本页',850);
   for(let i=0;i<3;i++){
     await page.evaluate(()=>window.scrollBy({top:innerHeight*.55,behavior:'smooth'}));await pause(1600);
   }
   await stop();
   assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
