'use strict';
// All HTTP traffic is intercepted. Optional PDF and REF are local acceptance files only.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const out=path.resolve('build/v21'),pdf=process.env.PDF;
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,reducedMotion:'reduce'});
 const errors=[],requests=[];
 const e=code=>p.evaluate(code),wait=code=>p.waitForFunction(code),el=sel=>p.locator(sel),fill=(s,t)=>el(s).fill(t);
 const click=t=>p.getByRole('button',{name:t,exact:true}).first().click(),check=async code=>assert(await e(code),code);
 const snap=async name=>{await e("if($('msg'))$('msg').textContent=''");await p.waitForTimeout(180);await p.screenshot({path:path.join(out,name+'.png'),animations:'disabled'})};
 p.setDefaultTimeout(5500);
 p.on('dialog',d=>d.accept());
 p.on('pageerror',x=>{errors.push(x.message);console.error(x.message)});
 let authFail=false;
 await p.route(/^https?:/,async route=>{
   const r=route.request(),method=r.method(),url=r.url(),body=r.postDataJSON();
   requests.push({url,method,body,auth:r.headers().authorization});
   if(url==='https://api.deepseek.com/models')return route.fulfill({status:authFail?401:200,json:{data:[{id:'deepseek-flash'}]}});
   if(url!=='https://api.deepseek.com/chat/completions')return route.abort();
   const input=JSON.parse(body.messages.at(-1).content.split('\n').pop());
   const items=Array.isArray(input)?input.map(x=>({id:x.id,answer:x.keyToCheck,explanation:'因为这是一条接口回归样例，所以只用于验证草稿写入与采纳。',uncertain:false})):
     [...input.text.matchAll(/^(\d+)\. (问题\d+)/gm)].map(m=>({n:m[1],stem:m[2],opts:['甲','乙'],kind:'single',ans:'B',exp:'',uncertain:false}));
   return route.fulfill({json:{choices:[{finish_reason:'stop',message:{content:JSON.stringify({items})}}]}});
 });
 const upload=async files=>{
   await click('导入资料');await p.setInputFiles('#sFiles',files);await el('#sSave').click();
   await wait("!$('sSave')||$('sSave').textContent==='完成'");
   if(await el('#sSave').count())throw Error(await el('#sError').innerText());
 };
 const file=(name,s)=>({name,mimeType:'text/plain',buffer:Buffer.from(s)});
 const meta=()=>p.evaluate(()=>new Promise(ok=>{const r=db.transaction('data').objectStore('data').get('materials-v1');r.onsuccess=()=>ok(r.result)}));
 try{
   await p.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);
   await wait("db && document.querySelector('.start-screen')");
   await snap('welcome');await click('资料');await wait("$('sTabs')?.children.length");
   await snap('empty');
   await click('新建分区');await fill('#sName','课本');await click('创建');await wait("$('sError')?.textContent.includes('已存在')");
   await fill('#sName','课堂课件');await click('创建');await wait("!$('sName')");
   await upload(path.join(__dirname,'fixture20.pptx'));
   await el('.s-open').first().click();await el('.reading-text').first().waitFor();await click('返回资料');
   await wait("document.querySelector('.s-open')");const sec=(await meta()).sections[0].id;
   await e("Shelf.edit('"+sec+"');Shelf.removeSection('"+sec+"')");
   await check("$('sError').textContent.includes('还有文件')");await e("dismiss()");
   await upload(['sample21.epub','sample21.docx'].map(x=>path.join(__dirname,x)));
   await el('.s-open').filter({hasText:'DOCX'}).click();await wait("document.querySelector('.reading-text')?.innerText.includes('课堂随记')");
   await click('返回资料');await el('.s-open').filter({hasText:'EPUB'}).click();await wait("document.querySelector('.reading-text')?.innerText.includes('第一章')");
   await p.locator('.reading-text[data-index=\"1\"]').scrollIntoViewIfNeeded();await wait("document.querySelectorAll('.reading-text')[1]?.innerText.includes('第二章')");await click('返回资料');
   console.log('PASS DOCX 段落与 EPUB 章节顺序');
   await click('新建分区');await fill('#sName','复习笔记');await click('创建');await wait("!$('sName')");
   await upload([file('药理学课堂笔记.md','第一节 范例记录。\n内容仅供软件测试。\n'.repeat(130)+'最后一段用于检索'),file('学习清单.txt','核对本周的练习')]);
   await el('.document-list article').filter({hasText:'学习清单'}).locator('.round').click();
   await fill('#sRename','本周重点');await el('#sMove').selectOption(sec);await el('#sStar').check();await click('保存更改');
   await wait("document.querySelector('.s-open b')?.textContent.includes('★ 本周重点')");
   await snap('folders');
   await fill('#sSearch','药理学课堂');await el('.s-open').click();await click('搜索正文');
   await fill('#sKeyword','最后一段');await click('查找');await el('#sHits button').first().click();
   await wait("+$('sPos').value>1");await click('阅读选项');await click('添加书签');await p.getByText('移除本页书签',{exact:true}).waitFor();
   await e('dismiss();Shelf.close()');const doc=(await meta()).docs.find(x=>x.ext==='md');assert.deepEqual(doc.marks,[doc.pos]);assert(doc.pos);
   await p.reload();await wait('db && document.querySelector("nav button")');await click('资料');
   await wait("$('sTabs')?.children.length===4");await click('课本');
   await upload([file('医学统计学.txt','方法与练习\n随堂课堂笔记内容'),file('临床医学导论.md','第一章\n学习材料示例'),file('病理生理学.txt','第一章\n课堂笔记')]);
   if(pdf)await upload(pdf);
   for(const [width,height] of [[320,610],[375,667],[430,932],[760,1024],[1280,825]]){
     await p.setViewportSize({width,height});await check('document.documentElement.scrollWidth <= innerWidth+1');
     await check("document.querySelectorAll('nav button').length===7 && document.querySelector('nav').getBoundingClientRect().bottom<=innerHeight+1");
   }
   await p.setViewportSize({width:390,height:844});await snap('shelf');await e("document.documentElement.dataset.tone='dark'");await snap('shelf-dark');
   await e("document.documentElement.dataset.tone='light'");
   if(pdf){
      await el('.book-grid .s-open').first().click();await el('#bookPage canvas').waitFor();
      await e("Shelf.turn(3)");await check("$('sPos').value==='4'");await snap('book');
      await click('返回资料');
   }
   assert.equal(requests.length,0);
   console.log('PASS 资料独立于题库 · 固定分区、重名拦截、非空保护、批量导入、改名、移动、置顶、正文检索、书签、重载、PPTX 与文本');
   if(pdf){
      await e("render('导入')");await p.setInputFiles('#file',pdf);
      await click('识别并预览');await p.waitForFunction("!!$('name')",null,{timeout:24000});
      await snap('preview');
      const rows=await e('pending.rows');assert.equal(rows.length,778);
      if(process.env.REF){
        const ref=JSON.parse(fs.readFileSync(process.env.REF,'utf8'));assert.equal(ref.length,rows.length);
        const norm=t=>t.normalize('NFKC').replace(/\s+/g,'');
        const mismatch={};
        for(const [i,q] of rows.entries()){
           const r=ref[i],x=q.booklet;
           for(const [k,a,b] of [['page',x.page,r.page],['number',x.n,r.n],['letter',x.letter,r.letter],['options',q.opts.join('|'),r.opts.join('|')],['answer',q.ans,r.hint||r.letter],['stem',q.stem.replace(/^〔.+?〕/,''),r.stem],['original',x.originalExplanation,r.exp]]){
              if(norm(String(a))!==norm(String(b)))(mismatch[k]??=[]).push(i+1);
           }
        }
        console.log('REF',JSON.stringify(mismatch).slice(0,380));fs.writeFileSync(path.join(out,'mismatch.json'),JSON.stringify(mismatch));
        assert.deepEqual(mismatch,{});
      }
      await click('确认入库');await click('保存名称');await wait('Q.length===778');
      const summary=await e('({total:Q.length,valid:Q.filter(valid).length,problem:Q.filter(q=>q.problem).length,weak:Q.filter(Quality.weak).length,short:Q.filter(q=>q.kind==="short").length,invalid:Q.filter(q=>C.invalid(q)).length,template:Q.filter(q=>q.booklet.template).length})');
      console.log('PDF',summary);assert.equal(summary.valid,766);assert.equal(summary.invalid,0);assert.equal(summary.short,740);
      await el('#sRecent button').waitFor();await snap('home');await e("document.documentElement.dataset.tone='dark'");await snap('home-dark');await e("document.documentElement.dataset.tone='light'");await el('#sRecent button').click();await el('#bookPage canvas').waitFor();await check("$('sPos').value==='4'");
      await click('返回资料');await el('.book-grid .round').first().click();await click('作为当前题库的参考资料');
      await fill('#rFrom','4');await fill('#rTo','6');await click('添加参考');await wait("b.references?.length===1");
      await check("b.references[0].pages.length===3&&b.references[0].offset===3");
      console.log('PDF source loc',await e('Lab.sources(Q[0]).map(x=>x.loc)'));
      await check("Lab.sources(Q[0]).some(x=>x.loc.includes('4'))");
      await e('start()');await snap('practice');await e("document.documentElement.dataset.tone='dark'");await snap('practice-dark');await e("document.documentElement.dataset.tone='light'");await el('.confidence-wrap summary').click();
      await click('模糊');await check("session.res[idx].belief===1 && !document.querySelector('.confidence-wrap').open");
      await el('.opt').nth(1).click();if(await e('!session.res[idx].done'))await el('.q-move .primary').click();
      await check('session.res[idx].ok');await e('jump(38)');await snap('short');
      await el('.q-move .primary').click();await check("$('overlay').innerText.includes(Q[38].ans)");
      await e("dismiss();render('整理中心')");await snap('center');
   }else{await e('render("首页")');await click('试用示例题库')}
   assert.equal(requests.length,0);await e("render('我的')");await p.getByRole('button',{name:/AI 服务/}).first().click();
   await check("$('dsModel').value==='deepseek-flash'");await snap('provider');await p.setViewportSize({width:320,height:635});await check('document.documentElement.scrollWidth<=321');await p.setViewportSize({width:390,height:844});
   await fill('#token','test-only');await el('#customTab').click();await check("!$('token').value");await el('#presetTab').click();await fill('#token','test-only');
   authFail=true;await el('#testModel').click();await wait("$('modelStatus').textContent.includes('401')");
   authFail=false;await el('#testModel').click();await wait("$('modelStatus').textContent.includes('连接成功')");
   assert.deepEqual(requests[0],{method:'GET',url:'https://api.deepseek.com/models',auth:'Bearer test-only',body:null});
   await click('保存设置');await wait("state.url==='https://api.deepseek.com/chat/completions'&&key==='test-only'");
   await check("!JSON.stringify(state).includes('test-only')");
   await check("(()=>{try{Provider.body({...Model.config(),model:'deepseek-v4-pro'},[{type:'image_url'}]);return false}catch{return true}})()");
   await check("(()=>{try{Provider.unpack({choices:[{finish_reason:'length',message:{content:'{}'}}]},Model.config(),'list');return false}catch{return true}})()");
   console.log('PASS DeepSeek 模拟 · 列表 GET 无题目、401 提示、清空跨地址密钥、截断拦截与模型能力');
   const batch=Array.from({length:17},(_,i)=>(i+1)+'. 问题'+(i+1)+'\nA. 甲 B. 乙\n答案：B\n').join('');
   await p.evaluate(t=>Repair.open(t),batch);await check("Repair.batches($('repairRaw').value).length===3");
   await e('Repair.run()');await check("!!$('repairName')");assert.equal(requests.length,5);
   assert(requests.slice(2).every(r=>r.body.response_format.type==='json_object'&&!r.body.messages[1].content.includes('返回 JSON 数组')));
   await e('dismiss()');
   await check("Repair.prepare([{stem:'问题1',n:'1',kind:'single',opts:['乙','甲'],ans:'A'}],'1. 问题1\\nA. 甲 B. 乙\\n答案：B')[0].problem");
   const result=await e(`(()=>{
     const q=C.make({stem:'选出数值',opts:['1','2'],ans:'B',exp:'正确答案为B。'});
     const data={keyToCheck:'B',sources:[{index:1,text:'材料原句提供判断条件',loc:'第 4 页'}]};
     const base={id:q.id,answer:'B',uncertain:false,explanation:'因为第二项满足题目给出的判断条件，所以应选 B。'};
     const a=(x,repeat=false)=>Lab.assess(q,[[{...base,...x},...(repeat?[base]:[])]],data);
     return [a({}).issue,a({explanation:'答案就是B。'}).issue,a({answer:'A'}).issue,a({uncertain:true}).issue,a({explanation:'因为小数换算为百分数，所以0.01=10%。'}).issue,
        a({quote:'无法匹配到的假引文',source:1}).issue,a({},true).issue,a({quote:'材料原句提供判断条件',source:1}).proposals[0].citation.loc];
   })()`);
   console.log('审核',result);assert(!result[0]&&result.slice(1,7).every(Boolean)&&result[7]==='第 4 页');
   if(pdf){
     await e("render('整理中心');Lab.setup('improve')");await snap('improve');
     await fill('#taskLimit','3');await e('Lab.preview()');await e('Lab.run()');await wait('!Lab.running()');
     await check('Object.keys(drafts).length===3');await check('Q.every(q=>!q.exp.includes("接口回归样例"))');
   }
   if(pdf){
     await e('Lab.compare()');await el('.verifiedDraft').first().check();await click('保存已选 · 1');await wait('!AIReview.busy()');
     await check('Q.filter(q=>q.exp.includes("接口回归样例")).length===1');
     await check('Q.filter(q=>q.exp.includes("接口回归样例")).every(q=>q.original.ans===q.ans&&q.versions[0].exp===q.original.exp&&q.booklet.originalExplanation)');
     await check('!backupText().includes("test-only")&&!backupText().includes("医学统计学.txt")&&!backupText().includes("materials-v1")');
     await p.reload();await wait('db && Q.length===778');
     await check('!key&&Object.keys(drafts).length===2&&Q.every(q=>q.booklet)&&b.references[0].offset===3');
     console.log('PASS 勾选一份采纳、保存原解析、保留其余草稿，重启后清空临时密钥。');
   }
   assert.equal(errors.length,0);console.log('PASS 分批重构、原卷一致性、引文回查、套话、数值矛盾、重复 id、模型草稿隔离。全部网络请求由测试拦截。');
 }catch(err){console.error(await e("document.body.innerText.slice(-360)"));await snap('failure');throw err}
 finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

