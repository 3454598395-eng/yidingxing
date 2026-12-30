'use strict';
// Real 3.2, 3.3 or 3.3.1 writes its own IndexedDB state to a disposable origin. Only the
// copy in this new temporary directory is replaced for the upgrade.
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os');
(async()=>{
 const old=process.argv[2]||process.env.PREV;if(!old)throw Error('需要 3.2、3.3 或 3.3.1 离线版文件路径');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ydx-33-upgrade-')),file=path.join(dir,'index.html');
 const br=await chromium.launch({channel:'chrome'}),errors=[];
 try{
   const p=await br.newPage({reducedMotion:'reduce',viewport:{width:390,height:844},isMobile:true,hasTouch:true});
   p.setDefaultTimeout(9000);
   p.on('pageerror',e=>errors.push(e.message));
   await p.route(/^https?:/,r=>{errors.push('network');r.abort()});
   const baseline=fs.readFileSync(path.resolve(old),'utf8');
   assert(/医定行　·　3\.(?:[23]|3\.1)<\/p>/.test(baseline)&&baseline.includes('Sessions31'),'requires an original 3.2, 3.3 or 3.3.1 HTML');
   fs.writeFileSync(file,baseline);
   await p.goto(pathToFileURL(file).href);
   const ready=async()=>{await p.waitForFunction('db&&document.querySelector("main.edition")');await p.evaluate("Opening.close()")};
   const check=async code=>assert(await p.evaluate(code),code);
   await ready();await check("typeof Sessions31!=='undefined'&&typeof Cards32!=='undefined'");
   const snapshot=()=>p.evaluate(`[b.draft30,...b.paused31].map(x=>({ids:x.ids,keys:x.keys,mode:x.mode,idx:x.idx,answers:x.res.map(r=>[r.v,!!r.done,r.order||null,r.excluded||'',r.belief??null])}))`);
   await p.evaluate(async()=>{
     demo();
     for(let i=0;i<410;i++){
       b.rows.push(C.make({stem:'第 '+(i+1)+' 项 🟢　中英文 A、B、C、D，选择一个编号。',kind:'single',opts:['甲','乙','丙','丁'],ans:'B'}));
     }
     state.examOptions={practice:true};render('首页');
     await new Promise((resolve,reject)=>{const t=save();t.oncomplete=resolve;t.onabort=reject});
     start();pick('B');submit();jump(1);pick('A');session.res[1].excluded='B';Practice30.change();jump(4);
   });
   await p.getByLabel('输入答案').fill('12');
   await p.evaluate(async()=>{
     jump(409);pick('C');
     render('首页');start('随机');
     jump(session.rows.findIndex(q=>q.opts.length>=2));pick('A');
     jump(session.rows.findIndex((q,j)=>j>=24&&q.opts.length>=2));pick('B');render('首页');
     await Shelf.get('ydx-delta-30:cursor');
   });
   const expected=await snapshot();
   assert.equal(expected.length,2);assert.equal(expected[1].ids.length,416);
   fs.copyFileSync(path.resolve('index.html'),file);
   await p.reload();await ready();
   await check("typeof Lab.localReview==='function'&&![...document.querySelectorAll('style')].some(x=>x.textContent.includes('s30-slim'))");
   assert.deepEqual(await snapshot(),expected);
   await check('state.log.length===1&&Sessions31.size()===2');
   await p.getByRole('button',{name:'2 组练习',exact:true}).tap();
   await p.getByRole('button',{name:/^顺序练习/}).tap();
   await check("idx===409&&session.res[409].v==='C'&&session.res[4].v==='12'&&session.res[1].excluded==='B'&&session.res[0].done");
   assert.deepEqual((await snapshot())[0],expected[1]);
   await p.getByRole('button',{name:/^答题卡，第/}).tap();
   await p.getByRole('button',{name:'待提交 3',exact:true}).tap();
   await p.getByRole('button',{name:'第 5 题，待提交'}).tap();
   await check("idx===4&&state.log.length===1&&session.res[4].v==='12'");
   await p.reload();await ready();
   await check("b.draft30.idx===4&&b.draft30.res[4].v==='12'&&state.log.length===1");
   assert.deepEqual((await snapshot())[1],expected[0]);
   assert.deepEqual(errors,[]);
   console.log('PASS '+path.basename(old)+' to 3.4 in isolated Chrome: 416 questions, two practice sets with shuffled options, all order and revision keys, pending multi-select, exclusions, short input, distant jump, filter and second restart, just one grade');
 }finally{await br.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
