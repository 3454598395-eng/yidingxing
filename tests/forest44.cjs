'use strict';
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
 const ev=x=>p.evaluate(x),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.route(/^https?:/,r=>{errors.push('network');return r.abort()});p.setDefaultTimeout(6000);
 const boot=async()=>{await p.waitForFunction("db&&document.querySelector('.forests44')");await ev("Opening.close()")};
 const tap=async s=>{await p.locator(s).first().tap();await p.waitForTimeout(120)};
 const stats=()=>ev("ForestModel44.stats(state).counts");
 const shot=async name=>{await p.waitForTimeout(330);await p.screenshot({path:path.join(process.env.OUT||'build','real-'+name+'.png')})};
 await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);await boot();
 await tap('nav [aria-label=教务]');assert.equal(await ev('page'),'教务');
 await tap('nav [aria-label=学习通]');assert.equal(await ev('page'),'学习通');
 assert.equal(await ev('appBack()'),true);assert.equal(await ev("page"),'首页');assert.equal(await ev("appBack()"),false);
 await tap('.g-home');assert(await p.locator('#g35').count());await tap('#overlay header button');
 await tap('.f44-home');assert(await p.locator('.f44-scene.empty').count());await tap('#overlay header button');
 await tap('button:has-text("试用示例题库")');await tap('.hero button:has-text("开始练习")');
 await tap('main button[aria-label=收藏]');await tap('main .opt');assert.deepEqual(await stats(),[0,0,0,1]);
 await tap('main button:has-text("提交答案")');assert.deepEqual(await stats(),[1,0,0,1]);
 await ev("submit();submit();jump(1);pick(Q[1].ans==='A'?'B':'A');submit()");
 assert.deepEqual(await stats(),[1,1,0,1]);await ev('finish()');
 await shot('result');await tap('.f44-result');await shot('forest');
 await tap('.f44-ledger button:nth-child(2)');await require('./tree48.cjs')(p,1);await tap('.f44-go button');
 assert(await ev("session.rows[0]===Q[1]"));await ev("pick(session.rows[0].ans);submit();finish()");
 assert.deepEqual(await stats(),[2,1,0,1]);
 assert.equal(await ev("ForestModel44.stats(state).groups[1][0].level"),1);
 await ev("render('首页')");await p.reload();await boot();assert.deepEqual(await stats(),[2,1,0,1]);
 console.log('PASS root/back, timer independent, actual submit, no duplicate, wrong, favorite, replay, correction and cold reload');
 await ev("start('单题',0,[Q[0]]);toggleStar();pick(Q[0].ans);submit();finish()");
 assert.deepEqual(await stats(),[2,1,0,0]);
 await ev("render('首页');Modes34.setup(true);$('play34').requestSubmit();pick(session.rows[0].ans);jump(1)");
 assert.equal(await ev("state.log.length"),4);assert.deepEqual(await stats(),[2,1,0,0]);await ev("finish()");
 assert.equal(await ev("state.log.length"),5);assert.equal(await ev("session.res.filter(r=>r.omitted40).length"),3);
 assert.deepEqual(await stats(),[2,1,0,0]);await tap('.f44-result');await tap('#overlay header button');
 assert.equal(await ev("page==='结果'&&!!$('paper34')"),true);
 console.log('PASS unfavorite, repeated correct, end-only grading, omitted rows excluded, results kept on close');
 const proof=await ev(`(()=>{
   const F=ForestModel44,now=+new Date(2026,11,28,1); // Monday
   const q=(id,kind,other={})=>({id,kind,...other});
   const rows=[q(1,'single'),q(2,'multi',{mastered:true}),q(3,'tf'),q(4,'blank'),q(5,'short',{star:true})];
   const log=[],add=(id,ok,days,t)=>log.push({id,day:C.day(now-days*86400000),at:now-days*86400000,ok,elapsed:t});
   add(1,true,1,320000);add(2,false,1,20000);add(2,true,0,250000); add(1,true,0,10000);
   add(3,true,0,-9);add(4,true,0,NaN);add(5,null,0,300000);add(77,true,0,600000);
   const data={banks:[{rows}],log};const s=F.stats(data,0,now),w=F.stats(data,1,now),d=F.stats(data,2,now);
   const res={counts:s.counts,elapsed:s.elapsed,strong:s.strong,recovered:s.recovered,kinds:s.groups[0].map(t=>t.kind).sort(),week:w.counts,today:d.counts};
   const all=new Set();
   for(let r=0;r<=120;r++){
     for(let i=-r;i<=r;i++)for(const [x,y] of [[i,r],[i,-r],[r,i],[-r,i]]){
       const n=Island48.address(x,y);
       if(n<0||n>=Math.max(25,(r*2+1)**2)||!Number.isInteger(n))throw Error('invalid slot '+n);
       all.add(n);
     }
     if(all.size!==(r*2+1)**2)throw Error('duplicate cell in ring '+r);
   }
   for(const stats of [s,d,w]){
     const planted=new Set();
     for(let i=0;i<stats.total;i++){
       const a=stats.plot(i);
       if(!stats.groups[a.f][a.index])throw Error('missing source');
       planted.add(a.f+':'+a.no);
     }
     if(planted.size!==stats.total||stats.plot(stats.total))throw Error('missing tree');
   }
   const startTime=performance.now();
   const many=Array.from({length:10000},(_,i)=>q('q'+i,'multi'));
   const large=F.stats({banks:[{rows:many}],log:Array.from({length:100000},(_,i)=>({id:'q'+(i%10000),day:'2026-12-21',ok:true,elapsed:15000}))});
   res.cost=Math.round(performance.now()-startTime);res.large=large.counts;
   return res;
 })()`);
 assert.deepEqual(proof.counts,[4,1,1,1]);assert.equal(proof.elapsed,600000);assert.equal(proof.strong,2);assert.equal(proof.recovered,1);
 assert.deepEqual(proof.kinds,[0,1,4,5]);assert.deepEqual(proof.week,[4,0,0,0]);assert.deepEqual(proof.today,proof.week);
 assert.deepEqual(proof.large,[10000,0,2500,0]);console.log('PASS midnight and Monday, time blocks, invalid and deleted rows, mastery, 58,081 stable cells, 10k questions / 100k synthetic entries incl. fixture generation, ms',proof.cost);
 await ev("render('首页');window.savedQuestion44=Q[0];start('草稿测试',0,[Q[0]]);pick('B');render('首页')");
 await tap('.f44-home');await tap('.f44-ledger button');await tap('.f44-row button');await tap('.f44-go button');
 await ev('pick(session.rows[0].ans);submit();finish();render("首页");Practice30.resume()');
 assert(await ev("session.mode==='草稿测试'&&session.res[0].v==='B'&&session.rows[0]===savedQuestion44"));
 console.log('PASS draft survives forest retry');assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

