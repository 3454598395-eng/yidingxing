const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const out='build/command30';fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'zh-CN'});
 const problems=[];p.on('pageerror',e=>problems.push(e.message));
 await p.route(/^https?:/,r=>{problems.push('network');r.abort()});
 const e=c=>p.evaluate(c),ok=async c=>assert(await e(c),c);
 const btn=n=>p.getByRole('button',{name:n,exact:typeof n==='string'}).first();
 const tap=n=>btn(n).tap(),shot=n=>p.screenshot({path:out+'/'+n+'.png'});
 const input=async t=>{await p.fill('#command',t);await p.locator('#command').press('Enter');await p.waitForTimeout(214)};
 const query=async t=>{await tap('想做什么');await input(t)};
 p.setDefaultTimeout(5500);
 try{
   await p.goto(pathToFileURL(path.resolve('index.html')).href);
   await p.waitForFunction('db&&document.querySelector(".start-screen")&&!document.querySelector("main").inert');
   await query('我明天要考试，优先安排还没有掌握的内容');
   await ok('!document.querySelector("#intent button.primary")');
   await input('清空所有题库');await ok('!document.querySelector("#intent button")');await tap('关闭');
   // Seed a known set of records. Subsequent launches, aliases, previews and
   // keyboard/scroll navigation go through the actual controls.
   await e(`(()=>{
     const rows=Array.from({length:28},(_,i)=>C.make({n:i+1,stem:'练习 '+(i+1)+'，选择第一个字母',section:i<4?'抗菌药物':'概论',opts:['甲','乙','丙'],ans:'A',exp:'正确答案是A。'}));
     pending={rows};add('药理学');Q[0].star=Q[3].star=Q[6].star=true;
     Q[1].mastered=true;Q[8].problem='原卷答案冲突';Q[9].flagReview=true;
     const put=(i,d,ok=false)=>state.log.push({id:Q[i].id,day:C.day(C.after(Date.now(),d)),ok,elapsed:45000});
     put(0,-13);put(0,-1);put(1,-14);put(1,-5);put(4,-1);put(3,-2);put(3,0,true);put(5,0);save();render('首页');
   })()`);
   await query('把最近两周药理学做错两次以上的题找出来，给我组一套 30 分钟的卷子。');
   await ok("Find.parse($('command').value).exam&&Find.parse($('command').value).minutes===30&&Find.parse($('command').value).rows.length===1");
   await tap('补充条件');await p.fill('#cmRefine','改成 15 分钟');await tap('更新预览');
   await ok("Find.parse($('command').value).minutes===15&&Find.parse($('command').value).rows.length===1");
   await tap('收藏指令');await p.fill('#cmName','温习时刻');await tap('保存');await tap('关闭');
   await query('温习时刻');await ok("Find.parse($('command').value).minutes===15&&Find.parse($('command').value).rows.length===1");
   await shot('alias');await input('今天只想学十分钟，安排一下。');
   await ok("Find.parse($('command').value).mode==='短时练习'&&Find.parse($('command').value).rows.length===13");
   await tap('开始短时练习');await ok("page==='练习'&&session.rows.length===13&&!session.end");await tap('返回');
   await query('把我收藏的抗菌药物相关题目整理成易混对照表。');
   await ok("Find.parse($('command').value).rows.length===2");await tap('生成可编辑对照表');
   await ok("$('overlay').innerText.includes('易混')");await tap('关闭');
   await query('找出所有解析质量比较差的题，先处理前二十道。');
   await ok("Find.parse($('command').value).rows.length===20&&Find.parse($('command').value).rows.every(q=>!q.problem&&!q.flagReview)");
   await tap('核对范围与预算');await ok("$('taskLimit').value==='20'&&$('taskMode').value==='improve'&&!Lab.running()");
   await tap('关闭');await query('把这周的错题导出成 PDF，答案单独放在最后。');
   await ok("Find.parse($('command').value).kind==='end'&&Find.parse($('command').value).rows.includes(Q[5])");
   await input('我明天要考试，帮我优先安排还没有掌握的内容。');
   await ok("Find.parse($('command').value).rows.length>0&&!Find.parse($('command').value).rows.some(q=>q.mastered||!valid(q))");
   await tap('关闭');
   console.log('PASS 6 user commands, 14-day cutoff, 30 → 15 minute refinement, favorite alias, simulated records, no automatic spending');
   await e(`state.log=['2024-02-28','2024-02-29','2024-03-01','2024-03-12','2025-03-15'].map((day,i)=>({day,ok:i>1,id:Q[i%2].id}));Report.year(2024)`);
   await ok('Year30.read(2024).longest===3&&Year30.read(2024).days===4&&Year30.read(2024).recovered===2&&!Year30.read(2022)');
   await tap(/^翻开这一年/);await p.waitForTimeout(420);await shot('story');
   await tap('足迹');await p.waitForFunction("document.querySelectorAll('#yrDots button')[1].getAttribute('aria-pressed')==='true'");
   await p.waitForTimeout(440);await shot('months');
   const [download]=await Promise.all([p.waitForEvent('download'),tap('保存年度长图')]);
   const target=out+'/year.png';await download.saveAs(target);const bytes=fs.readFileSync(target);
   assert.equal(bytes.readUInt32BE(16),1080);assert.equal(bytes.readUInt32BE(20),1920);assert(bytes.length>55000);
   console.log('PASS three-page year story, leap day, year boundary, 1080×1920 local PNG on synthetic records');
   const checks=await e(`(()=>{
      const q=C.make({kind:'single',stem:'患者 32 岁，病程 4 天。记录 5 mg，以下哪项不正确？',opts:['甲','乙','丙'],ans:'B'});
      const cue=(t,s='standard')=>Quality.reviewCues(q,'B',t,s);
      return [cue('患者23岁，不正确的是乙。'),cue('患者病程7天，不正确的是乙。'),cue('患者记录为5g，不正确的是乙。'),cue('本题要求选出正确选项，所以应选 B。'),cue('不正确的是 B，见第 224 页。'),cue('无法唯一确定，不正确的是 B。'),cue('不正确的是 B。【选项辨析】A：甲满足条件一。','options'),cue('不正确的是 B。【选项辨析】A：甲满足条件一。B：乙与第二条相反。C：丙符合第三条。','options')];
   })()`);
   console.log('review cues',checks);assert(checks.slice(0,7).every(Boolean)&&!checks[7]);
   assert.deepEqual(problems,[]);
 }catch(err){console.error(await p.locator('body').innerText().then(x=>x.slice(-540)),problems);throw err}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

