'use strict';
// Archive a projection, not live question references. Empty answers count only
// towards paper scoring. Archived retries never mutate the current question bank.
const Papers40=(()=>{
 const {row,list,info}=Space;
 const history=()=>state.papers40||[];
 const stamp=n=>new Date(n).toLocaleString('zh-CN',{month:'short',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
 const duration=n=>n>=60000?Math.floor(n/60000)+' 分 '+Math.floor(n%60000/1000)+' 秒':Math.max(0,Math.round(n/1000))+' 秒';
 // Waiting for a key and leaving a question blank are independent.
 // Recompute the overlap for old archives without rewriting their snapshot.
 const pendingBlank=t=>t.status==='待核对'&&!Cards32.started(t.r)&&(t.r.ok==null||t.r.omitted40);
 const matches=(t,k)=>t.status===k||(k==='未答'&&pendingBlank(t));
 const count=(p,k)=>p.items.filter(t=>matches(t,k)).length;
 const score=p=>{let max=0,got=0;
   for(const t of p.items)if(t.r.ok!=null){max+=t.weight;if(t.r.ok)got+=t.weight}
   return max?Math.round(got*100/max)+'%':'待核对';
 };
 function status(q,r){
   if(!valid(q))return '待核对';
   if(!Cards32.started(r)&&(r.ok==null||r.omitted40))return '未答';
   return r.ok==null?'待自评':r.ok?'答对':'答错';
 }
 function snapshot(q,r,s){
   const frozen={};
   for(const k of ['id','n','kind','section','stem','opts','ans','exp','score','images','material','caseTag','blankAnswers','problem','flagReview','source','verified','origin','booklet','answerSource','explanationSource'])
      if(q[k]!=null)frozen[k]=q[k];
   const resp={v:r.v,ok:r.ok,order:r.order,omitted40:!!r.omitted40,...Practice30.stat(r)};
   return {q:structuredClone(frozen),r:structuredClone(resp),status:status(q,r),
     weight:s.end?Math.round((s.options.weighted?q.score:s.options[q.kind])*10)/10:1};
 }
 function capture(){
   const s=session;
   if(!s||!Modes34.paper(s)||s.team){save();return}
   const id=s.paper40??=C.id(),at=s.at40??=Date.now();
   const banks=new Set(s.rows);const names=state.banks.filter(z=>z.rows.some(q=>banks.has(q))).map(z=>z.name);
   const p={id,at,mode:s.end?'限时考试':'整卷自测',bank:names.join('、').slice(0,340)||'自测',minutes:s.end?s.options.minutes:0,
     ms:s.res.reduce((n,r)=>n+(r.elapsed||0),0),began:s.options.began40||at,
     items:s.rows.map((q,i)=>snapshot(q,s.res[i],s))};
   state.papers40=[p,...history().filter(v=>v.id!==id)];save();
 }
 function validate(raw){
   function check(v){if(!v)throw Error('考试档案不完整，原记录已保留')}
   const ids=new Set();check(Array.isArray(raw));
   return raw.map(p=>{
     check(p&&typeof p.id==='string'&&p.id&&!ids.has(p.id)&&typeof p.bank==='string'&&typeof p.mode==='string'&&Number.isSafeInteger(p.at)&&p.at>0&&Number.isFinite(p.ms)&&p.ms>=0);
     ids.add(p.id);check(Array.isArray(p.items)&&p.items.length>0&&p.items.length<=200000);
     const items=p.items.map(({q,r,weight,status})=>{
       check(q&&r&&typeof q.id==='string'&&Object.hasOwn(C.types,q.kind)&&typeof q.stem==='string'&&typeof q.ans==='string'&&typeof q.exp==='string'&&Array.isArray(q.opts)&&q.opts.length<=26&&q.opts.every(t=>typeof t==='string')&&Array.isArray(q.images)&&q.images.every(C.pic));
       check([true,false,null].includes(r.ok)&&typeof r.v==='string'&&(!r.order||Study.validOrder(q,r.order))&&Number.isFinite(weight)&&weight>0&&['答错','答对','待自评','未答','待核对'].includes(status));
       if(r.trail)check(Array.isArray(r.trail)&&r.trail.every(v=>typeof v==='string'));
       if(q.blankAnswers)check(Array.isArray(q.blankAnswers)&&q.blankAnswers.every(g=>Array.isArray(g)&&g.every(x=>typeof x==='string')));
       return {q,r,weight,status};
     });
     return {id:p.id,at:p.at,mode:p.mode,bank:p.bank,minutes:Number(p.minutes)||0,began:Number(p.began)||p.at,ms:p.ms,items,parent:typeof p.parent==='string'?p.parent:undefined};
   });
 }
 const link=()=>list(row('考试档案',history().length?'已保存 '+history().length+' 份 · 回看与原卷重练':'交卷后自动保存本次试卷','Papers40.open()','calendar'));
 function multi(q,r){
   if(q.kind!=='multi'||!valid(q)||!Cards32.started(r))return '';
   return '<div class="multi40">'+q.opts.map((_,i)=>{
     const c=C.ABC[Study.src(r,i)],yes=q.ans.includes(c),picked=r.v.includes(c);
     return `<span class="${yes!==picked?'off40':''}">${C.ABC[i]}　${picked?yes?'选对':'误选':yes?'漏选':'排除正确'}</span>`;
   }).join('')+'</div>';
 }
 function fill(){
   if(page!=='结果')return;
   const rows=session.rows.filter((q,i)=>!Cards32.started(session.res[i])&&(session.res[i].ok==null||session.res[i].omitted40));
   if(rows.length)start('本卷漏题',0,rows,{practice:false});
 }
 function open(n=0){
   const h=history();
   modal('考试档案',`<div class="studio40">${info('保留交卷时的题面、答案和选项顺序。旧版没有保存整卷的记录无法还原。')}
    ${h.length?list(...h.slice(n,n+20).map((p,i)=>row(p.bank+' · '+score(p),stamp(p.at)+' · '+p.mode+' · '+p.items.length+' 题','Papers40.show('+(i+n)+')','题库'))):info('完成自测或考试后，第一份试卷会保存在这里。')}
    <div class="actions40">${n?btn('上一页','Papers40.open('+(n-20)+')'):''}${n+20<h.length?btn('下一页','Papers40.open('+(n+20)+')'):''}</div>
    ${b?big('自由组卷','Compose40.open()'):''}</div>`);
 }
 const display=(q,r)=>r.v?Study.letters(r,r.v):'未答';
 const options=(q,r)=>q.opts.map((_,j)=>`<p><b>${C.ABC[j]}</b>　${esc(q.opts[Study.src(r,j)])}</p>`).join('');
 function show(i,filter='全部',n=0){
   const p=history()[i];if(!p)return open();
   const parent=history().find(k=>k.id===p.parent);
   const subset=p.items.map((t,k)=>({...t,k})).filter(t=>filter==='全部'||matches(t,filter));
   const overlap=p.items.filter(pendingBlank).length;
   modal('考试档案',`<div class="studio40">${btn('‹ 全部试卷','Papers40.open()')}<h2>${esc(p.bank)}</h2>
    ${info(stamp(p.at)+' · '+p.mode+(p.minutes?' '+p.minutes+' 分钟':'')+' · 答题用时 '+duration(p.ms))}
    <div class="metrics">${metric(score(p),'得分率')+metric(count(p,'答错'),'答错')+metric(count(p,'未答'),'未答')}</div>
    ${overlap?info('未答题中有 '+overlap+' 道也在待核对列表中，不参与计分。'):''}
    ${parent?info('原卷 '+score(parent)+' → 本次 '+score(p)+'　·　新订正 '+p.items.filter((t,k)=>t.r.ok===true&&parent.items[k]?.r.ok===false).length+' 题'):''}
    ${big('原卷重练','Papers40.retry('+i+')')}
    <div class="actions40">${['全部','答错','未答','待自评','待核对','答对'].filter(k=>k==='全部'||count(p,k)).map(k=>btn(k+' '+(k==='全部'?p.items.length:count(p,k)),`Papers40.show(${i},'${k}')`,filter===k?'primary':'soft')).join('')}</div>
    ${subset.slice(n,n+20).map(({q,r,k,status})=>`<details><summary>${k+1}. ${esc(q.stem.slice(-55))}<small>${status}${pendingBlank({status,r})?' · 未答':''} · ${duration(r.elapsed||0)} · 改答 ${Number(r.changes)||0} 次 ${r.review40?'· 标记复查':''}</small></summary>
      <p>${esc(q.stem)}</p>${pics(q)}${options(q,r)}
      <b>你的答案　${esc(display(q,r))}</b><p>参考答案　${esc(Study.letters(r,q.ans)||'待核对')}</p>
      ${r.trail?.length?info('作答过程　'+r.trail.map(v=>Study.letters(r,v)).join(' → ')):''}
      ${multi(q,r)}<p>${Flow.explain(q,r)}</p></details>`).join('')}
    <div class="actions40">${n?btn('上一页',`Papers40.show(${i},'${filter}',${n-20})`):''}${n+20<subset.length?btn('下一页',`Papers40.show(${i},'${filter}',${n+20})`):''}</div>
    ${btn('打印试卷与答题纸','Papers40.print('+i+')','wide')}
    ${btn('删除这份档案','Papers40.remove('+i+')','wide')}</div>`);
 }
 function print(i){
   const p=history()[i];if(!p)return;
   if(p.items.some(({q})=>!valid(q)))return toast('这份试卷含待核对题，已停止导出，以免题号错位');
   const rows=p.items.map(({q,r})=>{
     if(!r.order)return q;
     // Explanations may cite original letters. Keep them intact with a legend.
     const key=r.order.map((k,i)=>C.ABC[i]+'→'+C.ABC[k]).join('，');
     return {...q,opts:r.order.map(j=>q.opts[j]),ans:Study.letters(r,q.ans),
       exp:q.exp?'本卷字母 → 原解析字母　'+key+'\n'+q.exp:''};
   });
   Paper30.open(rows,p.bank+' · '+p.mode);
 }
 function remove(i){
   if(!history()[i]||!confirm('删除这份试卷快照？保留题库和原有作答记录。'))return;
   if(state.retry40?.id===history()[i].id){delete state.retry40;test=null}history().splice(i,1);save();open();
 }
 let test=null;
 function retry(i){
   const p=history()[i];if(!p)return;
   const old=state.retry40;
   if(old&&old.id!==p.id&&!confirm('另一份重练还未完成。放弃那份草稿并开始本卷？'))return;
   test=state.retry40=old?.id===p.id?old:{id:p.id,at:0,res:p.items.map(({r})=>({v:'',elapsed:0,order:r.order,trail:[]}))};
   scene();
 }
 let startAt;
 function note(){
   if(!test||!$('retry40'))return;
   const r=test.res[test.at],v=$('retryText40');
   if(v)r.v=v.value;
   r.elapsed+=Date.now()-startAt;startAt=Date.now();save();
 }
 function scene(){
   const p=history().find(x=>x.id===test?.id);if(!p)return open();
   const {q}=p.items[test.at],r=test.res[test.at];
   modal('原卷重练',`<div class="studio40" id="retry40">${info((test.at+1)+' / '+p.items.length+' · 不限时 · 不改变题库进度')}
     <p>${esc(q.stem)}</p>${pics(q)}
     ${q.opts.length?q.opts.map((_,j)=>btn(C.ABC[j]+'　'+esc(q.opts[Study.src(r,j)]),'Papers40.select('+j+')',r.v.includes(C.ABC[Study.src(r,j)])?'primary':'wide')).join(''):`<textarea id="retryText40" placeholder="填写作答" oninput="Papers40.note()">${esc(r.v)}</textarea>`}
     <div class="actions40">${test.at?btn('上一题','Papers40.step(-1)','soft'):''}${test.at+1<p.items.length?btn('下一题','Papers40.step(1)','primary'):''}${btn('提交重练','Papers40.finish()','soft')}</div></div>`);
   startAt=Date.now();
 }
 function step(d){note();test.at+=d;scene();save()}
 function select(i){
   const p=history().find(x=>x.id===test.id),r=test.res[test.at],q=p.items[test.at].q,c=C.ABC[Study.src(r,i)];
   r.v=q.kind==='multi'?(r.v.includes(c)?r.v.replace(c,''):[...r.v,c].sort().join('')):c;
   r.trail.push(r.v);r.trail=r.trail.slice(-15);r.changes=Math.max(0,r.trail.length-1);note();scene();
 }
 function finish(){
   if(!test||!$('retry40')||!confirm('提交这次重练并和原卷对比？未答客观题计零分。'))return;
   note();
   const parent=history().find(x=>x.id===test.id),p={...parent,id:C.id(),at:Date.now(),parent:parent.id,mode:'原卷重练',minutes:0,ms:0};
   p.items=parent.items.map(({q,weight},i)=>{
      const r=test.res[i];p.ms+=r.elapsed;
      r.omitted40=!Cards32.started(r);
      r.ok=!valid(q)||q.kind==='short'?null:r.omitted40?false:C.graded(q,r.v);
      return {q,r,weight,status:status(q,r)};
   });
   test=null;delete state.retry40;history().unshift(p);save();show(0);
 }
 return {capture,validate,open,fill,link,multi,show,retry,select,step,note,finish,remove,print};
})();
