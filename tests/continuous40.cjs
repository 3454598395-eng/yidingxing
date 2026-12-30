'use strict';
// Stress the app's actual save and resume paths without injecting storage results.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const br=await chromium.launch({channel:'chrome'});
 try{
 const p=await br.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>{errors.push('network');return r.abort()});
 const ready=async()=>{await p.waitForFunction("db&&document.querySelector('main.edition')");await p.evaluate('Opening.close()')};
 await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);await ready();
 await p.evaluate(async()=>{
   demo();state.log=[];state.examOptions={practice:false};
   b.rows=Array.from({length:1200},(_,i)=>C.make({n:i+1,stem:'测试序号 '+(i+1),section:'分区 '+(i%8),kind:'single',opts:['甲','乙','丙','丁'],ans:'A',exp:'示例'}));
   render('首页');await new Promise((r,f)=>{const t=save();t.oncomplete=r;t.onabort=f});start();
 });
 for(let k=0;k<4;k++){
   const result=await p.evaluate(async ({k,stride})=>{
     for(let i=k*250;i<(k+1)*250;i++){
       if(idx!==i)throw Error('index '+idx+' vs '+i);
       pick(i%5===0?'B':'A');submit();
       if(!session.res[i].done||state.log.length!==i+1)throw Error('save '+i);
       jump(i+1);
       if((i+1)%stride===0)await new Promise(r=>requestAnimationFrame(r));
     }
     pick('D');return state.log.length;
   },{k,stride:Number(process.env.STRIDE||1)});
   assert.equal(result,(k+1)*250);await p.reload();await ready();
   const data=await p.evaluate(()=>{
     Practice30.resume(true);
     return [idx,session.res[idx].v,state.log.length,state.log.filter(x=>x.ok).length,new Set(state.log.map(x=>x.id)).size,session.res.filter(x=>x.done).length];
   });
   console.log(data);assert.deepEqual(data,[result,'D',result,result*.8,result,result]);
 }
 assert.deepEqual(errors,[]);console.log('PASS 1000 graded, four reloads, drafts saved, 800 correct, 200 wrong, no duplicate grades');
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
