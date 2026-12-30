'use strict';
// Crop three independent, running copies to their bottom controls. The labels
// belong to the showcase only. The animation is produced by the app itself.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),{execFileSync}=require('node:child_process');
(async()=>{
 const out=path.resolve('build/docks23');fs.mkdirSync(out,{recursive:true});
 const dir=fs.mkdtempSync(path.join(out,'clip-')),file=path.join(dir,'show.html');
 const frames=[],errors=[],url=pathToFileURL(path.resolve('index.html')).href;
 const labels=[['stretch','01','伸缩标签'],['flip','05','翻面选中'],['tabs','07','抽屉书签']];
 fs.writeFileSync(file,`<!doctype html><html lang="zh-CN"><meta charset=utf-8><style>
 *{box-sizing:border-box}body{margin:0;background:#f5f5f7;color:#202026;font-family:-apple-system,"PingFang SC",sans-serif}
 .crop{height:116px;overflow:hidden;position:relative}iframe{position:absolute;left:0;bottom:0;border:0;width:430px;height:902px}
 header{font-size:17px;font-weight:600;display:flex;align-items:center;gap:11px;padding:21px 31px 3px}
 header b{font-weight:600;font-size:14px;color:#787781;font-variant-numeric:tabular-nums}
 section{margin:0 0 12px}footer{display:flex;justify-content:space-between;align-items:center;margin:26px 32px 0;padding-top:13px;border-top:1px solid #dedee2;color:#655f6a;font-size:13px}
 </style>${labels.map(([mode,num,name])=>`<section><header><b>${num}</b>${name}</header><div class="crop"><iframe src="${url}" name="${mode}"></iframe></div></section>`).join('')}
 <footer><b>医定行 3.1</b><span>我的　›　底栏动效</span></footer></html>`);
 const br=await chromium.launch({channel:'chrome',args:['--force-device-scale-factor=2']});
 try{
   const p=await br.newPage({viewport:{width:430,height:622},deviceScaleFactor:2,hasTouch:true,locale:'zh-CN',reducedMotion:'no-preference'});
   p.on('pageerror',x=>errors.push(x.message));await p.route(/^https?:/,r=>{errors.push('network');r.abort()});
   await p.goto(pathToFileURL(file).href);
   const views=labels.map(x=>p.frame({name:x[0]}));assert(views.every(x=>x));
   const wait=t=>p.waitForTimeout(t),both=f=>Promise.all(views.map(f));
   await both(f=>f.waitForFunction('db&&document.querySelector("nav button")',null,{timeout:7900}));
   await both(f=>f.evaluate(mode=>{
     Opening.close();state.dock=mode;render('首页');
     // Isolate the bottom rail – remove the cropped-off content from the demo.
     const style=document.createElement('style');style.textContent='body main{visibility:hidden!important}';
     document.head.append(style);
   },f.name()));await wait(850);
   const cdp=await p.context().newCDPSession(p);
   cdp.on('Page.screencastFrame',f=>{
     cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{});
     const name='dock'+String(frames.length).padStart(5,'0')+'.jpg';
     fs.writeFileSync(path.join(dir,name),Buffer.from(f.data,'base64'));frames.push({name,t:f.metadata.timestamp});
   });
   await cdp.send('Page.startScreencast',{format:'jpeg',quality:96,everyNthFrame:1});
   await wait(895);
   for(const i of [1,4,2,3,0,2,1,4,3,2]){
     const samples=await both(f=>f.evaluate(i=>new Promise(resolve=>{
       const nav=document.querySelector('nav'),btns=[...nav.querySelectorAll('button')];
       const rect=nav.getBoundingClientRect();
       const pose=()=>nav.dataset.style==='flip'?btns[i].lastElementChild.style.transform:nav.dataset.style==='tabs'?btns[i].lastElementChild.style.transform:nav.querySelector('.d-focus').getAttribute('x');
       let t=performance.now(),arr=[pose()];btns[i].click();
       function next(){
         arr.push(pose());if(performance.now()-t<502)return requestAnimationFrame(next);
         const slots=btns.map(x=>x.getBoundingClientRect());
         resolve({page,arr,mode:nav.dataset.style,current:nav.querySelector('[aria-current]').dataset.slot,
          separated:slots.every((r,j)=>r.width>=44&&r.height>=44&&(!j||slots[j-1].right<r.left+.2)),selected:btns[i].ariaLabel,
          w:rect.width,h:rect.height});
       }
       requestAnimationFrame(next);
     }),i));
     for(const r of samples){
       assert(r.page===r.selected&&+r.current===i&&r.separated,JSON.stringify(r));
       assert(new Set(r.arr).size>=4,JSON.stringify(r));
       if(r.mode==='flip')assert(r.arr.some(t=>{const a=Number(t.match(/(-?\d+\.?\d*)deg/)[1]);return a>18&&a<169}));
     }
     if(i===2&&!fs.existsSync(path.join(dir,'shot'))){
       fs.writeFileSync(path.join(dir,'shot'),'1');
       await p.screenshot({path:path.join(out,'docks.png')});
       fs.writeFileSync(path.join(out,'motion.json'),JSON.stringify(samples,null,2));
     }
     await wait(330);
   }
   await cdp.send('Page.stopScreencast');assert.deepEqual(errors,[]);assert(frames.length>60);
   const timeline=frames.map((f,i)=>"file '"+f.name+"'\noption framerate 1000\nduration "+(i+1<frames.length?frames[i+1].t-f.t:1.35)+"\n").join('');
   fs.writeFileSync(path.join(dir,'frames.txt'),timeline+"file '"+frames.at(-1).name+"'\noption framerate 1000\n");
   execFileSync('ffmpeg',['-loglevel','error','-y','-f','concat','-safe','0','-i','frames.txt','-vf','fps=60,pad=ceil(iw/2)*2:ceil(ih/2)*2,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','15','-movflags','+faststart','-an',path.join(out,'docks.mp4')],{cwd:dir});
   console.log('PASS 3 synchronized rails, 10 switches each, distinct intermediate samples, X-axis rotation, current page and hit boxes.',frames.length,'captured frames.');
 }finally{await br.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1})
