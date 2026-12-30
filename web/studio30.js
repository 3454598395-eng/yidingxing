'use strict';
// The first item is also the untinted, section-coloured default.
const Studio30=(()=>{
  const schemes=[
    ['mist','晴川','伸缩标签','stretch','mist','#f5f5f7','#eb9b7b','#748bc2','#97b3a7'],
    ['sun','晨曦','抽屉书签','tabs','paper','#fbf6f0','#edac65','#c77167','#8d5375'],
    ['pine','山岚','磨砂透镜','lens','mist','#f1f6f3','#72a794','#477875','#c49058'],
    ['dusk','暮色','翻面选中','flip','mist','#f7f4fa','#9770b9','#de8778','#665d9b'],
    ['pearl','月白','双岛开合','islands','mist','#f6f7f8','#c1cbd5','#889bad','#526879'],
    ['midnight','深夜','墨滴相连','ink','dark','#18191d','#445266','#7e7082','#e1b881']
  ];
  const labels={quick:'练习快捷操作',grove:'专注森林与做题森林',today:'今日进度',ai:'AI 整理题库',recent:'最近阅读',practice:'练习工坊'};
  const pref=()=>state.studio30||{};
  const cfg=()=>schemes.find(x=>x[0]===pref().theme)||schemes[0];
  const order=()=>[...new Set([...(pref().order||[]),...Object.keys(labels)])].filter(x=>Object.hasOwn(labels,x));
  const visible=k=>!(pref().off||[]).includes(k);
  const still=()=>!Space.motion()||!Element.prototype.animate;
  const h=()=>new Date().getHours();
  const daytime=()=>h()<5?'night':h()<11?'am':h()<17?'day':h()<20?'sunset':'night';
  const lightIndex=()=>({sun:2,pine:1,dusk:2,pearl:0,midnight:0})[cfg()[0]]??({am:1,day:0,sunset:2,night:0})[daytime()];
  function topline(compact=false){
    const name=pref().name;
    if(name)return esc(({am:'早上好',day:'你好',sunset:'傍晚好',night:'晚上好'})[daytime()]+'，'+String(name).slice(0,9));
    const today=new Date();
    if(compact)return today.toLocaleDateString('zh-CN',{month:'long',day:'numeric'})+' 周'+'日一二三四五六'[today.getDay()];
    return today.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'});
  }
  Object.assign(paths,{
    palette:'M12 3a9 9 0 0 0 0 18c5 0-1.4-6 3.5-6H18c5 0 4.3-12-6-12ZM7 12h.5m1-4h.5m4-1h.5m3.5 3h.5',
    spark:'M5 20v-5m7 5V4m7 16V9M2 8l4-4 3 2 4-4',
    practice:'M11 4h-5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M8 15l.7-3.6L17 3q1.4-1.4 3 .2t.2 3L12 14.5 8 15ZM15 5l3.5 3.5M8 18h7',
    archive:'M3 4h18v4H3zM5 8v12h14V8m-10 5h6',
    undo:'M9 5 3 11l6 6M4 11h10q7 0 7 8',
    focus:'M3 9V6q0-3 3-3h3m6 0h3q3 0 3 3v3M3 15v3q0 3 3 3h3m6 0h3q3 0 3-3v-3M12 9a3 3 0 1 0 .1 0Z',
    clock:'M12 3a9 9 0 1 1-9 9M12 7v5l3 2M3 5v5h5M3 10q2-7 9-7',
    tab:'M8 3h12v15h-3M4 6h12v15H4zM7 10h6m-6 4h4'
  });
  function subjects(){
    if(state.banks.length<2||!visible('subjects'))return '';
    const counts=new Map();
    for(const bank of state.banks)counts.set(bank.name,(counts.get(bank.name)||0)+1);
    const name=(x,i)=>counts.get(x.name)>1?(i+1)+' · '+x.name:x.name;
    return `<div role="group" aria-label="切换科目" class="s30-subjects">${state.banks.map((x,i)=>`<button aria-pressed="${i===state.i}" onclick="Studio30.choose(${i})" title="${esc(name(x,i))}">${esc(name(x,i))}</button>`).join('')}</div>`;
  }
  function switchBank(i){
    if(i===state.i||!state.banks[i])return;
    const prev=state.i,left=document.querySelector('main .s30-subjects')?.scrollLeft||0;
    choose(i);
    const main=document.querySelector('main'),strip=main.querySelector('.s30-subjects');
    if(strip){strip.scrollLeft=left;center(strip,true)}
    if(still())return;
    const dx=prev<i?1:-1;
    for(const el of main.querySelectorAll('.folio-body>*,.hero .landscape,.today-plan,.ai-entry')){
      const bg=el.classList.contains('landscape');
      el.animate([{opacity:bg?.63:0,transform:'translateX('+dx*(bg?6:18)+'px) scale('+(bg?1.06:1)+')'},{opacity:1,transform:'none'}],{duration:bg?456:353,easing:'cubic-bezier(.2,.78,.24,1)'});
    }
    Flow.buzz('select');
  }
  function center(strip,smooth=false){
    const el=strip?.querySelector('[aria-pressed=true]');if(!el)return;
    const x=el.getBoundingClientRect(),s=strip.getBoundingClientRect();
    if(x.left<s.left||x.right>s.right)strip.scrollBy({left:x.x-s.x+(x.width-s.width)/2,behavior:smooth&&!still()?'smooth':'instant'});
  }
  function insight(plan,n,due){
    const count=due;
    const seconds=state.log.slice(-60).map(x=>x.elapsed/1000).filter(x=>x>2&&x<300).sort((a,b)=>a-b);
    const estimate=seconds.length>=3?' · 约 '+Math.max(1,Math.round(count*seconds[Math.floor(seconds.length/2)]/60))+' 分钟':'';
    if(plan.done>=plan.goal)return `<div class="s30-finish">${icon('tick',16)} 今天的目标已完成${n>plan.done?' · 共作答 '+n+' 次':''}</div>`;
    if(due)return btn('先巩固 '+due+' 道题'+estimate+icon('next',14),"start('到期')",'s30-insight');
    return n>plan.done?`<div class="s30-finish">共作答 ${n} 次，重复题只计一次进度</div>`:'';
  }
  function nextAt(cur){
    if(!cur)return 0;
    const i=cur.idx??0;
    return !cur.mode&&cur.res?.[i]?.done&&Number.isInteger(b.pos)&&cur.ids[b.pos]===Q[b.pos]?.id?b.pos:i;
  }
  function continueButton(label){
    const cur=typeof Practice30!=='undefined'&&Practice30.current();
    const primary=big((cur?'继续练习':label)+' '+icon('arrow',18),cur?'Practice30.resume()':'Modes34.primary()');
    const chip=Sessions31.chip(cur);
    return chip?`<div class="s30-resume">${primary}${chip}</div>`:primary;
  }
  function customizeLink(){
    return `<div class="s30-foot">${btn(icon('sliders',15)+' 编辑首页','Studio30.layout()')}</div>`;
  }
  function options(){
    return Space.list(Space.row('主题与首页',cfg()[1]+' · 点击搭配底栏','Studio30.open()','palette'),Space.row('惯用手与快捷键','按键、防误退、屏幕常亮','Studio30.controls()','sliders'));
  }
  const presets=()=>schemes.map(([k,n,d,,t,c,a,b,z],i)=>`<button class="s30-chip" aria-pressed="${cfg()[0]===k}" onclick="Studio30.detail(${i})">
    <span style="--sheet:${c};--first:${a};--second:${b};--last:${z}"><i></i><i></i><i></i></span>
    <b>${n}</b><small>${d}</small></button>`).join('');
  const entry=()=>Space.row('编辑首页','调整顺序、隐藏模块与修改称呼','Studio30.layout()','首页');
  function open(){
    modal('主题与首页',`<div class="s30-schemes">${presets()}</div>${Space.list(entry(),Space.row('只换底栏','预览六种切换方式','Dock.studio()','dock'),Space.row('惯用手与快捷键','按键、防误退、屏幕常亮','Studio30.controls()','sliders'))}`);
  }
  function detail(i){
    const x=schemes[i];if(!x)return;
    modal(x[1],`<div class="s30-sample" data-preset="${x[0]}">${Folio.coast([0,2,1,2,0,0][i],true)}<span>${x[1]}</span><small>${esc(b?.name||'医定行')}</small></div>
      <div class="d-stage"><div id="s30demo" class="dock-bar" role="group" aria-label="底栏预览"></div><small>${x[2]}</small></div>
      ${big('应用整套主题','Studio30.set('+i+',true)')}${btn('只换配色，保留当前底栏','Studio30.set('+i+',false)','soft')}
      ${btn('查看其他主题','Studio30.open()','wide')}`);
    Dock.tryStyle($('s30demo'),x[3]);$('s30demo').style.setProperty('--blue',x[7]);$('s30demo').style.setProperty('--accent',x[7]);
  }
  function set(i,pair){
    const x=schemes[i];if(!x)return;
    state.studio30={...pref(),theme:x[0]};
    state.appearance={...Space.pref(),accent:'varied',colorChoice:true};
    if(!state.display41)state.reading={...Flow.prefs(),theme:x[4]};
    if(pair)state.dock=x[3];
    Flow.style();apply();save();render();Flow.buzz('ok');toast(x[1]+(pair?' · '+x[2]:' · 已保留底栏'));
  }
  function layout(){
    modal('编辑首页',`<label>称呼<input id="s30name" maxlength="8" value="${esc(pref().name||'')}" placeholder="留空时显示日期"></label>
    <div class="s30-order">${order().map((k,i)=>`<div data-module="${k}"><label><input type="checkbox" ${visible(k)?'checked':''}>${labels[k]}</label>
    <button aria-label="上移${labels[k]}" onclick="Studio30.shift(this,-1)">${icon('back',16)}</button>
    <button aria-label="下移${labels[k]}" onclick="Studio30.shift(this,1)">${icon('next',16)}</button></div>`).join('')}</div>
    <label class="switch">多题库横向切换<input id="s30multi" type="checkbox" ${visible('subjects')?'checked':''}></label>
    <small>封面固定在最前面。最近阅读会在你打开资料后出现。</small>
    ${big('保存首页','Studio30.store()')}${btn('恢复默认布局','Studio30.store(true)','wide')}`);
  }
  function shift(button,dir){
    const el=button.parentNode,other=dir<0?el.previousElementSibling:el.nextElementSibling;
    if(!other)return;
    const y=el.getBoundingClientRect().top;
    if(dir<0)other.before(el);else other.after(el);
    button.focus({preventScroll:true});
    if(!still()){
      const d=y-el.getBoundingClientRect().top;
      [el,other].forEach((n,i)=>n.animate([{transform:'translateY('+(i?-d:d)+'px)'},{transform:'none'}],{duration:244,easing:'ease-out'}));
    }
  }
  function store(reset=false){
    const a=[...$('overlay').querySelectorAll('[data-module]')];
    const off=a.filter(e=>!e.querySelector('input').checked).map(e=>e.dataset.module);
    if(!$('s30multi').checked)off.push('subjects');
    const input=$('s30name');if(!input||input.disabled)return;
    const prior=state.studio30,updated={...pref(),name:reset?'':input.value.trim(),order:reset?[]:a.map(e=>e.dataset.module),off:reset?[]:off};
    state.studio30=updated;
    if(!db){render('首页');toast('当前为临时模式，首页调整仅在本次有效');return}
    const controls=[...input.closest('section').querySelectorAll('input,button:not(header button)')].filter(n=>!n.disabled);
    const fail=()=>{
      if(state.studio30===updated)state.studio30=prior;
      for(const n of controls)n.disabled=false;
      toast('首页未能保存，请检查可用空间后重试');
    };
    const tx=save();if(!tx){fail();return}
    for(const n of controls)n.disabled=true;
    tx.addEventListener('abort',fail,{once:true});
    tx.addEventListener('complete',()=>{
      if(state.studio30!==updated||page!=='首页')return;
      if(!input.isConnected&&!$('overlay').hidden)return;
      render('首页');Flow.buzz('ok');
    },{once:true});
  }
  function shortcuts(area){
    if(state.exam||$('opening'))return;
    const a={
      首页:[['继续练习','Space.bank()&&Studio30.resume()','play'],['想做什么','Find.open()','search'],['编辑首页','Studio30.layout()','sliders']],
      题库:[['导入题库',"render('导入')",'upload'],['AI 整理题库',"Space.bank()&&render('整理中心')",'sparkle'],['练习工坊','Practice30.open()','practice']],
      资料:[['导入资料','Shelf.add()','upload'],['继续阅读','Library30.recent()','资料'],['医学笔记','Workshop30.open()','题库']],
      复习:[['到期复习',"Space.bank()&&start('到期')",'复习'],['记忆卡','Space.bank()&&Deck.open()','tab'],['错因与耗时','Space.bank()&&Report.open()','chart']],
      教务:[['考试安排',"Campus41.enter('exam')",'calendar'],['空教室',"Campus41.enter('room')",'教务'],['成绩分析',"Campus41.enter('grade')",'chart']],
      学习通:[['我的课程',"Campus41.enter('course')",'学习通'],['待办作业',"Campus41.enter('work')",'calendar']],
      我的:[['完整备份与恢复','Backup30.open()','archive'],['主题与首页','Studio30.open()','palette'],['学习空间',"render('学习')",'学习']],
      学习:[['个人知识库','Space.bank()&&Vault.open()','题库'],['学情回顾','Space.bank()&&Report.open()','chart']]
    };
    if(!a[area])return;
    Flow.buzz('select');modal(area+' · 快捷操作',Space.list(...a[area].map(([l,f,i])=>Space.row(l,'',f,i))));
    $('overlay').querySelector('section').classList.add('dock-actions');
  }
  const resume=()=>typeof Practice30!=='undefined'&&Practice30.current()?Practice30.resume():start();
  function apply(){
    const root=document.documentElement;
    root.dataset.preset=cfg()[0];root.dataset.hour=daytime();root.dataset.hand=pref().left?'left':'right';
    root.classList.toggle('s30-lite',navigator.deviceMemory<=2||navigator.hardwareConcurrency<=2);
    root.classList.toggle('s30-android',!!window.YdxAndroid);
  }
  function layoutHome(main,preview){
    const side=main.querySelector('.home-layout .side');if(!side)return;
    const quick=main.querySelector('.study-shortcuts');
    const all={quick,today:side.querySelector('.today-plan'),ai:side.querySelector('.ai-entry'),recent:side.querySelector('#sRecent')};
    const el=document.createElement('div');
    el.className='s30-practice';
    el.innerHTML=Space.list(Space.row('练习工坊','五分钟、二选一与多选逐项判断','Practice30.open()','practice'),Space.row('自由组卷','题型配额、章节与范围','Compose40.open()','sliders'),Space.row('考试档案','回看历次自测与考试','Papers40.open()','calendar'));
    all.practice=el;
    if(visible('grove')){
      const wrap=document.createElement('div');wrap.innerHTML=Forest44.home();all.grove=wrap.firstElementChild;
    }
    for(const [k,node] of Object.entries(all))if(!visible(k))node?.remove();
    const sorted=order().filter(visible);
    for(const k of sorted){
      if(k==='quick'&&sorted[0]===k)continue;
      if(all[k])side.append(all[k]);
    }
    if(!preview){
      Quality.finishOverview(main.querySelector('[data-checking31]'),b);
      requestAnimationFrame(()=>{
        if(page!=='首页')return;
        center(main.querySelector('.s30-subjects'));
        const fin=main.querySelector('.study-progress svg+svg');
        if(fin&&typeof Scenes30!=='undefined'&&typeof Scenes30.goal==='function')Scenes30.goal(fin);
      });
    }
  }
  function mount(main,area,at,preview){
    if(!preview){apply();wake()}
    if(area==='首页'&&b)layoutHome(main,preview);
    if(area==='题库'&&b)main.querySelector('.d-books')?.insertAdjacentHTML('afterend',Space.list(Space.row('练习工坊','按时间、题型或错因出题','Practice30.open()','practice')));
    if(typeof Library30!=='undefined')Library30.mount?.(main,area,at,preview);
    if(typeof Workshop30!=='undefined')Workshop30.mount?.(main,area,at,preview);
    if(!preview&&typeof Scenes30!=='undefined')Scenes30.mount?.(main,area);
  }
  document.addEventListener('visibilitychange',()=>{wake();if(!document.hidden)apply()});
  const checks=[['left','常用操作放在左侧'],['guard','离开未完成的练习前提醒'],['wake','阅读和练习时保持亮屏']];
  function controls(){
    const p=pref();
    modal('惯用手与快捷键',checks.map(([k,l])=>`<label class="switch">${l}<input id="s30-${k}" type="checkbox" ${p[k]?'checked':''}></label>`).join('')+
      `<small>${navigator.wakeLock?'常亮会增加耗电，退到后台时自动释放。':'这个容器不支持常亮请求，系统的锁屏设置仍然生效。'}</small>
      <h3>外接键盘</h3><small>使用单个英文字母、数字或标点。方向键与回车仍然有效，A 至 H 留给选项。</small>
      <div class="fields">${['上一题','下一题','收藏'].map((l,i)=>`<label>${l}<input id="s30-key${i}" maxlength="1" value="${esc(p.keys?.[i]||'jkm'[i])}"></label>`).join('')}</div>${big('完成','Studio30.saveControls()')}`);
    if(!navigator.wakeLock)$('s30-wake').disabled=true;
  }
  function saveControls(){
    const keys=[0,1,2].map(i=>$('s30-key'+i).value.toLowerCase().trim());
    if(new Set(keys).size!==3||keys.some(x=>!/^[!-~]$/.test(x)||/[a-h]/.test(x)))return toast('请设置三个不同的键，避开 A 至 H');
    const value=Object.fromEntries(checks.map(([k])=>[k,$('s30-'+k).checked]));
    state.studio30={...pref(),...value,keys};save();apply();wake();dismiss();Flow.buzz('ok');
  }
  let lock,acquiring=false;
  async function wake(){
    const wanted=()=>!!pref().wake&&!document.hidden&&(page==='练习'||page==='资料'&&$('reader'));
    if(!wanted()){const old=lock;lock=null;old?.release().catch(()=>{});return}
    if(!navigator.wakeLock||lock||acquiring)return;
    acquiring=true;
    try{const got=await navigator.wakeLock.request('screen');if(!wanted()){await got.release();return}
      lock=got;lock.addEventListener('release',()=>{if(lock===got)lock=null});
    }catch{toast('本次未能保持亮屏，请检查设备省电设置')}finally{acquiring=false}
  }
  document.addEventListener('keydown',e=>{
    if(page!=='练习'||e.defaultPrevented||!session||e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.repeat||!$('overlay').hidden||$('opening')||e.target.closest?.('textarea,input,select,[contenteditable]'))return;
    const k=e.key.toLowerCase(),hit=(pref().keys||['j','k','m']).indexOf(k);
    if(hit<0||session.rows[idx]?.opts?.length>C.ABC.indexOf(k.toUpperCase())&&C.ABC.includes(k.toUpperCase()))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(hit===2)document.querySelector('main [aria-label*=收藏]')?.click();else jump(idx+(hit?1:-1));
  },true);
  return {mount,lightIndex,subjects,topline,choose:switchBank,nextAt,continueButton,insight,customizeLink,options,open,detail,set,layout,shift,store,shortcuts,pref,controls,saveControls,wake,resume,apply};
})();
