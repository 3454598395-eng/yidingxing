'use strict';
// Compare the same local fixture on successive single-file builds. Main-thread
// JS + forced style/layout, no FPS claims. Each run gets a new browser profile.
const {chromium}=require('playwright-core'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const br=await chromium.launch({channel:'chrome'});
 try{
 const p=await br.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>{errors.push('network');return r.abort()});
 const file=path.resolve(process.argv[2]||'index.html');
 await p.goto(pathToFileURL(file).href);await p.waitForFunction("db&&document.querySelector('main.edition')");
 const n=Number(process.env.SIZE||10000);
 await p.evaluate(async n=>{
   Opening.close();demo();
   b.rows=Array.from({length:n},(_,i)=>C.make({n:i+1,section:'分组 '+(i%23),stem:'第 '+(i+1)+' 条记录。'+'请仔细阅读材料，选择与给定信息一致的选项。'.repeat(5),opts:['红色','绿色','灰色','黄色'],ans:'B',exp:i%8===0?'故选B。':'【判断依据】因为给定色卡的第 '+(i+1)+' 项为绿色，所以选择 B 项。\n【选项辨析】A：红色和给定色卡不同。\nB：绿色与给定色卡一致。\nC：灰色明度不同。\nD：黄色与绿色不同。'}));
   const day=C.day();
   state.log=Array.from({length:n*3},(_,i)=>({id:b.rows[i%n].id,day,at:Date.now()-i,ok:i%3!==0}));
   render('题库');
   await new Promise((r,f)=>{const t=save();t.oncomplete=r;t.onabort=f});
 },n);
 const data=await p.evaluate(async()=>{
   const counts={},timings={},next=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   const put=IDBObjectStore.prototype.put;let writes=0;
   IDBObjectStore.prototype.put=function(x,k,...rest){if(k==='main')writes++;return put.call(this,x,k,...rest)};
   async function bench(name,f){
     await next();
     const before=writes,t=performance.now();f();void document.body.offsetHeight;
     (timings[name]??=[]).push(+(performance.now()-t).toFixed(2));counts[name]=(counts[name]||0)+writes-before;
   }
   let readyMs;
   for(let i=0;i<7;i++){
     for(const s of ['首页','整理中心','复习','题库','我的']){
       await bench(s,()=>render(s));
       if(s==='首页'&&!i){
         const wait=performance.now();
         while(document.querySelector('[data-checking31]')){
           if(performance.now()-wait>15000)throw Error('summary did not settle');
           await next();
         }
         if(!document.querySelector('.ai-entry').innerText.includes(Math.ceil(Q.length/8)+' 题建议优化解析'))throw Error('wrong summary');
         readyMs=+(performance.now()-wait+timings[s][0]).toFixed(2);
       }
     }
   }
   await bench('开始顺序',()=>start());
   for(let i=1;i<=7;i++){await bench('切题',()=>jump(i));pick('A')}
   for(let i=0;i<5;i++){
     await bench('练习回首页',()=>render('首页'));
     await bench('恢复',()=>Practice30.resume(true));
   }
   return {timings,summaryMs:readyMs,mainWrites:counts,selected:session.res[7].v,logs:state.log.length,weak:Lab.groups?Lab.groups(Q).weak.length:Q.filter(q=>Quality.weak(q)).length};
 });
 assert.deepEqual(errors,[]);assert.equal(data.logs,n*3);assert.equal(data.selected,'A');assert.equal(data.weak,Math.ceil(n/8));
 const median={};for(const [k,v] of Object.entries(data.timings)){const set=v.slice(v.length>1?1:0).sort((a,b)=>a-b),m=set.length>>1;median[k]=+((set[m]+set[(set.length-1)>>1])/2).toFixed(2)}
 console.log(JSON.stringify({version:path.basename(file),browser:br.version(),n,metric:'ms synchronous render + layout; exclude first for repeated routes',median,...data}));
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
