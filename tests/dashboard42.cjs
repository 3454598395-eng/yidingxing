'use strict';
const {chromium}=require('playwright-core'), assert=require('node:assert/strict'), fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const out='build/check42';fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  let p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,colorScheme:'light'});
  let errors=[],leaks=[];p.setDefaultTimeout(5500);
  p.on('pageerror',x=>{console.log('ERROR',x.message);errors.push(x.message)});
  p.on('dialog',d=>d.accept());await p.route(/^https?:/,r=>{leaks.push(r.request().url());return r.abort()});
  const wait=ms=>p.waitForTimeout(ms),run=x=>p.evaluate(x),ready=x=>p.waitForFunction(x),tap=async x=>{await p.locator(x).first().tap();await wait(150)};
  const tab=async name=>{await tap('nav button[aria-label="'+name+'"]');await ready("page==='"+name+"'");await wait(175)};
  const sub=async name=>{await tap('[data-section="'+name+'"]');await ready("document.querySelector('[data-section="+name+"]').ariaPressed==='true'")};
  const shot=async name=>{await wait(290);await p.screenshot({path:out+'/'+name+'.png'});assert(await run("document.documentElement.scrollWidth<=innerWidth+1"),name)};
  const boot=async()=>{await ready("typeof db!=='undefined'&&db&&document.querySelector('main.edition')");await run("Opening.close()");await wait(400)};
  await p.addInitScript(()=>{
    window.requests=[];window.YdxAndroid={campus41:payload=>{requests.push(JSON.parse(payload))}};
    const d=new Date(Date.now()+8*3600000),today=d.toISOString().slice(0,10),day='日一二三四五六'[d.getUTCDay()];
    const due=new Date(+d+2700000).toISOString().slice(0,16).replace('T',' ');
    const later=new Date(+d+2*86400000).toISOString().slice(0,10);
    const ok=(records,meta={})=>({records,meta});
    window.mockA={parts:{home:{ready:true,meta:{account:'模拟同学',week:12}},
      schedule:ok([['病理学','周'+day+' 第1、2节','医教楼 304','示例教师','1-16周'],['药理学','周'+day+' 第3、4节','实验楼 206','模拟教师','1-16周'],['内科学','周'+day+' 第5、6节','公教 205','模拟教师','2-18周'],['内科学','周一 第7、8节','公教 205','','1-16周'],['流行病学','周四 第1、2节','公教 510','','1-16周'],['影像诊断','周日 第5、6节','临床楼','','1-15周(单)'],['医学心理学','周三 第7、8节','公教 401','','1-16周'],['实验诊断','周五 第3–4节','公教 109','','2-18周'],['临床技能','周六 第5–7节','实验室','','2-18周']],{term:'秋季学期'}),
      exam:ok([['药理学',later,'09:00–11:00','公教楼 305','18','正常'],['病理学',today,'15:00–17:00','医教楼 402','09','正常']]),
      grade:ok([['病理学','90','4','4.0','秋季'],['药理学','75','2','2.5','春季'],['医学心理学','合格','1','','秋季']]),
      room:ok([['公教 303','第1–4节空闲','开元校区','84','公教楼',today,'1,2,3,4'],['公教 405','第3、4节空闲','开元校区','60','公教楼',today,'3,4']],{campus:'开元校区',campuses:['开元校区','西苑校区'],building:'公教楼',buildings:['公教楼','实验楼'],date:today})}};
    window.mockB={parts:{work:ok([['受体与药物作用','药理学','未提交',due],['病理切片观察','病理学','已提交',today]]),cxexam:ok([['抗菌药物随堂测验','药理学','未开始',later+' 18:00']]),course:ok([['病理学','示例教师','临床一班','58%','7','12'],['药理学','模拟教师','临床一班','80%','16','20'],['内科学','','临床一班']])}};
    window.reply42=val=>Campus41.receive(requests.at(-1).id,JSON.stringify(val));
  });
  await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);await boot();
  const checkHeading=async()=>{
    for(const width of [320,360,390,430,844]){
      await p.setViewportSize({width,height:844});
      await wait(90);
      const heading=await p.locator('.lead42 h2').evaluate(el=>({
        lines:el.getBoundingClientRect().height/parseFloat(getComputedStyle(el).lineHeight),
        fits:el.scrollWidth<=el.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1
      }));
      assert(heading.lines<=1.1&&heading.fits,'login title at '+width+' '+JSON.stringify(heading));
    }
    await p.setViewportSize({width:390,height:844});
  };
  await tab('教务');await checkHeading();await shot('connect');assert.equal(await run("requests.length"),0);
  await tap('.login42');assert.equal(await run('requests[0].action'),'sync');
  await run("reply42({phase:'schedule'})");assert.equal(await p.locator('#phase42').innerText(),'正在读取课表');
  await run("reply42(mockA)");await ready("!!document.querySelector('.lesson42')");await wait(2400);await shot('day');
  await sub('schedule');await tap('.week42 .row42 button:last-child');await shot('week');assert(!(await p.locator('.grid43').innerText()).includes('影像诊断'));
  await sub('exam');await shot('exam');assert.equal(await p.locator('.exam42').count(),2);
  await sub('grade');await shot('grades');assert((await p.locator('.cpStats').innerText()).includes('85.00'));
  await sub('room');await shot('rooms');await tap('.filters42 .chips42 button:nth-child(2)');assert.equal(await p.locator('.room42').count(),1);
  await tap('.filters42 .chips42 button:nth-child(3)');assert.equal(await p.locator('.room42').count(),1);
  assert.equal(await p.locator('.filters42 .chips42 .chosen').count(),2);
  await tap('.fav42');await ready("!!document.querySelector('.fav42[aria-pressed=true]')");
  await tap('.filters42 .chips42 button:nth-child(4)');assert.equal(await p.locator('.room42').count(),0);
  await tap('.filters42 .chips42 button:first-child');assert.equal(await p.locator('.room42').count(),2);
  await tap('.filters42 .chips42 button:nth-child(2)');
  await tap('.filters42 button.soft42');assert.equal(await run('requests.at(-1).action'),'rooms');
  await run("reply42({error:'network'})");await wait(200);assert.equal(await p.locator('.room42').count(),1);
  await p.selectOption('.filters42 select:nth-child(2)','实验楼');await wait(150);assert.equal(await p.locator('.room42').count(),0);await tap('.history42 button');
  await tab('学习通');await checkHeading();console.log('PASS two login headings at 320, 360, 390, 430 and 844');await shot('connect-cx');await tap('.login42');await run('reply42(mockB)');await ready("!!document.querySelector('.deadline42')");await wait(2400);await shot('todo');
  await tap('.tick42');await wait(300);assert(!(await p.locator('.deadline42').innerText()).includes('受体'));await tap('details summary');await tap('.tick42.marked');await wait(280);
  await sub('course');await shot('progress');assert.equal(await p.locator('.meter42').count(),2);
  await sub('work');await shot('work');await sub('cxexam');await shot('cxexam');
  await run("Display41.choose('dark')");await sub('todo');await wait(2400);await shot('night');
  await tap('.tools42 button:first-child');await shot('settings');await run("dismiss()");
  await p.reload();await boot();await tab('学习通');await ready("!!document.querySelector('.deadline42')");
  assert.equal(await run('requests.length'),0);
  await tab('教务');await sub('grade');await tap('.syncBtn');
  await run("reply42({parts:{grade:{records:[]},exam:{records:[],verifiedEmpty:true},schedule:{error:'network'},room:{error:'login'}}})");await wait(240);
  assert.equal(await p.locator('#cpList41 .line42').count(),3);await sub('exam');assert.equal(await p.locator('.exam42').count(),0);
  await sub('room');assert.equal(await p.locator('.room42').count(),2);assert.equal(await p.locator('.fav42[aria-pressed=true]').count(),1);
  await run("Campus41.enter('grade');void Campus41.run('教务')");await wait(200);await run("var staleId=requests.at(-1).id;Campus41.cancel()");await wait(180);
  await run("Campus41.receive(staleId,JSON.stringify({parts:{grade:{records:[],verifiedEmpty:true}}}))");assert.equal(await p.locator('#cpList41 .line42').count(),3);
  console.log('PASS full one-login sync, day/week, exam, grades, offline room separation, task toggles and progress, failed/empty, persistence, late cancellation');
  for(const w of [320,430,844]){
    await p.setViewportSize({width:w,height:w===844?390:840});await wait(270);
    for(const name of ['教务','学习通']){
     await tab(name);
     for(const val of name==='教务'?['day','schedule','grade','room']:['todo','course','work']){
       await sub(val);if(val==='schedule')await tap('.week42 .row42 button:last-child');await shot(val+w)
     }
    }
  }
  assert(!(await run('JSON.stringify(state)')).includes('受体与药物作用'));assert.deepEqual(leaks,[]);assert.deepEqual(errors,[]);
  console.log('PASS four viewport widths, dark mode, no external requests and no record in study state')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
