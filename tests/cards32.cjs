'use strict';
// All state changes in this journey come from taps, form input and reload.
// Evaluate is used only to read invariants that the UI cannot display.
const {chromium}=require('playwright-core'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const source=pathToFileURL(path.resolve(process.env.APP||'index.html')).href;
const dir=path.resolve('build/cards32');fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const br=await chromium.launch({channel:'chrome'}),errors=[],record=process.env.RECORD==='1';
 let p,stop;
 const read=code=>p.evaluate(code),ok=async code=>assert(await read(code),code);
 const wait=code=>p.waitForFunction(code);
 const beat=async (d=580)=>{if(record)await p.waitForTimeout(d)};
 async function ready(){
   await wait("db&&document.querySelector('main.edition')");
   const skip=p.locator('.xh-skip');
   if(await skip.isVisible())await skip.tap();
   await p.locator('main:not([inert])').waitFor();
 }
 async function open(w,h){
   const c=await br.newContext({locale:'zh-CN',isMobile:true,hasTouch:true,viewport:{width:w,height:h},deviceScaleFactor:record?2:1,reducedMotion:record?'no-preference':'reduce'});
   await c.route(/^https?:/,r=>{errors.push('unexpected network');return r.abort()});
   p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(9000);
   await p.goto(source);await ready();
   return c;
 }
 const role=(name,root=p)=>root.getByRole('button',{name,exact:typeof name==='string'});
 async function tap(name,root=p){await beat();await role(name,root).tap();await beat(260)}
 const snap=async name=>{await p.waitForTimeout(470);await p.screenshot({path:path.join(dir,name+'.png')})};
 const home=async()=>{await tap('返回');await wait("page==='首页'")};
 const scope=async()=>{await tap('我的',p.locator('nav'));await tap('设置与备份');await tap(/^完整备份与恢复/)};
 const reload=async()=>{await p.reload();await ready()};
 const shape="JSON.stringify([session.mode,session.rows.map(x=>x.id),session.res.map(x=>[x.order,x.v,!!x.done]),idx])";
 try{
   const a=await open(390,844);
   await tap('导入题库');await p.setInputFiles('#file',path.resolve(__dirname,'选项辨析.json'));
   await tap(/^识别并预览/);await tap('确认入库');await tap('保存名称');await wait("Q.length===3");
   if(record)stop=await require('./capture30.cjs')(p,dir,'review');
   await tap(/^开始练习/);await beat();
   await p.locator('.opt').filter({hasText:'21:30'}).tap();await tap(/提交答案/);await beat(620);
   await tap(/^下一题/);await beat(570);
   await p.locator('.opt').filter({hasText:'纸质笔记'}).tap();await beat(650);
   await tap(/^答题卡，第/);await snap('overview');
   await tap('下一道未答');await ok("idx===2&&state.log.length===1");
   await tap(/^答题卡，第/);await tap('查看本次结果');await snap('confirm');await beat(1000);
   await tap('查看待提交的题目');await ok("document.querySelectorAll('#review32 .cards button').length===1");
   await snap('filtered');await tap('第 2 题，待提交');await ok("idx===1&&session.res[1].v==='A'&&!session.res[1].done");
   await beat(700);await p.locator('.opt').nth(2).tap();await tap(/提交答案/);await beat(780);
   await tap(/^答题卡，第/);await tap('答错 1');await snap('wrong');await tap('第 1 题，答错');
   await ok("idx===0&&session.res[0].done&&state.log.length===2");
   if(record)await stop();
   await tap(/^答题卡，第/);await tap('下一道未答');await ok('idx===2');
   await p.locator('.opt').first().tap();await tap(/^答题卡，第/);await tap('查看本次结果');
   await tap('保存进度，回到首页');await reload();await tap(/^继续练习/);
   await ok("idx===2&&session.res[2].v==='A'&&state.log.length===2");
   await tap(/^答题卡，第/);await tap('查看本次结果');await tap('继续第 3 题');
   await ok("idx===2&&$('overlay').hidden&&session.res[2].v==='A'");
   await tap(/^答题卡，第/);await tap('查看本次结果');await tap('放弃草稿并结束本组');await wait("page==='结果'");
   await ok("state.log.length===2&&!b.draft30");
   console.log('PASS question picker, incomplete multi-select, jump to draft, wrong answers, save and cold resume, return to same question, discard only after confirmation');
   await a.close();
   const c=await open(320,608);
   await read(`demo();state.reading={theme:'dark'};Flow.style();b.rows=Array.from({length:240},(_,i)=>C.make({n:i+1,kind:'single',stem:'第 '+(i+1)+' 道例题',opts:['甲','乙','丙'],ans:'A'}));render('首页');start();`);
   await read(`for(let i=0;i<215;i+=2)session.res[i].v='B';session.res[0].belief=2;Q[0].star=true;cards()`);
   await tap('待提交 108');await ok("document.querySelectorAll('#review32 .cards button').length===100");
   await tap('下一页');await snap('compact');
   await ok("document.querySelectorAll('#review32 .cards button').length===8&&document.querySelector('#review32 .cards button').textContent==='201'&&document.querySelector('#review32').scrollWidth<=document.querySelector('#review32').clientWidth+1");
   await tap('第 201 题，待提交');await ok('idx===200');
   await tap(/^答题卡，第/);await tap('没把握 1');await tap('第 1 题，待提交，已收藏');await ok("idx===0&&session.res[0].v==='B'");
   await read("finish();render('首页');demo();start('逐项判断',0,[Q[1]]);Practice30.judge('A',false);cards()");
   await ok("session.res[0].v===''&&document.querySelector('[data-kind=draft]')&&!document.querySelector('[data-kind=blank]')");
   await tap('查看本次结果');await tap('继续第 1 题');
   await read("finish();render('首页');start('考试');pick('A');cards()");
   await ok("session.end&&!document.querySelector('[data-kind=draft],[data-kind=wrong],[data-kind=unsure],#review32 .bad,#review32 .ok')&&document.querySelector('[data-kind=marked]')");
   await tap('已作答 1');await snap('exam');await tap('第 1 题，已作答');await ok("idx===0&&session.end&&session.res[0].v==='A'");
   console.log('PASS 320x608, dark mode, 100+ paged filter with original indices, bookmark, uncertainty, all-false partial judgments, no exam correctness leak');
   assert.deepEqual(errors,[]);await c.close();
 }catch(e){console.error(errors);if(!p.isClosed()){console.error((await p.locator('body').innerText()).slice(-400));await snap('failed')}throw e}
 finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
