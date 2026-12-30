'use strict';
// Only the foreground draft gets deltas. Switching the owning token is always
// persisted with a full checkpoint, so a new cursor cannot replay onto a sibling.
const Sessions31=(()=>{
  const stack=()=>b?.paused31||[];
  const label=d=>d.mode==='背题'?'解析阅读':d.mode||'顺序练习';
  const size=()=>stack().length+Number(!!Practice30.current());
  const total=()=>state.banks.reduce((n,z)=>n+Number(!!z.draft30?.ids?.length)+(z.paused31?.length||0),0);
  const touched=r=>r.v||r.done||r.review40||r.revealed||r.pin||r.caseTop||r.readerTop||
    r.excluded||r.split!=null||r.belief!=null||r.first||r.trail?.length||r.labsOpen30||r.judged&&Object.keys(r.judged).length;
  const valuable=d=>d.idx>0||d.mode==='背题'||d.res.some(touched);
  function park(replacing=false,force=false){
    const d=Practice30.current();
    if(!d||replacing||!force&&!valuable(d))return;
    (b.paused31??=[]).unshift(d);
  }
  function pop(owner){
    if(owner.paused31?.length)owner.draft30=owner.paused31.shift();
    else delete owner.draft30;
    if(!owner.paused31?.length)delete owner.paused31;
  }
  function select(token,exact=true,targetId=null){
    const i=stack().findIndex(x=>x.token===token);
    if(i<0||state.exam)return;
    const [d]=b.paused31.splice(i,1);
    park(false,true);b.draft30=d;
    Practice30.resume(exact,false,true,targetId);
  }
  // There is one sequential round per bank. Choosing it again should also
  // restore the unsubmitted answer that is intentionally absent from b.round.
  function sequential(){
    const d=Practice30.current();
    if(d&&!d.mode){Practice30.resume();return true}
    const old=stack().find(x=>!x.mode);
    if(!old)return false;
    select(old.token,false);return true;
  }
  function clock(t){
    if(!t)return '';
    const d=new Date(t),f=n=>String(n).padStart(2,'0');
    return (C.day(t)===C.day()?'今天':(d.getMonth()+1)+' 月 '+d.getDate()+' 日')+' '+f(d.getHours())+':'+f(d.getMinutes());
  }
  function chip(d){
    const n=total();
    if(!n)return '';
    const cursor=Studio30.nextAt(d)+1;
    const text=n>1?n+' 组练习':!d?'其他进度':d.mode==='整卷自测'?'停在第 '+cursor+' 题':'进度 · 第 '+cursor+' 题';
    return btn('<span>'+esc(text)+'</span> '+icon('down',13),'Practice30.options()','s30-resume-mode');
  }
  const options=()=>Continue46.open();
  return {park,pop,sequential,select,options,chip,size,total,touched,label,clock};
})();
