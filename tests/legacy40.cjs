'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const br=await chromium.launch({channel:'chrome'});
 try{
  const c=await br.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'}),p=await c.newPage(),errors=[];
  p.setDefaultTimeout(7500);p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>{errors.push('network');r.abort()});
  const url=pathToFileURL(path.resolve('index.html')).href;
  await p.goto(url);await p.waitForFunction('db && document.querySelector("main.edition")');
  await p.evaluate(`new Promise((resolve,reject)=>{
    Opening.close();demo();Q[0].note='测试笔记';save();
    const tx=db.transaction('data','readwrite'),o=tx.objectStore('data'),original=new Blob(['chapter']);
    o.put({original,pages:['chapter']},'material:sample40');
    o.put({sections:[],docs:[{id:'sample40',ext:'txt',name:'章节',file:'chapter.txt',section:'textbook',at:10,unit:'页',count:1,size:original.size,marks:[0]}]},'materials-v1');
    tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error)
  })`);
  await p.addInitScript(()=>{
    window.YdxAndroid={storage40(s){window.action=s;return '0'}};
    window.writes=0;
    const base=IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction=function(...args){if(args[1]==='readwrite')window.writes++;return base.apply(this,args)};
  });
  await p.reload();await p.waitForSelector('#legacyFull',{state:'visible'});
  assert.equal(await p.evaluate("db===null||db===undefined"),true);
  await p.evaluate("Backup30.saveBlob=async b=>{window.result=b;return 'saved'}");
  await p.fill('#legacyPassword','123');await p.click('#legacyFull');assert.match(await p.textContent('#legacyStatus'),/8 位/);
  await p.fill('#legacyPassword','local-test-40');await p.click('#legacyFull');
  await p.waitForFunction('window.result');
  assert.deepEqual(await p.evaluate(`(async()=>{const r=await Migrate30.decode(await Archive30.read(result,'local-test-40'));
   return [r.study.banks[0].rows[0].note,r.catalog.docs[0].marks,await r.docs.get('sample40').original.text()]})()`),['测试笔记',[0],'chapter']);
  await p.evaluate('window.result=null');await p.click('#legacyLight');await p.waitForFunction('window.result');
  assert.equal(await p.evaluate("(async()=>{const r=await Migrate30.decode(await Archive30.read(result));return !r.catalog&&r.study.banks[0].rows.length===6})()"),true);
  await p.click('#legacyBack');assert.equal(await p.evaluate('action'),'return');assert.equal(await p.evaluate('writes'),0);
  const empty=await br.newPage();await empty.addInitScript(()=>window.YdxAndroid={storage40(){return '0'}});await empty.goto(url);
  await empty.waitForFunction("document.querySelector('#legacyStatus')?.textContent.includes('没有读到')");
  assert.equal(await empty.evaluate("(async()=>!(await indexedDB.databases()).some(x=>x.name==='ydx2'))()"),true);
  assert.deepEqual(errors,[]);console.log('PASS simulated Android file bridge, read-only legacy store, encrypted full backup with original and notes, light backup, no writes, absent store not created');
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
