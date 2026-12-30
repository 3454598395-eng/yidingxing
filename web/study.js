'use strict';
// The stored answer always uses the original option keys. Shuffling is a projection only.
const Study=(()=>{
  const defaults={minutes:30,single:1,multi:2,tf:1,limit:0,mix:false,questions:false,practice:false,weighted:false};
  const settings=()=>({...defaults,...state.examOptions});
  const toggle=(id,title,on)=>`<label class="switch"><span>${title}</span><input type="checkbox" id="${id}" ${on?'checked':''}></label>`;
  const input=(k,label,value,max=1000,min=1,step=1)=>`<label>${label}<input type="number" id="ex-${k}" value="${value}" min="${min}" max="${max}" step="${step}" inputmode="decimal"></label>`;
  let pool=null;
  function config(exam=true,subset=null,label=''){
    if(!exam)return Modes34.setup();
    if(!Space.bank()||state.exam)return;
    pool=subset;
    const s=settings(),count=Flow.assemble(subset||Q,false,0,true).length;
    const locked=Flow.packets(Flow.assemble(subset||Q,false,0,true)).length<2;
    modal('限时考试',`<div class="m34-form">
      <p class="m34-source"><b>${esc(label||(subset?'跨科组卷':b.name))}</b><span>可计分客观题 ${count} 道</span></p>
      <div class="fields">${input('minutes','时长（分钟）',s.minutes,240)}${input('limit','题数（0 为全部）',Math.min(s.limit,count),count,0)}</div>
      ${Modes34.order(!locked&&s.questions,locked)}
      ${Modes34.mixRow('mix',s.mix)}
      <details class="m34-points"><summary>每题分值</summary><div class="fields three">${['single','multi','tf'].map(k=>input(k,C.types[k],s[k],1000,.1,.1)).join('')}</div>
      ${toggle('weighted','使用题库原分值',s.weighted)}</details>
      <p class="m34-sub">${count?'按完整病例组出题，题数为上限。交卷后统一看解析，未答计零分。切到后台仍计时，到时自动交卷。':'当前范围没有答案已确认的客观题，可先核对答案，或选择不限时自测。'}</p>
      ${count?big('开始考试','Study.launch()'):btn('改为整卷自测','Study.selfTest()','primary')}</div>`);
  }
  function selfTest(){Modes34.setup(true,pool)}

  function launch(){
    if(!(pool||Q).some(q=>valid(q)&&q.opts.length))return toast('没有可计分的客观题，请先核对答案');
    const s=settings();
    for(const k of ['minutes','limit','single','multi','tf']){
      const field=$('ex-'+k);
      if(!field.value||!field.checkValidity()||!Number.isFinite(+field.value)){
        if(field.closest('details'))field.closest('details').open=true;field.focus();toast('请检查题数、时长与分值');return;
      }
      s[k]=+field.value;
    }
    s.questions=Modes34.value('order34');
    for(const k of ['mix','weighted'])s[k]=$(k).checked;
    if(!Flow.assemble(pool||Q,false,s.limit,true).length)return toast('请增大题数上限，病例不能拆分');
    if(Lab.running())return toast('开始考试前请先暂停整理任务');
    state.examOptions=s;start('考试',0,pool);pool=null;
  }
  function shuffle(a){
    for(let j=a.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[a[j],a[k]]=[a[k],a[j]]}
    return a;
  }
  const perm=(q,mix)=>mix&&q.opts.length>1&&q.kind!=='tf'?shuffle(q.opts.map((_,j)=>j)):null;
  const validOrder=(q,p)=>Array.isArray(p)&&p.length===q.opts.length&&new Set(p).size===p.length&&p.every(i=>Number.isInteger(i)&&i>=0&&i<p.length);
  const src=(r,i)=>r.order?.[i]??i;
  function letters(r,v){
    if(!r.order)return v;
    return r.order.map((k,i)=>v.includes(C.ABC[k])?C.ABC[i]:'').join('');
  }
  function answer(q,r){
    return r.order?[...letters(r,q.ans)].map(a=>a+'  '+q.opts[src(r,C.ABC.indexOf(a))]).join('、'):C.showAnswer(q);
  }
  function score(){
    const s=session.options||settings();let max=0,got=0;
    session.rows.forEach((q,i)=>{const v=Math.round(10*(s.weighted?q.score:s[q.kind]));max+=v;if(session.res[i].ok)got+=v});
    return [got/10,max/10];
  }
  function selfGrade(){
    const q=session.rows[idx],r=session.res[idx];
    modal('对照参考答案',`${r.v?'<small>你的回答</small><p>'+esc(r.v)+'</p>':''}<small>参考要点</small>${Practice2.rubric(q)}<p>${esc(q.exp)}</p>${BookView.info(q)}
      <div class="row">${btn('还需复习','submit(false)','soft')}${big('已答对','submit(true)')}</div>`);
  }
  function clearMastery(){
    const q=session.rows[idx];
    q.mastered=!q.mastered;
    if(q.mastered&&q.r)q.r.needs=false;
    if(!q.mastered&&q.r?.wrong){q.r.needs=true;q.r.due=Date.now();q.r.stage=0}
    save();quiz(true);toast(q.mastered?'已移到「已掌握」':'已取消掌握标记');
  }
  function plan(){
    const dueRows=Q.filter(x=>x.r?.needs&&valid(x));
    const days=Array.from({length:7},(_,i)=>C.day(C.after(Date.now(),i)));
    const dayCounts=days.map((d,i)=>dueRows.filter(q=>i===0?due(q):C.day(q.r.due)===d).length);
    if(!dayCounts.some(Boolean))return '';
    const max=Math.max(1,...dayCounts);
    return `<section class="forecast"><div class="row"><h3>复习日程</h3><small>未来七天</small></div>
    <div class="week">${days.map((d,i)=>`<div><small>${dayCounts[i]}</small><i style="height:${Math.max(3,dayCounts[i]*51/max)}px;opacity:${dayCounts[i]?1:.18}"></i><small>${i?d.slice(-2)+'日':'今天'}</small></div>`).join('')}</div>
    <small>按到期日统计，含逾期题。掌握后不再安排。</small></section>`;
  }
  return {config,selfTest,launch,settings,shuffle,perm,validOrder,src,letters,answer,score,selfGrade,clearMastery,plan};
})();

const Ink=(()=>{
  let strokes=[],canvas,ctx,active,owner,pen;
  const colors=['#135db8','#be462e','#167a66','#25364b'];
  function paint(s){
    const pts=s.points;if(!pts.length)return;
    ctx.lineWidth=s.width;ctx.lineJoin=ctx.lineCap='round';ctx.strokeStyle=colors[s.color];ctx.beginPath();
    pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(pts.length===1)ctx.lineTo(pts[0][0]+.1,pts[0][1]);ctx.stroke();
  }
  function redraw(){ctx.clearRect(0,0,850,780);strokes.forEach(paint)}
  function choose(i){
    pen=i;document.querySelectorAll('.ink-pens button').forEach((el,j)=>el.setAttribute('aria-pressed',i===j));
  }
  function open(){
    if(Modes34.paper(session))return;
    owner=session.rows[idx];strokes=(owner.ink||[]).slice();active=null;
    modal('手写批注',`<details><summary>查看题干</summary>${question(owner)}</details>
      <div class="row"><div class="ink-pens">${colors.map((c,i)=>`<button aria-label="${['蓝','红','绿','墨'][i]}色笔" style="--pen:${c}" onclick="Ink.choose(${i})"></button>`).join('')}</div>
      ${btn('撤销','Ink.undo()')}${btn('清空','Ink.clear()')}</div>
      <canvas aria-label="手写区" width="850" height="780" id="ink"></canvas>
      <small>用手指或触控笔书写。保存后随本题和备份保留。</small>${big('保存批注','Ink.commit()')}`);
    canvas=$('ink');ctx=canvas.getContext('2d');choose(0);redraw();
    function point(e){
      if(!active||active.id!==e.pointerId)return;
      const box=canvas.getBoundingClientRect(),s=active.stroke;
      const pos=[Math.round(Math.max(0,Math.min(850,(e.clientX-box.left)*850/box.width))),Math.round(Math.max(0,Math.min(780,(e.clientY-box.top)*780/box.height)))];
      if(s.points.length>=2000)return;
      const prev=s.points.at(-1);s.points.push(pos);paint({...s,points:prev?[prev,pos]:[pos]});
    }
    canvas.onpointerdown=e=>{
      if(active)return;
      if(strokes.length>=400||strokes.reduce((n,s)=>n+s.points.length,0)>=48000)return toast('这张批注已写满');
      if(e.isTrusted)canvas.setPointerCapture?.(e.pointerId);
      const stroke={color:pen,width:e.pointerType==='pen'?4:5,points:[]};
      strokes.push(stroke);active={id:e.pointerId,stroke};point(e);
    };
    canvas.onpointermove=point;
    canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{if(active?.id===e.pointerId)active=null};
  }
  function commit(){
    if(page!=='练习'||Modes34.paper(session)||owner!==session.rows[idx])return;
    if(strokes.length)owner.ink=strokes;else delete owner.ink;save();quiz(true);toast('批注已保存');
  }
  function validate(v){
    let total=0;
    if(!Array.isArray(v)||v.length>400)throw Error('批注数据异常');
    return v.map(s=>{
      if(!s||!Number.isInteger(s.color)||!colors[s.color]||![4,5].includes(s.width)||!Array.isArray(s.points)||s.points.length>2000||(total+=s.points.length)>50000)throw Error('批注格式异常');
      return {color:s.color,width:s.width,points:s.points.map(p=>{
        if(!Array.isArray(p)||p.length!==2||!p.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=(i?780:850)))throw Error('批注坐标异常');
        return [p[0],p[1]];
      })};
    });
  }
  return {open,choose,commit,validate,undo(){strokes.pop();redraw()},clear(){strokes=[];redraw()}};
})();

