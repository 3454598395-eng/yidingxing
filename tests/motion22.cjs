'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('path'),fs=require('fs'),{pathToFileURL}=require('url');
const out=path.resolve(process.env.DOCK_CHECKS||'build/v22');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const br=await chromium.launch({channel:'chrome'});
 const p=await br.newPage({hasTouch:true,viewport:{width:430,height:839},locale:'zh-CN',reducedMotion:'no-preference'});
 const delay=t=>p.waitForTimeout(t),e=t=>p.evaluate(t),assertJS=async t=>assert(await e(t),t);
 const errors=[];p.on('pageerror',x=>{console.error(x);errors.push(x.message)});p.setDefaultTimeout(6000);
 await p.route(/^https?:/,r=>{errors.push(r.request().url());return r.abort()});
 const btn=n=>p.getByRole('button',{name:n,exact:true}).first(),tab=i=>p.locator('nav button').nth(i);
 const shot=async n=>{await delay(575);await p.screenshot({path:path.join(out,n+'.png')})};
 const cdp=await p.context().newCDPSession(p);
 const touch=(type,x=0,y=0)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'||type==='Cancel'?[]:[{x,y,id:1}]});
 const point=async el=>{const b=await el.boundingBox();return [Math.round(b.x+b.width/2),Math.round(b.y+b.height/2)]};
 const trace={};
 try{
  await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction("db&&document.querySelector('nav button')");await p.evaluate('Opening.close()');
  await shot('welcome');await btn('试用示例题库').click();await shot('home');
  await e("window.d0=[...document.querySelectorAll('nav button')]");
  await tab(4).tap();await delay(570);await assertJS("page==='我的' && d0.every(x=>x.isConnected)");
  await btn('底栏动效').tap();await shot('studio');
  await p.locator("[data-mode='ink']").tap();await delay(500);
  await p.locator('#dockExample button').nth(4).tap();await delay(400);
  await assertJS("page==='我的'&&$('dockExample').querySelector('[aria-current]').dataset.slot==='4'");
  await btn('应用到底栏').tap();await delay(390);await p.reload();await p.waitForFunction("db&&document.querySelector('nav[data-style=ink]')");await p.evaluate('Opening.close()');
  await assertJS("state.dock==='ink'&&Q.length===6");console.log('PASS live studio, stable controls, apply and reopen');
  for(const m of ['stretch','ink','islands','lens']){
    await p.evaluate(t=>{state.dock=t;render('首页')},m);await delay(410);
    const samples=await e(`new Promise(resolve=>{
      const controls=[...document.querySelectorAll('nav button')],marks=[],start=performance.now();
      controls[4].click();
      let back=false,forward=false;
      const frame=t=>{
        const dt=Math.round(t-start);
        const f=document.querySelector('nav .d-focus'),x=f.getBoundingClientRect();
        marks.push([dt,Math.round(x.left+x.width/2),Math.round(x.width),Math.round(x.top)]);
        if(!back&&dt>=80){controls[1].click();back=true}
        if(!forward&&dt>=180){controls[2].click();forward=true}
        if(dt<860)requestAnimationFrame(frame);else resolve(marks);
      };
      requestAnimationFrame(frame)
    })`);
    trace[m]=samples;
    assert(new Set(samples.map(x=>x[1])).size>=5,m+' did not move');
    assert(Math.abs(samples.at(-1)[1]-215)<=2,m+' final centre');
    await assertJS("page==='资料'&&document.querySelector('nav [aria-current]').dataset.slot==='2'");
    await assertJS("[...document.querySelectorAll('nav button')].every(b=>b.getBoundingClientRect().height>=44&&b.getBoundingClientRect().width>=44)");
    const a=await point(tab(2)),b=await point(tab(4)),c=await point(tab(0));
    await touch('Start',...a);await touch('Move',...b);await delay(92);
    await assertJS("page==='资料'");await touch('Move',...c);await delay(90);await touch('End');await delay(545);
    await assertJS("page==='首页'");
    await touch('Start',...await point(tab(0)));await touch('Move',...await point(tab(3)));await delay(55);await touch('Cancel');await delay(480);
    await assertJS("page==='首页'&&document.querySelector('nav [aria-current]').textContent==='首页'");
    await tab(1).tap();await shot(m);
    console.log('PASS',m,'sampled positions',new Set(samples.map(x=>x[1])).size,'end',samples.at(-1)[1]);
  }
  fs.writeFileSync(path.join(out,'trajectory.json'),JSON.stringify(trace));
  await e("state.dock='stretch';render('首页');start()");await delay(520);
  await touch('Start',263,240);await touch('Move',230,240);await delay(50);
  await assertJS("!!document.querySelector('.q-reader').style.transform");
  await touch('End');await delay(420);
  await assertJS('idx===0&&session.res[0].v===""&&state.log.length===0');
  await touch('Start',301,240);await touch('Move',173,247);await delay(75);await touch('End');await delay(410);
  await assertJS('idx===1&&session.res[1].v===""&&state.log.length===0');
  await touch('Start',100,272);await touch('Move',225,268);await touch('End');await delay(390);
  await assertJS('idx===0&&session.res[0].v===""&&session.res[1].v===""');
  await p.locator('.opt').first().tap();await assertJS('session.res[0].v==="A"');
  await e('render("首页");Space.sample()');await shot('case');
  await e("document.querySelector('.v-source').scrollTop=35");
  await touch('Start',240,303);await touch('Move',232,239);await touch('End');await delay(280);
  await assertJS("idx===3");console.log('PASS horizontal drag, cancel, reversal, no accidental selection, independent case');
  await e('render("我的");Dock.studio()');await delay(545);
  const [x,y]=await point(p.locator('#overlay header'));
  await touch('Start',x,y);await touch('Move',x,y+25);await touch('End');await delay(420);
  await assertJS("!$('overlay').hidden");
  await touch('Start',x,y);await touch('Move',x,y+157);await touch('End');await delay(345);
  await assertJS("$('overlay').hidden&&page==='我的'");console.log('PASS sheet pull and release');
  await p.emulateMedia({reducedMotion:'reduce'});
  for(const [width,height] of [[320,608],[375,667],[390,844],[430,839],[834,1100],[844,390],[1320,856]]){
    await p.setViewportSize({width,height});
    for(const [i,m] of ['stretch','ink','islands','lens','flip','tabs'].entries()){
      for(const compact of [true,false]){
        await p.evaluate(({m,compact,i})=>{state.appearance={compact};state.dock=m;state.reading={theme:['mist','paper','dark','mist','dark','mist'][i]};Flow.style();render('首页')},{m,compact,i});
        await delay(32);
        const bounds=await e(`(()=>{
          const bar=document.querySelector('nav'),rect=bar.getBoundingClientRect(),list=[...bar.querySelectorAll('button')];
          list.at(-1).click();
          return [list.length, Math.min(...list.map(b=>b.getBoundingClientRect().width)),rect.bottom,document.documentElement.scrollWidth,document.getAnimations().length,page,bar.querySelector('.d-focus').getBoundingClientRect().right-rect.right];
        })()`);
        assert(bounds[0]===(compact?5:6)&&bounds[1]>=43.96&&bounds[2]<=height+.5&&bounds[3]<=width+1&&bounds[4]===0&&bounds[5]==='我的'&&bounds[6]<2,JSON.stringify({width,height,m,compact,bounds}));
      }
    }
  }
  assert.deepEqual(errors,[]);console.log('PASS 7 viewports × 6 styles × 5/6 tabs, reduced motion and no external requests');
 }catch(err){await shot('failure');throw err}finally{await br.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

