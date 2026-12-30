'use strict';
// Validate actual rendered boxes, not just presence of labels. No remote data.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const dir=process.env.DIVIDER47||'build/divider47';
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const br=await chromium.launch({channel:'chrome'});
 try{
  const p=await br.newPage({viewport:{width:375,height:792},locale:'zh-CN',hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:'reduce'});
  p.setDefaultTimeout(5000);
  const errors=[],wait=ms=>p.waitForTimeout(ms),grab=p.locator('main .v-bar [role=separator]'),toggle=p.locator('main .v-expand');
  p.on('pageerror',e=>errors.push(String(e)));await p.route(/^https?:/,r=>{errors.push('external');return r.abort()});
  await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);
  await p.waitForFunction('db&&document.querySelector("main.edition")');
  await p.evaluate(`Opening.close();demo();{
    const text=Array.from({length:32},(_,i)=>'记录 '+(i+1)+'　上午阅读小组，先找到原始资料，在记录中核对同一行的时间和编号。').join('\\n');
    for(const q of Q.slice(0,2)){q.material=text;q.stem=text+'\\n请核对不同段落。'}
    start('整卷自测',0,Q.slice(0,2));jump(1);pick('A');pick('C')
   }`);
  await grab.waitFor();
  const read=p.locator('main .v-source');
  async function inspect(width,height,expanded=false){
    await wait(250);
    const problems=await p.evaluate(()=>{
      const one=s=>document.querySelector('main .v-bar '+s),sep=one('[role=separator]'),issues=[];
      const parts=['.caseIndex40','.v-hint','i','.v-expand'].map(sel=>[sel,one(sel).getBoundingClientRect()]).filter(([,r])=>r.width>0&&r.height>0);
      const hit=(a,b)=>Math.min(a.right,b.right)>Math.max(a.left,b.left)&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top);
      const wrap=sep.parentElement.getBoundingClientRect(),parent=sep.closest('.v-split').getBoundingClientRect();
      const column=getComputedStyle(sep.closest('.v-split')).flexDirection==='column';
      if(sep.getAttribute('aria-orientation')!==(column?'horizontal':'vertical'))issues.push('aria orientation');
      for(const [name,r] of parts){
        if(r.x<wrap.x-1||r.y<wrap.y-1||r.right>wrap.right+1||r.bottom>wrap.bottom+1||r.bottom>parent.bottom+1)issues.push([name,'outside',r.toJSON()]);
        for(const [other,o] of parts)if(other!==name&&hit(o,r))issues.push([name,'overlap',other]);
      }
      for(const e of [sep,one('.v-expand')]){
        const box=e.getBoundingClientRect();if(!box.width)continue;
        if(box.width<44||box.height<44||!e.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)))issues.push([e.className,'target',box.toJSON()]);
      }
      if(!one('.caseIndex40').textContent.includes('2/2'))issues.push('lost group');
      if(column&&one('.v-hint').textContent!=='还有下文')issues.push('missing hint');
      if(window.innerWidth<document.documentElement.scrollWidth)issues.push('page overflow');
      return issues;
    });
    console.log(width,height,expanded?'full':'split',JSON.stringify(problems));assert.deepEqual(problems,[]);
    assert.equal(await toggle.getAttribute('aria-expanded'),String(expanded));
    await p.screenshot({path:path.join(dir,width+(expanded?'-full':'-dual')+'.png')});
  }
  for(const [width,height] of [[375,792],[320,568],[390,844],[430,932],[640,320],[844,390],[768,1024],[1024,768]]){
    await p.setViewportSize({width,height});await wait(320);
    await read.evaluate(e=>e.scrollTop=e.scrollHeight*.38);
    await inspect(width,height);
    await toggle.tap();await inspect(width,height,true);await toggle.tap();await wait(170);
    const box=await grab.boundingBox(),vertical=await grab.getAttribute('aria-orientation')==='vertical';
    const ratio=async()=>Number(await grab.getAttribute('aria-valuenow'));
    const baseline=await ratio();
    const x=vertical?box.x+4:box.x+box.width/2,y=vertical?box.y+box.height/2:box.y+4;
    const axis=await p.locator('main .v-split').boundingBox(),span=vertical?axis.width:axis.height;
    await p.mouse.move(x,y);await p.mouse.down();
    await p.mouse.move(x+(vertical?2:0),y+(vertical?0:2));assert.equal(await ratio(),baseline);
    await p.mouse.move(x-(vertical?18:0),y-(vertical?0:18),{steps:4});await p.mouse.up();
    assert(Math.abs(await ratio()-(baseline-1800/span))<1);
    await grab.press('Home');await wait(200);assert(await p.evaluate('!state.pane'));
    assert.equal(await p.locator('main .v-reset').textContent(),'已重置');
    assert.equal(await p.locator('#msg').textContent(),'');
    if(width===320){
      assert(await p.evaluate(`document.querySelector('main .sheet .opt:last-child').getBoundingClientRect().bottom<=document.querySelector('main .q-reader').getBoundingClientRect().bottom+1`));
      await p.screenshot({path:path.join(dir,'320-reset.png')});
    }
    await grab.evaluate(e=>e.blur());await wait(890);
  }
  await grab.press('ArrowRight');
  const ratio=await grab.getAttribute('aria-valuenow');
  await p.setViewportSize({width:430,height:850});await wait(370);
  assert.equal(await grab.getAttribute('aria-valuenow'),ratio);
  await grab.press('Home');await wait(220);
  await read.evaluate(e=>e.scrollTop=e.scrollHeight);
  await p.waitForFunction("document.querySelector('main .v-hint').textContent==='已读完'");
  await p.setViewportSize({width:375,height:812});await wait(450);
  assert.equal(await p.locator('main .v-hint').textContent(),'已读完');
  await grab.press('ArrowDown');assert(await p.evaluate('!!state.pane'));
  await grab.tap();await grab.tap();await wait(350);
  assert(await p.evaluate("!state.pane&&session.res[1].v==='AC'&&!state.log.length"));
  assert.deepEqual(errors,[]);
  console.log('PASS shared case counter, scroll hint, expansion and handle separated on 8 viewports, 44px targets, small motion ignored, pointer offset, Home and touch reset, AC retained');
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
