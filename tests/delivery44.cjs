'use strict';
// Run with the unpacked delivery folder as argv[2]. Everything is exercised
// in an empty, non-persistent browser context. No clipboard, account or server.
const {chromium}=require('playwright-core');
const {resolve}=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const folder=resolve(process.argv[2]||'../..');
const read=n=>fs.readFileSync(resolve(folder,'校园导入示例',n+'.tsv'),'utf8');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const errors=[];
  const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',hasTouch:true,locale:'zh-CN',timezoneId:'Asia/Shanghai',serviceWorkers:'block'});
  p.setDefaultTimeout(8700);
  p.on('pageerror',e=>errors.push(String(e)));
  await p.route(/^https?:\/\//,r=>{errors.push('Unexpected external request');return r.abort()});
  await p.clock.setFixedTime(new Date('2026-12-30T11:30:00+08:00'));
  await p.goto(pathToFileURL(resolve(folder,'00-从这里开始.html')).href);
  await p.waitForFunction(()=>[...document.images].length>=6&&[...document.images].every(i=>i.complete&&i.naturalWidth>0));
  for(const width of [320,390,768,1220]){
    await p.setViewportSize({width,height:900});
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Guide overflow at '+width);
  }
  console.log('PASS local guide on four viewport widths with loaded images');
  await p.setViewportSize({width:390,height:844});
  await p.getByRole('link',{name:'离线体验'}).click();
  await p.waitForFunction("!!document.querySelector('main.edition')&&db");
  await p.evaluate(()=>Opening.close());
  const tap=async l=>{await l.first().tap();await p.waitForTimeout(165)};
  const section=k=>tap(p.locator('[data-section="'+k+'"]'));
  const scope=k=>tap(p.locator('.scopes43 button').filter({hasText:k}));
  const btn=(p,label)=>p.getByRole('button',{name:label,exact:true});
  const save=async(n,label)=>{
    await tap(btn(p,'更多'));await tap(btn(p.locator('#overlay'),'粘贴表格'));
    await tap(btn(p.locator('#overlay'),label));
    const t=read(n).trim();await p.fill('#cpRaw41',t);await tap(p.locator('#overlay button.primary'));
    assert.equal(await p.locator('.cpPreview article').count(),t.split('\n').length-1,n);
    await tap(p.locator('#overlay button.primary'));
    await p.waitForFunction("!!document.querySelector('#agenda42')&&!document.querySelector('.cpPreview')");
  };
  assert.deepEqual(await p.locator('nav .d-hit').evaluateAll(xs=>xs.map(x=>x.ariaLabel)),['刷题','教务','学习通','题库','资料','复习','我的']);
  await tap(p.locator('.f44-home'));
  assert.equal(await p.locator('#forest44 .land48').count(),1);
  assert.equal(await p.evaluate(()=>document.querySelector('#forest44').view44.s.total),0);
  await tap(p.locator('.f44-sheet header button'));
  await tap(p.locator('nav [aria-label=教务]'));
  await save('教务-课表','课程日程');
  await save('教务-考试','考试安排');
  assert.equal(await p.locator('.archived431 b').innerText(),'内科学');
  assert.equal(await p.locator('.exam42.state-next').count(),2);
  await save('教务-成绩','成绩分析');
  await save('教务-空教室','空教室查询');
  await tap(p.locator('nav [aria-label=学习通]'));
  await save('学习通-课程','我的课程');
  await save('学习通-作业','课程作业');
  await save('学习通-考试','学习通考试');
  console.log('PASS offline HTML imports all rows in the seven packaged examples');
  await section('course');await scope('未确定学期');
  const act=(name,action)=>tap(btn(p.locator('.courseCard431').filter({hasText:name}),action));
  await act('临床一班','加入本学期');await act('兴趣班','暂不加入');await act('科研写作','加入本学期');
  await scope('本学期');
  const rows=()=>p.locator('#cpList41').innerText();
  assert.match(await rows(),/临床一班/);assert.doesNotMatch(await rows(),/兴趣班/);
  await section('work');assert.match(await rows(),/文献笔记/);
  await section('course');await act('科研写作','移出本学期');await section('work');
  assert.doesNotMatch(await rows(),/文献笔记/);
  await scope('已移出');assert.match(await rows(),/文献笔记/);
  await section('course');await act('科研写作','加回本学期');await scope('本学期');await section('work');
  assert.match(await rows(),/文献笔记/);
  assert.deepEqual(errors,[]);
  console.log('PASS imported classes with the same name remain separate and an unambiguous assignment follows its course, no external requests');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
