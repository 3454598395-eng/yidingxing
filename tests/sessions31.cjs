'use strict';
// All state changes in this journey come from taps, form input and reload.
// Evaluate is used only to read invariants that the UI cannot display.
const {chromium}=require('playwright-core'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const source=pathToFileURL(path.resolve(process.env.APP||'index.html')).href;
const dir=path.resolve('build/sessions31');fs.mkdirSync(dir,{recursive:true});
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
   if(record)stop=await require('./capture30.cjs')(p,dir,'switch');
   await tap(/^练习工坊/);await tap(/^防背答案/);await wait("session.mode==='防背答案'");
   const [answer,picked]=await read("['A','B'].map(x=>Study.letters(session.res[0],x))");
   await beat();await p.locator('.opt').filter({hasText:'21:30'}).tap();
   await tap(/^提交答案/);await wait("state.log.length===1");
   assert.equal((await p.locator('.ai30-pane:not([hidden])').innerText()).includes('故选 '+answer),true);
   const active=p.locator('.ai30-pane:not([hidden])');
   assert.equal(await active.locator('.is-key i').innerText(),answer);
   assert.equal(await active.locator('.is-picked i').innerText(),picked);
   await snap('contrast');await beat(1050);await tap('深入');
   assert.equal(await active.locator('.key31').count(),4);
   for(let i=0;i<4;i++)assert.equal(await active.locator('.key31 b').nth(i).innerText(),await read('Q[0].opts[session.res[0].order['+i+']]'));
   await snap('full');await beat(1150);await tap(/^下一题/);await beat(600);
   await p.locator('.opt').filter({hasText:'纸质笔记'}).tap();await beat(770);
   const first=await read(shape);
   await home();await tap('练习方式');await p.locator('input[name=order34][value="1"]').check();await tap('开始乱序练习');await wait("session.mode==='随机'");
   await beat(490);await p.locator('.opt').first().tap();await beat(580);
   const second=await read(shape);await home();
   await tap('2 组练习');await snap('stack');await beat(1000);
   await tap(/^防背答案/,p.locator('.runs31'));
   assert.equal(await read(shape),first);
   await ok("session.res[1].v==='A'&&!session.res[1].done&&state.log.length===1");
   await snap('back');if(record)await stop();
   await reload();await tap('2 组练习');await tap(/^随机/,p.locator('.runs31'));
   assert.equal(await read(shape),second);await home();await reload();
   await ok("Sessions31.size()===2&&state.log.length===1&&b.draft30.mode==='随机'");
   console.log('PASS imported 3 questions, wrong choice vs answer, detailed option order, unsubmitted multi, random, switch twice and relaunch twice, 1 grade only');
   await scope();await tap(/^完整备份 /);
   const dl=p.waitForEvent('download');await tap('生成文件');const archive=fs.readFileSync(await (await dl).path());
   await a.close();const b=await open(320,608);await scope();await tap('从文件恢复');
   await p.setInputFiles('#bkFile',{name:'study.ydx',mimeType:'application/octet-stream',buffer:archive});
   await tap('校验并预览');await wait("$('bkReview')?.innerText.includes('2 组练习草稿')");
   await ok("!state.banks.length");
   const decisions=['取消移除','确认移除','确认重开'];
   p.on('dialog',async d=>{
     const decision=decisions.shift();
     if(!decision)errors.push('unexpected dialog '+d.message());
     if(!decision||decision==='取消移除')await d.dismiss();else await d.accept();
   });await tap('确认替换并恢复');
   await wait("Q.length===3&&page==='首页'");await reload();await tap('2 组练习');await snap('small');
   await ok("document.documentElement.scrollWidth===innerWidth&&document.querySelector('.run31-pick').scrollWidth<=document.querySelector('.run31-pick').clientWidth+1");
   await tap(/^防背答案/,p.locator('.runs31'));assert.equal(await read(shape),first);
   await p.locator('.opt').filter({hasText:'打印的申请表'}).tap();await tap(/^提交答案/);
   await ok("session.res[idx].ok===true&&state.log.length===2");await home();
   await tap('2 组练习');await tap(/^移除随机/);await ok("Sessions31.size()===2");
   await tap(/^移除随机/);await ok("Sessions31.size()===1&&state.log.length===2");
   await tap('重新开始本组');
   await ok("idx===0&&session.res.every(x=>!x.v&&!x.done)&&Sessions31.size()===1&&state.log.length===2");
   await home();await reload();await ok("Sessions31.size()===1&&state.log.length===2");
   assert.deepEqual(decisions,[]);assert.deepEqual(errors,[]);await b.close();
   console.log('PASS full archive, preview on second profile with no writes, restore at 320×608, answer multi, cancel remove, confirm remove, reset only this set, reload. 0 external requests');
 }catch(e){console.error(errors);if(!p.isClosed()){console.error((await p.locator('body').innerText()).slice(0,480));await snap('failed')}throw e}
 finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
