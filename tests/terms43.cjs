'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const out='build/check43';fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,reducedMotion:'reduce',isMobile:true,hasTouch:true,colorScheme:'light',locale:'zh-CN',timezoneId:'Asia/Shanghai',serviceWorkers:'block'});
  p.setDefaultTimeout(6800);
  const errors=[];
  p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  await p.route(/^https?:/,r=>{errors.push('External request');return r.abort()});
  const wait=n=>p.waitForTimeout(n),ev=x=>p.evaluate(x),ready=x=>p.waitForFunction(x);
  const shot=async name=>{await wait(190);assert(await ev('document.documentElement.scrollWidth<=innerWidth+1'),name+' overflow');await p.screenshot({path:out+'/'+name+'.png'})};
  const click=async x=>{await p.locator(x).first().tap();await wait(185)};
  const nav=n=>click('nav [aria-label="'+n+'"]'),sub=s=>click('[data-section="'+s+'"]');
  const txt=async(sel='#cpList41')=>p.locator(sel).innerText();
  const active=()=>ev("document.querySelector('nav .d-hit[aria-current]')?.ariaLabel");
  const fixed=s=>p.clock.setFixedTime(new Date(s+'+08:00'));
  await fixed('2026-12-29T08:20:00');
  await p.addInitScript(()=>{
   const term='2026-2027学年第一学期',meta={term,firstDay:'2026-08-24',lastDay:'2027-01-17'};
   const ok=(records,meta={})=>({records,meta});
   const m={campus:'开元校区',campuses:['开元校区','西苑校区'],building:'公教楼',buildings:['公教楼','实验楼'],date:'2026-12-29',calendar:[[18,'2026-12-21','2026-12-27'],[19,'2026-12-28','2027-01-03'],[20,'2027-01-04','2027-01-10']]};
   window.school={parts:{home:{ready:true,meta:{account:'样例',term,week:1}},
    schedule:ok([
     ['流行病学','周一 第1、2节','公教 312','周老师','1-19周(单)',term],
     ['药理学 A','周二 第1、2节','医教 205','顾老师','16–19周',term],
     ['内科学','周二 第3、4节','医教 401','陈老师','1-20周',term],
     ['实验诊断学','周四 第3、4节','实验 218','叶老师','19周',term],
     ['外科学','周四 第5、6节','公教 106','田老师','17、19周',term],
     ['卫生经济学','周五 第3、4节','公教 312','蓝老师','11-18周',term],
     ['预防医学','周五 第1、2节','医教 508','江老师','1–12周',term],
     ['医学心理学','周三 第1、2节','公教 210','唐老师','17-20周',term],
     ['病理学','周五 第7、8节','医教 308','于老师','1-20周',term],
     ['临床技能','周一 第5、6节','实训 101','夏老师','17-20',term],
     ['儿科学','周三 第5、6节','医教 315','陆老师','19–20周',term],
     ['周末实习','周六 第1–4节','实训 201','赵老师','19周',term],
     ['偶数周实验','周一 第3、4节','实训 301','徐老师','1-20(双周)',term]
    ],meta),
    exam:ok([['药理学 A','2027-01-06','09:00–11:00','公教 205','18','正常']]),
    grade:ok([['医学心理学','91','3','4',term],['实验诊断学','85','3','3.5',term],['见习','合格','1','','春季']]),
    room:ok([['公教 302','第 1–2、3–4 节空闲','开元校区','92','公教楼',m.date,'1,2,3,4'],['公教 403','第 3–4、5–6 节空闲','开元校区','84','公教楼',m.date,'3,4,5,6']],m)}};
   window.study={parts:{
    course:ok([['流行病学','周老师','临床一班','60%','6','10','','c62.25',''],['流行病学','钱老师','兴趣班','','','','','c62.79',''],['往年课程','赵老师','往届','','','','','c71.32','2025-2026学年第一学期'],['内科学','陈老师','临床一班','80%','8','10','','c21.33','']]),
    work:ok([['队列研究选择题','流行病学','未提交','2026-12-29 20:00','c62.25','','1'],['自选研讨','流行病学','未提交','2026-12-30 19:30','c62.79','','2'],
     ['模拟四格表数据计算与分析','《流行病学》','未提交','约 2027-12-09 09:44','','','3'],['未标明班级的任务','流行病学','未提交','','','','4'],
     ['病例讨论记录','内科学','未提交','2027-01-03 20:00','c21.33','','5'],['往年作业','往年课程','未提交','','c71.32','','6']]),
    cxexam:ok([['内科学单元测验','内科学','未开始','2027-01-05 09:00','c21.33','','7']])}};
   window.calls=[];
   window.YdxAndroid={campus41:s=>{
    const m=JSON.parse(s);calls.push(m.kind);
    const data=structuredClone(m.kind==='exam'?school:study);
    if(m.action==='rooms'&&m.options.date==='2026-12-30'){
      const r=data.parts.room;r.meta.date=m.options.date;r.records[0][0]='公教 406';
      r.records.forEach(row=>row[5]=m.options.date);
    }
    setTimeout(()=>Campus41.receive(m.id,JSON.stringify(data)),20);
   }};
  });
  const boot=async()=>{await ready("db&&document.querySelector('main.edition')");await ev('Opening.close()');await wait(230)};
  await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);await boot();
  assert.deepEqual(await ev("[...document.querySelectorAll('nav .d-hit')].map(t=>t.ariaLabel)"),['刷题','教务','学习通','题库','资料','复习','我的']);
  assert.equal(await active(),'刷题');
  await nav('刷题');assert.match(await txt('main'),/导入题库/);await nav('题库');assert.equal(await active(),'题库');
  await nav('教务');await click('.login42');await ready("document.querySelector('.mini43')");
  assert.deepEqual(await ev('calls'),['exam']);await wait(2300);
  const selected=()=>p.locator('select[aria-label=教学周]').inputValue();
  assert.equal(await selected(),'19');assert.equal(await p.locator('.weekday43').count(),5);
  assert.match(await txt('.today43'),/二\s*29/);
  assert.doesNotMatch(await txt('.grid43'),/卫生经济学|预防医学|偶数周实验|周末实习/);
  assert.match(await txt('.grid43'),/流行病学/);
  assert.match(await txt('.week42'),/学校周历/);
  await shot('01-教务周览');
  for(const width of [320,390,430,700,844]){
   await p.setViewportSize({width,height:width>600?760:844});
   await wait(155);
   assert(await ev("(()=>{const a=[...document.querySelectorAll('.weekday43')].map(x=>x.getBoundingClientRect());return a.every((r,i)=>r.right<=innerWidth&&r.width>33&&(!i||a[i-1].right<r.left))})()"),'five columns at '+width);
   if(width!==390)await shot('周览-'+width);
  }
  await p.setViewportSize({width:390,height:844});
  await click('.end43 .link43');assert.equal(await p.locator('.weekday43').count(),7);assert.match(await txt('.grid43'),/周末实习/);
  await click('.end43 .link43');
  await click('.mini43 .tile43');assert.match(await txt('#overlay'),/周老师/);await ev('dismiss()');
  await sub('schedule');assert.equal(await selected(),'19');await shot('02-课表');
  await p.selectOption('select[aria-label=教学周]','18');
  assert.match(await txt('.grid43'),/卫生经济学/);
  await click('.pickWeek43 .soft42');
  assert.equal(await selected(),'19');
  for(const [s,name,title] of [['exam','03-考试','公教 205'],['room','04-空教室','公教 302'],['grade','05-成绩','88.00']]){
   await sub(s);assert((await txt('#agenda42')).includes(title),title);await shot(name);
  }
  await sub('room');await ev("Campus41.change('date','2026-12-30');void Campus41.run('教务','rooms')");
  await ready("document.querySelector('#cpList41')?.innerText.includes('公教 406')");
  assert.equal(await p.locator('input[aria-label=查询日期]').inputValue(),'2026-12-30');
  await ev("Campus41.change('date','2026-12-29')");assert.match(await txt('#cpList41'),/公教 302/);
  console.log('PASS cold start, seven tabs, one simulated login, week 19, Mon–Fri in one view, optional weekend, lesson details, three academic sections and five widths');
  await nav('学习通');await click('.login42');await ready("document.querySelector('.scopes43')");await wait(2300);
  assert.equal(await p.locator('#cpList41 .task42').count(),3);
  assert.doesNotMatch(await txt(),/自选研讨|四格表|往年|未标明/);await shot('06-学习通');
  await click('.scopes43 button:nth-child(2)');assert.match(await txt(),/四格表/);
  assert.match(await txt(),/自选研讨/);await shot('07-未确定学期');
  await sub('course');assert.equal(await p.locator('.progress42').count(),1);
  await click('.progress42');assert.match(await txt('#overlay'),/同名/);
  await p.locator('.pick43 button').filter({hasText:'其他学期'}).tap();await ready("!document.querySelector('.pick43')");
  await sub('todo');assert.doesNotMatch(await txt(),/自选研讨/);
  await click('.scopes43 button:nth-child(3)');assert.match(await txt(),/自选研讨/);
  await p.reload();await boot();assert.equal(await active(),'刷题');
  await nav('学习通');await click('.scopes43 button:nth-child(3)');assert.match(await txt(),/自选研讨/);
  await nav('教务');await ev("Display41.choose('dark')");await shot('08-深色周览');
  await ev("Display41.choose('light');school.parts.grade={error:'page'};school.parts.exam={error:'network'};school.parts.room={error:'login'}");
  await click('.syncBtn');await ready("document.querySelector('.reason43')");
  await sub('room');assert.match(await txt('.reason43'),/单独授权/);assert.match(await txt('#cpList41'),/公教 302/);
  await sub('grade');assert.match(await txt('.reason43'),/保留上次结果/);assert.match(await txt('#agenda42'),/88.00/);
  await sub('exam');assert.match(await txt('#agenda42'),/公教 205/);await shot('09-保留上次结果');
  console.log('PASS current vs same-name electives, distant estimates, missing links, persistent per-class correction, dark appearance and failed refresh preserving last results');
  await fixed('2027-01-04T07:00:00');await sub('day');assert.equal(await selected(),'20');
  assert.match(await txt('.grid43'),/偶数周实验/);assert.doesNotMatch(await txt('.grid43'),/流行病学/);
  await fixed('2027-03-02T07:00:00');
  await ev("school.parts.home.meta={account:'样例',term:'2026-2027学年第二学期'};school.parts.schedule={records:[['新学期课程','周二 第1、2节','实训 504','王老师','1-16','2026-2027学年第二学期']],meta:{term:'2026-2027学年第二学期',firstDay:'2027-03-01'}};void Campus41.run('教务')");
  await ready("document.body.innerText.includes('新学期课程')");
  assert.equal(await selected(),'1');assert.doesNotMatch(await txt('#agenda42'),/公教 205|流行病学/);
  await sub('room');assert.doesNotMatch(await txt('#agenda42'),/公教 302/);
  assert.deepEqual(errors,[]);
  console.log('PASS week 20 and spring semester rollover, no stale exam or room, no access to any external site');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
