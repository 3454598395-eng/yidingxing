'use strict';
// Real controls with a local controllable wall clock. See real35.cjs for the
// separate one-minute wall-clock test. All study examples are disposable.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:'chrome'}),out='build/grove35';
 fs.mkdirSync(out,{recursive:true});
 try{
  const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:430,height:932},locale:'zh-CN',reducedMotion:'reduce'});
  const errors=[],e=x=>p.evaluate(x),ok=async x=>assert(await e(x),x);
  p.on('pageerror',x=>{console.error(x.message);errors.push(x.message)});await p.route(/^https?:/,r=>{errors.push(r.request().url());r.abort()});
  p.on('dialog',d=>d.accept());
  await p.addInitScript(()=>{
    const base=Date.now;
    Date.now=()=>base()+Number(localStorage.getItem('qa35')||0);
    window.add35=ms=>{localStorage.setItem('qa35',String(Number(localStorage.getItem('qa35')||0)+ms));Grove35.tick()};
  });
  const idle=()=>p.waitForFunction("db&&document.querySelector('main.edition')");
  const shot=async n=>{await p.waitForTimeout(100);await p.screenshot({path:out+'/'+n+'.png'})};
  const tap=name=>p.getByRole('button',{name,exact:true}).last().tap();
  const close=()=>p.locator('#overlay header button').tap(),open=()=>p.locator('main .g-home').tap();
  p.setDefaultTimeout(5200);
  await p.goto(pathToFileURL(path.resolve('index.html')).href);await idle();
  await shot('welcome');await open();await shot('choose');
  await tap('我的杏林');await shot('empty');await tap('种树');
  for(const n of ['杏花','云杉','银杏','红枫','玉兰','蓝花楹'])await tap(n);
  const input=p.locator('#g35Minute');for(const value of ['0','181','1.2']){await input.fill(value);await ok("$('g35Start').disabled")}
  await input.fill('15');
  await p.locator('.g-drop select').selectOption({label:'自定义'});
  await ok("$('g35Start').disabled");
  await p.locator('#g35Tag').fill('药理学 <复习>');
  await tap('选项');await p.locator('#g35Options input[type=checkbox]').first().check();
  await tap('收藏这组设置');await ok('state.groveFavorite35.minutes===15&&state.groveFavorite35.away');
  await tap('红枫');await ok("!!document.querySelector('.g-favorite button:nth-child(2)')");
  await tap('蓝花楹');await ok("document.querySelector('.g-favorite').textContent==='取消收藏'");
  await p.locator('#g35Minute').fill('31');await tap('使用收藏组合');
  await tap('开始专注 · 15 分钟');await shot('seed');
  await e('add35(4*60000);window.dispatchEvent(new Event("pagehide"));add35(200000);window.dispatchEvent(new Event("pageshow"))');
  await ok('state.sprout35.from===0&&state.sprout35.elapsed<241000');await shot('pause');
  await p.waitForTimeout(180);await p.reload();await idle();await open();await ok("state.sprout35.from===0");
  await tap('继续');await e('add35(8*60000)');await shot('growth');await tap('收起去学习');
  await e('add35(3*60000+1500);Grove35.tick();Grove35.tick()');
  await ok("state.grove35.length===1&&state.grove35[0].ms===900000&&state.grove35[0].parts.length===2&&state.grove35[0].tag==='药理学 <复习>'");
  await open();await tap('我的杏林');await ok("!$('g35').querySelector('复习')");await shot('one');
  await tap('种树');await tap('云杉');await tap('正计时');await tap('开始专注 · 正计时');
  await e("add35(301000)");await tap('结束并收树');await p.waitForTimeout(2450);await shot('finish');
  await tap('再种一棵');await tap('倒计时');await tap('10 分');await tap('选项');
  await p.locator('#g35Options input[type=checkbox]').first().uncheck();await p.locator('#g35Options input[type=checkbox]').last().check();
  await tap('开始专注 · 10 分钟');await e('add35(670000)');
  await ok("$('g35Clock').textContent.startsWith('+01:')&&state.grove35.length===2");
  await tap('结束并收树');await ok('state.grove35.length===3&&state.grove35.at(-1).ms>=670000');
  await tap('再种一棵');await tap('选项');await tap('使用收藏组合');
  await tap('开始专注 · 15 分钟');await e('add35(60000)');
  await tap('提前结束');await tap('继续专注');await ok('!!state.sprout35');await tap('提前结束');await tap('确认提前结束');
  await ok('state.grove35.length===4&&!state.grove35.at(-1).ok');await close();
  console.log('PASS kinds, tags, favourite, limits, hide/pause, resume across restart, count-up, extension, early end, no duplicates.');
  await e("Find.open('专注十分钟');Find.execute()");
  await ok("$('g35Start').textContent.includes('10 分钟')");await close();
  await e("Report.timer(1);Grove35.toggle('away',false);Grove35.toggle('extend',false);Grove35.begin();add35(15100);dismiss()");
  await p.waitForTimeout(250);await p.reload();await idle();await ok('state.sprout35.from>0');
  await e('add35(46000)');await ok("state.grove35.length===5&&state.grove35.at(-1).ms===60000");
  await e(`(async()=>{
    const light=await Archive30.write(Migrate30.encode(await Migrate30.collect(false)),'light');
    const base=await Archive30.write(Migrate30.encode(await Migrate30.collect(true)),'full');
    const f=await Archive30.read(base.archive);
    const restored=await Migrate30.decode(f);
    const clone=await Migrate30.decode(await Archive30.read(light.archive));
    if(clone.study.grove35.length!==5||restored.study.grove35.length!==5)throw Error('focus without bank');
    state.grove35.pop();save();
    const delta=await Archive30.write(Migrate30.encode(await Migrate30.collect(true)),'delta','',f);
    const resumed=await Migrate30.decode(await Archive30.read(delta.archive,'',f));
    if(resumed.study.grove35.length!==4)throw Error('delta');
    await Backup30.apply(restored);
    if(state.grove35.length!==5)throw Error('restoring');
    const prev=await Shelf.get('ydx-before-30');
    await Backup30.apply(prev);
    if(state.grove35.length!==4)throw Error('rollback');
    const legacy={study:{banks:[],i:0,log:[],pendingAI:{}}};
    await Backup30.apply(legacy);
    if(state.grove35.length!==4)throw Error('legacy');
    Report.timer(1);Grove35.begin();dismiss();
    let safe=false;try{await Backup30.apply(restored)}catch(e){safe=e.message.includes('专注')}
    if(!safe||!state.sprout35)throw Error('active restore');
    Grove35.stop(true)
  })()`);
  console.log('PASS full, delta, light without banks, rollback, legacy, active guard, natural-language and restarted timer.');
  // Use the same dates on New Year's Day and in all local time zones.
  await e(`add35(+new Date(2026,11,22,15,0,0)-Date.now());state.grove35=[];const ref35=Date.now()-3600000;
   for(let i=32;i>=0;i--){const at=ref35-i*86400000*([1,2,4,6][i%4])-i*3600000;const r=GroveModel.start({...GroveModel.standard,kind:i%6,tag:['复习','刷题','病理学','阅读'][i%4],minutes:[25,45,10,20][i%4]},at);state.grove35.push(GroveModel.finish(r,at+60*60000))}
   state.grove35.sort((a,b)=>a.at-b.at);Grove35.open();Grove35.switchTo(1);Grove35.range(3)`);
  await p.waitForTimeout(2400);
  await ok("document.querySelector('.g-plots').textContent.includes('/ 4')");await tap('下一页树木');await ok(`document.querySelectorAll('.g-print48').length===9&&document.querySelector('.g-plots span').innerText==='2 / 4'`);await tap('上一页树木');
  for(const t of ['日','周','月','年']){
    await tap(t);await tap('上一时段');await tap('下一时段');await ok("document.querySelector('.g-dates button:last-child').disabled");
  }
  await shot('grove');await tap('成就');await shot('badges');await tap('我的杏林');
  await tap('查看更多');await ok("document.querySelectorAll('.g-entry').length===18");
  await p.locator('.g-remove').first().tap();await ok("state.grove35.length===32");await close();
  await e("demo();render('首页');Grove35.open()");await shot('bank');
  for(const [width,height] of [[320,568],[375,667],[430,932],[932,430],[834,1194],[1440,900]]){
   await p.setViewportSize({width,height});
   for(let i=0;i<3;i++){
     await e('Grove35.switchTo('+i+')');
     await ok("document.documentElement.scrollWidth<=innerWidth&&$('g35').parentElement.scrollWidth<=$('g35').parentElement.clientWidth+1");
   }
  }
  await p.setViewportSize({width:430,height:932});
  await close();await e("state.reading={...state.reading,theme:'dark'};Flow.style();render('首页');Grove35.open();Grove35.switchTo(1);Grove35.range(3)");
  await p.waitForTimeout(2400);await shot('night');await close();await p.waitForTimeout(200);
  await e("render('资料');Shelf.add()");
  await p.locator('#sFiles').setInputFiles({name:'杏林测试.txt',mimeType:'text/plain',buffer:Buffer.from('测试阅读。'.repeat(1100))});
  await p.locator('#sSave').tap();await p.waitForSelector('[data-book]');
  if(!await p.locator('#reader').count())await p.locator('[data-book]').first().tap();
  await p.waitForSelector('#reader');await e('window.originalReader=$("reader");Shelf.tools()');
  await p.locator('#overlay .v-item').filter({hasText:'专注森林'}).tap();await p.locator('#g35Start').tap();await tap('收起去学习');
  await ok("$('reader')===originalReader&&!!state.sprout35");
  assert.deepEqual(errors,[]);
  console.log('PASS day/week/month/year, multiple album pages, deletion, six sizes, dark appearance and in-place reading. No HTTP requests.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
