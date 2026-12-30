'use strict';
const Everyday30=(()=>{
 const {list,row,info,chips,tag}=Space;
 const bin='ydx-removed-30:',book='ydx-removed-book-30:';
 const label={note:'医学笔记',doc:'知识库',book:'资料',card:'记忆卡',bank:'题库'};
 let chosen=[],activity=[],busy=false;
 const name=x=>(x.name||x.title||x.front||'未命名').slice(0,68);
 function hold(type,item,owner,related=[]){
   const data={id:C.id(),type,item,related,owner:owner?.rows[0]?.id,ownerName:owner?.name,at:Date.now()};
   (state.bin30??=[]).unshift(data);save();
   Workshop30.undo(label[type]+'已移到回收站',()=>bring(data,false));
 }
 async function holdBook(id){
   if(busy)return;busy=true;
   try{
     const copy=await Shelf.get('material:'+id),item=Shelf.bookcase().docs.find(x=>x.id===id);
     if(!item||!copy?.original)throw Error('未找到原件，未移除');
     const saved={id:C.id(),type:'book',item,at:Date.now()};
     await Shelf.change(s=>{
       if(!s.docs.some(x=>x.id===id))throw Error('资料已改变');
       s.docs=s.docs.filter(x=>x.id!==id);
     },null,id,store=>{store.put(saved,bin+saved.id);store.put(copy,book+saved.id)});
     dismiss();Shelf.paint();Workshop30.undo('已移到回收站',()=>bring(saved,false));
   }catch(e){Shelf.report(e)}finally{busy=false}
 }
 async function removed(){
   if(!db)return [];
   return new Promise((resolve,reject)=>{
     const request=db.transaction('data').objectStore('data').getAll(IDBKeyRange.bound(bin,bin+'\uffff'));
     request.onsuccess=()=>resolve(request.result);
     request.onerror=()=>reject(Error('读取本机回收站失败'));
   });
 }
 async function trash(){
   try{
     const files=await removed();
     const banks=(state.archive||[]).map(({bank},i)=>({item:bank,type:'bank',archive:i,at:0}));
     chosen=[...state.bin30||[],...files,...banks].sort((a,b)=>b.at-a.at);
     modal('本机回收站',info('仅保留在此设备。备份不包含这些内容。彻底移除前请核对原件。')+
       (chosen.length?`<div class="ed30-bin">${chosen.map((data,i)=>`<div><span><strong>${esc(name(data.item))}</strong><small>${label[data.type]}${data.ownerName?' · '+esc(data.ownerName):''}${data.at?'　'+C.day(data.at):''}${data.type==='book'?' · '+Backup30.size(data.item.size):''}</small></span>${btn('恢复',`Everyday30.restore(${i})`)}${round('more',`Everyday30.inspect(${i})`,'查看移除选项')}</div>`).join('')}</div>`:info('暂时没有移除的内容。')));
   }catch(e){toast(e.message)}
 }
 function inspect(i){
   const data=chosen[i];if(!data)return;
   modal(label[data.type],info(name(data.item))+big('恢复',`Everyday30.restore(${i})`)+wide('彻底移除',`Everyday30.erase(${i})`)+wide('回到回收站','Everyday30.trash()'));
 }
 async function erase(i){
   const data=chosen[i];if(!data||busy||!confirm('彻底移除「'+name(data.item)+'」？无法撤销。'))return;
   busy=true;
   try{
     if(data.type==='bank'){
       if(state.archive[data.archive].bank!==data.item)throw Error('列表已变动');
       state.archive.splice(data.archive,1);save();
     }else if(data.type==='book'){
       await new Promise((resolve,reject)=>{
         const tx=db.transaction('data','readwrite');tx.oncomplete=resolve;tx.onabort=()=>reject(Error('移除失败，原件已保留'));
         for(const prefix of [book,bin])tx.objectStore('data').delete(prefix+data.id);
       });
     }else{state.bin30=state.bin30.filter(x=>x!==data);save()}
     if(page==='题库')render('题库');await trash();
   }catch(e){toast(e.message)}finally{busy=false}
 }
 async function bring(data,refresh=true){
   if(!data||busy)return;
   const {type,item,id}=data;busy=true;
   try{
     if(type==='bank'){
       if(state.archive?.[data.archive]?.bank!==item)throw Error('列表已改变，请重新打开');
       Archive.undo(data.archive);return;
     }
     if(type==='book'){
       const copy=await Shelf.get(book+id);if(!copy?.original)throw Error('资料已经恢复或不再保留');
       const x={...item};
       await Shelf.change(s=>{
         if(s.docs.some(d=>d.id===x.id))throw Error('本机已有对应资料，已保留原件');
         if(!s.sections.some(y=>y.id===x.section))x.section='textbook';
         s.docs.unshift(x);
       },{id:x.id,data:copy},null,st=>{st.delete(bin+id);st.delete(book+id)});
       if(page==='资料'&&!$('reader'))Shelf.go(x.section);
     }else{
       if(!state.bin30?.includes(data))throw Error('内容已变动，请回到回收站查看');
       if(type==='note'){
         if(state.portfolio30?.some(x=>x.id===item.id))throw Error('同一条笔记已存在');
         (state.portfolio30??=[]).unshift(item);
       }else{
         const owner=state.banks.find(x=>x.rows.some(q=>q.id===data.owner));
         if(!owner)throw Error('请先恢复原题库「'+data.ownerName+'」');
         const arr=type==='card'?(owner.flash??=[]):(owner.docs??=[]);
         if(arr.some(x=>x.id===item.id))throw Error('当前题库中已有这条记录');
         arr.unshift(item);
         if(type==='doc'){
           const related=new Set(data.related);
           for(const q of owner.rows)if(related.has(q.id)&&!q.links?.includes(item.id))(q.links??=[]).push(item.id);
         }
       }
       state.bin30=state.bin30.filter(x=>x!==data);save();
     }
     if(refresh)await trash();
     else if($('wkResults'))Workshop30.open();
     else if($('vDocs'))Vault.open(page==='练习');
     else if($('cardList'))Deck.open();
     if(refresh)toast('已恢复'+label[type]);
   }finally{busy=false}
 }
 async function restore(i){try{await bring(chosen[i])}catch(e){toast(e.message)}}
 async function paste(){
   const node=$('raw');if(!node)return;
   try{
     if(!navigator.clipboard?.readText)throw Error();
     const s=await navigator.clipboard.readText();if(!node.isConnected)return;
     if(!s.trim())return toast('剪贴板里没有文字');
     if(s.length>8000000)return toast('内容较长，请改用文件导入');
     if(node.value&&!confirm('用剪贴板文字替换当前输入？'))return;
     node.value=s;node.dispatchEvent(new Event('input',{bubbles:true}));toast('已粘贴，请核对后再导入');
   }catch{if(node.isConnected){node.focus();toast('本机暂不能直接读取，请在输入框内粘贴')}}
 }
 function typo(){
   const q=session?.rows?.[idx];if(!q||Modes34.paper(session))return;
   modal('标记原题错字',info(q.stem.slice(0,180))+`<label>记录问题，不改写原文<textarea id="ed30Typo" maxlength="2000" rows="4" placeholder="例如选项 B 的单位需要核对">${esc(q.typo30||'')}</textarea></label>`+big('保存标记','Everyday30.saveTypo()')+info('仅保存在本机题库，可在复习页集中查看。'));
 }
 function saveTypo(){
   const q=session.rows[idx],old=q.typo30||'';q.typo30=$('ed30Typo').value.trim();save();dismiss();
   Workshop30.undo(q.typo30?'原题问题已标记':'标记已清除',()=>{q.typo30=old;save()});
 }
 function typos(){
   const qs=Q.filter(q=>q.typo30);modal('原题问题',qs.length?list(...qs.map(q=>row('第 '+q.n+' 题',q.typo30,`Workshop30.question('${q.id}')`,'pen'))):info('当前题库没有待处理的错字。'));
 }
 const rowMap=()=>new Map(state.banks.flatMap(z=>z.rows.map(q=>[q.id,{q,z}])));
 function day(d){
   const map=rowMap();activity=state.log.filter(x=>x.day===d&&map.has(x.id)).reverse().map(x=>({...map.get(x.id),x}));
   const v=activity;
   modal(d+' · 学习记录',v.length?info('作答 '+v.length+' 次 · '+new Set(v.map(w=>w.q.id)).size+' 道题 · 正确率 '+rate(v.map(w=>w.x)))+
     chips([tag('只练当天错题','Everyday30.retry()')])+list(...v.slice(0,150).map(({x,q,z})=>row((x.ok?'✓  ':'×  ')+q.stem.slice(0,54),[z.name,x.choice&&'选择 '+x.choice,x.elapsed&&Math.round(x.elapsed/1000)+' 秒',x.reason].filter(Boolean).join(' · '),`Workshop30.question('${q.id}')`,x.ok?'tick':'复习')))+(v.length>150?info('这里展示最近 150 条，当日错题练习包含全部错题。'):''):info('当天没有判分记录。'));
 }
 function retry(){
   const qs=Array.from(new Set(activity.filter(x=>!x.x.ok).map(x=>x.q)));
   if(!qs.length)return toast('当天没有错题');
   start('当天错题',0,qs);
 }
 async function recent(){
   let books=[];try{await Shelf.init();books=Shelf.bookcase().docs}catch{}
   const map=rowMap(),seen=new Set(),rows=[];
   for(const x of state.log.slice().reverse()){
     if(seen.has(x.id)||!map.has(x.id))continue;
     const {q,z}=map.get(x.id);
     seen.add(x.id);rows.push({at:x.at||Date.parse(x.day),name:q.stem.slice(0,55),hint:z.name+' · 第 '+q.n+' 题',action:`Workshop30.question('${q.id}')`,icon:'题库'});if(seen.size>=25)break;
   }
   state.banks.forEach((z,i)=>{if(z.draft30)rows.push({at:z.draft30.at,name:z.name,hint:'继续上次练习 · 第 '+(z.draft30.idx+1)+' 题',action:`Everyday30.resume(${i})`,icon:'play'})});
   for(const x of books)if(x.pos!=null)rows.push({at:x.at,name:x.name,hint:'读到第 '+(x.pos+1)+' '+x.unit,action:`Library30.visit('${x.id}')`,icon:'资料'});
   for(const x of state.portfolio30||[])rows.push({at:x.at,name:x.title,hint:x.type,action:`Workshop30.view('${x.id}')`,icon:'pen'});
   rows.sort((x,y)=>y.at-x.at);
   modal('最近访问',rows.length?list(...rows.slice(0,36).map(x=>row(x.name,x.hint+' · '+C.day(x.at),x.action,x.icon))):info('做过的题、打开的资料和医学笔记会出现在这里。'));
 }
 function resume(i){if(!state.banks[i])return;state.i=i;b=state.banks[i];Q=b.rows;Practice30.resume(true)}
 function focus(){
   if(page!=='练习'||Modes34.paper(session))return;
   state.focus30=!state.focus30;save();dismiss();
   document.querySelector('main').classList.toggle('ed30-focus',state.focus30);
   toast(state.focus30?'已隐藏辅助工具，可在更多中恢复':'已显示辅助工具');
 }
 function mount(main,area,at,preview){
   if(area==='练习')main.classList.toggle('ed30-focus',!!state.focus30&&!Modes34.paper(session));
   if(area==='我的'){
     const node=main.querySelector('.v-list');
     if(node)node.insertAdjacentHTML('afterend',chips([tag('最近访问','Everyday30.recent()'),tag('回收站','Everyday30.trash()'),tag('考前重点',"Workshop30.open('重点')")]));
   }
   if(area==='复习'&&b&&Q.some(q=>q.typo30))main.querySelector('header')?.insertAdjacentHTML('afterend',chips([tag('原题错字标记','Everyday30.typos()')]));
 }
 return {hold,holdBook,trash,inspect,erase,restore,typo,saveTypo,typos,paste,day,retry,recent,resume,focus,mount,reset(){chosen=[];activity=[]}};
})();
