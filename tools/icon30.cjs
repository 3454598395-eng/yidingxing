'use strict';
// Render the actual 小梦 sculpture used by the opening, not a second tracing.
// iOS needs full bleed. Android receives a transparent layer on a 108 dp plate.
const {chromium}=require('playwright-core');
const fs=require('node:fs'),assert=require('node:assert/strict');
const ios='ios/Assets.xcassets/AppIcon.appiconset',android='android/res/drawable-nodpi',out='build/icons30';
const write=(name,data)=>fs.writeFileSync(name,data);
const uri=bytes=>'data:image/png;base64,'+bytes.toString('base64');
const svg=(n,body)=>`<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 ${n} ${n}">${body}</svg>`;
function plate(face,mode){
 const dark=mode!=='light',tint=mode==='tinted';
 const colors=dark?['#514867','#322E4B','#18192C']:['#E9DEF2','#DCCCE8','#C8B7DD'];
 // A fixed seed makes exported paper grain stable. The iOS tinted asset uses
 // the same portrait, converting the entire composited plate to luminance.
 return svg(1024,`<defs>
   <linearGradient id="plate" x1=".12" y1="0" x2=".78" y2="1">
     <stop stop-color="${colors[0]}"/><stop offset=".53" stop-color="${colors[1]}"/><stop offset="1" stop-color="${colors[2]}"/>
   </linearGradient>
   <radialGradient id="light" cx=".34" cy=".22" r=".76">
     <stop stop-color="${dark?'#e8c7f9':'#fff4d2'}" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
   </radialGradient>
   <filter id="paper" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
     <feTurbulence baseFrequency=".54 .48" numOctaves="3" seed="17" type="fractalNoise"/>
     <feColorMatrix type="saturate" values="0"/>
     <feComponentTransfer><feFuncA type="linear" slope="0" intercept="1"/></feComponentTransfer>
   </filter>
   <filter id="ink" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
     <feColorMatrix type="saturate" values="0"/>
   </filter>
 </defs>
 <g${tint?' filter="url(#ink)"':''}>
   <rect width="1024" height="1024" fill="url(#plate)"/>
   <rect width="1024" height="1024" fill="url(#light)"/>
   <rect width="1024" height="1024" opacity=".32" style="mix-blend-mode:soft-light" filter="url(#paper)"/>
   ${face}
 </g>`);
}
function foreground(body){
 // Midpoint (170,177). The paper tip and shoes lie within the 66 dp safe disc.
 return svg(600,`<svg x="130" y="123" width="340" height="360" viewBox="0 0 340 360">${body}</svg>`);
}
async function render(page,source,size,transparent){
 await page.setViewportSize({width:size,height:size});
 await page.setContent('<!doctype html><style>body{margin:0;overflow:hidden}body>svg{display:block;width:100vw;height:100vh}</style>'+source);
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 return page.screenshot({type:'png',omitBackground:transparent});
}
async function validate(page,image,mode){
 const metrics=await page.evaluate(async ({src,mode})=>{
   const img=new Image();img.src=src;await img.decode();
   const n=img.width,canvas=document.createElement('canvas');canvas.height=canvas.width=n;
   const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
   const data=ctx.getImageData(0,0,n,n).data;
   let gray=0,alpha=255,maxRadius=0,low=255,high=0;
   for(let i=0;i<data.length;i+=4){
     const [r,g,b,a]=[data[i],data[i+1],data[i+2],data[i+3]];
     if(mode==='android'&&a>180)maxRadius=Math.max(maxRadius,Math.hypot((i/4)%n+.5-n/2,Math.floor(i/(4*n))+.5-n/2));
     if(mode==='tinted')gray=Math.max(gray,Math.abs(r-g),Math.abs(g-b));
     alpha=Math.min(alpha,a);low=Math.min(low,g);high=Math.max(high,g);
   }
   return {size:[img.width,img.height],gray,alpha,maxRadius:108*maxRadius/n,contrast:high-low};
 },{src:uri(image),mode});
 const adaptive=mode==='android',n=adaptive?432:1024;
 assert.deepEqual(metrics.size,[n,n]);
 assert.equal(metrics.alpha,adaptive?0:255);
 assert(metrics.contrast>110&&metrics.gray<=1,JSON.stringify(metrics));
 if(adaptive)assert(metrics.maxRadius>24&&metrics.maxRadius<=33,JSON.stringify(metrics));
 console.log('PASS',mode,JSON.stringify(metrics));
}

async function gallery(page,images){
 const xml=fs.readFileSync('android/res/drawable/xing_mono.xml','utf8');
 const paths=[...xml.matchAll(/android:pathData="([^"]+)"/g)].map(m=>`<path fill-rule="evenodd" d="${m[1]}"/>`).join('');
 assert(paths.length>100);
 const mono=svg(600,`<g fill="#47365b" transform="translate(130 123)">${paths}</g>`);
 const labels=['浅色','深色','着色','自适应','单色'];
 const content=['light','dark','tinted','android','mono'].map((k,i)=>
   `<figure><div class="${k}">${k==='mono'?mono:`<img src="${uri(images[k])}" alt="">`}</div><figcaption>${i<3?'iOS':'Android'} · ${labels[i]}</figcaption></figure>`
 ).join('');
 await page.setViewportSize({width:1200,height:320});
 await page.setContent(`<!doctype html><html lang="zh-CN"><style>
 body{margin:0;background:#f6f5f8;color:#494257;display:flex;align-items:center;justify-content:center;gap:38px;height:100vh;font:500 17px -apple-system,BlinkMacSystemFont,'PingFang SC',sans-serif}
 figure{margin:0;text-align:center}figcaption{margin-top:21px}
 div{display:grid;place-items:center;position:relative;width:182px;height:182px;overflow:hidden;border-radius:23%}
 img,svg{display:block;width:100%;height:100%}
 .android,.mono{border-radius:50%;background:linear-gradient(135deg,#e9def2,#dccce8,#c8b7dd)}
 .android img,.mono svg{position:absolute;left:-25%;top:-25%;width:150%;height:150%}
 </style><body>${content}</body></html>`);
 await page.screenshot({path:out+'/小梦-图标.png'});
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:1024,height:1024}});
  await p.route(/^https?:/,r=>r.abort());
  await p.addScriptTag({path:'web/xing.js'});
  const [face,body]=await p.evaluate(()=>[Xing.figure(true),Xing.figure(false)]);
  assert(face.includes('data-mascot="小梦"')&&face.includes('63 15 240 240')&&body.includes('0 0 340 360'));
  fs.mkdirSync(out,{recursive:true});
  const entries=[],images={},outputs=[];
  for(const k of ['light','dark','tinted','android']){
    const adaptive=k==='android',source=adaptive?foreground(body):plate(face,k);
    const name='AppIcon'+(k==='light'?'':'-'+k)+'.png';
    const image=images[k]=await render(p,source,adaptive?432:1024,adaptive);
    await validate(p,image,k);
    outputs.push([out+'/'+k+'.svg',source],[adaptive?android+'/xing.png':ios+'/'+name,image]);
    if(!adaptive)entries.push({idiom:'universal',platform:'ios',size:'1024x1024',filename:name,...(k==='light'?{}:{appearances:[{appearance:'luminosity',value:k}]})});
  }
  await gallery(p,images);
  for(const [name,data] of outputs)write(name,data);
  write(ios+'/Contents.json',JSON.stringify({images:entries,info:{author:'xcode',version:1}},null,2)+'\n');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
