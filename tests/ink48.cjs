'use strict';
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,serviceWorkers:'block'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>{errors.push('network');return r.abort()});
  p.setDefaultTimeout(7000);await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);
  await p.waitForFunction("db&&document.querySelector('main.edition')");
  await p.evaluate("Opening.close();demo();state.dock='ink';render('首页')");
  await p.waitForTimeout(550);
  const data=await p.evaluate(async()=>{
    const nav=document.querySelector('nav.dock-bar'),buttons=nav.querySelectorAll('.d-hit');
    const blob=nav.querySelector('path.d-focus'),out=[],frames=[],travel=[];
    const frame=()=>new Promise(r=>requestAnimationFrame(r));
    for(const destination of [6,0,1]){
      const start=performance.now(),first=frames.length;
      buttons[destination].click();
      do{
        await frame();
        const line=blob.getAttribute('d');
        if(!line||line.split('M').length!==2||!line.endsWith('Z')||line!==nav.querySelector('clipPath path').getAttribute('d')||/NaN|Infinity/.test(line))throw Error(line);
        const {x,width,height}=blob.getBBox();if(!(width>20&&height>20))throw Error('invalid outline');
        frames.push([x+width,width,nav.outerHTML]);
      }while(performance.now()-start<880);
      const g=frames.slice(first),end=g.at(-1);
      if(!first)travel.push(...g);
      out.push([Math.round(Math.max(...g.map(t=>t[1]))),Math.round(end[1]),getComputedStyle(buttons[destination].firstChild).opacity]);
    }
    const a=travel[0],z=travel.at(-1),sample=[a];
    for(const fraction of [.10,.32,.56,.78,.96]){
      const target=a[0]+(z[0]-a[0])*fraction;
      const best=travel.reduce((p,c)=>Math.abs(p[0]-target)<Math.abs(c[0]-target)?p:c);
      if(!sample.includes(best)&&best!==z)sample.push(best);
    }
    sample.push(z);
    const sheet=document.createElement('div');sheet.id='film48';
    Object.assign(sheet.style,{background:'#f4f6f8',width:'390px',position:'fixed',zIndex:'99999',top:'0',left:'0',paddingBlock:'8px',pointerEvents:'none'});
    document.body.append(sheet);
    sample.forEach(([,w,html],i)=>{
      const strip=document.createElement('div');
      strip.style.cssText='height:83px;position:relative;overflow:hidden';
      strip.innerHTML=html.replace(/dock(\d+)(?=gel|crop|line)/g,'r'+i+'dock$1');
      const n=strip.firstElementChild;
      n.style.setProperty('position','absolute','important');n.style.setProperty('bottom','9px','important');n.style.setProperty('transition','none','important');
      sheet.append(strip);
    });
    return out;
  });
  console.log(data);
  assert(data.every(([w,end,opacity])=>w>end+4&&opacity==='1'));
  fs.mkdirSync('build/ink48',{recursive:true});
  await p.locator('#film48').screenshot({path:'build/ink48/film.png'});
  assert.deepEqual(errors,[]);console.log('PASS single closed fluid contour, clipped glyphs, reverse travel, selected labels');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

