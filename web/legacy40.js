'use strict';
// On Android 4.0 the app shell is bundled under a stable HTTPS origin.
// The old file origin is only opened on request. Never open it readwrite.
const Legacy40=(()=>{
 let recorded=false;
 function expected(){
   if(!window.YdxAndroid?.storage40)return GroveCheckpoint.needsRetry();
   return recorded=YdxAndroid.storage40('check')==='1'||StudyCopy47.exists();
 }
 function saved(profile){
   if(!recorded&&window.YdxAndroid?.storage40&&profile?.banks?.length)
     recorded=YdxAndroid.storage40('saved')==='1';
 }
 function open(){
   if(state.sprout35||state.exam||page==='练习'||Lab.running()||AIReview.busy()||Shelf.busy()){
     toast('请先结束专注、考试或当前任务，再读取旧版数据');return;
   }
   YdxAndroid.storage40('legacy');
 }
 function missing(){
   const panel=document.querySelector('main');
   panel.style.padding='32px 22px';
   panel.innerHTML=`<h2>暂未读到本机题库</h2><p>曾在此设备上保存过题库。已暂停写入，请先重新读取。若多次重试仍无结果，可以打开备份中心查看本机快照或从文件恢复。</p>
    ${big('重新读取','location.reload()')}${StudyCopy47.exists()?wide('核对独立恢复副本','Legacy40.recover(true)'):''}${wide('打开备份中心','Legacy40.recover()')}`;
 }
 function recover(copy=false){
   dismiss();
   const request=indexedDB.open('ydx2',1);
   request.onerror=()=>missing();
   request.onsuccess=()=>{
     const store=request.result;
     const tx=store.transaction('data'),r=tx.objectStore('data').get('main');
     tx.onabort=()=>{store.close();missing()};
     tx.oncomplete=()=>{
       if(r.result!=null){store.close();location.reload();return}
       document.querySelector('main').style.padding='';
       StudyCopy47.protect();db=store;Flow.style();Space.ready();render();Backup30.open();
       if(copy)StudyCopy47.preview();
     };
   };
 }
 const unavailable='旧版存储中没有读到可导出的数据。若保留了 .ydx 备份，请返回后从文件恢复。';
 function lookup(){
   return new Promise((ok,no)=>{
     const op=indexedDB.open('ydx2');
     op.onupgradeneeded=()=>op.transaction.abort();
     op.onerror=()=>no(Error(op.error.name==='AbortError'?unavailable:'暂时无法访问旧版存储，请稍后重试。'));
     op.onsuccess=()=>{
       const store=op.result;
       if(!store.objectStoreNames.contains('data')){store.close();no(Error(unavailable));return}
       store.onversionchange=()=>store.close();
       const tx=store.transaction('data','readonly'),table=tx.objectStore('data');
       const main=table.get('main'),journal=Practice30.journal(table),catalog=table.get('materials-v1');
       tx.onabort=()=>{store.close();no(Error('旧版资料读取中断，请返回后重试。'))};
       tx.oncomplete=()=>{
         try{
           const profile=main.result||{banks:[],log:[],i:0};
           if(!main.result&&!catalog.result?.docs?.length)throw Error(unavailable);
           Practice30.replay(profile,journal.result);
           ok({store,profile,catalog:catalog.result||{docs:[],sections:[]}});
         }catch(e){store.close();no(e)}
       };
     };
   });
 }
 function material(store,id){
   return new Promise((ok,no)=>{
     const tx=store.transaction('data','readonly'),req=tx.objectStore('data').get('material:'+id);
     tx.oncomplete=()=>ok(req.result);tx.onabort=()=>no(Error('原件读取中断，可先导出轻量备份。'));
   });
 }
 async function read(){
   const pane=document.createElement('section');
   pane.id='legacy40';
   pane.style.cssText='position:fixed;inset:0;z-index:99999;background:Canvas;color:CanvasText;overflow:auto;padding:36px 22px;line-height:1.7;color-scheme:light dark';
   pane.innerHTML=`<div style="max-width:480px;margin:auto">
      <small>医定行　/　只读</small><h2>读取旧版数据</h2>
      <p id="legacyStatus" role="status">正在查找旧版题库和书架…</p>
      <div id="legacyActions" hidden>
      <p>先另存为 .ydx 文件，返回新版后选择「从文件恢复」。完整备份还包含书架和资料原件。旧版数据会保留在原处。</p>
      <label>备份密码（选填，至少 8 位）<input id="legacyPassword" type="password" autocomplete="new-password" style="margin:10px 0 16px;width:100%"></label>
      <button class="primary" id="legacyFull">导出旧版完整备份</button>
      <button class="wide" id="legacyLight">导出旧版轻量备份</button></div>
      <button class="wide" id="legacyBack">返回新版</button></div>`;
   document.body.append(pane);
   for(const node of document.querySelectorAll('body>main,body>nav,body>header'))node.inert=true;
   const status=$('legacyStatus');
   $('legacyBack').onclick=()=>YdxAndroid.storage40('return');
   try{
     const {store,profile,catalog}=await lookup();
     const intro=profile.banks.length+' 个题库 · '+profile.log.length+' 条学习记录 · '+catalog.docs.length+' 份资料';
     status.textContent=intro;$('legacyActions').hidden=false;
     async function exportFile(full){
       const pass=$('legacyPassword').value;
       if(pass&&pass.length<8){status.textContent='请输入至少 8 位密码，或留空导出未加密备份。';return}
       const controls=pane.querySelectorAll('button,input');
       controls.forEach(b=>b.disabled=true);
       try{
         status.textContent='正在准备旧版备份…';
         const pack={study:Migrate30.study(profile)};
         if(full){
           pack.catalog=Migrate30.catalog(catalog);pack.docs=new Map();
           for(const d of pack.catalog.docs){
             pack.docs.set(d.id,Migrate30.original(d,await material(store,d.id)));
           }
         }
         const {archive}=await Archive30.write(Migrate30.encode(pack),full?'full':'light',pass);
         status.textContent=await Backup30.saveBlob(archive,'医定行-旧版'+(full?'完整':'轻量')+'备份.ydx');
       }catch(e){status.textContent='导出未完成。'+e.message}
       finally{$('legacyPassword').value='';controls.forEach(b=>b.disabled=false)}
     }
     $('legacyFull').onclick=()=>exportFile(true);$('legacyLight').onclick=()=>exportFile(false);
   }catch(e){status.textContent=e.message}
 }
 return {open,read,missing,recover,saved,expected};
})();
