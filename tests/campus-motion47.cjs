'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright-core');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
   const p=await browser.newPage({viewport:{width:430,height:932},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'no-preference'});
   const errors=[];
   await p.route(/^https?:/,r=>{errors.push(r.request().url());return r.abort()});
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);
   await p.waitForFunction("db&&document.querySelector('main.edition')");
   await p.evaluate(`Opening.close();window.hits47=[];document.addEventListener('pointerdown',e=>hits47.push(e.target.closest('[data-section]')?.dataset.section||null),true)`);
   const wait=n=>p.waitForTimeout(n);
   await wait(450);
   let touched=0;
   for(const ms of [25,65,95,135,170,210,255,325,390,50,120,210]){
     await p.evaluate("render('首页')");await wait(380);
     await p.locator('nav [aria-label=学习通]').tap();
     await wait(ms);
     const pt=await p.evaluate(()=>{const el=document.querySelector('[data-section=course]');if(!el)return;
       const r=el.getBoundingClientRect(),x=r.x+r.width*.5,y=r.y+r.height*.5;
       return x>0&&x<innerWidth&&document.elementFromPoint(x,y)?.closest('[data-section]')===el?[x,y]:null;
     });
     assert(pt,'course segment available during transition');
     await p.touchscreen.tap(...pt);await wait(415);
     const [hit,selected]=await p.evaluate(()=>[window.hits47.at(-1),document.querySelector('[data-section][aria-pressed=true]')?.dataset.section]);
     console.log('sample',ms,Math.round(pt[0]),hit,selected);
     assert.equal(hit,'course','segment moved during acquisition');
     assert.equal(selected,'course','tapped course must open course');touched++;
     await p.locator('nav [aria-label=教务]').tap();
     await wait(ms);
     const point=await p.locator('[data-section=schedule]').boundingBox();
     assert(point);
     await p.touchscreen.tap(point.x+point.width/2,point.y+point.height/2);
     await wait(284);
     assert.equal(await p.getAttribute('[data-section=schedule]','aria-pressed'),'true');
     touched++;
   }
   assert.equal(touched,24);assert.deepEqual(errors,[]);
   console.log('PASS',touched,'segment touches during or after tab changes matched their pointer-down target');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

