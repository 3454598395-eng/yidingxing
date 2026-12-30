'use strict';
// All view-only time calculations use a single timestamp per list. Keep the
// source strings in details; local checks never represent an online submission.
const Daybook47=(()=>{
 const DAY=86400000,mid=t=>Term43.midnight(t),iso=t=>Term43.iso(t);
 const clock=t=>new Date(t+28800000).toISOString().slice(11,16);
 const gap=(t,now)=>Math.round((mid(t)-mid(now))/DAY);
 function stamp(t){
   const d=Number(t);if(!Number.isFinite(d)||d<=0||d>8640000000000000-28800000)return '同步时间待核对';
   const zone=new Date(d).getTimezoneOffset()===-480?'':'北京时间 ';
   return zone+iso(d).replaceAll('-','/')+' '+clock(d);
 }
 function label(t,now){
   const n=gap(t,now),d=iso(t).split('-');
   return n===0?'今天':n===1?'明天':n===-1?'昨天':(d[0]===iso(now).slice(0,4)?'':d[0]+' 年 ')+Number(d[1])+' 月 '+Number(d[2])+' 日';
 }
 function distance(t,now){
   const n=Math.ceil((t-now)/60000);
   if(n<=0)return '';
   if(n<60)return n+' 分钟';
   if(n>=1440)return '';
   return Math.floor(n/60)+' 小时'+(n%60?' '+n%60+' 分':'');
 }
 function describe(k,r,ref,now){
   const time=Term43.taskTime(k,r[3],ref);
   const {precision,approx,deadline,start,end,at,until}=time;
   const work=k==='work',range=precision==='range',plain=precision==='day';
   const explicitStart=!work&&/开考|开始/.test(r[3]);
   const opened=precision==='opens',ended=until>0&&until<=now;
   const live=!work&&range&&start<=now&&now<end;
   const expired=ended&&!approx;
   const verify=!at||approx&&ended||opened&&now>=start||!deadline&&!plain&&at<=now&&!ended;
   const target=live?end:at;
   const day=verify?0:live?mid(now):mid(at);
   const priority=live?0:verify?Infinity:plain?(work?mid(at):mid(end||at))+DAY-1:at;
   const when=t=>label(t,now)+' '+clock(t);
   const prefix=approx?'约 ':'';
   let detail='时间待定',kind='',counter='';
   if(at){
     if(plain){
       detail=label(at,now)+(end&&end!==at?'至'+label(end,now):'')+' · 时刻待定';
     }else if(opened)detail=when(start)+' 开放 · 截止待定';
     else if(!work&&range){
       detail=when(start)+' – '+(mid(start)===mid(end)?clock(end):when(end));
     }else detail=when(at)+(deadline?' 截止':explicitStart?' 开考':' 考试');
     if(!plain&&!opened&&!ended&&!verify){
       const left=distance(target,now);
       if(left){
         kind=live?'距结束':deadline&&!range||work?'距截止':range||explicitStart?'距开考':'距考试';
         counter=prefix+left;
       }
     }
   }
   const status=expired?(work?'已过截止日':'已结束'):live?'进行中':
     verify&&at?'请核对':!deadline&&!plain&&at<=now&&at?'时间待核对':r[2]||'待核对';
   return {day,priority,detail:prefix+detail,kind,counter,live,verify,expired,
     status:expired&&work&&!plain?'已截止':status,at:target,hot:!!counter&&target-now<=3600000,approx,range};
 }
 function list(m,taskID,now){
   const marks=new Set(m.p.marks||[]);
   return ['work','cxexam'].flatMap(k=>(m.cache[k]?.rows||[]).map((r,i)=>{
     const t=describe(k,r,m.cache[k].at,now);
     const complete=m.done(r[2]),local=marks.has(taskID(k,r));
     return {...t,k,r,i,local,complete,over:!!(local||complete||t.expired)};
   })).sort((a,b)=>Number(a.over)-Number(b.over)||(a.over?(b.at||0)-(a.at||0):a.priority-b.priority));
 }
 function task(item,hero=false){
   const {k,r,i,complete,local,expired,affiliation,detail,status,hot,live,kind,counter}=item;
   const target=esc([r[0],r[1],affiliation].filter(Boolean).join('，'));
   const tick=!complete&&!expired?`<button class="c42btn tick42${local?' marked':''}" type="button" aria-pressed="${local}" aria-label="${local?'恢复待办':'仅在本机标为完成'}，${target}" onclick="Campus41.mark('${k}',${i},this)"><span aria-hidden="true">${local?'✓':''}</span></button>`:'';
   const meta=complete?r[2]:local?'本机完成':status;
   const tag=k==='work'?'作业':'考试';
   const groups=counter.replace('小时 ','小时|').split('|').map(part=>'<span>'+esc(part)+'</span>').join(' ');
   const due=hero&&counter?`<span class="count47"><small>${kind}</small><strong>${groups}</strong></span>`:'';
   const line=`<span class="body47"><small>${tag} · ${esc([r[1]||'学习通',affiliation].filter(Boolean).join(' · '))}</small><b>${esc(r[0])}</b><span class="time47">${esc(detail)}</span></span>`;
   const badge=`<span class="state47">${esc(meta)}</span>`;
   return `<div class="task42${hero?' front47':''}${hot&&!item.over?' hot47':''}${live&&!item.over?' live47':''}${item.over?' over47':''}" data-row47="${k}-${i}">${tick}<button type="button" class="c42btn line42${hero?' deadline42':''}" onclick="Campus41.details('${k}',${i})">${line}<span class="right47">${due}${badge}</span></button></div>`;
 }
 function timeline(entries,now){
   let last=-1;
   return entries.map((item,i)=>{
     const header=item.day!==last?`<div class="date47">${item.day?label(item.day,now):'时间待核对'}</div>`:'';
     last=item.day;
     return header+task(item,i===0);
   }).join('');
 }
 function describeDetail(k,r,at){
   const t=describe(k,r,at,Date.now());
   const caution=t.approx?'按同步时的剩余时长估算，请以官网为准。':t.verify?'时间信息不足，请在官网核对。':'按北京时间显示，提交状态以官网为准。';
   return `<div class="dateInfo47"><b>${esc(t.detail)}</b><small>${caution}</small></div>`;
 }
 return {list,task,timeline,describeDetail,describe,stamp};
})();

