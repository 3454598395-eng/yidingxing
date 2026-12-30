'use strict';
// Read real character rectangles. Capturing the same scrollTop after rotation
// would put an entirely different sentence on screen.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('url');
const out=process.env.SHOTS46||'build/place46';fs.mkdirSync(out,{recursive:true});
(async()=>{
 const br=await chromium.launch({channel:'chrome'});
 try{
 for(const timed of [false,true]){
  const p=await br.newPage({viewport:{width:320,height:640},isMobile:true,hasTouch:true,locale:'zh-CN',reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>{errors.push('request');return r.abort()});
  const ev=s=>p.evaluate(s),wait=(n=340)=>p.waitForTimeout(n),src=p.locator('main .v-source');
  p.setDefaultTimeout(5500);
  const ready=async()=>{await p.waitForFunction('db&&document.querySelector("main.edition")');await ev('Opening.close()');await wait()};
  const snap=name=>p.screenshot({path:path.join(out,(timed?'exam':'split')+'-'+name+'.png')});
  await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);await ready();
  await ev(`demo();{
    const text=Array.from({length:30},(_,i)=>'第 '+(i+1)+' 段　观察记录已归档，按时间核对本次资料与上一次的不同，并回到下方的选项作答。').join('\\n');
    Q.slice(0,2).forEach((q,i)=>{q.material=text;q.stem=text+'\\n第 '+(i+1)+' 问，请核对记录。';q.caseTag='read46';q.highlights=['观察记录','本次资料']});
    save();start('${timed?'考试':'长材料'}',0,Q.slice(0,2),{questions:false,mix:false,minutes:45})
  }`);
  await src.waitFor();await wait();
  const known=move=>src.evaluate((el,move)=>{
   const text=el.firstElementChild,index=text.textContent.indexOf('第 16 段');
   const w=document.createTreeWalker(text,NodeFilter.SHOW_TEXT);let n,off=index;
   while(n=w.nextNode()){if(n.length>off)break;off-=n.length}
   const r=document.createRange();r.setStart(n,off);r.setEnd(n,off+1);
   const dy=()=>r.getBoundingClientRect().top-el.getBoundingClientRect().top;
   if(move)el.scrollTop+=dy()-4;
   return Math.round(dy());
  },move);
  const check=async phase=>{
   await wait();const top=await known(false);console.log(phase,top);
   await snap(phase);
   if(!process.env.OBSERVE)assert(top>=-9&&top<=37,'Lost passage during '+phase+' at '+top);
  };
  await known(true);await check('start');
  await p.setViewportSize({width:892,height:412});await check('rotate');
  await ev('jump(1)');await check('next');
  if(timed)await p.locator('button.flag46').count()&&await p.locator('button.flag46').tap();
  await ev("pick('A');pick('C');Practice30.capture();Practice30.change()");
  await wait();await p.reload();await ready();
  if(!timed)await p.locator('.s30-resume button.primary').tap();
  await check('resume');
  await p.setViewportSize({width:390,height:844});await check('portrait');
  if(!timed){
   await ev("(state.appearance??={}).font0=21;Practice30.capture();quiz(true)");
   await check('font');
  }
  if(!process.env.OBSERVE){
   assert(await ev("idx===1&&session.res[1].v==='AC'&&state.log.length===0"));
   if(timed)assert(await ev('session.res[1].review40'));
  }
  await src.evaluate(e=>e.scrollTop=e.scrollHeight);await wait();
  await p.setViewportSize({width:320,height:640});await wait();
  if(!process.env.OBSERVE)assert(await src.evaluate(e=>Math.abs(e.scrollTop+e.clientHeight-e.scrollHeight)<3));
  assert.deepEqual(errors,[]);await p.close();
  if(!process.env.OBSERVE)console.log('PASS',timed?'timed':'practice','same paragraph at rotation, shared item, cold resume, return to portrait and bottom edge');
 }
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
