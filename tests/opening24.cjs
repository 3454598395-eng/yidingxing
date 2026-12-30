'use strict';
// Record two real runs, keeping the presentation timestamps sent by Chrome.
// No inserted animation frames or other media assets.
const {chromium}=require('playwright-core'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),{execFileSync}=require('node:child_process');
(async()=>{
 const out=path.resolve('build/opening24');fs.mkdirSync(out,{recursive:true});
 const dir=fs.mkdtempSync(path.join(out,'take-'));
 const br=await chromium.launch({channel:'chrome',args:['--force-device-scale-factor=2']});
 try{
   const p=await br.newPage({viewport:{width:390,height:805},hasTouch:true,locale:'zh-CN',deviceScaleFactor:2,reducedMotion:'no-preference'});
   p.setDefaultTimeout(6900);
   const errors=[];
   p.on('pageerror',er=>errors.push(er.message));await p.route(/^https?:/,r=>{errors.push('network');r.abort()});
   await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction('db&&document.querySelector(".start-screen")');
   await p.evaluate("Opening.close();Scenes30.pick=()=>'knock';demo();Space.sample();b.name='临床医学 · 随堂练习';b.pos=3;render('首页')");
   await p.waitForTimeout(550);
   const cdp=await p.context().newCDPSession(p),frames=[];
   cdp.on('Page.screencastFrame',f=>{
      cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{});
      const name='s'+String(frames.length).padStart(5,'0')+'.jpg';
      fs.writeFileSync(path.join(dir,name),Buffer.from(f.data,'base64'));frames.push({name,t:f.metadata.timestamp});
   });
   await p.evaluate("Opening.play(true,true);Opening.drawAt(0)");
   await cdp.send('Page.startScreencast',{format:'jpeg',quality:97,maxWidth:780,maxHeight:1610,everyNthFrame:1});
   await p.waitForTimeout(138);
   await p.evaluate("Opening.play(true)");
   await p.waitForFunction("Number($('opening')?.dataset.strikes)>=2");
   await p.waitForTimeout(230);await p.touchscreen.tap(280,271);
   await p.waitForFunction("Number($('opening')?.dataset.strikes)>=3 && $('opening').dataset.replied");
   await p.waitForFunction("!$('opening')");
   await p.waitForTimeout(590);
   await p.evaluate("state.reading={theme:'dark'};Flow.style();render('首页')");
   await p.waitForTimeout(570);
   await p.locator('.xh-badge').tap();
   await p.waitForFunction("Number($('opening')?.dataset.strikes)>=2");
   await p.waitForFunction("!$('opening')");await p.waitForTimeout(230);
   assert.equal(await p.evaluate("page==='首页'&&!document.querySelector('nav').inert"),true);
   await cdp.send('Page.stopScreencast');await p.waitForTimeout(120);
   assert.deepEqual(errors,[]);assert(frames.length>90);
   const entry=x=>`file '${x.name}'\noption framerate 1000\n`;
   const ff=frames.map((x,i)=>entry(x)+`duration ${i+1<frames.length?Math.max(.001,frames[i+1].t-x.t).toFixed(5):.85}\n`).join('')+entry(frames.at(-1));
   fs.writeFileSync(path.join(dir,'frames.txt'),ff);
   execFileSync('ffmpeg',['-loglevel','error','-y','-f','concat','-safe','0','-i','frames.txt','-vf','fps=60,format=yuv420p','-c:v','libx264','-preset','fast','-crf','15','-movflags','+faststart',path.join(out,'opening.mp4')],{cwd:dir});
   console.log('PASS light, double knock, touch, third contact, handoff, dark replay from avatar, no network. Received frames',frames.length);
 }finally{await br.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(err=>{console.error(err);process.exitCode=1});

