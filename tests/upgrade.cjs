
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
  const old=process.argv[2];if(!old||!fs.existsSync(old))throw Error('请传入 1.0、2.0、2.1 、2.2 、2.3 、2.4 或 3.0 离线版 HTML 路径');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ydx-upgrade-')),file=path.join(dir,'index.html');
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const p=await browser.newPage({reducedMotion:'reduce'}),errors=[],requests=[];
    p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>{requests.push(r.request().url());return r.abort()});
    const ev=s=>p.evaluate(s);
    fs.copyFileSync(old,file);
    await p.goto(pathToFileURL(file).href);
    await p.waitForFunction('db && document.querySelector(".start-screen")');
    const original=await ev(`(async()=>{
      demo();Q[0].note='测试用私有笔记';Q[0].star=true;b.goal=5;
      start();pick('B');submit();render('首页');
      const json=backupText();start('考试');pick('A');jump(1);pick('A');pick('C');
      await new Promise((ok,no)=>{const tx=save();tx.oncomplete=ok;tx.onabort=no});
      return {id:Q[0].id,end:session.end,json}
    })()`);
    const version=JSON.parse(original.json).version;assert(['1.0','2.0'].includes(version));
    fs.copyFileSync(path.resolve(__dirname,'../index.html'),file);
    await p.reload();await p.waitForFunction('db&&page==="练习"&&typeof Space==="object"');
    assert.equal(await ev('!!document.getElementById("opening")'),false,'exam must resume without an intro');
    assert.deepEqual(await ev(`[Q[0].id,Q.length,b.goal,Q[0].note,Q[0].star,state.log.length,session.end,idx,session.res[1].v]`),[original.id,6,5,'测试用私有笔记',true,1,original.end,1,'AC']);
    await ev('finish();render("首页")');assert.equal(await ev('state.log.length'),4);
    const v1=await p.evaluate(x=>{const a=Migration.read(x);return [a.banks[0].rows[0].note,a.log.length,a.log[0].id===a.banks[0].rows[0].id]},original.json);
    assert.deepEqual(v1,['测试用私有笔记',1,true]);
    console.log('PASS '+path.basename(old)+' (backup schema '+version+') → 3.4 using a temporary copy in an isolated profile. Retained all six questions, favorite, note, goal, activity and active exam answers. Also restored previous JSON.');
    await ev(`b.docs=[{name:"甲",tags:"测试",text:"文本",id:"doc01",type:"课件",at:1}];Q[0].links=["doc01"];b.smart=["未做题"];
      b.flash=[{front:"front",back:"back",id:"flash01",qid:Q[0].id,at:1,kind:"正反面"}];
      Deck.open();Deck.review();Deck.show(true);Deck.grade(3);dismiss()`);
    const round=await ev(`(()=>{const s=backupText(),c=YdxBackup.parse(s),m=Transfer.combine({banks:[],log:[]},c),n=Transfer.combine(m,YdxBackup.parse(s)),k=n.banks[0];return [n.banks.length,n.log.length,k.docs.length,k.flash.length,k.smart.length,k.flash[0].qid===k.rows[0].id,k.rows[0].links[0]===k.docs[0].id,k.flash[0].card.reps]})()`);
    assert.deepEqual(round,[1,4,1,1,1,true,true,1]);
    console.log('PASS backup import and repeat merge with flashcard schedule, references, smart folder, records and document links.');
    const extra=await ev(`(async()=>{
      b.rows=[C.make({n:1,stem:"问题",ans:"第一点；第二点",kind:"short",exp:"说明"})];render("首页");start();session.res[0].v="第一点";submit();document.querySelector(".point").click();submit(false);
      const points=state.log.at(-1).points;
      const material="共享记录文字。".repeat(260);
      b.rows=["问题一？","问题二？"].map((stem,i)=>C.make({n:i+1,stem,material,ans:'A',opts:['左','右']}));
      render("首页");start();document.querySelector(".v-source").scrollTop=182;jump(1);const pos=document.querySelector(".v-source").scrollTop;
      render("首页");state.reading={theme:'dark'};Flow.style();Space.style();$("vp-compact").checked=true;$("vp-still").checked=true;Space.apply();
      return [points,pos,document.querySelectorAll('nav button').length,Space.motion(),document.documentElement.dataset.tone];
    })()`);
    assert.deepEqual(extra,['1/2',182,5,false,'dark']);
    assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
    console.log('PASS short-answer scoring checklist, shared material scroll anchor, five-tab option, reduced motion and dark mode. No outbound requests.');
  }finally{await browser.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(err=>{console.error(err);process.exitCode=1});

