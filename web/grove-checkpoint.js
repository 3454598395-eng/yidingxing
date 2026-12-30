'use strict';
// A second, process-independent copy of focus state for Android WebView.
// The bridge is absent on the web, iOS and Mac. No bank, credential, or
// material is passed to it. Never write per frame or on timer ticks.
const GroveCheckpoint=(()=>{
 const M=GroveModel;
 let generation=0,knownLog=null,knownLength=-1,hadStudy=false;
 const bridge=(op,meta='',rows='')=>window.YdxAndroid?.groveCheckpoint?.(op,meta,rows);
 function running(value){
    if(!value)return null;
    const r=M.settings(value),{started,from,elapsed,parts}=value;
    if(!Number.isSafeInteger(started)||started<=0||!Number.isSafeInteger(from)||from<0||
       !Number.isSafeInteger(elapsed)||elapsed<0||elapsed>M.limit(r)||!Array.isArray(parts))throw Error();
    let sum=0,last=started;
    for(const span of parts){
      if(!Array.isArray(span)||span.length!==2)throw Error();
      const [a,b]=span;
      if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||a<last||b<=a)throw Error();
      sum+=b-a;last=b;
    }
    if(sum!==elapsed||from&&from<last)throw Error();
    return {...r,started,from,elapsed,parts};
 }
 function revision(row){
    return Number.isSafeInteger(row)&&row>0?row:0;
 }
 function read(){
    try{
      const raw=bridge('read');
      return raw?JSON.parse(raw):null;
    }catch{return null}
 }
 function needsRetry(){
    return !!read()?.hadStudy;
 }
 function load(s){
    const saved=read();
    hadStudy=!!saved?.hadStudy;
    generation=revision(s.groveRevision36);
    if(!saved||revision(saved.version)<=generation){
      if(window.YdxAndroid?.groveCheckpoint&&db&&(!saved||revision(saved.version)<generation)&&
          (s.sprout35||s.grove35?.length||s.groveFavorite35||generation))store(s,true);
      return false;
    }
    try{
      const rows=M.validate(JSON.parse(bridge('history')));
      if(saved.entries!==rows.length)throw Error();
      const timer=running(saved.timer),choice=saved.choice&&M.settings(saved.choice),favorite=saved.favorite&&M.settings(saved.favorite);
      if(timer)s.sprout35=timer;else delete s.sprout35;
      if(choice)s.focusChoice35=choice;else delete s.focusChoice35;
      if(favorite)s.groveFavorite35=favorite;else delete s.groveFavorite35;
      s.focusEnd=timer&&M.running(timer)?timer.from+M.limit(timer)-timer.elapsed:0;
      s.grove35=knownLog=rows;knownLength=rows.length;
      s.groveRevision36=generation=saved.version;return true;
    }catch{
      toast('专注副本未通过检查，已保留原有学习记录');
      return false;
    }
 }
 function store(s,replace=false){
   if(!window.YdxAndroid?.groveCheckpoint||s.sprout35?.legacy)return;
   const rows=s.grove35||[];
   // A branch restored from a backup starts at a new revision. Deletions and
   // empty restores replace the rows as well, so a removed tree stays removed.
   generation=Math.max(generation,revision(s.groveRevision36))+1;
   s.groveRevision36=generation;
   try{
     const meta={version:generation,entries:rows.length,timer:s.sprout35,choice:s.focusChoice35,
         favorite:s.groveFavorite35,hadStudy:(!db&&hadStudy)||!!(s.banks?.length||s.log?.length||s.portfolio30?.length)};
     const dirty=replace||rows!==knownLog||rows.length!==knownLength;
     if(bridge('save',JSON.stringify(meta),dirty?JSON.stringify(rows):'')!=='ok')throw Error();
     hadStudy=meta.hadStudy;knownLog=rows;knownLength=rows.length;
   }catch{
     knownLog=null;
     toast('无法更新专注副本，请在退出前确认本机存储空间');
   }
 }
 return {load,store,needsRetry};
})();

