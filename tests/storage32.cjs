'use strict';
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const br=await chromium.launch({channel:'chrome'}),errors=[];
 try{
  const p=await br.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  await p.route(/^https?:/,r=>{errors.push('outbound');r.abort()});p.on('pageerror',e=>errors.push(e.message));
  const e=s=>p.evaluate(s),ok=async s=>assert(await e(s),s);
  await p.addInitScript(()=>{
    const put=IDBObjectStore.prototype.put;
    window.main32=0;window.seed32=0;
    IDBObjectStore.prototype.put=function(v,k){
      if(k==='main')window.main32++;
      if(k==='ydx-delta-30:start'){
        window.seed32++;
        if(window.fail32==='sync'){delete window.fail32;throw new Error('synthetic write failure')}
        if(window.fail32==='abort'){
          delete window.fail32;const tx=this.transaction;
          const commit=tx.commit;tx.commit=()=>{tx.abort();tx.commit=commit};
        }
      }
      return put.apply(this,arguments);
    };
  });
  p.setDefaultTimeout(9000);
  const ready=async()=>{await p.waitForFunction('db&&document.querySelector("main.edition")');await e('Opening.close()')};
  const reload=async()=>{await p.reload();await ready()};
  const url=pathToFileURL(path.resolve(process.env.APP||'index.html')).href;
  await p.goto(url);await ready();
  const reset=async()=>{
    await e(`(async()=>{
      if(page==='练习')render('首页');
      demo();
      b.rows=Array.from({length:350},(_,i)=>C.make({n:i+1,stem:'编号 '+(i+1),section:'分区'+(i%2),kind:'single',opts:['甲','乙','丙','丁'],ans:'A',exp:'演示'}));
      state.log=[];state.examOptions={practice:false};render('首页');
      await new Promise((r,f)=>{const t=save();t.oncomplete=r;t.onabort=f});main32=seed32=0;
    })()`)
  };
  await reset();
  await e("start()");await ok("seed32===1&&main32===0");
  await ok(`Q.every((q,i)=>{let v=0;const s=[q.kind,q.stem,...q.opts,q.ans,valid(q)].join('\\u001e');for(let k=0;k<s.length;k++)v=Math.imul(v,31)+s.charCodeAt(k)|0;return v===b.draft30.keys[i]})`);
  await reload();await ok("b.draft30.idx===0&&b.draft30.ids.length===350&&!b.draft30.res[0].done");
  await e("Practice30.resume(true);pick('B');submit();jump(14);pick('A');session.res[14].excluded='D';Practice30.change();render('首页')");
  await ok('main32===0&&state.log.length===1&&Q[0].r&&!Q[0].r.ok');
  await reload();await e('Practice30.resume(true)');
  await ok("idx===14&&session.res[14].v==='A'&&session.res[14].excluded==='D'&&session.res[0].done&&state.log.length===1&&b.round[Q[0].id].v==='B'");
  await e("render('首页')");
  // The snapshot must be built from the previous persisted state, including
  // queued deltas. Never import a change made after the snapshot request.
  await e(`(async()=>{
    await new Promise(r=>{const tx=db.transaction('data','readwrite');tx.objectStore('data').delete('ydx-snapshot-30');tx.oncomplete=r});
  })()`);
  await reload();
  await e("b.name='新名称';save()");
  await p.waitForFunction("Shelf.get('ydx-snapshot-30').then(x=>!!x?.study)");
  await ok(`Shelf.get('ydx-snapshot-30').then(x=>{const s=x.study,z=s.banks[s.i];return z.name!=='新名称'&&s.log.length===1&&z.draft30.idx===14&&z.draft30.res[14].v==='A'&&z.rows[0].r.ok===false})`);
  await ok("Shelf.get('ydx-delta-30:start').then(x=>!x)");
  await reload();await ok("b.name==='新名称'&&b.draft30.idx===14&&state.log.length===1");
  console.log('PASS compact startup, immediate reload, partial answers, exclusions, grade and cursor survive multiple cold opens, first daily snapshot includes journal, full write clears journal');
  for(const type of ['sync','abort']){
    await reset();
    await e(`window.fail32='${type}';start();pick('C');jump(1);pick('A')`);
    await p.waitForFunction("main32>=1");await ok('seed32===1');
    await reload();await e('Practice30.resume(true)');
    await ok("idx===1&&session.res[0].v==='C'&&session.res[1].v==='A'&&state.log.length===0");
    console.log('PASS forced '+type+' failure on compact start, fallback with immediate user input and reload');
  }
  await reset();await e("state.examOptions.practice=true;start();pick('C')");
  await ok("seed32===0&&main32===1&&session.res[0].order.length===4");
  const order=await e("session.res[0].order");await reload();await e('Practice30.resume(true)');
  assert.deepEqual(await e('session.res[0].order'),order);
  await reset();await e("start();pick('C');render('首页');start('随机');pick('B');render('首页')");
  await ok("seed32===1&&main32===1&&Sessions31.size()===2");
  await reload();await ok("b.draft30.mode==='随机'&&b.draft30.res[0].v==='B'&&b.paused31[0].res[0].v==='C'");
  await ok(`(()=>{const s={banks:[{rows:[{id:'a'}]}],log:[],i:0};Practice30.replay(s,[{idx:0,token:'t'},{seed:{token:'t',ids:['other'],keys:[2],slot:0}}]);return !s.banks[0].draft30})()`);
  console.log('PASS shuffled order, suspended sibling and mismatched journal protection');
  await e(`(()=>{const when=d=>C.day(C.after(Date.now(),d));state.log=[{id:Q[0].id,ok:1,day:when(-7)},{id:Q[1].id,ok:false,day:when(-6)},{id:Q[1].id,ok:true,day:when(0)},{id:'other-bank',ok:true,day:when(0)}];render('我的')})()`);
  assert.deepEqual(await e("[...document.querySelectorAll('main [data-study-days] strong')].map(v=>v.innerText)"),['3','67%','2']);
  await ok("document.querySelector('main [data-study-days]').dataset.studyDays==='3'&&document.querySelector('main .profile strong').innerText==='3'&&document.querySelector('main .heat button:last-child').title.includes('2 次')");
  assert.deepEqual(await e("[...document.querySelectorAll('main section progress')].map(n=>n.value)"),[100,50]);
  console.log('PASS seven-day cutoff, across-bank denominator, active days, calendar, per-chapter totals');
  assert.deepEqual(errors,[]);
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
