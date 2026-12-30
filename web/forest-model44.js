'use strict';
// Charts count attempts. The map counts distinct questions by category plus
// complete blocks of time. No second set of grades is stored.
const ForestModel44=(()=>{
 const block=600000;
 const mainKind=q=>({multi:5,short:1,blank:1,tf:4}[q.kind]??0);
 const windows=['累计','周','日','本次','月','年'];
 const captions=['答对','错题','用时','收藏'],stage=['新芽','生长中','茁壮'];
 const gradedAnswer=r=>r?.done&&!r.omitted40&&typeof r.ok==='boolean';
 const duration=t=>Number.isFinite(t)&&t>0&&t<=86400000?Math.floor(t):0;
 function trail(data,id){
   const dots=[];
   for(let i=data.log.length-1;i>=0&&dots.length<5;i--){
     const x=data.log[i];
     if(x?.id===id&&!x.omitted40&&typeof x.ok==='boolean')dots.push(x.ok);
   }
   return dots.reverse();
 }
 // Anchor local dates at noon. Navigation by calendar field also works across
 // short months, leap days, Monday at midnight, and daylight saving changes.
 function period(span,now,delta=0){
   if(span===0||span===3)return {stamp:now,label:span?'本次答卷':'累计成长',from:'',to:''};
   const start=new Date(now);start.setHours(12,0,0,0);
   const y=start.getFullYear(),m=start.getMonth();
   if(span===1)start.setDate(start.getDate()-(start.getDay()+6)%7+delta*7);
   if(span===2)start.setDate(start.getDate()+delta);
   if(span===4)start.setFullYear(y,m+delta,1);
   if(span===5)start.setFullYear(y+delta,0,1);
   const end=new Date(start);
   if(span===1)end.setDate(end.getDate()+6);
   if(span===4)end.setMonth(end.getMonth()+1,0);
   if(span===5)end.setFullYear(end.getFullYear(),11,31);
   const from=C.day(+start),to=C.day(+end),year=start.getFullYear()+' 年';
   const label=span===5?year:span===4?year+' '+(start.getMonth()+1)+' 月':span===2?from.replaceAll('-','.') :
     from.replaceAll('-','.')+' – '+to.slice(start.getFullYear()===end.getFullYear()?5:0).replaceAll('-','.');
   return {from,to,label,stamp:+start};
 }
 function stats(data,span=0,now=Date.now(),bankSlot=-1,round=null){
   const period48=period(span,now),{from,to}=period48;
   const table=new Map(),groups=[[],[],[],[]],events=[];
   let elapsed=0,graded=0,hits=0,ordinal=0;
   for(const [slot,bank] of data.banks.entries()){
     if(bankSlot!==-1&&slot!==bankSlot)continue;
     for(const q of bank.rows)table.set(q.id,{q,slot});
   }
   function record(x,isRound=false){
     if(!x?.id||x.omitted40||typeof x.ok!=='boolean')return;
     const row=table.get(x.id);if(!row)return;
     const a=row.a??={right:0,wrong:0,run:0,days:0,time:0,hit:0,miss:0,stamp:0};
     const day=x.day||(x.at?C.day(x.at):'');
     if(!isRound){
       if(x.ok){
         a.run++;
         if(day&&a.lastGood!==day){a.days++;a.lastGood=day}
         a.right++;
       }else{a.run=0;a.days=0;a.lastGood='';a.wrong++}
       if(span===3||from&&(!day||day<from||day>to))return;
     }
     const ms=duration(x.elapsed),at=isRound?ordinal+1:Number(x.at)||Date.parse(day+'T12:00:00')||0;
     if(x.ok){a.hit++;hits++}else a.miss++;
     a.stamp=isRound?-ordinal:Math.max(at,a.stamp);a.time+=ms;
     events.push({at,day,order:ordinal++,ms,row,ok:x.ok,timed:!!x.at});
   }
   for(const x of data.log||[])record(x);
   if(span===3&&round)round.res.forEach((r,i)=>{
     if(gradedAnswer(r))record({...r,id:round.rows[i]?.id},true);
   });
   for(const row of table.values()){
     const {q,a}=row;
     if(span===3&&!a?.hit&&!a?.miss)continue;
     const mastered=q.mastered||(q.r?.wrong&&q.r.needs===false);
     row.level=mastered?2:!a?.run?0:a.wrong||q.r?.needs?1:a.days>=2?2:a.run>=2?1:0;
     row.kind=mainKind(q);
     if(q.star&&(!from||(q.starAt48&&C.day(q.starAt48)>=from&&C.day(q.starAt48)<=to)))groups[3].push({...row,kind:2});
     if(!a)continue;
     elapsed+=a.time;graded+=a.hit+a.miss;
     if(a.hit)groups[0].push(row);
     if(a.miss)groups[1].push({...row,kind:3});
     if(a.time)groups[2].push({...row,kind:6});
   }
   for(const g of groups)g.sort((a,b)=>(b.a?.stamp||0)-(a.a?.stamp||0));
   const counts=groups.map((g,i)=>i===2?Math.floor(elapsed/block):g.length);
   const total=counts.reduce((a,n)=>a+n,0);
   const strong=groups[0].filter(x=>x.level===2).length;
   const recovered=groups[1].filter(x=>x.level===2).length;
   const mastered=[...table.values()].filter(r=>r.level===2&&(r.a?.hit||r.a?.miss)).length;
   const s={groups,counts,total,elapsed,graded,hits,strong,recovered,mastered,span,bankSlot,period:period48};
   // Keep the first planting position even if a retry changes the order of
   // the records list. Consecutive bamboo shoots are stored as runs.
   const indices=groups.map(g=>new Map(g.map((x,i)=>[x.q.id,i])));
   groups[3].forEach((row,index)=>events.push({at:row.q.starAt48||0,order:ordinal++,favorite:index}));
   events.sort((a,b)=>a.at-b.at||a.order-b.order);
   const runs=[],seen=[new Set(),new Set()];
   let placed=0,spent=0;
   const append=(f,index,count=1,trigger=-1)=>{
     runs.push({f,index,offset:placed,trigger});placed+=count;
   };
   const bins=new Map();
   function bin(key){
     if(!bins.has(key))bins.set(key,{key,n:0,miss:0,ms:0});
     return bins.get(key);
   }
   if(from&&span!==2)for(let d=new Date(period48.stamp);C.day(+d)<=to;d.setDate(d.getDate()+1))bin(C.day(+d).slice(0,span===5?7:10));
   if(span===2)for(let i=0;i<24;i++)bin(String(i).padStart(2,'0'));
   for(const x of events){
     if(x.favorite!=null){append(3,x.favorite);continue}
     const id=x.row.q.id,f=x.ok?0:1;
     if(!seen[f].has(id)){append(f,indices[f].get(id));seen[f].add(id)}
     const n=Math.floor(spent/block);spent+=x.ms;
     const add=Math.floor(spent/block)-n;
     if(add>0)append(2,n,add,indices[2].get(id));
     const key=span===3?String(x.order+1):span===2?(x.timed?String(new Date(x.at).getHours()).padStart(2,'0'):'未知'):
       x.day?.slice(0,span===5||span===0?7:10)||'未知';
     const b=bin(key);b.n++;if(!x.ok)b.miss++;b.ms+=x.ms;
   }
   s.bins=[...bins.values()];
   if(!span)s.bins.sort((a,b)=>a.key.localeCompare(b.key));
   // Bound DOM work for long answer sheets or many years of study.
   if(s.bins.length>36){
     const step=Math.ceil(s.bins.length/30),out=[];
     s.bins.forEach((bin,i)=>{
       if(!(i%step))out.push({key:bin.key,n:0,miss:0,ms:0});
       const g=out.at(-1);g.n+=bin.n;g.miss+=bin.miss;g.ms+=bin.ms;g.last=bin.key;
     });
     s.bins=out;
   }
   s.plot=slot=>{
     if(slot<0||slot>=total)return null;
     let lo=0,hi=runs.length;
     while(lo+1<hi){const m=(lo+hi)>>1;if(runs[m].offset<=slot)lo=m;else hi=m}
     const r=runs[lo],i=r.f===2?r.trigger:r.index,row=groups[r.f][i];
     return {f:r.f,index:i,kind:row.kind,level:r.f===2?2:row.level,no:r.index+slot-r.offset,slot};
   };
   return s;
 }
 return {stats,period,windows,captions,stage,block,trail,gradedAnswer};
})();

