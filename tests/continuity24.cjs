'use strict';
// Real touch events exercise opening, interruption, guide overlays and gesture cancellation.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const dir=path.resolve('build/motion24');fs.mkdirSync(dir,{recursive:true});
 const br=await chromium.launch({channel:'chrome'});
 try{
  const p=await br.newPage({viewport:{width:393,height:800},hasTouch:true,isMobile:true,locale:'zh-CN',reducedMotion:'no-preference'});
  const errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  await p.route(/^https?:/,r=>{errors.push('outbound');return r.abort()});
  const e=c=>p.evaluate(c),ok=async c=>assert(await e(c),c),wait=t=>p.waitForTimeout(t),snap=n=>p.screenshot({path:path.join(dir,n+'.png')});
  p.setDefaultTimeout(6300);
  const url=pathToFileURL(path.resolve('index.html')).href;
  const open=async()=>{await p.goto(url);await p.waitForFunction("db && document.querySelector('main.edition')")};
  const reload=async()=>{await p.reload();await p.waitForFunction('db && document.querySelector("main.edition")')};
  const skip=()=>p.locator('.xh-skip').tap(),idle=()=>p.waitForFunction('!document.getElementById("opening")');
  const badge=p.locator('main .xh-badge');
  await p.addInitScript(()=>{const nativeRandom=Math.random;Math.random=()=>localStorage.getItem('ydx-opening-30')?nativeRandom():0});
  await open();await ok("!!$('opening')&&document.querySelector('main').inert&&document.querySelector('nav').inert");
  await p.waitForFunction('Number($("opening")?.dataset.strikes)>=1');await snap('cold-knock');
  await p.waitForFunction('Number($("opening")?.dataset.strikes)>=2');await snap('second-knock');
  await p.touchscreen.tap(282,270);await ok("$('opening').dataset.replied==='true'");await wait(246);
  await ok("Number($('opening')?.dataset.strikes)===3");await snap('reply');await idle();
  await ok("!document.querySelector('main').inert&&!document.querySelector('nav').inert&&page==='首页'&&Q.length===0");
  console.log('PASS cold open, two distinct knocks, touch response, third contact, home, no stray tap');
  await badge.tap();await ok("!!$('opening')");await skip();await ok("!$('opening')&&page==='首页'");
  await e("Flow.options()");await ok("!$('flow-intro')");
  await p.getByRole('button',{name:'保存偏好'}).click();await wait(242);await reload();await ok("!!$('opening')&&!Object.hasOwn(state.reading,'intro')");await skip();
  await badge.tap();await p.keyboard.press('Escape');await idle();
  await e("Flow.options();Flow.savePrefs()");await wait(263);await reload();
  await ok("!!$('opening')");await p.emulateMedia({reducedMotion:'reduce'});await idle();await reload();await ok("!$('opening')");
  await badge.tap();await ok("!!$('opening')&&!$('opening').dataset.strikes");await skip();
  await p.emulateMedia({reducedMotion:'no-preference'});
  await e("state.appearance={still:true};save()");await wait(161);await reload();await ok("!$('opening')");
  await e("state.appearance.still=false;save()");await wait(161);
  await e("Opening.play();Space.shortcut('review')");await ok("!$('opening')&&page==='复习'");
  console.log('PASS replay, skip, Escape, no scene picker, automatic after reload, two reduced-motion modes and shortcut');
  await e("demo();render('首页')");await wait(474);
  const data=await p.evaluate(async()=>{
    const snapshots=[],frame=()=>new Promise(res=>requestAnimationFrame(res));
    const offset=()=>new DOMMatrixReadOnly(getComputedStyle(document.querySelector('main')).transform.replace(/^none$/,'')).m41;
    const outgoing=()=>[...document.querySelectorAll('.departing:not([hidden])')].map(h=>new DOMMatrixReadOnly(getComputedStyle(h).transform.replace(/^none$/,'')).m41);
    const tap=i=>document.querySelector('nav').querySelectorAll('button')[i].click();
    tap(1);await frame();await frame();await frame();await frame();
    const before=offset(),old=outgoing();tap(0);
    const now=offset(),back=outgoing();
    snapshots.push({before,old,now,back});
    for(const n of [2,4,2,1,3,2,0,4,1,4,3,2,1,2,4]){
      await frame();await frame();const oldX=offset();tap(n);const out=outgoing();
      snapshots.push({oldX,out,err:Math.min(...out.map(x=>Math.abs(x-oldX)))});
    }
    await new Promise(res=>setTimeout(res,500));
    return {snapshots,count:document.querySelectorAll('.departing').length};
  });
  fs.writeFileSync(path.join(dir,'positions.json'),JSON.stringify(data,null,2));
  const first=data.snapshots[0];
  assert(first.old.length&&Math.abs(first.now-first.old[0])<2.1,JSON.stringify(first));
  assert(Math.abs(first.back[0]-first.before)<2.1,JSON.stringify(first));
  assert(data.snapshots.slice(1).every(x=>x.err<2.1),JSON.stringify(data.snapshots.slice(-4)));
  assert(data.count<=6,'too many temporary page copies '+data.count);
  await ok("page==='我的'&&!document.querySelector('.departing:not([hidden])')&&document.querySelector('nav [aria-current]').ariaLabel==='我的'");
  console.log('PASS immediate reverse and 15 rapid redirects, largest start error',Math.max(...data.snapshots.slice(1).map(x=>x.err)).toFixed(2),'CSS px, pooled layers',data.count);
  const c=await p.context().newCDPSession(p);
  const touch=(name,x,y)=>c.send('Input.dispatchTouchEvent',{type:'touch'+name,touchPoints:['End','Cancel'].includes(name)?[]:[{id:5,x,y}]});
  await e("render('首页')");await wait(430);
  const center=()=>e("(()=>{const r=document.querySelector('nav .d-focus').getBoundingClientRect();return r.x+r.width*.5})()");
  const start=await center();
  await touch('Start',318,241);await touch('Move',163,242);await wait(48);
  const dragged=await center();assert(dragged-start>14);await snap('gliding');await touch('Cancel');await wait(443);
  assert(Math.abs(await center()-start)<1.5);
  await e("start()");await wait(479);
  const a=await e("document.querySelector('.journey em').getBoundingClientRect().x");
  await touch('Start',303,236);await touch('Move',143,239);await wait(54);
  const m=await e("document.querySelector('.journey em').getBoundingClientRect().x");
  assert(m-a>9);await snap('swiping');await touch('Cancel');await wait(411);
  assert(Math.abs(await e("document.querySelector('.journey em').getBoundingClientRect().x")-a)<1);
  await e("window.orig=document.querySelector('.q-reader');toggleStar()");
  await ok("Q[0].star&&document.querySelector('.q-reader')===orig&&document.querySelector('.q-counter').dataset.saved==='true'&&state.log.length===0");
  await e("toggleStar();pick('A');submit()");await wait(444);await ok("!Q[0].star&&state.log.length===1");
  console.log('PASS coupled dock and progress thumb during drag and cancellation, in-place bookmark and single grade');
  await e("render('首页');state.appearance.still=true;render('首页')");
  for(const [width,height] of [[320,568],[360,640],[375,667],[390,753],[430,839],[844,390],[1024,770],[1310,855]]){
    await p.setViewportSize({width,height});
    for(const page of ['首页','我的']){
      await p.evaluate(pg=>render(pg),page);
      const q=await p.evaluate(()=>{
       const a=document.querySelector('main .xh-badge').getBoundingClientRect();
       const b=document.querySelector('.profile-link,.home-head .v-row')?.getBoundingClientRect();
       return {hit:a.x<b.right&&a.right>b.x&&a.y<b.bottom&&a.bottom>b.y,scroll:document.documentElement.scrollWidth-innerWidth}
      });
      assert(!q.hit&&q.scroll<=.5,[width,page,JSON.stringify(q)].join(' '));
      if(width===320||width===390)await snap('size-'+width+'-'+page);
    }
    await e("Opening.play(true,true);Opening.drawAt(1082)");
    await ok("(()=>{const r=$('opening').querySelector('[data-joint=fist]').getBoundingClientRect(),f=$('opening').querySelector('.xh-title').getBoundingClientRect();return r.top>0&&r.right<innerWidth&&f.bottom<innerHeight})()");
    if(width===320||width===844)await snap('launch-'+width);
    await e('Opening.close()');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS 8 sizes including small portrait, landscape and desktop. No avatar overlap or clipped fist. No outbound traffic.');
 }finally{await br.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
