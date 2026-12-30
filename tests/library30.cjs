'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const fs=require('node:fs'),path=require('node:path');
(async()=>{
 const br=await chromium.launch({channel:'chrome'}),out='build/library30';fs.mkdirSync(out,{recursive:true});
 try{
   const p=await br.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'zh-CN',reducedMotion:'reduce'});
   p.setDefaultTimeout(8000);
   const errors=[];p.on('pageerror',x=>{console.error(x.message);errors.push(x.message)});
   await p.route(/^https?:/,r=>{errors.push(r.request().url());r.abort()});
   const home=async()=>{await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction('db&&document.querySelector("main.edition")');await p.evaluate('Opening.close()')};
   const e=s=>p.evaluate(s),ok=async s=>assert(await e(s),s),wait=s=>p.waitForFunction(s);
   const shot=async name=>{await p.waitForTimeout(150);await e("$('msg').textContent=''");await p.screenshot({path:out+'/'+name+'.png'})};
   await home();
   const print=await br.newPage();
   await print.setContent(`<!doctype html><meta charset="UTF-8"><style>@page{size:500px 890px;margin:0}*{box-sizing:border-box}body{margin:0;font-family:system-ui;color:#21383c}article{background:#fffdf6;width:500px;height:890px;break-after:page;padding:44px}h1{font:600 40px/1.35 serif;margin:40px 0 20px}h3{font-weight:400;line-height:1.85}em{font:500 14px system-ui;letter-spacing:2px;color:#8d4c36}hr{border:0;border-top:1px solid #ccbea6;margin:24px 0 40px}</style>${Array.from({length:38},(_,i)=>`<article><em>医定行　 ·　阅读样本　 /　 ${i+1}</em><hr><h1>学习与回顾</h1><h3>第 ${i+1} 页　从一段话开始。<br>用自己的语言记录重点，把疑问留给下次阅读。</h3><svg viewBox="0 0 400 380" width="400" height="380"><g fill="none" stroke="#628777" stroke-width="1.25">${Array.from({length:26},(_,j)=>`<path d="M 0 ${200+j*6} C 120 ${210+j*7} 192 ${-120+j*6} 400 ${120+j*9}"/>`).join('')}</g><circle cx="98" cy="108" r="39" fill="#c47050"/></svg><hr><em>STUDY NOTES　　　　${String(i+1).padStart(2,'0')}</em></article>`).join('')}`);
   await print.pdf({path:out+'/阅读测试.pdf',preferCSSPageSize:true,printBackground:true});await print.close();
   await e(`demo();render('资料');Shelf.edit();$('sName').value='图文课件';$('libParent').value='textbook';Shelf.rename()`);
   await wait("document.querySelector('.lib30-parent')");
   const files=await e(`(async()=>{
     const c=document.createElement('canvas');c.width=420;c.height=240;const g=c.getContext('2d');
     g.fillStyle='#e0efed';g.fillRect(0,0,420,240);
     for(let i=0;i<4;i++){g.fillStyle=['#258376','#cc653c','#9765b3','#284367'][i];g.beginPath();g.arc(78+i*89,120,18+7*i,0,7);g.fill()}
     const png=new Uint8Array(await(await new Promise(r=>c.toBlob(r))).arrayBuffer());
     const to=async a=>Array.from(new Uint8Array(await a.arrayBuffer()));
     const rel=t=>'<Relationships><Relationship Id="r1" Target="'+t+'"/></Relationships>';
     const docx=Booklet.zip([
       ['word/document.xml','<w:document xmlns:w="urn:w" xmlns:a="urn:a" xmlns:r="urn:r"><w:body><w:p><w:r><w:t>课堂图文摘录</w:t></w:r></w:p><w:p><w:r><a:blip r:embed="r1"/></w:r></w:p><w:tbl><w:tr><w:tc><w:p><w:r><w:t>样本序号</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>课堂记录</w:t></w:r></w:p></w:tc></w:tr><w:tr><w:tc><w:p><w:r><w:t>01</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>课堂图示与表格</w:t></w:r></w:p></w:tc></w:tr></w:tbl></w:body></w:document>'],
       ['word/_rels/document.xml.rels',rel('media/image1.png')],['word/media/image1.png',png]]);
     const ppt=Booklet.zip([
       ['ppt/slides/slide1.xml','<p:sld xmlns:p="urn:p" xmlns:a="urn:a" xmlns:r="urn:r"><p:spTree><p:sp><p:spPr><a:xfrm><a:off x="800000" y="620000"/><a:ext cx="10000000" cy="2200000"/></a:xfrm></p:spPr><a:p><a:r><a:rPr sz="4500" b="1"/><a:t>图文课件 · 课堂笔记</a:t></a:r></a:p></p:sp><p:pic><a:blip r:embed="r1"/><p:spPr><a:xfrm><a:off x="1976000" y="1888000"/><a:ext cx="8200000" cy="4300000"/></a:xfrm></p:spPr></p:pic></p:spTree></p:sld>'],
       ['ppt/slides/_rels/slide1.xml.rels',rel('../media/image1.png')],['ppt/media/image1.png',png]]);
     return [await to(docx),await to(ppt),Array.from(png)];
   })()`);
   const documentFile=(name,i)=>({name,buffer:Buffer.from(files[i]),mimeType:i===2?'image/png':'application/octet-stream'});
   await e('Shelf.add()');await p.locator('#sFiles').setInputFiles([documentFile('课堂记录.docx',0),documentFile('图文课件.pptx',1)]);await p.locator('#sSave').click();await wait("document.querySelectorAll('[data-book]').length===2");
   const doc=await e("Shelf.bookcase().docs.find(d=>d.ext==='docx').id"),ppt=await e("Shelf.bookcase().docs.find(d=>d.ext==='pptx').id");
   await e(`Library30.visit('${doc}')`);await wait("document.querySelector('#bookPage img')?.naturalWidth===420");await ok("document.querySelectorAll('.office-table td').length===4");await shot('word');
   await e("Library30.take()");await p.locator('#lib30Text').fill('课堂图文摘录');await p.locator('#lib30Note').fill('下次整理表格');await p.locator('input[name=swatch30]').nth(1).check({force:true});await shot('note');
   await e("Library30.saveNote()");await ok("document.querySelector('mark.lib30-c1')?.textContent==='课堂图文摘录'");
   await e(`Library30.visit('${ppt}')`);await wait("document.querySelector('.office-slide img')?.naturalWidth===420");await shot('slides');
   await e("Shelf.close();Shelf.go('textbook');Shelf.add()");await p.locator('#sFiles').setInputFiles(out+'/阅读测试.pdf');await p.locator('#sSave').click();
   await wait("document.querySelector('[data-book]')&&Shelf.bookcase().docs.some(d=>d.ext==='pdf')");
   const pdf=await e("Shelf.bookcase().docs.find(d=>d.ext==='pdf').id");
   await e(`Library30.jacket('${pdf}')`);await p.locator('#lib30Jacket').setInputFiles(documentFile('自定义封面.png',2));
   await wait("!!Shelf.bookcase().docs.find(x=>x.ext==='pdf').jacket");
   await e(`Library30.cover('${pdf}','')`);await shot('shelf');await e("Library30.switchView(false)");await shot('list');
   await e(`Library30.visit('${pdf}')`);await wait("document.querySelector('#bookPage .lib30-text span')");
   await ok('Shelf.active().x.count===38');await shot('reading');
   await e('Library30.contents(true)');await wait('document.querySelectorAll(".lib30-thumbs canvas").length>9');await shot('thumbs');
   await p.locator('[data-pdfthumb="5"]').click();await wait("Shelf.active().n===5&&Shelf.active().ready30");
   await ok("Reading30.continuous(Shelf.active())");
   await e('Reading30.toggle()');await wait("!!document.querySelector('#bookPage>.lib30-sheet canvas')");
   await e('Reading30.toggle()');await wait("!!document.querySelector('.lib30-pages canvas')");
   await e('Shelf.turn(21)');await wait("document.querySelector('[data-index=\"21\"] canvas')");
   await e("$('bookPage').scrollTop+=125");await p.waitForTimeout(510);
   await ok("Shelf.active().n===21&&Shelf.active().x.offset30>.12&&$('sPos').value==='22'");await shot('flow');
   await e('Shelf.bookmark(true)');await e('Shelf.close()');await home();await e(`Library30.visit('${pdf}')`);await wait("!!document.querySelector('.lib30-pages canvas')");
   await ok("Shelf.active().n===21&&Math.abs($('bookPage').scrollTop-Shelf.active().offsets30[21]-125)<3&&Shelf.active().x.marks.includes(21)");
   await e("Reading30.zoom(Shelf.active(),1.8)");await wait("document.querySelector('.lib30-pages canvas')");await ok("$('bookPage').scrollWidth>innerWidth*1.6");
   for(const n of [1,7,20,35,22,8,37,4])await e(`$('bookPage').scrollTop=Shelf.active().offsets30[${n}];Reading30.capture(Shelf.active())`);
   await wait("!!document.querySelector('[data-index=\"4\"] canvas')");await ok("document.querySelectorAll('#bookPage canvas').length<=9");
   await e('Library30.scan()');await p.locator('#lib30OCR').fill('本页识别结果人工核对示例');await e('Library30.storeOCR()');
   await ok("Shelf.pageText(Shelf.active(),4).then(t=>t==='本页识别结果人工核对示例')");
   console.log('PASS Word table and picture, slide position, custom cover, PDF text, thumbnails, lazy canvases, zoom, progress, bookmarks, nested sections, reviewed text');
   await e("Shelf.close();start('随机',0,[Q[0]]);pick('A');submit()");
   const original=await e('session.rows[0].id');await p.locator('.lib30-go').click();
   await e(`Library30.visit('${doc}')`);await e('Library30.take()');await p.locator('#lib30Text').fill('课堂记录');await e("Library30.use('link')");
   await ok("Q[0].links?.includes(b.docs[0].id)&&b.docs[0].text==='课堂记录'");
   await e("Library30.take()");await e("Library30.use('card')");await ok("$('fcKind').value==='挖空'&&$('fcFront').value.includes('[[')");
   await e("dismiss();Library30.back()");await ok("session.res[0].v==='A'&&session.res[0].done&&state.log.length===1");assert.equal(await e('session.rows[0].id'),original);
   assert.deepEqual(errors,[]);console.log('PASS extract, highlight, data link, cloze editor, return to same practice without double grading. OCR text supplied by test, no API.');
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exit(1)});
