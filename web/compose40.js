'use strict';
const Compose40=(()=>{
 const kinds={single:'单选',multi:'多选',tf:'判断',blank:'填空',short:'简答 / 要点'};
 const labels={test:'整卷自测',exam:'限时考试',learn:'逐题解析'};
 const val=k=>$('c40'+k), presets=()=>state.builders40||[];
 let index=[],result=[],prefs=null;
 function clean(o){
   const n=(a,m=1000)=>Math.min(m,Math.max(0,Math.floor(+a||0)));
   const t=s=>typeof s==='string'?s.slice(0,100):'';
   return {name:t(o.name),mode:Object.hasOwn(labels,o.mode)?o.mode:'test',days:n(o.days,365),chapter:t(o.chapter),minutes:n(o.minutes,240)||30,limit:n(o.limit)||30,
     shuffle:!!o.shuffle,mix:!!o.mix,avoid:!!o.avoid,errors:!!o.errors,
     banks:(o.banks||[]).slice(0,4096).map(a=>({key:t(a.key),limit:n(a.limit)})),
     kinds:Object.fromEntries(Object.keys(kinds).map(k=>[k,o.kinds?.[k]===-1?-1:n(o.kinds?.[k])])),
     points:Object.fromEntries(['single','multi','tf'].map(k=>[k,Math.max(.5,n(2*o.points?.[k],200)/2||1)]))};
 }
 const key=z=>z.rows[0]?.id;
 const box=(k,label,on)=>`<label class="line40">${label}<input type="checkbox" id="c40${k}" ${on?'checked':''}></label>`;
 const input=(k,v,max=1000,min=0,step=1)=>`<input aria-label="${esc(k)}" type="number" id="c40${k}" min="${min}" max="${max}" step="${step}" value="${v}" inputmode="decimal">`;
 function open(pick=-1){
   if(!b||state.exam)return toast('请先结束限时考试并选择题库');
   const o=clean(presets()[pick]||{banks:[{key:key(b)}],shuffle:true,points:Study.settings()});
   const bank=z=>o.banks.find(a=>a.key===key(z));
   index=state.banks.map(z=>({z,sets:Flow.packets(z.rows)}));
   modal('自由组卷',`<form class="studio40" id="compose40" oninput="Compose40.read()" onsubmit="event.preventDefault();Compose40.begin()">
    ${presets().length?`<details><summary>我的组卷方案 · ${presets().length}</summary>${presets().map((a,i)=>`<div class="line40">${btn(esc(a.name),'Compose40.open('+i+')')}${btn('移除','Compose40.drop('+i+')')}</div>`).join('')}</details>`:''}
    <div class="band40" id="sum40" aria-live="polite"></div>
    <select id="c40mode" aria-label="练习方式">${Object.entries(labels).map(([k,v])=>`<option value="${k}" ${k===o.mode?'selected':''}>${v}</option>`).join('')}</select>
    <label class="line40">整卷题数上限${input('limit',o.limit,1000,1)}</label>
    <div id="points40"><label class="line40">考试时长（分钟）${input('minutes',o.minutes,240,1)}</label>${Object.keys(o.points).map(k=>`<label class="line40">${kinds[k]}每题分值${input('p'+k,o.points[k],100,.5,.5)}</label>`).join('')}</div>
    <details ${state.banks.length>1?'open':''}><summary>题库与章节</summary>
     <small>勾选参加组卷的题库。每库和每种题型的上限填 0 表示不限。</small>
     ${state.banks.map((z,i)=>`<div class="quota40">${box('bank'+i,esc(z.name),bank(z))}${input('b'+i,bank(z)?.limit||0)}</div>`).join('')}
     <label>章名或考点关键词<input type="search" placeholder="多个范围用空格分隔" id="c40chapter" maxlength="100" value="${esc(o.chapter)}"></label>
    </details>
    <details><summary>题型与数量上限</summary>${Object.entries(kinds).map(([k,v])=>`<div class="quota40" data-short="${['blank','short'].includes(k)}">${box('use'+k,v,o.kinds[k]>=0)}${input(k,Math.max(0,o.kinds[k]))}</div>`).join('')}</details>
    <details><summary>选题偏好与避重复</summary><label class="line40">跳过最近几天做过的题${input('days',o.days,365)}</label>${box('avoid','避开上一份试卷',o.avoid)}${box('errors','尚未掌握的错题优先',o.errors)}</details>
    ${box('shuffle','打乱题目顺序',o.shuffle)}${box('mix','打乱可重排的选项',o.mix)}
    <small id="mix40"></small><input hidden id="presetName40" aria-label="方案名称" maxlength="40" placeholder="输入组卷方案名称，再点存为方案"><div class="actions40">${btn('换一组','Compose40.read()','soft')}${btn('存为方案','Compose40.store()','soft')}</div>
    <button type="submit" class="big" id="submit40">开始</button></form>`);
   read();
 }
 function read(){
   const o={mode:val('mode').value,banks:[],kinds:{},points:{},chapter:val('chapter').value.trim()};
   for(const k of ['days','minutes','limit'])o[k]=+val(k).value;
   for(const k of ['avoid','mix','errors','shuffle'])o[k]=val(k).checked;
   const exam=o.mode==='exam';
   $('points40').hidden=!exam;
   for(const e of $('compose40').querySelectorAll('[data-short=true]'))e.hidden=exam;
   for(const k of Object.keys(kinds))o.kinds[k]=val('use'+k).checked?+val(k).value:-1;
   for(const k of ['single','multi','tf'])o.points[k]=+val('p'+k).value;
   index.forEach(({z},i)=>{if(val('bank'+i).checked)o.banks.push({key:key(z),limit:+val('b'+i).value})});
   prefs=clean(o);result=select(prefs);
   const rows=result.map(a=>a.q),stats=Object.keys(kinds).map(k=>[k,rows.filter(q=>q.kind===k).length]).filter(([,n])=>n);
   const text=stats.map(([k,n])=>kinds[k]+' '+n).join('　')+(exam?' · '+rows.reduce((s,q)=>s+prefs.points[q.kind],0)+' 分':'');
   $('sum40').innerHTML=`<b>已选 ${rows.length} / ${prefs.limit} 题</b><small>${rows.length?text:'暂无匹配，请检查范围、上限和可计分题数。'}</small>`;
   $('mix40').textContent=(rows.length?text+'。':'')+'共用材料整组抽取，数量不足时不拆病例。'+(exam?'限时考试仅使用可机判的客观题。':'');
   $('submit40').disabled=!rows.length;$('submit40').textContent='开始'+labels[o.mode]+' · '+rows.length+' 题';
 }
 function select(o){
   const words=o.chapter.toLowerCase().split(/\s+/).filter(Boolean),used=new Set();
   if(o.avoid)for(const x of state.papers40?.[0]?.items||[])used.add(x.q.id);
   if(o.days)for(const x of state.log)if(x.at>=Date.now()-o.days*864e5)used.add(x.id);
   const groups=[];
   for(const {z,sets} of index){
     const bank=o.banks.find(a=>a.key===key(z));if(!bank)continue;
     for(const group of sets){
       if(!group.every(q=>valid(q)&&!q.audit?.issue&&!used.has(q.id)&&o.kinds[q.kind]>=0&&(o.mode!=='exam'||q.opts.length)))continue;
       if(words.length&&!group.some(q=>words.some(w=>(q.section+' '+(q.topic||'')).toLowerCase().includes(w))))continue;
       groups.push({group,bank,error:group.some(q=>q.r?.wrong&&!q.mastered)});
     }
   }
   if(o.shuffle)Study.shuffle(groups);
   if(o.errors)groups.sort((a,b)=>Number(b.error)-Number(a.error));
   const out=[],banks=new Map(),counts={};
   for(const {group,bank} of groups){
     const n=(banks.get(bank)||0)+group.length;
     if(out.length+group.length>o.limit||bank.limit&&n>bank.limit)continue;
     const next={...counts};for(const q of group)next[q.kind]=(next[q.kind]||0)+1;
     if(Object.keys(next).some(k=>o.kinds[k]>0&&next[k]>o.kinds[k]))continue;
     banks.set(bank,n);Object.assign(counts,next);for(const q of group)out.push({q,bank});
     if(out.length===o.limit)break;
   }
   return out;
 }
 function begin(){
   if(!result.length||!prefs||state.exam)return;
   const o=prefs,rows=result.map(x=>x.q);if(o.mode==='exam'&&Lab.running())return toast('请先暂停整理任务');
   dismiss();start(o.mode==='exam'?'考试':o.mode==='test'?'整卷自测':'自由组卷',0,rows,{...o.points,minutes:o.minutes,limit:0,weighted:false,questions:false,practice:o.mix,mix:o.mix,random34:o.shuffle});
 }
 function store(){
   if(!$('compose40').reportValidity()||!result.length)return;
   const field=$('presetName40');if(field.hidden){field.hidden=false;field.value=labels[prefs.mode]+' · '+prefs.limit+' 题';field.focus();field.select();return}const name=field.value.trim().slice(0,40);if(!name)return toast('请输入方案名称');
   state.builders40=[{...prefs,name},...presets().filter(a=>a.name!==name)].slice(0,40);save();open(0);toast('已保存组卷方案');
 }
 function drop(i){if(confirm('移除这份方案？')){state.builders40.splice(i,1);save();open()}}
 return {open,read,store,drop,begin,clean};
})();
