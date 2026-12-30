'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {routes,reader}=JSON.parse(fs.readFileSync('web/Campus41.json'));
const table=(...rows)=>'<table>'+rows.map(a=>'<tr>'+a.map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')+'</table>';
const sites={
 exam:table(['考试批次','课程名称','考试日期','考试安排','考试地点','考场座位号','考试情况'],['期末','药理学','2027-01-08','09:00–11:00','公教楼 203','18','正常']),
 schedule:table(['序号','课程名称','任课教师','学分','性质','类别','校区','周次','方式','甲','乙','时间','地点'],['1','[110]病理学','模拟教师','4','必修','','','1-16周','','','','星期二[3-4]','实验楼 205']),
 grade:table(['课程名称','学分','成绩','绩点'],['病理学','3','90','4'],['生理学','2','75','2.5'],['实习','1','合格','']),
 room:table(['教室名称','空闲时段','容量'],['公教 104','第 3–4 节','90']),
 work:'<ul class="nav"><li data-course-name="药理学"><p>受体与药物</p><span class="status">未提交</span><div class="time">1 月 4 日 18:00</div></li><li data-course-name="病理学"><p>炎症</p><span class="status">已提交</span></li></ul>',
 cxexam:'<ul class="ks_list"><li><dl><dt>随堂自测</dt><dd>周六</dd></dl><span class="ks_state">未开始</span></li></ul>',
 course:'<pre>'+JSON.stringify({channelList:[{cataid:'100000002',content:{enc:'DO_NOT_SAVE',course:{data:[{name:'病理学',teacherfactor:'示例老师',cookie:'DO_NOT_SAVE'}]}}}]})+'</pre>'
};
(async()=>{
 const browser=await chromium.launch({channel:'chrome'}),out='build/check41';fs.mkdirSync(out,{recursive:true});
 try{
 const preview=await browser.newPage(),samples={};let fixture;
 // All official URLs below are intercepted before navigation. No account needed.
 await preview.route('**/*',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:fixture}));
 async function source(k,html,url=routes[k][2]){
    fixture=html;await preview.goto(url);
    return JSON.parse(await preview.evaluate('('+reader+')('+JSON.stringify(k)+')'));
 }
 for(const k of Object.keys(routes)){
    let result=samples[k]=await source(k,sites[k]);
    assert(result.records?.length,k+': '+JSON.stringify(result));
    assert(!JSON.stringify(result).includes('DO_NOT_SAVE'));
    assert.equal((await source(k,'<input type="password">'+sites[k])).error,'login');
    assert.equal((await source(k,sites[k],'https://example.org/eams/grade')).error,'page');
    console.log(k,JSON.stringify(result.records[0]));
 }
 assert(samples.schedule.records[0][1].includes('周二'));assert.equal(samples.exam.records[0][4],'18');
 assert.equal((await source('grade','<b>没有成绩</b>')).error,'empty');
 console.log('PASS seven native page projections, login and wrong-origin refusals, no extra fields');
 await preview.close();
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,colorScheme:'light'});
 p.setDefaultTimeout(6500);
 const errors=[],requests=[],leaks=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
 await p.route(/^https?:/,async r=>{
   if(!r.request().url().startsWith('https://api.deepseek.com/chat/completions')){leaks.push(r.request().url());return r.abort()}
   requests.push(r.request().postDataJSON());
   if(requests.length===3)return r.fulfill({status:429,json:{}});
   return r.fulfill({json:{usage:{prompt_tokens:18,completion_tokens:12},choices:[{finish_reason:'stop',message:{content:'示例回复 <img onerror=alert(1)> 仅供界面测试'}}]}});
 });
 const ev=x=>p.evaluate(x),ready=x=>p.waitForFunction(x),pause=(n=425)=>p.waitForTimeout(n),tap=async selector=>{await p.locator(selector).first().tap();await pause(240)};
 const shot=async name=>{await pause();await p.screenshot({path:out+'/'+name+'.png'})};
 const boot=async()=>{await ready("db&&document.querySelector('main.edition')");await ev("Opening.close()");await pause()};
 await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);await boot();
 const tab=async name=>{await tap('nav .d-hit[aria-label="'+name+'"]');await ready("page==='"+name+"'")};
 await tab('我的');await tap('.theme-row41 button');await tap('#overlay button[data-tone-choice=dark]');
 assert.equal(await ev('document.documentElement.dataset.tone'),'dark');await shot('dark41');
 await tap('#overlay button[data-tone-choice=system]');await p.emulateMedia({colorScheme:'dark'});await ready("document.documentElement.dataset.tone==='dark'");
 await p.emulateMedia({colorScheme:'light'});await ready("document.documentElement.dataset.tone==='mist'");
 await ev('dismiss();Display41.choose("dark")');await p.reload();await boot();assert.equal(await ev('document.documentElement.dataset.tone'),'dark');
 await ev('Display41.choose("mist")');
 console.log('PASS manual dark, system changes, cold start and return to light');
 await ev("Campus41.setting('教务','auto',false)");await ev("Campus41.setting('学习通','auto',false)");
 await ev('window.YdxAndroid={campus41:msg=>{window.op=JSON.parse(msg)}}');
 for(const k of Object.keys(routes)){
   await ev(`Campus41.enter('${k}')`);await pause();
   await ev(`void Campus41.launch('${k}')`);
   assert.equal(await ev('op.kind'),k);
   await ev(`Campus41.receive('stale','bad')`);
   await p.evaluate(x=>Campus41.receive(op.id,JSON.stringify(x)),samples[k]);
   await ready("!!document.querySelector('.cpPreview')");
   if(k==='schedule')await shot('schedule-preview');
   await tap('#overlay button.primary');await ready("!!$('agenda42')&&!document.querySelector('.cpPreview')");
   if(k==='schedule'){
     await p.selectOption('select[aria-label=教学周]','9');
     assert.equal(await p.locator('.tile43').count(),1);
     await p.locator('.pickWeek43 button').getByText('日',{exact:true}).tap();
     await tap('.days42 button:first-child');assert.equal(await p.locator('.lesson42').count(),0);
     await tap('.days42 button:nth-child(2)');assert.equal(await p.locator('.lesson42').count(),1);
   }
   if(k==='grade')assert((await p.locator('.cpStats').innerText()).includes('84.00'));
   if(k==='course')await tap('.scopes43 button:last-child');
   if(k==='work'){await tap('.chips42 button:nth-child(2)');assert.equal(await p.locator('#cpList41 .task42').count(),1);await tap('.chips42 button:first-child')}
   if(k==='cxexam')await ev('Display41.choose("dark")');
   await ev('toast(``)');await shot('campus-'+k);
 }
 assert(!await ev('JSON.stringify(state).includes("受体与药物")'));
 await p.reload();await boot();await tab('教务');await ev(`Campus41.enter('exam')`);assert.equal(await p.locator('.exam42 b').innerText(),'药理学');
 await ev("Campus41.enter('grade');Campus41.paste('grade')");
 await p.fill('#cpRaw41','作业 未完成');await tap('#overlay .primary');assert(await p.locator('#cpError41').innerText());
 await p.fill('#cpRaw41','科目\t学分\t总评成绩\n数字测试\t1\t88\n数字测试\t1\t88\n非法\t1\t101');await tap('#overlay .primary');
 assert.equal(await p.locator('.cpPreview article').count(),1);await ev('dismiss()');assert.equal(await p.locator('#cpList41 .line42').count(),3);
 await ev("Campus41.paste('grade')");await p.fill('#cpRaw41','生物化学 82 3 3.0\n病理学 90 4 4\n生理学 75 2 2.5');
 await tap('#overlay .primary');await tap('#overlay .primary');await ready("document.querySelector('#cpList41').innerText.includes('生物化学')");
 await ev('toast(``)');await shot('grades-dark');await ev(`Campus41.remove('教务','grade')`);await p.reload();await boot();
 await tab('教务');await ev(`Campus41.enter('grade')`);assert.equal(await p.locator('#cpList41 .line42').count(),0);
 await tab('学习通');await ev(`Campus41.enter('course')`);await tap('.scopes43 button:last-child');assert.equal(await p.locator('.progress42 b').innerText(),'病理学');
 await ev("Campus41.enter('work')");await p.fill('#cpSearch41','炎症');assert.equal(await p.locator('#cpList41 .line42').count(),1);
 await ev("Campus41.remove('学习通','work')");await ev("Campus41.enter('course')");assert.equal(await p.locator('#cpList41 .progress42').count(),1);
 assert.equal(requests.length,0);
 console.log('PASS preview, paste, weighted scores, duplicates, search, reboot, isolation and single/category clear');
 await ev("Display41.choose('mist');demo();start('练习',0,Q);session.res[0].order=[2,1,0];session.rows[0].note='PRIVATE';quiz(true)");
 await shot('practice');await tap('.ask41');await shot('question');
 const draft=await p.inputValue('#ask41');assert(draft.includes('A. 气管')&&draft.includes('C. 心脏')&&!draft.includes('PRIVATE')&&!draft.includes('推动血液'));
 assert.equal(requests.length,0);await ev('dismiss()');await tap('.ask41');assert.equal(await p.inputValue('#ask41'),draft);
 await p.fill('#chatKey41','test-only');await tap('#chatBox41 .chsend41');await ready("!!document.querySelector('.chmsg41.assistant')");
 assert.equal(requests[0].messages.at(-1).content,draft);
 assert.equal(await p.locator('#thread41 img').count(),0);
 await p.fill('#ask41','继续解释');await tap('.chsend41');await ready("document.querySelectorAll('.assistant').length===2");
 assert.equal(requests[1].messages.length,4);
 await p.fill('#ask41','失败后保留');await tap('.chsend41');await ready("$('chInfo41').textContent.includes('429')");
 assert.equal(await p.inputValue('#ask41'),'失败后保留');await tap('.chsend41');await ready("document.querySelectorAll('.assistant').length===3");
 assert.equal(requests[3].messages.length,6);
 assert(!JSON.stringify(requests).includes('炎症'));assert(!JSON.stringify(requests).includes('PRIVATE'));
 await ev("dismiss();session.mode='整卷自测';quiz(true);Chat41.open(true)");assert.equal(await p.locator('.ask41,#chatBox41').count(),0);
 assert(!await ev('JSON.stringify(state).includes("示例回复")'));
 await ev("session.end=Date.now()+60000;session.mode='考试';Chat41.open(true)");
 assert.equal(await p.locator('#chatBox41').count(),0);
 await ev("page='结果';Chat41.reset();Chat41.open(true,0)");
 assert((await p.inputValue('#ask41')).includes('A. 气管'));
 await tap('#overlay .chModes41 button');assert((await p.inputValue('#ask41')).endsWith('暂时不要公布答案。'));
 await ev("dismiss();session.end=0;Campus41.enter('course');window.YdxAndroid={campus41:msg=>{window.op=JSON.parse(msg)}};Campus41.launch('course');Campus41.receive(op.id,JSON.stringify({records:Array.from({length:100},(_,i)=>['课程'+i,'示例教师'])}))");
 await tap('#overlay .primary');assert.equal(await p.locator('#cpList41 .progress42').count(),40);
 await tap('#cpList41 .more42');assert.equal(await p.locator('#cpList41 .progress42').count(),80);
 await p.fill('#cpSearch41','课程97');assert.equal(await p.locator('#cpList41 .progress42').count(),1);
 console.log('PASS weekdays, timed guard, question after hand-in and search beyond the first 40 records');
 console.log('PASS mock DeepSeek chat, delayed grading guard, shuffled labels, draft, retry, context, XSS isolation');
 assert.deepEqual(errors,[]);assert.deepEqual(leaks,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
