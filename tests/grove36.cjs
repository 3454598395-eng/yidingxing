'use strict';
// Run against the packaged offline entry, in a throwaway Chrome profile.
// No private study records or network resources.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
   const out='build/grove36';fs.mkdirSync(out,{recursive:true});
   const page=await browser.newPage({viewport:{width:430,height:932},hasTouch:true,isMobile:true,deviceScaleFactor:2,locale:'zh-CN'});
   const wait=ms=>page.waitForTimeout(ms),e=x=>page.evaluate(x),ok=async exp=>assert(await e(exp),exp);
   const tap=name=>page.getByRole('button',{name,exact:true}).last().tap();
   const shot=async name=>{await wait(520);await page.screenshot({path:out+'/'+name+'.png'})};
   const errors=[];
   page.on('pageerror',x=>errors.push(x.message));
   await page.route(/^https?:/,r=>{errors.push(r.request().url());r.abort()});
   await page.addInitScript(()=>{
     let paints=0;
     const original=CanvasRenderingContext2D.prototype.clearRect;
     CanvasRenderingContext2D.prototype.clearRect=function(...args){
       if(this.canvas.parentElement?.classList.contains('g-scene'))paints++;
       return original.apply(this,args);
     };
     window.fxFrames=()=>paints;
   });
   page.setDefaultTimeout(6000);
   await page.goto(pathToFileURL(path.resolve('index.html')).href);
   await page.waitForFunction('db&&document.querySelector("main.edition")');
   await e('Opening.close()');await wait(580);
   await page.locator('main .g-home').tap();await shot('dawn');
   const signature=()=>e("$('g35Scene').toDataURL('image/webp',.25).slice(-1350)");
   const initial=await signature();
   await ok("document.querySelectorAll('.g-trees img').length===12&&Array.from(document.querySelectorAll('.g-trees img')).every(x=>x.naturalWidth>650)");
   await page.mouse.move(342,348);await page.mouse.down();await page.mouse.move(80,365,{steps:8});await page.mouse.up();
   await ok("document.querySelector('.g-pickhead strong').textContent==='云杉'");
   await shot('spruce');assert.notEqual(initial,await signature());
   await tap('银杏');await wait(100);await tap('红枫');await tap('玉兰');await tap('蓝花楹');await tap('杏花');
   await wait(690);assert.equal(initial,await signature());
   await ok("document.querySelectorAll('.g-scene canvas').length===2");
   await tap('预览生长');await wait(540);assert.notEqual(initial,await signature());
   await tap('结束预览');await wait(150);assert.equal(initial,await signature());
   await ok('!state.sprout35&&!state.grove35?.length');
   await tap('晨光，切换至落日');await tap('红枫');await shot('sunset');
   await tap('落日，切换至月夜');await tap('蓝花楹');await shot('moon');
   const mature=await signature();await tap('预览生长');await shot('bud');await wait(1500);await shot('branch');await wait(1250);await shot('bloom');
   await page.waitForFunction("$('g35Preview').getAttribute('aria-pressed')==='false'");
   assert.equal(mature,await signature());
   await ok("!state.sprout35&&!state.grove35?.length");
   console.log('PASS six trees, swipe, interrupted switches, four stages, preview is isolated from the study log.');
   await tap('开始专注 · 25 分钟');await tap('净屏');await shot('quiet');
   await ok("document.querySelector('.g35-sheet.g-quiet')&&$('g35Clock').textContent");
   await page.touchscreen.tap(180,490);await tap('暂停');
   await wait(550);const frames=await e('fxFrames()');await wait(530);assert.equal(frames,await e('fxFrames()'));
   await tap('继续');await wait(800);assert(await e('fxFrames()')>frames);
   await tap('收起去学习');await wait(420);const count=await e('fxFrames()');
   await wait(390);assert.equal(count,await e('fxFrames()'));
   await page.locator('main .g-home').tap();
   await ok("document.querySelector('.g35-sheet').dataset.sky==='2'&&state.sprout35.kind===5");
   await e('state.sprout35.from-=15*60000;Grove35.tick()');await shot('active');
   await tap('净屏');
   await e('state.sprout35.from-=11*60000;Grove35.tick();Grove35.tick()');await shot('harvest');
   await ok("state.grove35?.length===1&&!state.sprout35&&!document.querySelector('.g35-sheet.g-quiet')");
   await tap('去看我的杏林');await shot('first');
   await page.locator('.g-print48').first().tap();
   await ok("$('g35TreeNote').textContent.includes('刷题 · 25 分钟')&&document.querySelector('.g-print48').getAttribute('aria-pressed')==='true' ");
   await shot('recall');
   console.log('PASS immersion and return, no repaint after pause or close, selected sky retained, one settlement.');
   await e(`for(let i=1;i<=35;i++){
     const now=new Date();now.setHours(0,0,0,0);now.setDate(now.getDate()-i);
     const at=+now+(360+i*37%690)*60000;
     const r=GroveModel.start({...GroveModel.standard,tag:['药理学','病理学','阅读','复习'][i%4],kind:i%6,minutes:[25,35,15,50][i%4]},at);
     state.grove35.unshift(GroveModel.finish(r,at+60*60000))
   }`);
   await tap('年');await shot('year');
   await page.locator('.g-print48').first().focus();
   await ok("$('g35TreeNote').dataset.picked==='0'");
   await page.keyboard.press('ArrowRight');await ok("$('g35TreeNote').dataset.picked==='1'");
   await shot('island');
   console.log('PASS tap a tree for its recorded tag and duration, browse by keyboard in a full collection.');
   await tap('月夜，切换至晨光');await tap('周');await shot('week');
   await page.locator('.g-chart button').last().tap();
   await ok("$('g35Bar').textContent.includes('分钟')");
   await tap('成就');await shot('medals');
   await tap('种树');await tap('再种一棵');
   for(const [width,height] of [[320,568],[375,667],[390,844],[430,932],[932,430],[834,1194],[1440,900]]){
     await page.setViewportSize({width,height});
     for(const i of [0,1,2,0]){
       await e('Grove35.switchTo('+i+')');await wait(80);
       await ok("['.g-body','.g-layout','.g-content'].every(k=>{let q=document.querySelector(k);return q.scrollWidth<=q.clientWidth+1})");
       await ok("$('g35Scene').width>250&&$('g35Scene').height>200");
     }
     await ok("$('g35Start').getBoundingClientRect().bottom<=innerHeight+1");
   }
   await page.setViewportSize({width:430,height:932});await tap('关闭');await wait(330);
   await page.emulateMedia({reducedMotion:'reduce'});
   await page.locator('main .g-home').tap();await wait(350);
   await ok("!$('g35Preview')");
   const reduced=await e('fxFrames()');await wait(480);assert.equal(reduced,await e('fxFrames()'));
   assert.deepEqual(errors,[]);
   console.log('PASS 7 viewport sizes, stats and medals, reduced motion, no HTTP or page errors.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

