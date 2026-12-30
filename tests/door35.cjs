'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const dir='build/door35';fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const page=await b.newPage({viewport:{width:430,height:932},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',x=>errors.push(x.message));
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  await page.waitForSelector('#opening');
  const k=await page.evaluate(()=>{
   Opening.close();Scenes30.pick=()=>'door';Opening.play(true,true);
   const track=[],j=k=>document.querySelector('[data-joint='+k+']');
   for(let t=0;t<=3155;t+=1000/120){
    Opening.drawAt(t);const g=j('figure').transform.baseVal.getItem(1).matrix.a;
    const p=j('panel').getAttribute('d');
    const leaf=document.querySelector('.xh-leaf35');
    const matrix=new DOMMatrix(getComputedStyle(leaf).transform);
    if(!Number.isFinite(matrix.m11)||t<90&&matrix.m11<.999||t>1500&&matrix.m11>=0)throw Error('panel '+t);
    if(!Number.isFinite(g)||p.includes('NaN'))throw Error(t);
    track.push(g);
   }
   return {samples:track.length,largestZoomDelta:Math.max(...track.slice(1).map((k,i)=>Math.abs(track[i]-k)))};
  });
  assert(k.largestZoomDelta<.004);
  for(const t of [290,655,815,965,1080,1220,1380,1500,1660,1840,2060,2330]){
    await page.evaluate(t=>Opening.drawAt(t),t);
    await page.screenshot({path:dir+'/'+t+'.png',clip:{x:0,y:134,width:430,height:490}});
  }
  await page.evaluate("Opening.close();Opening.play(true);window.t35=[];requestAnimationFrame(function next(t){if($('opening')){t35.push(t);requestAnimationFrame(next)}})");
  await page.waitForTimeout(790);
  const leaf=await page.evaluate(()=>{const node=document.querySelector('.xh-leaf35');return [node.getAnimations().length,new DOMMatrix(getComputedStyle(node).transform).m11]});
  assert(leaf[0]===1&&leaf[1]<.999&&leaf[1]>-.24);
  await page.waitForTimeout(450);await page.touchscreen.tap(184,362);assert(await page.evaluate("$('opening').dataset.replied==='true'"));
  await page.waitForFunction("!$('opening')&& !document.querySelector('main').inert");
  const d=await page.evaluate('t35.slice(1).map((v,i)=>v-t35[i]).sort((a,b)=>a-b)');
  assert.deepEqual(errors,[]);
  console.log('PASS door pose sampling, live scene, tap, return', k, {frameIntervals:d.length,median:d[d.length>>1],p95:d[Math.floor(d.length*.95)],longerThan25ms:d.filter(x=>x>25).length,max:d.at(-1)});
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
