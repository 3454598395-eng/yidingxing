'use strict';
// Show actual builds side-by-side in one Chrome tab, with the same pointer traces.
// The contact dot belongs to the test harness. It is not part of either build.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),{execFileSync}=require('node:child_process');
(async()=>{
 const out=path.resolve('build/comparison');fs.mkdirSync(out,{recursive:true});
 const old=process.argv[2];assert(old&&fs.existsSync(old),'需要传入 2.4 离线版的文件路径');
 const dir=fs.mkdtempSync(path.join(out,'clip-')),file=path.join(dir,'test.html');
 const frames=[],errors=[];
 const urls=[old,'index.html'].map(f=>pathToFileURL(path.resolve(f)).href);
 fs.writeFileSync(file,`<!doctype html><html lang="zh-CN"><meta charset=utf-8><style>
 *{box-sizing:border-box}body{margin:0;background:#e4eaf1;color:#12243a;font-family:-apple-system,"PingFang SC",sans-serif;display:flex;justify-content:center;gap:22px}
 iframe{width:430px;height:839px;border:0;display:block;border-radius:26px;background:white;box-shadow:0 6px 14px -7px #0f244742}
 header{height:66px;display:flex;align-items:center;justify-content:space-between;padding:0 9px}
 b{font-size:21px;letter-spacing:-.02em}span{font-size:15px;color:#42546a;font-weight:510}
 </style>${urls.map((u,i)=>`<div><header><b>医定行 ${i?'3.1':'3.0'}</b><span>${i?'本次更新':'上一版'}</span></header><iframe src="${u}"></iframe></div>`).join('')}</html>`);
 const br=await chromium.launch({channel:'chrome',args:['--force-device-scale-factor=1.5']});
 try{
   const p=await br.newPage({viewport:{width:930,height:930},deviceScaleFactor:1.5,hasTouch:true,locale:'zh-CN',reducedMotion:'no-preference'});
   p.on('pageerror',x=>errors.push(x.message));await p.route(/^https?:/,r=>{errors.push('network');r.abort()});
   await p.goto(pathToFileURL(file).href);
   const views=p.frames().slice(1);assert.equal(views.length,2);
   const wait=t=>p.waitForTimeout(t),both=f=>Promise.all(views.map(f)),test=async expr=>{for(const ok of await both(f=>f.evaluate(expr)))assert(ok,expr)};
   await both(f=>f.waitForFunction('db&&document.querySelector("nav button")',null,{timeout:6900}));
   await both(f=>f.evaluate(`Opening.close();demo();Space.sample();b.name='临床医学 · 随堂练习';b.pos=3;render('首页')`));
   await both(f=>f.evaluate(()=>{
     const dot=document.createElement('div');dot.id='finger';
     dot.style.cssText='pointer-events:none;position:fixed;z-index:100000;top:0;left:0;width:31px;height:31px;border-radius:50%;border:1.7px solid white;background:#1455aa42;box-shadow:0 1px 6px #152c5357;opacity:0';
     document.body.append(dot);
   }));
   const cdp=await p.context().newCDPSession(p);
   cdp.on('Page.screencastFrame',f=>{
     cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{});
     const name='clip'+String(frames.length).padStart(5,'0')+'.jpg';
     fs.writeFileSync(path.join(dir,name),Buffer.from(f.data,'base64'));frames.push({name,t:f.metadata.timestamp});
   });
   const act=async(css,i=0,dx=0,reset=false)=>{
      await both(f=>f.evaluate(async({css,i,dx,reset})=>{
        const dot=document.getElementById('finger'),el=document.querySelectorAll(css)[i];
        if(!el)throw Error('missing '+css);
        const bounds=el.getBoundingClientRect(),y=bounds.top+bounds.height/2,x=bounds.left+bounds.width*(dx>0?.17:dx<0?.83:.5);
        const wait=t=>new Promise(res=>setTimeout(res,t));
        const point=(kind,left)=>{
          dot.style.transform='translate3d('+(left-15.5)+'px,'+(y-15.5)+'px,0)';
          if(kind)el.dispatchEvent(new PointerEvent('pointer'+kind,{clientX:left,clientY:y,pointerId:3,isPrimary:true,pointerType:'touch',button:0,buttons:kind==='up'?0:1,bubbles:true,cancelable:true}));
        };
        const drag=(a,b,ms)=>new Promise(res=>{
          const start=performance.now();
          function frame(t){
            const k=Math.min(1,Math.max(0,(t-start)/ms));
            point('move',x+a+(b-a)*(.5-.5*Math.cos(k*Math.PI)));
            if(k<1)requestAnimationFrame(frame);else res();
          }
          requestAnimationFrame(frame);
        });
        dot.style.opacity='1';point('down',x);
        if(dx){
          await drag(0,dx,425);await wait(420);if(reset)await drag(dx,0,290);
        }else await wait(100);
        point('up',x+(reset?0:dx));dot.style.opacity='0';
        if(!dx)el.click();
      },{css,i,dx,reset}));
      await wait(850);
   };
   await wait(845);await cdp.send('Page.startScreencast',{format:'jpeg',quality:93,everyNthFrame:1});
   await wait(1040);await act('nav button',1);await test("page==='题库'");await act('.bank-entry',1);await test("page==='首页'");
   await act('.hero button.primary');await test('idx===3');
   await act('.opt',1,164,true);await test('idx===3&&!session.res[3].v');
   await act('.opt',1,201);await test('idx===2&&!session.res[2].v');await act('.opt',1,-201);await test('idx===3');
   await act('.opt',2);await act('.opt',1);await test("session.res[3].v==='B'");
   await act('.q-move button');await test("session.res[3].ok===true");
   await cdp.send('Page.stopScreencast');assert.deepEqual(errors,[]);assert(frames.length>35);
   const timeline=frames.map((f,i)=>"file '"+f.name+"'\noption framerate 1000\nduration "+(i+1<frames.length?frames[i+1].t-f.t:1.48)+"\n").join('');
   fs.writeFileSync(path.join(dir,'frames.txt'),timeline+"file '"+frames.at(-1).name+"'\noption framerate 1000\n");
   execFileSync('ffmpeg',['-loglevel','error','-y','-f','concat','-safe','0','-i','frames.txt','-vf','fps=60,pad=ceil(iw/2)*2:ceil(ih/2)*2,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','16','-movflags','+faststart','-an',path.join(out,'compare.mp4')],{cwd:dir});
   console.log('PASS side-by-side capture, scripted pointers, bank switch, reverse, cancel, commit, selection, answer.',frames.length,'received frames.');
 }finally{await br.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1})
