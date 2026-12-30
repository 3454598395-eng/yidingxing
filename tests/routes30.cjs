'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const dest='build/routes30';fs.mkdirSync(dest,{recursive:true});
(async()=>{
 const br=await chromium.launch({channel:'chrome'}),p=await br.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'zh-CN'}),errors=[];
 await p.route(/^https?:/,r=>{errors.push('network');return r.abort()});p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8500);
 const wait=code=>p.waitForFunction(code),e=code=>p.evaluate(code),ok=async code=>assert(await e(code),code);
 const tap=async (name,root=p)=>root.getByRole('button',{name,exact:typeof name==='string'}).first().tap();
 const nav=n=>tap(n,p.locator('nav'));
 const snap=async n=>{await p.waitForTimeout(430);await p.screenshot({path:dest+'/'+n+'.png'})};
 const re=async()=>{await p.reload();await wait('db&&b&&document.querySelector("main.edition")&&!document.querySelector("main").inert')};
 try{
   await p.goto(pathToFileURL(path.resolve('index.html')).href);await tap(/试用示例/);
   await tap('编辑首页');await p.fill('#s30name','小林');await p.locator('.s30-order [data-module="today"] input').uncheck();
   await p.locator('.s30-order [data-module="practice"] button').first().tap();
   // Fail the transaction once. A successful click alone must not imply the
   // settings were committed. The draft must stay editable for an immediate retry.
   await e(`window.abort30=IDBTransaction.prototype.commit;IDBTransaction.prototype.commit=function(){
     if(this.mode==='readwrite'){IDBTransaction.prototype.commit=window.abort30;this.abort();return}
     return window.abort30.call(this);
   }`);
   await tap('保存首页');await wait("$('msg').textContent.includes('首页未能保存')&&$('s30name')&&!$('s30name').disabled");
   await ok("$('s30name').value==='小林'&&!Studio30.pref().name");
   await tap('保存首页');await wait("$('overlay').hidden&&!document.querySelector('.today-plan')");await re();await ok('!document.querySelector(".today-plan")&&document.querySelector("main header").innerText.includes("小林")');
   await tap('编辑首页');await tap('恢复默认布局');await wait('!!document.querySelector(".today-plan")');
   await nav('我的');
   for(const [i,style] of ['stretch','tabs','lens','flip','islands','ink'].entries()){
     await tap(/^主题与首页/);await p.locator('.s30-chip').nth(i).tap();await tap('应用整套主题');
     await wait(`state.dock==='${style}'&&document.querySelector("nav").dataset.style==='${style}'`);
     await snap(style);
   }
   await tap(/^主题与首页/);await p.locator('.s30-chip').first().tap();await tap(/^只换配色/);
   await ok("state.dock==='ink'&&document.documentElement.dataset.preset==='mist'");
   await nav('首页');await re();await ok("state.dock==='ink'&&document.documentElement.dataset.preset==='mist'");
   console.log('PASS aborted write, retry, edit, hide, reorder, reset home, six paired themes and retain independent navigation after reload');
   await tap(/^AI 整理题库/);await tap(/^试整理/);await p.fill('#taskLimit','2');await p.selectOption('#taskStyle','quick');
   await tap('设置 AI 服务');await p.fill('#token','local-offline-test');await tap('保存设置');
   await wait("page==='整理中心'&&$('taskLimit')?.value==='2'&&$('taskStyle').value==='quick'");
   await tap('预览待发送内容');await wait("$('overlay').innerText.includes('确认发送并生成草稿')");
   await ok("!Lab.running()&&state.log.length===0&&!JSON.stringify(state).includes('local-offline-test')");await tap('取消');
   await tap('返回');await ok("page==='首页'");await tap('导入题库');await tap('返回');await ok("page==='首页'");
   console.log('PASS trial setup → new provider → restored scope, batch size and style → inspect → cancel with zero requests');
   await p.locator('.folio-focus h1').tap();await p.locator('.opt').nth(1).tap();await p.locator('.confidence-wrap summary').tap();await tap('会做');
   await tap(/^提交答案/);await ok('state.log.length===1&&state.log[0].ok===false');
   await ok('document.querySelector(".opt").getBoundingClientRect().top>=document.querySelector(".q-reader").getBoundingClientRect().top-2');
   await tap('更多解析工具');await tap(/^作答轨迹/);await ok("!$('overlay').hidden");await tap('关闭');await tap('返回');
   // Only the bank revision marker is seeded, as version import itself is covered by v20.
   await e('b.revision30=Q[0].revision30="revision-local"');
   for(const [i,k] of ['五分钟练习','二选一','逐项判断','防背答案','自信答错','考前最后一轮','薄弱章节轮换','背题','只看新增与修订'].entries()){
     await tap(/^练习工坊/);await p.locator('.p30-modes .v-item').nth(i).tap();await wait(`page==='练习'&&session.mode==='${k}'`);
     if(k==='二选一')assert.equal(await p.locator('.opt:visible').count(),2);
     if(k==='防背答案')await ok('session.res[0].order.some((x,i)=>x!==i)');
     if(k==='背题')await ok('!!document.querySelector(".breakdown")');
     if(k==='逐项判断'){
        await tap('A 正确');await tap('B 错误');await tap(/^提交答案/);await ok('state.log.length===1');
        await tap('C 正确');await tap(/^提交答案/);await ok('state.log.length===2&&state.log[1].ok');
     }
     await tap('返回');await wait("page==='首页'");
   }
   await re();await tap(/^继续练习/);await ok('state.log.length===2&&session.mode==="只看新增与修订"&&session.rows.length===1');
   console.log('PASS open by cover, answer in context, history, nine practice modes via taps, reject incomplete multi and resume at revision');
   assert.deepEqual(errors,[]);
 }catch(err){console.log((await p.locator('body').innerText()).slice(-448),errors);await snap('issue');throw err}
 finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

