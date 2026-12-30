'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const br=await chromium.launch({channel:'chrome'}),errors=[];
 try{
 const p=await br.newPage({viewport:{width:390,height:800},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce',locale:'zh-CN'});
 p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>{errors.push('request');return r.abort()});
 const ev=s=>p.evaluate(s),tap=async s=>{await p.locator(s).first().tap();await p.waitForTimeout(150)};
 p.setDefaultTimeout(5500);await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);await p.waitForFunction('db&&document.querySelector("main.edition")');
 await ev(`Opening.close();demo();start("补练",0,Q.slice(0,2));pick('B');submit();jump(1);pick('A');submit();finish()`);
 await tap('.f44-result');await tap('.f44-ledger button:nth-child(2)');await tap('#f44-q0');await tap('.f44-go button');
 await tap('.opt');await tap('.q-counter');await tap('button:has-text("查看本次结果")');await tap('button:has-text("保存进度，回到做题森林")');
 assert(await ev("page==='结果'&&session.mode==='补练'&&$('forest44')?.view44.selected===0&&state.log.length===2&&b.draft30.mode==='做题森林'&&b.draft30.res[0].v"));
 await tap('#overlay header button');await tap('main header button:has-text("完成")');await tap('.hero button.primary');
 assert(await ev("session.mode==='做题森林'&&session.res[0].v&&!session.res[0].done"));
 await ev(`render('首页');start('查漏',0,Q.slice(0,2));Cards32.show();Spring40.flag();dismiss();Cards32.exit()`);
 await tap('button:has-text("保存进度，回到首页")');
 assert(await ev("state.log.length===2&&b.draft30.res[0].review40"));
 await ev("start('考试',0,Q.slice(0,2),{minutes:15,questions:false,mix:false})");
 await tap('button.flag46');await tap('.m34-hand');await tap('.flagged46');await tap('#review32 .cards button');
 assert(await ev("session.end&&state.log.length===2&&idx===0&&session.res[0].review40&&!document.querySelector('.q-feedback')"));
 await ev("pick('A');state.exam.end=session.end=Date.now()-100;finish();finish()");
 assert(await ev("state.log.length===3&&state.papers40.length===1&&page==='结果'&&!state.exam&&b.draft30.res[0].review40"));
 assert.deepEqual(errors,[]);console.log('PASS save from draft warning to forest, restore grade count and new draft, marked-only exit, timed review and submit once');
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
