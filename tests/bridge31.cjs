// Only use a test export from a dedicated emulator seeded with demo().
const {chromium}=require('playwright-core'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const file=process.env.DEMO_YDX;
 assert(file,'需要来自专用模拟器的未加密示例存档 DEMO_YDX');
 const dir='build/bridge31';fs.mkdirSync(dir,{recursive:true});
 const br=await chromium.launch({channel:'chrome'}),problems=[];
 try{
   const p=await br.newPage({viewport:{width:1050,height:736},hasTouch:true,locale:'zh-CN',reducedMotion:'reduce'});
   await p.route(/^https?:/,r=>{problems.push('outbound');r.abort()});p.on('pageerror',e=>problems.push(e.message));
   const tap=name=>p.getByRole('button',{name,exact:typeof name==='string'}).first().tap();
   const nav=n=>p.locator('nav').getByRole('button',{name:n,exact:true}).tap();
   const open=async()=>{await nav('我的');await tap('设置与备份');await tap(/^完整备份与恢复/)};
   const ok=async s=>assert(await p.evaluate(s),s),shot=n=>p.screenshot({path:dir+'/'+n+'.png'});
   p.setDefaultTimeout(6500);await p.goto(pathToFileURL(path.resolve('index.html')).href);
   await open();await tap('从文件恢复');await p.setInputFiles('#bkFile',file);await tap('校验并预览');
   await p.locator('#bkReview').waitFor();await ok('!state.banks.length');await shot('preview');
   p.once('dialog',d=>d.accept());await tap('确认替换并恢复');await p.waitForFunction('Q.length===6');
   await p.reload();await tap(/^继续练习/);
   await ok("Sessions31.size()===2&&state.log.length===2&&session.mode==='随机'&&session.res[0].v==='B'&&session.res[0].ok");
   await shot('first');await tap('返回');await tap('2 组练习');await shot('switch');await tap(/^顺序练习/);
   await ok("idx===1&&state.log.length===2&&Q[0].star&&state.log[0].beliefMarked&&state.log[0].belief===0&&session.res[0].v==='B'&&!session.res[0].ok&&session.res[1].v==='A'&&!session.res[1].done");
   await shot('resume');await tap('返回');console.log('PASS Android system export → empty desktop tab, reload, six questions, saved star, confident mistake, unsent A at question 2 and a graded B in a second random set');
   await nav('资料');await tap('导入资料');await p.setInputFiles('#sFiles','tests/sample21.epub');await tap('导入本机');await p.locator('.s-open').first().tap();await tap('下一页');await tap('切换书签');await p.waitForFunction('Shelf.active()?.x.marks?.includes(1)');await shot('book');
   await tap('返回资料');await open();await tap(/^完整备份 /);
   const [dl]=await Promise.all([p.waitForEvent('download'),tap('生成文件')]);
   await dl.saveAs(dir+'/return.ydx');
   assert.deepEqual(problems,[]);console.log('PASS Added an EPUB and bookmark on chapter 2, re-exported for Android',fs.statSync(dir+'/return.ydx').size);
 }catch(e){console.log((await br.contexts()[0].pages()[0].locator('body').innerText()).slice(-360));throw e}finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
