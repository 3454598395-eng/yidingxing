'use strict';
// Initial state changes in this journey come from taps, form input and reload.
// Evaluate is used only to read invariants that the UI cannot display.
const {chromium}=require('playwright-core'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const source=pathToFileURL(path.resolve(process.env.APP||'index.html')).href;
const dir=path.resolve('build/link33');fs.mkdirSync(dir,{recursive:true});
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
   await tap('资料',p.locator('nav'));await tap('导入资料');await p.setInputFiles('#sFiles',path.resolve(__dirname,'阅读与记录.epub'));
   await p.locator('#sSave').tap();await p.locator('.s-open').waitFor();
   await tap('刷题',p.locator('nav'));
   if(record)stop=await require('./capture30.cjs')(p,dir,'excerpt');
   await tap(/^开始练习/);await beat();
   await p.locator('.opt').filter({hasText:'21:30'}).tap();await tap(/提交答案/);await beat(630);
   await tap('深入');await p.getByText('原始解析文本',{exact:true}).tap();
   await p.locator('.lib30-go').scrollIntoViewIfNeeded();await beat(480);
   const top=await read("document.querySelector('.q-reader').scrollTop");assert(top>50);
   await snap('depth');await tap('翻课本');
   await p.locator('.s-open').tap();await tap('下一页');await wait("Shelf.active()?.n===1&&document.querySelectorAll('.reading-text')[1]?.textContent.includes('第二章')");
   await tap('摘录');await p.locator('#lib30Note').fill('留到下次复习，别忘了核对原文。');await snap('attach');await tap('关联第 1 题');
   await wait("b.docs?.length===1&&Q[0].links[0]===b.docs[0].id&&b.docs[0].page33?.n===1");
   const ref=await read('b.docs[0].page33.id');
   await tap('上一页');await tap('回到第 1 题');
   await wait("page==='练习'&&session.res[0].done&&document.querySelector('.ref33')");
   await ok("document.querySelector('.ai30-depth [aria-pressed=true]').textContent==='深入'&&document.querySelector('.ai30-pane:not([hidden]) details').open&&session.res[0].ok===false&&state.log.length===1");
   const back=await read("document.querySelector('.q-reader').scrollTop");console.log('原位置',top,'返回',back);assert(Math.abs(top-back)<3);
   await p.locator('.ref33').scrollIntoViewIfNeeded();await snap('back');
   await p.locator('.ref33').tap();await snap('quote');await ok(`document.querySelector('.ref33-comment')?.innerText.includes('别忘了')`);await beat(840);await tap(/^查看原文/);await wait("Shelf.active()?.n===1");assert.equal(await read('Shelf.active().id'),ref);
   await beat(690);await snap('page');await tap('回到第 1 题');await beat(870);
   if(record)await stop();
   console.log('PASS file import, actual taps, grade, deep explanation, expand, EPUB page two, extract, return with scroll, direct revisit, no extra grade');
   await p.locator('.ref33').tap();await tap(/^查看原文/);await tap('摘录');await p.locator('#lib30Note').fill('留到下次复习，别忘了核对原文。');await tap('关联第 1 题');
   await ok("b.docs.length===1&&Q[0].links.length===1");
   await tap('回到第 1 题');await p.locator('.ref33').tap();await tap('取消关联');await ok("Q[0].links.length===0&&!document.querySelector('.ref33')&&b.docs.length===1");await tap('撤销');await ok("Q[0].links.length===1&&!!document.querySelector('.ref33')");
   await tap(/^下一题/);await p.locator('.opt').first().tap();
   await ok("!document.querySelector('.ref33')&&!session.res[1].done");
   await tap(/^答题卡，第/);await tap('第 1 题，答错');await ok("document.querySelector('.ai30-depth [aria-pressed=true]').textContent==='深入'&&document.querySelector('.ai30-pane:not([hidden]) details').open");
   await tap('返回');await wait("page==='首页'");await reload();await ok("b.draft30.res[0].depth33===2&&b.draft30.res[0].open33>0&&state.log.length===1");
   // Same title, distinct identity. An imported reference must never
   // find its page by title or rebound index.
   await read(`Shelf.change(d=>d.docs.unshift({...d.docs[0],id:'otherbook',size:4}),{id:'otherbook',data:{original:new Blob(['test']),pages:['甲','乙']}})`);
   await read("Backup30.form('full')");
   const download=p.waitForEvent('download');await p.locator('#bkForm .primary').click();
   const file=path.join(dir,'manual-full.ydx');await (await download).saveAs(file);
   const c=await open(320,608);
   await read("Backup30.form()");await p.locator('#bkFile').setInputFiles(file);await p.locator('#bkForm .primary').click();
   await wait("!!$('bkReview')||$('bkStatus').textContent.includes('失败')");if(!await read("!!$('bkReview')"))throw Error(await read("$('bkStatus').textContent"));
   await p.locator('#bkReview .primary').click();await wait("b?.draft30?.ids.length===3");await reload();
   await read("state.reading={theme:'dark'};Flow.style();Practice30.resume(true)");
   await ok("idx===0&&session.res[0].depth33===2&&session.res[1].v==='A'&&session.res[0].done&&state.log.length===1&&document.querySelector('.ai30-pane:not([hidden]) details').open");
   await p.locator('.ref33').scrollIntoViewIfNeeded();await snap('compact');
   await p.locator('.ref33').tap();await tap(/^查看原文/);await wait("Shelf.active()?.n===1");assert.equal(await read('Shelf.active().id'),ref);
   await read("appBack();appBack()");await ok("page==='练习'&&idx===0&&state.log.length===1");
   await read("Shelf.change(s=>s.docs=s.docs.filter(x=>x.id==='otherbook'))");
   await p.locator('.ref33').tap();await snap('missing');await ok(`document.querySelector('.ref33-comment')?.innerText.includes('别忘了')`);
   await ok("!document.querySelector('#overlay .primary')&&$('overlay').innerText.includes('找不到')&&$('overlay').innerText.includes('别忘了核对原文')");
   await tap('回到解析');
   console.log('PASS duplicate, undo, pending multi, second blank profile, full backup, dark 320x608, identical titles, missing book and hardware back');
   await read("render('首页');start('专项',0,[Q[1],Q[0]]);jump(1);pick('B');submit()");
   await tap('翻课本');await ok("document.querySelector('.lib30-back')?.textContent.includes('回到第 2 题')");
   await tap('回到第 2 题');await ok("idx===1&&session.rows[idx]===Q[0]&&state.log.length===2");
   await read("render('首页');start('考试');pick('A')");await ok("session.end&&!document.querySelector('.ref33,.lib30-go,.ai30-depth')");
   assert.deepEqual(errors,[]);console.log('PASS custom order uses session index, no exposure of linked material during exam, zero remote requests');
   await c.close();await a.close();
 }catch(e){console.error(await p?.locator('body').innerText().then(t=>t.slice(-360)).catch(()=>''));await p?.screenshot({path:path.join(dir,'failed.png')}).catch(()=>{});throw e}
 finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
