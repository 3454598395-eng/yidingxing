'use strict';
const Vault40=(()=>{
 const {row,list,info}=Space,key='vault40-',time=n=>n?new Date(n).toLocaleString('zh-CN',{hour12:false}):'尚无记录';
 const questions=s=>s.banks.flatMap(z=>z.rows),ids=s=>questions(s).map(q=>q.id),tag=x=>[x.id,x.at||x.day,x.ok].join('/');
 function put(k,v){
   if(!db)return;
   try{const tx=db.transaction('data','readwrite');tx.objectStore('data').put(v,key+k);
     tx.onabort=()=>toast('本机历史副本保存失败，请留好外部备份')
   }catch{toast('无法保留本机副本，请检查存储空间')}
 }
 function note(kind){if(kind==='full')put('handed',Date.now())}
 function confirmed(p){
   const v={checked:Date.now(),at:p.at,kind:p.kind,docs:p.catalog?.docs.map(x=>x.id),ids:ids(p.study),events:p.study.log.map(tag)};
   put('last',v);if(p.kind==='full')put('full',v);
 }
 async function health(){
   const host=$('health40');if(!host||!db)return;
   try{
     const [full,last,handed,books,snap]=await Promise.all(['full','last','handed','docs','snap'].map(k=>Shelf.get(k==='docs'?'materials-v1':key+k)));
     if(!host.isConnected)return;
     const diff=(a,b)=>{const known=new Set(b||[]);return a.reduce((n,k)=>n+Number(!known.has(k)),0)};
     const docs=books?.docs||[],added=full?diff(ids(state),full.ids):0;
     const msg=full?'较该文件多出 '+added+' 道题、'+diff(docs.map(x=>x.id),full.docs)+' 份资料、'+diff(state.log.map(tag),full.events)+' 次作答。仅比较新增项。':'选择已保存的完整文件进行检查，看到确认页即可退出。';
     host.innerHTML=`<section class="studio40"><div class="band40"><b>备份检查</b><small>完整文件交给系统　${time(handed)}<br>已读回的完整文件　${time(full?.at)}${full?' · 含 '+full.docs.length+' 份资料原件':''}<br>最近读回检查　${time(last?.checked)}${last?' · 通过':''}</small><small>${msg}</small>
       ${added>=100||full&&Date.now()-full.at>30*864e5?'<small>建议再保留一份新的完整备份。</small>':''}
       <small>本机资料原件共 ${Backup30.size(docs.reduce((n,x)=>n+x.size,0))}</small></div>
       ${list(row('保存当前学习版本','保留一个手动版本，不含原件','Vault40.pin()','archive'),...(snap?[row(snap.label,time(snap.at),"Vault40.view('snap')")]:[]),row('回收站','找回删除的题库、资料与笔记','Everyday30.trash()','archive'))}
       <div id="manual40"></div></section>`;
     const manual=await Shelf.get(key+'manual');
     if(manual&&host.isConnected)$('manual40').innerHTML=list(row('手动版本',time(manual.at),"Vault40.view('manual')"));
   }catch{if(host.isConnected)host.textContent='上次检查记录不可用。请重新选择外部文件核对。'}
 }
 function snapshot(label,slot='snap'){
   const {banks,log,i,recall40={},builders40=[],grove35=[],portfolio30=[],papers40=[]}=state;
   put(slot,{at:Date.now(),label,kind:'auto',study:{banks,log,i,recall40,builders40,grove35,portfolio30,papers40,pendingAI:drafts}});
 }
 function pin(){if(confirm('保存本次版本并替换上次手动版本？题库和学习记录会保留在本机，不含书架。')){snapshot('手动版本','manual');health()}}
 async function view(slot){const pack=await Shelf.get(key+slot);if(pack&&$('health40'))Backup30.preview(pack)}
 const changed=(a,b)=>C.fingerprint(a)!==C.fingerprint(b)||a.ans!==b.ans||a.exp!==b.exp||a.note!==b.note;
 function diff(p){
   const map=new Map(questions(state).map(q=>[q.id,q]));let added=0,updates=0;
   for(const q of questions(p.study)){
     const old=map.get(q.id);if(!old)added++;else if(changed(old,q))updates++;
     map.delete(q.id);
   }
   return `<section class="studio40"><div class="band40"><b>按题目标识比较</b>${info('文件独有 '+added+' 题 · 内容不同 '+updates+' 题 · 本机独有 '+map.size+' 题')}
    ${btn('选择内容或合并学习记录','Vault40.choose()','soft')}</div></section>`
 }
 function choose(){
   const p=Backup30.current();if(!p)return;
   modal('选择性恢复',`<div class="studio40">${info('合并会保留本机独有的内容。请选择要带回的题库或单份资料。')}
    ${p.study.banks.length?big('合并全部题库与记录','Vault40.plan(-1)'):''}
    ${list(...p.study.banks.map((z,i)=>row(z.name,z.rows.length+' 题','Vault40.bank('+i+')','题库')))}
    ${p.catalog?.docs?.length?'<h3>单独取回资料</h3>'+list(...p.catalog.docs.map((d,i)=>row(d.name,Backup30.size(d.size),'Vault40.book('+i+')','资料'))):''}
    ${btn('返回恢复范围','Backup30.preview(Backup30.current())')}</div>`);
 }
 function bank(i,start=0){
   const z=Backup30.current().study.banks[i],old=new Map(questions(state).map(q=>[q.id,q]));
   modal('题库版本',`<div class="studio40"><b>${esc(z.name)}</b>${big('只合并这一库与作答记录','Vault40.plan('+i+')')}
     ${info('按题号查找并取回单题。恢复相同标识的题目会保留本机学习进度。')}
     <input type="search" aria-label="查找题目" oninput="Vault40.search(${i},this.value)" placeholder="题号或题干"><div id="v40rows"></div>${btn('返回','Vault40.choose()')}</div>`);
   search(i,'');
 }
 function search(i,s,n=0){
   const z=Backup30.current().study.banks[i],old=new Map(questions(state).map(q=>[q.id,q]));
   const rows=z.rows.map((q,j)=>({q,j})).filter(({q})=>!s||String(q.n)===s||q.stem.includes(s));
   $('v40rows').innerHTML=rows.slice(n,n+15).map(({q,j})=>{
     const before=old.get(q.id);
     return `<details><summary>${esc(q.n)} · ${esc(q.stem.slice(0,55))}<small>${!before?'仅在文件':changed(before,q)?'内容不同':'内容一致'}</small></summary>
       <p>${esc(q.stem)}<br>文件　${esc([q.ans,q.exp,q.note].filter(Boolean).join('\n'))}</p>
       ${before?'<p>本机　'+esc([before.stem,before.ans,before.exp,before.note].filter(Boolean).join('\n'))+'</p>':''}
       ${btn('取回此题',`Vault40.single(${i},${j})`,'soft')}</details>`;
   }).join('')+(n?btn('上一页',`Vault40.search(${i},document.querySelector('[aria-label="查找题目"]').value,${n-15})`):'')+(n+15<rows.length?btn('下一页',`Vault40.search(${i},document.querySelector('[aria-label="查找题目"]').value,${n+15})`):'');
 }
 let locked=false;
 async function safe(work){if(locked)return;locked=true;try{await work()}catch(e){toast(e.message)}finally{locked=false}}
 function single(i,j){return safe(async()=>{
   const z=Backup30.current().study.banks[i],q=z.rows[j],dest=state.banks.find(z=>z.rows.some(r=>r.id===q.id));
   if(!confirm('取回这道题的题干、答案、解析和笔记？当前版本可在恢复前副本找回。'))return;
   const banks=state.banks.map(a=>({...a,rows:a.rows.slice()}));
   if(dest){
     const d=banks[state.banks.indexOf(dest)],k=d.rows.findIndex(r=>r.id===q.id),old=d.rows[k];
     if(C.fingerprint(q)!==C.fingerprint(old))throw Error('题干或选项已改变，请根据两个版本手动核对。');
     d.rows[k]={...q,r:old.r,star:old.star,mastered:old.mastered};
   }else{
     const bank=banks.find(x=>x.name===z.name);
     if(bank){if(bank.rows.some(x=>C.fingerprint(x)===C.fingerprint(q)))throw Error('同题已存在，请用合并功能核对。');bank.rows.push(q)}
     else banks.push({name:z.name,rows:[q]});
   }
   await Backup30.apply({study:{banks,i:state.i||0}});
 })}
 function book(i){return safe(async()=>{
   const p=Backup30.current(),d=p.catalog.docs[i],data=p.docs.get(d.id);Migrate30.original(d,data);
   if(!confirm('将这份资料和批注作为副本放入课本分区？现有资料会保留。'))return;
   const x={...d,id:C.id(),name:(d.name+' · 取回').slice(0,250),section:'textbook'};
   await Shelf.change(c=>c.docs.unshift(x),{id:x.id,data});dismiss();render('资料');Shelf.go('textbook');toast('已取回资料与批注');
 })}
 let batch;
 function plan(i){try{
   const p=Backup30.current(),s=p.study,incoming={banks:i===-1?s.banks:[s.banks[i]],log:s.log};
   const old=new Map(questions(state).map(q=>[q.id,q])),changes=[];
   for(const z of incoming.banks)for(const q of z.rows){
     const v=old.get(q.id);
     if(v&&C.fingerprint(v)!==C.fingerprint(q))throw Error('有题干或选项被修订。为保留两端进度，请先在题库版本里核对。');
     if(v&&changed(v,q))changes.push({old:v,q});
   }
   const merged=Transfer.combine(state,incoming),map=new Map(merged.banks.flatMap(z=>z.rows.map(q=>[q.id,q])));
   if(merged.banks.reduce((n,z)=>n+z.rows.length,0)!==map.size)throw Error('同一题库在两端的名称不同，请先对齐名称。');
   const grove=state.grove35||[],papers=state.papers40||[];
   const extra=(src,base,tag)=>{const keys=new Set(base.map(tag));return src.filter(x=>!keys.has(tag(x)))};
   const trees=i===-1?extra(s.grove35||[],grove,r=>r.at+'/'+r.end):[],files=i===-1?extra(s.papers40||[],papers,x=>x.id):[];
   batch={merged,changes,map,trees,files,state,owner:p};
   modal('核对合并',`<div class="studio40"><div class="band40">新增 ${merged.added} 题 · 更新 ${merged.updated} 题<br>新增 ${merged.events} 次作答 · ${trees.length} 次专注 · ${files.length} 份试卷</div>
    ${info('保留本机书架、草稿和独立笔记。合并收藏和作答，复习进度取较新记录。独立导入的同名同题按原选项匹配，答案冲突会进入待核对。')}
    ${changes.length?'<b>相同题目的内容差异 · '+changes.length+'</b>':''}
    ${changes.map(({old,q},j)=>`<details><summary>${esc(q.stem.slice(0,56))}</summary><p>本机　${esc([old.ans,old.exp,old.note].filter(Boolean).join('\n'))}</p><p>文件　${esc([q.ans,q.exp,q.note].filter(Boolean).join('\n'))}</p></details>
      <select id="pick40${j}" aria-label="第 ${j+1} 处差异"><option value="both">保留两份文字，答案冲突待核对</option><option value="local">用本机内容</option><option value="file">用文件内容</option></select>`).join('')}
    ${big('确认合并','Vault40.commit()')}${btn('返回','Vault40.choose()')}</div>`);
 }catch(e){toast(e.message)}}
 function commit(){return safe(async()=>{
   if(!batch||batch.state!==state||batch.owner!==Backup30.current())throw Error('请重新预览合并');
   const {merged,changes,map,trees,files}=batch;
   changes.forEach(({old,q},i)=>{
     const dst=map.get(old.id),choice=$('pick40'+i).value;
     if(choice==='both'){
       if(q.exp&&old.exp&&old.exp!==q.exp&&!dst.note?.includes(q.exp))dst.note=[dst.note,'文件解析 · '+q.exp].filter(Boolean).join('\n');
       return;
     }
     const src=choice==='file'?q:old;
     for(const k of ['ans','exp','flagReview','problem','source','answerSource','explanationSource','verified','note','original','versions','audit'])if(src[k]===undefined)delete dst[k];else dst[k]=src[k];
   });
   const study={banks:merged.banks,log:merged.log.sort((a,b)=>(a.at||Date.parse(a.day))-(b.at||Date.parse(b.day))),i:state.i||0,
    papers40:[...state.papers40||[],...files].sort((a,b)=>b.at-a.at),grove35:[...state.grove35||[],...trees].sort((a,b)=>a.at-b.at)};
   Migrate30.study(study);
   await Backup30.apply({study});batch=null;
 })}
 function clear(){batch=null}
 return {health,note,confirmed,snapshot,pin,view,diff,choose,search,bank,book,single,plan,commit,clear};
})();
