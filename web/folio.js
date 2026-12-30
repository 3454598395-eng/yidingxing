'use strict';
// Generated landscape plates are shared by the study screen and book covers.
const Folio=(()=>{
  const art=['sound','tide','dawn'];
  const shade=i=>art[i%art.length]||art[0];
  function coast(i=0,small=false){
    return `<i class="landscape ${shade(i)}" aria-hidden="true">${small?'':'<svg class="sail" width="28" height="35" viewBox="0 0 28 35"><path fill="#fff6dc" d="M13 0 4 22H13ZM15 8V22H22Z"/><path fill="#182635" d="M1 23H27L22 26H6Z"/><path d="M4 28h19m-16 2h12m-9 3h6" stroke="#fff9d7" opacity=".7"/></svg>'}</i>`;
  }
  function arc(count,total,size=48){
    const v=Math.max(0,Math.min(100,count/Math.max(1,total)*100));
    return `<svg class="folio-ring" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 50 50" fill="none" stroke="currentColor" stroke-width="4.8"><defs><linearGradient id="daily-spectrum" x1=".15" y1="0" x2=".88" y2="1"><stop stop-color="#ff9937"/><stop offset=".5" stop-color="#ee4578"/><stop offset="1" stop-color="#9846e3"/></linearGradient></defs><circle cx="25" cy="25" r="20" opacity=".14"/><circle class="ring-value" cx="25" cy="25" r="20" stroke-linecap="round" pathLength="100" opacity="${v>0?1:0}" stroke-dasharray="${v} 100" transform="rotate(-90 25 25)"/></svg>`;
  }
  function today(n,ratio,review,unique){
    const p={done:unique,goal:b.goal||Math.min(20,Q.length)},done=Math.min(p.done,p.goal);
    if(!n&&!review)return `<div class="today-plan day-idle">
      <div class="plan-copy">${btn(icon('calendar',16)+' 学习计划','Pace.open()','link calendar-link')}<h2>今日计划</h2></div>
      <p>${p.goal?'今天先练 <b>'+p.goal+'</b> 道题':'先从第一道题开始'}</p></div>`;
    return `<div class="today-plan">
      <div class="plan-copy">${btn(icon('calendar',16)+' 学习计划','Pace.open()','link calendar-link')}<h2>今日进度</h2></div>
      <div class="study-metrics">
        <button onclick="Pace.open()" class="daily-button"><span><b>${p.done}</b><small> / ${p.goal}</small></span><small>已练题数</small></button>
        <span title="按今天的 ${n} 次作答统计"><b>${ratio}</b><small>正确率</small></span>
        <button onclick="render('复习')"><b>${review}</b><small>待复习</small></button>
        <button aria-label="今日计划，已完成 ${done} 道" onclick="Pace.open()" class="study-progress">${arc(done,p.goal,49)}${p.goal&&done>=p.goal?icon('tick',20):'<span class="completion">'+Math.floor(done/Math.max(1,p.goal)*100)+'%</span>'}</button>
      </div>${Studio30.insight(p,n,review)}</div>`;
  }
  function cover(meta){
    const {scope,name,done,label}=meta,progress=Modes34.progress(done);
    return `<div class="hero folio-focus" data-origin="练习" onclick="if(!event.target.closest('button')&&!window.getSelection()?.toString())this.querySelector('.primary').click()">
      ${coast(Studio30.lightIndex())}
      <div class="folio-body">
        ${go(esc(scope&&scope!==name?scope:'切换题库')+' '+icon('down',14),'题库','deck-title')}
        <h1 class="${name.length>8?'long':''}">${esc(name)}</h1>
        <div class="folio-info"><small>${progress.text}</small><progress aria-label="${progress.label}" max="${progress.total}" value="${progress.value}"></progress></div>
        ${Studio30.continueButton(label)}
      </div>
    </div>`;
  }
  function quick(){
    return Modes34.quick();
  }
  function profile(main){
    const all=state.log||[],days=Number(main?.querySelector('[data-study-days]')?.dataset.studyDays??new Set(all.map(x=>x.day)).size);
    return `<div class="profile">${coast(2,true)}${Opening.badge()}
     ${days?`<div><small>累计学习</small><p><strong>${days}</strong> 天</p>
     <span>${state.banks.length} 份题库　·　${all.length} 次作答</span></div>
     ${btn('学情回顾 '+icon('next',14),"Space.bank()&&Report.open()",'profile-link')}`:
     `<div class="profile-first"><small>${Studio30.topline()}</small><p>${state.banks.length?'我的学习记录':'欢迎来到医定行'}</p>
     <span>${state.banks.length?'已添加 '+state.banks.length+' 份题库':'学习记录只保存在本机'}</span></div>`}</div>`;
  }
  function jacket(x,i){
    const count=x.rows.filter(q=>q.r).length;
    return `<div class="library-line">${btn(`<i class="little-book"><i class="foil"></i>${coast(i,true)}</i>
    <span>${x.pinned?'<small>已置顶</small>':''}${esc(x.name)}<small>已练 ${count} / ${x.rows.length} 题　·　${x.rows.filter(missing).length} 题待核对</small></span>`+icon(i===state.i?'tick':'next',17),`choose(${i})`,'wide bank-entry '+(i===state.i?'chosen':''))}${round('pen','manageBank('+i+')','编辑第 '+(i+1)+' 份题库')}</div>`;
  }
  function reviewMenu(){
    modal('复习工具',Space.list(Space.row('我的计划','设置今日目标','Pace.open()','calendar'),
      Space.row('冲刺计划','按科目安排训练','Report.plan()','clock'),
      Space.row('复习资料与试卷','生成复习册或打印试卷','Booklet.open()','题库'),
      Space.row('练习工坊','二选一、多选逐项判断','Practice30.open()','practice')));
  }
  function dueCard(n){
    const future=Q.filter(x=>x.r?.needs&&valid(x)&&!due(x)&&x.r.due).sort((x,y)=>x.r.due-y.r.due)[0];
    const ever=Q.some(x=>x.r);
    const primary=n?'开始复习':ever||Practice30.current()?'继续练习':'开始练习';
    const label=n?'今天还有 '+n+' 题待复习':!ever?'从第一轮练习开始':future?'今天的复习已完成':'今天没有到期题';
    const desc=n?'先练到期和逾期的题目':future?'下次复习 · '+C.day(future.r.due):ever?'可以回看收藏和笔记':'错题和没把握的题会安排复习';
    return `<div class="review-scene">${coast(1,true)}
      <div class="review-caption"><small>${esc(b.name)}</small><h2>${label}</h2><span>${desc}</span>
      ${btn(primary+' '+icon('arrow',16),n?"start('到期')":Practice30.current()?'Practice30.resume()':'start()','start-due')}</div>
      ${n?'':Scenes30.cameo(ever?'happy':'sort')}</div>`;
  }
  function welcome(){
    return `<div class="folio-first start-screen"><div class="first-print">${coast(Studio30.lightIndex())}
     <div class="first-caption"><h1>从第一份题库开始</h1><p>导入题库和课本，随时接着学。</p></div></div>
     <div class="first-text">${go(icon('upload',20)+' 导入题库','导入','primary')}
     ${btn('试用示例题库 '+icon('arrow',18),'demo()','soft')}</div>
     ${go('去资料里添加课本 '+icon('next',15),'资料','link first-read')}${window.YdxAndroid?.storage40?btn('从旧版或备份恢复','Backup30.open()','link first-read'):''}${Forest44.home()}</div>`;
  }
  return {coast,shade,arc,today,cover,quick,profile,jacket,dueCard,reviewMenu,welcome};
})();

