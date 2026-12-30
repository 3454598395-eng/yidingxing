'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const br=await chromium.launch({channel:'chrome'});
 try{
 for(const motion of ['reduce','no-preference']){
  const p=await br.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:motion}),e=[];
  p.on('pageerror',x=>e.push(x.message));await p.route(/^https?:/,r=>{e.push('external');return r.abort()});
  await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);
  await p.waitForFunction("db&&document.querySelector('.forests44')");
  const ev=x=>p.evaluate(x);
  await ev(`(()=>{
    Opening.close();demo();
    const q=Q[0];
    b.rows=Q=Array.from({length:17},(_,i)=>({...q,n:i+1,id:'r'+i,star:false,stem:'样例'+(i+1)+'题',section:'单元'+(i+1)}));
    const entry=(row,ok,t)=>({id:row.id,ok,at:Date.now()+t,day:C.day(),elapsed:40000});
    state.log=Q.map((row,i)=>entry(row,false,i));
    for(const ok of [true,false,false,true,true,false])state.log.push(entry(Q[0],ok,40));
    state.log.push({...entry(Q[0],false,43),omitted40:true},entry(Q[0],null,44));
    render('首页');Forest44.open();Forest44.filter(2);
  })()`);
  const field=p.locator('.tools45 input');
  await field.fill('样例6题');assert.equal(await p.locator('.f44-row').count(),1);
  await ev("Forest44.locate(2,0)");
  assert.equal(await field.inputValue(),'','time tree must reset input and list together');
  assert.equal(await p.locator('.f44-row').count(),8);
  await ev('Forest44.filter(1);Forest44.locate(1,0)');
  const mark=await p.locator('.history45').getAttribute('aria-label');
  assert.equal(mark,'最近 5 次，从早到晚，答错，答错，答对，答对，答错');
  assert(await ev(`[...document.querySelectorAll('main .dream-face [data-dm]')].every(el=>getComputedStyle(el).animationName==='none'||getComputedStyle(el).animationPlayState==='paused')`));
  await ev("document.querySelector('.f44-go button').click();pick('A');submit();finish()");
  const props=await ev(`(()=>{let e=document.querySelector('.corrected45 [data-dm=upper]'),s=getComputedStyle(e);return [s.animationName,s.animationIterationCount]})()`);
  if(motion==='reduce')assert.equal(props[0],'none');else assert.deepEqual(props,['dm-cheer45','1']);
  await ev("document.querySelector('.revisit45').click()");
  assert(await ev("document.querySelector('.history45').ariaLabel.endsWith('答对')"));
  assert.deepEqual(e,[]);
  console.log('PASS',motion,'time-tree search reset, 5 valid grades in order, motion preference, quiet background, immediate return from feedback');
  await p.close();
 }
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
