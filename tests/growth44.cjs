'use strict';
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const dest=process.env.OUT||'build/growth44';
fs.mkdirSync(dest,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 for(const width of [320,390,1024]){
  const p=await browser.newPage({viewport:{width,height:width===320?640:844},colorScheme:width===1024?'dark':'light',isMobile:width<700,hasTouch:true,locale:'zh-CN',reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:/,r=>{errors.push('network');return r.abort()});p.setDefaultTimeout(6000);
  await p.clock.setFixedTime(new Date('2026-12-30T10:18:00+08:00'));
  await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);
  await p.waitForFunction("db&&document.querySelector('main.edition')");
  const ev=exp=>p.evaluate(exp);
  const click=async selector=>{await p.locator(selector).first().tap();await p.waitForTimeout(150)};
  const shot=async name=>{await p.waitForTimeout(260);await p.screenshot({path:path.join(dest,width+'-'+name+'.png')})};
  await ev("Opening.close();demo();render('首页')");
  await ev(`(()=>{
   const t=Date.now();const base=b.rows[0];
   const other={...b,id:'bk2',name:'临床医学 · 药理学期末复习与易错题整理',rows:[]};
   b.name='基础练习';state.banks.push(other);
   const row=(i,star)=>({...base,star,starAt48:t,id:'test'+i,n:String(i),stem:'练习题 '+i+' · '+base.stem});
   b.rows=[row(1,true)];other.rows=Array.from({length:24},(_,i)=>row(i+2,i===1));
   const hit=(q,ok,time,at=t)=>({id:q.id,day:C.day(at),at,ok,elapsed:time});
   state.log=[hit(b.rows[0],true,599999),...other.rows.map((q,i)=>hit(q,i!==0,25000,t-86400000))];
   state.log.push({...hit(b.rows[0],false,45000),omitted40:true});
   other.rows[0].r={needs:true,wrong:1,due:t-86400000};
   render('首页');
  })()`);
  await click('.f44-home');
  const counts=()=>ev("document.getElementById('forest44').view44.s.counts");
  const pick=async n=>{await p.locator('.f44-scope').selectOption(String(n));await p.waitForTimeout(170)};
  const inside=await ev("(()=>{const r=document.querySelector('.f44-scope').getBoundingClientRect(),x=document.querySelector('.f44-sheet header button').getBoundingClientRect();return r.width>=44&&r.height>=44&&r.right<=x.left+1&&r.left>=90&&x.right<=innerWidth})()");
  assert(inside,'scope vs header '+width);assert.deepEqual(await counts(),[24,1,1,2]);
  await click('.plus48');
  await click('.f44-ledger button');await click('.f44-group button');
  assert.equal(await ev("$('forest44').view44.cam.z"),1.52);
  await click('.reset48');
  await pick(0);assert.deepEqual(await counts(),[1,0,0,1]);
  const summary=await p.locator('.f44-ledger button').nth(2).innerText();
  assert.match(summary,/9 分 59 秒.+1 秒/);
  await click('.periods48 button:first-child');assert.deepEqual(await counts(),[1,0,0,1]);
  await pick(1);assert.deepEqual(await counts(),[0,0,0,1]);
  await click('.periods48 button:last-child');assert.deepEqual(await counts(),[23,1,1,1]);await shot('banks');
  await click('.f44-ledger button:nth-child(2)');await click('.f44-row button');
  assert.match(await p.locator('.f44-go p').innerText(),/复习时间/);await shot('review');
  await pick(0);assert.equal(await p.locator('.f44-row').count(),0);
  assert.equal(await ev("state.i"),0);assert.equal(await ev("b.name"),'基础练习');
  await pick(1);await click('.f44-row button');await click('.f44-go button');
  assert(await ev("session.mode==='做题森林'&&state.i===1&&session.rows[0].id==='test2'"));
  assert.deepEqual(errors,[]);await p.close();
  console.log('PASS',width,'bank scope, dates, favorite, omitted answer, time boundary, island return, due reminder and cross-bank single retry');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
