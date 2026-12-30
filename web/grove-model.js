'use strict';
// Focus state. Dates and open intervals are kept on device. Only settled
// records travel through backups. Each pause closes an interval, so a paused
// night never becomes time studied or a second tree on the next day.
const GroveModel=(()=>{
 const MIN=60000,MAX=180*MIN;
 const trees=['杏花','云杉','银杏','红枫','玉兰','蓝花楹','青竹','丹桂','海棠','垂樱','梧桐','药圃'];
 const standard={kind:0,tag:'刷题',mode:'down',minutes:25,away:false,extend:false};
 const good=(x,msg='杏林记录格式异常，请检查备份')=>{if(!x)throw Error(msg)};
 const validTag=x=>typeof x==='string'&&!!x.trim()&&x.length<=24&&!/[\u0000-\u001f]/.test(x);
 const positive=(n,max=253402300799999)=>Number.isSafeInteger(n)&&n>0&&n<=max;
 function settings(raw){
   good(raw&&Number.isInteger(raw.kind)&&trees[raw.kind]&&validTag(raw.tag)&&['up','down'].includes(raw.mode));
   good(positive(raw.minutes,180)&&typeof raw.away==='boolean'&&typeof raw.extend==='boolean');
   const {kind,tag,mode,minutes,away,extend}=raw;
   return {kind,tag,mode,minutes,away,extend};
 }
 const target=opt=>opt.legacy?opt.remaining:(opt.mode==='up'?5:opt.minutes)*MIN;
 const limit=opt=>opt.mode==='up'||opt.extend?MAX:target(opt);
 function start(opt,now=Date.now()){
   return {...settings(opt),from:now,elapsed:0,parts:[],started:now};
 }
 const running=r=>r.from>0;
 const spent=(r,now=Date.now())=>Math.min(limit(r),r.elapsed+(running(r)?Math.max(0,now-r.from):0));
 function pause(r,now=Date.now()){
   if(!running(r))return;
   const ms=spent(r,now)-r.elapsed;
   if(ms>0)r.parts.push([r.from,r.from+ms]);
   r.elapsed+=ms;r.from=0;
 }
 function resume(r,now=Date.now()){
   if(running(r))return;
   good(now>=(r.parts.at(-1)?.[1]||r.started),'系统时间早于上次暂停时间，请检查时钟');
   r.from=now;
 }
 function finish(r,now=Date.now()){
   pause(r,now);
   if(!r.elapsed)return null;
   const at=r.parts[0][0],end=r.parts.at(-1)[1];
   return {...settings(r),parts:r.parts,at,end,ms:r.elapsed,ok:r.elapsed>=target(r)};
 }
 function validate(records){
   good(Array.isArray(records)&&records.length<=200000);
   let parts=0;
   return records.map(x=>{
     const options=settings(x);
     good(Array.isArray(x.parts)&&x.parts.length&&(parts+=x.parts.length)<=1500000);
     let ms=0,last=0;
     const spans=x.parts.map(p=>{
       good(Array.isArray(p)&&p.length===2);
       const [a,b]=p;
       good(positive(a)&&positive(b)&&a>=last&&b>a&&b-a<=MAX);
       ms+=b-a;last=b;return [a,b];
     });
     good(ms===x.ms&&ms<=limit(options)&&x.ok===(ms>=target(options))&&x.end===last&&x.at===spans[0][0]);
     return {...options,at:x.at,end:last,ms,ok:x.ok,parts:spans,...(positive(x.pages40,1000000)?{pages40:x.pages40}:{})};
   });
 }
 function midnight(t){
   const d=new Date(t);d.setHours(0,0,0,0);return +d;
 }
 function plus(t,unit,k){
   const d=new Date(t);
   if(unit==='year')d.setFullYear(d.getFullYear()+k,0,1);
   else if(unit==='month')d.setMonth(d.getMonth()+k,1);
   else d.setDate(d.getDate()+k*(unit==='week'?7:1));
   return +d;
 }
 function period(time,unit){
   const d=new Date(midnight(time));
   if(unit==='week')d.setDate(d.getDate()-(d.getDay()+6)%7);
   if(unit==='month')d.setDate(1);
   if(unit==='year')d.setMonth(0,1);
   const from=+d,to=plus(from,unit,1);
   const count=unit==='day'?24:unit==='week'?7:unit==='month'?new Date(to-1).getDate():12;
   return {from,to,count,unit};
 }
 function stats(log,time,unit){
   const {from,to,count}=period(time,unit);
   const bars=Array(count).fill(0),tags=new Map(),done=[],items=[];
   let total=0,early=0;
   for(let i=log.length-1;i>=0;i--){
     const r=log[i];if(r.end<=from||r.at>=to)continue;
     let ms=0;
     for(const [a,b] of r.parts){
       let t=Math.max(from,a),end=Math.min(to,b);
       while(t<end){
         const d=new Date(t);
         const slot=unit==='day'?d.getHours():unit==='year'?d.getMonth():unit==='month'?d.getDate()-1:(d.getDay()+6)%7;
         const next=unit==='day'?t+3600000-d.getMinutes()*MIN-d.getSeconds()*1000-d.getMilliseconds():plus(midnight(t),'day',1);
         const until=Math.min(end,next);
         bars[slot]+=until-t;ms+=until-t;t=until;
       }
     }
     if(ms){
       total+=ms;tags.set(r.tag,(tags.get(r.tag)||0)+ms);
       items.push({index:i,ms,r});
       // A tree belongs to the interval containing the final active millisecond.
       if(r.end<=to){if(r.ok)done.push(r);else early++}
     }
   }
   return {total,tags,bars,done,early,items,from,to};
 }
 function achievements(log){
   const successes=log.filter(x=>x.ok),days=new Set(successes.map(x=>midnight(x.end-1)));
   let longest=0,current=0,last;
   for(const t of Array.from(days).sort((a,b)=>a-b)){
      current=last&&t===plus(last,'day',1)?current+1:1;last=t;longest=Math.max(longest,current);
   }
   const n=successes.length,minutes=Math.floor(successes.reduce((sum,x)=>sum+x.ms,0)/MIN);
   return [['初次栽种','种成第 1 棵树',n,1,0],['青枝相伴','连续 3 天种树',longest,3,1],
     ['一寸光阴','完成 60 分钟专注',minutes,60,2],['十木成林','种成 10 棵树',n,10,3],
     ['七日花信','连续 7 天种树',longest,7,4],['六色花园','种齐 6 个树种',new Set(successes.map(x=>x.kind)).size,6,5],
     ['花开十时','完成 600 分钟专注',minutes,600,0],['百木成荫','种成 100 棵树',n,100,1]];
 }
 return {MIN,MAX,trees,standard,settings,start,running,pause,resume,spent,finish,limit,target,validate,midnight,period,plus,stats,achievements,validTag};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=GroveModel;

