'use strict';
// No fake timers. Tick for one minute with the timer put away during a quiz.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844},locale:'zh-CN',reducedMotion:'reduce'});
  const err=[],e=x=>p.evaluate(x);
  p.on('pageerror',x=>err.push(x.message));await p.route(/^https?:/,r=>{err.push(r.request().url());r.abort()});
  await p.goto(pathToFileURL(path.resolve('index.html')).href);p.setDefaultTimeout(5000);
  await p.locator('.first-text .soft').tap();
  await p.locator('.g-home').tap();await p.locator('#g35Minute').fill('1');
  await p.locator('#g35Start').tap();const start=Date.now();
  await p.getByText('收起去学习',{exact:true}).tap();
  await p.locator('.folio-focus .primary').tap();await p.waitForSelector('.q-counter');
  await e("pick('A')");await p.waitForTimeout(5500);
  await p.getByRole('button',{name:'更多操作'}).first().tap();
  await p.locator('#g35Tool').tap();
  console.log('During quiz',await p.locator('#g35Clock').textContent(),await e("session.res[0].v"));
  await p.locator('#overlay header button').tap();
  await p.waitForFunction("state.grove35?.length===1",null,{timeout:70000});
  assert(await e("page==='练习'&&session.res[0].v==='A'&&!session.res[0].done&&!state.sprout35&&state.grove35[0].ms===60000&&state.grove35[0].ok"));
  await p.waitForTimeout(400);await p.reload();await p.waitForFunction("db&&state.grove35?.length===1");
  assert(await e("state.grove35.length===1&&!state.sprout35"));assert.deepEqual(err,[]);
  console.log('PASS: one real minute, no interrupted question, only one completion after restart, no network. Wall ms',Date.now()-start);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
