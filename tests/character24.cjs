'use strict';
// Export scalable assets directly from the character's joint poses. The app
// and the export share exactly one source of truth and no network assets.
const {chromium}=require('playwright-core'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const out=path.resolve('build/mascot');fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width:340,height:360},deviceScaleFactor:4});
  await p.setContent('<html lang="zh-CN"><style>body{margin:0;background:transparent}svg{display:block}</style><body></body></html>');
  await p.addScriptTag({path:'web/xing.js'});
  for(const [name,time] of [['小梦-挥手',745],['小梦-敲屏',1088],['小梦-微笑',2300]]){
   const vector=await p.evaluate(t=>{
    document.body.innerHTML=Xing.figure();
    const svg=document.querySelector('svg');Xing.rig(svg)(t);svg.setAttribute('width','340');svg.setAttribute('height','360');
    svg.removeAttribute('class');svg.removeAttribute('aria-hidden');svg.setAttribute('role','img');svg.setAttribute('aria-label','医定行的小梦，浅绿色纸身、奶油色折角和紫色书签');
    return new XMLSerializer().serializeToString(svg)
   },time);
   assert(vector.includes('data-mascot="小梦"')&&vector.includes('data-joint="corner"')&&!vector.includes('NaN'));
   fs.writeFileSync(path.join(out,name+'.svg'),vector);
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   await p.screenshot({path:path.join(out,name+'.png'),omitBackground:true});
  }
  await p.setViewportSize({width:1040,height:456});
  const choices=['挥手','敲屏','微笑'];
  await p.setContent(`<html lang="zh-CN"><style>
    *{box-sizing:border-box}body{margin:0;color:#32313d;background:radial-gradient(ellipse at 50% 30%,#fffefd,#e6e0f3)}
    header{margin:36px 42px 10px;font:550 22px/1.4 -apple-system,"PingFang SC";display:flex;justify-content:space-between;align-items:center}
    small{font-size:15px;color:#84736c;letter-spacing:.03em}
    main{display:flex;margin:5px 36px 36px;gap:12px}figure{flex:1;margin:0;text-align:center;font:500 16px/1.55 -apple-system,"PingFang SC"}
    img{display:block;width:100%;margin:0 auto 1px;height:303px;object-fit:contain}
   </style><header>医定行　小梦<small>折起书角，记住每一次出发</small></header><main>${choices.map(s=>`<figure><img src="data:image/svg+xml;charset=UTF-8,${encodeURIComponent(fs.readFileSync(path.join(out,'小梦-'+s+'.svg'),'utf8'))}"><figcaption>${s}</figcaption></figure>`).join('')}</main></html>`);
  assert(await p.evaluate(()=>[...document.images].every(i=>i.naturalWidth===340)));
  await p.screenshot({path:path.join(out,'小梦-形象图.png'),scale:'css'});
  console.log('PASS three independent SVGs and transparent PNGs exported from the application rig.');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

