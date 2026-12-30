'use strict';
// A practice has an immutable order and a small mutable response for each
// question. Between full checkpoints we only persist the touched response
// and cursor. The full state and clearing of its deltas share one transaction.
const Practice30=(()=>{
 const prefix='ydx-delta-30:',range=()=>IDBKeyRange.bound(prefix,prefix+'\uffff');
 const {list,row,info,chips,tag}=Space;
 const real=q=>valid(q)&&q.kind!=='short'&&q.opts.length>0;
 let recent,frame=0,dirty=false,flushNow=false;
 // Feed fields directly, with exactly the same separators as the 3.1 join.
 // This cache key excludes layout, review schedule, notes and favorites.
 function append(v,text){
   const s=String(text??'');
   for(let i=0;i<s.length;i++)v=Math.imul(v,31)+s.charCodeAt(i)|0;
   return v;
 }
 function field(v,text){return append(Math.imul(v,31)+30|0,text)}
 function signature(q){
   let v=field(append(0,q.kind),q.stem);
   for(let i=0;i<q.opts.length;i++)v=field(v,q.opts[i]);
   return field(field(v,q.ans),valid(q));
 }
 const current=()=>b?.draft30?.ids?.length?b.draft30:null;
 function active(){
   if(!session||!session.token30)return null;
   const draft=session.end?state.exam:session.owner30?.draft30;
   return draft?.token===session.token30?draft:null;
 }
 function prepare(s,x,keys=null){
   s.owner30=b||state.banks[state.i];s.token30=x?.token||C.id();
   if(s.end){
     if(x)x.token=s.token30;
     return;
   }
   if(!s.owner30)return;
   s.owner30.draft30={token:s.token30,ids:s.rows.map(q=>q.id),keys:keys||s.rows.map(signature),mode:s.mode,idx,
     res:s.res,options:s.options,at:Date.now(),team:s.team};
 }
 // A fresh, ordered round starts with identical blank responses. Keep the
 // question identities and signatures, never the bank/attachments/log, in a
 // small transaction before accepting any response deltas. The same prefix
 // is retired atomically by a full checkpoint or a backup restore.
 function seedRound(){
   const d=current(),bank=b;
   const seed={token:d.token,slot:state.i,ids:d.ids,keys:d.keys,at:d.at,options:d.options};
   let tx;
   try{
     Backup30.protect();
     try{tx=db.transaction('data','readwrite',{durability:'strict'})}
     catch{tx=db.transaction('data','readwrite')}
     const store=tx.objectStore('data');
     store.delete(range());
     StudyCopy47.watch(tx);
     store.put({seed},prefix+'start');
     store.put({token:d.token,idx:d.idx,at:d.at,pos:bank.pos,cleared:true},prefix+'cursor');
     dirty=true;
     tx.onabort=()=>{
       flushNow=true;
       // A later answer may already be queued. A new full write includes it.
       if(bank.draft30?.token===d.token&&state.banks[seed.slot]===bank)save();
     };
     tx.commit?.();
   }catch{
     if(tx){tx.onabort=null;try{tx.abort()}catch{}}
     flushNow=true;save();
   }
 }
 function begin(replacing=false){
   if(!session||session.end)return;
   const simple=db&&!dirty&&!flushNow&&!replacing&&!session.mode&&!session.team&&!state.exam&&
     !b.draft30&&!b.paused31?.length&&!b.round&&!b.pos&&!session.options.practice&&
     session.rows.length===Q.length&&Q.length>=128&&Q.every((q,i)=>q===session.rows[i]);
   Sessions31.park(replacing,session.mode==='做题森林');prepare(session);
   if(simple)seedRound();else save();
   preload();
 }
 function clean(){if(active()&&!session.end)Sessions31.pop(session.owner30)}
 function capture(){
   if(!recent||(!recent.pane?.isConnected&&!recent.reader?.isConnected))return;
   if(recent.pane){
     const pane=recent.pane;
     CasePlace46.record(pane,recent.r);
   }
   if(recent.reader)recent.r.readerTop=recent.reader.scrollTop;
 }
 // A single user action can pick, grade and move the cursor synchronously.
 // Reuse one transaction for that turn; all puts still clone their values
 // immediately. Explicitly end the batch before a full write or a read.
 let burst=null;
 function flushBatch(){
   const active=burst;burst=null;
   if(!active)return;
   try{active.tx.commit?.()}catch{} // May already have auto-committed.
 }
 function batch(token){
   if(burst?.token===token)return burst.store;
   flushBatch();
   let tx;
   try{tx=db.transaction('data','readwrite',{durability:'strict'})}
   catch{tx=db.transaction('data','readwrite')}
   StudyCopy47.watch(tx);
   const entry=burst={token,tx,store:tx.objectStore('data')};
   tx.onabort=()=>{flushNow=true;if(!document.hidden)toast('未能保存答题进度，请尽快备份')};
   queueMicrotask(()=>{if(burst===entry)flushBatch()});
   return entry.store;
 }
 function persisted(tx){
   flushBatch();
   // Full writes include the latest unsubmitted text, exclusions and progress.
   // The journal is exclusively local and never sent with a shared question set.
   if(dirty||flushNow){
     tx.objectStore('data').delete(range());dirty=false;flushNow=false;
     tx.addEventListener('abort',()=>{flushNow=true},{once:true});
   }
 }
 function delta(at=idx,patch=null){
   const x=active(),r=session?.res?.[at];if(!x||!r)return;
   x.idx=idx;
   if(session.end){
     x.stats??=[];x.answers[at]=r.v;x.stats[at]=stat(r);
   }else{x.at=Date.now();x.res[at]=r}
   if(!db)return;
   try{
     const st=batch(x.token);
     if(patch){
       const {id,grade,details}=patch;
       // Marks and notes can change after a grade. Updating one must never
       // discard the other, even across two process restarts.
       st.put({token:x.token,id,details},prefix+'item:'+id);
       if(grade)st.put({token:x.token,grade},prefix+'log:'+grade.index);
     }
     st.put({token:x.token,at,r},prefix+at);
     st.put({token:x.token,idx,pos:session.owner30?.pos,cleared:!session.owner30?.round,at:Date.now()},prefix+'cursor');
     dirty=true;return st.transaction;
   }catch{flushBatch();flushNow=true;return save()}
 }
 function item(graded=false){
   const q=session?.rows?.[idx],x=active();
   if(!q||!x||session.end)return save();
   const {r,mastered,belief,note,star}=q;
   const record=graded&&session.res[idx].ok!=null?state.log.at(-1):null;
   if(record&&record.id!==q.id)return save();
   const grade=record?{index:state.log.length-1,record}:null;
   const details={r,mastered,belief,note,star,starAt48:q.starAt48,round:!x.mode?b.round?.[q.id]:undefined};
   const tx=delta(idx,{id:q.id,details,grade});
   if(graded)Native.widget();
   return tx;
 }
 function change(at=idx){
   if(!session||page!=='练习'||!active())return;
   delta(at);
 }
 function stat(r){
   const {first,prev,changes,elapsed,belief,excluded,caseTop,caseEnd30,casePos46,readerTop,split,trail,revealed,review40}=r;
   return {first,prev,changes,elapsed,belief,excluded,caseTop,caseEnd30,casePos46,readerTop,split,trail,revealed,review40};
 }
 // Load both halves of a checkpoint in a single readonly transaction.
 // The automatic snapshot needs exactly the same replay as a cold launch.
 function journal(store){flushBatch();return store.getAll(range())}
 function hydrate(entries){
   if(!entries.length)return;
   flushNow=true;
   replay(state,entries);
 }
 function replay(state,entries){
   const cursor=entries.find(x=>x.idx!=null);
   if(!cursor)return;
   const seed=entries.find(x=>x.seed?.token===cursor.token)?.seed;
   if(seed){
     const owner=state.banks[seed.slot];
     if(!owner||owner.draft30||owner.paused31?.length||state.exam||
       owner.rows.length!==seed.ids?.length||seed.keys?.length!==owner.rows.length||
       !owner.rows[cursor.idx]||!owner.rows.every((q,i)=>seed.ids[i]===q.id&&Number.isInteger(seed.keys[i])))return;
     owner.draft30={token:seed.token,ids:seed.ids,keys:seed.keys,idx:cursor.idx,at:seed.at,mode:'',
       options:seed.options,res:owner.rows.map(()=>({v:'',order:null}))};
   }
   const bank=state.banks.find(x=>x.draft30?.token===cursor.token);
   const exam=state.exam?.token===cursor.token,x=exam?state.exam:bank?.draft30;
   if(!x?.ids?.[cursor.idx])return;
   for(const d of entries){
     if(!d.r||d.token!==cursor.token||!x.ids[d.at]||typeof d.r.v!=='string')continue;
     if(exam){x.answers[d.at]=d.r.v;x.stats??=[];x.stats[d.at]=stat(d.r)}
     else x.res[d.at]=d.r;
   }
   x.idx=cursor.idx;x.at=cursor.at;
   if(exam)return;
   state.i=state.banks.indexOf(bank);
   const patches=entries.filter(e=>e.token===x.token&&e.details);
   if(patches.length){
     const changed=new Map(patches.map(e=>[e.id,e.details]));
     for(const owner of state.banks)for(const q of owner.rows){
       const d=changed.get(q.id);if(!d)continue;
       for(const field of ['r','mastered','belief','note','star','starAt48']){
         if(d[field]==null)delete q[field];else q[field]=d[field];
       }
       if(!x.mode&&d.round)(bank.round??={})[q.id]=d.round;
     }
     const grades=entries.filter(e=>e.token===x.token&&e.grade).map(e=>e.grade).sort((a,b)=>a.index-b.index);
     for(const g of grades){
       if(g.index===state.log.length&&changed.has(g.record.id))state.log.push(g.record);
     }
   }
   if(!x.mode){
     if(bank.rows[cursor.pos])bank.pos=cursor.pos;
     else if(cursor.cleared)delete bank.pos;
     if(cursor.cleared)delete bank.round;
   }else if(x.mode==='背题')bank.studyPos=cursor.idx;
 }
 function resume(exact=false,reset=false,switching=false,targetId=null){
   const d=current();if(!d)return start();
   // An updated bank can insert, reorder or remove questions. Only sequential
   // practice follows that new order. Custom sets keep their original sample.
   const sequential=!d.mode;
   const aligned=Q.length===d.ids.length&&Q.every((q,j)=>d.ids[j]===q.id);
   const rows=[],res=[],keys=[];
   let cursor=0,discard=0,added=0,byID=null,old=null;
   if(!aligned){
     if(sequential)old=new Map(d.ids.map((id,j)=>[id,j]));
     else{
       byID=new Map();
       for(const z of state.banks)for(const q of z.rows)byID.set(q.id,q);
     }
   }
   const size=sequential?Q.length:d.ids.length;
   for(let i=0;i<size;i++){
     const q=byID?byID.get(d.ids[i]):Q[i];
     if(!q){discard++;continue}
     const j=old?old.get(q.id):i;
     if(j===d.idx||!old&&j<d.idx)cursor=rows.length;
     const key=signature(q);keys.push(key);rows.push(q);
     let r=d.res[j];
     if(!r||typeof r.v!=='string'||key!==d.keys?.[j]||r.order&&!Study.validOrder(q,r.order)){
       if(j==null)added++;else discard++;
       r={v:'',order:Study.perm(q,d.mode!=='背题'&&d.options?.practice)};
       configure(q,r,d.mode);
     }
     res.push(r);
   }
   if(old)discard+=d.ids.length-rows.length+added;
   if(!rows.length){Sessions31.pop(b);save();render('首页');return toast('上次练习的题目已移除')}
   if(reset){
     if(!confirm('重新开始「'+b.name+'」的'+Sessions31.label(d)+'？本组 '+d.ids.length+' 题将重新作答，已提交的学习记录保留。'))return;
     if(!d.mode){delete b.pos;delete b.round}
     if(d.mode==='背题')delete b.studyPos;
     return start(d.mode,0,rows,{...d.options,team:d.team},true);
   }
   // Preserve the old sequential button's "next unanswered" contract. The
   // neighbouring details button also returns to the exact last explanation.
   if(sequential&&(old||discard)){
     const next=rows.findIndex(q=>q.id===d.ids[b.pos]);
     const first=res.findIndex(r=>!r.done);
     if(first<0){delete b.pos;delete b.round}
     else b.pos=next>=0&&!res[next].done?next:first;
     if(b.round)for(let i=0;i<rows.length;i++)if(!res[i].done)delete b.round[rows[i].id];
     if(old&&!rows.some(q=>q.id===d.ids[d.idx]))cursor=b.pos||0;
   }
   if(!exact&&sequential&&res[cursor].done&&res[b.pos]&&!res[b.pos].done)cursor=b.pos;
   if(targetId!=null){
     const to=rows.findIndex(q=>q.id===targetId);
     if(to>=0)cursor=to;
   }
   session={mode:d.mode,rows,res,options:d.options||Study.settings(),end:0,team:d.team};
   idx=cursor;prepare(session,d,keys);render('练习');preload();
   if(discard||old||switching)save();else if(targetId!=null)delta(idx);
   if(discard||added)toast([added?'新增 '+added+' 道题':'',discard?'已跳过 '+discard+' 道变动题的旧作答':''].filter(Boolean).join('，'))
 }
 function options(){return Sessions31.options()}
 function leave(){
   if(Studio30.pref().guard&&session&&session.res.some(r=>!r.done)&&!confirm('离开练习？已作答内容会保留，稍后可从首页继续。'))return;
   if(!Forest44.restore())render('首页');
 }
 function checkpoint(fast=false){
   if(!session||!b)return;
   const d=active();if(!d)return;
   d.idx=idx;
   if(!session.end){
     d.at=Date.now();
     if(session.mode==='背题')b.studyPos=idx;
     if(!session.mode)rememberPosition();
   }
   if(fast)delta(idx);else save();
 }
 function preExit(){
   if(page!=='练习'||!session)return;
   capture();Practice2.pause();change();flushBatch();
 }
 window.addEventListener('pagehide',preExit);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)preExit()});
 let warmed=new Set(),idle;
 function preload(){
   if(!session)return;
   const token=session.token30,index=idx;
   if(idle)window.cancelIdleCallback?.(idle);
   const run=()=>{
     if(page!=='练习'||session?.token30!==token||idx!==index)return;
     const neighbours=[session.rows[idx+1],session.rows[idx-1]].filter(Boolean);
     const ids=new Set(neighbours.map(q=>q.id));
     for(const id of warmed)if(!ids.has(id))warmed.delete(id);
     for(const q of neighbours){
       if(warmed.has(q.id)||!q.images?.length)continue;
       warmed.add(q.id);
       for(const img of q.images.slice(0,2)){
         const url=typeof img==='string'?img:img.src;
         if(!url?.startsWith('data:image/'))continue;
         const node=new Image();node.decoding='async';node.src=url;node.decode?.().catch(()=>{});
       }
     }
   };
   if(window.requestIdleCallback)idle=requestIdleCallback(run,{timeout:550});else setTimeout(run,86);
 }
 function history(){
   const map=new Map(Q.map(q=>[q.id,[]]));
   for(const x of state.log)map.get(x.id)?.push(x);
   return map;
 }
 const historyOf=q=>state.log.filter(x=>x.id===q.id);
 const confident=x=>x?.beliefMarked===true&&x.belief===0;
 const mastered=xs=>xs.length>=3&&xs.slice(-3).every(x=>x.ok&&!(x.belief>0));
 function classify(q,xs){
   if(!xs?.length)return [];
   const x=xs.at(-1),last=xs.slice(-5),wrong=last.filter(t=>!t.ok);
   if(q.mastered||mastered(xs))return ['重新掌握'];
   const list=[];
   if(wrong.length>=2)list.push('反复答错');
   if(wrong.some(confident))list.push('自信答错');
   if(x.ok&&x.belief>0)list.push('犹豫答对');
   if(x.firstOK&&!x.ok)list.push('改对为错');
   if(!x.ok&&wrong.length===1&&last.some(t=>t.ok))list.push('偶然失误');
   if(wrong.length||x.belief>0||x.changes>0)list.push('近期不稳');
   return list;
 }
 const categories=['反复答错','自信答错','犹豫答对','改对为错','偶然失误','近期不稳','重新掌握'];
 const tips=['回到原理，隔天再做一遍','先说出决定答案的条件，再核对原题','暂时不看选项，试着回忆判断依据','记录让你改答案的线索，下次逐条验证','检查否定词、单位与问法，再作一次确认','与已掌握的章节交替复习','先放下这些题，留出时间处理薄弱点'];
 let groups;
 function group(log=history()){
   const m=new Map(categories.map(c=>[c,[]]));
   for(const q of Q)for(const c of classify(q,log.get(q.id)))m.get(c).push(q);
   return m;
 }
 function errors(){
   if(!Space.bank())return;
   groups=group();modal('错题轨迹',info('按最近五次记录归类。同一题可出现多次，连续三次稳定答对或标为掌握后移出重点。旧版未区分的信心默认留空。')+
    list(...categories.map((c,i)=>row(c+' · '+groups.get(c).length,tips[i],'Practice30.errorList('+i+')',i===6?'tick':'chart'))));
 }
 function errorList(i){
   if(!groups)groups=group();
   const title=categories[i],rows=groups.get(title);
   modal(title,info(tips[i])+chips([tag('所有分组','Practice30.errors()'),rows.length?tag('练这一组','Practice30.groupStart('+i+')'):''])+
      list(...rows.slice(0,80).map(q=>row(q.stem.slice(-40),q.section,'Practice30.trace('+Q.indexOf(q)+')','clock')))+
      info(rows.length?rows.length>80?'列出前 80 题，练习包含整组。':'可点题目回顾当时的改选。':'暂时没有这类题目。'));
 }
 function groupStart(i){start(categories[i],0,groups.get(categories[i]))}
 function trace(i){
   const q=Q[i];if(!q)return;
   const xs=historyOf(q),rows=classify(q,xs);
   const tip=rows.map(c=>tips[categories.indexOf(c)])[0]||'还需要更多作答记录。';
   const line=x=>{
     const belief=x.belief>0?['','模糊','蒙的'][x.belief]:confident(x)?'会做':'未标记把握度';
     const why=[x.reason,x.firstOK&&!x.ok?'初选正确，后来改错':x.changes?'有改选':'',x.elapsed?Math.round(x.elapsed/1000)+' 秒':''].filter(Boolean).join(' · ');
     const detail=x.trail?.join(' → ')||[x.first,x.choice!==x.first&&x.choice].filter(Boolean).join(' → ');
     return `<article><small>${esc(x.day)} · ${belief}</small><b>${x.ok?'答对':'答错'}${detail?'　'+esc(detail):''}</b><small>${esc(why)}</small></article>`;
   };
   modal('作答轨迹',info(q.stem.slice(-90))+info((rows.join(' · ')||'学习中')+'　'+tip)+info('以下字母对应原题选项。')+
    '<div class="p30-timeline">'+xs.slice(-20).reverse().map(line).join('')+'</div>'+
    (page==='练习'?wide('回到练习','dismiss()'):wide('重新作答',"start('重新练习',0,[Q["+i+"]])")));
 }
 function pair(q,xs){
   if(!real(q)||q.kind!=='single'||q.ans.length!==1||!xs?.length)return null;
   const distractors=new Map();
   for(const x of xs.slice(-8)){
     const seq=[...(x.trail||[]),x.first,x.choice].filter(Boolean);
     for(const c of new Set(seq))if(c!==q.ans&&c.length===1&&q.opts[C.ABC.indexOf(c)])distractors.set(c,(distractors.get(c)||0)+1);
   }
   const other=[...distractors].sort((a,b)=>b[1]-a[1])[0]?.[0];if(!other)return null;
   return [q.ans,other].map(k=>C.ABC.indexOf(k));
 }
 function configure(q,r,mode){
   if(mode==='二选一'){
     const p=pair(q,historyOf(q));if(!p)return;
     const order=q.opts.map((_,i)=>i).filter(i=>!p.includes(i));r.order=[...Study.shuffle(p),...order];r.two=true;
   }
   if(mode==='防背答案'&&q.kind!=='tf'&&q.opts.length>1){
     r.order=Study.perm(q,true);if(r.order.every((j,i)=>i===j))r.order.push(r.order.shift());
   }
 }
 function menuData(){
   const log=history(),seen=group(log);
   const timed=state.log.filter(x=>x.elapsed>3000&&x.elapsed<300000).slice(-100).map(x=>x.elapsed).sort((a,b)=>a-b);
   const limit=Math.max(1,Math.min(40,Math.round(300000/(timed[Math.floor(timed.length/2)]||60000))));
   const priority=Q.filter(q=>valid(q)&&!q.mastered&&!mastered(log.get(q.id))).sort((a,b)=>weight(b)-weight(a));
   function weight(q){const xs=log.get(q.id).slice(-5);return xs.reduce((v,x)=>v+(!x.ok?4:0)+(confident(x)&&!x.ok?4:0)+(x.belief>0?1:0),0)+(due(q)?2:0)}
   const bins=new Map();for(const q of priority){const k=q.section||'未分章';if(!bins.has(k))bins.set(k,[]);bins.get(k).push(q)}
   const rotate=[],queues=[...bins.values()];for(let i=0;i<queues.length;i++){if(queues[i].length){rotate.push(queues[i].shift());if(queues[i].length)queues.push(queues[i])}}
   const packets=Flow.packets(Q).filter(xs=>xs.every(q=>valid(q)&&!q.mastered&&!mastered(log.get(q.id))));
   packets.sort((a,b)=>Math.max(...b.map(weight))-Math.max(...a.map(weight)));
   const short=Flow.assemble(packets.flat(),false,limit);
   return [
     ['五分钟练习',timed.length?'按近期作答速度推荐，整组病例不拆开':'先按每题一分钟安排，保留共用病例',short,'timer'],
     ['二选一','把常混淆的干扰项与正确项重新放在一起',Q.filter(q=>pair(q,log.get(q.id))),'shuffle'],
     ['逐项判断','多选题的每个选项都要判断对错',Q.filter(q=>real(q)&&q.kind==='multi'),'tick'],
     ['防背答案','重新排列选项，按选项内容作答',Q.filter(q=>real(q)&&q.kind!=='tf'),'sliders'],
     ['自信答错','只收录明确标记会做却答错的题',seen.get('自信答错').filter(valid),'focus'],
     ['考前最后一轮','优先反复答错和仍不稳定的内容',priority.filter(q=>weight(q)>0),'clock'],
     ['薄弱章节轮换','从薄弱章节开始，在不同章节间轮换',rotate,'复习'],
     ['背题','连续阅读原题、答案和解析',Q.filter(q=>q.exp||q.ans),'题库'],
     ['只看新增与修订','来自上一次题库版本更新',Q.filter(q=>q.revision30&&q.revision30===b.revision30),'tab']
   ];
 }
 let sets;
 function open(){
   if(!Space.bank())return;
   sets=menuData();
   modal('练习工坊',chips([tag('错题轨迹','Practice30.errors()'),tag('练习设置','Study.config(false)'),Sessions31.total()?tag('练习进度','Practice30.options()'):''])+
    '<div class="p30-modes">'+list(...sets.map(([m,sub,rows,k],i)=>row((m==='背题'?'解析阅读':m==='逐项判断'?'多选逐项判断':m)+' · '+rows.length,sub,'Practice30.run('+i+')',k)))+'</div>');
 }
 function run(i){
   if(!sets?.[i])return;
   const [mode,,rows]=sets[i];if(!rows.length)return toast(i===1?'先在单选题中积累错选或改选记录':i===4?'还没有标记「会做」后答错的题目':i===8?'更新题库版本后，可在这里查看新内容':'暂时没有符合条件的题目');
   start(mode,0,rows,{practice:false});
 }
 function choice(q,r,i){
   const src=C.ABC[Study.src(r,i)],answer=r.judged?.[src];
   return `<div class="opt p30-judge" role="group" aria-label="选项 ${C.ABC[i]}">
    <span class="letter">${C.ABC[i]}</span><span>${esc(q.opts[Study.src(r,i)])}</span>
    <div>${[true,false].map(v=>`<button type="button" aria-label="${C.ABC[i]} ${v?'正确':'错误'}" aria-pressed="${answer===v}" onclick="Practice30.judge('${src}',${v})">${icon(v?'tick':'x',17)}</button>`).join('')}</div></div>`;
 }
 function judge(c,v){
   if(page!=='练习'||session.mode!=='逐项判断')return;
   const r=session.res[idx],q=session.rows[idx];if(r.done)return;
   r.judged??={};if(v==null)v=r.judged[c]!==true;
   if(r.judged[c]!=null&&v!==r.judged[c])r.changes=(r.changes||0)+1;
   r.judged[c]=v;
   r.v=Object.keys(r.judged).filter(k=>r.judged[k]).sort().join('');
   const i=(r.order||q.opts.map((_,n)=>n)).indexOf(C.ABC.indexOf(c));
   const el=document.querySelector('.q-reader .sheet')?.children[i];
   el?.querySelectorAll('button').forEach((x,j)=>x.setAttribute('aria-pressed',String((j===0)===v)));
   const n=Object.keys(r.judged).length;
   const label=$('p30-count');if(label)label.textContent=n+' / '+q.opts.length+' 项已判断';
   Edition.action(document.querySelector('main'),idx,true);Flow.buzz('select');change();
 }
 function choicesLabel(q,r){
   if(r.done)return '';
   if(session.mode==='逐项判断')return `<div id="p30-count">${Object.keys(r.judged||{}).length} / ${q.opts.length} 项已判断</div>`;
   if(r.two)return '<div class="p30-mode-info">二选一 · 提交后显示全部选项</div>';
   if(session.mode==='防背答案')return '<div class="p30-mode-info">选项已打乱 · 根据内容作答</div>';
   return '';
 }
 function picked(r){
   if(r.v&&r.v!==r.trail?.at(-1)){r.trail??=[];r.trail.push(r.v);r.trail=r.trail.slice(-15)}
   change();
 }
 function splitPane(main,q,r,preview){
   const pane=main.querySelector('.v-source'),reader=main.querySelector('.q-reader');
   if(!reader)return;
   if(!preview){
     CasePlace46.stop();recent={pane,reader,r};
     clearTimeout(frame);frame=0;
     const token=session.token30,at=idx;
     const saveScroll=()=>{
       if(frame)return;
       frame=setTimeout(()=>{
         frame=0;if(token!==session?.token30||at!==idx||!reader.isConnected)return;
         capture();change(at);
       },125);
     };
     if(pane)pane.addEventListener('scroll',saveScroll,{passive:true});
     reader.addEventListener('scroll',saveScroll,{passive:true});
     preload();
   }
   if(!pane)return;
   const src=pane.firstElementChild.textContent,key=q.caseTag||q.material||src;
   const last=session.lastCase30;
   const same=last?.key===key&&last.r!==r;
   const target=same?(last.r.caseTop??r.caseTop):r.caseTop;
   if(!preview)session.lastCase30={key,r};
   if(!Modes34.paper(session)){
     if(r.pin)mountPin(pane,r.pin);
     const labs=table(src);
     if(labs.length>=2){
       const opened=same?last.r.labsOpen30:r.labsOpen30;
       pane.insertAdjacentHTML('beforeend',`<details class="p30-labs" ${opened?'open':''}><summary>检验结果 · ${labs.length} 项</summary><table><tbody>${labs.map(([a,b,c])=>`<tr><th>${esc(a)}</th><td>${esc(b)}</td><td>${esc(c)}</td></tr>`).join('')}</tbody></table><small>按原文数值和单位摘录，请与题干核对。</small></details>`);
       if(!preview){
         const details=pane.querySelector('.p30-labs');
         r.labsOpen30=!!opened;
         details.addEventListener('toggle',()=>{
           if(!details.isConnected||r!==session?.res[idx]||r.labsOpen30===details.open)return;
           r.labsOpen30=details.open;capture();change();
         });
       }
     }
   }
   // Restore only after every row has its final height. In a photo case,
   // retry as images decode, but never fight a reader who has scrolled.
   if(target!=null){
     const previous=same&&last.r.caseTop!=null?last.r:r;
     const {caseEnd30:bottom,casePos46}=previous;
     const position={caseEnd30:bottom,casePos46};
     if(!preview&&previous!==r){
       r.caseTop=target;r.caseEnd30=bottom;r.casePos46=casePos46;
     }
     const y=()=>CasePlace46.target(pane,position,target);
     pane.scrollTop=y();
     let lastApplied=pane.scrollTop;
     const settle=()=>{
       if(!pane.isConnected||Math.abs(pane.scrollTop-lastApplied)>1)return;
       pane.scrollTop=y();lastApplied=pane.scrollTop;
     };
     if(!preview){
       requestAnimationFrame(settle);
       if(bottom||lastApplied+1<target)for(const img of pane.querySelectorAll('img'))img.addEventListener('load',settle,{once:true});
     }
   }
   if(!preview)CasePlace46.watch(pane,r);
 }
 // No clinical inference or unit conversion. Leave ambiguous strings in the
 // original paragraph rather than manufacturing rows.
 function table(source){
   const re=/(?:^|[\s，。；,;：:、])([A-Za-z\u4e00-\u9fa5][\w\u4e00-\u9fa5⁺⁻+−\-]{0,14})\s*[：:=为]?\s*([<>≤≥]?\s*\d+(?:\.\d+)?(?:\s*[×x]\s*10(?:\^?\d+|[⁰¹²³⁴⁵⁶⁷⁸⁹]+))?)\s*(mmol\/L|μmol\/L|µmol\/L|mg\/dL|mg\/L|g\/L|ng\/mL|U\/L|IU\/L|mmHg|kPa|mEq\/L|mL\/min|%|℃|°C|\/L|次\/分|次\/min)(?=$|[\s，。；,;、)）])/giu;
   return Array.from(source.matchAll(re),m=>[m[1],m[2],m[3]]).slice(0,45);
 }
 function mountPin(pane,value){
   const y=pane.scrollTop,atEnd=y>0&&pane.scrollHeight-pane.clientHeight-y<=2;
   let stack=pane.closest('.p30-case-stack');
   if(value){
     if(!stack){
       stack=document.createElement('div');stack.className='p30-case-stack';
       pane.before(stack);stack.append(pane);
     }
     stack.querySelector('.p30-pin')?.remove();
     stack.insertAdjacentHTML('afterbegin',`<aside class="p30-pin" aria-label="固定原文"><span>${esc(value)}</span>${round('x',"Practice30.pin('')",'取消固定')}</aside>`);
   }else if(stack)stack.replaceWith(pane);
   pane.scrollTop=atEnd?pane.scrollHeight:y;
 }
 function pin(text=$('vWord')?.value.trim()){
   const r=session.res[idx],pane=document.querySelector('main .v-source');
   if(!pane||Modes34.paper(session))return toast('请先开启双区阅读');
   if(!text&&arguments.length===0)return toast('先选一段病例原文');
   if(text&&!pane.firstElementChild.textContent.includes(text))return toast('只能固定病例中的原文');
   r.pin=text||'';mountPin(pane,r.pin);
   capture();change();dismiss();
 }
 async function useWord(mode){
   const t=$('vWord')?.value.trim();if(!t)return;
   if(mode==='copy'){
     try{await navigator.clipboard.writeText(t);toast('已复制所选内容')}catch{$('vWord').select();toast('已选中，请使用系统复制')}
   }else{
     const q=session.rows[idx];q.note=[q.note,t].filter(Boolean).join('\n');save();notes();
   }
 }
 function mount(main,area,at,preview){
   if(area==='练习'){
     const q=session.rows[at],r=session.res[at];
     main.dataset.mode30=session.mode;
     if(r.two&&!r.done)main.querySelector('.sheet')?.classList.add('p30-two');
     splitPane(main,q,r,preview);
   }
 }
 function restoreReader(reader,stay,scroll){
   const r=session.res[idx],y=stay?scroll:r.readerTop||0;
   reader.scrollTop=y;
   if(y>0)for(const img of reader.querySelectorAll('img'))img.addEventListener('load',()=>{
     if(reader.isConnected&&Math.abs(reader.scrollTop-(r.readerTop||0))<6)reader.scrollTop=y;
   },{once:true});
 }
 return {current,resume,options,leave,active,prepare,begin,clean,change,item,capture,checkpoint,stat,hydrate,journal,replay,persisted,
   open,run,menuData,errors,errorList,groupStart,trace,choice,judge,choicesLabel,configure,picked,pin,useWord,mount,restoreReader,table,classify};
})();
