'use strict';
// Repeatable offline check. The first two sections navigate using only visible
// buttons, taps, browser back-equivalent and file selection. Reading state is
// reserved for checks that cannot be observed in the rendered controls.
const assert=require('node:assert/strict'),{chromium}=require('playwright-core');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const out='build/modes34',url=pathToFileURL(path.resolve(process.env.APP||'index.html')).href;
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 let p;
 const errors=[],read=s=>p.evaluate(s),check=async s=>assert(await read(s),s),wait=s=>p.waitForFunction(s);
 const button=(name,root=p)=>root.getByRole('button',{name,exact:typeof name==='string'});
 const tap=(name,root=p)=>button(name,root).tap();
 const delay=n=>p.waitForTimeout(n);
 const option=text=>p.locator('main .opt').filter({hasText:text}).tap();
 const radio=async(k,i)=>p.locator('#overlay input[name='+k+'][value="'+i+'"]').check();
 const shot=async name=>{await delay(450);await p.screenshot({path:out+'/'+name+'.png'})};
 const cold=async()=>{
   await wait("db&&document.querySelector('main.edition')");
   if(await p.locator('.xh-skip').isVisible())await p.locator('.xh-skip').tap();
   await p.locator('body>main:not([inert])').waitFor();
 };
 const open=async(width=390,height=844,reduced=false)=>{
   p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:2,reducedMotion:reduced?'reduce':'no-preference'});
   p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
   await p.route(/^https?:/,r=>{errors.push('network');return r.abort()});
   p.setDefaultTimeout(5500);await p.goto(url);await cold();
 };
 const reload=async()=>{await p.reload();await cold()};
 const importBank=async(file=path.resolve(__dirname,'选项辨析.json'))=>{
   await tap('导入题库');await p.setInputFiles('#file',file);
   await tap(/^识别并预览/);await tap('确认入库');await p.locator('#bankName34').waitFor();
 };
 const hidden=async n=>{
   await check("session.res.every(r=>!r.done&&r.ok==null)&&state.log.length==="+n);
   assert.equal(await p.locator('main .q-feedback,main .correct,main .mistake,main .quick-note,main .linked33,main .ai30-pane,main .v-source mark,main .q-title mark').count(),0);
   assert.doesNotMatch(await p.locator('main').innerText(),/正确答案|回答正确|已答对|原始解析|判断依据|查看要点|提交答案|对照自评/);
 };
 const footprint="JSON.stringify(session.rows.map((q,i)=>[q.id,session.res[i].order,session.res[i].v]))";
 const viewport=async ()=>{await check('document.scrollingElement.scrollWidth<=innerWidth+1');await check("[...document.querySelectorAll('#overlay:not([hidden]) section,main .m34-quick,main .q-move,main .home-head')].filter(e=>e.clientWidth>0).every(e=>e.scrollWidth<e.clientWidth+2)")};
 try{
   await open();
   await importBank();const field=p.locator('#bankName34');
   assert.equal(await field.inputValue(),'选项辨析');await shot('rename');
   await field.fill('  ');await tap('保存名称');await check("$('bankName34').getAttribute('aria-invalid')==='true'");
   await field.fill('  第一周随堂测验  ');await field.press('Enter');
   await wait("b.name==='第一周随堂测验'&&$('overlay').hidden");
   await reload();await check("b.name==='第一周随堂测验'&&Q.length===3&&Q[0].origin==='选项辨析.json'");
   await shot('home');await tap('题库',p.locator('nav'));await importBank();await field.fill('第一周随堂测验');await tap('保存名称');
   await check("$('nameHelp34').innerText.includes('同名')&&state.banks.length===2");await tap('保留默认名称');
   await importBank();assert.equal(await field.inputValue(),'选项辨析（2）');await tap('关闭');await reload();
   await check("b.name==='选项辨析（2）'&&state.banks.length===3");
   await tap('导入题库');await p.fill('#raw','1. 样例题\\nA. 选项甲 B. 选项乙\\n答案：A'.replaceAll('\\n','\n'));
   await tap(/^识别并预览/);await tap('确认入库');await field.fill('粘贴 <甲> & 乙');await tap('保存名称');
   await check("b.name==='粘贴 <甲> & 乙'&&Q.length===1&&!document.querySelector('main 甲')");
   await tap('第一周随堂测验',p.locator('.s30-subjects'));await wait("Q.length===3");
   console.log('PASS file, pasted text, home and library import, empty and duplicate names, dismiss, trim, Enter, relaunch and source retained');
   await tap('整卷自测');await shot('setup');
   await p.fill('#limit34','4');assert(await p.locator('#begin34').isDisabled());
   await p.fill('#limit34','3');await tap('开始自测');
   await check("session.mode==='整卷自测'&&!session.end&&!state.exam&&session.rows.every((q,i)=>q===Q[i])");
   await option('21:30');await hidden(0);await tap('下一题');await option('纸质笔记');await option('手机截图');
   await shot('answer');await hidden(0);await tap('上一题');await option('21:15');await tap('下一题');await option('手机截图');await option('打印的申请表');
   await hidden(0);await check("idx===1&&session.res[1].v==='AC'&&session.res[0].v==='A'");
   await tap('更多操作');assert.doesNotMatch(await p.locator('#overlay').innerText(),/提示|解析工具|查看笔记|写笔记|翻课本/);await tap('关闭');
   await tap('交卷');await shot('confirm');await tap('检查未答题');await check("!!document.querySelector('#review32 [data-kind=blank][aria-pressed=true]')&&!$('overlay').innerText.includes('答错')");
   await tap(/^第 3 题，未作答/);await check('idx===2');await tap('检查并交卷');await tap('保存进度，回到首页');
   await reload();
   assert.equal(await p.locator('.folio-info small').innerText(),'自测已答 2 / 3 题 · 未交卷');
   await check("document.querySelector('.folio-info progress').value===2&&document.querySelector('.folio-info progress').max===3&&document.querySelector('.s30-resume-mode').textContent.includes('停在第 3 题')");
   await shot('paused');await tap('继续练习');await check("idx===2&&session.res[0].v==='A'&&session.res[1].v==='AC'");await hidden(0);
   await tap('交卷');await tap('确认交卷');await wait("page==='结果'");await shot('results');
   await check("state.log.length===2&&state.log.filter(r=>r.ok).length===2&&!b.draft30&&!Q[2].r?.wrong");
   await tap('展开本页');await check("document.querySelectorAll('#paper34 .m34-question[open]').length===3");
   assert.match(await p.locator('#paper34').innerText(),/倒推 15 分钟/);
   await tap('未答 1');await check("document.querySelectorAll('#paper34 .m34-question').length===1");
   await tap(/补做本卷漏题/);await check("session.rows.length===1&&session.rows[0]===Q[2]&&!session.res[0].v");
   await option('012');await tap('提交答案');await check('Q[2].r.wrong===1');await tap('返回');await reload();await check('state.log.length===3');
   console.log('PASS ordered self-test, revise single + multi, no early feedback, unanswered jump, cold resume, hand-in once, results and targeted retry');
   await tap('错题复习');await tap('复习组卷');await shot('review');
   await tap(/^错题/,p.locator('#scope34'));await tap('开始自测');await check("session.rows.length===1&&session.rows[0]===Q[2]");
   await option('015');await tap('检查并交卷');await tap('确认交卷');await check("state.log.length===4&&session.res[0].ok");
   await tap('完成');await tap('练习方式');await radio('order34',1);await radio('feedback34',1);
   await p.locator('#practiceShuffle').check();await tap('开始自测');await check("session.rows.some((q,i)=>q!==Q[i])&&session.res.every(r=>r.order?.length===4)");
   for(let i=0;i<3;i++){
     const correct=await read("session.rows[idx].ans.split('').map(v=>session.rows[idx].opts[C.ABC.indexOf(v)])");
     for(const x of correct)await option(x);
     await hidden(4);
     if(i!==2)await tap('下一题');
   }
   const order=await read(footprint);
   await reload();await tap('继续练习');assert.equal(await read(footprint),order);await hidden(4);
   await tap('检查并交卷');await tap('确认交卷');await check("session.res.every(r=>r.ok)&&state.log.length===7");
   assert.deepEqual(await read("[...document.querySelectorAll('.m34-question summary small')].map(x=>x.textContent.split('参考答案　')[1])"),await read("session.rows.map((q,i)=>Study.letters(session.res[i],q.ans))"));
   await check("session.rows.every((q,i)=>document.querySelectorAll('.m34-question')[i].querySelector('li').textContent.slice(1)===q.opts[session.res[i].order[0]])");
   await tap('完成');await tap('练习方式');await radio('feedback34',0);await tap('开始乱序练习');await check("session.mode==='随机'&&session.rows.some((q,i)=>q!==Q[i])");
   await p.locator('.opt').first().tap();await tap(/^提交答案/);await check('!!document.querySelector(".q-feedback")&&state.log.length===8');await tap('返回');
   await tap('练习方式');await radio('order34',0);await p.locator('#practiceShuffle').uncheck();await tap('开始顺序练习');
   await check("session.rows.every((q,i)=>q===Q[i])&&session.res.every(r=>!r.order&&!r.done)&&b.paused31.some(d=>d.mode==='随机')");
   await option('21:15');await tap('提交答案');await tap('返回');
   console.log('PASS all four order/feedback choices, separate option shuffle, saved questions and letters, review paper, immediate grading, concurrent drafts');
   await tap('限时考试');await p.fill('#ex-minutes','7');await p.fill('#ex-limit','2');await radio('order34',1);await tap('开始考试');
   await check("session.end>Date.now()&&session.rows.length===2&&session.options.questions&&state.exam");
   await p.locator('.opt').first().tap();await tap('下一题');await hidden(9);const timed=await read(footprint);
   await reload();await wait("page==='练习'");assert.equal(await read(footprint),timed);await hidden(9);
   await tap('交卷');await tap('确认交卷');await check("state.log.length===10&&!state.exam&&!!$('paper34')&&!!b.draft30");
   console.log('PASS limited timed paper, restart, submit, retained unfinished practice');
   await p.close();
   await open(320,608,true);
   const demo={name:'混合题组',questions:[
     {n:1,kind:'single',stem:'第一题',opts:['甲','乙'],ans:'A',exp:'正确答案 A。'},
     {n:2,kind:'blank',stem:'二加二等于多少？',ans:'4',exp:'二加二是四。'},
     {n:3,kind:'short',stem:'写一段话。',ans:'简答参考内容',exp:'请自行比对。'},
     {n:4,kind:'single',stem:'没有答案的选择题',opts:['丙','丁']}
   ]};
   await importBank({name:'Mixed.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(demo))});await tap('保存名称');
   await tap('整卷自测');await viewport();await tap('开始自测');await option('甲');await tap('下一题');
   await p.locator('main textarea').fill('4');await tap('下一题');await p.locator('main textarea').fill('自拟简答');
   await hidden(0);await reload();await tap('继续练习');await check("idx===2&&session.res[2].v==='自拟简答'");await tap('下一题');await option('丁');
   await tap('检查并交卷');await tap('确认交卷');
   await check("session.res[0].ok&&session.res[1].ok&&session.res[2].ok===null&&session.res[3].ok===null&&state.log.length===2");
   assert.match(await p.locator('#paper34').innerText(),/简答参考内容/);
   await tap('展开本页');await tap('自评答对');
   await check("session.res[2].ok&&state.log.length===3&&!document.querySelector('.m34-self')");
   await tap('完成');
   console.log('PASS post-submit self-rating, typed blanks, free text persisted, no forced grading of subjective or missing answers');
   await read(`state.reading={theme:'dark'};Flow.style();b.name='很长的题库名称'.repeat(17);state.studio30={name:'很长的名字会显示吗'};render('首页')`);
   for(const [width,height] of [[320,608],[390,780],[430,932],[844,390],[1024,768]]){
     await p.setViewportSize({width,height});await delay(260);await viewport();
     await check("!!document.querySelector('.m34-import')&&document.querySelectorAll('.m34-quick button').length===4");
     await tap('练习方式');await viewport();await tap('关闭');await tap('整卷自测');await viewport();await tap('关闭');
     await tap('限时考试');await viewport();await tap('关闭');
   }
   await p.setViewportSize({width:390,height:844});await shot('dark');
   const grouping=await read(`(()=>{
     const g=[{caseTag:'G'},{caseTag:'G'},{caseTag:'H'},{caseTag:'H'},{},{}];
     for(let i=0;i<64;i++){
       const arr=Flow.assemble(g,true);
       if(arr.every((x,i)=>x===g[i])||arr.indexOf(g[0])+1!==arr.indexOf(g[1])||arr.indexOf(g[2])+1!==arr.indexOf(g[3]))return false;
       const few=Flow.assemble(g,true,3);
       if(few.length>3||few.includes(g[0])!==few.includes(g[1])||few.includes(g[2])!==few.includes(g[3]))return false;
     }
     return true;
   })()`);
   assert(grouping);
   assert.deepEqual(errors,[]);console.log('PASS five viewport sizes, dark theme and long names, 64 grouped shuffles and caps, no outbound requests');
 }catch(e){
   console.error('Page at failure',await read("[page,typeof idx==='number'?idx:'',document.body.innerText.slice(0,400)]"));throw e;
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

