'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
const b=await chromium.launch({channel:'chrome'}),out='build/studio40';fs.mkdirSync(out,{recursive:true});
try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'zh-CN'});
 const errors=[];p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 await p.route(/^https?:/,r=>{errors.push('network');r.abort()});p.setDefaultTimeout(6000);
 const e=x=>p.evaluate(x),ok=async s=>assert(await e(s),s),tap=name=>p.getByRole('button',{name,exact:typeof name==='string'}).first().tap(),shot=async n=>{await p.waitForTimeout(260);await p.screenshot({path:out+'/'+n+'.png'})};
 const option=x=>p.locator('main .opt').filter({hasText:x}).tap();
 await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction("db&&document.querySelector('main.edition')");
 p.setDefaultTimeout(20000);
 await tap('导入题库');await p.setInputFiles('#file',process.env.PDF);await tap(/^识别并预览/);await p.waitForSelector('#keep40');
 const counts=await e("[pending.rows.filter(q=>valid(q)&&q.opts.length).length,pending.rows.filter(q=>valid(q)&&!q.opts.length).length,pending.rows.filter(q=>!valid(q)).length]");
 assert.deepEqual(counts,[38,728,12]);await tap('确认入库');await tap('保存名称');await p.waitForFunction("b.source40");
 await e("render('整理中心')");await p.waitForFunction("document.querySelector('.desk')");await e('Ai30.trial()');await ok("!!$('taskLimit')");await shot('trial');
 const pages=await e("Source40.stratify(Q.filter(q=>Lab.eligible(q,'improve'))).map(q=>q.booklet.page)");
 assert.equal(pages.length,5);assert(new Set(pages).size>=3);
 await e("dismiss();Source40.saveCost()");await ok("$('taskLimit').value==='20'&&!$('dual').checked");
 await e("dismiss();start('背题',0,[Q.find(q=>q.booklet)])");
 await p.locator('details.original summary').filter({hasText:'对照原卷'}).first().tap();await p.waitForSelector('.page40 canvas');await tap('放大');await tap('还原');
 await e("render('资料');Library30.visit(b.source40,0)");await p.waitForSelector('#bookPage canvas');
 await p.setViewportSize({width:1024,height:768});await p.waitForTimeout(600);await e("Shelf.tools()");await tap(/双页并排/);await p.waitForFunction("document.querySelectorAll('#bookPage canvas').length===2");
 await e("Shelf.step(1)");await p.waitForFunction("Shelf.active().n===2&&document.querySelectorAll('#bookPage canvas').length===2");
 await e("Shelf.tools()");await tap(/手写批注/);await p.waitForSelector('#paper40 canvas+canvas');const box=await p.locator('#paper40 canvas+canvas').boundingBox();await p.mouse.move(box.x+20,box.y+40);await p.mouse.down();await p.mouse.move(box.x+90,box.y+70,{steps:5});await p.mouse.up();
 await tap('保存批注');await p.waitForFunction('Shelf.active().x.ink40?.[2]?.length===1');
 await e("Reading30.zoom(Shelf.active(),1.25)");await p.waitForTimeout(850);
 const result=await e("(async()=>{const p=await Migrate30.collect(true);return [p.study.banks[0].source40===p.catalog.docs[0].id,p.catalog.docs[0].zoom40,p.catalog.docs[0].ink40[2].length,p.docs.size]})()");
 assert.deepEqual(result,[true,1.25,1,1]);assert.deepEqual(errors,[]);
 console.log('PASS local PDF counts',counts,'sample pages',pages,'20 cap, original PDF, 2-page reader, stylus, zoom, backup projection, offline');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
