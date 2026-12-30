'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
   const p=await b.newPage({viewport:{width:375,height:730},hasTouch:true,isMobile:true});
   const errors=[];p.on('pageerror',x=>errors.push(x.message));await p.route(/^https?:/,r=>{errors.push('network');r.abort()});
   p.setDefaultTimeout(6500);
   await p.goto(pathToFileURL(path.resolve('index.html')).href);
   let last=await p.getAttribute('#opening','data-scene');
   await p.locator('.xh-skip').tap();
   await p.evaluate("state.reading={theme:'paper',intro:false,size:'compact',swipe:false};save()");
   await p.waitForTimeout(149);
   for(let i=0;i<4;i++){
     await p.reload();
     await p.waitForFunction("db&&document.querySelector('main.edition')");
     const next=await p.getAttribute('#opening','data-scene');assert(next);assert.notEqual(last,next);last=next;
     await p.locator('.xh-skip').tap();
     assert(await p.evaluate("state.reading.theme==='paper'&&state.reading.swipe===false&&state.reading.size==='compact'"));
     await p.locator('nav button').last().tap();
     await p.getByRole('button',{name:'外观与快捷操作'}).first().tap();
     assert.equal(await p.locator('#xh-on,#flow-intro').count(),0);
     await p.getByRole('button',{name:'完成',exact:true}).last().tap();
     await p.waitForTimeout(205);
   }
   const data=await p.evaluate(()=>{
     const seq=Array.from({length:150},()=>Scenes30.pick());
     return {kinds:new Set(seq).size,repeated:seq.some((x,i)=>x===seq[i-1])};
   });
   assert.deepEqual(data,{kinds:6,repeated:false});
   for(const k of ['knock','door','peek','nap','stack','wipe']){
     await p.evaluate(k=>{Scenes30.pick=()=>k;Opening.play(true,true);for(let i=0;i<3160;i+=35)Opening.drawAt(i);Opening.close();Opening.play(true)},k);
     await p.touchscreen.tap(197,342);
     assert(await p.evaluate("document.querySelector('#opening').dataset.replied==='true' && !document.querySelector('#opening').innerHTML.includes('NaN')"));
     await p.locator('.xh-skip').tap();
     assert(await p.evaluate("!$('opening')&&!document.querySelector('main').inert"));
   }
   assert.deepEqual(errors,[]);console.log('PASS six random openings, no consecutive repeat across four reloads and 150 draws; all interactive, legacy opt-out retired, paper / compact / no swipe preserved; no network.');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
