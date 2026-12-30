'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const out=path.resolve('build/tones23');fs.mkdirSync(out,{recursive:true});
 const br=await chromium.launch({channel:'chrome'});
 try{
  const p=await br.newPage({viewport:{width:390,height:844},hasTouch:true,locale:'zh-CN',reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',x=>errors.push(x.message));await p.route(/^https?:/,r=>{errors.push('network');r.abort()});
  await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction('!!db');
  const e=x=>p.evaluate(x);
  await e("Opening.close();demo();Space.sample();b.pos=3;b.name='临床医学 · 随堂练习';render('首页')");
  for(const [width,height,theme] of [[390,844,'dark'],[320,608,'paper'],[430,932,'mist'],[1024,768,'mist']]){
   await p.setViewportSize({width,height});await e("state.reading={theme:'"+theme+"'};Flow.style();render('首页');delete b.round;delete b.draft30;delete b.paused31;b.pos=3");
   for(const [name,cmd] of Object.entries({home:"render('首页')",question:"start();jump(3)",answer:"pick('B');submit()",settings:"render('设置')",shelf:"render('资料')",review:"render('复习')",bank:"render('题库')",profile:"render('我的')",service:"render('AI 服务')",import:"render('导入')"})){
    await e(cmd);await p.waitForTimeout(80);
    if(name==='question')assert(await e('idx===3&&!session.res[3].done'));
    if(name==='answer')assert(await e('session.res[3].done'));
    const issues=await e(`[...document.querySelectorAll('main header, .q-number,.q-reader,.v-source, .q-move,.opt, .v-bar,.folio-focus,.profile,.home-head')].filter(x=>x.scrollWidth>x.clientWidth+3&&x.clientWidth).map(x=>[x.className,x.scrollWidth,x.clientWidth])`);
    if(issues.length)errors.push([name,width,issues]);
    if(width===390||['home','question','answer'].includes(name))await p.screenshot({path:path.join(out,theme+width+'-'+name+'.png'),scale:'css'});
   }
  }
  console.log(JSON.stringify(errors));assert.deepEqual(errors,[]);console.log('PASS 4 sizes, mist, paper and dark. 10 routes at each size. No network.');
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
