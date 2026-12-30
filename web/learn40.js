'use strict';
const Learn40=(()=>{
 const {row,list,info}=Space;
 let units=[];
 function setup(){
   units=[...new Set(Q.map(q=>q.section).filter(Boolean))];
   modal('边做边学',`<div class="studio40"><div class="band40"><b>每组最多 10 题</b>${info('先做未练题。答错后，下一题尽量安排同考点或同章的现有题。无模型调用。')}</div>
    <select aria-label="选择章节" id="learnSection40"><option value="-1">全部章节</option>${units.map((s,i)=>`<option value="${i}">${esc(s)}</option>`).join('')}</select>
    <label class="line40">提交前可展开提示<input type="checkbox" id="learnHint40" checked></label>
    <label class="line40">答错后安排巩固<input type="checkbox" id="learnNext40" checked></label>
    ${big('开始这一组','Learn40.go()')}</div>`);
 }
 function go(){
   const section=units[+$('learnSection40').value];
   const sets=Flow.packets(Q).filter(g=>g.every(q=>valid(q)&&(!section||q.section===section)));
   sets.sort((a,b)=>Number(a.every(q=>q.r))-Number(b.every(q=>q.r)));
   const rows=Flow.assemble(sets.flat(),false,10);
   if(!rows.length)return toast('当前范围没有可用题组，或病例组超过 10 题');
   start('边做边学',0,rows,{hint40:$('learnHint40').checked,adapt40:$('learnNext40').checked});
 }
 function adapt(q,r){
   if(session.mode!=='边做边学'||!session.options.adapt40||r.ok!==false||!(q.section||q.topic))return;
   const rows=session.rows,res=session.res;
   const n=idx+1;
   if(!rows[n]||res[n].done||Cards32.started(res[n])||rows[n].caseTag||rows[n].material)return;
   const match=y=>q.topic&&y.topic===q.topic?2:q.section&&q.section===y.section?1:0;
   let at=n;
   for(let i=n+1;i<rows.length;i++)if(!res[i].done&&!Cards32.started(res[i])&&!rows[i].caseTag&&!rows[i].material&&match(rows[i])>match(rows[at]))at=i;
   if(at!==n){
     for(const items of [rows,res])[items[n],items[at]]=[items[at],items[n]];
     Practice30.prepare(session);save();
   }
   if(match(rows[n]))r.follow40=true;
 }
 function mount(main){
   if(page!=='练习'||!session)return;
   const q=session.rows[idx],r=session.res[idx],pane=main.querySelector('.v-source'),area=main.querySelector('.q-reader');
   if(!area)return;
   if(pane){
     let base=null;
     const length=e=>Math.hypot(e.touches[0].pageX-e.touches[1].pageX,e.touches[0].pageY-e.touches[1].pageY);
     pane.addEventListener('touchstart',e=>{if(e.touches.length===2)base={d:length(e),size:parseFloat(getComputedStyle(pane).fontSize)}},{passive:true});
     pane.addEventListener('touchmove',e=>{
       if(!base||e.touches.length!==2||!base.d)return;
       e.preventDefault();e.stopPropagation();
       const px=Math.min(26,Math.max(13,Math.round(base.size*length(e)/base.d)));
       pane.style.setProperty('font-size',px+'px','important');(state.appearance??={}).font0=px;
     },{passive:false});
     pane.addEventListener('touchend',()=>{if(base){base=null;save()}},{passive:true});
     if(q.caseTag||q.material){
       let a=idx,b=idx;const same=t=>t&&(q.caseTag?t.caseTag===q.caseTag:t.material===q.material);
       while(same(session.rows[a-1]))a--;while(same(session.rows[b+1]))b++;
       if(a<b)main.querySelector('.v-reading')?.insertAdjacentHTML('afterbegin',`<small class="caseIndex40">共用 <span>${idx-a+1}/${b-a+1}</span></small>`);
     }
   }
   if(Modes34.paper(session))return;
   const target=area.querySelector('.sheet,textarea,.q-feedback');
   if(session.mode==='边做边学'&&target&&!r.done){
     const tag=String(q.topic||q.section||'');
     const tip=q.note||tag||'先读完设问，再划出关键条件。';
     target.insertAdjacentHTML('beforebegin',`<div class="prompt40">${session.options.hint40?`<details><summary>看提示</summary><p>${esc(tip)}</p></details>`:''}${btn('随题笔记','notes()')}${btn('查资料','Library30.fromPractice()')}</div>`);
   }
   if(r.follow40)area.querySelector('.q-feedback')?.insertAdjacentHTML('afterbegin','<p class="fine40">下一题继续巩固这个考点或章节</p>');
   if(!r.done&&q.kind==='short'&&valid(q)&&target){
     target.insertAdjacentHTML('afterend',`<div class="actions40">${btn('逐点背诵','Learn40.memory()','soft')}${btn('手写草稿','Learn40.pad()','soft')}</div>`);
   }
   if(r.done&&pane){
     const text=pane.firstElementChild?.textContent||'',ex=q.exp||'';
     const pieces=[...new Set((ex.match(/\d+(?:\.\d+)?\s*(?:岁|年|月|天|小时|分钟|mg|g|mmHg|mmol\/L|℃|%)/gi)||[]).filter(t=>text.includes(t)))].slice(0,6);
     const fb=area.querySelector('.q-feedback');
     if(fb&&pieces.length)fb.insertAdjacentHTML('beforeend','<div class="actions40">'+pieces.map((s,i)=>btn('定位 '+esc(s),'Learn40.locate('+text.indexOf(s)+','+s.length+')','soft')).join('')+'</div>');
   }
 }
 function locate(at,length){
   const node=document.querySelector('main .v-source > div');if(!node)return;
   const it=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
   while(it.nextNode()){
     const t=it.currentNode;if(at>=t.length){at-=t.length;continue}
     const range=document.createRange();range.setStart(t,at);range.setEnd(t,Math.min(t.length,at+length));
     window.getSelection().removeAllRanges();window.getSelection().addRange(range);
     const pane=node.closest('.v-source');pane.scrollBy({top:range.getBoundingClientRect().top-pane.getBoundingClientRect().top-32,behavior:Space.motion()?'smooth':'instant'});break;
   }
 }
 const parts=q=>q.ans.split(/[\n；;]+|(?=[①-⑨])/).filter(s=>s.trim()).slice(0,80);
 function memory(random=false,all=false){
   if(Modes34.paper(session))return;
   const q=session.rows[idx],xs=parts(q),v=state.recall40?.[q.id],known=v?.ans===q.ans?v.done:[];
   let order=xs.map((_,i)=>i).filter(i=>all||!known.includes(i));if(random)Study.shuffle(order);
   const answer=session.res[idx].v;
   modal('逐点背诵',`<div class="studio40"><b>${esc(q.stem)}</b>${answer?`<div class="band40"><small>我的回答</small>${esc(answer)}</div>`:''}
      <div class="actions40">${btn('原文顺序','Learn40.memory()')}${btn('随机抽查','Learn40.memory(true)')}${btn('查看全部','Learn40.memory(false,true)')}</div>
      ${!order.length?info('全部要点已记住。可以查看全部，重新勾选。'):''}
      ${order.map(i=>`<details><summary>第 ${i+1} 点 · ${xs[i].length>8?esc(xs[i].slice(0,3))+'…'+esc(xs[i].slice(-2)):'点按揭晓'}</summary><p>${esc(xs[i])}</p><label class="line40">记住了<input type="checkbox" ${known.includes(i)?'checked':''} onchange="Learn40.mark(${i},this.checked)"></label></details>`).join('')}
      ${info('勾选只影响背诵清单。对照参考答案后再自行判分。')+btn('对照全部并自评','Study.selfGrade()','soft')}</div>`);
 }
 function mark(i,on){
   const q=session.rows[idx],map=state.recall40??={},v=map[q.id];
   const done=new Set(v?.ans===q.ans?v.done:[]);if(on)done.add(i);else done.delete(i);map[q.id]={ans:q.ans,done:[...done]};save();
 }
 const ink=new WeakMap();
 function pad(){
   if(Modes34.paper(session))return;
   const r=session.res[idx];
   modal('手写草稿',`<div class="studio40"><small>${esc(session.rows[idx].stem)}</small><canvas id="pad40" style="width:100%;aspect-ratio:1;background:#fff;border-radius:18px;touch-action:none" width="1200" height="1200"></canvas>${info('用于这次作答的临时草稿，不自动判分，离开练习后不保留。')}<div class="actions40">${btn('撤销一笔','Learn40.undo()')}${btn('返回作答','dismiss()','soft')}</div></div>`);
   const pad=$('pad40'),c=pad.getContext('2d'),strokes=ink.get(r)||[];ink.set(r,strokes);
   c.strokeStyle='#28384e';c.lineWidth=5;c.lineCap='round';c.lineJoin='round';
   function draw(pts){c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);c.stroke()}
   strokes.forEach(draw);let pointer;
   function point(e){const rect=pad.getBoundingClientRect();return [(e.clientX-rect.left)*1200/rect.width,(e.clientY-rect.top)*1200/rect.height]}
   pad.onpointerdown=e=>{if(pointer!=null)return;pad.setPointerCapture(e.pointerId);pointer=e.pointerId;strokes.push([point(e)])};
   pad.onpointermove=e=>{if(e.pointerId!==pointer)return;const points=strokes.at(-1);points.push(point(e));draw(points.slice(-2))};
   pad.onlostpointercapture=()=>{pointer=null};
 }
 function undo(){ink.get(session.res[idx])?.pop();pad()}
 function nav(){
   return `<details class="loc40"><summary>按原题号跳转</summary><input aria-label="原题号" type="search" oninput="Learn40.lookup(this.value)" placeholder="原题号或题干"><div id="lookup40"></div></details>`;
 }
 function lookup(s){
   const out=[];if(s.trim())session.rows.some((q,i)=>{
     if(String(q.n)===s.trim()||q.stem.includes(s.trim()))out.push(btn(esc(q.n+' · '+q.stem.slice(0,42)),'Edition.seek('+(i+1)+')','wide'));
     return out.length===8;
   });
   $('lookup40').innerHTML=out.join('')||'';
 }
 return {setup,go,mount,adapt,memory,mark,pad,undo,locate,nav,lookup};
})();
