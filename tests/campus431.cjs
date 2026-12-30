'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const out=process.env.CAMPUS_SHOTS||'build/check431';fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,reducedMotion:'reduce',isMobile:true,hasTouch:true,colorScheme:'light',locale:'zh-CN',timezoneId:process.env.SCHOOL_TEST_TZ||'Asia/Shanghai',serviceWorkers:'block'});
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
  await fixed('2026-12-29T12:00:00');
  await p.addInitScript(()=>{
   const term='2026-2027学年第一学期',meta={term,firstDay:'2026-08-24',lastDay:'2027-01-17'};
   const ok=(records,meta={})=>({records,meta});
   const m={campus:'开元校区',campuses:['开元校区','西苑校区'],building:'公教楼',buildings:['公教楼','实验楼'],date:'2026-12-29',calendar:[[18,'2026-12-21','2026-12-27'],[19,'2026-12-28','2027-01-03'],[20,'2027-01-04','2027-01-10']]};
   window.school={parts:{home:{ready:true,meta:{account:'样例',term}},
    schedule:ok([['流行病学','周一 第1、2节','公教 312','周老师','1-19周',term],['内科学','周二 第3、4节','医教 401','陈老师','1-20周',term]],meta),
    exam:ok([
      ['医学心理学','2026-12-28','14:00–16:00','公教 301','03','正常'],
      ['药理学 A','2027-01-06','09:00–11:00','公教 205','18','正常'],
      ['内科学','2026-12-29','08:30–10:30','医教 101','09','正常'],
      ['流行病学','2026-12-29','14:30–16:30','医教 402','26','正常']]),
    grade:ok([['外科学','92','3','4',term]]),
    room:ok([['公教 302','第 1–2、3–4 节空闲','开元校区','92','公教楼',m.date,'1,2,3,4'],['公教 403','第 3–4、5–6 节空闲','开元校区','84','公教楼',m.date,'3,4,5,6']],m)}};
   window.study={parts:{
    course:ok([['流行病学','周老师','临床一班','60%','6','10','','c62.25',''],['流行病学','钱老师','兴趣班','','','','','c62.79',''],['往年课程','赵老师','往届','','','','','c71.32','2025-2026学年第一学期'],['内科学','陈老师','临床一班','80%','8','10','','c21.33','']]),
    work:ok([['队列研究选择题','流行病学','未提交','2026-12-29 20:00','c62.25','','1'],['自选研讨','流行病学','未提交','2026-12-30 19:30','c62.79','','2'],
     ['模拟四格表数据计算与分析','《流行病学》','未提交','约 2027-12-09 09:44','','','3'],['未标明班级的任务','流行病学','未提交','','','','4'],
     ['病例讨论记录','内科学','未提交','2027-01-03 20:00','c21.33','','5'],['往年作业','往年课程','未提交','','c71.32','','6']]),
    cxexam:ok([['内科学单元测验','内科学','未开始','2027-01-05 09:00','c21.33','','7']])}};
   study.parts.home={ready:true,meta:{account:'本地模拟'}};
   study.parts.course.records.push(['科研写作','唐老师','自主选修','30%','3','10','','c80.11','']);
   study.parts.cxexam.records.push(['拓展测验','流行病学','未开始','2027-01-04 09:00','c62.79','','8']);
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

  const scope=async name=>{await p.locator('.scopes43 button').filter({hasText:name}).first().tap();await wait(175)};
  const course=name=>p.locator('.courseCard431').filter({hasText:name}).first();
  const press=async(name,action)=>{await course(name).getByRole('button',{name:action,exact:true}).tap();await wait(340)};
  const ensureFit=async()=>{
    for(const width of [320,356,390,430,768]){
      await p.setViewportSize({width,height:844});
      assert(await ev("document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('.scopes43 button,.termAction431,.exam42')].every(b=>b.scrollWidth<=b.clientWidth+1)"),'overflow '+width);
    }
    await p.setViewportSize({width:390,height:844});
  };
  const snap=async name=>{
    await p.setViewportSize({width:390,height:990});
    await ev('window.scrollTo(0,0)');await ready("!document.getElementById('msg').textContent");await wait(320);await shot(name);
    await p.setViewportSize({width:390,height:844});
  };
  await nav('教务');await click('.login42');await ready("document.querySelector('.mini43')");await wait(2200);
  assert.match(await txt('.nextExam431'),/流行病学/);
  await sub('exam');
  const past='.exam42.archived431';
  assert.equal(await p.locator(past).count(),2);
  assert.deepEqual(await p.locator('.exam42 b').allTextContents(),['流行病学','药理学 A','内科学','医学心理学']);
  assert.match(await txt('#agenda42'),/未考 2 门/);
  await ensureFit();
  const dim=()=>ev("getComputedStyle(document.querySelector('.archived431')).backgroundColor!==getComputedStyle(document.querySelector('.state-next')).backgroundColor");
  assert(await dim());await snap('01-exams');
  await click(past);assert.match(await txt('#overlay'),/内科学/);
  await ev("dismiss();Display41.choose('dark')");await wait(400);
  assert(await dim());await snap('02-dark');
  await ev("Display41.choose('mist')");
  await fixed('2026-12-29T14:30:00');await sub('exam');
  assert.match(await txt('.state-live'),/进行中/);
  // Change civil time just before the boundary and leave the same tab open.
  await fixed('2026-12-29T16:29:59.200');await sub('exam');
  await fixed('2026-12-29T16:30:00');await ready("document.querySelectorAll('.archived431').length===3");
  assert.match(await txt('.examCaption431'),/未考 1 门/);
  await sub('day');assert.match(await txt('.nextExam431'),/药理学/);
  console.log('PASS exam ordering, automatic end boundary, detail access, nearest exam, dark and light in '+(process.env.SCHOOL_TEST_TZ||'Asia/Shanghai'));
  await nav('学习通');await click('.login42');await ready("document.querySelector('.scopes43')");await wait(2100);
  await sub('course');await scope('未确定学期');await ensureFit();
  assert.equal(await p.locator('.courseCard431').count(),2);
  await snap('03-unknown');
  await press('自主选修','暂不加入');
  await press('兴趣班','加入本学期');
  await scope('本学期');await snap('04-current');
  assert.match(await txt(),/临床一班/);assert.match(await txt(),/兴趣班/);assert.doesNotMatch(await txt(),/自主选修/);
  await sub('todo');assert.match(await txt(),/自选研讨/);assert.match(await txt(),/队列研究/);assert.match(await txt(),/拓展测验/);
  assert.doesNotMatch(await txt(),/未标明班级/);
  await sub('course');await press('兴趣班','移出本学期');await scope('已移出');await ensureFit();await snap('05-removed');
  assert.match(await txt(),/兴趣班/);assert.match(await txt(),/自主选修/);assert.doesNotMatch(await txt(),/临床一班/);
  await sub('todo');await scope('本学期');
  assert.doesNotMatch(await txt(),/自选研讨|拓展测验/);assert.match(await txt(),/队列研究/);
  await sub('cxexam');assert.doesNotMatch(await txt(),/拓展测验/);
  await sub('work');assert.doesNotMatch(await txt(),/自选研讨/);
  await scope('已移出');assert.match(await txt(),/自选研讨/);
  await ev("study.parts.course.records.reverse();void Campus41.run('学习通')");
  await wait(2800);
  await sub('course');await scope('已移出');assert.match(await txt(),/兴趣班/);
  await p.reload();await boot();await nav('学习通');await sub('course');await scope('已移出');
  await press('兴趣班','加回本学期');await scope('本学期');
  assert.match(await txt(),/兴趣班/);assert.doesNotMatch(await txt(),/自主选修/);
  console.log('PASS local course opt-in, opt-out, remove, add back, linked work and exams, duplicate course identity, reordered refresh, restart and five widths');
  await sub('todo');await p.locator('.task42 .line42').filter({hasText:'自选研讨'}).tap();
  assert.match(await txt('.pick43'),/兴趣班/);
  await p.locator('.pick43').getByRole('button',{name:'移出本学期'}).tap();
  await ready("!document.querySelector('.pick43')");assert.doesNotMatch(await txt(),/自选研讨/);
  await scope('已移出');await p.locator('.task42 .line42').filter({hasText:'自选研讨'}).tap();
  await p.locator('.pick43').getByRole('button',{name:'加回本学期'}).tap();await wait(300);
  await scope('本学期');assert.match(await txt(),/自选研讨/);
  // A silent sync can reorder courses while typing. The visible result refers
  // to the current filter. It must never affect the row at an old index.
  await sub('course');await scope('本学期');
  await p.locator('#cpSearch41').fill('兴趣班');await wait(80);
  await ev("Campus41.run('学习通','sync',true)");
  assert(await ev("document.activeElement?.id==='cpSearch41'&&document.activeElement.value==='兴趣班'"));
  const tapResult=await ev(`(async()=>{
    const b=document.querySelector('#cpList41 .courseCard431 .termAction431');
    if(b){b.click();await new Promise(done=>setTimeout(done,130))}
    return document.getElementById('msg').textContent
  })()`);
  await sub('course');await scope('本学期');
  assert.match(await txt(),/临床一班/);assert.match(await txt(),/内科学/);
  await scope('全部');
  assert.equal(await course('临床一班').getByRole('button',{name:'移出本学期'}).count(),1,'wrong course after refresh');
  assert.equal(await course('往届').count(),0,'prior term unaffected');
  assert.match(tapResult,/已移出本学期/);
  assert.equal(await course('兴趣班').getByRole('button',{name:'加回本学期'}).count(),1);
  assert.equal(await course('自主选修').getByRole('button',{name:'加回本学期'}).count(),1);
  console.log('PASS search plus background reordering cannot remove the wrong course');

  // Clearing only work records must leave courses and exam choices intact.
  p.once('dialog',async d=>{assert.match(d.message(),/课程作业/);await d.accept()});
  await ev("Campus41.remove('学习通','work')");await scope('已移出');
  assert.match(await txt(),/兴趣班/);
  await sub('cxexam');await scope('已移出');assert.match(await txt(),/拓展测验/);
  await scope('本学期');assert.doesNotMatch(await txt(),/拓展测验/);
  console.log('PASS clearing assignment cache keeps course choices and associated exam state');
  await fixed('2027-03-02T10:00:00');await sub('course');
  assert.equal(await p.locator('.scopes43 button').filter({hasText:'已移出'}).count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS change linked course from a task, restore it, pins expire at term rollover, no external requests');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

