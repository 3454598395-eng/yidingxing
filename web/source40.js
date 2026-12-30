'use strict';
const Source40=(()=>{
 const clean=q=>valid(q)&&!q.audit?.issue&&!drafts[q.id];
 function report(bank,book){
   const a=bank.rows,m=a.filter(q=>valid(q)&&q.opts.length).length,s=a.filter(q=>valid(q)&&!q.opts.length).length;
   return `<div class="studio40">${book?'':`<div class="band40"><b>入库前检查</b><small>可机判 ${m}　要点自评 ${s}　暂不计分 ${a.length-m-s}</small></div>`}
    ${bank.pdf40?`<label class="line40"><span>在资料中保留原卷 · ${(bank.pdf40.size/1048576).toFixed(1)} MB</span><input type="checkbox" id="keep40" checked></label><small>在解析中对照原件。完整备份会带走原卷，轻量备份只保留文字。</small>`:''}</div>`;
 }
 async function attach(file,bank){
   try{
     const {x,data}=await Shelf.parse(file);
     if(!state.banks.includes(bank))return;
     await Shelf.change(d=>{
       let section=d.sections.find(y=>y.name==='题库原卷');
       if(!section){section={name:'题库原卷',id:C.id()};d.sections.push(section)}
       x.section=section.id;d.docs.unshift(x);
     },{id:x.id,data});
     if(state.banks.includes(bank)){bank.source40=x.id;save()}
   }catch(e){toast('未能保留 PDF · '+e.message)}
 }
 function button(q){
   if(!state.banks.some(x=>x.source40))return '';
   const i=state.banks.findIndex(x=>x.source40&&x.rows.includes(q));if(i<0)return '';
   const n=Number(q.booklet?.page)||1;
   return `<details class="original" ontoggle="if(this.open)Source40.preview(this,${i},${n})"><summary>对照原卷${q.booklet?.page?' · 第 '+n+' 页':''}</summary>
     <div class="line40">${btn('上一页','Source40.step(this,-1)')}${btn('放大','Source40.zoom(this)')}${btn('下一页','Source40.step(this,1)')}</div><div class="page40"></div><small role="status"></small></details>`
 }
 const loaded=new WeakMap();
 function zoom(el){const box=el.closest('details').querySelector('.page40');el.textContent=box.classList.toggle('zoom40')?'还原':'放大'}
 function step(el,d){const node=el.closest('details'),slot=loaded.get(node);if(slot?.count)preview(node,slot.i,Math.max(1,Math.min(slot.count,slot.n+d)))}
 async function preview(node,i,n){
   const box=node.querySelector('.page40'),t=node.lastElementChild;if(!box||loaded.get(node)?.n===n&&box.firstChild)return;
   const slot={i,n};loaded.set(node,slot);let doc;
   try{
     t.textContent='正在读取原卷…';
     const data=await Shelf.get('material:'+state.banks[i].source40);
     if(!data?.original)throw Error('原件不在本机，请使用包含原卷的完整备份恢复。');
     doc=await Shelf.pdfOpen(data.original);n=slot.n=Math.min(n,doc.numPages);
     const canvas=await Shelf.canvasFor(doc,n,1440);
     if(loaded.get(node)!==slot||!node.isConnected)return;
     box.replaceChildren(canvas);box.scrollTo(0,0);slot.count=doc.numPages;t.textContent='第 '+n+' / '+doc.numPages+' 页';
   }catch(e){if(loaded.get(node)===slot){t.textContent=e.message;loaded.delete(node)}}
   finally{if(doc)await doc.destroy()}
 }
 const negative=q=>/除外|错误|不(能|是|属于|包括|宜|正确|符合|具有|会|应|可|适用)|无效|禁止|禁用|非下列/.test(q.stem);
 function stratify(pool){
   const picked=[],chapters=new Set(),pages=new Set();
   const candidates=[...new Map(pool.map(q=>[q.stem.trim()+JSON.stringify(q.opts),q])).values()];
   const key=q=>q.booklet?.page||q.section;
   function take(fn){
     const rows=candidates.filter(q=>!picked.includes(q)&&fn(q));if(!rows.length)return;
     const best=rows.filter(q=>!chapters.has(q.section)&&!pages.has(key(q)));
     const choices=best.length?best:rows;
     const q=choices[Math.floor(choices.length*([.09,.37,.59,.79,.92][picked.length]||0))];
     picked.push(q);chapters.add(q.section);pages.add(key(q));
   }
   const lengths=candidates.map(q=>q.stem.length).sort((a,b)=>a-b);
   take(q=>q.opts.length&&!negative(q));take(negative);take(q=>q.stem.length>=lengths[Math.floor(.86*lengths.length)]);
   take(q=>!!q.r?.wrong||/最佳|首选|首先|最常|区别|最强|主要|鉴别/.test(q.stem));
   take(q=>Quality.weak(q));for(let i=0;i<5&&picked.length<5;i++)take(()=>true);
   return picked;
 }
 function caption(rows){
   $('taskMode')?.closest('label')?.insertAdjacentHTML('beforebegin',`<div class="studio40"><details><summary>查看本次样题 · ${rows.length} 题</summary>${rows.map(q=>`<p><small>${esc(q.section||'未分章')} ${q.booklet?.page?' · 第 '+q.booklet.page+' 页':''}${negative(q)?' · 留意否定词':''}</small>${esc(q.stem)}</p>`).join('')}</details></div>`)
 }
 function saveCost(){
   const pool=Q.filter(q=>!q.verified&&Lab.eligible(q,'improve'));
   const rows=[...new Map(pool.map(q=>[q.stem.trim()+JSON.stringify(q.opts),q])).values()].sort((a,b)=>(b.r?.wrong||0)-(a.r?.wrong||0)||Number(negative(b))-Number(negative(a))).slice(0,20);
   if(!rows.length)return toast('没有符合条件的待优化解析');
   Lab.selection(rows,'improve');caption(rows);
   if($('taskChunk')){$('useRef').checked=false;$('dual').checked=false;$('taskChunk').value='5';Lab.estimate()}
 }
 function split(opt){const rows=Q.filter(q=>clean(q)&&!!q.opts.length===opt);if(rows.length)start(opt?'客观题':'要点自评',0,rows)}
 function actions(g){
   const ok={length:g.ready},n=g.objective40;
   return `<div class="studio40">${n&&ok.length>n?`<div class="actions40">${btn('只练客观题 · '+n,'Source40.split(true)','soft')}${btn('只背要点 · '+(ok.length-n),'Source40.split(false)','soft')}</div>`:''}
   ${g.improve?Space.list(Space.row('省量整理','错题优先 · 跳过已确认 · 最多 20 题','Source40.saveCost()','sparkle')):!g.count&&!g.draft.length?'<details><summary>按需复核 · 调用模型会产生费用</summary>'+btn('抽查已有答案',"Lab.setup('audit')",'soft')+'</details>':''}</div>`
 }
 function groups(rows){
   const a=[['可机判',[]],['要点自评',[]],['暂不计分',[]],['原文有省略',[]],['图像待检查',[]],['答案有疑点',[]],['模板解析',[]],['缺少答案',[]]];
   for(let i=0;i<rows.length;i++){
     const q=rows[i],issue=String(q.problem||q.audit?.issue||'');
     a[!valid(q)?2:q.opts.length?0:1][1].push(i);
     if(q.booklet?.issues?.includes('原题有省略')||/…{2}|\.{3}/.test(q.stem))a[3][1].push(i);
     if(!q.images?.length&&/如图|见图|图中|下图|据图|下列图片|影像如|图示/.test(q.stem))a[4][1].push(i);
     if(q.flagReview||/冲突|矛盾|重复|不一致/.test(issue))a[5][1].push(i);
     if(q.booklet?.template||/故选[A-F][。.]?$/.test(q.exp||'')&&q.exp.length<18)a[6][1].push(i);
     if(!q.ans)a[7][1].push(i);
   }
   return a;
 }
 let source,checks;
 function inspect(before=false){
   source=before?pending?.rows:Q;if(!source)return;checks=groups(source);
   modal('题库检查',`<section class="studio40"><div class="band40"><b>${source.length} 题 · ${new Set(source.map(x=>x.section).filter(Boolean)).size} 个章节</b>${Space.info('机判、自评、暂不计分互斥。下方提示可以重叠，缺图和模板按文本特征初筛。')}</div>
    ${Space.list(...checks.map(([label,rows],i)=>rows.length?Space.row(label,rows.length+' 题','Source40.detail('+i+')',i<2?'tick':'search'):'').filter(Boolean))}
    ${!before?btn('查看解析质量提示','Lab.localReview()','soft'):''}</section>`);
 }
 function detail(k,n=0){
   const [name,items]=checks[k],live=source===Q;
   modal(name,`<div class="studio40"><div class="line40">${btn('返回分类','Source40.inspect('+!live+')')}<span>共 ${items.length} 题</span></div>
      ${items.slice(n,n+16).map(i=>{
        const q=source[i],hint=q.problem||q.audit?.issue||C.invalid(q)||q.section||'';
        return `<details><summary>${esc(q.n)} · ${esc(q.stem.slice(0,66))}<small>${esc(hint)}</small></summary>${question(q)}
          <p>答案　${esc(q.ans||'待补充')}</p><p>${esc(q.exp)}</p>${live?BookView.info(q):''}
          ${live&&(missing(q)||drafts[q.id])?btn('人工核对','dismiss();checkQuestion('+i+')','soft'):live&&Lab.eligible(q,'improve')?btn('只优化这道解析 · 查看费用设置','Lab.selection([Q['+i+']])','soft'):''}</details>`;
      }).join('')}
      <div class="actions40">${n?btn('上一组',`Source40.detail(${k},${n-16})`):''}${n+16<items.length?btn('下一组',`Source40.detail(${k},${n+16})`):''}</div></div>`);
 }
 return {inspect,detail,groups,report,attach,button,preview,step,zoom,caption,saveCost,stratify,actions,split};
})();
