'use strict';
// Native storage and logins are simulated. Refuse all network traffic.
const assert=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const br=await chromium.launch({channel:'chrome'});
 try {
 const p=await br.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
 const ev=x=>p.evaluate(x),wait=ms=>p.waitForTimeout(ms),q=s=>p.locator(s).first(),tap=async s=>{await q(s).tap();await wait(120)};
 await p.route(/^https?:/,r=>{errors.push('external');return r.abort()});p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(5000);
 await p.addInitScript(()=>{
   window.calls=[];window.challenge=false;window.opt={exam:false,course:false};window.delay=23;
   window.YdxAndroid={campus41:raw=>{
     const m=JSON.parse(raw);calls.push(m);
     const k=m.kind,school=k==='exam';
     if(m.action==='settings')opt[k]=true;
     if(m.action==='forget')opt[k]=false;
     const answer={saved:opt[k],paused:false,parts:{}};
     if(m.action==='sync'){
       if(school&&challenge)Object.assign(answer,{error:'verify',paused:true});
       else if(school)answer.parts={home:{ready:true,meta:{account:'演示',week:19}},schedule:{records:[['药理','周一 第一节']]},exam:{records:[['演示考试','2032-01-03']]},grade:{records:[['演示课程','80']]},room:{records:[['演示楼','1、2节']]}};
       else answer.parts={course:{meta:{account:'演示乙'},records:[['演示课程','甲']]},work:{records:[]},cxexam:{records:[]}};
     }
     setTimeout(()=>Campus41.receive(m.id,JSON.stringify(answer)),delay);
   }};
   window.pref44=k=>new Promise(res=>{const r=db.transaction('data').objectStore('data').get('campus42-settings-'+k);r.onsuccess=()=>res(r.result)});
 });
 const shot=async name=>{await wait(250);await p.screenshot({path:(process.env.OUT||'build')+'/renew-'+name+'.png'})};
 const fixed=i=>p.clock.setFixedTime(new Date(Date.UTC(2026,11,29,2,i)));
 const list=()=>ev("calls.map(x=>x.action+'.'+x.kind)");
 await fixed(0);await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction("db&&document.querySelector('.forests44')");
 await ev("Opening.close()");await tap('nav [aria-label=教务]');await shot('start');
 await tap('.renew44');await shot('settings');await tap('.renewBox44 .wide');await wait(700);
 assert.deepEqual(await list(),['settings.exam','sync.exam']);
 assert.equal(await ev("calls[1].silent"),false); // A foreground setup can hand off the original challenge.
 assert((await ev("pref44('教务')")).saved);assert(!await ev("pref44('学习通')"));
 assert.equal(await q('.renew44 b').innerText(),'已开启');await shot('connected');
 await ev("render('首页');render('教务');Campus41.requestDue('教务');Campus41.requestDue('教务')");await wait(610);
 assert.equal((await list()).length,2);
 await ev("Campus41.setting('学习通','auto',false)");await ev("Campus41.run('学习通','settings')");
 await ev('dismiss()');await wait(550);assert.equal((await list()).length,3);
 await ev("Campus41.setting('学习通','auto',true)");await wait(640);
 assert.equal((await list()).at(-1),'sync.course');
 console.log('PASS opt-in followed by sync, opt-out, re-enable, 15 minute guard, no implicit opt-in');
 await fixed(18);await ev("calls=[];delay=650;challenge=true;render('首页');render('教务')");await wait(600);
 await ev("render('学习通');Campus41.requestDue('教务')");await wait(1780);
 assert.deepEqual(await list(),['sync.exam','sync.course']);
 assert.equal((await ev("pref44('教务')")).paused,true);
 await ev("render('教务');Campus41.enter('exam')");await shot('verify');
 assert.match(await q('#agenda42').innerText(),/演示考试/);
 await fixed(41);await ev("calls=[];delay=20;Campus41.requestDue('教务')");await wait(630);
 assert(!(await list()).includes('sync.exam'));
 await tap('.tools42 button:has-text("账号")');await ev("challenge=false;delay=620;calls=[]");
 await tap('.manager42 .renewBox44 button:has-text("前往官网验证并同步")');
 assert.equal(await q('.renewBox44 button').innerText(),'取消同步');
 assert.deepEqual(await ev("calls.map(c=>[c.silent,c.noRenew,c.verify])"),[[false,true,true]]);
 await wait(790);assert(!(await ev("pref44('教务')")).paused);
 assert.equal(await q('.renewBox44 small').innerText(),'已开启');
 await shot('live-state');await ev("dismiss();delay=20");
 console.log('PASS queued services, challenge blocks unattended retries, cache retained, manual recovery');
 await ev("calls=[];Campus41.setting('学习通','examMode',true)");
 await p.context().setOffline(true);await fixed(62);await ev("render('首页');render('教务');Campus41.requestDue('学习通')");await wait(620);
 assert.equal((await list()).length,0);
 await p.context().setOffline(false);await wait(2100);assert.deepEqual(await list(),['sync.exam']);
 await fixed(81);await ev("calls=[];demo();start('考试');Campus41.requestDue('教务')");await wait(670);assert.deepEqual(await list(),[]);
 await ev("finish();render('首页')");await wait(870);assert.deepEqual(await list(),['sync.exam']);
 await ev("render('教务')");await wait(730);assert.deepEqual(await list(),['sync.exam']);
 await fixed(105);await ev("calls=[];start('考试');Campus41.requestDue('教务')");await wait(650);
 await ev("Campus41.setting('教务','auto',false)");await wait(220);
 await ev("finish();render('首页')");await wait(850);assert.deepEqual(await list(),[]);
 console.log('PASS queued renewal released after timed paper on home, no duplicate on tab open, opt-out during deferral respected');
 assert(!/password|cookie|username|account/i.test(await ev("JSON.stringify(calls)")));assert.deepEqual(errors,[]);
 console.log('PASS offline, reconnect, exam protection, manual resume and only projection options on bridge');
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

