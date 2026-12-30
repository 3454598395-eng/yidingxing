'use strict';
// A browser frame-timing trace. Not a native device benchmark.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const fs=require('node:fs'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 const br=await chromium.launch({channel:'chrome'});
 try{
   const p=await br.newPage({viewport:{width:430,height:839},hasTouch:true,locale:'zh-CN',reducedMotion:'no-preference'});
   const issues=[];
   p.on('pageerror',e=>issues.push(e.message));await p.route(/^https?:/,r=>{issues.push('network');r.abort()});
   await p.goto(pathToFileURL(path.resolve('index.html')).href);
   await p.waitForFunction("db&&document.querySelector('nav button')");await p.evaluate('Opening.close()');
   await p.evaluate("demo();Space.sample();b.pos=3;render('首页')");
   await p.waitForTimeout(920);
   const rows=await p.evaluate(async()=>{
     const rows=[],frame=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(performance.now())));
     async function watch(name,css){
       let prev=await frame(),start=prev,el=document.querySelector(css);
       if(!el)throw Error('Missing control '+css);
       const elapsed=[];
       el.click();
       const handler=performance.now()-prev;
       while(prev-start<510){
         const now=await frame();elapsed.push(+(now-prev).toFixed(1));prev=now;
       }
       const sorted=elapsed.slice().sort((a,b)=>a-b);
       rows.push({name,handlerMs:+handler.toFixed(1),medianMs:sorted[Math.floor(.5*sorted.length)],p95Ms:sorted[Math.ceil(.95*sorted.length)-1],over50:elapsed.filter(t=>t>50).length,elapsed});
       await new Promise(resolve=>setTimeout(resolve,160));
     }
     const next=async (name,tab)=>watch(name,'nav [data-slot="'+tab+'"]');
     await next('题库',1);await watch('封面回首页','.library-line:nth-of-type(2) .bank-entry');
     await watch('进入练习','.hero .primary');await watch('展开病例','.v-expand');
     await watch('收起病例','.v-expand');await watch('选择一项','.opt:nth-child(1)');
     await watch('修改选择','.opt:nth-child(2)');await watch('提交答案','.q-move button');
     await watch('从练习返回','.q-head button');await next('资料',2);
     await watch('弹窗展开','.s-more');await watch('弹窗关闭','#overlay header button');
     await next('复习',3);await next('我的',4);await next('回首页',0);
     return rows;
   });
   assert.deepEqual(issues,[]);
   const all=rows.flatMap(x=>x.elapsed).sort((a,b)=>a-b),version=br.version();
   const summary={version,frames:all.length,medianMs:all[Math.floor(.5*all.length)],p95Ms:all[Math.ceil(.95*all.length)-1],over50:all.filter(t=>t>50).length};
   fs.mkdirSync('build/v22',{recursive:true});
   fs.writeFileSync('build/v22/frames.json',JSON.stringify({summary,rows},null,2));
   console.log(JSON.stringify(summary));for(const r of rows)console.log(r.name,r.handlerMs,r.p95Ms,r.over50);
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

