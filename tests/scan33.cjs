'use strict';
const {chromium}=require('playwright-core'),path=require('node:path'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),assert=require('node:assert/strict');
const out=path.resolve('build/scan33');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const br=await chromium.launch({channel:'chrome'}),errors=[];
 try{
  const p=await br.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await p.route(/^https?:/,r=>{errors.push('network');return r.abort()});p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);
  const wait=code=>p.waitForFunction(code,undefined,{timeout:12000});
  const read=s=>p.evaluate(s),check=async s=>assert(await read(s),s);
  await wait("db&&document.querySelector('main.edition')");
  await read(`Opening.close();demo();
   window.realWorker=Worker;window.hold33=false;window.calls33=0;window.closed33=0;window.problem33=[];
   window.Worker=class extends realWorker{
     constructor(url){super(url);this.addEventListener('message',e=>{if(hold33){e.stopImmediatePropagation();window.reply33=()=>{if(this.onmessage)this.onmessage(e)}}},true)}
     postMessage(v){if(!Array.isArray(v)||v.length>448||v.some(x=>Object.keys(x).some(k=>!['exp','ans','stem','choice','hasOpts'].includes(k)))||JSON.stringify(v).includes('PRIVATE_NOTE'))problem33.push('payload');calls33++;super.postMessage(v)}
     terminate(){closed33++;super.terminate()}
   };
   window.fixture33=n=>Array.from({length:n},(_,i)=>C.make({n:i+1,stem:'找出第 '+(i+1)+' 项。',opts:['甲','乙'],ans:'A',exp:i%4?'按序号对照原文，第一项为甲。':'故选A。'}));
   b.rows=fixture33(8000);b.rows[0].note='PRIVATE_NOTE';hold33=true;
   render('首页');render('整理中心')`);
  await wait("calls33>0&&!!window.reply33");
  await check("!!document.querySelector('[data-scan33]')&&Quality.weak(Q.at(-1),true)===undefined");
  await p.screenshot({path:path.join(out,'checking.png')});
  await read("Q[0].exp='原文说明起始项为甲，按序号查找。';Q[2].exp='故选A。';Q[3].exp='故选A。';hold33=false;reply33()");
  await wait("!document.querySelector('[data-scan33]')");
  await check("document.querySelector('.desk h1').innerText.includes('2001 题待整理')&&closed33>0&&problem33.length===0");
  await check("Q.every(x=>Quality.weak(x,true)===Quality.weak({...x}))");
  await p.screenshot({path:path.join(out,'ready.png')});
  console.log('PASS 8,000 rows, open center mid-scan, delayed real worker response, edits during scan, cache and direct classifier agree, no notes in messages');
  const tap=async name=>p.getByRole('button',{name,exact:typeof name==='string'}).tap();
  await tap(/^查看解析提示/);await p.locator('#lookup33').fill('故选');
  await p.locator('#localList33').getByRole('button',{name:'下一页',exact:true}).first().tap();
  await p.locator('#localList33 .list-item').nth(3).tap();await p.screenshot({path:path.join(out,'local.png')});
  await check("$('overlay').innerText.includes('34 / 2001')&&$('overlay').innerText.includes('复述')");
  await tap('下一题');await check("$('overlay').innerText.includes('35 / 2001')");
  await tap('上一题');await tap('返回筛选结果');await check("$('lookup33').value==='故选'&&$('localList33').innerText.includes('31 – 60')");
  await p.locator('#localList33 .list-item').nth(3).tap();await tap(/^仅优化这道题/);
  await check("$('taskLimit').value==='1'&&$('taskMode').value==='improve'&&Lab.estimate().total===1");
  await tap('关闭');await check("Q.filter(q=>!!q.verified).length===0&&state.log.length===0");
  console.log('PASS local reason, number and text search, next and back, page two retained, one-item setup, no key or usage');

  await read(`b.rows=fixture33(2400);hold33=true;window.reply33=null;render('首页');`);
  await wait('!!window.reply33');
  await read("window.stopped33=closed33;demo(); hold33=false;reply33()");
  await check("Q.length===6&&closed33>stopped33&&document.querySelector('.ai-entry').innerText.includes('2 题缺答案')");
  await read("window.Worker=class{constructor(){throw Error('unavailable')}};window.requestIdleCallback=undefined;b.rows=fixture33(1600);render('首页')");
  await wait("document.querySelector('.ai-entry').innerText.includes('400 题建议优化解析')");
  await read("window.Worker=class{terminate(){} postMessage(){this.onerror({preventDefault(){}})}};b.rows=fixture33(2000);render('整理中心')");
  await wait("document.querySelector('.desk h1').innerText.includes('500 题待整理')");
  await read("window.Worker=realWorker;b.rows=fixture33(2400);b.rows[4].ans='';render('首页')");
  await check("!document.querySelector('[data-checking31]')&&document.querySelector('.ai-entry').innerText.includes('1 题缺答案')");
  await read("render('整理中心')");await wait("!document.querySelector('[data-scan33]')");
  await check("!!document.querySelector('.desk-heading')&&document.querySelector('.desk .audit-count').innerText.includes('1')");
  await read("Lab.list('answer')");
  await check("$('labList').innerText.includes('第 5 项')");
  assert.deepEqual(errors,[]);
  console.log('PASS subject cancellation including late reply, worker start failure, worker event failure, missing idle callback, missing-key priority and real question list. No external requests');
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

