'use strict';
const Insights40=(()=>{
 const {list,row,info}=Space, clock=at=>new Date(at).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false});
 const names=['优先复测','自信答错','改错答案','反复出错','犹豫答对','多选漏项','误选干扰项','易混选项','隔天已稳定'];
 const hints=['先复测还没稳定的题，熟练后退出这份清单。','先说出决定答案的条件，再看解析。','对照第一次选择，找出让你改变主意的那句话。','写下一句自己的判断依据，隔天再试一次。','隐藏选项试着回忆，再逐项核对。','逐项判断，补上没有想起来的条件。','检查每个选项是否都得到题干支持。','按近期实际选择对比，不推断没选过的干扰项。','最近两次复测在不同日期答对，且没有标记模糊或蒙的。'];
 let data=[],dayRows=[],related=[];
 function model(rows){
   const map=new Map(rows.map(q=>[q.id,[]]));
   for(const x of state.log)map.get(x.id)?.push(x);
   return rows.map(q=>{
     const a=map.get(q.id),x=a.at(-1),bad=a.filter(y=>!y.ok),last=bad.at(-1),recent=a.slice(-2);
     if(!x||!valid(q))return null;
     const fixed=bad.length&&recent.length===2&&recent.every(x=>x.ok&&!(x.belief>0))&&recent[0].day!==recent[1].day;
     const tags=[],wrong=last?.choice||'';
     if(bad.some(y=>y.beliefMarked===true&&y.belief===0))tags.push(1);
     if(bad.some(y=>y.firstOK&&y.changes))tags.push(2);
     if(bad.length>=2)tags.push(3);
     if(x.ok&&(x.belief>0||x.changes>0))tags.push(4);
     if(wrong&&q.kind==='multi'){
       if([...q.ans].some(c=>!wrong.includes(c)))tags.push(5);
       if([...wrong].some(c=>!q.ans.includes(c)))tags.push(6);
     }
     const counts=new Map();
     if(q.kind==='single')for(const y of a.slice(-8))for(const c of new Set([...(y.trail||[]),y.first,y.choice]))if(c&&c!==q.ans&&c.length===1&&q.opts[C.ABC.indexOf(c)])counts.set(c,(counts.get(c)||0)+1);
     const pair=[...counts].sort((a,b)=>b[1]-a[1])[0];
     if(pair)tags.push(7);
     if(fixed)tags.push(8);else if(!q.mastered&&(bad.length||tags.includes(4)))tags.push(0);
     const weight=(x.ok?0:4)+Math.min(5,bad.length)+(tags.includes(1)?3:0)+(tags.includes(2)?2:0)+(due(q)?2:0);
     return {q,a,x,last,bad,tags,pair,weight};
   }).filter(Boolean).sort((a,b)=>b.weight-a.weight||b.x.at-a.x.at);
 }
 function open(k=0,n=0){
   const rows=model(Q);data=rows.filter(x=>x.tags.includes(k));
   const counts=names.map((s,j)=>rows.filter(x=>x.tags.includes(j)).length);
   modal('易混清单',`<div class="studio40"><small>${esc(b.name)} · ${rows.length} 题有作答记录</small>
    <div class="actions40">${names.map((s,j)=>btn(s+' '+counts[j],'Insights40.open('+j+')',k===j?'primary':'soft')).join('')}</div>
    <div class="band40">${hints[k]}${data.length?`<div class="actions40">${btn('复测前 '+Math.min(10,data.length)+' 题','Insights40.train('+k+')','primary')}${btn('考前打印','Insights40.print()','soft')}</div>`:'<small>当前没有这类题目。</small>'}</div>
    ${data.slice(n,n+15).map(({q,a,x,bad,tags,pair},i)=>`<details><summary>${esc(q.stem.slice(0,100))}<small>${esc(q.section||'')}　${a.length} 次作答 · 错 ${bad.length} 次</small></summary>
     ${pair?`<div class="band40"><small>近期犹豫或选过 ${pair[1]} 次</small>${esc(q.opts[C.ABC.indexOf(pair[0])])}<small>当前参考选项</small>${esc(q.opts[C.ABC.indexOf(q.ans)])}</div>`:''}
     ${a.slice(-5).reverse().map(y=>`<p><small>${esc(y.day)} · ${y.ok?'对':'错'}${y.beliefMarked?' · '+['会做','模糊','蒙的'][y.belief]:''}${y.firstOK&&!y.ok?' · 从对改错':''}　${esc((y.trail?.length?y.trail:[y.choice]).filter(Boolean).join(' → '))}</small></p>`).join('')}
     ${q.note?`<p>笔记　${esc(q.note)}</p>`:''}<p>${esc(q.exp||'暂无解析')}</p>${btn('单独复测','Insights40.one('+(n+i)+')','soft')}</details>`).join('')}
    <div class="actions40">${n?btn('上一页','Insights40.open('+k+','+(n-15)+')'):''}${data.length>n+15?btn('下一页','Insights40.open('+k+','+(n+15)+')'):''}</div>${info('作答轨迹按当时的原始选项记录，题库修订后请以原卷为准。')}</div>`);
 }
 // Compare only observations with timestamps. A pause of ten minutes ends a sitting.
 function patterns(log){
   const prev=new Map(),groups=Array.from({length:8},()=>[]),durations=new Map();
   let gap=0,run=0;
   for(const x of log){
     const last=prev.get(x.id);
     if(last){
       const days=(Date.parse(x.day)-Date.parse(last.day))/864e5;
       if(days>=1)groups[days===1?0:days<=6?1:2].push(x);
     }
     prev.set(x.id,x);
     if(x.beliefMarked===true&&x.belief!=null)groups[x.belief===0?3:4].push(x);
     if(x.elapsed>0&&x.elapsed<=3600000){
       const info=durations.get(x.id)||{ms:0,attempts:0};
       info.ms+=x.elapsed;info.attempts++;info.ok=x.ok;durations.set(x.id,info);
       if(x.at-gap>600000)run=0;
       // Active answer time, including answers submitted together. No idle gaps.
       groups[run<600000?5:run<1800000?6:7].push(x);
       run+=x.elapsed;gap=x.at;
     }
   }
   const labels=['次日再练','间隔 2–6 天','间隔 7 天以上','标记会做','标记没把握','前 10 分钟','10–30 分钟','30 分钟后'];
   const line=(v,i)=>v.length>=10?`<div class="line40"><span>${labels[i]}</span>${rate(v)} · ${v.length} 次</div>`:'';
   const title=['复测间隔','把握度','连续作答时长'],ranges=[[0,3],[3,5],[5,8]];
   const slices=ranges.map(([a,b],i)=>{
     const lines=groups.slice(a,b).map((v,j)=>line(v,j+a)).join('');
     return lines?'<h3>'+title[i]+'</h3>'+lines:'';
   }).join('');
   const slow=[...durations].filter(([id,r])=>r.attempts>=2&&r.ms>=180000&&!prev.get(id).ok).sort((a,b)=>b[1].ms-a[1].ms);
   const ids=new Map(slow.slice(0,10));const examples=[];
   if(ids.size)for(const q of Q)if(ids.has(q.id)&&valid(q))examples.push(q);
   examples.sort((a,b)=>ids.get(b.id).ms-ids.get(a.id).ms);
   return (slices||info('每组积累 10 次有效作答后，再显示间隔、把握度和时长分布。'))+
     (slices?'<small>只列出满 10 次的组。计时按已记录的作答时长累加，提交间隔超过 10 分钟重计。题型不同，结果仅供参考。</small>':'')+
     (examples.length?'<h3>多次练习仍出错</h3>'+list(...examples.slice(0,3).map(q=>row(q.stem.slice(-32),ids.get(q.id).attempts+' 次 · 共 '+Math.floor(ids.get(q.id).ms/60000)+' 分钟','Insights40.drill('+Q.indexOf(q)+')','next'))):'');
 }
 function habits(){
   const a=state.log.filter(x=>typeof x.ok==='boolean'&&x.at>=Date.now()-30*864e5&&x.at<=Date.now()).sort((a,b)=>a.at-b.at),seen=new Set(),first=[],again=[],changed=a.filter(x=>x.changes&&x.firstOK!=null);
   for(const x of a){(seen.has(x.id)?again:first).push(x);seen.add(x.id)}
   const show=xs=>xs.length?rate(xs)+' · '+xs.length+' 次':'暂无记录';
   return `<details><summary>近 30 天习惯<small>${a.length} 次作答 · ${seen.size} 道题</small></summary>
      <p>期内首次　${show(first)}<br>期内复测　${show(again)}</p>
      <p>改对 ${changed.filter(x=>!x.firstOK&&x.ok).length} 次　改错 ${changed.filter(x=>x.firstOK&&!x.ok).length} 次</p>
      ${['凌晨','上午','下午','晚上'].map((name,i)=>{
        const xs=a.filter(x=>Math.floor(new Date(x.at).getHours()/6)===i);
        return `<div class="line40"><span>${name} · ${i*6}–${(i+1)*6} 时</span>${show(xs)}</div>`
      }).join('')}<small>仅统计已判定的作答，含要点自评。不同时段题型和难度可能不同。</small>${patterns(a)}</details>`;
 }
 function timeline(day=C.day(),at=0){
   if(!/^\d{4}-\d\d-\d\d$/.test(day)||day>C.day())day=C.day();
   const ms=new Date(day+'T12:00:00').getTime();if(!Number.isFinite(ms))return timeline();
   const dayAt=d=>C.day(GroveModel.plus(ms,'day',d));
   const a=state.log.filter(x=>x.day===day),map=new Map(state.banks.flatMap(z=>z.rows.map(q=>[q.id,q])));
   const g=GroveModel.stats(state.grove35||[],ms,'day'),papers=state.papers40||[];
   dayRows=[...new Set(a.map(x=>map.get(x.id)).filter(q=>q&&valid(q)))];
   const entries=a.map(x=>({time:x.at,html:()=>`<div class="event40"><time>${x.at?clock(x.at):'—'}</time><span>${esc(map.get(x.id)?.stem.slice(0,58)||'题目已移出题库')}<small>${x.ok?'答对':'答错'}${x.elapsed?' · '+Math.round(x.elapsed/1000)+' 秒':''}${x.changes?' · 修改 '+x.changes+' 次':''}</small></span></div>`}));
   for(const {r,ms} of g.items)entries.push({time:r.at,html:()=>`<div class="event40"><time>${clock(r.at)}</time><b>${esc(r.tag)} · ${Math.round(ms/60000)} 分钟<small>${esc(GroveModel.trees[r.kind])} · ${r.ok?'已入林':'提前结束'}</small></b></div>`});
   papers.forEach((p,i)=>{if(C.day(p.at)===day)entries.push({time:p.at,html:()=>list(row(p.mode+' · '+p.items.length+' 题',clock(p.at)+'　'+p.bank,'Papers40.show('+i+')','题库'))})});
   entries.sort((a,b)=>b.time-a.time);
   modal('学习时间轴',`<div class="studio40"><div class="line40">${btn('前一天',"Insights40.timeline('"+dayAt(-1)+"')")}<input aria-label="回看日期" type="date" value="${day}" max="${C.day()}" onchange="Insights40.timeline(this.value)" style="width:155px">${day<C.day()?btn('后一天',"Insights40.timeline('"+dayAt(1)+"')"):'<span>今天</span>'}</div>
     <div class="metrics">${metric(new Set(a.map(x=>x.id)).size,'练习题数')+metric(rate(a),'作答正确率')+metric(Math.round(g.total/6e4),'专注分钟')}</div>
     ${habits()}${dayRows.length?btn('重练当天的 '+dayRows.length+' 题','Insights40.repeat()','soft'):''}
     ${entries.length?entries.slice(at,at+25).map(x=>x.html()).join(''):info('这一天还没有练习或专注记录。')}
     <div class="actions40">${at?btn('较新记录',`Insights40.timeline('${day}',${at-25})`):''}${at+25<entries.length?btn('较早记录',`Insights40.timeline('${day}',${at+25})`):''}</div></div>`);
 }
 function more(q){
   related=Q.filter(y=>y!==q&&valid(y)&&(q.topic&&y.topic===q.topic||q.section&&y.section===q.section)).sort((a,b)=>Number(!!b.r?.wrong)-Number(!!a.r?.wrong)||Number(!!a.r)-Number(!!b.r)).slice(0,3);
   return related.length?btn('再练同考点或同章 '+related.length+' 题','Insights40.follow()','soft'):''
 }
 return {timeline,open,model,patterns,drill:i=>Q[i]&&start('重点复测',0,[Q[i]]),more,follow(){start('触类旁通',0,related)},one:i=>start('复测',0,[data[i].q]),repeat:()=>start('当日回看',0,dayRows),
  train:k=>start(k===7?'二选一':'易混复测',0,data.slice(0,10).map(x=>x.q)),print:()=>Paper30.open(data.map(x=>x.q),'考前易混清单','end')};
})();
