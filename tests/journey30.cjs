/* Real navigation only. evaluate() reads state for assertions, never navigates,
   changes answers, or injects study records. Each device starts empty. */
const {chromium}=require('playwright-core'), assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const source=pathToFileURL(path.resolve(process.env.APP||'index.html')).href;
const out=path.resolve('build/journey30');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const br=await chromium.launch({channel:'chrome'}),problems=[],trace=[];
 let p,finishClip;const record=process.env.RECORD==="1";
 const note=text=>{trace.push(text);console.log(text)};
 async function device(w,h){
  const ctx=await br.newContext({viewport:{width:w,height:h},deviceScaleFactor:record&&w<900?2:1,isMobile:w<900,hasTouch:true,locale:'zh-CN',acceptDownloads:true});
  await ctx.route(/^https?:/,r=>{problems.push('unexpected network '+new URL(r.request().url()).host);r.abort()});
  await ctx.addInitScript(()=>{
    window.writes30={full:0,deltas:0};
    const put=IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put=function(v,k,...args){
      if(k==='main')writes30.full++;else if(String(k).startsWith('ydx-delta-30:'))writes30.deltas++;
      return put.call(this,v,k,...args);
    };
    window.workers30=0;const Worker0=window.Worker;
    window.Worker=class extends Worker0{constructor(...args){super(...args);window.workers30++}};
  });
  p=await ctx.newPage();
  if(record)finishClip=await require('./capture30.cjs')(p,out,w<900?'first':'second');
  p.on('pageerror',e=>{console.error(e);problems.push(e.message)});
  p.setDefaultTimeout(9200);
  await p.goto(source);await ready();return ctx;
 }
 const ev=code=>p.evaluate(code);
 const check=async c=>assert.ok(await ev(c),c);
 const btn=(name,root=p)=>root.getByRole('button',{name,exact:typeof name==='string'});
 const beat=async (ms=590)=>{if(record)await p.waitForTimeout(ms)};
 const tap=async name=>{trace.push('tap '+name);await beat();await btn(name).tap();await beat(/预览|答案|恢复|生成文件/.test(''+name)?650:230)};
 const nav=async n=>{trace.push('nav '+n);await beat(750);await btn(n,p.locator('nav')).tap();await p.waitForFunction(n=>page===n,n);await beat(340)};
 const wait=async code=>p.waitForFunction(code);
 const ready=async()=>{await wait('db&&document.querySelector("main.edition")');if(record){await beat(365);const skip=p.locator('.xh-skip');if(await skip.isVisible())await skip.tap()}await p.locator('main:not([inert])').waitFor();await beat(420);await check('!document.querySelector("nav").inert')};
 const relaunch=async()=>{await p.reload();await ready()};
 const snap=async f=>p.screenshot({path:path.join(out,f+'.png')});
 const scope=async()=>{await nav('我的');await tap('设置与备份');await tap(/^完整备份与恢复/)};
 const dl=async (name,ext)=>{
   const [file]=await Promise.all([p.waitForEvent('download',{timeout:30000}),tap(name)]);
   assert(file.suggestedFilename().endsWith(ext));return fs.readFileSync(await file.path());
 };
 const command=async text=>{await tap('想做什么');await p.locator('#command').fill(text);await beat(900);await p.locator('#command').press('Enter')};
 const n=Number(process.env.N||4200);
 try{
   const a=await device(390,844);await tap('导入题库');
   const text=Array.from({length:n},(_,i)=>`${i+1}. 计算第 ${i+1} 项，${i+1} 加一等于多少？\nA. ${i+2} B. ${i+4} C. ${i+3}\n答案：A\n解析：将 ${i+1} 增加一得 ${i+2}。`).join('\n');
   await p.setInputFiles('#file',{name:'算术练习.txt',mimeType:'text/plain',buffer:Buffer.from(text)});
   await tap(/^识别并预览/);await btn('确认入库').waitFor();
   await check(`pending.rows.length===${n}&&Parse30.last()==='worker'&&workers30>0`);
   await tap('确认入库');await tap('保存名称');await wait(`Q.length===${n}`);
   note('PASS cold launch → file input → worker → preview → '+n+' rows');
   await tap(/^开始练习/);await wait("page==='练习'");const full=await ev('writes30.full');
   for(let i=0;i<4;i++){
     await beat(590);await p.locator('.opt').nth(i%2?0:1).tap();
     if(!i){await p.locator('.confidence-wrap summary').tap();await tap('会做')}
     await tap(/^提交答案/);await wait(`state.log.length===${i+1}`);
     if(!i){
       await tap('收藏');await tap('更多操作');await tap('笔记');
       await p.locator('#note').pressSequentially('test-12345');await p.locator('#note').fill('反复核对第一题');await tap('完成');
     }
     await tap(/^下一题/);
   }
   await beat(590);await p.locator('.opt').nth(2).tap();await beat(770);
   await check("idx===4&&session.res[4].v==='C'&&!session.res[4].done");
   const writes=await ev('writes30');assert.equal(writes.full,full);
   await relaunch();
   await check("state.log.length===4&&state.log[0].beliefMarked&&state.log[0].belief===0&&!state.log[1].beliefMarked&&Q[0].star&&Q[0].note==='反复核对第一题'&&Q[2].r.wrong===1&&Q[3].r.ok");
   await tap(/^继续练习/);await check("idx===4&&session.res[4].v==='C'&&session.res.slice(0,4).every(x=>x.done)");
   await tap(/^提交答案/);await relaunch();await check('state.log.length===5&&Q[4].r.wrong===1&&b.pos===5');
   note('PASS 5 graded answers, unsent answer, note, confidence, bookmark, twice reloaded, full-state rewrites while answering '+(writes.full-full));
   await command('把这周的错题导出成 PDF，答案单独放在最后');
   await tap('预览 PDF 排版');assert.equal(await p.locator('#paper30Kind').inputValue(),'end');
   await tap('预览排版');await tap('查看答案页');await wait('$("paper30Info").textContent.includes("答案")');
   const pdf=await dl('保存 PDF','.pdf');assert.equal(pdf.slice(0,4).toString(),'%PDF');assert(pdf.length>4000);
   await tap('关闭');note('PASS natural language → review selection → PDF preview → answers at end → downloaded '+pdf.length+' bytes');
   await nav('资料');await tap('新建分区');await p.fill('#sName','课后复习');await tap('创建');
   await wait("document.querySelector('#sTabs [aria-pressed=true]')?.textContent.includes('课后复习')");
   await tap('导入资料');await p.setInputFiles('#sFiles',{name:'本周练习.pdf',mimeType:'application/pdf',buffer:pdf});
   await tap('导入本机');await wait('Shelf.bookcase().docs.length===1&&$("overlay").hidden');
   await beat(650);await p.locator('#sDocs').getByText('本周练习',{exact:false}).first().tap();
   await wait('Shelf.active()?.doc&&$("bookPage").querySelector("canvas")');
   await check("Shelf.active().doc.numPages>=2");
   await tap('下一页');await wait('Shelf.active().n===1');await tap('切换书签');await wait('Shelf.active().x.marks?.includes(1)');
   await tap('返回资料');await relaunch();await tap(/继续阅读/);await wait('Shelf.active()?.n===1');
   await check("$('lib30Mark').getAttribute('aria-pressed')==='true'");await tap('返回资料');
   note('PASS same PDF → custom folder → actual PDF renderer → page 2 → bookmark → reopen after restart');
   await scope();await tap(/^完整备份 /);
   const password='journey-test-only';await p.fill('#bkPwd',password);await p.fill('#bkAgain',password);
   const archive=await dl('生成文件','.ydx');
   if(record)await finishClip();await a.close();const other=await device(1130,784);await scope();await tap('从文件恢复');
   await p.setInputFiles('#bkFile',{name:'test.ydx',mimeType:'application/octet-stream',buffer:archive});
   await p.fill('#bkPwd','intentionally-wrong');await tap('校验并预览');await wait('$("bkStatus").textContent.includes("密码")');
   await check('state.banks.length===0');await beat(1360);
   await p.fill('#bkPwd',password);await tap('校验并预览');await btn('确认替换并恢复').waitFor();
   await check('state.banks.length===0');await beat(1360);p.once('dialog',d=>d.accept());
   await tap('确认替换并恢复');await wait(`Q.length===${n}&&page==='首页'`);await relaunch();
   await check("state.log.length===5&&Q[0].star&&Q[0].note==='反复核对第一题'&&b.pos===5");
   await tap(/继续阅读/);await wait('Shelf.active()?.n===1&&$("bookPage").querySelector("canvas")');
   await check("Shelf.active().doc.numPages>=2&&Shelf.active().x.marks.includes(1)");
   await tap('返回资料');await nav('首页');await tap(/^继续练习/);await check("idx===5&&state.log.length===5&&session.res.slice(0,5).every(x=>x.done)");
   note('PASS encrypted backup → isolated second browser profile → bad password → preview → confirm → reload → resume reading and practice');
   if(record)await finishClip();assert.deepEqual(problems,[]);await other.close();
 }catch(e){
   console.error(trace.slice(-5));
   if(!p.isClosed()){await snap('interruption');console.error((await p.locator('body').innerText()).slice(-660))}
   throw e;
 }finally{fs.writeFileSync(path.join(out,'actions.txt'),trace.join('\n'));await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

