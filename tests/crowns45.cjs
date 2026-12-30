
'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const out=process.env.OUT||'build/crowns45';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
 const errors=[],ev=x=>p.evaluate(x),wait=ms=>p.waitForTimeout(ms);
 const tick=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
 const click=async sel=>{await p.locator(sel).first().tap();await tick()};
 const shot=async name=>{await wait(200);await p.screenshot({path:path.join(out,name+'.png')})};
 p.setDefaultTimeout(7000);
 await p.route(/^https?:/,r=>{errors.push('external');return r.abort()});p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);await p.waitForFunction("db&&document.querySelector('.forests44')");
 await ev(`Opening.close();demo();window.base45=Q[0];window.view=()=>$('forest44').view44;
   window.replant=(n,level=2,all=false)=>{
     dismiss();
     b.rows=Array.from({length:n},(_,i)=>({...base45,id:'q'+i,star:false,mastered:level===2,kind:all?['single','tf','short','multi'][i%4]:'single'}));
     const row=(q,i)=>({id:q.id,day:C.day(),at:Date.now()+i,ok:!all||i%7!==0,elapsed:4});
     state.log=b.rows.flatMap((q,i)=>level===1?[row(q,i),row(q,i)]:[row(q,i)]);
     Forest44.open();
   }`);
 for(const width of [320,375,390,430,760,1024]){
   await p.setViewportSize({width,height:844});
   let trees=0;
   for(const level of [0,1,2]){
     for(let n=1;n<=9;n++){
       await ev('replant('+n+','+level+')');await tick();
       const probes=await ev(`(()=>{
        const m=view().map,points=m.points();
        return [points.length,points.filter(t=>[.23,.37,.56].every(k=>m.hit(t.x,t.y-t.size*k)?.slot===t.slot)).length];
       })()`);
       assert.deepEqual(probes,[n,n],JSON.stringify({width,n,level}));trees+=n;
     }
   }
   if(width===320||width===390)await shot(width+'-crowns');
   for(let i=0;i<9;i++){
     const {x,y,index}=await p.evaluate(i=>{
       const m=view().map,r=document.querySelector('.land48').getBoundingClientRect(),t=m.points()[i];
       return {x:r.x+t.x,y:r.y+t.y-t.size*.37,index:t.plot.index};
     },i);
     await p.touchscreen.tap(x,y);await tick();
     assert.equal(await ev('view().selected'),index);
     await ev("Forest44.filter(-1);$('forest44').parentElement.scrollTop=0");await tick();
   }
   console.log('PASS',width,trees,'positions at 3 growth levels, 9 real taps matched questions');
 }
 await p.setViewportSize({width:390,height:844});await ev('replant(2500,2,true)');await tick();
 const survey=()=>ev('view().map.points().map(t=>[t.slot,t.x,t.y])');
 const coords=await survey();assert.equal(coords.length,2500);
 await shot('dense');await click('.f44-group button:nth-child(3)');assert.deepEqual(await survey(),coords);
 await click('.expand48');assert(await ev('view().full'));
 const canvas=p.locator('canvas.land48');const r=await canvas.boundingBox();
 assert(r.height>640,'full screen canvas '+r.height);
 const x=r.x+r.width/2,y=r.y+r.height/2;
 await p.touchscreen.tap(x,y);await tick();assert(await ev('view().cam.z>1'));
 await click('.plus48');await shot('zoom');
 const z=await ev('view().cam.z');
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+76,y-30,{steps:8});await p.mouse.up();await tick();
 assert(await ev('Math.abs(view().cam.x)>.2'));
 const client=await p.context().newCDPSession(p);
 const pinch=(type,d)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{x:x-d,y,id:0},{x:x+d,y,id:1}]:[]});
 await pinch('touchStart',34);for(let d=36;d<=70;d+=4)await pinch('touchMove',d);
 await pinch('touchEnd');await tick();assert(await ev('view().cam.z')>z*1.4);
 await p.touchscreen.tap(x,y);await wait(80);await p.touchscreen.tap(x,y);await wait(320);
 assert.equal(await ev('view().cam.z'),1);
 await ev("appBack()");await tick();assert.equal(await ev('view().full'),false);
 await click('.periods48 button:nth-child(3)');await click('.calendar48 button:first-child');
 assert.equal(await ev('view().s.total'),0);
 await click('.calendar48 button:nth-child(2)');assert.equal(await ev('view().s.total'),2500);
 await click('.f44-group button:first-child');await p.locator('.trend48 select').selectOption('2');await click('.bars48 button');
 assert.equal(await ev('view().chart'),2);
 const calendar=await ev(`(()=>{const at=+new Date(2024,2,31,23);return [ForestModel44.period(4,at,-1).to,ForestModel44.period(5,at,-1).to,ForestModel44.period(1,at).from]})()`);
 assert.deepEqual(calendar,['2024-02-29','2023-12-31','2024-03-25']);
 console.log('PASS 2,500-tree map, fixed filter positions, pinch, full view, pan, double tap, calendar and chart');
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

