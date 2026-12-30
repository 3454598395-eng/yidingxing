'use strict';
const Spring40=(()=>{
 const {list,row}=Space;
 let cache;
 function summary(){
   const day=C.day(),log=state.log,last=log.at(-1);
   if(cache&&cache.day===day&&cache.log===log&&cache.len===log.length&&cache.last===last&&cache.rows===Q&&cache.size===Q.length&&cache.bank===b&&cache.first===Q[0]&&cache.tail===Q.at(-1))return cache;
   const ids=new Set(Q.map(q=>q.id)),here=new Set(),all=new Set(),rightToday=new Set();let attempts=0,correct=0,ms=0;
   for(const x of log)if(x.day===day&&!x.omitted40&&typeof x.ok==='boolean'){
     if(x.ok)rightToday.add(x.id);
     all.add(x.id);ms+=Math.max(0,Number(x.elapsed)||0);
     if(ids.has(x.id)){here.add(x.id);attempts++;if(x.ok)correct++}
   }
   return cache={day,log,len:log.length,last,rows:Q,first:Q[0],tail:Q.at(-1),size:Q.length,bank:b,ms,count:here.size,rightToday:rightToday.size,total:all.size,attempts,correct};
 }
 function reset(){cache=null}
 function detail(){
   const a=summary(),focus=GroveModel.stats(state.grove35||[],Date.now(),'day');
   const duration=ms=>ms>0?ms>=60000?Math.floor(ms/60000)+' 分钟':'不足 1 分钟':'—';
   const rows=state.banks.map((z,i)=>({z,i})).filter(({z})=>z.recent40&&z!==b).sort((a,b)=>b.z.recent40-a.z.recent40).slice(0,3);
   modal('今天的学习',`<div class="studio40"><div class="metrics">${metric(a.total,'不同题目')+metric(duration(a.ms),'记录的作答时间')+metric(duration(focus.total),'专注时长')}</div>
    ${Space.info('全部题库合计。作答时间和专注时间可能重叠，分别记录。')}
    ${big('查看学习时间轴','Insights40.timeline()')}
    ${rows.length?'<h3>最近用过的其他题库</h3>'+list(...rows.map(({z,i})=>row(z.name,z.rows.length+' 题','dismiss();Studio30.choose('+i+')','题库'))):''}</div>`);
 }
 function flag(){
   const r=session.res[idx];r.review40=!r.review40;
   if(session.end)checkpointExam();else Practice30.item();
   dismiss();Cards32.show();Flow.buzz('select');
 }
 function mount(m){
   Learn40.mount(m);
   if(page==='首页'&&b){
     const today=m.querySelector('.today-plan');
     if(today){
       const {total,ms}=summary();
       const label=(state.banks.length>1?'全部题库已练 ':'今日已练 ')+total+' 题';
       if(total)today.insertAdjacentHTML('beforeend',btn(label+(ms>=60000?' · 作答 '+Math.floor(ms/60000)+' 分钟':'')+'<span>今日明细 '+icon('next',12)+'</span>','Spring40.detail()','all40'));
       if(state.steps40?.length)today.insertAdjacentHTML('afterbegin',Query40.pending());
     }
   }
   if(page==='我的'){
     const after=m.querySelector('.profile');
     after?.insertAdjacentHTML('afterend',list(row('学习时间轴','按天回看 · 学习习惯','Insights40.timeline()','calendar'),row('知识关联','随题笔记、资料与记忆卡','Shelf40.connections()','tab'),row('考试档案',state.papers40?.length?state.papers40.length+' 份试卷':'交卷后保存快照','Papers40.open()','题库')));
   }
   if(page==='题库'&&b)m.querySelector('header')?.insertAdjacentHTML('afterend',list(row('自由组卷','题型、章节、科目与最近练习','Compose40.open()','sliders')));
   if(page==='复习'&&b){
     m.querySelector('header')?.insertAdjacentHTML('afterend',`<div class="review-line40">${btn('易混清单 · 复测与考前速查','Insights40.open()')}</div>`);
   }
   if(page==='结果'&&state.steps40?.length)m.querySelector('header')?.insertAdjacentHTML('afterend',Query40.pending());
   if(page==='练习'&&session&&!Modes34.paper(session)){
     const r=session.res[idx],q=session.rows[idx];const fb=m.querySelector('.q-feedback');
     if(fb&&r?.done&&session.mode!=='触类旁通')fb.insertAdjacentHTML('beforeend',Insights40.more(q));
     if(fb&&r?.done&&q?.kind==='multi')fb.insertAdjacentHTML('beforeend',Papers40.multi(q,r));
   }
 }
 return {mount,flag,summary,reset,detail};
})();
