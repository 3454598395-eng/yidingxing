'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:'chrome'}),folder='build/film40';fs.mkdirSync(folder,{recursive:true});
 try{
   const p=await b.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',locale:'zh-CN'}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>{errors.push('network');r.abort()});
   p.setDefaultTimeout(24000);
   await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction("db&&document.querySelector('main.edition')");
   const stats=await p.evaluate(()=>{
     if(Year30.read(2025))throw Error('empty');
     state.log=Array.from({length:316},(_,i)=>({id:i%55,day:C.day(new Date(2025,0,1+i).getTime()),ok:i%3>0}));
     state.grove35=Array.from({length:7},(_,i)=>({kind:[0,2,3,8,9,5,1][i],end:new Date(2025,i,1,12).getTime(),ok:true}));
     Year30.open(2025);return Year30.read(2025);
   });
   assert.equal(stats.days,316);assert.equal(stats.total,316);
   const start=p.getByText('生成 15 秒年度短片',{exact:true});
   await start.click();await p.getByText(/^取消生成/).click();await start.waitFor();
   const [f]=await Promise.all([p.waitForEvent('download'),start.click()]);
   const file=path.join(folder,f.suggestedFilename());await f.saveAs(file);
   await p.evaluate(()=>{const f=document.createElement('input');f.type='file';f.id='replay40';document.body.appendChild(f)});
   await p.setInputFiles('#replay40',file);
   const video=await p.evaluate(async ()=>{
     const url=URL.createObjectURL(document.querySelector('#replay40').files[0]);
     const el=document.createElement('video');el.muted=true;el.playsInline=true;
     await new Promise((res,rej)=>{el.onloadeddata=res;el.onerror=()=>rej(Error('decode'));el.src=url});
     if(!Number.isFinite(el.duration))await new Promise(r=>{el.onseeked=r;el.currentTime=1e5});
     window.checkVideo=el;return [el.videoWidth,el.videoHeight,el.duration];
   });
   console.log(file,fs.statSync(file).size,video);
   assert.deepEqual(video.slice(0,2),[720,1280]);assert(video[2]>14.3&&video[2]<16);
   for(const sec of [3,8,14]){
     const data=await p.evaluate(async n=>{
       const el=window.checkVideo;await new Promise(r=>{el.onseeked=r;el.currentTime=n});
       const c=document.createElement('canvas');c.width=360;c.height=640;c.getContext('2d').drawImage(el,0,0,360,640);
       return c.toDataURL().split(',')[1];
     },sec);fs.writeFileSync(folder+'/'+sec+'.png',Buffer.from(data,'base64'));
   }
   assert.deepEqual(errors,[]);console.log('PASS empty, cancel, export, decode and seek. Offline, synthetic data only.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
