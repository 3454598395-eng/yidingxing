'use strict';
// A read-only index for the currently open sheet. No extra copy of answers,
// notes, assets or history is saved. Jump targets refer to question IDs.
const Continue46=(()=>{
 const normalize=x=>String(x??'').normalize('NFKC').replace(/\s+/g,'').toLowerCase();
 function measure(d){
   const paper=d.mode==='整卷自测',reading=d.mode==='背题';
   let done=0,pending=0,blank=0,flags=0,firstPending,firstBlank,firstFlag;
   for(let i=0;i<d.res.length;i++){
     const r=d.res[i];
     if(r.review40){flags++;firstFlag??=i}
     if(reading)continue;
     if(r.done||paper&&Cards32.started(r))done++;
     else if(Cards32.started(r)){pending++;firstPending??=i}
     else{blank++;firstBlank??=i}
   }
   return {done,pending,blank,flags,firstPending,firstBlank,firstFlag,paper,reading};
 }
 function index(){
   const names=new Map(),lookup=new Map(),rows=[];
   for(const z of state.banks)names.set(z.name,(names.get(z.name)||0)+1);
   state.banks.forEach((z,slot)=>{
     const name=(names.get(z.name)>1?(slot+1)+' · ':'')+z.name;
     for(const d of [z.draft30,...(z.paused31||[])]){
       if(!d?.ids?.length)continue;
       lookup.set(d.ids[d.idx],null);
       rows.push({z,d,name,active:z===b&&z.draft30===d,...measure(d)});
     }
   });
   // Only gather the stems currently shown, even for very large libraries.
   for(const z of state.banks)for(const q of z.rows)if(lookup.has(q.id))lookup.set(q.id,q);
   rows.sort((a,b)=>Number(b.active)-Number(a.active)||b.d.at-a.d.at);
   rows.forEach((x,i)=>{
     const q=lookup.get(x.d.ids[x.d.idx]);
     x.key=i;
     x.title=Sessions31.label(x.d);
     x.sample=q?.stem?.slice(-110)||'题库已更新，继续时会重新核对';
     x.tag=normalize([x.name,x.title,q?.section,q?.stem].join('\n'));
   });
   return rows;
 }
 function item(x){
   const {key,d,done,pending,flags,reading,paper,active}=x,n=d.ids.length;
   const head=x.title+' · 第 '+(d.idx+1)+' / '+n+' 题';
   const foot=reading?'上次读到第 '+(d.idx+1)+' 题':(paper?'已答 ':'已交 ')+done+' / '+n+(paper?' · 未交卷':'')+(pending?' · '+pending+' 待提交':'')+(flags?' · '+flags+' 待复查':'');
   const action=(text,cmd,cls)=>`<button type="button" data-id="${key}" data-go="${cmd}" class="${cls}">${text}</button>`;
   const facts=`<span class="title46">${esc(x.title)}<time>${esc(Sessions31.clock(d.at))}</time></span>
     <span class="bank46">${esc(x.name)} · 第 ${d.idx+1} 题</span>
     <span class="stem46">${esc(x.sample)}</span>
     <span class="stat46">${esc(foot)}</span>`;
   const shortcuts=[];
   if(pending&&x.firstPending!==d.idx)shortcuts.push(action('查看待提交 '+icon('next',13),'firstPending','link46'));
   if(flags&&x.firstFlag!==d.idx)shortcuts.push(action('回到标记题 '+icon('next',13),'firstFlag','link46'));
   if(paper&&x.blank&&x.firstBlank!==d.idx)shortcuts.push(action('从未答题继续 '+icon('next',13),'firstBlank','link46'));
   return `<article class="entry46 ${active?'active46':''}">
     <div class="line46">${active?' <div class="main46">'+facts+'</div>':action(facts,'resume','run31-pick')}
       <button type="button" data-id="${key}" data-go="remove" class="run31-remove" aria-label="移除${esc(head+'，'+x.name)}">${icon('bin46',18)}</button></div>
     ${active?action('继续第 '+(d.idx+1)+' 题 '+icon('arrow',16),'resume','primary'):''}
     ${shortcuts.length?'<div class="short46">'+shortcuts.join('')+'</div>':''}</article>`;
 }
 function enter(x,cmd){
   const {z,d}=x,slot=state.banks.indexOf(z);
   if(slot<0||state.exam||page==='练习'||(z.draft30!==d&&!z.paused31?.includes(d)))return;
   const target=cmd==='resume'?null:d.ids[x[cmd]];
   if(cmd!=='resume'&&!target)return;
   const switched=z!==b;
   if(switched){state.i=slot;b=z;Q=z.rows;z.recent40=Date.now();resetReview();aiIndex=0}
   if(z.draft30===d)Practice30.resume(true,false,switched,target);
   else Sessions31.select(d.token,true,target);
 }
 const fields=['draft30','paused31','pos','round','studyPos'];
 function snapshot(z){
   const saved=fields.map(k=>z[k]);
   return ()=>fields.forEach((k,i)=>{if(saved[i]===undefined)delete z[k];else z[k]=saved[i]});
 }
 function edit(v,x){
   if(state.exam||page==='练习'||v.busy)return;
   const prev=v.undo.at(-1),z=x?.z||prev?.z;
   if(!z||!state.banks.includes(z))return;
   const restore=snapshot(z);
   if(x){
     const {d}=x;
     if(z.draft30!==d&&!z.paused31?.includes(d))return;
     if(!confirm('移除「'+x.name+'」的'+x.title+'进度？未提交的作答会一起移除，已计分记录和笔记保留。关闭进度页前可撤销。'))return;
     // Copy only the array of references, so undo retains the exact order.
     if(z.paused31)z.paused31=z.paused31.slice();
     if(z.draft30===d)Sessions31.pop(z);
     else{z.paused31.splice(z.paused31.indexOf(d),1);if(!z.paused31.length)delete z.paused31}
     if(!d.mode){delete z.pos;delete z.round}
     if(d.mode==='背题'&&z.draft30?.mode!=='背题')delete z.studyPos;
   }else prev.restore();
   const ok=()=>{
     if(x)v.undo.push({z,restore,name:x.title});else v.undo.pop();
     v.busy=false;
     if(v.root.isConnected){
       render('首页');open(v);
     }else if(page==='首页'&&$('overlay').hidden)render('首页');
   };
   const fail=()=>{restore();v.busy=false;v.root.inert=false;toast('进度保存失败，已恢复原状')};
   if(!db)return ok();
   v.busy=true;v.root.inert=true;
   const tx=save();
   if(!tx)return fail();
   tx.addEventListener('complete',ok,{once:true});tx.addEventListener('abort',fail,{once:true});
 }
 function open(prev){
   if(state.exam||page==='练习')return;
   const rows=index(),undo=prev?.undo||[];
   if(!rows.length&&!undo.length)return Practice30.open();
   const filters=[['all','全部'],['pending','待提交'],['flags','待复查'],['paper','未交卷']].filter(([k])=>k==='all'||rows.some(x=>x[k]));
   const show=rows.length>1&&filters.length>1;
   const v={rows,undo,filter:show&&filters.some(([k])=>k===prev?.filter)?prev.filter:'all',at:prev?.at||0};
   const search=rows.length>=4||!!prev?.query;
   modal('练习进度',`<div id="continue46" class="runs31">
     ${undo.length?'<div class="undo46" role="status"><span>已移除'+esc(undo.at(-1).name)+'进度</span><button data-go="undo" type="button">撤销</button></div>':''}
     ${search?'<label class="search46">'+icon('search',18)+'<input type="search" autocomplete="off" placeholder="题库、模式或停留题干" aria-label="搜索练习进度"></label>':''}
     ${show?'<div role="group" aria-label="筛选练习" class="filter46">'+filters.map(([k,s])=>'<button type="button" data-key="'+k+'">'+s+'</button>').join('')+'</div>':''}
     <div class="list46"></div>
     <div class="bottom46"></div></div>`);
   v.root=$('continue46');
   if(search)v.root.parentElement.classList.add('lookup46');
   const list=v.root.querySelector('.list46'),input=v.root.querySelector('input');
   if(input)input.value=prev?.query||'';
   function paint(){
     v.query=input?.value||'';
     const query=normalize(v.query),hits=rows.filter(x=>(v.filter==='all'||x[v.filter])&&(!query||x.tag.includes(query)));
     v.at=Math.max(0,Math.min(v.at,Math.floor((hits.length-1)/6)*6));
     for(const btn of v.root.querySelectorAll('[data-key]'))btn.setAttribute('aria-pressed',String(btn.dataset.key===v.filter));
     const visible=hits.slice(v.at,v.at+6),current=visible.find(x=>x.active);
     const pager=hits.length>6?`<div class="pages46"><button data-go="prev" ${!v.at?'disabled':''}>上一页</button><span>${v.at/6+1} / ${Math.ceil(hits.length/6)}</span><button data-go="next" ${v.at+6>=hits.length?'disabled':''}>下一页</button></div>`:'';
     list.innerHTML=hits.length?visible.map(item).join('')+pager:`<div class="empty46" role="status">${rows.length?'没有符合条件的练习<button data-go="clear">清除筛选</button>':'已没有进行中的练习'}</div>`;
     const seq=current?.d.mode&&!b.paused31?.some(x=>!x.mode);
     v.root.querySelector('.bottom46').innerHTML=current?btn('重新开始本组','Practice30.resume(false,true)')+(seq?btn('从题库顺序练习','start()'):''):'';
   }
   v.root.onclick=e=>{
     const el=e.target.closest('button');if(!el||v.busy)return;
     const {go,key,id}=el.dataset;
     if(key||['next','prev','clear'].includes(go)){
       if(go==='clear'&&input)input.value='';
       if(go==='prev'||go==='next')v.at+=go==='prev'?-6:6;
       else{v.filter=key||'all';v.at=0}
       paint();v.root.parentElement.scrollTop=0;
       if(!key)v.root.querySelector('.list46 button,input,button[data-key=all]')?.focus({preventScroll:true});
     }else if(go==='undo'||go==='remove')edit(v,rows[id]);
     else if(go&&rows[id])enter(rows[id],go);
   };
   v.root.back46=()=>{
     if(v.busy)return true;
     if(input?.value){input.value='';v.at=0}
     else if(v.filter!=='all'){v.filter='all';v.at=0}
     else return false;
     paint();v.root.parentElement.scrollTop=0;return true;
   };
   if(input)input.oninput=()=>{v.at=0;paint()};
   paint();
 }
 function mark(r){
   const on=!!r.review40,label=on?'移除复查标记':'标为待复查';
   return `<button type="button" class="round flag46" aria-label="${label}" title="${label}" aria-pressed="${on}" onclick="Continue46.toggle(this)">${icon('flag46',20,on)}</button>`;
 }
 function toggle(el){
   if(page!=='练习'||!Modes34.paper(session)||!$('overlay').hidden||!el?.isConnected)return;
   if(session.end&&Date.now()>=session.end)return finish();
   const r=session.res[idx];
   r.review40=!r.review40;
   const next=r.review40?'移除复查标记':'标为待复查';
   el.title=next;el.setAttribute('aria-label',next);el.setAttribute('aria-pressed',String(r.review40));
   el.innerHTML=icon('flag46',20,r.review40);
   Practice30.change();Flow.buzz('select');
   toast(r.review40?'已标记，交卷前可复查':'已取消复查标记');
 }
 return {measure,open,mark,toggle,back:()=>$('continue46')?.back46?.()};
})();
