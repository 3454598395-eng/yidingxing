'use strict';
const Forest44=(()=>{
 const M=ForestModel44,group=M.captions,tree=GroveModel.trees;
 const names=['答对的题','错题红枫','用时青竹','收藏银杏'];
 const src=(kind,cls='')=>`<img draggable="false" alt="" class="${cls}" src="${GroveArt.image(kind)}">`;
 const art=()=>`<span class="f44-friend" aria-hidden="true">${Dream43.portrait(true)}</span>`;
 const current=()=>$('forest44')?.view44;
 const format=ms=>{
   if(ms>0&&ms<1000)return '不足 1 秒';
   const t=Math.floor(ms/1000),m=Math.floor(t/60);
   return m&&t%60===0&&m<60?m+' 分钟':m>=60?Math.floor(m/60)+' 小时 '+m%60+' 分'+(t%60?' '+t%60+' 秒':''):m?m+' 分 '+t%60+' 秒':t+' 秒';
 };
 // Display complete seconds worked, but round up how long is left.
 const remaining=s=>format(Math.ceil((M.block-s.elapsed%M.block)/1000)*1000);
 function home(){
   // Never walk the question bank while changing tabs.
   const count=b&&state.log?.length?Spring40.summary().rightToday:0;
   const label=count?'今天答对 '+count+' 题':state.log?.length?'查看成长':'答题种树';
   return `<div class="forests44">${Grove35.home()}<button type="button" class="f44-home" onclick="Forest44.open()">
     <span class="f44-garden" aria-hidden="true">${src(1)}${src(2)}</span>
     <span><b>做题森林</b><small>${label}</small></span>${icon('next',13)}</button></div>`;
 }
 function link(){
   const counted=session?.res.filter(M.gradedAnswer)||[];
   const wrong=counted.filter(x=>!x.ok).length,back=returning();
   if(back){
     const hit=counted.length-wrong;
     const note=hit?(back.f===1?'订正了 '+hit+' 道错题':'答对了 '+hit+' 道题')+' · 看看长势':'回到刚才的记录';
     return btn(art()+`<span><b>回到做题森林</b><small>${note}</small></span>${icon('next',17)}`,'Forest44.restore()','f44-result revisit45'+(hit?' corrected45':''));
   }
   const note=counted.length?'本次答对 '+(counted.length-wrong)+' 题'+(wrong?' · '+wrong+' 道错题看红枫':' · 看本次记录'):'查看历次作答与收藏';
   return btn(art()+`<span><b>做题森林</b><small>${note}</small></span>${icon('next',15)}`,'Forest44.open(true)','f44-result');
 }
 function open(fromResult=false,anchor=null){
   if(page==='练习')return;
   const round=fromResult&&page==='结果'&&session?.res.some(M.gradedAnswer)?session:null;
   const slot=anchor?.slot??-1,span=anchor?.span??(round?3:0);
   modal('做题森林','<div id="forest44"></div>');
   const root=$('forest44');root.parentNode.classList.add('f44-sheet');
   if(state.banks.length>1){
     const select=document.createElement('select');
     select.className='f44-scope';select.setAttribute('aria-label','筛选做题森林的题库');
     select.add(new Option('全部题库','-1'));
     const labels=state.banks.map(b=>b.name||'未命名题库'),seen=new Set(),duplicates=new Set();
     for(const name of labels){if(seen.has(name))duplicates.add(name);seen.add(name)}
     labels.forEach((name,index)=>select.add(new Option((duplicates.has(name)||name==='全部题库'?(index+1)+' · ':'')+name,String(index))));
     select.value=String(slot);
     select.onchange=()=>scope(Number(select.value));
     root.parentNode.querySelector('header button').before(select);
   }
   const s=M.stats(state,span,anchor?.stamp||Date.now(),slot,round);
   const v=root.view44={s,round,f:-1,chart:anchor?.chart||0,cam:anchor?.cam||{x:0,y:0,z:1},full:false,list:0,selected:null,query:'',pending:false};
   if(anchor){
     const {f,query,pending}=anchor;
     Object.assign(v,{f,query,pending});
     const i=s.groups[f].findIndex(x=>x.q.id===anchor.id);
     if(i>=0){
       // A corrected row can move to the top, or out of the pending filter.
       if(!visible(v).includes(i))v.pending=false;
       if(!visible(v).includes(i))v.query='';
       v.selected=i;v.list=Math.floor(visible(v).indexOf(i)/8);

     }
   }
   paint();
   if(anchor){
     root.parentElement.scrollTop=anchor.top;
     reveal(v.selected,false);
   }
 }


 function island(v){
   const s=v.s,empty=!s.total;
   return `<div class="f44-scene ${empty?'empty':''}" data-sky="${Dream43.at().key}">
      <canvas class="land48" tabindex="0" aria-label="做题森林，共 ${s.total} 棵。加减键缩放，方向键移动，下方可按类查看题目。"></canvas>
      <div class="landTop48"><div class="landCount48"></div>
        ${empty?'':`<button type="button" class="expand48" onclick="Forest44.expand()" aria-label="全屏查看森林"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/></svg></button>`}
      </div>
      ${empty?`<div class="landEmpty48">${art()}<span>${s.span?'这段时间还没有种树':'从第一道题开始'}</span></div>`:''}
      <div class="landButtons48" ${empty?'hidden':''}>
        <button type="button" class="minus48" aria-label="缩小" onclick="Forest44.zoom(.66)">−</button>
        <button type="button" class="reset48" aria-label="恢复全景" onclick="Forest44.zoom(0)">全景</button>
        <button type="button" class="plus48" aria-label="放大" onclick="Forest44.zoom(1.52)">+</button>
      </div>
    </div>`;
 }
 function zoom(k){current()?.map?.zoom(k)}
 function expand(){
   const v=current(),root=$('forest44');if(!v||!v.s.total)return;
   const sheet=root.parentElement,btn=root.querySelector('.expand48');
   if(!v.full)v.scroll=sheet.scrollTop;
   v.full=!v.full;
   sheet.classList.toggle('broad48',v.full);
   sheet.scrollTop=v.full?0:v.scroll||0;
   btn.setAttribute('aria-label',v.full?'退出全屏':'全屏查看森林');
   btn.querySelector('path').setAttribute('d',v.full?'M9 4v5H4m11-5v5h5M4 15h5v5m11-5h-5v5':'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5');
   v.map.size();
 }
 function scopeBar(v){
   const {s}=v,spans=v.round?[3,2,1,4,5,0]:[2,1,4,5,0],dated=s.span!==0&&s.span!==3;
   const fresh=!dated||s.period.from===M.period(s.span,Date.now()).from;
   return `<div class="f44-range periods48" role="group" aria-label="统计时段">${spans.map(i=>toggle(i,s.span,'span',M.windows[i])).join('')}</div>
     ${dated?`<div class="calendar48">${round('back','Forest44.shift(-1)','上一'+M.windows[s.span])}
       <button aria-label="${s.period.label}，回到当前时段" onclick="Forest44.shift(0)">${s.period.label}${fresh?'':' '+icon('undo',15)}</button>
       <button type="button" aria-label="下一${M.windows[s.span]}" ${fresh?'disabled':''} onclick="Forest44.shift(1)">${icon('next',20)}</button></div>`:''}`;
 }
 const metrics=['作答','错题','正确率','用时'];
 function figures(s){
   const mins=Math.floor(s.elapsed/60000),sec=Math.floor(s.elapsed/1000);
   return `<div class="figures48">${[
     [s.graded,'计分作答'],[s.graded?Math.round(100*s.hits/s.graded)+'%':'—','正确率'],
     [s.mastered,'已掌握'],[mins||sec,mins?'用时 / 分':'用时 / 秒']
    ].map(([n,l])=>`<div><b>${n}</b><small>${l}</small></div>`).join('')}</div>`;
 }
 function plot(v){
   const {s,chart}=v;
   if(!s.bins.length)return '';
   const y=b=>[b.n,b.miss,b.n?Math.round(100*(b.n-b.miss)/b.n):0,b.ms/60000][chart];
   const peak=chart===2?100:Math.max(.001,...s.bins.map(y));
   const x=k=>k==='未知'?'未知':s.span===3?'第 '+k+' 题':s.span===2?k+' 时':s.span===5?k.slice(-2)+' 月':s.span===0?k:k.slice(-5).replace('-','/');
   const labels=s.bins.map(b=>x(b.key)+(b.last&&b.last!==b.key?' – '+x(b.last):''));
   const msg=s.bins.map((b,i)=>labels[i]+'　'+(b.n?b.n+' 次 · 错 '+b.miss+' 次 · '+Math.round(100*(b.n-b.miss)/b.n)+'% · '+format(b.ms):'无计分作答'));
   const j=v.bin??Math.min(s.bins.length-1,s.bins.length-1-s.bins.slice().reverse().findIndex(t=>t.n));
   return `<div class="trend48"><div class="trendHead48"><strong>练习趋势</strong><select aria-label="趋势指标" onchange="Forest44.metric(+this.value)">${metrics.map((k,i)=>`<option value="${i}" ${chart===i?'selected':''}>${k}</option>`).join('')}</select></div>
    <div class="bars48" role="group" aria-label="${metrics[chart]}趋势">${s.bins.map((b,i)=>`<button type="button" aria-pressed="${i===j}" aria-label="${esc(msg[i])}" onclick="Forest44.bin(${i})"><i style="height:${y(b)>0?Math.max(4,100*y(b)/peak):1}%"></i></button>`).join('')}</div>
    <div class="barDates48"><span>${esc(labels[0])}</span>${labels.length>1?`<span>${esc(labels.at(-1))}</span>`:''}</div>
    <small aria-live="polite">${esc(msg[j]||'这段时间还没有作答记录')}</small></div>`;
 }
 function metric(n){
    const v=current();if(!v)return;
    v.chart=n;
    $('forest44').querySelector('.trend48').outerHTML=plot(v);
 }
 function bin(i){
   const v=current();if(!v)return;
   v.bin=i;
   const root=$('forest44').querySelector('.trend48'),btn=root.querySelectorAll('.bars48 button');
   btn.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
   root.querySelector('small').textContent=btn[i].getAttribute('aria-label');
 }
 function pager(i,n,action,what){
    if(n<2)return '';
    return `<div class="f44-pages"><button type="button" aria-label="上一页${what}" ${i?'':'disabled'} onclick="Forest44.${action}(-1)">${icon('back',17)}</button><span aria-live="polite">${what}　${i+1} / ${n}</span><button type="button" aria-label="下一页${what}" ${i<n-1?'':'disabled'} onclick="Forest44.${action}(1)">${icon('next',17)}</button></div>`;
 }
 function toggle(i,cur,act,label){
   const attr=cur===null?'':'aria-pressed="'+(i===cur)+'"';
   return `<button type="button" ${attr} onclick="Forest44.${act}(${i})">${label}</button>`;
 }
 function ledger(v){
   const {s,f}=v;
   const notes=[s.strong+' 棵茁壮 · 同一题只种一次',s.recovered+' 道已掌握 · 订正让它生长',
    format(s.elapsed)+' · 还差 '+remaining(s),s.span===3?'本次计分题中仍收藏的题':s.span?'此时段新增且仍收藏的题':'当前收藏 · 不限日期'];
   const a=[0,3,6,2];
   return `<div class="f44-ledger">${names.map((name,i)=>toggle(i,null,'filter',src(a[i])+`<span><b>${name}</b><small>${notes[i]}</small></span><strong>${s.counts[i]} 棵</strong>${icon('next',15)}`)).join('')}</div>`;
 }
 function progress(row){
   const {a,q,level}=row;
   if(level===2)return q.mastered?'已标记掌握':q.r?.wrong?'已完成错题复习':'已跨天连续答对';
   if(q.r?.needs&&q.r.due){
     const day=C.day(q.r.due);
     return day<=C.day()?'到了复习时间，试试独立答一遍。':'下次复习 · '+esc(day);
   }
   if(!a?.run)return a?.wrong?'重新答对，红枫就会继续长大。':'第一次答对，就能种下新芽。';
   return '连续答对 '+a.run+' 次 · 隔天再答对，让它继续长大。';
 }
 // Keep row identities tied to the unfiltered projection. A search cannot
 // retarget an action to the same list index in another question bank.
 const clean=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/\s+/g,'');
 function visible(v){
   const items=v.s.groups[v.f],term=clean(v.query);
   if(v.cached?.items===items&&v.cached.term===term&&v.cached.pending===v.pending)return v.cached.order;
   const order=[];
   items.forEach(({q,slot,level},i)=>{
     if(v.pending&&level===2)return;
     if(term&&![q.n,q.stem,q.section,state.banks[slot].name].some(x=>clean(x).includes(term)))return;
     order.push(i);
   });
   v.cached={items,term,pending:v.pending,order};
   return order;
 }
 function history(q){
   const trail=M.trail(state,q.id);
   if(!trail.length)return '';
   return `<div class="history45" role="img" aria-label="最近 ${trail.length} 次，从早到晚，${trail.map(x=>x?'答对':'答错').join('，')}">
     <span>最近 ${trail.length} 次</span>${trail.map(x=>`<i aria-hidden="true" class="${x?'hit':'miss'}">${x?'✓':'×'}</i>`).join('')}${trail.length>1?'<span>右侧最新</span>':''}</div>`;
 }
 function rowHTML(v,i){
   const {f,s}=v,row=s.groups[f][i],{q,slot,a,kind,level}=row;
   const bank=state.banks[slot],marked=v.selected===i;
   const note=f===0?'答对 '+a.hit+' 次':f===1?'错 '+a.miss+' 次':f===2?format(a.time):'已收藏';
   const grow=f===2?'':(' · '+(f===1&&level===2?'已掌握':f===1&&a?.run?'已订正，待巩固':M.stage[level]));
   return `<div class="f44-row ${marked?'selected':''}"><button type="button" aria-expanded="${marked}" id="f44-q${i}" onclick="Forest44.select(${i})">
       ${src(kind)}<span><small>${esc(bank.name)} · ${esc(q.n||'')}</small><b>${esc(q.stem||'图片题')}</b>
       <small>${tree[kind]} · ${note}${grow}</small></span>${icon('next',15)}</button>
       ${marked?`<div class="f44-go">${history(q)}<p>${progress(row)}</p>${btn('再练这一题 '+icon('arrow',16),'Forest44.retry('+slot+','+i+')','primary')}</div>`:''}</div>`;
 }
 function candidates(v){
   if(v.f!==1)return [];
   return visible(v).filter(i=>{
     const {level,q}=v.s.groups[1][i];return level<2&&valid(q);
   });
 }
 function detail(v){
   const {s,f}=v,items=s.groups[f],start=v.list*8,order=visible(v);
   const empty=['提交答案后，答对的题会在这里发芽。','这段时间没有答错的题。','提交可计分的答案后，记录的用时会在这里累积。','在题目右上角轻点书签，就能种一棵银杏。'];
   const blank=order.length?'':v.query?'没有匹配的题目，试试其他关键词。':v.pending?'这里的错题都已掌握。':empty[f];
   const pick=candidates(v);
   const mixed=pick.length>1&&pick.some(i=>items[i].slot!==items[pick[0]].slot);
   const batch=pick.length<2?'':mixed?'<small class="choose45">切换到同一题库，就能成组重练。</small>':btn('重练待巩固的 '+Math.min(pick.length,10)+' 题','Forest44.batch()','batch45');
   return `<div class="f44-rows"><div class="head45"><h3 tabindex="-1" id="f44-head">${names[f]} <small aria-live="polite">${order.length} 题</small></h3>
     ${batch}</div>${pick.length>10&&!mixed?'<small class="choose45">按列表顺序，先练前 10 道可计分的错题。</small>':''}
     ${order.slice(start,start+8).map(i=>rowHTML(v,i)).join('')||`<p>${blank}</p>`}${pager(v.list,Math.ceil(order.length/8),'flip','题目')}</div>`;
 }
 function tools(v){
   const items=v.s.groups[v.f];
   if(!items.length)return '';
   const query=true;
   const pending=v.f===1&&items.length>1;
   if(!query&&!pending)return '';
   return `<div class="tools45">${query?`<label>${icon('search',17)}<input type="search" aria-label="搜索题干、题号、章节或题库" autocomplete="off" maxlength="120" placeholder="搜题干、题号或章节" value="${esc(v.query)}" oninput="Forest44.search(this.value)"></label>`:''}
     ${pending?`<button class="pending45" type="button" aria-pressed="${v.pending}" onclick="Forest44.pending()">只看待巩固</button>`:''}</div>`;
 }
 function search(query){
   const v=current();if(!v||v.f<0)return;
   update({query,list:0,selected:null});
 }
 function pending(){
   const v=current();if(!v||v.f!==1)return;
   $('forest44').querySelector('.pending45')?.setAttribute('aria-pressed',String(!v.pending));
   update({pending:!v.pending,list:0,selected:null});
 }

 function rules(){
   return `<details class="f44-rules"><summary>小树是怎么长大的？</summary>
    <p>答对一题长一棵。单选是杏花，多选是蓝花楹，判断是玉兰，填空和简答是云杉。同一道题反复答对只会长大。</p>
    <p>第一次答对长出新芽，连续答对两次进入生长期，跨两天连续答对就会茁壮。答错会重新发芽，错题需完成复习或手动标记掌握才能长成。</p>
    <p>答错的题另种一棵红枫，订正后仍保留。收藏一题种一棵银杏，取消收藏会移走它。按日、周、月、年查看时，银杏按收藏日期显示。没有日期的旧收藏保留在累计中。</p>
    <p>每累计 10 分钟计分作答时间长一株青竹。未提交、漏答、未判分和专注计时不计入。按所选时段合计，不足 10 分钟的部分会保留在记录里。</p>
    <p>从练习结果打开时，「本次」只看这份答卷中已计分的题及其用时、当前收藏。重复练习会出现同一棵树。小树长势和最近五次对错始终按累计记录显示。</p>
    <p>首页默认统计所有题库。题库多于一份时，可在顶部切换。按提交日归入今天或本周（周一起）。长势看当前掌握情况。同一题可以同时拥有不同种类的树。树林会随记录自动扩展。点按密集区域放大，双指缩放，双击回到全景。点树查看记录，青竹会定位到凑满这 10 分钟时的题。</p></details>`;
 }
 function paint(target='',scroll=false,rowsOnly=false){
   const v=current(),root=$('forest44');if(!v)return;
   const {s,f}=v,frame=root.parentElement,top=frame.scrollTop;
   if(rowsOnly&&f>=0&&root.querySelector('.f44-rows')){
     root.querySelector('.f44-rows').outerHTML=detail(v);
   }else{
     if(v.drawn!==s){
       v.map?.dispose();v.drawn=s;
       root.innerHTML=scopeBar(v)+`<div class="f44-columns"><div class="f44-picture">${island(v)}
        <div class="f44-range f44-group" role="group" aria-label="查看类别">${['全部',...group].map((name,i)=>toggle(i-1,f,'filter',name)).join('')}</div>
        <div role="status" class="f44-caption"></div></div><div class="f44-panel"></div></div>`;
       v.map=Island48.mount(root.querySelector('.f44-scene'),v,p=>locate(p.f,p.index));
     }
     const notes=[s.strong+' 棵茁壮 · 同一道题只种一次',s.recovered+' 道已掌握 · 订正后保留红枫',
       format(s.elapsed)+' · 距下一株青竹还差 '+remaining(s),s.span===3?'本次计分题中的当前收藏':s.span?'按收藏时间统计 · 仅含仍收藏的题':'当前收藏 · 不限日期'];
     root.querySelector('.f44-caption').textContent=f>=0?notes[f]:s.total?(s.span===3?'本次计分题 · 长势按累计记录':s.total>64?'点按密集处放大 · 双击回到全景':'点树查看题目 · 双指缩放'):'答对、订正、收藏与作答用时都能种树';
     const qty=f<0?s.total:s.counts[f];
     root.querySelector('.landCount48').innerHTML=`<b>${qty}</b> 棵<small>${f===-1?s.period.label:names[f]+' / 共 '+s.total+' 棵'}</small>`;
     root.querySelectorAll('.f44-group button').forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===f+1)));
     root.querySelector('.f44-panel').innerHTML=f<0?figures(s)+ledger(v)+plot(v)+rules():tools(v)+detail(v)+rules();
   }
   v.map.refresh();frame.scrollTop=top;
   const el=target&&root.querySelector(target);
   if(el){el.focus({preventScroll:true});if(scroll)el.scrollIntoView({block:'nearest',behavior:Space.motion()?'smooth':'instant'})}
 }
 function update(fields,focus,scroll=false){
   const v=current();if(!v)return;
   const partial=!fields.s&&fields.f===undefined;
   Object.assign(v,fields);paint(focus,scroll,partial);
 }
 function change(span,stamp,bank){
   const v=current();if(!v)return;
   if(v.full)expand();
   $('forest44').parentElement.scrollTop=0;
   update({s:M.stats(state,span,stamp,bank,v.round),cam:{x:0,y:0,z:1},query:'',pending:false,bin:null,list:0,selected:null});
 }
 function scope(slot){
   const v=current();
   if(!v||v.s.bankSlot===slot||!Number.isInteger(slot)||slot< -1||slot>=state.banks.length)return;
   change(v.s.span,v.s.period.stamp,slot);
 }
 function span(i){
   const v=current();if(!v||v.s.span===i||i===3&&!v.round)return;
   change(i,Date.now(),v.s.bankSlot);
 }
 function shift(delta){
   const v=current();if(!v)return;
   const s=v.s,stamp=delta?M.period(s.span,s.period.stamp,delta).stamp:Date.now();
   if(delta&&stamp>M.period(s.span,Date.now()).stamp)return;
   change(s.span,stamp,s.bankSlot);
 }
 function filter(f){
   const v=current();if(!v||v.f===f)return;
   update({f,list:0,selected:null,query:'',pending:false},'.f44-group [aria-pressed=true]',true);
 }
 function flip(n){
   const v=current();if(!v||v.f<0||v.list+n<0||(v.list+n)*8>=visible(v).length)return;
   update({list:v.list+n,selected:null},'#f44-head',true);
 }
 // One scroll per action. Keep focus below the header even on a short screen.
 function reveal(i,smooth=true){
   const root=$('forest44'),row=i!==null&&$('f44-q'+i);
   if(!root)return;
   const box=row?.parentElement||root.querySelector('#f44-head');
   if(!box)return;
   (row||box).focus({preventScroll:true});
   const sheet=root.parentElement,h=sheet.querySelector('header').getBoundingClientRect().bottom+14;
   const end=sheet.getBoundingClientRect().bottom-24,rect=box.getBoundingClientRect();
   const delta=rect.top<h||rect.height>end-h?rect.top-h:Math.max(0,rect.bottom-end);
   if(Math.abs(delta)>1)sheet.scrollBy({top:delta,behavior:smooth&&Space.motion()?'smooth':'instant'});
 }
 function locate(f,i){
   const v=current();if(!v||!v.s.groups[f]?.[i])return;
   if(v.full)expand();
   update({f,list:Math.floor(i/8),selected:i,query:'',pending:false});
   reveal(i);
 }
 function select(i){
   const v=current();if(!v||!$('f44-q'+i))return;
   const prev=v.selected;
   v.selected=prev===i?null:i;v.map.refresh();
   // No change to the landscape, input or other rows. Preserve the visible
   // anchor while collapsing a potentially long row above this one.
   const sheet=$('forest44').parentElement,y=$('f44-q'+i).getBoundingClientRect().top;
   if(prev!==null&&prev!==i&&$('f44-q'+prev))$('f44-q'+prev).parentElement.outerHTML=rowHTML(v,prev);
   const moved=$('f44-q'+i).getBoundingClientRect().top-y;
   if(moved)sheet.scrollTop+=moved;
   $('f44-q'+i).parentElement.outerHTML=rowHTML(v,i);
   reveal(i);
 }
 function back(){
   const v=current();if(!v)return false;
   if(v.full){expand();return true}
   if(v.f<0)return false;
   if(v.selected!==null)select(v.selected);
   else filter(-1);
   return true;
 }
 function retry(slot,i){
   const v=current();if(!v||v.selected!==i)return;
   launch(v,slot,[i]);
 }
 function batch(){
   const v=current();if(!v)return;
   const order=candidates(v);if(order.length<2)return;
   const slot=v.s.groups[1][order[0]].slot;
   if(order.some(i=>v.s.groups[1][i].slot!==slot))return toast('请在顶部选择一个题库');
   launch(v,slot,order.slice(0,10));
 }
 function launch(v,slot,indices){
   const items=v.s.groups[v.f],bank=state.banks[slot],rows=indices.map(i=>items[i]?.q);
   if(!bank||rows.some(q=>!q||!bank.rows.includes(q))||page==='练习'||state.exam)return toast('请先回到题库确认练习状态');
   const panel=$('paper34')||$('resultPages');
   // A one-level, in-memory navigation anchor. It never enters a draft, a
   // sync payload or a backup. Never keep the forest DOM or a copy of a bank.
   const anchor={
     owner:b,source:page,round:page==='结果'?session:null,idx,aiIndex,y:window.scrollY,
     top:$('forest44').parentElement.scrollTop,slot:v.s.bankSlot,span:v.s.span,stamp:v.s.period.stamp,cam:{...v.cam},chart:v.chart,f:v.f,
     query:v.query,pending:v.pending,id:rows[0].id,
     at:Number(panel?.dataset.at||0),view:panel?.dataset.filter,
     expanded:panel?[...panel.querySelectorAll('details')].map(d=>d.open):[],
   };
   dismiss();state.i=slot;b=bank;Q=b.rows;resetReview();aiIndex=0;
   start('做题森林',0,rows,{practice:false});
   if(page==='练习'&&session.mode==='做题森林')session.forestReturn45=anchor;
 }
 function returning(){return session?.forestReturn45||null}
 function restore(){
   const a=session?.forestReturn45;
   if(!a||!['练习','结果'].includes(page)||session.end||state.exam)return false;
   const original=state.banks.indexOf(a.owner);
   if(original<0)return false;
   delete session.forestReturn45;
   if(page==='练习'){
     Practice30.capture();Practice2.pause();track();Flow.stopReading();
     const draft=Practice30.active();
     if(draft){
       const keep=draft.res.some(r=>!r.done)&&draft.res.some(Sessions31.touched);
       Practice30.clean();
       // Never make a partly answered detour displace the original draft.
       if(keep){
         if(b.draft30)(b.paused31??=[]).unshift(draft);
         else b.draft30=draft;
       }
     }
   }
   dismiss();state.i=original;b=a.owner;Q=b.rows;aiIndex=a.aiIndex;
   idx=a.idx;session=a.round;page=a.source;
   save();
   if(a.round){
     document.title='结果 · 医定行 · '+b.name;
     displayResults();
     const panel=$('paper34')||$('resultPages');
     if($('paper34')&&(a.at||a.view!=='all'))Modes34.reviewPage(a.at,a.view||'all');
     else if($('resultPages')&&a.at)resultPage(a.at);
     panel?.querySelectorAll('details').forEach((d,i)=>d.open=!!a.expanded[i]);
   }else render(a.source);
   window.scrollTo({top:a.y,behavior:'instant'});
   document.querySelector('.f44-result,.f44-home')?.focus({preventScroll:true});
   open(!!a.round,a);
   return true;
 }
 return {open,home,link,span,shift,filter,locate,zoom,expand,metric,bin,flip,select,retry,search,pending,batch,returning,restore,back};
})();
