'use strict';
// Generated book with two sections on a single page. No external textbook or API.
const {chromium}=require('playwright-core'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),fs=require('node:fs');
const N=48, out='build/reader48';
const chapters=['第一章  湖畔的清晨','第二章  林中的四季','第三章  傍晚的山谷','第四章  夜晚的星空'];
const examples=['湖面的风吹过芦苇，露珠沿着长叶慢慢滑下。','阳光穿过枝叶，落在林间小径上。','山谷里最后一片晚霞，照亮了回家的路。','远处的灯火渐次亮起，一颗星星浮出云层。'];
function page(i){
 const c=Math.floor(i/12),d=i%12;
 const note=['记录颜色变化','观察向阳的一侧','听一听附近的声音','画出光线的方向'][i%4];
 return `<section style="--ink:${['#147462','#96602d','#b85750','#524494'][c]}">
 <header>湖畔自然笔记　 /　${String(c+1).padStart(2,'0')}</header>
 ${d===0?'<h1>'+chapters[c]+'</h1>':'<div class="num">观察 '+(i+1)+'</div>'}
 ${d===0?'<h2>第一节  远景</h2>':''}
 <p>${examples[c]}</p><p>${d===2?'在树冠的边缘，可以看到疏密不同的光斑。':'在不同的时间，回到同一个地方，用画笔记下今天的轮廓。'}</p>
 ${i===14?'<h2>第二节  近景</h2><p>比较两棵树的树冠，留意树冠与树干的比例。</p>':''}
 <aside>${note}</aside>
 <footer>自然观察练习　·　示例　　${i+1}</footer></section>`;
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const br=await chromium.launch({channel:'chrome'});
 try{
 const print=await br.newPage();
 await print.setContent(`<!doctype html><meta charset="UTF-8"><style>@page{size:500px 750px;margin:0}
 *{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;font-size:17px;color:#203130}
 section{height:750px;padding:42px;position:relative;break-after:page;border-top:7px solid var(--ink)}section:last-of-type{break-after:auto}
 h1,.num{font-weight:bold;font-size:29px;letter-spacing:-.5px;margin:48px 0 22px}
 h2{font-size:18px;margin:25px 0 10px;color:var(--ink)}
 header,footer{letter-spacing:2px;font-size:12px;font-weight:600;color:var(--ink)}
 p{line-height:1.9;margin:14px 0}aside{border-left:3px solid var(--ink);font-weight:600;color:var(--ink);padding:2px 0 2px 14px;margin-top:35px}
 footer{position:absolute;bottom:42px;border-top:1px solid #d2dfdc;left:42px;right:42px;padding-top:12px;text-align:right}</style>${Array.from({length:N},(_,i)=>page(i)).join('')}`);
 const buffer=await print.pdf({preferCSSPageSize:true,printBackground:true,outline:true,tagged:true});await print.close();
 const p=await br.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'zh-CN',reducedMotion:'reduce',deviceScaleFactor:2,serviceWorkers:'block'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>{errors.push('network');return r.abort()});p.setDefaultTimeout(12000);
 const e=s=>p.evaluate(s),shot=async name=>{await p.waitForTimeout(340);await p.screenshot({path:out+'/'+name+'.png'})};
 const ready=async()=>{await p.waitForFunction('db&&document.querySelector("main.edition")');await e('Opening.close();render("资料");Shelf.init()')};
 const visit=async()=>{await e("Library30.visit(Shelf.bookcase().docs[0].id)");await p.waitForFunction('Shelf.active()?.ready30')};
 await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);await ready();
 await e("Shelf.add()");await p.locator('#sFiles').setInputFiles({name:'湖畔自然笔记.pdf',mimeType:'application/pdf',buffer});
 await e("Shelf.upload()");await visit();await e("Library30.contents()");await shot('catalog');
 assert.deepEqual(await e('[Shelf.active().x.count,Shelf.active().toc30?.length,Reading30.continuous(Shelf.active())]'),[48,9,true]);
 await e('Library30.contents(true)');await p.waitForFunction("document.querySelectorAll('.lib30-thumbs canvas').length>9");
 await e("$('lib30Entries').scrollTop=$('lib30Entries').scrollHeight");await p.waitForFunction('document.querySelector(`[data-pdfthumb="47"] canvas`)');await shot('thumbnails');
 const live=await p.locator('.lib30-thumbs canvas').count();assert(live>9&&live<40,'live canvases '+live);
 await p.locator('[data-pdfthumb="47"]').tap();await p.waitForFunction('document.querySelector(`[data-index="47"] canvas`)');
 assert.equal(await e('Shelf.active().n'),47);console.log('PASS 48-page PDF, default flow, nested outline, continuous thumbnails to final page, live thumbnails',live);
 await e("Shelf.find();$('sKeyword').value='树冠'");await e('Shelf.locate()');await shot('search');
 const text=await p.locator('#sProgress').innerText(),rows=await p.locator('#sHits [data-page="15"]').allInnerTexts();
 console.log(text,rows.map(r=>r.split('\n').slice(0,3).join(' ')));
 assert.match(text,/4 页.*6 处/);assert.equal(rows.length,2);assert.match(rows[0],/第二章.*\n第一节/);assert.match(rows[1],/第二章.*\n第二节.*\nPDF 15 页.*2 处/);
 await p.locator('[data-page="15"]').last().tap();await p.waitForFunction('document.querySelector(`[data-index="14"] canvas`)');
 await e("window.a=Shelf.active();$('bookPage').scrollTop=a.offsets30[14]+270;Reading30.capture(a)");await shot('flow');
 const before=await e('a.x.offset30');assert(before>.2&&before<.8);
 await e("Shelf.close()");await p.reload();await ready();await visit();await shot('reopened');
 const after=await e('[Shelf.active().n,Shelf.active().x.offset30]');assert.equal(after[0],14);assert(Math.abs(before-after[1])<.01);
 assert.deepEqual(errors,[]);console.log('PASS one page with two sections mapped separately, page 15 and reading offset restored after reload');
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exit(1)})

