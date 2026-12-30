'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const out=process.env.SHOTS46||'build/resume46';fs.mkdirSync(out,{recursive:true});
(async()=>{
 const br=await chromium.launch({channel:'chrome'});
 try{
 for(const [w,h,theme] of [[320,610,'light'],[390,844,'light'],[430,932,'dark'],[1024,760,'dark']]){
  const p=await br.newPage({viewport:{width:w,height:h},reducedMotion:'reduce',isMobile:w<900,hasTouch:true,serviceWorkers:'block',colorScheme:theme,locale:'zh-CN'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>{errors.push('request');return r.abort()});
  p.setDefaultTimeout(5000);p.on('dialog',d=>d.accept());
  const ev=s=>p.evaluate(s),ok=async s=>assert(await ev(s),s),wait=(n=150)=>p.waitForTimeout(n);
  const tap=async s=>{await p.locator(s).first().tap();await wait()};
  const snap=async name=>{
    await wait();await p.screenshot({path:path.join(out,w+'-'+name+'.png')});
    const bad=await ev(`[...document.querySelectorAll('#continue46, .q-head, .m34-submit,.list46,.entry46,.line46,.filter46, .s30-resume,.today-plan,.study-metrics')].filter(x=>x.offsetWidth&&x.scrollWidth>x.clientWidth+1).map(x=>x.className)`);
    assert.deepEqual(bad,[],name+' horizontal overflow '+bad);await ok('document.documentElement.scrollWidth<=innerWidth+1');
    const small=await ev(`[...document.querySelectorAll('#continue46 button,.q-head button,.m34-submit button,#review32 button')].filter(el=>el.offsetWidth&&(el.offsetWidth<44||el.offsetHeight<44)).map(el=>el.className+' '+el.offsetWidth+' x '+el.offsetHeight)`);
    assert.deepEqual(small,[],name+' small control '+small);
  };
  const ready=async()=>{await p.waitForFunction('db&&document.querySelector("main.edition")');await ev("Opening.close()");await wait()};
  await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);await ready();
  await ev(`demo();b.name='练习册';state.banks.push({...b,name:b.name,rows:Q.map((q,i)=>({...q,n:i+1,id:'b'+i}))});
  start('整卷自测',0,Q.slice(0,3));`);
  await tap('button.flag46');await snap('flag');await ok("session.res[0].review40&&!state.log.length&&!document.querySelector('.q-feedback')");
  await tap('.m34-hand');await snap('check');await tap('.flagged46');
  await ok("document.querySelector('[data-kind=check40]').getAttribute('aria-pressed')==='true'&&document.querySelectorAll('.cards button').length===1");
  await tap('#review32 .cards button');await tap('.m34-hand');await tap('.m34-submit .m34-plain:last-child');
  await ev("start('专项',0,Q.slice(0,2));pick('A');submit();jump(1);pick('C');render('首页')");
  await snap('home');await ok("document.querySelector('.folio-info progress').max===2&&document.querySelector('.folio-info progress').value===1&&b.paused31[0].res[0].review40");
  await tap('.s30-subjects button:nth-child(2)');await tap('.s30-resume-mode');await snap('second');
  await ok("document.querySelector('.bank46').innerText.startsWith('1 · 练习册')");
  await tap('[data-key=flags]');await tap('button[data-go=resume]');
  await ok("state.i===0&&idx===0&&session.res[0].review40&&state.log.length===1");
  await tap('.flag46');await tap('main .opt');await tap('main .q-move .primary');await tap('.flag46');
  await tap('main .q-move .primary');await tap('.m34-hand');await tap('.m34-submit .m34-plain:last-child');
  await p.reload();await ready();await tap('.s30-resume-mode');await snap('drafts');
  await tap('[data-go=firstFlag]');await ok("idx===1&&session.res[idx].review40&&session.res[0].v==='A'&&!session.res[0].review40");
  await tap('.m34-hand');await tap('.m34-submit .m34-plain:last-child');
  await tap('.s30-resume-mode');await tap('.active46 .run31-remove');
  await p.waitForSelector('.undo46');await ok("b.draft30.mode==='专项'&&b.draft30.res[1].v==='C'&&Sessions31.total()===1");
  await snap('undo');await tap('.undo46 button');await p.waitForSelector('.active46');
  await ok("b.draft30.mode==='整卷自测'&&b.draft30.idx===1&&Sessions31.total()===2");
  await tap('[data-key=pending]');await tap('[data-go=resume]');await ok("session.mode==='专项'&&idx===1&&session.res[1].v==='C'");
  await ev(`render('首页');choose(1);for(let i=0;i<6;i++){start(i===2?'第一节':'回顾 '+(i+1),0,Q.slice(0,4));pick('B');jump(1);render('首页')}`);
  await tap('.s30-resume-mode');await snap('all');await tap('.pages46 button:last-child');await ok('!!document.querySelector(".entry46")');
  const input=p.locator('.search46 input');
  const y=await input.evaluate(el=>{el.closest('section').scrollTop=0;return el.getBoundingClientRect().top});
  await input.fill(' 回顾  ３ ');await ok('!!document.querySelector(".empty46")');
  await tap('.empty46 button');await input.fill('回顾 ２');await snap('search');
  await ok('document.querySelectorAll(".entry46").length===1');
  assert(Math.abs((await input.boundingBox()).y-y)<3,'search input moved');
  await p.keyboard.press('Escape');await ok("!!$('continue46')&&!document.querySelector('.search46 input').value");
  await input.fill('回顾 ２');await tap('[data-go=firstPending]');
  await ok("state.i===1&&session.mode==='回顾 2'&&idx===0&&session.res[0].v==='B'&&state.log.length===1");
  await p.reload();await ready();
  await ok("state.i===1&&b.draft30.mode==='回顾 2'&&b.draft30.idx===0&&Sessions31.total()===8");
  await tap('.s30-resume-mode');await tap('[data-key=paper]');await tap('.run31-pick');
  await ok("state.i===0&&idx===1&&session.res[1].review40&&session.res[0].v==='A'&&state.log.length===1");
  await tap('.m34-hand');await tap('.m34-submit .soft');
  await ok("state.log.length===2&&page==='结果'&&state.papers40.length===1");
  assert.deepEqual(errors,[]);console.log('PASS',w,'first mark, partial group, same names, switch, reload, remove and undo, pagination, search, jump, single submit');
  await p.close();
 }
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
