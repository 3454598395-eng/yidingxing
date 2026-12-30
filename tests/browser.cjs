const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const out=path.resolve(process.env.CHECK_DIR||'build/checks');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:430,height:932},deviceScaleFactor:2,reducedMotion:'reduce'});
  const errors=[],requests=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
  await p.route(/^https?:/,r=>{requests.push(r.request().url());return r.abort()});
  p.setDefaultTimeout(4500);
  const ev=x=>p.evaluate(x),snap=async name=>{await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:path.join(out,name+'.png'),animations:'disabled',scale:'device'})};
  const click=t=>p.getByRole('button',{name:t}).first().click(),check=async code=>assert.ok(await ev(code),code);
  await p.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);
  await p.waitForFunction("db && document.querySelector('.start-screen')");
  await snap('welcome');
  await click('试用示例');await check('Q.length===6 && queue().length===3'); await snap('home');
  await click('开始练习');await click('胃');await snap('quiz');await click('提交答案');
  await check('due(Q[0]) && state.log.length===1 && b.pos===1');
  await click('收藏');await click('更多操作');await click('笔记');await p.locator('#note').fill('错题笔记');await click('完成');
  await p.reload();await p.waitForFunction('db && Q.length===6');await click('继续练习');
  await check('idx===1 && session.res[0].done && session.res[0].v==="B" && state.log.length===1');
  await p.locator('.opt').nth(2).click();await p.locator('.opt').first().click();await click('提交答案');await check('Q[1].r.ok');
  await click('下一题');await click('30');await click('提交答案');await check('!Q[2].r && state.log.length===2');
  await click('下一题');await click('错误');await click('提交答案');await check('Q[3].r.ok');
  await click('下一题');await p.getByLabel('输入答案').fill('12');await click('提交答案');await check('Q[4].r.ok');
  await click('下一题');await click('7 天');await click('提交答案');await check('session.res[5].ok===null');await click('查看结果');
  await check("page==='结果'&&state.log.length===4&&session.res.every(x=>x.done)&&!b.round");await click('完成');await snap('home-progress');
  await click('AI 整理');await ev('Lab.review()');await click('跳过');await snap('ai');await ev('acceptDraft(Q[2],JSON.stringify({answer:"B",explanation:"60 分钟"}))');await check('!Q[2].ans');
  await click('确认采纳'); await p.waitForFunction('!AIReview.busy()'); await check('Q[2].ans==="B" && !Q[2].original.ans');
  await p.reload();await p.waitForFunction('db && Q.length===6');
  await check('Q[0].star&&Q[0].note==="错题笔记"&&state.log.length===4&&Q[2].ans==="B"');
  await click('复习');await snap('review');await click('开始复习');await click('心脏');await click('提交答案');await check('Q[0].r.stage===1&&!due(Q[0])');
  await click('返回');await click('限时考试');await click('开始考试');await check('session.rows.length===4&&session.end>Date.now()');
  const examEnd=await ev('session.end');
  await click('心脏');await click('下一题');
  await p.locator('.opt').nth(0).click();await p.locator('.opt').nth(2).click();
  await ev("new Promise((ok,fail)=>{let t=save();t.oncomplete=ok;t.onabort=fail})");
  await p.reload();await p.waitForFunction("db && page==='练习' && session?.end");
  assert.equal(examEnd,await ev('session.end'));
  await check('idx===1 && session.res[0].v==="A" && session.res[1].v==="AC" && state.log.length===5');
  await snap('exam');await click('答题卡');await check('!$("overlay").hidden');await ev('session.end=1;clock()');
  // Only submitted answers enter the practice log. The two blank items
  // still count toward the exam score and must stay marked as omitted.
  await check('session.res.filter(r=>r.done&&r.omitted40&&r.ok===false).length===2');
  await check('page==="结果"&&$("overlay").hidden&&state.log.length===7&&!state.exam');
  await click('完成');await p.reload();await p.waitForFunction("db && Q.length===6 && page==='首页'");
  await check('state.log.length===7&&!state.exam');
  await p.locator('nav').getByText('我的').click();await snap('stats');
  await click('设置与备份');const backup=await ev('backupText()');assert.equal(JSON.parse(backup).log.length,7);
  await p.getByRole('button',{name:'刷题',exact:true}).first().click();await click('导入题库');await p.setInputFiles('#file',path.join(__dirname,'示例题库.xlsx'));
  await click('识别并预览');await click('确认入库');await click('保存名称');await check('Q.length===1&&Q[0].ans==="B"&&state.banks.length===2');
  await click('导入题库');await p.locator('#raw').fill('1. 选数字\nA. 1 B. 2\n答案：A\n2. 选数字\nA. 1 B. 2\n答案：B');await click('识别并预览');await click('确认入库');await click('保存名称');
  await check('Q.length===2&&Q.every(q=>q.problem&&!valid(q))&&Q.map(q=>q.ans).join("")==="AB"');await click('开始练习');await p.locator('.opt').first().click();await click('提交答案');await check('!Q[0].r && state.log.length===7');
  await click('返回');await p.locator('nav').getByRole('button',{name:'题库',exact:true}).click();
  await click('编辑第 2 份题库');await p.locator('#bankTitle').fill('练习甲');await click('保存名称');
  await click('编辑第 2 份题库');await click('置顶题库');await check('state.banks[1].pinned&&state.banks[1].name==="练习甲"');
  await click('编辑第 1 份题库');
  const [download]=await Promise.all([p.waitForEvent('download'),click('导出这份题库和进度')]);
  const only=JSON.parse(fs.readFileSync(await download.path(),'utf8'));
  assert.equal(only.banks.length,1);assert.equal(only.log.length,7);assert.equal(only.banks[0].name,'入门示例');
  await click('关闭');await click('入门示例');
  await ev("start('考试'); pick('A');state.exam.end=Date.now()-1000;new Promise(ok=>{save().oncomplete=ok})");
  await p.reload();await p.waitForFunction("db && page==='结果'");
  await check('!state.exam&&state.log.length===8&&session.res.filter(r=>r.omitted40).length===3');await click('完成');
  console.log('PASS 续考后保留选项和到期时间、离线超时自动交卷、重开不重复计分、题库置顶与单库导出');
  for(const [width,height] of [[320,608],[375,812],[430,932],[834,1112],[1350,860]]){
   await p.setViewportSize({width,height});
   for(const name of ['首页','题库','复习','设置','我的','AI 核对','导入','练习']){
    await ev(name==='练习'?'start()':"render('"+name+"')");
    assert.ok(await ev('document.documentElement.scrollWidth<=innerWidth'),name+' at '+width);
    if(width===1350&&name==='首页')await snap('desktop');
   }
  }
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  console.log('PASS 6 道示例、错题复习、未判分、笔记、收藏、AI 采纳、重载、考试超时、统计、备份、Excel 导入和冲突拦截');
  console.log('PASS 5 种屏宽 × 8 个页面，未出现横向溢出；离线流程无网络请求');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
