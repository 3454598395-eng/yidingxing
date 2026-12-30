'use strict';
const {chromium}=require('playwright-core'),path=require('node:path'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),assert=require('node:assert/strict');
const out=path.resolve('build/nav33');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const br=await chromium.launch({channel:'chrome'}),errors=[];
 try{
  const p=await br.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const ev=s=>p.evaluate(s),ok=async s=>assert(await ev(s),s),ready=s=>p.waitForFunction(s);
  p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:/,r=>{errors.push('network');return r.abort()});await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);
  await ready("db&&document.querySelector('main.edition')");
  await ev(`Opening.close();demo();
    b.rows=Array.from({length:250},(_,i)=>C.make({n:i+1,stem:'第 '+(i+1)+' 项'+(i%2?'春季':'秋季')+'练习',opts:['甲','乙'],ans:'A',exp:'按原文的出现顺序，第一项是甲。'}));
    Q=b.rows;Q[0].note='别忘了复习';render('首页');`);
  const tap=async n=>{await p.locator('nav').getByRole('button',{name:n==='首页'?'刷题':n,exact:true}).tap();await ready("page==='"+n+"'");await p.waitForTimeout(410)};
  const search=p.locator('#search');
  await tap('复习');await p.locator('.d-filters').getByRole('button',{name:'全部',exact:true}).tap();await search.fill('春季');
  await ok("selection('春季').length===125&&$('reviewRows').innerText.includes('125 题')");
  await p.getByRole('button',{name:'显示更多',exact:true}).tap();await search.scrollIntoViewIfNeeded();
  await tap('资料');await tap('复习');
  await ok("$('search').value==='春季'&&$('reviewRows').innerText.includes('125 题')&&reviewLimit===80&&filter==='全部'");
  await p.screenshot({path:out+'/retained.png'});
  await search.fill('  乙   ');await ok("selection('乙').length===250");
  await ev("Q[0].opts[1]='丙';Q[1].note='周末交流';Q[2].stem='新信息';");
  await ok("selection('乙').length===249&&selection('周末交流').join()==='1'&&selection('新信息').join()==='2'");
  await search.fill('春季');await p.getByRole('button',{name:/练习筛选结果/}).tap();
  await ok("session.rows.length===125&&session.rows.every(q=>q.stem.includes('春季'))");
  await ev("render('首页');demo();render('复习')");
  await ok("!$('search').value&&filter==='错题'&&reviewLimit===40");
  console.log('PASS search, 125/250 matches, retained expansion and filter after tab switch, option, stem and note edits, practice contains only matches, clean subject switch');
  await ev(`window.get33=IDBObjectStore.prototype.get;window.reads33=0;
    IDBObjectStore.prototype.get=function(k){if(k==='materials-v1')reads33++;return get33.call(this,k)};`);
  await tap('资料');await ready("!!document.querySelector('#sTabs button')");
  await tap('首页');const before=await ev('reads33');
  await tap('资料');await tap('首页');assert.equal(await ev('reads33'),before);
  await ev("Shelf.change(s=>s.sections.push({id:'chapter33',name:'新分区'}))");
  await tap('资料');await ok("$('sTabs').innerText.includes('新分区')");
  console.log('PASS repeated warm tab visits do not reread the catalog. A new section remains visible.');
  for(const w of [320,390,430,844]){
    await p.setViewportSize({width:w,height:w>600?390:800});await p.waitForTimeout(160);
    const frames=await ev(`new Promise(resolve=>{
      const tabs=[...document.querySelectorAll('nav .d-hit')],data=[];if(tabs.length!==7)throw Error('expected 7 tabs');let n=0;
      tabs[6].click();const read=()=>{
        const cap=document.querySelector('nav .d-focus').getBoundingClientRect();
        const boxes=tabs.map(t=>t.getBoundingClientRect());
        const gap=Math.max(...boxes.slice(1).map((b,i)=>Math.abs(b.left-boxes[i].right)));
        const overlap=boxes.some((b,i)=>document.elementFromPoint((b.left+b.right)/2,(b.top+b.bottom)/2)?.closest('.d-hit')!==tabs[i]);
        data.push({gap,overlap,fit:Math.min(...boxes.map(x=>x.width)),x:cap.x+cap.width/2});
        if(++n===4)tabs[0].click();if(n===8)tabs[4].click();
        if(n<42)requestAnimationFrame(read);else resolve(data);
      };requestAnimationFrame(read)
    })`);
    assert(frames.every(x=>!x.overlap&&x.gap<.07&&x.fit>=43.9),JSON.stringify(frames.filter(x=>x.overlap||x.gap>.07||x.fit<43.9).slice(0,1)));
    await p.waitForTimeout(400);await ok("page==='资料'&&document.querySelector('nav .d-hit[aria-current]').getAttribute('aria-label')==='资料'");
    console.log('PASS',w,frames.length,'frames, all seven hit centers, largest neighbouring edge gap in CSS px',Math.max(...frames.map(x=>x.gap)).toFixed(3));
  }
  assert.deepEqual(errors,[]);
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
