'use strict';
// Run against the installed HTML or rebuilt standalone. Block every HTTP(S) request.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright-core');
const out=process.env.SHOTS47||'build/check47';
const url=pathToFileURL(path.resolve(process.env.APP||'index.html')).href;
const mock=require('./campus47-fixture.cjs');
fs.mkdirSync(out,{recursive:true});
const instant=(hm,day='28')=>new Date('2027-04-'+day+'T'+hm+':00+08:00');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'}),errors=[],external=[];
 const setup=async()=>{
   const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',timezoneId:'America/Los_Angeles',serviceWorkers:'block'});
   p.setDefaultTimeout(13000);
   p.on('pageerror',e=>errors.push(String(e)));
   await p.route(/^https?:/,r=>{external.push(r.request().url());return r.abort()});
   await p.addInitScript(mock);return p;
 };
 try{
 const p=await setup();
 const ev=q=>p.evaluate(q),wait=n=>p.waitForTimeout(n),loc=s=>p.locator(s),text=s=>loc(s).first().innerText();
 const stamp=(s,d)=>p.clock.setFixedTime(instant(s,d));
 const tap=async s=>{await (typeof s==='string'?loc(s):s).first().tap();await wait(235)};
 const tab=async name=>{await tap('nav [aria-label="'+name+'"]');await wait(165)};
 const sub=name=>tap('[data-section='+name+']');
 const ready=async()=>{await p.waitForFunction("db&&document.querySelector('main.edition')");await ev('Opening.close()');await wait(340)};
 const prepare=async()=>{await stamp('10:10');await p.goto(url);await ready()};
 const fit=async tag=>{
   const broken=await ev(`[...document.querySelectorAll('.task42,.task42 .line42,.totals47 button,.now47,.glance47,.dateInfo47,.date47,.task42 b,.time47,.right47,.start47')].filter(el=>el.getClientRects().length&&(el.getBoundingClientRect().right>innerWidth+1||el.scrollWidth>el.clientWidth+2&&getComputedStyle(el).display!=='inline')).map(el=>[el.className,el.clientWidth,el.scrollWidth])`);
   assert.deepEqual(broken,[],tag+' '+JSON.stringify(broken));assert(await ev('document.documentElement.scrollWidth<=innerWidth+1'),tag);
 };
 const shot=async tag=>{await wait(200);await fit(tag);await p.screenshot({path:path.join(out,tag+'.png')})};
 const wake=async(hm,d)=>{await stamp(hm,d);await ev("document.dispatchEvent(new Event('visibilitychange'))");await wait(135)};
 await prepare();
 assert.equal(await ev("page"),'首页');
 await tab('教务');await tap('.login42');await p.waitForSelector('.glance47');await wait(2050);
 assert.equal(await loc('.lesson42').count(),3);
 assert.equal(await loc('.lesson42').filter({hasText:'上课中'}).count(),1);
 assert.equal(await loc('.tile43.now47').count(),1);
 assert.match(await text('.glance47'),/上课中[\s\S]*诊断学/);
 assert.equal(await loc('[aria-label=教学周]').inputValue(),'10');
 assert.match(await text('#campus42'),/北京时间 2027\/04\/28 10:10/);
 await shot('390-week');
 await tap(loc('.tile43').filter({hasText:'药理学'}));assert.match(await text('.dateInfo47'),/08:00.*09:40.*14:00.*15:35/);
 await shot('390-details');await ev('dismiss()');await wait(200);
 await tap('.end43 button:first-child');
 assert(await ev("document.querySelector('.weekend47 button').getBoundingClientRect().bottom<=innerHeight-70"),'weekend hidden by dock');
 assert.match(await text('.grid43'),/14:30/);
 for(const w of [320,360,390,430,520,768]){
   await p.setViewportSize({width:w,height:844});await wait(180);
   assert(await ev("Array.from(document.querySelectorAll('.start47')).every(b=>b.offsetHeight<20&&b.scrollWidth<=b.clientWidth+1)"),w+' clipped bell time');
   assert(await ev("Array.from(document.querySelectorAll('.tile43')).every(b=>b.offsetWidth>=44&&b.offsetWidth<=b.parentNode.clientWidth+1)"),w+' grid target');
   if(w<400){
     await ev("scrollTo(0,Math.max(0,scrollY+document.querySelector('.end43').getBoundingClientRect().bottom-innerHeight+120))");
   }
   if(w<400)assert(await ev("document.querySelector('.weekend47').offsetTop>document.querySelector('.today43').offsetTop+100"),'weekend visible below weekday grid');
   await shot(w+'-weekend');
 }
 await p.setViewportSize({width:390,height:844});await tap('.end43 button:first-child');
 await p.selectOption('[aria-label=教学周]','9');
 assert.equal(await loc('.glance47,.now47').count(),0);
 await p.selectOption('[aria-label=教学周]','10');
 await wake('12:40');assert.match(await text('.glance47'),/下一节[\s\S]*药理学/);
 assert.equal(await loc('.now47').count(),0);
 await ev('scrollTo(0,0)');await shot('390-next');
 await wake('10:10');
 for(const w of [320,360,430,768,1024]){
   await p.setViewportSize({width:w,height:w>500?900:844});await wait(210);await fit(w+' week');
   if(w===1024||w===320)await shot(w+'-week');
 }
 await p.setViewportSize({width:390,height:844});
 console.log('PASS week 10 in Shanghai from a US device, single live segment, split details, past week, changing bells');
 await tab('学习通');await tap('.login42');await p.waitForSelector('.deadline42');await wait(2200);await shot('390-todo');
 assert.match(await text('.deadline42'),/整理课堂笔记[\s\S]*距截止[\s\S]*20 分钟/);
 assert.match(await text('#cpList41'),/第二次讨论/);
 assert.doesNotMatch(await text('#cpList41'),/自主练习|阅读报告|课堂小结/);
 assert.equal(await loc('#cpList41 .task42').count(),7);
 assert.equal(await loc('#cpList41 .date47').count(),4);
 assert.deepEqual(await loc('.totals47 b').allTextContents(),['5','2','3']);
 await tap('.deadline42');assert.match(await text('.dateInfo47'),/今天 10:30 截止/);await ev('dismiss()');await wait(230);
 await p.setViewportSize({width:320,height:710});await wait(180);
 await shot('320-todo');
 await tap('#cpList41 .tick42');await p.waitForSelector('button.undo47');await shot('320-undo');
 assert(await ev("document.querySelector('.tools42').getBoundingClientRect().bottom<=document.querySelector('.undo47').getBoundingClientRect().top&&document.querySelector('.undo47').getBoundingClientRect().bottom<document.querySelector('.front47').getBoundingClientRect().top"),'undo covers next item');
 assert.doesNotMatch(await text('#cpList41'),/整理课堂笔记/);
 assert.equal(await ev('req47.length'),2);
 await tap('.undo47');await p.waitForSelector('#cpList41 [data-row47=work-1] .tick42');assert.match(await text('.deadline42'),/整理课堂笔记/);
 for(const [ix,title] of [[0,'学习通账号与数据'],[1,'学习通工具']]){
  await ev("toast('');scrollTo(0,0)");await wait(150);
  await tap('#cpList41 [data-row47=work-1] .tick42');await p.waitForSelector('.undoNotice47 button.undo47');
  assert(await ev(`[...document.querySelectorAll('.tools42 button,.syncrow .syncBtn,.front47 button')].every(b=>{const r=b.getBoundingClientRect(),u=document.querySelector('.undoNotice47').getBoundingClientRect();return !r.width||r.bottom<=u.top||r.top>=u.bottom||r.right<=u.left||r.left>=u.right})`));
  await tap(loc('.tools42 button').nth(ix));assert((await text('#overlay')).includes(title));
  await ev('dismiss()');await wait(230);assert.doesNotMatch(await text('#cpList41'),/整理课堂笔记/);
  await tap('.undo47');await p.waitForSelector('#cpList41 [data-row47=work-1] .tick42')
 }
 console.log('PASS 320 undo stays clear of account, more, refresh, and next item. Both sheets opened without unmarking');
 // Without the sync row in view, the alternate action remains reachable above the dock.
 await p.setViewportSize({width:320,height:568});await wait(350);
 await ev("document.querySelector('#cpList41 [data-row47=work-1] .tick42').scrollIntoView({block:'center',behavior:'instant'})");await wait(380);
 assert(await ev("document.getElementById('phase42').getBoundingClientRect().top<0"));
 await tap('#cpList41 [data-row47=work-1] .tick42');await p.waitForSelector('#msg button.undo47');await shot('320-scrolled');
 await tap('#msg button.undo47');await p.waitForSelector('#cpList41 [data-row47=work-1] .tick42');
 console.log('PASS 320x568 scrolled list, visible undo restores work 1');
 await ev("scrollTo({top:0,behavior:'instant'});toast('')");await p.setViewportSize({width:390,height:844});await wait(400);
 await tap('#cpList41 .tick42');await p.waitForSelector('.undoNotice47 button');
 await tap('#cpList41 .tick42');await p.waitForSelector('.undoNotice47 button');assert.equal(await loc('.undoNotice47').count(),1);
 await tap('button.undo47');await wait(350);assert.doesNotMatch(await text('#cpList41'),/整理课堂笔记/);assert.match(await text('#cpList41'),/期中自测/);
 console.log('PASS consecutive marks undo affects latest only');
 await tap('#cpList41 .tick42');await p.waitForSelector('.undoNotice47 button');await wait(6200);
 assert.equal(await loc('.undoNotice47').count(),0);assert(await loc('#phase42').isVisible());
 assert.equal(await ev('req47.length'),2);console.log('PASS original status visible after expiry and zero extra requests');
 await tap('#agenda42 details summary');
 for(const task of ['整理课堂笔记','期中自测']){
   const item=loc('#agenda42 details .task42').filter({hasText:task}).locator('.tick42.marked');
   await tap(item);await p.waitForSelector('#cpList41 .task42:has-text("'+task+'")')
 }
 await tap('#agenda42 details summary');
 await p.setViewportSize({width:430,height:900});await ev("Display41.choose('dark');scrollTo(0,0);toast('')");await wait(350);
 await shot('430-night');
 await ev("Display41.choose('light')");
 await p.setViewportSize({width:390,height:844});
 await tap('.totals47 button:first-child');assert.equal(await loc('#cpList41 .task42').count(),5);
 await p.fill('#cpSearch41','课堂');await wait(180);assert.equal(await loc('#cpList41 .task42').count(),1);
 await sub('course');assert.equal(await loc('#cpSearch41').inputValue(),'');
 await sub('work');assert.equal(await loc('#cpSearch41').inputValue(),'课堂');
 assert.equal(await loc('#cpList41 .task42').count(),1);
 await shot('390-work');
 await sub('todo');await tap('.totals47 button:first-child');assert.equal(await loc('#cpSearch41').inputValue(),'');
 assert.equal(await loc('#cpList41 .task42').count(),5);
 await sub('todo');await tap('#agenda42 details summary');await ev('scrollTo(0,510)');await wait(220);
 const y=await ev('scrollY');assert(y>300);
 await tab('教务');await tab('学习通');assert(await ev("!!document.querySelector('#agenda42 details[open]')"));assert(Math.abs(await ev('scrollY')-y)<8);
 await tab('学习通');assert(await ev('scrollY<6'));
 await tap('#cpList41 .tick42');await p.waitForSelector('.undo47');await wait(180);await p.reload();await ready();await tab('学习通');
 assert.doesNotMatch(await text('#cpList41'),/整理课堂笔记/);
 await tap('details summary');await tap('.tick42.marked');assert.match(await text('#cpList41'),/整理课堂笔记/);
 assert(await ev("!!document.querySelector('#agenda42 details[open]')"));
 assert(!await ev("JSON.stringify(state).includes('整理课堂笔记')"));assert.equal(await ev('req47.length'),0);
 await ev("scrollTo(0,0);toast('')");await wake('11:40');assert.match(await text('.deadline42'),/期中自测[\s\S]*距结束[\s\S]*20 分钟/);
 assert(await ev("getComputedStyle(document.querySelector('.front47')).getPropertyValue('--surface47')===getComputedStyle(document.querySelector('.front47')).getPropertyValue('--soft47')"),'live status color');
 await shot('390-live');
 await wake('12:00');assert.doesNotMatch(await text('#cpList41'),/期中自测/);
 assert.match(await text('#cpList41'),/切片观察记录[\s\S]*时刻待定/);await shot('390-noon');
 await wake('00:00','29');assert.doesNotMatch(await text('#cpList41'),/切片观察记录/);
 assert.match(await text('#cpList41'),/第二次讨论[\s\S]*今天 16:00 截止/);
 assert.match(await text('#cpList41'),/复习目录[\s\S]*时间待定/);
 for(const w of [320,390,430,768,1024]){
   await p.setViewportSize({width:w,height:850});await wait(150);await fit('todo '+w);
 }
 console.log('PASS status, scope, search and scroll restoration, mark undo, reload, midnight, 320–1024 light/dark and zero uploads');
 await p.close();
 const ticks=await setup();
 await ticks.clock.install({time:instant('10:07')});await ticks.clock.pauseAt(instant('10:10'));
 await ticks.goto(url);await ticks.waitForFunction("db&&document.querySelector('main.edition')");
 await ticks.evaluate("Opening.close();render('学习通');void Campus41.run('学习通')");await ticks.clock.fastForward(950);
 await ticks.waitForFunction("!!document.querySelector('.deadline42')");await ticks.evaluate("document.querySelector('#agenda42 details').open=true");
 await ticks.clock.fastForward(60000);assert.match(await ticks.innerText('.deadline42'),/19 分钟/);
 await ticks.clock.fastForward(19*60000);assert.doesNotMatch(await ticks.innerText('#cpList41'),/整理课堂笔记/);
 assert(await ticks.evaluate("!!document.querySelector('#agenda42 details[open]')"));
 console.log('PASS running foreground timer ticks on minute boundary, advances automatically, preserves disclosure state');
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

