'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const br=await chromium.launch({channel:'chrome'}), out='build/assistant48';fs.mkdirSync(out,{recursive:true});
 try{
 const p=await br.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'zh-CN',timezoneId:'Asia/Shanghai'});
 const ev=s=>p.evaluate(s),ready=s=>p.waitForFunction(s),snap=n=>p.screenshot({path:out+'/'+n+'.png'});
 const calls=[],dialogs=[],errors=[],bad=[],balance=[];
 let offline=false;
 p.setDefaultTimeout(4500);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('dialog',d=>{dialogs.push(d.message());d.accept()});
 await p.route(/^https?:/,async r=>{
   const q=r.request(),url=q.url();
   if(url==='https://api.deepseek.com/user/balance'){
     balance.push([q.method(),q.headers().authorization,q.postData()]);
     if(offline)return r.abort();
     return r.fulfill({json:{is_available:true,balance_infos:[{currency:'CNY',total_balance:'23.81',granted_balance:'1.23',topped_up_balance:'22.58'}]}});
   }
   if(url!=='https://api.deepseek.com/chat/completions'){bad.push(url);return r.abort()}
   const data=q.postDataJSON();calls.push(data);
   return r.fulfill({json:{usage:{prompt_tokens:300,completion_tokens:48,prompt_cache_hit_tokens:100},choices:[{message:{content:'示例答复 '+calls.length+'，这是模拟回复。'},finish_reason:'stop'}]}});
 });
 async function boot(){
   await ready("db&&document.querySelector('main.edition')");
   await ev('Opening.close();Chat41.boot()');
 }
 await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);await boot();
 await ev("demo();state.url='https://api.deepseek.com/chat/completions';state.model='deepseek-flash';key='demo-test48';start('练习',0,Q);Chat41.open(true)");
 const one=await p.inputValue('#ask41');assert(one);
 await ev('Chat41.send()');
 await p.fill('#ask41','这条草稿不能丢');await ev("dismiss();idx=1;quiz(true);Chat41.open(true)");
 const two=await p.inputValue('#ask41');assert(two&&one!==two);
 assert.equal(await p.locator('.assistant').count(),1);assert.equal(dialogs.length,0);
 await ev("Chat41.send()");assert.equal(calls[1].messages.length,2);assert(!JSON.stringify(calls[1]).includes('这条草稿不能丢'));
 await p.fill('#ask41','继续');await ev("Chat41.send()");assert.equal(calls[2].messages.length,4);
 await ev("dismiss();idx=0;quiz(true);Chat41.open(true)");
 assert.equal(await p.inputValue('#ask41'),'这条草稿不能丢');
 await snap('chat');await ev("Chat41.clear()");assert.equal(await p.locator('.assistant').count(),0);
 await p.fill('#ask41','第二段未发');await ev("dismiss()");await p.reload();await boot();
 await ev("Chat41.open()");assert.equal(await p.inputValue('#ask41'),'第二段未发');
 await ev("Chat41.history()");assert.equal(await p.locator('.historyJump48').count(),2);await snap('history');
 await p.locator('.historyJump48').last().click();await ready("!!$('ask41')");assert.equal(await p.inputValue('#ask41'),'这条草稿不能丢');
 assert.equal(await p.locator('.assistant').count(),3);assert(!await ev('backupText().includes("示例答复")'));
 const saved=await ev(`new Promise(res=>{dismiss();const tx=db.transaction('data','readwrite'),s=tx.objectStore('data');let a=[];
 const r=s.openCursor(IDBKeyRange.bound('ydx-chat-48:','ydx-chat-48:\uffff'));
 r.onsuccess=()=>{const c=r.result;if(!c)return;const x=c.value;a.push(JSON.stringify(x));x.time=Date.now()-(x.messages.length?29:30)*86400000;c.update(x);c.continue()};tx.oncomplete=()=>res(a)})`);
 assert(!saved.join('').includes('demo-test48'));await p.reload();await boot();
 await ev("Chat41.open();Chat41.history()");assert.equal(await p.locator('.historyJump48').count(),1);
 assert.equal(await ev("new Promise(res=>{const q=db.transaction('data').objectStore('data').count(IDBKeyRange.bound('ydx-chat-48:','ydx-chat-48:\\uffff'));q.onsuccess=()=>res(q.result)})"),1);
 await p.locator('#history48 .round').click();assert.equal(await p.locator('.historyJump48').count(),0);
 console.log('PASS one visible thread, question-safe context, drafts, restart, deletion, 29/30d cutoff, backup exclusions');
 await ev("dismiss();key='demo-test48';state.url='https://api.deepseek.com/chat/completions';state.model='deepseek-flash';Provider.open()");
 await ready("!!document.querySelector('.balanceValue48')&&$('usage48').innerText.includes('1,044')");
 assert.deepEqual(balance,[['GET','Bearer demo-test48',null]]);
 await snap('balance');await p.click('#usage48 button:nth-child(2)');await ready("!!$('requests48')");
 assert.equal(await p.locator('#requests48 .v-item').count(),3);await snap('week');
 await p.locator('#requests48 .v-item').first().click();assert((await p.innerText('#overlay')).includes('缓存命中 100'));
 await p.getByText('返回用量记录',{exact:true}).click();await ready("!!$('requests48')");
 await p.click('.cost48 button[aria-label=上一周]');await ready("!!$('requests48')&&!$('requests48').querySelector('button')");
 await p.click('.cost48 button[aria-label=下一周]');await ready("!!$('requests48').querySelector('button')");
 await ev("dismiss();Display41.choose('dark');Provider.open()");await ready("!!document.querySelector('.balanceValue48')");
 await p.setViewportSize({width:320,height:650});await snap('night');
 offline=true;await ev("AiMeter.refresh(true)");assert((await p.innerText('#balance48')).includes('未能读取余额'));
 await ev("Provider.select(false)");assert(!(await p.locator('#balance48').isVisible()));
 const prev=balance.length;
 await ev("state.url='https://example.invalid/v1/chat/completions';key='test-private-other';Provider.open();AiMeter.refresh()");
 assert.equal(prev,balance.length);assert(!JSON.stringify(balance).includes('test-private-other'));
 assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);
 console.log('PASS mocked balance GET, custom endpoint isolation, offline, dark 320, device actual tokens, Mon-Sun week switching, cache hits and detail');
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
