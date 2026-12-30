'use strict';
const Report=(()=>{
  const {row,list,info,chips,tag,field}=Space;
  const sec=n=>n>0&&n<1000?'不足 1 秒':n<60000?Math.round(n/1000)+' 秒':Math.floor(n/60000)+' 分 '+Math.round(n%60000/1000)+' 秒';
  const sum=(xs,key)=>xs.reduce((a,x)=>a+(x[key]||0),0);
  const countBy=(xs,label)=>{const m=new Map();for(const x of xs){const k=label(x);if(k)m.set(k,(m.get(k)||0)+1)}return [...m].sort((a,b)=>b[1]-a[1])};
  const change=xs=>{const a=xs.filter(x=>x.ok===false&&x.firstOK===true).length,d=xs.filter(x=>x.ok===true&&x.firstOK===false).length;return `对改错 ${a}　错改对 ${d}　净变化 ${d>a?'+':''}${d-a} 题`};
  function sessionSummary(xs){
    const done=xs.filter(x=>x.done&&x.ok!=null&&x.elapsed!=null);
    return done.length?info(`本轮作答 ${sec(sum(done,'elapsed'))} · 改选 ${sum(done,'changes')} 次\n${change(done)}`):'';
  }
  let groups=[],mistakes=[],shaky=[],slow=[],ys=[],logs=[];
  function open(){
    if(!Space.bank())return;
    const byId=new Map(Q.map(q=>[q.id,q]));logs=state.log.filter(x=>byId.has(x.id));
    const measured=logs.filter(x=>x.elapsed>0);
    const uns=new Set(logs.filter(x=>x.ok&&x.belief>0).map(x=>x.id));
    const head=countBy(logs.filter(x=>!x.ok),x=>x.reason||'未标注');
    const wrong=new Map();
    for(const x of logs){
      const q=byId.get(x.id);if(x.ok||!x.choice||!q.opts.length)continue;
      for(const c of x.choice)if(!q.ans.includes(c)&&q.opts[C.ABC.indexOf(c)]){const k=q.id+'/'+c;wrong.set(k,{q,c,n:(wrong.get(k)?.n||0)+1})}
    }
    mistakes=[...wrong.values()].sort((a,b)=>b.n-a.n);
    shaky=Q.filter(q=>uns.has(q.id));
    const target=measured.length?Math.round(sum(measured,'elapsed')/measured.length/1000):60;
    slow=[...new Set(measured.filter(x=>x.elapsed>=Math.max(30,target)*1000).map(x=>byId.get(x.id)))];
    const points=new Map();
    for(const q of Q){
      const k=q.topic||q.section||'未归类';
      if(!points.has(k))points.set(k,{k,rows:[],log:[]});
      points.get(k).rows.push(q);
    }
    for(const x of logs){const q=byId.get(x.id);points.get(q.topic||q.section||'未归类').log.push(x)}
    groups=[...points.values()].sort((a,b)=>b.log.filter(v=>!v.ok).length-a.log.filter(v=>!v.ok).length);
    modal('学情回顾',info(b.name+' · '+logs.length+' 次判分')+`<div class="v-score">${rate(logs)}</div>`+
      info((measured.length?`有计时的 ${measured.length} 次平均 ${sec(sum(measured,'elapsed')/measured.length)}，改选 ${sum(measured,'changes')} 次\n${change(logs)}`:'从新作答开始记录耗时和改选。')+'\n初选对比只统计单选与判断。')+
      chips([tag('个性化限时','Report.timed()'),tag('蒙对再练 · '+shaky.length,'Report.practice(1)'),tag('先回忆','Report.practice(2)'),tag('慢题 · '+slow.length,'Report.practice(3)')])+
      '<h3>错因分布</h3>'+info(head.map(([k,n])=>k+' '+n).join('　')||'暂无错题')+
      '<h3>常选的干扰项</h3>'+info('仅展示有选项记录的错题，点击回练原题。')+list(...mistakes.slice(0,6).map(({q,c,n},i)=>row(q.opts[C.ABC.indexOf(c)],`误选 ${n} 次 · 第 ${q.n} 题`,`Report.distract(${i})`,'复习')))+
      '<h3>考点掌握图</h3>'+info('按累计答错次数排列，点击练习该组。')+list(...groups.slice(0,70).map((g,i)=>row(g.k,`${g.rows.length} 题 · 已练 ${new Set(g.log.map(x=>x.id)).size} 题 · 正确率 ${rate(g.log)}`,`Report.group(${i})`,'chart')+`<progress class="v-map" aria-label="正确率" value="${g.log.filter(v=>v.ok).length}" max="${g.log.length||1}"></progress>`)));
  }
  function timed(){
    const xs=logs.filter(x=>x.elapsed>0&&x.ok).map(x=>x.elapsed).sort((a,b)=>a-b);
    const pace=Math.min(300,Math.max(20,Math.round((xs[Math.floor(xs.length/2)]||60000)/1000)));
    modal('个性化限时',info(xs.length?'按你答对题目的用时中位数估算。优先练习错题和慢题。':'暂无答对用时，先按每题一分钟估算。')+field('每题目标秒数','<input type="number" min="10" max="600" id="vSec" value="'+pace+'">')+field('最多题数','<input type="number" min="1" max="200" id="vCount" value="15">')+big('开始限时训练','Report.run()'));
  }
  function run(){
    const n=Math.max(1,Math.min(200,Math.floor(+$('vCount').value))),s=Math.min(600,Math.max(10,+$('vSec').value));
    const packets=Flow.packets(Q);
    const score=g=>g.reduce((m,q)=>m+(q.r?.wrong||0)+(slow.includes(q)?1:0),0);
    const rows=Flow.assemble(packets.sort((a,b)=>score(b)-score(a)).flat(),false,n,true);
    start('考试',0,rows,{minutes:Math.ceil(s*rows.length/60),limit:0,questions:false});
  }
  function plan(){
    if(!Space.bank())return;
    const plans=state.banks.map(x=>Pace.plan(x));
    modal('多科冲刺计划',info('根据考试日期、未做题数和到期错题计算每日建议量。可调整每科的每日目标。')+chips([tag('专注计时','Report.timer()'),tag('练习今日任务','Report.today()')])+
      state.banks.map((x,i)=>{
        const p=plans[i];
        return `<div class="v-tile"><b>${esc(x.name)}</b>${info(Pace.headline(p.dates)+' · 到期 '+p.dueRows.length+' 题 · 未做 '+p.pending.length+' 题\n今天已练 '+p.done+' 题，建议目标 '+Math.min(1000,Math.max(1,p.recommended+p.dueRows.length))+' 题')}<div class="v-line">${field('考试日',`<input type="date" id="d${i}" value="${esc(x.deadline||'')}">`)}${field('每天题数',`<input type="number" min="1" max="1000" id="g${i}" value="${p.goal}">`)}</div></div>`;
      }).join('')+big('保存计划','Report.savePlan()'));
  }
  function savePlan(){
    state.banks.forEach((x,i)=>{x.goal=Math.max(1,Math.min(1000,Math.round(+$('g'+i).value)||1));x.deadline=$('d'+i).value});
    save();render();plan();toast('计划已更新');
  }
  function today(){savePlan();const rows=state.banks.flatMap(x=>Pace.plan(x).rows);if(!rows.length)return toast('今天的计划已完成');start('冲刺计划',0,rows)}
  function year(y=new Date().getFullYear()){
    const xs=state.log.filter(x=>x.day.startsWith(y+'-')),days=new Set(xs.map(x=>x.day)),ms=Array(12).fill(0);
    for(const x of xs)ms[+x.day.slice(5,7)-1]++;
    const peak=Math.max(...ms,1),used=xs.filter(x=>x.elapsed>0);
    const id=new Map(state.banks.flatMap(bank=>bank.rows.map(q=>[q.id,bank.name])));
    const top=countBy(xs,x=>id.get(x.id));
    const choices=[...new Set([...state.log.map(x=>+x.day.slice(0,4)),new Date().getFullYear()])].sort((a,b)=>b-a);
    const recovered=new Set(),wrong=new Set();
    for(const x of xs.slice().sort((a,b)=>(a.at||Date.parse(a.day))-(b.at||Date.parse(b.day))))if(!x.ok)wrong.add(x.id);else if(wrong.has(x.id))recovered.add(x.id);
    modal(y+' · 学习年报',chips(choices.map(t=>tag(t,'Report.year('+t+')')))+(xs.length?
      Year30.entry(y)+`<div class="v-score">${days.size} 天</div><h3>你留下了 ${xs.length} 次作答记录</h3>`+
      info(`练过 ${new Set(xs.map(x=>x.id)).size} 道题 · 正确率 ${rate(xs)}\n${recovered.size} 道题曾经做错，后来又答对了。`)+
      '<div class="v-barplot">'+ms.map((n,i)=>`<div title="${n} 次">${n<1000?n:'千+'}<i style="height:${84*n/peak}px"></i>${i+1}月</div>`).join('')+'</div>'+
      info(used.length?`计时覆盖 ${used.length} 次，共 ${sec(sum(used,'elapsed'))}。`:'早期记录没有计时数据。')+info(change(xs))+
      '<h3>投入最多的题库</h3>'+info(top.slice(0,5).map(([k,n])=>k+'　'+n+' 次').join('\n'))+info('统计来自本机已有判分记录，未记录的学习时间不做估算。')
      :info('这一年暂时没有判分记录。完成练习后，年度回顾会在这里生成。')));
  }
  function timer(n){Grove35.open(n)}
  function setTimer(n){Grove35.legacy(n)}
  function clock(){Grove35.tick()}
  return {sessionSummary,open,plan,savePlan,today,year,clock,timer,setTimer,timed,run,practice:i=>start(i===2?'先回忆':'巩固',0,[[],shaky,Q,slow][i]),group:i=>start('考点练习',0,groups[i].rows),distract:i=>start('干扰项',0,[mistakes[i].q])};
})();
