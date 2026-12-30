'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{
 const br=await chromium.launch({channel:'chrome'}),out='build/workshop30',errors=[];fs.mkdirSync(out,{recursive:true});
 try{
   const p=await br.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});p.setDefaultTimeout(6000);
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});p.on('dialog',d=>d.accept());
   await p.route(/^https?:/,r=>{errors.push(r.request().url());r.abort()});
   const e=t=>p.evaluate(t),wait=t=>p.waitForFunction(t),ok=async t=>assert(await e(t),t),shot=async n=>{await p.waitForTimeout(130);await p.screenshot({path:out+'/'+n+'.png'})};
   const reload=async()=>{await p.goto(pathToFileURL(path.resolve('index.html')).href);await wait("db&&document.querySelector('main.edition')");await e('Opening.close()')};
   await reload();await e('demo();Workshop30.templates()');await shot('choose');
   await e(`Workshop30.edit(null,{title:'方法比较',type:'易混对照',body:'方式｜复习时机｜方法\\n回忆｜课后｜不看书讲一遍\\n辨析｜复测前｜对比易混内容',star:true});Workshop30.preview()`);await shot('table');
   await e('Workshop30.continueEdit();Workshop30.commit()');await ok("state.portfolio30.length===1&&state.portfolio30[0].star");
   await e("Workshop30.edit(state.portfolio30[0].id);$('wkTitle').value='误改';Workshop30.commit()");await p.locator('#wkUndo button').click();
   await ok("state.portfolio30[0].title==='方法比较'");
   const dl=p.waitForEvent('download');await e("Workshop30.exportOne(state.portfolio30[0].id)");const f=await dl;
   assert.match(fs.readFileSync(await f.path(),'utf8'),/\| --- \| --- \| --- \|/);
   await e("Workshop30.remove(state.portfolio30[0].id)");await ok("!state.portfolio30.length&&state.bin30.length===1");
   await e("dismiss();start();pick('B');submit();Everyday30.typo();$('ed30Typo').value='待核对标点';Everyday30.saveTypo();Everyday30.focus()");
   await ok("Q[0].typo30==='待核对标点'&&document.querySelector('main.ed30-focus')");
   await e("Everyday30.focus();Vault.open(true);Vault.edit();$('docTitle').value='阅读笔记';$('docText').value='保留关联';Vault.commit(-1);Vault.remove(0)");
   await ok("b.docs.length===0&&Q[0].links.length===0");
   await e("Deck.open();Deck.edit();$('fcFront').value='正面';$('fcBack').value='背面';Deck.commit(-1);Deck.remove(0);dismiss();render('资料');Shelf.add()");
   await p.locator('#sFiles').setInputFiles({name:'可恢复.txt',mimeType:'text/plain',buffer:Buffer.from('用于恢复的原件')});
   await p.locator('#sSave').click();await wait("document.querySelector('[data-book]')");
   await e("Shelf.read(Shelf.bookcase().docs[0].id)");await e('Shelf.bookmark(true)');await e("Shelf.close();Shelf.remove(Shelf.bookcase().docs[0].id)");
   await ok("!Shelf.bookcase().docs.length");
   await e("render('题库');Archive.take(0)");await reload();await e("Everyday30.trash()");await shot('trash');
   assert.equal(await p.locator('.ed30-bin>div').count(),5);
   await e('Everyday30.restore(4)');await ok("b.rows.length===6&&state.log.length===1");
   for(let i=0;i<4;i++){await e("Everyday30.trash()");await e('Everyday30.restore(0)')}
   await ok("state.portfolio30[0].title==='方法比较'&&b.docs[0].text==='保留关联'&&Q[0].links[0]===b.docs[0].id&&b.flash[0].front==='正面'");
   await ok("Shelf.get('materials-v1').then(async d=>d.docs[0].marks[0]===0&&(await (await Shelf.get('material:'+d.docs[0].id)).original.text())==='用于恢复的原件')");
   await e("render('我的');Everyday30.recent()");await shot('recent');await e("Everyday30.day(C.day())");await shot('day');
   await e("render('首页');Workshop30.edit(null,{type:'病理机制',body:'起点→中间过程→结果',title:'按步骤梳理'});Workshop30.preview()");assert.equal(await p.locator('.wk30-path>div').count(),3);
   await e("render('导入');Object.defineProperty(navigator,'clipboard',{configurable:true,value:{readText:async()=> '主动粘贴的内容'}});Everyday30.paste()");await ok("$('raw').value==='主动粘贴的内容'");
   await reload();await ok("state.portfolio30[0].star&&b.flash[0].front==='正面'&&Q[0].links[0]===b.docs[0].id&&Q[0].typo30==='待核对标点'");
   console.log('PASS local note templates, edit undo, markdown export, shelf book, card, linked knowledge, bank and log from persistent recycle bin. Daily review, focused exercise, explicit clipboard (mock).');
   assert.deepEqual(errors,[]);
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exit(1)});
