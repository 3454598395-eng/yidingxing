'use strict';
// Two disposable browser contexts. Simulate the aftermath of a store loss by
// having only the native "previously saved" flag. Do not delete any database.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 const dir='build/storage43';
 fs.mkdirSync(dir,{recursive:true});
 const errors=[];
 try{
  const fresh=async()=>{
   const p=await browser.newPage({locale:'zh-CN',viewport:{width:390,height:844},reducedMotion:'reduce'});
   p.setDefaultTimeout(10000);
   p.on('pageerror',e=>errors.push(e.message));
   await p.route(/^https?:/,route=>{errors.push('network');return route.abort()});
   return p;
  };
  const a=await fresh();
  await a.goto(pathToFileURL(path.resolve('index.html')).href);
  await a.waitForSelector('main .dream-home');
  await a.evaluate(()=>{demo();Q[1].note='只来自完整备份';save();Backup30.form('full')});
  const saved=a.waitForEvent('download');
  await a.locator('#bkForm .primary').click();
  const dest=path.resolve(dir,'sample.ydx');
  await (await saved).saveAs(dest);
  await a.close();
  const b=await fresh();
  await b.addInitScript(()=>{
   window.calls=[];
   window.YdxAndroid={storage40(op){calls.push(op);return '1'}};
  });
  // Use a separate HTTPS origin entirely fulfilled by the local build.
  const url='https://offline.invalid/index.html';
  await b.route(url,r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',path:path.resolve('index.html')}));
  await b.goto(url);
  const missing=b.getByText('暂未读到本机题库',{exact:true});
  await missing.waitFor();
  assert.deepEqual(await b.evaluate(()=>calls),['check','check','check']);
  assert(await b.evaluate(()=>!db&&!document.querySelector('#opening')));
  await b.getByRole('button',{name:'重新读取'}).click();
  await b.waitForLoadState();
  await missing.waitFor();
  assert.deepEqual(await b.evaluate(()=>calls),['check','check','check']);
  await b.getByRole('button',{name:'打开备份中心'}).click();
  await b.getByRole('button',{name:'从文件恢复'}).click();
  const isEmpty=()=>b.evaluate(()=>new Promise((ok,no)=>{
   const r=db.transaction('data').objectStore('data').get('main');
   r.onsuccess=()=>ok(r.result===undefined);r.onerror=no;
  }));
  assert(await isEmpty());
  await b.locator('#bkFile').setInputFiles(dest);
  await b.locator('#bkForm .primary').click();
  await b.locator('#bkReview').waitFor();
  assert(await isEmpty());
  console.log('PASS simulated missing profile: no splash over recovery, retry and read-only full backup preview');
  await b.getByRole('button',{name:'确认替换并恢复'}).click();
  await b.waitForFunction(()=>state.banks.length===1&&Q.length===6);
  assert.equal(await b.evaluate(()=>Q[1].note),'只来自完整备份');
  await b.reload();
  await b.waitForSelector('main .dream-home');
  assert.deepEqual(await b.evaluate(()=>[state.banks.length,state.banks[0].name,state.banks[0].rows.length,state.banks[0].rows[1].note]),[1,'入门示例',6,'只来自完整备份']);
  assert.deepEqual(errors,[]);
  console.log('PASS restoring external .ydx to an empty simulated store, reopened all six sample questions and note');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
