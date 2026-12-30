'use strict';
// Exercise a sequence of touch interactions in one session, including tabs
// with no room to scroll. Only style, viewport and initial data are seeded.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const br=await chromium.launch({channel:'chrome'});
 try {
  const errors=[];
  const p=await br.newPage({viewport:{width:390,height:780},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  p.setDefaultTimeout(5500);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:/,r=>{errors.push('network');return r.abort()});
  await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);
  await p.waitForFunction("db&&document.querySelector('main.edition')");
  await p.evaluate("Opening.close();demo()");
  const wait=n=>p.waitForTimeout(n);
  const c=await p.context().newCDPSession(p);
  const send=(kind,x,y)=>c.send('Input.dispatchTouchEvent',{type:'touch'+kind,touchPoints:x===undefined?[]:[{x,y,id:1}]});
  const at=async label=>{
   const b=await p.locator('nav').getByRole('button',{name:label,exact:true}).boundingBox();
   assert(b,label);
   return [b.x+b.width/2,b.y+b.height/2];
  };
  const swipe=async ([x,y],dx,dy)=>{
    await send('Start',x,y);
    for(let i=1;i<=6;i++){
      await send('Move',x+i*dx/6,y+i*dy/6);
      await wait(16);
    }
    await send('End');
  };
  const current=async n=>assert.deepEqual(await p.evaluate("[page,$('overlay').hidden]"),[n,true]);
  const styles=['stretch','flip','tabs','lens','ink','islands'];
  for(const [i,style] of styles.entries()){
    const compact=i%2===0;
    await p.setViewportSize(i%3===0?{width:390,height:780}:i%3===1?{width:844,height:390}:{width:320,height:608});
    await p.emulateMedia({colorScheme:i%2?'dark':'light'});
    await p.evaluate(({style,compact})=>{
      state.dock=style;state.appearance={...state.appearance,compact};
      render('学习');window.scrollTo(0,0);
    },{style,compact});
    await wait(450);
    const origin=await at('资料');
    await swipe(origin,6,-55);
    await wait(140);
    await current('学习');
    assert(await p.evaluate("scrollY>5"));
    assert.deepEqual(await at('资料'),origin);
    await send('Start',...origin);await wait(700);await send('End');
    await wait(300);
    const overlay=p.locator('#overlay');
    assert.match(await overlay.innerText(),/继续阅读/);
    await overlay.getByRole('button',{name:'关闭',exact:true}).tap();
    await wait(400);
    await current('学习');
    const end=await at('首页');
    await swipe(origin,end[0]-origin[0],-3);
    await wait(500);
    await current('首页');
    // A downward swipe at the very top must never turn into a tap.
    await swipe(await at('资料'),-4,24);
    await wait(240);
    await current('首页');
    for(const label of ['题库','资料','复习','我的']){
      await p.touchscreen.tap(...await at(label));
      await wait(470);await current(label);
      await swipe(await at('首页'),5,-42);
      await wait(220);await current(label);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',style,compact?5:6,'tabs, pan → hold → release → close → drag → reverse at top → tap and pan across 4 sections');
  }
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

