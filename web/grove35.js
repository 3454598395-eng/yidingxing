'use strict';
// A single local session across the library, questions and the focus sheet.
// No background polling, account, or remote service. Only transitions write.
const Grove35=(()=>{
 const M=GroveModel,A=GroveArt;
 const log=()=>state.grove35||[], active=()=>state.sprout35;
 const pad=n=>String(n).padStart(2,'0');
 const time=t=>{const d=new Date(t);return pad(d.getHours())+':'+pad(d.getMinutes())};
 const duration=ms=>{
    const m=Math.floor(ms/M.MIN),s=Math.floor(ms/1000)%60;
    if(!ms)return '0 分钟';
    return m>59?Math.floor(m/60)+' 小时'+(m%60?' '+m%60+' 分':''):m?m+' 分钟'+(s?' '+s+' 秒':''):(s?s+' 秒':'不足 1 秒');
 };
 const digits=secs=>pad(Math.floor(secs/60))+':'+pad(secs%60);
 const counter=(r,ms=M.spent(r))=>r.mode==='up'?digits(Math.floor(ms/1000)):
    ms>M.target(r)?'+'+digits(Math.floor((ms-M.target(r))/1000)):digits(Math.ceil((M.target(r)-ms)/1000));
 const label=r=>(M.running(r)?'专注中':'已暂停')+' · '+counter(r);
 const pic=kind=>`<img alt="" draggable="false" src="${A.image(kind)}">`;
 const button=(title,action,cls='',attrs='')=>`<button type="button" class="${cls}" onclick="Grove35.${action}" ${attrs}>${title}</button>`;
 const selected=b=>'aria-pressed="'+!!b+'"';
 const tabs=['种树','我的杏林','成就'],units=['day','week','month','year'];
 const defaults=['刷题','复习','阅读','记忆','自习'];
 let draft,tab=0,unit='week',anchor=0,plot=0,more=6,result=null,confirming=false;
 let lastSave='',timer,ready=false,light=null,ghost=false,showing=false;
 const host=()=>$('g35');
 const hero=()=>'<div class="g-scene"><canvas role="img" id="g35Scene"></canvas><canvas aria-hidden="true"></canvas></div>';
 const wide=()=>matchMedia('(min-width:660px) and (min-aspect-ratio:1/1)').matches;
 const names=['晨光','落日','月夜'];
 const paths={
   sun:'M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M20 4l-1.5 1.5m-13 13L4 20 M17.6 12a5.6 5.6 0 1 1-11.2 0 5.6 5.6 0 1 1 11.2 0',
   evening:'M2 16h20M6 20h12M6 16a6 6 0 0 1 12 0M12 6V3M3 7l2 2m14 0 2-2',
   moon:'M20.4 15.6A9 9 0 0 1 8.4 3.5c-7.9 2.6-8.7 14.7.6 17.1 4.3 1.2 9-.7 11.4-5zM17 3v6m-3-3h6',
   close:'M5 9l7 7 7-7',play:'M9 7.8v8.4l6.7-4.2zM21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0',
   pause:'M9 5v14M15 5v14',stop:'M8.5 8.5h7v7h-7zM21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0',
   expand:'M3.5 9V4h5m7 0h5v5m0 6v5h-5m-7 0h-5v-5',collapse:'M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6',
   sprout:'M12 21c0-7-1-10-9-11q1 7 9 7m0-2c0-7 3-10 10-12-1 8-3 11-10 12Z',
   tag:'M3 12V5q0-2 2-2h7l9 9-9 9zM7.5 7.5h.3'
 };
 const glyph=(name,n=20)=>`<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[name]}"/></svg>`;
 function tone(){return light??(document.documentElement.dataset.tone==='dark'?2:0)}
 function lighting(){
    const v=tone(),node=host();node.closest('section').dataset.sky=v;
    const el=$('g35Light');
    el.innerHTML=glyph(['sun','evening','moon'][v]);
    el.setAttribute('aria-label',names[v]+'，切换至'+names[(v+1)%3]);
 }
 function relight(){
    light=(tone()+1)%3;
    try{localStorage.setItem('ydx.grove.sky',String(light))}catch{}
    paint();
    const note=$('g35Weather');note.textContent=names[light];note.hidden=false;
    if(Space.motion())note.animate([{opacity:0},{opacity:1,offset:.14},{opacity:1,offset:.72},{opacity:0}],{duration:1450});
    setTimeout(()=>note.hidden=true,1450);Flow.buzz('select');
 }
 function quiet(value=!ghost){
    ghost=value;
    const owner=host().closest('section');owner.classList.toggle('g-quiet',ghost);
    for(const el of owner.querySelectorAll('header,.g-tabs,.g-control,#g35Light'))el.inert=ghost;
    Flow.appearance();
    const el=$('g35Quiet');
    if(el){el.innerHTML=glyph(ghost?'collapse':'expand',18);el.setAttribute('aria-label',ghost?'退出净屏':'净屏')}
 }
 function stopPreview(){
    A.endPreview();showing=false;
    const e=$('g35Preview');if(e){e.innerHTML=glyph('play',17)+'预览生长';e.setAttribute('aria-pressed','false')}
 }
 function preview(){
   if(showing){stopPreview();return}
   if(A.startPreview(stopPreview)){
     showing=true;$('g35Preview').innerHTML=glyph('stop',17)+'结束预览';$('g35Preview').setAttribute('aria-pressed','true');
   }
 }
 // This album holds references only. Editing focus history changes the
 // collection on the next paint, without maintaining a duplicate ledger.
 const perLeaf=9;
 let leaf=[],picked=null;
 function caption(r){
   return `<div><b>${M.trees[r.kind]}</b><small>${dateText(r.at)} · ${time(r.at)} – ${C.day(r.at)!==C.day(r.end)?dateText(r.end)+' ':''}${time(r.end)}</small></div>
     <span>${esc(r.tag)} · ${duration(r.ms)}</span>`;
 }
 function album(){
   if(!leaf.length)return '';
   const grid=leaf.map((r,i)=>{
     const label=M.trees[r.kind]+'，'+dateText(r.at)+' '+time(r.at)+'，'+duration(r.ms)+'，'+esc(r.tag);
     return button(`<span>${pic(r.kind)}</span><b>${M.trees[r.kind]}</b><small>${dateText(r.at)} · ${Math.floor(r.ms/M.MIN)} 分</small>`,'recall('+i+')','g-print48',
       'aria-label="'+label+'" '+selected(r===picked)+' style="--order:'+i+'"');
   }).join('');
   return `<div id="g35TreeNote" role="status" aria-live="polite" data-picked="${leaf.indexOf(picked)}">${caption(picked)}</div>
     <div class="g-folio48" role="group" aria-label="按收树时间倒序排列">${grid}</div>`;
 }
 function recall(i,focus=false){
   if(tab!==1||!leaf[i])return;
   picked=leaf[i];const note=$('g35TreeNote');
   note.dataset.picked=i;note.innerHTML=caption(picked);
   host().querySelectorAll('.g-print48').forEach((e,n)=>{
      e.setAttribute('aria-pressed',String(n===i));if(i===n&&focus)e.focus({preventScroll:true});
   });
   art(picked.kind,1);
   if(Space.motion())note.animate([{opacity:.48,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:240,easing:'ease-out'});
   Flow.buzz('select');
 }
 function touch(scene,pages,n){
   scene.removeAttribute('tabindex');scene.onkeydown=null;
   const gallery=host().querySelector('.g-folio48');
   if(gallery)gallery.onkeydown=e=>{
     const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-3,ArrowDown:3}[e.key];
     if(!step)return;
     e.preventDefault();e.stopPropagation();
     const i=Array.from(gallery.children).indexOf(e.target);
     const j=Math.max(0,Math.min(n-1,i+step));
     recall(j,true);gallery.children[j].scrollIntoView({block:'nearest'});
   };
   let down;
   scene.onpointerdown=e=>{
     if(!e.isPrimary||e.button)return;
     down={x:e.clientX,y:e.clientY};scene.setPointerCapture(e.pointerId);
   };
   scene.onpointercancel=()=>down=null;
   scene.onpointerup=e=>{
     if(!down||!e.isPrimary)return;
     const dx=e.clientX-down.x,dy=e.clientY-down.y,b=scene.getBoundingClientRect();down=null;
     if(ghost){quiet(false);return}
     if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.5){
        const dir=dx<0?1:-1;
        if(tab===0&&!active()&&!result)choose((draft.kind+dir+M.trees.length)%M.trees.length);
        else if(tab===1&&pages>1&&plot+dir>=0&&plot+dir<pages)plotBy(dir);
     }else if(Math.hypot(dx,dy)<14){
       const x=e.clientX-b.left,y=e.clientY-b.top;
       A.pulse(x,y);
     }
   };
 }
 function home(){
   const r=active(),kind=r?.kind??state.focusChoice35?.kind??0;
   requestAnimationFrame(()=>{
     for(const c of document.querySelectorAll('main .g-home canvas'))A.header(c,document.documentElement.dataset.tone==='dark'?2:0);
   });
   return button(`<canvas aria-hidden="true"></canvas><span class="g-home-icon">${pic(kind)}</span><span><b>专注森林</b><small data-g-detail>${esc(homeNote())}</small></span><span class="g-home-end" data-g-badge>${r?counter(r):'开始'} ${icon('next',13)}</span>`,'open()','g-home');
 }
 function homeNote(){
    const r=active();
    if(r)return (M.running(r)?'专注中':'已暂停');
    const n=log().reduce((a,x)=>a+Number(x.ok&&C.day(x.end-1)===C.day()),0);
    return n?'今日种成 '+n+' 棵':'计时种树';
 }
 function menu(){
    return active()?'专注森林 · '+label(active()):'专注森林';
 }
 function syncHome(refresh=false){
   const r=active();
   const key=r?(M.running(r)?'R':'P')+r.started+counter(r):'idle';
   document.documentElement.toggleAttribute('data-g35-active',!!r);
   if(!refresh&&key===lastSave&&!$('g35Tool'))return;
   lastSave=key;
   for(const el of document.querySelectorAll('main .g-home')){
     const badge=el.querySelector('[data-g-badge]');
     if(badge)badge.innerHTML=(r?counter(r):'开始')+' '+icon('next',13);
     if(refresh){
       el.querySelector('[data-g-detail]').textContent=homeNote();
       el.querySelector('.g-home-icon').innerHTML=pic(r?.kind??state.focusChoice35?.kind??0);
     }
   }
   const tool=$('g35Tool');if(tool)tool.textContent=menu();
 }
 function choices(){
   const {kind,tag,mode,minutes,away,extend}=draft;
   const custom=!defaults.includes(tag);
   const up=mode==='up';
   const presets=[10,25,45,60];
   return `<div class="g-choice">
    <div class="g-row g-pickhead"><strong>${M.trees[kind]}</strong>${Space.motion()?button(glyph('play',17)+'预览生长','preview()','g-preview','id="g35Preview" aria-pressed="false"'):''}<div class="g-mode">${['倒计时','正计时'].map((n,i)=>button(n,'mode('+i+')','',selected(i===Number(up)))).join('')}</div></div>
    <div class="g-trees" role="group" aria-label="树种">${M.trees.map((x,i)=>button(pic(i)+'<span>'+x+'</span>','choose('+i+')',Lake40.locked(i)?'wait40':'',selected(kind===i))).join('')}</div>
    ${up?'<p class="g-guide">从 00:00 开始，满 5 分钟可收树。最长 180 分钟。</p>':
    `<div class="g-minutes" role="group" aria-label="专注时长">${presets.map(n=>button(n+' 分','minute('+n+')','',selected(minutes===n))).join('')}
    <label class="g-custom" data-selected="${!presets.includes(minutes)}"><input type="number" inputmode="numeric" aria-label="自定分钟" min="1" max="180" step="1" id="g35Minute" placeholder="自定" value="${presets.includes(minutes)?'':minutes}" oninput="Grove35.inputMinute(this)"><span>分</span></label></div>`}
    <div class="g-row g-fields">
      <label class="g-drop">${glyph('tag',16)}<span>标签</span><select aria-label="学习标签" onchange="Grove35.tag(this.value)">${defaults.map(t=>`<option ${tag===t?'selected':''}>${t}</option>`).join('')}<option value="" ${custom?'selected':''}>自定义</option></select>${icon('down',12)}</label>
      ${custom?`<input type="text" maxlength="24" aria-label="自定义学习标签" id="g35Tag" placeholder="例如 药理学" value="${esc(tag)}" oninput="Grove35.inputTag(this.value)">`:''}
      ${button(icon('sliders',17)+' 选项','options()','g-options','aria-expanded="false"')}
    </div>
    <div id="g35Options" hidden>
     <label>切到后台时自动暂停<input type="checkbox" ${away?'checked':''} onchange="Grove35.toggle('away',this.checked)"></label>
     <small>在医定行内做题、看书都继续计时。开启后切出应用或锁屏会暂停，回来可手动继续。</small>
     ${up?'':`<label>倒计时结束后继续计时<input type="checkbox" ${extend?'checked':''} onchange="Grove35.toggle('extend',this.checked)"></label><small>到点后随时可以收树，最多累计 180 分钟。</small>`}
     ${Lake40.controls()}<div class="g-favorite">${favoriteButtons()}</div>
    </div>
   </div>
   <div class="g-bottom"><small id="g35Issue" role="alert" hidden></small>${button(startLabel(),'begin()','g-primary','id="g35Start"')}</div>`;
 }
 function startLabel(){if(Lake40.locked(draft.kind))return '还需种成 '+(Lake40.goal(draft.kind)-Lake40.count())+' 棵 · 可预览';return '开始专注'+(draft.mode==='up'?' · 正计时':Number.isInteger(draft.minutes)&&draft.minutes>0&&draft.minutes<=180?' · '+draft.minutes+' 分钟':'')}
 function optionValid(){
    const ok=M.validTag(draft.tag)&&Number.isInteger(draft.minutes)&&draft.minutes>=1&&draft.minutes<=180;
    const msg=$('g35Issue');
    if(msg){
      msg.hidden=ok;
      msg.textContent=ok?'':M.validTag(draft.tag)?'请填入 1 至 180 的整数分钟':'请写下学习标签';
      $('g35Start').disabled=!ok;
      $('g35Start').textContent=startLabel();
      updateFavorite();
    }
    return ok;
 }
 function options(){
    const panel=$('g35Options');
    panel.hidden=!panel.hidden;host().querySelector('.g-options').setAttribute('aria-expanded',String(!panel.hidden));
    const body=wide()?host().querySelector('.g-content'):host().querySelector('.g-body');
    body.scrollTo({top:panel.hidden?0:body.scrollHeight,behavior:Space.motion()?'smooth':'instant'});
 }
 function favorite(){
    if(!optionValid())return;
    const old=state.groveFavorite35;
    if(old&&Object.keys(M.standard).every(k=>old[k]===draft[k]))delete state.groveFavorite35;
    else state.groveFavorite35=M.settings(draft);
    GroveCheckpoint.store(state);save();Lake40.sync();paint();toast(state.groveFavorite35?'已收藏这组设置':'已取消收藏');
 }
 function useFavorite(){draft={...state.groveFavorite35};paint(true)}
 function inputMinute(el){
    draft.minutes=el.valueAsNumber;
    el.parentElement.dataset.selected=true;
    for(const b of host().querySelectorAll('.g-minutes button'))b.setAttribute('aria-pressed','false');
    optionValid();
 }
 function minute(n){
    draft.minutes=n;
    $('g35Minute').value='';$('g35Minute').parentElement.dataset.selected=false;
    host().querySelectorAll('.g-minutes button').forEach(b=>b.setAttribute('aria-pressed',String(parseInt(b.textContent,10)===n)));
    optionValid();
 }
 function tag(value){
    draft.tag=value;paint();
    if(!value)$('g35Tag').focus({preventScroll:true});
 }
 function inputTag(v){draft.tag=v;optionValid()}
 function mode(i){
    const m=i?'up':'down';if(draft.mode===m)return;
    draft.mode=m;
    if(!Number.isInteger(draft.minutes)||!(draft.minutes>=1&&draft.minutes<=180))draft.minutes=25;
    paint();
 }
 function choose(i){
    if(!M.trees[i]||draft.kind===i)return;
    stopPreview();draft.kind=i;
    host().querySelector('.g-pickhead strong').textContent=M.trees[i];
    host().querySelectorAll('.g-trees button').forEach((e,j)=>e.setAttribute('aria-pressed',String(i===j)));
    art(i,1);updateFavorite();$('g35Start').textContent=startLabel();
    const bar=host().querySelector('.g-trees'),item=bar.children[i];bar.scrollTo({left:item.offsetLeft-bar.clientWidth/2+item.offsetWidth/2,behavior:Space.motion()?'smooth':'instant'});Flow.buzz('select');
 }
 function toggle(k,on){
    if(['away','extend'].includes(k))draft[k]=on;
    updateFavorite();
 }
 function updateFavorite(){
    const wrap=host()?.querySelector('.g-favorite');
    if(!wrap)return;
    const html=favoriteButtons();
    if(wrap.innerHTML!==html)wrap.innerHTML=html;
 }
 function favoriteButtons(){
    const f=state.groveFavorite35;
    const same=f&&Object.keys(M.standard).every(key=>draft[key]===f[key]);
    return button(same?'取消收藏':'收藏这组设置','favorite()','g-sub')+(f&&!same?button('使用收藏组合','useFavorite()','g-sub'):'');
 }
 function clockFace(r){
    return `<div class="g-clockbox">
      <div class="g-tag">${M.trees[r.kind]}　·　${esc(r.tag)}</div>
      <div class="g-clock" role="timer" id="g35Clock"></div>
      <div class="g-summary" id="g35Status"></div>
      <div class="g-track"><i id="g35Progress"></i></div>
    </div>${button(glyph('expand',18),'quiet()','g-quiet-btn','id="g35Quiet" aria-label="净屏"')}`;
 }
 function underway(r){
    const running=M.running(r);
    return `<div class="g-control">
     <div id="g35Buttons">${confirming?`<b>现在结束，幼苗还不会入林</b><small>已专注的时间会记入记录。</small>
       ${button('继续专注','cancelEnd()','g-primary')}${button('确认提前结束','stop(true)','g-end')}`:`
      <div class="g-pair">${button((running?glyph('pause',16):glyph('play',17))+(running?'暂停':'继续'),'pause()','g-sub')}${button('收起去学习','hide()','g-primary')}</div>
      ${button('提前结束','stop()','g-end','id="g35Stop"')}`}</div>
     ${confirming?'':`<small>${r.away?'切到后台或锁屏会暂停。':'收起或锁屏后继续计时。'}${r.mode==='up'?'满 5 分钟可收树。':r.extend?'到点后可继续计时。':''}</small>`}
    </div>`;
 }
 function celebrate(){
    return `<div class="g-success"><div class="g-tag">${esc(result.tag)} · ${duration(result.ms)}</div>
      <strong>${result.ok?'你的'+M.trees[result.kind]+'长成了':'这次的专注已记录'}</strong>
      <p>${result.ok?'你的杏林里已有 '+log().filter(r=>r.ok).length+' 棵树。':'未达到目标，幼苗没有入林。'}</p>
      ${Lake40.study(result)?'<small>'+Lake40.study(result)+'</small>':''}${button('去看我的杏林','switchTo(1)','g-primary')}${button('再种一棵','again()','g-end')}</div>`;
 }
 function again(){result=null;tab=0;anchor=Date.now();paint(true)}
 function hide(){dismiss()}
 function art(kind,phase,bloom=false){
    const c=$('g35Scene');if(!c)return;
    const r=active(),run=!!r&&tab===0;
    const label='水岸 · '+M.trees[kind]+(phase>=1?'成树':'幼苗');
    if(c.getAttribute('aria-label')!==label)c.setAttribute('aria-label',label);
    A.scene(c,kind,phase,tone(),{run,bloom,album:tab!==0,paused:run&&!M.running(r)});
 }
 function updateActive(r,ms){
    if(!$('g35Clock'))return;
    const pct=Math.min(1,ms/M.target(r)),grown=pct>=1;
    const clock=counter(r,ms),e=$('g35Clock');
    if(e.textContent!==clock)e.textContent=clock;
    const phase=grown?'已长成':pct<.22?'萌芽':pct<.55?'抽枝':pct<.82?'展叶':'成荫';
    const s=r.legacy?'旧版计时 · 从下一轮开始种树':(M.running(r)?'':'已暂停 · ')+phase+' · '+(grown?'随时可收树':r.mode==='up'?'满 5 分钟可收树':(ms<1000?'计时开始':'已专注 '+duration(ms)));
    const out=$('g35Status');if(out.textContent!==s)out.textContent=s;
    $('g35Progress').style.transform='scaleX('+pct+')';
    if($('g35Stop')){
       const btn=$('g35Stop');const name=grown?'结束并收树':'提前结束';
       if(btn.textContent!==name)btn.textContent=name;btn.classList.toggle('ripe',grown);
    }
    art(r.kind,pct);
 }
 function refresh(reset=false){
   syncHome(true);
   if(host())paint(reset);
 }
 function persist(){
   const r=active();
   state.focusEnd=r&&M.running(r)?r.from+M.limit(r)-r.elapsed:0;
   GroveCheckpoint.store(state);save();Lake40.sync();
 }
 function begin(){
    if(active()||!optionValid())return;
    if(Lake40.locked(draft.kind))return toast('种成 '+Lake40.goal(draft.kind)+' 棵即可解锁'+M.trees[draft.kind]);
    draft.tag=draft.tag.trim();
    state.focusChoice35=M.settings(draft);
    state.sprout35=M.start(draft);
    tab=0;confirming=false;result=null;
    persist();Flow.buzz('select');refresh(true);tick();
 }
 function pause(){
    tick();const r=active();if(!r)return;
    if(M.running(r))M.pause(r);
    else try{M.resume(r)}catch(e){toast(e.message);return}
    confirming=false;persist();refresh();tick();
 }
 function cancelEnd(){confirming=false;paint()}
 function stop(confirm=false){
    const r=active();if(!r)return;
    if(!confirm&&M.spent(r)<M.target(r)){confirming=true;paint();return}
    settle(r);
 }
 function settle(r){
    if(r!==active())return;
    const x=r.legacy?null:M.finish(r);
    delete state.sprout35;state.focusEnd=0;
    clearTimeout(timer);confirming=false;result=x;
    Lake40.finish(x,r);if(x)(state.grove35??=[]).push(x);
    persist();anchor=Date.now();picked=null;plot=0;more=6;
    refresh(true);
    if(r.legacy)toast('原有计时已结束，从下一轮开始种树');
    if(x?.ok){
       if(!state.exam&&!document.hidden){Flow.buzz('ok');if(!host()||tab!==0)toast('专注完成，'+M.trees[x.kind]+'已入林')}
    }else if(x&&!host())toast('本轮专注已记录');
 }
 function legacy(n){
    if(!n){if(active())stop(true);return}
    if(!active()){
      draft={...M.standard,minutes:Math.min(180,Math.max(1,Math.floor(n)))};begin();
    }
    dismiss();
 }
 function boot(restored=false){
   if(restored)GroveCheckpoint.store(state,true);
   else GroveCheckpoint.load(state);
   ready=true;
   // An older build saved just a deadline. Honour the remaining time without
   // crediting any time before the migration.
   if(!active()&&state.focusEnd){
     const legacyUntil=state.focusEnd;state.focusEnd=0;
     if(legacyUntil>Date.now()+999) {
       const seconds=Math.min(10800,Math.ceil((legacyUntil-Date.now())/1000));
       state.sprout35=M.start({...M.standard,minutes:Math.max(1,Math.ceil(seconds/60)),tag:'专注计时'});
       state.sprout35.legacy=true;state.sprout35.remaining=seconds*1000;persist();
     }
   }
   if(active()?.away&&M.running(active())){
      // Only a forced exit could have skipped visibilitychange. Do not grant
      // unseen time in auto-pause mode.
      const r=active();r.from=0;persist();
   }
   result=null;syncHome(true);tick();
 }
 function tick(){
    if(!ready)return;
    clearTimeout(timer);
    const r=active();if(!r)return;
    const ms=M.spent(r);
    if(ms>=M.limit(r))return settle(r);
    if(document.hidden)return;
    syncHome();
    if(host()&&tab===0)updateActive(r,ms);
    if(M.running(r))timer=setTimeout(tick,Math.max(60,1005-ms%1000));
 }
 function background(){
    clearTimeout(timer);
    const r=active();
    if(!ready||!r||!M.running(r))return;
    if(M.spent(r)>=M.limit(r))return settle(r);
    if(r.away){M.pause(r);persist();confirming=false;refresh()}
 }
 document.addEventListener('visibilitychange',()=>document.hidden?background():tick());
 window.addEventListener('pagehide',background);
 window.addEventListener('pageshow',tick);

 function dateText(t){
    const d=new Date(t);return (d.getMonth()+1)+'月'+d.getDate()+'日';
 }
 function stamp(from,to){
    const d=new Date(from),year=d.getFullYear()+' 年';
    if(unit==='year')return year;
    if(unit==='month')return year+' '+(d.getMonth()+1)+' 月';
    if(unit==='week')return (d.getFullYear()===new Date().getFullYear()?'':year+' ')+dateText(from)+' – '+dateText(to-1);
    return year+' '+dateText(from);
 }
 function record({r,ms,index}){
   const cross=C.day(r.at)!==C.day(r.end);
   const name=esc(r.tag),when=dateText(r.at)+' '+time(r.at)+' – '+(cross?dateText(r.end)+' ':'')+time(r.end);
   return `<div class="g-entry ${r.ok?'':'partial'}">${pic(r.kind)}<div><b>${name}</b><small>${when}</small><small>${M.trees[r.kind]} · ${r.ok?'已入林':'提前结束'}${r.pages40?' · 打开 '+r.pages40+' 页':''}${r.parts.length>1?' · 有暂停':''}${ms!==r.ms?' · 本期 '+duration(ms):''}</small></div><span>${duration(r.ms)}${button(icon('x',14),'remove('+index+')','g-remove','aria-label="删除'+when+'的记录"')}</span></div>`;
 }
 function barLabel(i){
    return unit==='day'?i+' 时':unit==='week'?'周'+'一二三四五六日'[i]:unit==='month'?(i+1)+' 日':(i+1)+' 月';
 }
 function forest(s){
    const {from,to,total,bars,items,done,early,tags}=s;
    const max=Math.max(1,...bars),pages=Math.max(1,Math.ceil(done.length/perLeaf));
    plot=Math.max(0,Math.min(pages-1,plot));
    const previous=button(icon('back',19),'shift(-1)','g-turn','aria-label="上一时段"');
    const next=button(icon('next',19),'shift(1)','g-turn','aria-label="下一时段" '+(to>Date.now()?'disabled':''));
    const start=plot*perLeaf;
    leaf=done.slice(start,start+perLeaf);
    if(!leaf.includes(picked))picked=leaf[0];
    const labels=unit==='day'?[0,6,12,18,23]:unit==='month'?[0,6,13,20,27]:null;
    return `<div class="g-forest">
      <div class="g-period" role="group" aria-label="统计范围">${['日','周','月','年'].map((x,i)=>button(x,'range('+i+')','',selected(unit===units[i]))).join('')}</div>
      <div class="g-row g-dates">${previous}${button(stamp(from,to)+(to<=Date.now()?'　↺':''),'today()','g-title','title="回到本期"')}${next}</div>
      <div class="g-numbers"><span><b>${duration(total)}</b>专注时长</span><span><b>${done.length}</b>种成</span><span><b>${early}</b>提前结束</span></div>
      ${leaf.length?`<div class="g-row g-folhead48"><strong>树木手记</strong>
        ${pages>1?`<div class="g-plots">${button(icon('back',16),'plotBy(-1)','g-turn','aria-label="上一页树木" '+(plot===0?'disabled':''))}<span>${plot+1} / ${pages}</span>${button(icon('next',16),'plotBy(1)','g-turn','aria-label="下一页树木" '+(plot+1===pages?'disabled':''))}</div>`:`<small>${new Set(done.map(r=>r.kind)).size} 个树种</small>`}
      </div>${album()}`:''}
      ${!items.length?`<div class="g-empty"><p>这段时间还没有专注记录</p>${button('去种一棵','again()','g-sub')}</div>`:`
      <div class="g-row g-chhead"><b>专注分布</b><small id="g35Bar" aria-live="polite">点柱形看时长</small></div>
      <div class="g-chart ${unit}" role="group" aria-label="专注时长分布">${bars.map((v,i)=>{
        const text=barLabel(i)+' · '+duration(v);
        const shown=(!labels||labels.includes(i))?barLabel(i).replace(/ 时| 日| 月|周/g,''):'';
        return button(`<i style="height:${v?Math.max(4,v/max*62):2}px" class="${v?'on':''}"></i><span>${shown}</span>`,"bar(this)",'','aria-label="'+text+'"');
      }).join('')}</div>
      <div class="g-tags">${[...tags].sort((a,b)=>b[1]-a[1]).map(([t,v])=>`<span><i></i>${esc(t)} · ${duration(v)}</span>`).join('')}</div>
      <div class="g-row g-chhead"><b>专注记录</b><small>共 ${items.length} 次</small></div>
      <p class="g-note">时长按实际专注时间统计，包含提前结束的时间。跨日分开计算，树只在完成时计入一次。</p>
      <div class="g-log">${items.slice(0,more).map(record).join('')}</div>
      ${items.length>more?button('查看更多','loadMore()','g-end'):''}`}
    </div>`;
 }
 function bar(el){
    host().querySelector('.g-chart .chosen')?.classList.remove('chosen');
    el.classList.add('chosen');$('g35Bar').textContent=el.getAttribute('aria-label');
 }
 function remove(i){
    const r=log()[i];
    if(!r||!confirm('删除「'+r.tag+'」这次 '+duration(r.ms)+' 的记录？相关树木、统计和成就会一并更新。'))return;
    state.grove35.splice(i,1);result=null;GroveCheckpoint.store(state);save();Lake40.sync();refresh();
 }
 function seal(i){
   // Enamel, a fine brass bevel and a custom engraving for each milestone.
   const forms=[
    '<path d="M32 47Q32 31 18 30Q20 41 32 41Q32 24 46 20Q46 34 32 36M21 49Q32 43 43 49"/>',
    '<path d="M21 45Q28 31 42 19M24 39Q15 34 22 24Q28 28 24 39M30 32Q38 28 45 32Q37 39 30 32M36 25Q31 16 44 16Q45 23 36 25M23 43Q34 38 39 44Q30 50 23 43"/>',
    '<path d="M21 18H43M21 46H43M24 18C24 29 40 35 40 46M40 18C40 29 24 35 24 46M28 25H36M28 42L32 38L36 42Z"/>',
    '<path d="M32 16L20 38H44L32 16M23 27L15 42H49L41 27M32 38V48M25 48H39"/>',
    Array.from({length:7},(_,k)=>`<path transform="rotate(${k*360/7} 32 32)" d="M32 27Q22 15 32 15Q42 15 32 27"/>`).join('')+'<circle cx="32" cy="32" r="3"/>',
    Array.from({length:6},(_,k)=>`<path transform="rotate(${k*60} 32 32)" d="M32 32Q17 23 32 15Q44 23 32 32"/>`).join(''),
    '<path d="M16 40Q32 54 48 40M32 45V32M22 33Q32 43 42 33M17 30Q30 27 32 40Q17 40 17 30ZM47 30Q34 27 32 40Q47 40 47 30ZM32 16Q42 26 32 33Q22 26 32 16Z"/>',
    '<path d="M32 48V28M32 41L22 31M32 39L42 29M25 48H39M23 37C12 37 13 23 24 23C28 11 43 16 42 25C55 27 48 40 41 37"/>'
   ];
   return `<div class="g-seal" style="--ink:${['#35896f','#679140','#de8b3f','#277883','#c76877','#8673af','#b8653d','#3a5d68'][i]}"><svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="32" r="25" stroke-width=".8" stroke-dasharray="1.1 3.25"/>${forms[i]}</svg></div>`;
 }
 function medals(){
    const list=M.achievements(log()),n=list.filter(([, ,v,goal])=>v>=goal).length;
    return `<div class="g-awards"><div class="g-row g-chhead"><strong>杏林印记</strong><span>已获得 ${n} / ${list.length}</span></div>
    <p class="g-note">只统计达成目标的专注。连续天数取历史最长纪录。</p>
    <div class="g-grid">${list.map(([name,desc,v,goal],i)=>`<div class="g-medal ${v>=goal?'earned':''}">${seal(i)}<div><b>${name}</b><small>${desc}</small></div><span>${v>=goal?'已获得':v+' / '+goal}</span><div class="g-track"><i style="transform:scaleX(${Math.min(1,v/goal)})"></i></div></div>`).join('')}</div></div>`;
 }
 function loadMore(){more+=12;paint()}
 function range(i){unit=units[i];picked=null;plot=0;more=6;paint(true)}
 function plotBy(i){
    plot+=i;paint();
    const el=host().querySelector('.g-folhead48');
    if(el?.getBoundingClientRect().bottom<75)el.scrollIntoView({block:'start'});
 }
 function today(){anchor=Date.now();picked=null;plot=0;more=6;paint(true)}
 function shift(i){
    anchor=Math.min(Date.now(),M.plus(M.period(anchor,unit).from,unit,i));
    picked=null;plot=0;more=6;paint(true);
 }
 function switchTo(i){
    if(tab===i)return;
    tab=i;confirming=false;picked=null;plot=0;more=6;
    if(i===1)anchor=Date.now();
    paint(true);
 }
 function paint(top=false){
   const node=host();if(!node)return;
   const owner=node.closest('section'),old=node.querySelector('.g-scene'),pos=node.querySelector(wide()?'.g-content':'.g-body')?.scrollTop||0;
   const optionsOpen=$('g35Options')&&!$('g35Options').hidden;
   const r=active(),data=tab===1?M.stats(log(),anchor,unit):null;
   if(!r&&tab===0&&!draft)draft={...M.standard,...state.focusChoice35};
   showing=false;
   const view=data?'forest':tab===2?'medals':r?'timer':result?'finish':'choice';
   const html=data?forest(data):tab===2?medals():r?underway(r):result?celebrate():choices();
   const was=node.dataset.view;node.dataset.view=view;
   if(!data){leaf=[];picked=null}
   node.innerHTML=`<div class="g-tabs" role="group" aria-label="专注视图">${tabs.map((t,i)=>button(i===0&&r?label(r).split(' · ')[0]:t,'switchTo('+i+')','',selected(tab===i))).join('')}</div>
    ${button('','relight()','g-light','id="g35Light"')}<span id="g35Weather" hidden></span>
    <div class="g-body"><div class="g-layout"><div class="g-stage">${hero()}${view==='timer'?clockFace(r):''}</div><div class="g-content">${html}</div></div></div>`;
   const scene=node.querySelector('.g-scene'),body=node.querySelector('.g-body');
   if(old)scene.replaceWith(old);
   touch(old||scene,data?Math.ceil(data.done.length/perLeaf):1,leaf.length);
   body.onscroll=()=>owner.classList.toggle('g-scrolled',body.scrollTop>16);
   lighting();quiet(view==='timer'&&ghost);
   if(data)art(picked?.kind??0,picked?1:0);
   else if(tab===2)art(log().slice().reverse().find(r=>r.ok)?.kind??0,1);
   else if(r)updateActive(r,M.spent(r));
   else if(result)art(result.kind,result.ok?1:Math.min(.99,result.ms/M.target(result)),top&&result.ok&&was==='timer');
   else{art(draft.kind,1);optionValid()}
   if(!top&&optionsOpen&&$('g35Options')){
      $('g35Options').hidden=false;node.querySelector('.g-options').setAttribute('aria-expanded','true');
   }
   (wide()?node.querySelector('.g-content'):body).scrollTop=top?0:pos;body.onscroll();
   if(was!==view&&Space.motion()){
     node.querySelector('.g-content').animate([{opacity:.4,transform:'translateY(13px)'},{opacity:1,transform:'none'}],{duration:355,easing:'cubic-bezier(.22,.8,.25,1)'});
   }
 }
 function open(minutes=0){
   tick();
   draft={...M.standard,...state.focusChoice35};
   if(minutes>0){draft.minutes=Math.min(180,Math.max(1,Math.round(minutes)));draft.mode='down'}
   tab=0;unit='week';anchor=Date.now();confirming=false;result=null;picked=null;plot=0;more=6;
   modal('专注森林','<div id="g35"></div>');
   const owner=host().closest('section');owner.classList.add('g35-sheet');owner.classList.toggle('g-still',!Space.motion());
   owner.querySelector('header').innerHTML=button(glyph('close',22),'hide()','g-close','aria-label="关闭"');
   owner.querySelector('header button').focus({preventScroll:true});
   ghost=false;
   try{const x=localStorage.getItem('ydx.grove.sky');light=['0','1','2'].includes(x)?Number(x):null}catch{}
   const bounds=matchMedia('(min-width:730px)');
   const orient=matchMedia('(min-width:660px) and (min-aspect-ratio:1/1)');
   bounds.addEventListener?.('change',Flow.appearance);
   orient.addEventListener?.('change',Flow.appearance);
   const observer=new MutationObserver(()=>{
      if(!owner.isConnected){
        observer.disconnect();bounds.removeEventListener?.('change',Flow.appearance);
        orient.removeEventListener?.('change',Flow.appearance);
        if(!host()){leaf=[];picked=null;A.tearDown();Flow.appearance()}
      }
   });
   observer.observe($('overlay'),{childList:true});
   paint();tick();
 }
 return {boot,tick,open,home,quiet,relight,preview,menu,hide,legacy,minute,mode,tag,inputTag,inputMinute,choose,toggle,favorite,useFavorite,options,begin,pause,cancelEnd,stop,switchTo,bar,today,shift,plotBy,recall,range,loadMore,remove,again};
})();

