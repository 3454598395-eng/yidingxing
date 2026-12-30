'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  await p.route(/^https?:/,r=>{errors.push('unwanted network');return r.abort()});
  p.setDefaultTimeout(9500);
  await p.addInitScript(()=>{
    const a=records=>({records});
    window.mock42={
     exam:{parts:{home:{ready:true,meta:{account:'模拟甲',week:11}},schedule:a([['试验课','周一 第1、2节']]),exam:a([['上次考试','2031-01-05']]),grade:a([['测试成绩','90','3']]),room:{records:[['旧楼 101','1、2节']],meta:{campus:'甲',building:'旧楼',date:'2031-01-05'}}}},
     course:{parts:{course:{meta:{account:'假设用户甲'},records:[['课程甲','教师甲','','20%','2','10']]},work:a([['待复习','课程甲','未交','2031-01-05']]),cxexam:a([['模拟考','课程甲','未开始','2031-01-05']])}}
    };
    window.sender=[];window.YdxAndroid={campus41:body=>{
      let req=JSON.parse(body);sender.push(req);
      const reply=req.action==='settings'?{saved:true}:req.action==='sync'?mock42[req.kind]:{saved:false};
      setTimeout(()=>Campus41.receive(req.id,JSON.stringify(reply)),25);
    }};
    window.read42=key=>new Promise(resolve=>{
      const r=db.transaction('data').objectStore('data').get(key);
      r.onsuccess=()=>resolve(r.result);
    });
    window.age42=async s=>{
      const key='campus42-settings-'+s,value=await read42(key);
      await new Promise(resolve=>{
        const t=db.transaction('data','readwrite');
        value.attempt=value.last=Date.now()-18*60*1000;t.objectStore('data').put(value,key);t.oncomplete=resolve;
      });
    };
  });
  const ev=x=>p.evaluate(x),wait=ms=>p.waitForTimeout(ms);
  const boot=async()=>{
    await p.waitForFunction("!!document.querySelector('main.edition')&&!!db");
    await ev("Opening.close()");await wait(300);
  };
  const reload=async()=>{await p.reload();await boot()};
  const get=k=>ev("read42("+JSON.stringify(k)+")");
  await p.goto(pathToFileURL(path.resolve('index.html')).href);await boot();
  await ev("Campus41.run('教务')");await ev("Campus41.run('学习通')");
  await ev("Campus41.run('教务','settings')");await ev("dismiss()");
  assert.equal((await get('campus42-settings-教务')).saved,true);
  assert(!(await get('campus42-settings-学习通')).saved);
  await ev("Campus41.setting('学习通','auto',false)");
  await ev("age42('教务')");await ev("age42('学习通')");
  await reload();await p.waitForFunction("sender.length===1");await wait(250);
  const req=await ev('sender');assert.equal(req.length,1);assert.equal(req[0].silent,true);assert.equal(req[0].kind,'exam');
  assert.equal(req[0].action,'sync');assert(!('password' in req[0]));assert(!('account' in req[0]));
  await ev("dispatchEvent(new Event('online'))");await wait(1700);assert.equal(await ev('sender.length'),1);
  console.log('PASS independent saved flags, opt-out, startup refresh of stale data and no duplicate automatic request');
  await ev("Campus41.run('学习通')");assert.equal(await ev('sender.at(-1).silent'),false);
  await ev("Campus41.setting('学习通','examMode',true)");await ev("Campus41.run('学习通')");assert.equal(await ev('sender.length'),2);
  await ev("Campus41.setting('学习通','examMode',false)");
  await ev("mock42.course.parts.course.records=[['课程甲','教师甲']];mock42.course.parts.work={error:'network'};Campus41.run('学习通')");
  assert.equal((await get('campus41-course')).rows[0][3],'20%');assert.equal((await get('campus41-work')).rows.length,1);
  await ev("mock42.course.parts.course.meta.account='假设用户乙';Campus41.run('学习通')");
  assert.equal((await get('campus41-course')).rows[0][3],'');assert.equal(await get('campus41-work'),undefined);
  await ev("mock42.exam={error:'login',parts:{}};Campus41.run('教务')");
  assert.equal((await get('campus41-grade')).rows[0][0],'测试成绩');
  assert.equal((await get('campus42-settings-教务')).loginRequired,true);
  await ev("Campus41.run('教务','forget');");await ev("dismiss()");
  assert.equal((await get('campus42-settings-教务')).saved,false);
  assert.equal((await get('campus41-exam')).rows.length,1);
  await ev("Campus41.remove('教务')");
  for(const k of ['campus41-exam','campus41-room','campus42-days','campus42-settings-教务'])assert.equal(await get(k),undefined);
  assert.equal((await get('campus41-course')).rows[0][0],'课程甲');
  await reload();assert.equal(await get('campus41-grade'),undefined);
  assert(!JSON.stringify(await ev('state')).includes('课程甲'));assert.deepEqual(errors,[]);
  console.log('PASS manual override, exam protection, expired session keeps cache, missing progress, account isolation, forget versus clear and reboot');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

