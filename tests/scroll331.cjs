'use strict';
// Real page and native touch input. No changes to the navigation DOM or event handlers.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const out=path.resolve('build/scroll331');
const styles=['stretch','flip','tabs','islands','lens','ink'];
const sizes=[[320,608],[390,780],[430,932],[844,390]];
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const br=await chromium.launch({channel:'chrome'}),errors=[],results=[];
 try{
  const p=await br.newPage({viewport:{width:390,height:780},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  p.setDefaultTimeout(9000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:/,r=>{errors.push('Network');return r.abort()});
  await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);
  await p.waitForFunction("db&&document.querySelector('main.edition')");
  const wait=t=>p.waitForTimeout(t);
  const shot=async n=>p.screenshot({path:path.join(out,n+'.png')});
  const active=()=>p.evaluate('page');
  const tab=n=>p.locator('nav').getByRole('button',{name:n==='首页'?'刷题':n,exact:true});
  const point=async n=>{const b=await tab(n).boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2}};
  const c=await p.context().newCDPSession(p);
  const touch=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:x===undefined?[]:[{x,y,id:1}]});
  const slide=async({x,y},dx,dy,steps=10)=>{
    await touch('Start',x,y);
    for(let i=1;i<=steps;i++){await touch('Move',x+i*dx/steps,y+i*dy/steps);await wait(21)}
    await touch('End');await wait(420);
  };
  await p.evaluate('Opening.close();demo();render("学习")');await wait(600);
  const setup=async(style,compact,still)=>{
   await p.evaluate(({style,compact,still})=>{
    state.appearance={...state.appearance,compact,still};state.dock=style;
    render('学习');window.scrollTo(0,0);
   },{style,compact,still});
   await wait(145);
  };
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height});
    for(const style of styles)for(const compact of [true,false]){
      await setup(style,compact,false);
      const v=await p.evaluate(async()=>{
        const nav=document.querySelector('nav'),buttons=[...nav.querySelectorAll('.d-hit')];
        const measure=el=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height]};
        const seen=()=>[nav,...buttons].flatMap(measure);
        const base=seen(),maxY=document.scrollingElement.scrollHeight-innerHeight;
        const onFrame=()=>new Promise(r=>requestAnimationFrame(r));
        let maxDrift=0,misses=0,frames=0;
        for(const y of [87,148,125,183,160,224,172,240,100,0,10000]){
          scrollTo(0,y);await onFrame();await onFrame();
          maxDrift=Math.max(maxDrift,...seen().map((n,i)=>Math.abs(n-base[i])));
          for(const t of buttons){
            const b=t.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
            if(hit?.closest('.d-hit')!==t)misses++;
          }
          frames++;
        }
        const last=document.querySelector('.v-hub .v-tag').getBoundingClientRect();
        return {maxDrift,frames,misses,tabs:buttons.length,maxY,final:scrollY,
         gap:nav.getBoundingClientRect().top-last.bottom,
         reachable:document.elementFromPoint(last.x+last.width/2,last.y+last.height/2)?.closest('button')?.textContent==='体验长病例',
         transition:nav.getAnimations().filter(a=>a.transitionProperty==='scale').length};
      });
      assert(v.maxY>80&&v.final===v.maxY&&v.tabs===7&&v.maxDrift<.05&&v.misses===0&&v.gap>=12&&v.reachable&&!v.transition,JSON.stringify({width,height,style,compact,v}));
      results.push({width,height,style,...v});
    }
    console.log('PASS',width,height,'6 styles, 7 tabs with both legacy preferences, reversal, stable frames, real target at end');
  }
  await p.setViewportSize({width:390,height:780});
  for(const style of styles){
   await setup(style,true,false);
   await p.locator('main .v-search').focus();
   let focused=0;
   for(let i=0;i<15;i++){
     await p.keyboard.press('Tab');
     const box=await p.evaluate(()=>{const t=document.activeElement;if(t.closest('nav'))return null;
        const n=document.querySelector('nav').getBoundingClientRect(),r=t.getBoundingClientRect();
        return [t.textContent.slice(0,6),r.top,n.top-r.bottom]});
     if(!box)break;
     if(style==='stretch'&&i===7)await shot('focus');
     assert(box[1]>=-1&&box[2]>=0,style+' '+JSON.stringify(box));
     focused++;
   }
   assert.equal(focused,14);
  }
  console.log('PASS keyboard walk through all fourteen actions in all six styles, zero covered');
  for(const style of styles){
   await setup(style,true,false);
   await slide(await point('资料'),10,-40);
   assert.equal(await active(),'学习');
   assert(await p.evaluate("scrollY>4&&$('overlay').hidden"));
   await slide(await point('资料'),0,23,6);
   assert.equal(await active(),'学习');
   await p.evaluate("scrollTo(0,100000)");await wait(105);
   await tab('资料').tap();await p.waitForFunction("page==='资料'");await wait(480);
   const a=await point('资料'),b=await point('首页');
   await slide(a,b.x-a.x,0,8);
   assert.equal(await active(),'首页',style);
   console.log('PASS touch pan from 资料, reverse, tap, horizontal drag',style);
  }
  await setup('stretch',true,true);
  await slide(await point('资料'),10,-40);
  assert.equal(await active(),'学习');
  assert(await p.evaluate('scrollY>4'));
  await p.evaluate("state.appearance={compact:false};render('我的');scrollTo(0,260)");await wait(520);
  await tab('我的').tap();await p.waitForFunction('scrollY===0');
  await wait(230);
  const here=await point('我的');
  await touch('Start',here.x,here.y);await wait(625);await touch('End');
  await p.waitForFunction("!$('overlay').hidden&&$('overlay').innerText.includes('快捷操作')");
  await wait(320);
  assert(await p.evaluate("!$('overlay').hidden&&$('overlay').innerText.includes('快捷操作')"));
  assert.equal(await p.locator('#overlay .dock-actions .v-item b').first().evaluate(el=>getComputedStyle(el).userSelect),'none');
  await shot('shortcut');
  await p.locator('#overlay').getByRole('button',{name:'主题与首页'}).tap();
  await p.waitForFunction("!$('overlay').innerText.includes('快捷操作')&&$('overlay').innerText.includes('主题与首页')");
  await p.keyboard.press('Escape');await wait(370);
  assert.equal(await active(),'我的');
  console.log('PASS reduced motion, tap to top, long press does not activate shortcut on release, next tap works');
  // Deliver a final point beyond the last move, as on a busy WebView.
  await setup('stretch',true,false);
  await p.evaluate(()=>{
    const t=document.querySelector('nav [aria-label=资料]');
    function point(name) {const b=document.querySelector('nav [data-destination='+name+']').getBoundingClientRect();return {clientX:b.x+b.width/2,clientY:b.y+b.height/2}}
    for (const [type,label] of [['pointerdown','资料'],['pointermove','题库'],['pointerup','首页']]){
      t.dispatchEvent(new PointerEvent(type,{...point(label),button:0,pointerId:101,pointerType:'touch',isPrimary:true,bubbles:true}));
    }
  });
  assert.equal(await active(),'首页');
  console.log('PASS coalesced final point (synthetic), last move in 题库, released in 首页');
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'metrics.json'),JSON.stringify(results,null,2));
  console.log('PASS',results.length,'combinations, sampled',results.reduce((n,x)=>n+x.frames,0),'frame snapshots, max drift',Math.max(...results.map(x=>x.maxDrift)),'px, min clearance',Math.min(...results.map(x=>x.gap)));
 } finally {await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
