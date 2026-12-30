'use strict';
// Record the offline build in Chromium. All inputs are included test fixtures.
// node tests/film23.cjs --check exercises the same flow without recording video.
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs'),{execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
(async()=>{
 const check=process.argv.includes('--check');
 const out=path.resolve(process.env.FILM_OUTPUT||'build/film23'),shots=path.join(out,'previews');
 fs.mkdirSync(shots,{recursive:true});
 const dir=fs.mkdtempSync(path.join(out,'frames-'));
 const br=await chromium.launch({channel:'chrome',args:check?[]:['--force-device-scale-factor=2']});
 try{
 const p=await br.newPage({viewport:{width:430,height:839},hasTouch:true,deviceScaleFactor:2,locale:'zh-CN',reducedMotion:'no-preference'});
 p.setDefaultTimeout(6100);
 const errors=[];p.on('pageerror',x=>{errors.push(x.message);console.warn(x.message)});await p.route(/^https?:/,r=>{errors.push('unexpected network');r.abort()});
 const pause=ms=>p.waitForTimeout(check&&ms>550?550:ms);
 const snap=async name=>{console.log(name);if(check)await p.screenshot({path:path.join(shots,name+'.png'),scale:'css'})};
 const press=async (el,ms=810)=>{await (typeof el==='string'?p.getByRole('button',{name:el,exact:true}).first():el).tap();await pause(ms)};
 const nav=(i,ms)=>press(p.locator('nav button').nth(i),ms);
 const test=async expression=>assert(await p.evaluate(expression),expression);
 await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction('!!db');
 await p.evaluate(()=>{Opening.close();demo();Space.sample();b.name='临床医学 · 随堂练习';b.pos=3;save();render('资料')});
 await pause(540);await press('新建分区',430);await p.fill('#sName','课堂笔记');await press('创建',500);
 await press('课本',400);await press('导入资料',410);
 await p.setInputFiles('#sFiles',[
   {name:'阅读与记录.epub',mimeType:'application/epub+zip',buffer:fs.readFileSync(path.join(__dirname,'sample21.epub'))},
   {name:'临床医学导论.docx',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',buffer:fs.readFileSync(path.join(__dirname,'sample21.docx'))}
 ]);
 await press('导入本机',770);
 await p.waitForSelector('.s-open');await nav(0,960);
 const cdp=await p.context().newCDPSession(p);
 const files=[];
 cdp.on('Page.screencastFrame',f=>{
   cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{});
   const name=`frame${String(files.length).padStart(5,'0')}.jpg`;
   fs.writeFileSync(path.join(dir,name),Buffer.from(f.data,'base64'));files.push({name,t:f.metadata.timestamp});
 });
 const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:7}]});
 async function slide(el,dx){
    const b=await el.boundingBox(),x=b.x+b.width*(dx>0?.26:.74),y=b.y+b.height*.53;
    await touch('touchStart',x,y);
    for(let i=1;i<=13;i++){
      await touch('touchMove',x+dx*(i/13)**1.24,y+1);await pause(12);
    }
    await touch('touchEnd');await pause(790);
 }
 if(!check)await cdp.send('Page.startScreencast',{format:'jpeg',quality:94,maxWidth:860,maxHeight:1678,everyNthFrame:1});
 await pause(1230);await snap('home');
 await slide(p.locator('.folio-focus'),-222);await test("page==='题库'");await snap('banks');
 await press(p.locator('.bank-entry').filter({hasText:'临床医学'}),1020);await test("page==='首页'&&b.pos===3");
 await press(p.locator('.hero .primary'),1060);await test('idx===3');await snap('case');
 await p.locator('.v-source').evaluate(x=>x.scrollTo({top:x.scrollHeight,behavior:'smooth'}));await pause(829);
 await press('展开',920);await press('收起',770);
 const opt=i=>p.locator('button.opt').nth(i);
 await slide(opt(1),146);await test("idx===2&&!session.res[2].v");
 await slide(opt(1),-146);await test("idx===3&&!session.res[3].v");
 const track=await p.locator('.journey').boundingBox();
 const x=track.x+track.width*.59,y=track.y+track.height*.5;
 await touch('touchStart',x,y);
 for(let i=1;i<=13;i++){await touch('touchMove',x-i*11,y);await pause(14)}
 await pause(625);await snap('preview');
 await touch('touchMove',x-143,y+96);await pause(397);await touch('touchEnd');await pause(380);await test('idx===3');
 await press(opt(2),665);await press(opt(1),830);await test("session.res[3].v==='B'");await snap('choice');
 await press('提交答案',1380);await test("!!document.querySelector('.q-feedback.ok')");await snap('answer');
 await press('返回',907);await snap('progress');
 await nav(2,1060);await snap('books');
 await press('课堂笔记',755);await press('课本',711);
 await press(p.locator('.s-open').filter({hasText:'阅读与记录'}),1100);await snap('read');
 await press('下一页',925);await test("document.querySelector('.reading-text').textContent.includes('第二章')");
 await press('返回资料',845);await test("document.querySelector('.s-open')&&scrollY===0");
 await nav(3,1110);await snap('review');await press('记忆卡',1140);await press('关闭',582);
 await nav(4,983);await snap('profile');
 await press(p.locator('.v-item').filter({hasText:'AI 服务'}).first(),1065);await snap('service');
 await press(p.locator('#customTab'),698);await press(p.locator('#presetTab'),703);await press('返回',826);
 await press(p.locator('.v-item').filter({hasText:'学习空间'}).first(),1179);await snap('space');
 await nav(0,840);await press(p.locator('.ai-entry'),1202);await snap('organize');await press('返回',1290);await snap('resume');
 if(!check)await cdp.send('Page.stopScreencast');
 assert.deepEqual(errors,[]);if(check){console.log('PASS cross-page taps, reading, case, marking, filters, service, workspace and return');return}
 if(files.length<80)throw Error('Capture failed');
 const file=x=>`file '${x.name}'\noption framerate 1000\n`;
 const ff=files.map((x,i)=>file(x)+`duration ${i+1<files.length?Math.max(.001,files[i+1].t-x.t).toFixed(5):1.22}\n`).join('')+file(files.at(-1));
 fs.writeFileSync(path.join(dir,'frames.txt'),ff);
 const dest=path.join(out,'操作演示.mp4');
 execFileSync('ffmpeg',['-loglevel','error','-y','-f','concat','-safe','0','-i','frames.txt','-vf','fps=60,pad=ceil(iw/2)*2:ceil(ih/2)*2,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','16','-movflags','+faststart','-an',dest],{cwd:dir});
 console.log('PASS recorded running app. Frames received',files.length,'seconds',Math.round(files.at(-1).t-files[0].t+1.22));
 }finally{await br.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});

