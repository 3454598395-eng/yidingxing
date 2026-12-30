'use strict';
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const out=process.env.OUT||'build/scenes44';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try {
 for(const [width,height,mode] of [[390,844,'light'],[320,640,'light'],[430,932,'dark'],[1024,768,'light']]){
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,isMobile:width<700,locale:'zh-CN',reducedMotion:'reduce',colorScheme:mode,serviceWorkers:'block'});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
 await p.route(/^https?:/,r=>{errs.push('network');return r.abort()});
 p.setDefaultTimeout(5000);
 await p.clock.setFixedTime(new Date(mode==='light'?'2026-12-29T09:32:12+08:00':'2026-12-29T23:32:10+08:00'));
 const ev=x=>p.evaluate(x),q=s=>p.locator(s).first(),tap=async s=>{await q(s).tap();await p.waitForTimeout(200)};
 const capture=async name=>{
   await p.waitForTimeout(210);
   const overflow=await ev("Array.from(document.querySelectorAll('html,main,#forest44,.f44-sheet,.forests44,.dream-home,.home-head,.f44-ledger,.f44-group,.f44-row')).filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+1).map(n=>n.className+' '+n.scrollWidth+'/'+n.clientWidth)");
   if(overflow.length)console.log('overflow',width,name,overflow);
   await p.screenshot({path:path.join(out,width+'-'+name+'.png')});
 };
 await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction("db&&document.querySelector('main.edition')");await ev("Opening.close()");
 assert.equal(await ev('page'),'首页');
 assert.deepEqual(await ev("[...document.querySelectorAll('nav .d-hit')].map(x=>x.ariaLabel)"),['刷题','教务','学习通','题库','资料','复习','我的']);
 await capture('welcome');await tap('.f44-home');await capture('empty');await tap('.f44-sheet header button');
 await ev("demo();Display41.choose('"+mode+"');render('首页')");await capture('home');
 await ev(`(()=>{
 const q=Q[0];b.rows=Array.from({length:20},(_,i)=>({...q,id:C.id(),n:String(i+1),kind:['single','multi','tf','short'][i%4],stem:'模拟练习 '+(i+1)+' · '+q.stem,star:i%4===1}));
 const event=(q,ok,at)=>({id:q.id,day:C.day(at),at,ok,elapsed:84000});
 state.log=b.rows.flatMap((q,i)=>{
    const t=Date.now()-(i<7?0:10*86400000);
    return [event(q,i%3!==1,t-86400000),...(i%5?[event(q,i%3!==1,t)]:[])];
 }).sort((a,b)=>a.at-b.at);
 render('首页');
 })()`);
 await tap('.f44-home');await capture('forest');
 await tap('.plus48');await capture('zoom');await tap('.reset48');await tap('.periods48 button:first-child');
 await capture('today');await tap('.f44-ledger button:nth-child(2)');await capture('red');await require('./tree48.cjs')(p,1);await capture('detail');
 assert.equal(await ev("document.querySelectorAll('.f44-row.selected').length"),1);
 await tap('.f44-go button');assert.equal(await ev("session.mode"),'做题森林');assert.equal(await ev('session.rows.length'),1);assert.deepEqual(errs,[]);console.log('PASS',width,mode);
 await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

