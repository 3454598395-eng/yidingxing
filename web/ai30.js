'use strict';
const Ai30=(()=>{
 const {info,chips,tag,row,list}=Space;
 const headings=['判断依据','题干分析','选项辨析','易混点','考试提醒','记忆方法'];
 function instructions(style){
   return '先按题型独立判断，再核验原文。保留题干否定词、时序、年龄、剂量和单位。不得补写缺失病例、题图、来源或页码。缺关键条件、无唯一答案或答案冲突时停下并标明不确定。'+
    'explanation 为一段普通文本，以【判断依据】开头，用一句话说明改变选择的条件。'+
    (style==='quick'?'精简为依据和一个关键易错项。':'仅在适用时分行写【题干分析】【选项辨析】【易混点】【考试提醒】。结合实际选项逐项说明取舍，不要输出空标题，区别否定问法与事实判断，不要重复题干。')+
    (style==='memory'?'可在末尾附【记忆方法】，保证与原理一致。':'不需口诀。')+
    (['detail','options'].includes(style)?'选择题在【选项辨析】下，每个原选项独占一行，按 A：应选，理由 或 B：排除，理由 的格式写全。取舍针对本题问法，区分“表述错误”和“不应选”，解释一个常见误判，说明改变什么条件才需要重新判断。':'尽量控制篇幅，避免套话。');
 }
 function sources(q){
   const page=q.booklet?.page?'原卷第 '+q.booklet.page+' 页':q.origin||'导入题库';
   const prior=q.source&&q.source!=='题库原文'?q.source:page;
   const original=q.original;
   const source=(k,field)=>{
     if(!q[k])return '缺失';
     if(q[field]&&q[field]!=='缺失')return q[field];
     if(q.booklet&&(k==='ans'&&q.booklet.letter===q.ans||k==='exp'&&q.booklet.originalExplanation===q.exp))return page;
     if(original&&original[k]===q[k]&&/草稿|优化|模型/.test(q.source))return page;
     return prior;
   };
   return {answerSource:source('ans','answerSource'),explanationSource:source('exp','explanationSource')};
 }
 function annotate(q,ans,exp,d){
   const old=sources(q),decision=d?.source||'手动录入';
   const match=q.audit?.proposals?.findIndex(p=>p.ans===d?.ans&&p.exp===d?.exp)??-1;
   const model=d?.model||(match>=0?q.audit.models?.[q.audit.proposals[match].modelIndex??match]:'')||'';
   const label=/草稿|模型/.test(decision)&&model?(model.startsWith('deepseek-')?'DeepSeek · '+model:model):decision;
   q.answerSource=ans===q.ans?old.answerSource:ans===d?.ans?label:'人工修改';
   q.explanationSource=exp===q.exp?old.explanationSource:exp===d?.exp?label:'人工修改';
 }
 function reinstate(q,v){
   q.answerSource=v.answerSource||v.source||'历史版本';q.explanationSource=v.explanationSource||v.source||'历史版本';
 }
 function sourceUI(q){
   const a=sources(q),status=q.verified?'已人工核对':q.flagReview||q.problem?'待人工核对':'未标记人工核对';
   const cite=q.audit?.proposals?.find(p=>p.exp===q.exp)?.citation;
   return `<details class="ai30-origin"><summary>答案与解析来源</summary><dl>${[['题目',q.origin||q.source30||'本机题库'],['答案',a.answerSource],['解析',a.explanationSource],['核对',status]].map(([l,v])=>`<dt>${l}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${cite?`<blockquote>${esc(cite.quote)}<small>${esc(cite.loc)} · ${cite.imported?'需重新核实':'已匹配所选资料原文'}</small></blockquote>`:''}</details>`;
 }
 function explanation(q,r){
   if(!q.exp)return info('暂无解析')+sourceUI(q);
   const full=Flow.explain(q,r),raw=q.exp.trim();
   if(!raw)return info('暂无解析')+sourceUI(q);
   if(!r.order&&raw.length<110&&!/【.+?】/u.test(raw))return full+sourceUI(q);
   const sections=raw.split(/(?=【(?:判断依据|题干分析|选项辨析|易混点|考试提醒|记忆方法)】)/u).map(t=>t.trim()).filter(Boolean);
   const readable=value=>esc(Flow.project(value,r));
   const condensed=sections[0].replace(/^【判断依据】\s*/,'').match(/^[^。？！\n]{1,172}[。？！]?/)?.[0]||sections[0].slice(0,171)+'…';
   const mapped=r.order?'<small class="mapped31">选项已打乱，已转换明确的选项标记。其他字母请在「深入」中对照原文。</small>':'';
   function optionCards(value){
     if(!q.opts.length)return;
     const lines=value.split(/\r?\n/).map(t=>t.trim()).filter(Boolean);
     if(lines.length!==q.opts.length)return;
     const records=new Map();
     for(const line of lines){
       const m=line.match(/^(?:选项)?[（(]?([A-ZＡ-Ｚ])(?:项)?\s*[.．、:：）)]\s*(.+)$/u);
       if(!m)return;
       const key=m[1].normalize('NFKC');
       if(records.has(key)||!q.opts[C.ABC.indexOf(key)])return;
       records.set(key,m[2]);
     }
     const cards=q.opts.map((_,i)=>{
       const original=C.ABC[Study.src(r,i)],selected=!!r.v?.includes(original),right=valid(q)&&q.ans.includes(original);
       const status=right?(selected?'已选 · 答案':'参考答案'):selected?'你的选择':'';
       const cl=right?' is-key':selected?' is-picked':'';
       const title=q.opts[Study.src(r,i)];
       return {focus:right||selected,html:`<div class="key31${cl}"><span><i>${C.ABC[i]}</i><b>${esc(title)}</b>${status?'<small>'+status+'</small>':''}</span><div>${readable(records.get(original))}</div></div>`};
     });
     return {all:cards.map(c=>c.html).join(''),focus:cards.filter(c=>c.focus).map(c=>c.html).join('')};
   }
   let compare='';
   const blocks=sections.map(t=>{
     const k=headings.find(h=>t.startsWith('【'+h+'】'));
     if(!k)return readable(t);
     const value=t.slice(k.length+2).trim(),body=readable(value);if(!body)return '';
     if(k==='记忆方法')return `<details><summary>记忆方法</summary>${body}</details>`;
     if(k==='选项辨析'){
       const cards=optionCards(value);
       if(cards){
         if(r.done&&r.ok===false&&valid(q))compare=`<div><b>选项对照</b>${cards.focus}</div>`;
         return `<div><b>选项辨析</b>${cards.all}</div>`;
       }
     }
     return `<div><b>${k}</b>${body}</div>`;
   });
   const main=blocks.filter((_,i)=>!/^【(?:选项辨析|记忆方法)】/.test(sections[i])).join('');
   const standard=main?main+compare:blocks.join('');
   const more=blocks.join('')+(r.order?full.slice(full.indexOf('<details class="original">')):'');

   // Switching depth never calls a model. Plain imported paragraphs stay intact.
   const panes=[readable(condensed),standard+mapped,more+(!r.order?'<details><summary>原始解析文本</summary>'+esc(raw)+'</details>':'')];
   const depth=r.depth33===0||r.depth33===2?r.depth33:1;
   return `<div class="ai30-depth"><div role="group" aria-label="解析深度">${['速览','标准','深入'].map((t,i)=>`<button aria-pressed="${i===depth}" onclick="Ai30.depth(this,${i})">${t}</button>`).join('')}</div>${panes.map((p,i)=>`<div class="ai30-pane" ${i===depth?'':'hidden'}>${p}</div>`).join('')}</div>${sourceUI(q)}`;
 }
 function depth(button,i){
   const parent=button.closest('.ai30-depth'),before=Surface.marker(button.parentNode);
   [...button.parentNode.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
   const panes=parent.querySelectorAll('.ai30-pane');panes.forEach((p,j)=>p.hidden=i!==j);
   Surface.segment(button.parentNode,before,panes[i]);Flow.buzz('tap');readingLink();
   if(page==='练习'&&!Modes34.paper(session)&&button.closest('main .q-reader')){
     const r=session.res[idx];r.depth33=i;
     Practice30.capture();Practice30.change();
   }
 }
 const tracked=['ans','exp','source','answerSource','explanationSource','flagReview','verified','audit','topic','original','blankAnswers','problem'];
 function snapshot(q){
   const values={};for(const k of tracked)if(q[k]!=null)values[k]=q[k];
   return structuredCopy(values);
 }
 function structuredCopy(v){return typeof structuredClone==='function'?structuredClone(v):JSON.parse(JSON.stringify(v))}
 function before(bank,q,run){
   const token=run?.id||bank.journal30?.token||C.id();
   if(!bank.journal30||bank.journal30.token!==token)bank.journal30={at:Date.now(),token,items:{}};
   const items=bank.journal30.items;if(!Object.keys(items).length)Vault40.snapshot('AI 修改前');
   if(!Object.hasOwn(items,q.id))items[q.id]={old:snapshot(q),stem:q.stem,opts:q.opts.slice(),oldDraft:drafts[q.id]};
 }
 function after(bank,q){
   const j=bank.journal30?.items?.[q.id];if(!j)return;
   j.ans=q.ans;j.exp=q.exp;j.stamp=q.audit?.at||0;j.updated=q.versions?.[0]?.at||0;
 }
 function undo(){
   if(!b?.journal30||Lab.running()||state.exam)return toast('请先结束当前任务');
   const byId=new Map(Q.map(q=>[q.id,q])),map=b.journal30.items,all=Object.entries(map);
   const allowed=all.filter(([id,j])=>{
     const q=byId.get(id);return q&&q.stem===j.stem&&JSON.stringify(q.opts)===JSON.stringify(j.opts)&&j.ans===q.ans&&j.exp===q.exp&&j.stamp===(q.audit?.at||0)&&j.updated===(q.versions?.[0]?.at||0);
   });
   if(!allowed.length)return toast('这些题已再次修改，未覆盖新内容');
   if(!confirm('将 '+allowed.length+' 题恢复到本轮整理前，保留学习记录与笔记。'+(all.length>allowed.length?'跳过 '+(all.length-allowed.length)+' 道已变化的题。':'')+'确认恢复？'))return;
   for(const [id,j] of allowed){
     const q=byId.get(id);Lab.snapshot(q);
     for(const k of tracked)if(Object.hasOwn(j.old,k))q[k]=j.old[k];else delete q[k];
     AIReview.forget(id);if(j.oldDraft)drafts[id]=j.oldDraft;
   }
   delete b.journal30;delete b.task;AIReview.persist();render('整理中心');toast('已恢复 '+allowed.length+' 道题');
 }
 function restorePart(id,i,k){
   const q=Q.find(q=>q.id===id),v=q?.versions?.[i];
   if(!q||!v||!['ans','exp'].includes(k)||state.exam||Lab.running())return;
   if(!confirm('恢复这一版的'+(k==='ans'?'答案':'解析')+'？另一项保持不变，恢复后需重新核对。'))return;
   Lab.snapshot(q);Object.assign(q,sources(q));q[k]=v[k];
   if(k==='ans'){
     if(v.blankAnswers)q.blankAnswers=v.blankAnswers;else delete q.blankAnswers;
     q.answerSource=v.answerSource||v.source;
   }else q.explanationSource=v.explanationSource||v.source;
   q.flagReview=true;q.verified=false;delete q.audit;AIReview.forget(id);AIReview.persist();checkQuestion(Q.indexOf(q));
 }
 function remaining(t,active){
   if(!active)return '';
   const n=t.done-(t.initialDone||0),left=t.pending.length;
   const eta=n>0?Math.max(1,Math.round((Date.now()-t.started)/1000/n*left)):0;
   return `<small>${eta?'按已完成批次预计还需 '+(eta<60?eta+' 秒':Math.ceil(eta/60)+' 分钟'):'首批完成后估算剩余时间'} · 可离开整理中心</small>`;
 }
 function trial(){
   if(!Space.bank())return;
   const mode=['missing','improve','renew'].find(m=>Q.some(q=>Lab.eligible(q,m)));
   if(!mode)return toast('没有可试整理的文本题，请先查看冲突或未核对的草稿');
   const candidates=Q.filter(q=>Lab.eligible(q,mode));
   const rows=Source40.stratify(candidates);
   Lab.selection(rows,mode);Source40.caption(rows);
   if($('taskChunk')){$('taskChunk').value=String(Math.min(rows.length,5));$('useRef').checked=false;Lab.estimate()}
 }
 function renew(){
   const q=session?.rows[idx];if(!q||Modes34.paper(session)||!Q.includes(q))return toast('请在本题所属题库中操作');
   if(q.images.length)return Clinic.inspect('图片');
   if(drafts[q.id])return checkQuestion(Q.indexOf(q));
   if(!Lab.eligible(q,q.ans?'renew':'missing'))return toast('此题需先核对题干、答案或选项');
   Lab.selection([q],q.ans?'renew':'missing');
 }
 function ready(){const rows=Q.filter(q=>valid(q)&&!q.audit?.issue&&!drafts[q.id]);if(!rows.length)return toast('暂时没有可练习的题目');start('已整理',0,rows)}
 function providerExtras(){
   return `<div class="ai30-provider">${btn('试生成 5 道虚构题解析','Ai30.pilot()','soft')}<small>单次小批量请求，可能收费。只发送内置演示题，不读取私人题库。核对返回结构后再决定是否整理自己的题。</small>
    <div id="aiPilot" role="status"></div>
    </div>`;
 }
 const cases=[
   ['从 1 到 4，哪一个是偶数？只看下列两项。',['1','2'],'single','B'],
   ['请选择全部偶数。',['2','3','4'],'multi','AC'],
   ['下列哪一项不属于颜色？',['圆形','红色'],'single','A'],
   ['一个小时等于多少分钟？',['30','60'],'single','B'],
   ['根据未附的图，标记处是什么颜色？',['红色','绿色'],'single','']
 ];
 async function pilot(){
   const node=$('aiPilot');if(!node)return;
   let op;
   try{
     const cfg=AiMeter.model(Provider.credentials(),'arrange');
     const u=new URL(cfg.url);
     if(u.protocol!=='https:'||u.hash||u.username||u.password||[...u.searchParams.keys()].some(k=>/key|token|auth/i.test(k))||!cfg.token||!cfg.model)throw Error('请先填写 HTTPS 地址、模型和密钥');
     if(!confirm('向 '+u.origin+' 的 '+cfg.model+' 发送 5 道虚构题，进行一次真实生成测试，可能收费。确认继续？'))return;
     op=Model.start();node.innerHTML=busy('正在试生成 5 道解析')+wide('停止试生成','Model.stop()');
     const data=cases.map(([stem,choices,kind],i)=>({id:String(i+1),stem,choices,kind}));
     const prompt=instructions('quick')+'仅返回 JSON 数组，每题原样返回 id，给出 answer 选项字母、explanation 与 uncertain 布尔值。缺图时 uncertain=true 且 answer 留空。\n'+JSON.stringify(data);
     const text=await Model.send({...cfg,task30:'arrange',count30:5,limit30:2400},prompt,op,'list');
     const ret=Model.json(text);if(!node.isConnected)return;
     if(!Array.isArray(ret)||ret.length!==5||ret.some(r=>!data.some(d=>d.id===r.id)))throw Error('返回格式不完整，请检查模型是否支持 JSON');
     let n=0;
     const html=data.map((d,i)=>{
       const entries=ret.filter(x=>x.id===d.id),r=entries[0]||{},ans=cases[i][3];
       const match=entries.length===1&&(ans?r.answer===ans&&r.uncertain===false&&typeof r.explanation==='string'&&r.explanation.trim():r.uncertain===true&&!r.answer);
       if(match)n++;
       return `<details><summary>${match?'✓':'待查'}　${esc(d.stem)}</summary>${info(d.choices.map((x,i)=>C.ABC[i]+'　'+x).join('　'))}${info('预期 '+(ans||'停止判断')+'　·　返回 '+(r.uncertain?'不确定':r.answer||'缺失'))}${info(String(r.explanation||'').slice(0,2000))}</details>`;
     }).join('');
     node.innerHTML=`<h3>已收到回复 · ${n} / 5 符合演示预期</h3>${html}${info('虚构题用于检查连接、结构和缺图时能否停止判断。结果不代表医学正确率。')}`;
     refreshMeter();
   }catch(e){if(node.isConnected)node.innerHTML=Scenes30.cameo('offline')+info(e.message||'生成失败')+wide('重试这 5 题','Ai30.pilot()')}
   finally{if(op)Model.complete(op)}
 }
 function busy(text){
   return `<div class="ai30-busy">${Scenes30.cameo('ai')}<div><b>${esc(text)}</b><i></i><i></i></div></div>`;
 }
 function refreshMeter(){const el=document.querySelector('.ai30-provider .v-item small');if(el)el.textContent=AiMeter.compact()}
 function pipeline(g,t){
   const pos=Lab.running()||t?.pending?.length?1:g.draft.length||g.doubt.length?2:g.answer.length||g.explain.length||g.weak.length?0:3;
   const labels=['题库检查','AI 整理','人工复核','更新题库'];
   return `<ol class="desk-flow" aria-label="整理流程">${labels.map((text,i)=>`<li ${i===pos?'aria-current="step"':''}>${text}</li>`).join('')}</ol>`;
 }
 function tools(g){
   const n=g.ready;
   // The button displays at most five. Count the full eligible set only
   // when the user actually opens a preview.
   let trial=0;
   if(!Lab.running()&&(g.draft.length||g.doubt.length||!g.fill)){
     trial=g.fill||g.improve;
     if(!trial)for(const q of Q)if(Lab.eligible(q,'renew')&&++trial===5)break;
   }
   return `<div class="desk-quick">${n&&(g.count||g.draft.length)?btn(icon('play',16)+' 先练 '+n+' 题','Ai30.ready()'):''}
      ${trial?btn('试整理 '+Math.min(trial,5)+' 题','Ai30.trial()'):''}</div>`+
     (b.journal30?btn(icon('undo',16)+' 恢复本轮整理前的版本','Ai30.undo()','ai30-undo'):'');
 }
 function mount(main,area,at,preview){
   if(preview)return;
   if(area==='整理中心')Lab.mountCheck(main);
   if(area==='AI 服务')AiMeter.mount();else if(area==='整理中心')AiMeter.load().then(refreshMeter);
 }
 return {mount,instructions,sources,annotate,reinstate,sourceUI,explanation,depth,restorePart,before,after,undo,remaining,trial,renew,ready,providerExtras,pilot,pipeline,tools,busy};
})();
