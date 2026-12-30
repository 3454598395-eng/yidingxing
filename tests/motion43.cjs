'use strict';
// Measure real rAF intervals, never seek animations, throttle the display or
// use the deterministic preview clock. This measures the browser, not phone Hz.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
(async () => {
 const browser=await chromium.launch({channel:'chrome'});
 try {
  const p=await browser.newPage({viewport:{width:430,height:932},deviceScaleFactor:2,isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:/,r=>{errors.push('Unexpected network');return r.abort()});
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForSelector('main .dream-home .xh-badge');
  await p.waitForSelector('#opening',{state:'detached'});
  const names=await p.evaluate(()=>Object.keys(Scenes30.scenes));
  assert.equal(names.length,6);
  for (const name of names) {
   const metrics=await p.evaluate(scene=>new Promise((resolve,reject)=>{
    const pick=Scenes30.pick;
    const badge=document.querySelector('main .dream-home .xh-badge');
    const times=[];
    let frame;
    const tick=now=>{times.push(now);frame=requestAnimationFrame(tick)};
    Scenes30.pick=()=>scene;
    const start=performance.now();
    badge.click();
    Scenes30.pick=pick;
    const overlay=document.querySelector('#opening');
    if(!overlay||overlay.dataset.scene!==scene||!overlay.querySelector('[data-mascot="小梦"]'))return reject(new Error('No mascot '+scene));
    const limit=setTimeout(()=>reject(new Error('Opening did not finish '+scene)),9000);
    document.addEventListener('ydx-opening-end',()=>{
     clearTimeout(limit);
     cancelAnimationFrame(frame);
     const total=performance.now()-start;
     requestAnimationFrame(()=>{
      if(document.querySelector('#opening')||badge.closest('[inert]')||!badge.isConnected||getComputedStyle(badge).opacity!=='1')return reject(new Error('The home portrait is not usable'));
      const gaps=times.slice(1).map((t,n)=>t-times[n]).sort((a,b)=>a-b);
      const ms=t=>Number(t.toFixed(2));
      const at=q=>ms(gaps[Math.ceil(gaps.length*q)-1]);
      resolve({ms:ms(total),intervals:gaps.length,median:at(.5),p95:at(.95),max:at(1),over25:gaps.filter(g=>g>25).length});
     });
    },{once:true});
    frame=requestAnimationFrame(tick);
   }),name);
   assert(metrics.ms>3000&&metrics.intervals>0);
   console.log('PASS',name,JSON.stringify(metrics));
  }
  for (const name of names) {
   await p.evaluate(k=>{Scenes30.pick=()=>k},name);
   await p.locator('main .dream-home .xh-badge').tap();
   await p.waitForSelector('#opening[data-scene="'+name+'"]');
   await p.waitForTimeout(160);
   await p.touchscreen.tap(226,300);
   await p.waitForSelector('#opening[data-replied="true"]',{timeout:1550});
   await p.locator('.xh-skip').tap();
   await p.waitForSelector('#opening',{state:'detached',timeout:1500});
   assert(await p.evaluate(()=>!document.querySelector('main .dream-home .xh-badge').closest('[inert]')));
  }
  assert.deepEqual(errors,[]);
  console.log('PASS repeated touch response, skip and immediate replay on all six scenes. Desktop Chrome at 430 x 932, DPR 2.');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
