'use strict';
const Workshop30=(()=>{
 const {list,row,info,tag,chips,field}=Space;
 const formats=[
   ['随记','pen',''],['药物对比','grid','药物｜作用特点｜常见用途｜不良反应｜注意事项\n'],
   ['疾病鉴别','grid','疾病｜典型表现｜检查线索｜鉴别要点\n'],
   ['病理机制','shuffle',''],['易混对照','grid','概念｜题干线索｜判断依据｜易混点\n'],
   ['医学名词','题库','术语｜释义｜相关概念\n'],['英文缩写','题库','缩写｜英文全称｜中文含义\n'],['口诀','mark',''],['检验项目','grid','项目｜单位｜课程参考范围｜解读要点｜来源\n'],['解剖结构','grid','结构｜位置｜毗邻｜支配与血供｜图号\n'],['摘录','资料','']
 ];
 const template=t=>formats.find(x=>x[0]===t)||formats[0];
 const entries=()=>state.portfolio30||[];
 const lookup=id=>entries().find(v=>v.id===id);
 const qByID=id=>id&&state.banks.flatMap(z=>z.rows).find(x=>x.id===id);
 const clean=s=>String(s||'').replace(/[\n\r|｜\t]+/g,' ').trim();
 const tabs=body=>body.split('\n').filter(t=>t.trim()).map(line=>line.split(/[|｜\t]/).map(t=>t.trim()));
 const text=(v,n)=>v.length>n?v.slice(0,n-1)+'…':v;
 let working,section='',filter='',pageNo=0,undoTimer,undoFn,undoVersion=0;
 function undo(label,fn){
   clearTimeout(undoTimer);undoFn=fn;const v=++undoVersion;
   let el=$('wkUndo');if(!el){el=document.createElement('div');el.id='wkUndo';el.setAttribute('role','status');document.body.append(el)}
   el.innerHTML=`<span>${esc(label)}</span>${btn('撤销',`Workshop30.revert(${v})`)}`;
   if(Space.motion())el.animate?.([{opacity:0,transform:'translate(-50%,8px)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:200,easing:'ease-out'});
   undoTimer=setTimeout(()=>{el.remove();undoFn=null},5600);
 }
 async function revert(v){
   if(v!==undoVersion||!undoFn)return;
   const fn=undoFn;resetUndo();
   try{await fn();Flow.buzz('ok');toast('已撤销')}catch(e){toast(e.message||'无法撤销，请检查回收站')}
 }
 function resetUndo(){clearTimeout(undoTimer);$('wkUndo')?.remove();undoFn=null;undoVersion++}
 function open(mode=''){
   section=mode;filter='';pageNo=0;working=null;
   modal('医学笔记',`<div class="wk30"><div class="wk30-top"><input type="search" id="wkQuery" aria-label="搜索医学笔记" placeholder="查笔记、缩写或来源" oninput="Workshop30.search(this.value)">${round('plus','Workshop30.templates()','新建笔记')}</div>
     <div id="wkTabs"></div><div id="wkResults"></div></div>`);
   paint();
 }
 function search(t){filter=t;pageNo=0;paint()}
 function choose(t){section=t;pageNo=0;paint()}
 function paint(){
   if(!$('wkTabs'))return;
   const items=entries(),kinds=['','重点',...formats.map(x=>x[0]).filter(t=>items.some(v=>v.type===t))];
   $('wkTabs').innerHTML=`<div class="wk30-tabs">${kinds.map(t=>`<button aria-pressed="${section===t}" onclick="Workshop30.choose('${t}')">${t==='重点'?'考前重点':t||'全部'}</button>`).join('')}</div>`;
   const selected=$('wkTabs').querySelector('[aria-pressed=true]');
   if(selected)selected.parentElement.scrollLeft=Math.max(0,selected.offsetLeft-140);
   const listRows=items.filter(x=>(!section||(section==='重点'?x.star:x.type===section))&&(!filter||[x.title,x.source,x.body].join(' ').toLowerCase().includes(filter.trim().toLowerCase())));
   const source=section==='重点'?state.banks.flatMap(z=>z.rows.filter(q=>q.star&&q.note).map(q=>({z,q}))):[];
   const page=listRows.slice(pageNo,pageNo+32);
   const nav=chips([pageNo?tag('上一页',`Workshop30.page(${Math.max(pageNo-32,0)})`):'',listRows.length>pageNo+32?tag('下一页',`Workshop30.page(${pageNo+32})`):'']);
   const extra=source.filter(({q})=>!filter||[q.note,q.stem].join('').includes(filter)).slice(0,40);
   $('wkResults').innerHTML=(page.length?list(...page.map(x=>row((x.star?'★ ':'')+text(x.title,45),x.type+' · '+x.day+'　'+text(x.body.replace(/\s+/g,' '),44),`Workshop30.view('${x.id}')`,template(x.type)[1])))+nav:
     !extra.length?`<div class="wk30-empty">${icon('pen',28)}<h2>${filter?'没有匹配的笔记':section==='重点'?'把需要再看的内容留在这里':'从一条线索开始'}</h2>${info(section==='重点'?'标为重点的笔记和收藏题目的随题笔记会出现在这里。':'可以从一个空白模板开始，或在做题和阅读时随手摘录。')}</div>`:'')+
     (extra.length?'<h3>收藏题的随题笔记</h3>'+list(...extra.map(({q,z})=>row(text(q.note,50),z.name+' · '+q.n,`Workshop30.question('${q.id}')`,'mark'))):'')+
     big('新建医学笔记','Workshop30.templates()')+chips([listRows.length?tag('导出当前列表',`Workshop30.exportList()`):'',tag('回收站','Everyday30.trash()')]);
 }
 function templates(){
   modal('选择笔记类型',`<div class="wk30-grid">${formats.slice(0,-1).map(([name,key],i)=>`<button onclick="Workshop30.edit(null,{type:'${name}'})">${icon(key,20)}<b>${name}</b><small>${['自由书写','用途与不良反应','从检查线索区分','分步梳理因果','相似概念辨析','中文与释义','全称与中文含义','个人记忆法'][i]}</small></button>`).join('')}</div>`+(b?wide('从当前题库选择','Workshop30.pick()'):'')+wide('查看已有笔记','Workshop30.open()'));
 }
 function edit(id,defaults={}){
   const previous=id&&lookup(id);const data=working={...defaults,...previous};
   const t=data.type||'随记',body=data.body??template(t)[2];
   modal(previous?'编辑医学笔记':'新建医学笔记',`<div class="wk30">
    <label>标题<input id="wkTitle" placeholder="笔记标题" maxlength=256 value="${esc(data.title)}"></label>
    <div class="wk30-top"><select aria-label="笔记类型" id="wkType" onchange="Workshop30.kind()">${formats.map(([name])=>`<option ${t===name?'selected':''}>${name}</option>`).join('')}</select>
     <label class="v-check"><input id="wkStar" type="checkbox" ${data.star?'checked':''}>考前重点</label></div>
    <div id="wkHint"></div><textarea id="wkBody" aria-label="笔记正文" rows=7 maxlength=1000000>${esc(body)}</textarea>
    <label>来源<input id="wkSource" maxlength=4096 value="${esc(data.source)}" placeholder="如课件名称或原题页码"></label>
    ${chips([tag('预览','Workshop30.preview()'),tag('从笔记摘录','Workshop30.insert()')])}
    ${big('保存笔记','Workshop30.commit()')}</div>`);
   hint();
 }
 function kind(){
   const text=$('wkBody'),t=$('wkType').value;
   if(!text.value.trim()||formats.some(x=>x[2].trim()===text.value.trim()))text.value=template(t)[2];
   hint();
 }
 function hint(){
   const t=$('wkType').value,head=template(t)[2];
   $('wkHint').innerHTML=(head?info('首行为表头，按行输入。列之间用「｜」分开。')+chips([tag('插入分栏符',"Workshop30.add('｜')"),tag('增加空行','Workshop30.addRow()')]):
      t==='病理机制'?info('每步写一行，也可以用「→」分隔。'):info('按原文保存，来源可选。'));
 }
 function add(s){
   const el=$('wkBody');el.setRangeText(s,el.selectionStart,el.selectionEnd,'end');el.focus();
 }
 function addRow(){
   const el=$('wkBody'),n=tabs(el.value)[0]?.length||2;
   el.value+=(el.value.endsWith('\n')?'':'\n')+'｜'.repeat(Math.min(n-1,100));el.focus();el.setSelectionRange(el.value.length-(n-1),el.value.length-(n-1));
 }
 function read(){
   return {...working,title:$('wkTitle').value.trim(),type:$('wkType').value,body:$('wkBody').value.trim(),source:$('wkSource').value.trim(),star:$('wkStar').checked};
 }
 function preview(){
   working=read();modal('预览',renderNote(working)+wide('继续编辑','Workshop30.continueEdit()'));
 }
 function insert(){
   working=read();const candidates=entries().filter(x=>x.id!==working.id);
   modal('选取已有笔记',info('将正文追加到当前笔记，原笔记保留。')+(candidates.length?list(...candidates.slice(0,80).map(x=>row(x.title,x.type,`Workshop30.insertOne('${x.id}')`,'pen'))):info('还没有其他医学笔记。'))+wide('返回编辑','Workshop30.continueEdit()'));
 }
 function insertOne(id){
   const x=lookup(id);if(!x)return;
   const v=working;edit(null,{...v,body:v.body+'\n'+x.body,source:[v.source,x.title].filter(Boolean).join(' · ').slice(0,4096)});
 }
 function commit(){
   const v=read();const old=lookup(v.id);
   if(!v.title||!v.body||v.body===template(v.type)[2].trim())return toast('请填写标题并补充正文');
   const id=v.id||C.id(),note={...v,id,day:C.day(),at:Date.now()};state.portfolio30=[note,...entries().filter(x=>x.id!==id)];
   save();Flow.buzz('ok');view(id);
   undo(old?'已保存修改':'已加入医学笔记',()=>{
     if(lookup(id)!==note)throw Error('笔记已改变');
     state.portfolio30=entries().filter(x=>x.id!==id);if(old)state.portfolio30.unshift(old);save();old?view(id):open();
   });
 }
 function renderNote(x){
   let html='';
   if(template(x.type)[2]){
     const lines=tabs(x.body);
     html='<div class="wk30-table"><table>'+lines.map((r,i)=>'<tr>'+r.map(v=>(i?'<td>':'<th>')+esc(v)+(i?'</td>':'</th>')).join('')+'</tr>').join('')+'</table></div>';
   }else if(x.type==='病理机制')html=`<div class="wk30-path">${x.body.split(/\n|→|->/).map(s=>s.trim()).filter(Boolean).map((s,i)=>`<div><small>${i+1}</small>${esc(s)}</div>`).join('')}</div>`;
   else html=`<div class="wk30-body">${esc(x.body)}</div>`;
   return `<div class="wk30-article"><small>${esc(x.type)}${x.day?'　·　'+esc(x.day):''}</small><h2>${esc(x.title||'未命名')}</h2>${html}${x.source?info('来源　'+x.source):''}</div>`;
 }
 function view(id){
   const x=lookup(id);if(!x)return open();
   const call=(lbl,k)=>tag(lbl,`Workshop30.${k}('${id}')`);
   modal('医学笔记',renderNote(x)+chips([call(x.star?'移出重点':'标为重点','star'),x.doc?tag('回到原页',`Library30.visit('${x.doc}',${x.n||0})`):'',qByID(x.qid)?tag('原题',`Workshop30.question('${x.qid}')`):'',call('导出','exportOne'),call('删除','remove')])+wide('编辑笔记',`Workshop30.edit('${id}')`)+wide('全部医学笔记','Workshop30.open()'));
 }
 function star(id){
   const x=lookup(id);if(!x)return;x.star=!x.star;save();view(id);Flow.buzz('select');
 }
 function remove(id){
   const item=lookup(id);if(!item||!confirm('将这条笔记移到回收站？'))return;
   state.portfolio30=entries().filter(x=>x!==item);Everyday30.hold('note',item);open();
 }
 function question(id){
   const q=qByID(id);if(!q)return toast('未找到对应原题');
   if(page==='练习'&&session.rows[idx]===q)return dismiss();
   const bank=state.banks.find(z=>z.rows.includes(q));
   if(bank?.draft30&&bank.draft30.ids.includes(id)){if(page==='资料')Shelf.exit();state.i=state.banks.indexOf(bank);b=bank;Q=b.rows;Practice30.resume(true);const at=session.rows.indexOf(q);if(at>=0)jump(at);return}
   modal('关联原题',info(q.stem)+q.opts.map((v,i)=>info(C.ABC[i]+'　'+v)).join('')+info(valid(q)?'参考答案　'+C.showAnswer(q):'答案待核对')+info(q.exp||'暂无解析')+wide('返回笔记','Workshop30.open()'));
 }
 function fromQuestion(){
   const q=session?.rows?.[idx];if(!q||Modes34.paper(session))return;
   const ans=valid(q)?'参考答案　'+C.showAnswer(q):'待核对';
   edit(null,{type:'随记',title:(q.topic||q.section||'第 '+q.n+' 题').slice(0,256),source:[b.name,q.origin,q.n].filter(Boolean).join(' · ').slice(0,4096),qid:q.id,body:[q.stem,session.res[idx].done?ans:'',session.res[idx].done?q.exp:'',q.note].filter(Boolean).join('\n\n').slice(0,1000000)});
 }
 function pick(){
   modal('从题目整理',info('可选择最多 60 题，使用已有解析与笔记，不会调用模型。')+
    '<input type="search" placeholder="输入关键词或章节" id="wkPickText" oninput="Workshop30.pickList()"><div id="wkQuestions"></div>'+big('整理成易混对照','Workshop30.picked()'));pickList();
 }
 function pickList(){
   const t=$('wkPickText').value.trim();$('wkQuestions').innerHTML=Q.map((q,i)=>({q,i})).filter(({q})=>[q.stem,q.topic,q.section,q.note,q.exp].join(' ').includes(t)).slice(0,60).map(({q,i})=>`<label class="v-check"><input type="checkbox" data-wk-pick="${i}">${esc(q.stem.slice(0,60))}</label>`).join('');
 }
 function picked(){
   const rows=[...document.querySelectorAll('[data-wk-pick]:checked')].map(el=>Q[+el.dataset.wkPick]);
   if(!rows.length)return toast('请选择至少一道题');compare(rows);
 }
 function compare(rows,title){
   if(!rows.length)return toast('没有符合条件的题目');
   const lines=['题号与考点｜题干｜原答案｜现有解析或笔记'];let clipped=false;
   for(const q of rows.slice(0,100)){
     const line=[q.n+' '+(q.topic||q.section||''),q.stem,valid(q)?C.showAnswer(q):'待核对',q.note||q.exp||''].map(clean).join('｜');
     if(line.length>9000)clipped=true;lines.push(line.slice(0,9000));
   }
   const names=state.banks.filter(z=>rows.some(q=>z.rows.includes(q))).map(z=>z.name);
   edit(null,{type:'易混对照',title:(title||'易混对照 · '+C.day()).slice(0,256),body:lines.join('\n'),source:('本机题库 · '+names.join('、')+(clipped?' · 长条目保留前 9000 字':'')).slice(0,4096)});
 }
 function markdown(x){
   let raw=x.body;
   if(template(x.type)[2]){
     const lines=tabs(x.body),size=lines.reduce((a,x)=>Math.max(a,x.length),0);
     if(size>0&&size<100){
       const grid=lines.map(r=>'| '+Array.from({length:size},(_,i)=>r[i]||'').join(' | ')+' |');
       grid.splice(1,0,'| '+'--- | '.repeat(size));raw=grid.join('\n');
     }
   }
   return '# '+x.title+'\n\n'+x.type+' · '+(x.day||'')+'\n\n'+raw+'\n\n'+(x.source?'来源　'+x.source:'')+'\n';
 }
 async function exportRows(items,name){
   try{toast(await Backup30.saveBlob(new Blob([items.map(markdown).join('\n---\n\n')],{type:'text/markdown;charset=utf-8'}),name+'.md'))}catch(e){toast(e.message)}
 }
 function exportOne(id){const x=lookup(id);if(x)exportRows([x],x.title)}
 function exportList(){const rows=entries().filter(x=>(!section||(section==='重点'?x.star:x.type===section))&&(!filter||[x.title,x.source,x.body].join(' ').toLowerCase().includes(filter.trim().toLowerCase())));if(rows.length)exportRows(rows,'医定行医学笔记-'+C.day())}
 function mount(main,area,at,preview){if(typeof Everyday30!=='undefined')Everyday30.mount?.(main,area,at,preview)}
 return {open,search,choose,templates,edit,commit,preview,view,star,remove,question,fromQuestion,pick,pickList,picked,compare,exportOne,exportList,insert,insertOne,kind,add,addRow,undo,revert,mount,
   continueEdit(){edit(null,working)},page(n){pageNo=n;paint()},reset(){working=null;resetUndo();Everyday30.reset?.()}};
})();
