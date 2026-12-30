'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright-core');
const {pages,payload}=require('./fixtures42.cjs'),{collector,steps,renew}=require('../web/Campus41.json');
const make=(fn,...args)=>'('+fn+')('+args.map(x=>JSON.stringify(x)).join(',')+')';
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({serviceWorkers:'block'}),hits=[],errors=[];
  let fixture='',failSlot=false,failGrade=false;
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',async r=>{
    const u=new URL(r.request().url()),k=decodeURI(u.pathname);
    if(r.request().isNavigationRequest())return r.fulfill({body:fixture,contentType:'text/html; charset=utf-8'});
    hits.push(u);
    if(u.origin!==new URL(p.url()).origin||!(k in payload)){errors.push(k);return r.abort()}
    if(failSlot&&u.searchParams.get('startUnit')==='5')return r.fulfill({status:503,body:''});
    if(failGrade&&k.includes('grade'))return r.fulfill({status:401,body:''});
    const v=payload[k];
    return typeof v==='string'?r.fulfill({body:v,contentType:'text/html; charset=utf-8'}):r.fulfill({json:v});
  });
  async function open(url,s){fixture='<meta charset=utf-8>'+s;await p.goto(url)}
  async function source(step,options={},html=pages[step],url=steps[step]){
    await open(url,html);
    for(let i=0;i<85;i++){
      const result=JSON.parse(await p.evaluate(make(collector,step,options,i?'poll':'start')));
      if(!result.wait)return result;
      await p.waitForTimeout(35);
    }
    throw Error('timeout '+step);
  }
  const head=await source('home');assert.equal(head.meta?.week,12);assert.equal(head.meta.account,'示例同学');
  assert.equal((await source('home',{},'<input type=password>')).error,'login');
  assert.equal((await source('home',{},'请不要过快点击')).error,'busy');
  const menu='<select><option selected>第 1 教学周</option><option>第 2 教学周</option></select>';
  const home=pages.home.replace('第 12 教学周',menu);
  assert.equal((await source('home',{},home)).meta?.week,undefined);
  assert.equal((await source('home',{},home+'当前教学周：第19周')).meta?.week,19);
  assert.equal((await source('home',{},home+'第1教学周  第19教学周')).meta?.week,undefined);
  assert.equal((await source('home',{},home+'<div data-current-week="19">学期第1周</div>')).meta?.week,19);
  const schedule=await source('schedule');assert.equal(schedule.records?.length,2,JSON.stringify(schedule));assert.equal(schedule.records[0][1],'周二 第3、4节');assert.match(schedule.records[1][0],/示例实验/);
  assert(hits.some(u=>u.searchParams.get('ids')==='32'&&u.searchParams.get('semester.id')==='110'));
  const exam=await source('exam');assert.equal(exam.records?.[0][4],'18',JSON.stringify(exam));
  assert((await source('exam',{},'暂无考试安排')).verifiedEmpty);
  assert.equal((await source('exam',{},'<p>学校通知</p>')).error,'page');
  assert.equal(schedule.meta.semester,'110');
  assert.equal((await source('exam',{semester:schedule.meta.semester},'<main>等待学期表单</main>')).records[0][4],'18');
  assert.equal(hits.at(-1).searchParams.get('semester.id'),'110');
  assert.equal((await source('home',{},'<p>学生个人信息 · 教学周：19</p>')).meta.week,19);
  assert.equal((await source('home',{},'<p>课程查询 2026-2027学年 第一学期 第19周</p>')).meta.week,19);
  console.log('PASS semester handoff from schedule in absence of exam form and two week formats');
  const picked=await source('home',{},'<p>学生主页</p><select name="semester.id"><option value="4">2025-2026学年第二学期</option><option value="6" selected data-start-date="2026/8/24">2026-2027学年第一学期</option></select><span data-current-week="19"></span>');
  assert.equal(picked.meta.term,'2026-2027学年第一学期');assert.equal(picked.meta.week,19);
  assert.equal(picked.meta.firstDay,'2026-08-24');assert.equal(picked.meta.semester,'6');
  const weekOptions=await source('schedule',{},'<input name="ids" value="32"><input name="semester.id" value="110"><select><option>第19周 (2026-12-28 至 2027-01-03)</option></select>');
  assert.deepEqual(weekOptions.meta.calendar,[[19,'2026-12-28','2027-01-03']]);
  const grade=await source('grade');assert.equal(grade.records?.[0][1],'92',JSON.stringify(grade));
  const viaMenu=await source('grade',{},'<button onclick="openTab(\'/eams/teach/grade/course/person.action\')">成绩查询</button>');
  assert.equal(viaMenu.records?.[0][1],'92');
  assert.equal((await source('grade',{},'<div>学生主页</div>')).records?.[0][1],'92');
  assert.equal((await source('grade',{},'<table><tr><th>课程名</th><th>课程学分</th><th>平时成绩</th><th>总 评 成 绩</th><th>课程绩点</th></tr><tr><td>示例课</td><td>2</td><td>16</td><td>82</td><td>3.2</td></tr></table>')).records[0][1],'82');
  failGrade=true;assert.equal((await source('grade')).error,'login');failGrade=false;
  assert.equal((await source('grade',{},'<a href="https://example.org/eams/grade.action">成绩</a>')).error,'page');
  console.log('PASS EAMS authentication, schedule form, teaching week, labs, exam seats, empty vs unrecognized, read-only grade navigation and partial failure');
  const req={date:'2026-12-29'},room=await source('room',req);
  assert.equal(room.records?.length,1,JSON.stringify(room));assert.equal(room.records[0][6],'1,2,3,4,5,6,7,8,9,10');
  const slots=hits.filter(x=>x.pathname.endsWith('/detail'));assert.equal(slots.length,5);assert(slots.every(x=>x.searchParams.get('weekday')==='2'));
  assert.equal((await source('room',{date:'2050-01-01'})).error,'calendar');
  failSlot=true;assert.equal((await source('room',req)).error,'network');failSlot=false;
  console.log('PASS five room periods, date to weekday, merger, bad calendar and incomplete response rejected');
  const wk='/api/idleclassroom/week/开元校区',prev=payload[wk];
  payload[wk]=[{weekOfSemester:19,startDay:'2026/12/28',endDay:'2027/1/3'}];
  failSlot=true;
  const broken=await source('room',req);assert.equal(broken.error,'network');assert(!broken.records);assert.deepEqual(broken.meta.calendar,[[19,'2026-12-28','2027-01-03']]);
  failSlot=false;payload[wk]=prev;
  const both=await source('work',{},'<ul class="nav"><li data-course-name="流行病学" data-course-id="32" data-clazz-id="10" data-deadline="1798531200000"><p>报告</p><span class="status">未提交</span></li><li data-course-name="流行病学"><a href="/work/?courseId=32&classId=20&workId=7"><p>同名</p></a><span class="status">未提交</span><div class="time">剩余8270小时11分钟</div></li></ul>');
  assert.deepEqual(both.records.map(r=>r[4]),['c32.10','c32.20']);assert.equal(both.records[1][6],'7');assert.match(both.records[1][3],/^约 20/);assert.match(both.records[0][3],/^2026-12-/);
  console.log('PASS selected semester dates, week dropdown, menu and history score labels, partial room calendar and class-specific assignment IDs');
  const course=await source('course');
  assert.equal(course.progressTargets?.length,1,JSON.stringify(course));assert.equal(course.records[1][3],'0%');
  assert(!JSON.stringify(course.records).includes('fixture'));
  const t=course.progressTargets[0];
  const progress=await source('progress',{pEnc:t.pEnc},pages.progress,t.url);
  assert.deepEqual(progress.records,[['60%','3','5']]);
  assert.equal((await source('progress',{},'已完成 7/6',t.url)).error,'page');
  assert.equal((await source('course',{},'<pre>{"channelList":[]}</pre>')).verifiedEmpty,true);
  assert.equal((await source('course',{},'<pre>{"channelList":[{"cataid":"100000002"}]}</pre>')).error,'page');
  const tasks=await source('work');assert.equal(tasks.records?.length,2);assert.match(tasks.records[0][3],/^约 20/);
  assert.equal((await source('cxexam')).error,'page');
  assert.equal((await source('cxtable')).records[0][0],'随堂测验');
  assert.equal((await source('cxexam',{},'<ul class="ks_list"><li><dl><dt>期末考试</dt></dl><span class="ks_state">未开始</span></li></ul>')).records[0][0],'期末考试');
  assert.equal((await source('work',{},'没有作业')).verifiedEmpty,true);
  assert.equal((await source('work',{},'<input type="password">')).error,'login');
  console.log('PASS course, zero vs unknown, task count, deadlines, exam list and table fallback, no links in projected records');
  const auth='<input id="phone" name="username"><input id="pwd" type="password"><button id="loginBtn" onclick="window.clicks=(window.clicks||0)+1">登录</button>';
  for(const school of [true,false]){
    const endpoint=school?'https://cas.haust.edu.cn/cas/login':steps.login;
    const attempt=()=>p.evaluate(make(renew,school,'fixture','sample'));
    if(school){
      await open(endpoint,'<main></main>');
      const probe=mode=>p.evaluate(make(collector,'home',{},mode)).then(JSON.parse);
      assert.deepEqual(await probe('start'),{wait:true});
      await p.evaluate(html=>{document.querySelector('main').innerHTML=html},auth);
      await p.waitForTimeout(360);assert.deepEqual(await probe('poll'),{error:'login'});
      assert.equal(await p.evaluate('window.clicks||0'),0);
      console.log('PASS delayed campus form hydration does not spend a renewal before the form exists');
    }
    await open('https://example.org/login',auth);assert.equal(await attempt(),'refused');
    await open(endpoint,auth+'<input placeholder="短信验证码">');assert.equal(await attempt(),'verify');
    assert.equal(await p.inputValue('#pwd'),'');
    await open(endpoint,auth);assert.equal(await attempt(),'sent');assert.equal(await attempt(),'refused');
    await p.waitForTimeout(200);assert.equal(await p.evaluate('window.clicks'),1);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS two simulated forms, one attempt, pause on verification, refuse untrusted origins, no traffic to live sites');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

