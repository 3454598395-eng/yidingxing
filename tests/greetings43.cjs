'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('node:url');
const out='build/checkDream';fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'chrome'});try{
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,timezoneId:'Asia/Shanghai',colorScheme:'light',locale:'zh-CN',serviceWorkers:'block'});
 const errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 await p.route(/^https?:/,r=>{errors.push('External request');return r.abort()});
 const ev=x=>p.evaluate(x),q=s=>p.locator(s),wait=n=>p.waitForTimeout(n),shot=async n=>p.screenshot({path:out+'/'+n+'.png'});
 const set=async hhmm=>{await p.clock.setFixedTime(new Date('2026-12-29T'+hhmm+':00+08:00'));await ev("window.dispatchEvent(new Event('focus'))")};
 await set('10:59');
 p.setDefaultTimeout(8200);
 await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);
 const face=q('main .dream-home .xh-badge');
 const identity=()=>ev(`(()=>{const svg=document.querySelector('#opening .xing-art');return svg?.dataset.mascot==='小梦'&&['corner','ribbon','wing','footL','footR'].every(k=>svg.querySelector('[data-joint='+k+']'))})()`);
 await q('#opening').waitFor();assert.equal(await q('#opening').getAttribute('data-sky'),'dawn');
 assert(await identity());await wait(440);await p.touchscreen.tap(180,366);await wait(135);assert.equal(await q('.xh-hint').innerText(),'小梦收到啦');
 await q('#opening').waitFor({state:'detached'});
 assert.match(await face.getAttribute('aria-label'),/小梦/);
 await face.tap();await q('#opening').waitFor();await q('.xh-skip').tap();
 assert(await ev("document.querySelector('main').inert===false"));assert.equal(await q('#opening').count(),0);
 console.log('PASS cold launch, responsive tap, natural transition, home replay, skip and focus restoration');
 await ev('window.ref43=document.querySelector("main .dream-home");window.pick43=Scenes30.pick');
 const configs=[['10:59','dawn','早上好','knock',1130],['11:00','noon','中午好','door',1470],['14:00','tea','下午好','stack',1800],['18:00','dusk','晚上好','peek',2250],['22:00','night','晚上好','nap',1360]];
 for(const [hour,period,greet,scene,t] of configs){
   await set(hour);assert(await ev("ref43===document.querySelector('main .dream-home')"));
   assert.equal(await q('main .dream-home').getAttribute('data-sky'),period);
   assert((await q('.dream-home small').innerText()).startsWith(greet));
   await ev(`Scenes30.pick=()=>'${scene}';Opening.play(true,true);Opening.drawAt(${t});for(const a of document.querySelector('#opening').getAnimations({subtree:true})){a.pause();a.currentTime=${t}}`);
   await wait(80);assert(await identity());
   assert.equal(await q('#opening').getAttribute('data-sky'),period);
   assert((await q('.dm-say').innerText()).startsWith(greet));
   assert.equal((await q('.dm-say').innerText()).includes('早点休息'),period==='night');
   assert.equal(await ev("document.querySelectorAll('svg [id^=xk-]').length===new Set([...document.querySelectorAll('svg [id^=xk-]')].map(x=>x.id)).size"),true);
   await shot(period);await ev('Opening.close()');await wait(110);
   await q('main .home-head').screenshot({path:out+'/'+period+'-home.png'});
 }
 console.log('PASS five timed home and launch greetings, no remount on period changes');
 assert(await ev(`['peek','sort','ai','year','lamp','goal','happy','medal','exam','offline'].every(k=>{const svg=decodeURIComponent(Scenes30.sprite(k).split(',')[1]);return svg.includes('data-mascot="小梦"')&&svg.includes('data-joint="ribbon"')&&!/NaN|undefined/.test(svg)})`));
 assert(await ev(`document.querySelector('.dream-face').dataset.mascot==='小梦'`));
 await ev("Scenes30.pick=()=>'wipe';Opening.play(true,true);Opening.drawAt(1320)");
 assert(await identity());await shot('wipe');await ev("Opening.close()");
 console.log('PASS folded paper identity across all six openings, ten secondary poses and home portrait');
 assert(await ev(`[4,5,10,11,13,14,17,18,21,22,23,0].map(h=>Dream43.at(h).key).join(',')==='night,dawn,dawn,noon,noon,tea,tea,dusk,dusk,night,night,night'`));
 assert(await ev(`(()=>{Scenes30.pick=pick43;let last;for(let i=0;i<200;i++){const cur=Scenes30.pick(Dream43.at(i%24).scene);if(!Scenes30.scenes[cur]||last===cur)return false;last=cur}return true})()`));
 await ev("Display41.choose('dark')");await wait(300);
 for(const [w,h] of [[320,568],[375,667],[430,932],[844,390],[820,1180]]){
   await p.setViewportSize({width:w,height:h});await wait(90);
   assert(await ev(`(()=>{const a=document.querySelector('.dream-copy small').getBoundingClientRect(),b=document.querySelector('.home-head .v-row,.tools42').getBoundingClientRect();return a.right<=b.left+1&&b.right<=innerWidth+1&&document.documentElement.scrollWidth<=innerWidth+1})()`),'header '+w);
   await ev("Opening.play(true,true);Opening.drawAt(2060)");await wait(70);
   assert(await ev(`['.dm-say','.xh-title','.xh-hint','.xh-skip'].every(s=>{const a=document.querySelector(s).getBoundingClientRect();return a.top>=0&&a.right<=innerWidth+1&&a.left>=-1&&a.bottom<=innerHeight+1})`),'opening '+w);
   if(w===320||w===844)await shot('dark-'+w);
   await ev("Opening.close()");
 }
 await p.emulateMedia({reducedMotion:'reduce'});await p.reload();await face.waitFor();await wait(400);assert.equal(await q('#opening').count(),0);
 await face.tap();assert.equal(await q('#opening').getAttribute('data-quiet'),'true');await q('.xh-skip').tap();
 assert.equal(await ev("document.querySelector('.dream-face').getAnimations({subtree:true}).length"),0);
 await ev("state.exam={};Opening.play(true)");assert.equal(await q('#opening').count(),0);
 assert.deepEqual(errors,[]);console.log('PASS midnight, non-repeat, phone, landscape, tablet, dark mode, reduced motion, exam protection and offline network guard');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
