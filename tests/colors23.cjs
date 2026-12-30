'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{
 const dir=path.resolve('build/colors23');fs.mkdirSync(dir,{recursive:true});
 const br=await chromium.launch({channel:'chrome'});
 try{
  const p=await br.newPage({viewport:{width:390,height:844},hasTouch:true,locale:'zh-CN',reducedMotion:'no-preference'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5900);
  await p.route(/^https?:/,r=>{errors.push('unexpected network');r.abort()});
  await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction('!!db');
  const e=x=>p.evaluate(x),wait=t=>p.waitForTimeout(t),ok=async t=>assert(await e(t),t);
  const cdp=await p.context().newCDPSession(p),touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:['End','Cancel'].includes(type)?[]:[{x,y,id:1}]});
  await e("Opening.close();demo();state.appearance={accent:'blue'};render('首页')");
  const hues=[];
  for(const area of ['首页','题库','资料','复习','我的','练习']){
    hues.push(await p.evaluate(a=>{if(a==='练习')start();else render(a);return getComputedStyle(document.querySelector('main')).getPropertyValue('--hue').trim()},area));
    await wait(384);
  }
  assert(new Set(hues).size===6);console.log('PASS varied palette after legacy default, hues',hues.join(' / '));
  await e("render('我的');Space.style()");await wait(438);
  await ok("document.querySelectorAll('.color-row i').length===5&&$('vp-accent').value==='varied'");
  await p.screenshot({path:path.join(dir,'palette.png')});await p.selectOption('#vp-accent','blue');
  await ok("document.querySelectorAll('.color-row i').length===1");
  await e('Space.apply()');await wait(360);await ok('document.documentElement.dataset.accent==="blue"');
  await p.reload();await p.waitForFunction("!!db&&document.documentElement.dataset.accent==='blue'");
  await e("Opening.close();state.appearance={accent:'varied'};render('首页')");
  console.log('PASS explicit accent selection, preview and persistence');
  for(const m of ['flip','tabs','stretch']){
    await p.evaluate(m=>{Opening.close();state.dock=m;render('首页');save()},m);await wait(540);
    const nav=p.locator('nav'),b=await nav.boundingBox(),y=b.y+b.height*.48,left=b.x+b.width*.13,right=b.x+b.width*.89;
    await touch('Start',left,y);await touch('Move',right,y);await wait(133);await touch('Cancel');await wait(514);
    await ok("page==='首页'&&document.querySelector('nav [aria-current]').ariaLabel==='首页'");
    await touch('Start',left,y);await touch('Move',right,y);await wait(105);await touch('Move',b.x+b.width*.5,y);await wait(180);
    await ok("page==='首页'");await touch('End');await wait(520);
    await ok("page==='资料'&&document.querySelector('nav [aria-current]').ariaLabel==='资料'");
    await p.screenshot({path:path.join(dir,m+'.png')});
    await p.evaluate(()=>{for(const i of [0,3,4])document.querySelectorAll('nav button')[i].click()});
    await wait(534);await ok("page==='我的'&&document.querySelectorAll('nav [aria-current]').length===1");
    await p.reload();await p.waitForFunction(m=>!!document.querySelector('nav[data-style='+m+']'),m);
    console.log('PASS',m,'touch reversal, cancel, current page, 3 rapid taps, reload');
  }
  for(const [width,height] of [[320,568],[360,640],[390,753],[430,839]]){
    await p.setViewportSize({width,height});await e("Opening.close();render('我的');Dock.studio()");await wait(470);
    for(const key of ['stretch','tabs','flip','ink','lens','islands']){
      await p.evaluate(k=>Dock.preview(k),key);
      await ok(`(()=>{const panel=$('overlay').firstElementChild,apply=panel.querySelector('.primary'),b=apply.getBoundingClientRect();return b.bottom<=innerHeight+1&&b.bottom<=panel.getBoundingClientRect().bottom+1&&!panel.scrollTop&&panel.scrollWidth<=panel.clientWidth+1})()`);
    }
    await e('dismiss()');await wait(235);
  }
  console.log('PASS all six choices and Apply visible without scrolling at four portrait sizes');
  assert.deepEqual(errors,[]);
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
