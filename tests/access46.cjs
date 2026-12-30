'use strict';
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {pathToFileURL}=require('node:url');
const out=process.env.SHOTS46||'build/access46';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const br=await chromium.launch({channel:'chrome'});
 try {
  for(const [width,height] of [[320,610],[1024,760]]){
   const p=await br.newPage({viewport:{width,height},locale:'zh-CN',reducedMotion:'reduce',
     contrast:'more',colorScheme:width===320?'light':'dark',serviceWorkers:'block'});
   const errors=[];
   p.on('pageerror',error=>errors.push(error.message));
   await p.route(/^https?:/,route=>{errors.push('network');return route.abort()});
   p.setDefaultTimeout(6500);
   await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);
   await p.waitForFunction('db&&document.querySelector("main.edition")');
   await p.evaluate(()=>{
    Opening.close(); demo();
    state.textSize='large';
    b.name='资料整理 · '+('期末复习与易错点'.repeat(5));
    for(let i=0;i<5;i++){
     start('练习 '+(i+1),0,Q.slice(0,4));
     pick('B');jump(1);render('首页');
    }
    document.documentElement.style.setProperty('font-size','20px','important');
    Continue46.open();
   });
   const field=p.locator('.search46 input');
   await field.waitFor();
   await p.waitForTimeout(480);
   const screen=async label=>{
    const flow=await p.evaluate(()=>[...document.querySelectorAll('#continue46, .entry46, .list46,.line46,.bottom46,.filter46,.search46,.q-head,.q-reader')]
     .filter(el=>el.offsetWidth&&el.scrollWidth>el.clientWidth+1).map(el=>[el.className,el.clientWidth,el.scrollWidth]));
    assert.deepEqual(flow,[],label+' horizontal overflow '+width);
    await p.screenshot({path:path.join(out,width+'-'+label+'.png')});
   };
   assert.equal(await p.locator('.list46').evaluate(el=>getComputedStyle(el).animationName),'none');
   await field.focus();
   await field.fill('练习 ３');
   assert.equal(await p.locator('.entry46').count(),1);
   assert(await p.locator('.search46').evaluate(el=>parseFloat(getComputedStyle(el).outlineWidth)>=2));
   await screen('lookup');
   await p.keyboard.press('Escape');
   assert.equal(await field.inputValue(),'');
   assert.equal(await p.locator('.entry46').count(),5);
   await field.focus();await p.keyboard.press('Tab');
   const focus=await p.evaluate(()=>[document.activeElement.dataset.key,parseFloat(getComputedStyle(document.activeElement).outlineWidth)]);
   assert(focus[0]==='all'&&focus[1]>=2,JSON.stringify(focus));
   await p.keyboard.press('Tab');await p.keyboard.press('Enter');
   await p.waitForSelector('[data-key=pending][aria-pressed=true]');
   await screen('filters');
   await field.fill('练习 ３');
   await p.locator('[data-go=firstPending]').focus();
   await p.keyboard.press('Enter');
   await p.waitForSelector('.q-reader.large');
   assert(await p.evaluate(()=>idx===0&&session.mode==='练习 3'&&session.res[0].v==='B'&&!state.log.length));
   await screen('picked');
   assert.deepEqual(errors,[]);
   console.log('PASS '+width+' keyboard search, Escape, Tab, Enter, visible focus, increased contrast, reduced motion, 20px root, large question text');
   await p.close();
  }
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

