'use strict';
// Both panes run the supplied apps. The host provides a caption, coordinates
// the scroll input, and marks the CDP touch point without modifying either UI.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
if(!process.env.PREV)throw Error('请用 PREV 指向原版 3.3 离线页面');
const dir=path.resolve('build/compare331'),file=path.join(dir,'pair.html');
const urls=[process.env.PREV,process.env.APP||'index.html'].map(x=>pathToFileURL(path.resolve(x)).href);
fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(file,`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
*{box-sizing:border-box}
body{margin:0;background:linear-gradient(143deg,#f5f7f5,#e6edef 60%,#e8e7f3);color:#182b2c;font-family:-apple-system,"PingFang SC",sans-serif;padding:32px 40px}
header{display:flex;align-items:center;justify-content:space-between;font-size:17px;color:#53696c}
header strong{color:#254848;font-size:19px;letter-spacing:.055em}
h1{margin:13px 0 24px;letter-spacing:-1px;font-size:33px;line-height:44px}
main{display:flex;gap:36px}
aside{width:390px}
div{display:flex;justify-content:space-between;align-items:center;margin:0 5px 12px;font-size:18px;font-weight:570}
strong{font-weight:630}
iframe{display:block;width:390px;height:780px;border:0;background:#f5f5f7}section{width:390px;height:780px;overflow:hidden;isolation:isolate;transform:translateZ(0);border-radius:29px;box-shadow:inset 0 0 0 1px #fff,0 0 0 1px #2030301a,0 14px 29px -14px #22303c30;background:#f7f7f9}
b{font-weight:560;color:#925028}#new{color:#0b7866}
p{font-size:19px;color:#405659;font-weight:515;text-align:center;margin-top:23px}
i{pointer-events:none;position:fixed;width:32px;height:32px;transform:translate(-50%,-50%);border-radius:50%;box-shadow:0 0 0 3px #fbfcfd; background:#db6d43ad}
</style><header><strong>医定行</strong>底部导航　/　Chrome 运行实录</header>
<h1>上下滚动时，留意底栏的两端</h1>
<main><aside><div><strong>3.3</strong><b>原版</b></div><section><iframe src="${urls[0]}"></iframe></section></aside>
<aside><div><strong>3.3.1</strong><b id="new">修正版</b></div><section><iframe src="${urls[1]}"></iframe></section></aside></main>
<p>两侧使用相同的滚动距离和节奏</p><i hidden></i>`);
(async()=>{
 const br=await chromium.launch({channel:'chrome'}),errors=[];
 try{
  const p=await br.newPage({viewport:{width:896,height:1024},deviceScaleFactor:1.5,hasTouch:true,isMobile:true});
  p.setDefaultTimeout(14000);p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:/,r=>{errors.push('network');return r.abort()});await p.goto(pathToFileURL(file).href);
  const panes=p.frames().filter(f=>f!==p.mainFrame());assert.equal(panes.length,2);
  const each=async fn=>Promise.all(panes.map(fn));
  const wait=t=>p.waitForTimeout(t);
  const say=(title,sub)=>p.evaluate(([a,b])=>{document.querySelector('h1').textContent=a;document.querySelector('p').textContent=b},[title,sub]);
  await each(async f=>{await f.waitForFunction("db&&document.querySelector('main.edition')");await f.evaluate("Opening.close();demo();render('学习')")});
  await wait(700);
  const measure=()=>each(f=>f.evaluate(()=>[scrollY,+document.querySelector('nav').getBoundingClientRect().width.toFixed(2),page]));
  const move=async(y,duration=560)=>each(f=>f.evaluate(([target,d])=>new Promise(resolve=>{
    const start=performance.now(),from=window.scrollY;
    const frame=now=>{const k=Math.min(1,Math.max(0,(now-start)/d));window.scrollTo(0,from+(target-from)*(.5-.5*Math.cos(Math.PI*k)));if(k<1)requestAnimationFrame(frame);else resolve()};
    requestAnimationFrame(frame);
  }),[y,duration]));
  const c=await p.context().newCDPSession(p);
  const touch=async(type,x,y)=>{
    await p.evaluate(([x,y])=>{const el=document.querySelector('i');el.hidden=x==null;if(x!=null){el.style.left=x+'px';el.style.top=y+'px'}},[x,y]);
    await c.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:x===undefined?[]:[{x,y,id:1}]});
  };
  const pan=async f=>{
   const r=await f.locator('nav [aria-label=资料]').boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
   await touch('Start',x,y);
   for(let j=1;j<=10;j++){await touch('Move',x+j,y-j*4);await wait(15)}
   await touch('End');await wait(810);
  };
  const top=await measure();console.log('top',top);
  const stop=await require('./capture30.cjs')(p,dir,'comparison');
  const still=async n=>p.screenshot({path:path.join(dir,n+'.png')});
  await wait(1040);await move(370,810);await wait(610);
  const low=await measure();console.log('scrolled',low);await still('low');
  assert(low[0][1]<top[0][1]-30&&low[1][1]===top[1][1]&&low[1][0]>320);
  await move(150);await wait(550);
  await say('小幅来回滑动，看看底栏会不会晃','左边随方向反复缩放，右边的按钮留在原位');
  for(const y of [235,202,258,213,270,238,303,257,323,292])await move(y,215);
  await wait(920);await move(0,630);await wait(590);
  await say('从「资料」开始，向上轻滑','先试左边，再试右边。两次都向上 40 像素，向右偏 10 像素。');
  await wait(1450);await pan(panes[0]);await wait(430);await pan(panes[1]);
  const end=await measure();console.log('after pan',end);
  assert.equal(end[0][2],'资料');assert.equal(end[1][2],'学习');assert(end[1][0]>1);
  await say('相同的短滑，右侧仍在原来的页面','左侧切到了资料页，右侧继续滚动学习列表。');
  await wait(1350);await still('pan');await wait(940);await stop();
  assert.deepEqual(errors,[]);
 } finally {await br.close();fs.rmSync(file,{force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
