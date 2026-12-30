'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs');
(async()=>{
 const br=await chromium.launch({channel:'chrome'});
 try{
  const p=await br.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const out='build/ai30';fs.mkdirSync(out,{recursive:true});
  const errors=[],calls=[];let failNext=false,hasUsage=true,allowPII=false;
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.on('dialog',d=>d.message().includes('输入中可能包含')&&!allowPII?d.dismiss():d.accept());
  await p.route(/^https?:/,async r=>{
    const req=r.request();if(req.url()!=='https://api.deepseek.com/chat/completions'){errors.push('unexpected URL');return r.abort()}
    const body=req.postDataJSON(),msg=body.messages.at(-1).content;
    calls.push({body,msg});
    if(failNext){failNext=false;return r.fulfill({status:429,json:{error:'Rate'}})}
    const data=JSON.parse(msg.split('\n').at(-1)),items=data.map((x,i)=>({
      id:x.id,answer:x.keyToCheck??['B','AC','A','B',''][i],uncertain:!x.keyToCheck&&i===4,conflict:false,
      explanation:'【判断依据】因为按甲、乙、丙的次序，乙位于第二位，所以应选 B。\n【题干分析】看清所问的条件。\n【选项辨析】选项A不符合条件。\n【记忆方法】先读问题。'
    }));
    return r.fulfill({json:{...(hasUsage?{usage:{prompt_tokens:300,completion_tokens:88,prompt_cache_hit_tokens:60}}:{}),choices:[{finish_reason:'stop',message:{content:JSON.stringify({items})}}]}});
  });
  p.setDefaultTimeout(6000);const e=c=>p.evaluate(c),ok=async c=>assert(await e(c),c);
  const snap=async n=>{await p.waitForTimeout(100);await p.screenshot({path:out+'/'+n+'.png'})};
  await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction("db&&document.querySelector('main.edition')");
  await e(`demo(); Q[0].note="private-name-xy";Q[0].stem='private-question-xyz';render('我的');Provider.open();$('token').value='mock-not-a-key-30'`);
  await e('Ai30.pilot()');await ok("$('aiPilot').innerText.includes('5 / 5')");await snap('sample');
  assert(calls.length===1&&!calls[0].msg.includes('private-'));
  await e(`$('am-day').value=0.01;$('am-run').value=0.03;$('am-explain').value='deepseek-v4-pro';configure()`);
  await p.waitForFunction("state.model==='deepseek-flash'&&page==='我的'");
  await e(`Q.splice(0,Q.length,...Array.from({length:12},(_,i)=>C.make({n:i+1,stem:'依据条件，选择第 '+(i+1)+' 题的答案',opts:['甲','乙','丙'],ans:'B',exp:'选择第二项。'})));for(const q of Q)q.origin='来源甲'; render('整理中心');Lab.selection(Q,'renew');Lab.preview();Lab.run()`);
  await p.waitForFunction('!Lab.running()');
  await ok("b.task.error.includes('预算')&&Q.every(q=>!q.audit)&&b.task.failed.length===3");
  assert.equal(calls.length,1);await snap('cap');
  await e("state.budget30.day=50;state.budget30.run=15;Lab.resume(true);Lab.run()");await p.waitForFunction("!Lab.running()");
  await ok("Object.keys(drafts).length===3&&b.task.pending.length===9&&b.task.done===3");
  assert.equal(calls[1].body.model,'deepseek-v4-pro');
  failNext=true;
  await e("Lab.resume();Lab.run()");await p.waitForFunction('!Lab.running()');
  await ok("b.task.failed.length===3&&b.task.done===3");
  await e("Lab.resume(true);Lab.run()");await p.waitForFunction('!Lab.running()');
  await e("Lab.resume();Lab.run()");await p.waitForFunction('!Lab.running()');
  await ok("b.task.done===12&&Object.keys(drafts).length===12&&state.log.length===0&&!JSON.stringify(state).includes('mock-not-a-key-30')");
  await snap('center');
  console.log('PASS 5 virtual questions, no private content, budget blocks before request, different model, 429 and exact retry with untouched queue, 12 drafts only');
  await e("Lab.compare()");await p.locator('.verifiedDraft').nth(0).check();
  await e("Lab.compare(8)");await p.locator('.verifiedDraft').nth(1).check();
  await ok("$('takeDrafts').innerText.includes('2')");await e('Lab.compare(0)');await ok("document.querySelector('.verifiedDraft').checked");
  await snap('compare');await e("Lab.take()");
  await ok("Q.filter(q=>q.verified).length===2&&Object.keys(drafts).length===10&&Q[0].answerSource==='来源甲'&&Q[0].explanationSource.includes('DeepSeek')&&Q[9].versions[0].answerSource==='来源甲'");
  await ok("YdxBackup.parse(backupText()).banks.at(-1).rows[0].answerSource==='来源甲'");
  await e("start('目标',0,[Q[0]]);pick('B');submit()");await p.getByRole('button',{name:'深入',exact:true}).click();await snap('detail');
  await ok("document.querySelector('.ai30-pane:not([hidden])').innerText.includes('选项辨析')");
  await p.getByRole('button',{name:'速览',exact:true}).click();await ok("!document.querySelector('.ai30-pane:not([hidden])').innerText.includes('选项辨析')");
  await e("render('整理中心');Q[0].note='接着学习';Ai30.undo()");
  await ok("Q.every(q=>q.exp==='选择第二项。')&&Q[0].note==='接着学习'&&state.log.length===1&&!Object.keys(drafts).length");
  console.log('PASS cross-page checkboxes, split provenance, backup projection, no extra call for explanation depth, whole task rollback retains notes and study log');
  await e("AiMeter.report()");await snap('usage');await ok("$('overlay').innerText.includes('输入 token')&&$('overlay').innerText.includes('次返回用量')");
  const before=calls.length;
  await e("dismiss();Q[0].stem='姓名：虚构甲，联系电话 13800000000';Lab.selection([Q[0]],'renew');Lab.preview();Lab.run()");
  await p.waitForFunction("!Lab.running()");assert.equal(calls.length,before);await ok("b.task.error.includes('已取消')");
  await e("Q[0].stem='不上传 sk-1234567890abcdef';Lab.resume(true);Lab.run()");await p.waitForFunction("!Lab.running()");
  assert.equal(calls.length,before);await ok("b.task.error.includes('密钥')");
  hasUsage=false;await e("Q[0].stem='正常题目';Lab.resume(true);Lab.run()");await p.waitForFunction("!Lab.running()");
  await e("AiMeter.report()");await ok("$('overlay').innerText.includes('未返回用量')");
  console.log('PASS personal data cancellation, secret block, missing usage stays unknown');
  await e(`dismiss();const testCanvas=document.createElement('canvas');testCanvas.width=240;testCanvas.height=170;window.ctx30=testCanvas.getContext('2d');ctx30.fillStyle='white';ctx30.fillRect(0,0,240,170);ctx30.fillStyle='red';ctx30.fillRect(80,70,45,20);window.dirty30=testCanvas.toDataURL();window.pendingRedaction=Privacy30.edit(window.dirty30,1,1)`.replace('window.pendingRedaction=Privacy30.edit(window.dirty30,1,1)','window.pendingRedaction=Privacy30.edit(window.dirty30,1,1);true'));
  const draw=async(x,y,u,v)=>{const b=await p.locator('dialog canvas').boundingBox();await p.mouse.move(b.x+b.width*x,b.y+b.height*y);await p.mouse.down();await p.mouse.move(b.x+b.width*u,b.y+b.height*v);await p.mouse.up()};
  await draw(.23,.31,.72,.74);await p.locator('[data-bind=crop]').click();await draw(.08,.08,.96,.97);
  await snap('redaction');await p.locator('#redact30done').click();
  await ok(`(async()=>{const img=new Image();img.src=await pendingRedaction;await img.decode();ctx30.drawImage(img,0,0);return img.width<240&&ctx30.getImageData(82,70,1,1).data[0]<30&&img.src!==dirty30})()`);
  console.log('PASS image crop and pixel verification of irreversible redaction on outgoing copy; originals untouched, no live service');
  assert.deepEqual(errors,[]);
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
