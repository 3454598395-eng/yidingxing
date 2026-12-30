'use strict';
// Verify that the visual state preserves the study task, scroll, and accessibility.
const {chromium}=require('playwright-core');
const path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const br=await chromium.launch({channel:'chrome'});
 try{
  const errors=[];
  const p=await br.newPage({viewport:{width:390,height:753},locale:'zh-CN',hasTouch:true,reducedMotion:'no-preference'});
  p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>{errors.push('network');r.abort()});
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction("db&&document.querySelector('nav button')");await p.evaluate('Opening.close()');
  const e=x=>p.evaluate(x),ok=async x=>assert(await e(x),x),wait=ms=>p.waitForTimeout(ms);
  await e("demo();Space.sample();b.pos=3;render('题库')");
  await wait(600);
  await ok(`(()=>{document.querySelectorAll('.bank-entry')[1].click();return page==='首页'&&!!document.querySelector('.cover-flight')})()`);
  await p.waitForSelector('.cover-flight',{state:'detached',timeout:4500});
  await ok(`!document.querySelector('.cover-flight')`);
  await ok(`(()=>{document.querySelector('.hero button.primary').click();return page==='练习'&&document.querySelector('main').getAnimations().some(a=>a.effect.getKeyframes()[0].clipPath?.includes('inset'))})()`);
  await wait(565);
  await ok(`idx===3&&!!document.querySelector('.v-source')`);
  await e("document.querySelectorAll('.opt')[0].click()");
  await ok(`(()=>{document.querySelectorAll('.opt')[1].click();return session.res[3].v==='B'&&!!document.querySelector('.opt.picked .choice-motion')})()`);
  await p.waitForSelector('.choice-motion',{state:'detached',timeout:4500});
  await ok(`!document.querySelector('.choice-motion')&&!!document.querySelector('.opt[aria-pressed=true]')`);
  await ok(`(()=>{document.querySelector('.q-head button').click();return page==='首页'&&[...document.querySelectorAll('.departing')].some(s=>s.getAnimations().some(a=>a.effect.getKeyframes().at(-1).clipPath?.includes('inset')&&+a.effect.getKeyframes().at(-1).opacity===0))})()`);
  await wait(600);
  await ok(`[...document.querySelectorAll('.departing')].every(s=>s.hidden)`);
  console.log('PASS cover and practice expand, selection follows answer, reverse to source and transient layers retire');
  await e("render('资料')");await p.waitForSelector('.s-more');
  await p.getByRole('button',{name:'导入资料',exact:true}).tap();
  const books=Array.from({length:10},(_,i)=>({name:'试读 '+i+'.txt',mimeType:'text/plain',buffer:Buffer.from('离线阅读测试。'.repeat(30))}));
  await p.setInputFiles('#sFiles',books);await p.locator('#sSave').tap();
  await p.locator('.s-open').last().waitFor();await p.locator('.s-open').last().scrollIntoViewIfNeeded();
  await wait(420);const pos=await e('scrollY');assert(pos>600);
  await p.locator('.s-open').last().tap();await p.waitForSelector('#bookPage');await wait(480);
  await p.getByRole('button',{name:'返回资料'}).tap();
  await p.waitForSelector('.s-open');await wait(560);
  assert(Math.abs(pos-await e('scrollY'))<2);console.log('PASS return to shelf at scrollY',pos);
  await p.emulateMedia({reducedMotion:'reduce'});await wait(110);
  const check=[];
  for(const [width,height] of [[320,608],[375,667],[390,753],[430,839],[844,390],[1024,770],[1380,864]]){
    await p.setViewportSize({width,height});
    for(const area of ['首页','题库','资料','复习','我的','学习','设置','AI 服务','整理中心','导入']){
      const result=await p.evaluate(area=>{render(area);return [document.documentElement.scrollWidth,document.getAnimations().length]},area);
      if(result[0]>width+1||result[1])check.push([area,width,result]);
    }
  }
  assert.deepEqual(check,[]);assert.deepEqual(errors,[]);
  console.log('PASS 7 sizes x 10 routes, no horizontal page overflow or motion in reduced mode');
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

