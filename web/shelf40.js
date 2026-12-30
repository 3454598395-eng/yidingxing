'use strict';
const Shelf40=(()=>{
 const {list,row,info}=Space,active=()=>Shelf.active();
 function toggle(kind){
   const a=active();if(!a)return;
   Reading30.capture(a);
   const prefs=state.reading30??={};
   prefs[kind]=!prefs[kind];
   if(kind==='spread40'&&!prefs.spread40)prefs.mode48='flow';
   dismiss();save();Shelf.turn(a.n);
 }
 function tools(a){
   const p=state.reading30||{};
   return list(row('切换资料','回到其他书的上次阅读位置','Library30.recent()','tab'),
     ...(a.doc?[row(p.spread40?'改回连续滚动':'双页并排','横向阅读 PDF',"Shelf40.toggle('spread40')",'资料'),
     row(p.trim40?'恢复完整页边':'收窄页边','隐藏两侧各 5% · 可随时恢复',"Shelf40.toggle('trim40')",'sliders'),
     row('手写批注','在当前页上书写，不修改原件','Shelf40.pad()','pen')]:[]),
     row(p.warm40?'恢复原色':'暖色阅读','降低页面冷色亮度',"Shelf40.toggle('warm40')",'palette'));
 }
 function appearance(a){
   const el=$('bookPage');if(!el)return;
   el.classList.toggle('warm40',!!state.reading30?.warm40);el.classList.toggle('trim40',!!(a.doc&&state.reading30?.trim40));
 }
 async function spread(a,n,token,create,paint){
   const parent=document.createElement('div');parent.className='spread40';
   const pages=[n];if(n+1<a.x.count)pages.push(n+1);
   $('bookPage').replaceChildren(parent);
   await Promise.all(pages.map(i=>{const el=create(a,i);parent.append(el);return paint(a,i,el,token)}));
 }
 function step(dir){
   const a=active();if(!a)return;
   const jump=a.doc&&state.reading30?.spread40?2:1;
   Shelf.turn(Math.min(a.x.count-1,Math.max(0,a.n+dir*jump)));
 }
 const colors=['#e76a4f','#134ab4','#137d5b','#773895','#292b36'];
 function strokes(c,list,w,h){
   c.lineCap='round';c.lineJoin='round';c.lineWidth=Math.max(1.3,w*.0032);
   for(const [color,...xy] of list){
     c.strokeStyle=colors[color];c.beginPath();c.moveTo(xy[0]*w,xy[1]*h);
     for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i]*w,xy[i+1]*h);
     if(xy.length===2)c.lineTo(xy[0]*w+.35,xy[1]*h);
     c.stroke();
   }
 }
 function apply(a,n,canvas){
   const data=a.x.ink40?.[n];if(data?.length)strokes(canvas.getContext('2d'),data,canvas.width,canvas.height);
 }
 let edit=null;
 async function pad(){
   const a=active(),n=a?.n;if(!a?.doc)return;
   modal('手写批注',`<div class="studio40" id="inkDesk40"><div class="line40"><b>第 ${n+1} 页</b>${btn('撤销一笔','Shelf40.undo()')}${btn('保存批注','Shelf40.store()','soft')}</div><div class="actions40">${colors.map((c,i)=>`<button aria-label="${['朱红','蓝','松绿','紫','墨黑'][i]}笔" class="pen40" style="--pen:${c}" aria-pressed="${!i}" onclick="Shelf40.color(${i})"></button>`).join('')}</div><div id="paper40">正在打开原页…</div></div>`);
   const slot=$('paper40');
   try{
     const base=await Shelf.canvasFor(a.doc,n+1,1560);if(!slot.isConnected)return;
     const pen=document.createElement('canvas');pen.width=base.width;pen.height=base.height;
     slot.replaceChildren(base,pen);
     const paths=structuredClone(a.x.ink40?.[n]||[]),ctx=pen.getContext('2d');
     edit={paths,a,n,pen,ctx,k:0};
     const point=e=>{const r=pen.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height].map(x=>Math.max(0,Math.min(1,Math.round(x*1e4)/1e4)))};
     let pointer=null;strokes(ctx,paths,pen.width,pen.height);
     pen.onpointerdown=e=>{if(pointer!==null||!e.isPrimary||paths.length>=1000)return;pointer=e.pointerId;pen.setPointerCapture(pointer);paths.push([edit.k,...point(e)]);strokes(ctx,[paths.at(-1)],pen.width,pen.height)};
     pen.onpointermove=e=>{if(pointer!==e.pointerId)return;const p=paths.at(-1);if(p.length>=20001)return;p.push(...point(e));strokes(ctx,[[p[0],...p.slice(-4)]],pen.width,pen.height)};
     pen.onlostpointercapture=()=>{pointer=null};
   }catch(e){slot.textContent=e.message}
 }
 function color(i){if(!edit)return;edit.k=i;document.querySelectorAll('.pen40').forEach((el,k)=>el.setAttribute('aria-pressed',String(i===k)))}
 function undo(){if(!edit)return;const {pen,paths,ctx}=edit;paths.pop();ctx.clearRect(0,0,pen.width,pen.height);strokes(ctx,paths,pen.width,pen.height)}
 function validate(ink,count){
   const out={};let size=0;
   for(const [k,paths] of Object.entries(ink)){
     if(!/^\d+$/.test(k)||+k>=count||!Array.isArray(paths)||paths.length>1000)throw Error('手写页码或笔数无效');
     for(const p of paths){
       if(!Array.isArray(p)||p.length<3||p.length%2!==1||p.length>20001||!Number.isInteger(p[0])||!colors[p[0]]||p.slice(1).some(x=>!Number.isFinite(x)||x<0||x>1))throw Error('手写坐标无效');
       if((size+=p.length)>2000000)throw Error('单本批注容量已满');
     }
     out[k]=paths;
   }
   return out;
 }
 async function store(){
   if(!edit?.pen?.isConnected)return;
   const {a,n,paths}=edit;
   try{
     await Shelf.change(c=>{const x=c.docs.find(d=>d.id===a.id);if(!x)throw Error('找不到原书');const ink={...x.ink40,[n]:paths};if(!paths.length)delete ink[n];x.ink40=validate(ink,x.count)});
     a.x.ink40=Shelf.bookcase().docs.find(x=>x.id===a.id).ink40;
     if(a===active()){dismiss();Shelf.turn(n);toast('批注已保存')}
   }catch(e){toast(e.message)}
 }
 function close(){edit=null}
 async function exportNotes(all){
   try{
     const docs=all?Shelf.bookcase().docs:[active()?.x];
     const lines=docs.filter(Boolean).flatMap(x=>(x.notes30||[]).map(a=>['## '+x.name+' · 第 '+(a.n+1)+' '+x.unit,'',a.text,'',a.note||''].join('\n')));
     if(!lines.length)return toast('没有可导出的文字摘录');
     toast(await Backup30.saveBlob(new Blob(['\uFEFF'+lines.join('\n\n')],{type:'text/markdown;charset=utf-8'}),'医定行-文字摘录与批注.md'));
   }catch(e){toast(e.message)}
 }
 function index(){
   const docs=Shelf.bookcase().docs;
   modal('手写页索引',`<div class="studio40">${list(...docs.flatMap(x=>Object.keys(x.ink40||{}).map(n=>row(x.name,'第 '+(+n+1)+' 页',`Library30.visit('${x.id}',${n})`,'pen'))))}${info('完整备份包含手写页，导出原件时保留未标注版本。')}</div>`);
 }
 function connections(){
   const entries=state.banks.flatMap(z=>z.rows.filter(q=>q.links?.length||q.note||z.flash?.some(c=>c.qid===q.id)||(state.portfolio30||[]).some(x=>x.qid===q.id)).map(q=>({q,z})));
   modal('知识关联',`<div class="studio40"><input id="knowledge40" type="search" placeholder="题干、考点或随题笔记"><div id="nodes40"></div></div>`);
   const el=$('knowledge40');
   (el.oninput=()=>{
     const t=el.value.trim(),found=entries.filter(({q})=>!t||[q.stem,q.topic,q.section,q.note].some(s=>s?.includes(t)));
     $('nodes40').innerHTML=info('关联题目 '+found.length+' 道 · 优先显示前 60 道')+found.slice(0,60).map(({z,q})=>{
       const docs=(z.docs||[]).filter(d=>q.links?.includes(d.id)),cards=(z.flash||[]).filter(c=>c.qid===q.id);
       const notes=(state.portfolio30||[]).filter(n=>n.qid===q.id);
       return `<details><summary>${esc(q.stem.slice(0,65))}<small>${esc(z.name)} · 笔记 ${notes.length+Number(!!q.note)} · 资料 ${docs.length} · 卡片 ${cards.length}</small></summary>
         ${q.note?'<p>'+esc(q.note)+'</p>':''}
         ${list(...notes.map(n=>row(n.title,n.type,`Workshop30.view('${n.id}')`,'pen')),row('查看原题','',`Workshop30.question('${q.id}')`,'题库'))}
         ${docs.map(d=>`<p>${esc(d.name)}<br>${esc(String(d.body||d.text||'').slice(0,320))}</p>`).join('')}
         ${cards.map(c=>`<details><summary>${esc(c.front)}</summary>${esc(c.back)}</details>`).join('')}</details>`;
     }).join('')+(!found.length?info('在练习中添加随题笔记、记忆卡或关联资料后，就能在这里查看。'):'');
   })();
 }
 return {tools,toggle,appearance,spread,step,pad,store,undo,color,apply,validate,close,exportNotes,index,connections};
})();
