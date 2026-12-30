'use strict';
// Capture the running offline client, scripted taps and input. No generated frames or audio.
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs'),{execFileSync}=require('node:child_process');
(async()=>{
 const out=path.resolve(process.env.FILM_OUTPUT||'build/film');fs.mkdirSync(out,{recursive:true});
 const dir=fs.mkdtempSync(path.join(out,'frames-'));
 const br=await chromium.launch({channel:'chrome'});
 try{
 const p=await br.newPage({viewport:{width:430,height:840},deviceScaleFactor:2,locale:'zh-CN'});
 const errors=[];p.on('pageerror',x=>errors.push(x.message));await p.route(/^https?:/,r=>r.abort());
 const pause=ms=>p.waitForTimeout(ms);
 await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction('!!db');
 await p.evaluate(()=>{Opening.close();Space.sample();render('首页');b.name='病例阅读 · 随堂练习';render('首页')});
 await pause(530);
 const cdp=await p.context().newCDPSession(p);
 const files=[];
 cdp.on('Page.screencastFrame',f=>{
   cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{});
   const name=`frame${String(files.length).padStart(5,'0')}.jpg`;
   fs.writeFileSync(path.join(dir,name),Buffer.from(f.data,'base64'));files.push({name,t:f.metadata.timestamp});
 });
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:93,maxWidth:860,maxHeight:1680,everyNthFrame:1});
 const press=async t=>{await p.getByRole('button',{name:t,exact:true}).first().click({timeout:7600});await pause(710)};
 await pause(930);await press('资料');await press('新建分区');
 await p.locator('#sName').pressSequentially('课堂讲义',{delay:120});await press('创建');
 await press('课本');await press('导入资料');
 await p.setInputFiles('#sFiles',[
   {name:'阅读与记录.epub',mimeType:'application/epub+zip',buffer:fs.readFileSync(path.join(__dirname,'sample21.epub'))},
   {name:'临床医学导论.docx',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',buffer:fs.readFileSync(path.join(__dirname,'sample21.docx'))}
 ]);
 await pause(730);await press('导入本机');await pause(750);
 await p.locator('.s-open').filter({hasText:'阅读与记录'}).click();await pause(1360);
 await press('下一页');await pause(1080);await press('返回资料');
 await press('我的');await p.getByRole('button',{name:/AI 服务/}).first().click();await pause(1840);
 await press('返回');await press('首页');await press('想做什么');
 await p.locator('#command').pressSequentially('长病例，限时二十分钟',{delay:110});await pause(1260);await press('关闭');
 await p.evaluate(()=>Space.sample());await pause(1000);
 await p.locator('.v-source').evaluate(x=>x.scrollTo({top:x.scrollHeight,behavior:'smooth'}));await pause(940);
 await press('展开');await pause(490);await press('收起');
 await p.locator('.opt').nth(1).click();await pause(560);await press('提交答案');await pause(990);
 await press('返回');await press('首页');await press('学习空间');
 await p.locator('.v-item').filter({hasText:'学情回顾'}).first().click();await pause(1270);await press('关闭');await press('首页');await pause(600);
 await cdp.send('Page.stopScreencast');
 if(errors.length||files.length<28)throw Error('Capture failed '+errors.join(' '));
 const ff=files.map((x,i)=>`file '${x.name}'\nduration ${i+1<files.length?Math.max(.007,files[i+1].t-x.t).toFixed(4):1.25}\n`).join('')+`file '${files.at(-1).name}'\n`;
 fs.writeFileSync(path.join(dir,'frames.txt'),ff);
 const dest=path.join(out,'操作演示.mp4');
 execFileSync('ffmpeg',['-loglevel','error','-y','-f','concat','-safe','0','-i','frames.txt','-vf','fps=30,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','17','-movflags','+faststart','-an',dest],{cwd:dir});
 console.log('PASS recorded running app. Frames received',files.length,'seconds',Math.round(files.at(-1).t-files[0].t+1.25));
 }finally{await br.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});

