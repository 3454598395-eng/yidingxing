'use strict';
// Android only. The independent light archive never includes the WebView
// profile, service settings, campus cache or shelf. It is never auto-applied.
const StudyCopy47=(()=>{
 const enabled=!!window.YdxAndroid?.studyCopy47 && location.protocol==='https:';
 const cap=32*1024*1024;
 let timer,dirty=false,busy=false,disabled=false,protectedEmpty=false,version=0,notice='',signature='';
 const invoke=(key,arg='')=>YdxAndroid.studyCopy47(key,String(arg));
 function status(){
   if(!enabled)return 'off';
   try{return invoke('status')}catch{return 'error'}
 }
 const exists=()=>Number(status())>0;
 function call(key,arg){
   const reply=invoke(key,arg);
   if(!reply||reply==='error')throw Error('副本读写失败，请检查剩余空间并导出完整备份');
   return reply;
 }
 function panel(){
   if(!enabled)return '';
   const v=status(),off=v==='off',has=Number(v)>0;
   const date=has?new Date(Number(v)).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'';
   const text=off?'已关闭':v==='error'?'暂不可用':has?'更新于 '+date:'尚未生成';
   return '<div id="copy47">'+Space.list(Space.row('独立恢复副本',text,'StudyCopy47.manage()','archive'))+
     (notice?Space.info(esc(notice)):'')+'</div>';
 }
 function refresh(){
   const p=$('copy47');if(p)p.outerHTML=panel();
   const msg=$('copy47status');if(msg)msg.textContent=notice;
 }
 function manage(){
   const off=status()==='off',has=exists();
   modal('独立恢复副本',Space.info('在本机应用目录另存一份轻量备份。如果题库无法打开，可以先核对内容再恢复。关闭后会删除这份副本。')+
     Space.info('包含题库、练习草稿、笔记和已结束的专注记录。不含账号、密钥、书架原件和进行中的考试。卸载会一起删除。')+
     Space.info('空闲时自动更新，副本上限 32 MB。超过 5,000 题请手动更新。换设备或升级前仍需导出完整备份。')+
     '<div role="status" id="copy47status">'+esc(notice)+'</div>'+
     (has?big('预览恢复副本','StudyCopy47.preview()'):'')+
     (off?big('开启本机副本','StudyCopy47.toggle(true)'):
       wide('立即更新','StudyCopy47.run(true)')+wide('关闭并删除副本','StudyCopy47.toggle(false)'))+
     wide('返回备份中心','Backup30.open()'));
 }
 function toggle(on){
   if(busy)return toast('正在处理副本，请稍后再试');
   if(!on&&!confirm('关闭并删除本机的独立恢复副本？题库和外部备份不受影响。'))return;
   try{
     call(on?'enable':'disable');disabled=!on;signature='';notice='';
     if(!on){dirty=false;clearTimeout(timer)}
     else schedule();
     Backup30.open();
   }catch(err){toast(err.message)}
 }
 function schedule(){
   if(!enabled||disabled||!db)return;
   dirty=true;version++;arm();
 }
 function arm(){
   clearTimeout(timer);
   if(!dirty||busy||disabled)return;
   timer=setTimeout(()=>run(),850);
 }
 function watch(tx){
   if(enabled)tx.addEventListener('complete',schedule,{once:true});
 }
 function durable(){
   return new Promise((resolve,reject)=>{
     const tx=db.transaction('data'),s=tx.objectStore('data');
     const main=s.get('main'),journal=Practice30.journal(s);
     tx.onabort=()=>reject(Error('未能读取题库，已保留上份副本'));
     tx.oncomplete=()=>{
       try{if(main.result)Practice30.replay(main.result,journal.result);resolve(main.result)}
       catch(err){reject(err)}
     };
   });
 }
 async function run(manual=false){
   if(!enabled||!db||disabled)return;
   if(busy){if(manual)toast('正在处理副本，请稍后再试');return}
   if(!manual&&(!dirty||page==='练习'||state.exam||document.hidden))return;
   clearTimeout(timer);dirty=false;busy=true;
   const token=version;
   try{
     if(call('status')==='off'){disabled=true;return}
     if(!manual&&state.banks.reduce((n,b)=>n+b.rows.length,0)>5000)throw Error('题库超过 5,000 题，请点「独立恢复副本」手动更新');
     if(manual){notice='正在核对题库…';refresh()}
     const source=await durable();
     if(token!==version)return;
     if(!source?.banks?.length){
       if(source&&!protectedEmpty){call('clear');signature=''}
       notice='当前没有可保存的题库';return;
     }
     if(source.exam){notice='请在交卷后更新副本';return}
     const study=Migrate30.study(source);
     const input=Migrate30.encode({study});
     if(input[0].blob.size>cap)throw Error('轻量数据超过 32 MB，请导出完整备份');
     const {archive,manifest}=await Archive30.write(input,'light');
     if(archive.size>cap)throw Error('副本超过 32 MB，请导出完整备份');
     if(token!==version)return;
     const hash=manifest.files[0].blocks.join(',');
     if(!manual&&signature===hash&&exists()){notice='';return}
     call('begin',archive.size);
     for(let at=0;at<archive.size;at+=98304){
       const bytes=new Uint8Array(await archive.slice(at,at+98304).arrayBuffer());
       if(token!==version)return;
       call('append',Documents.base64(bytes));
     }
     call('finish');signature=hash;protectedEmpty=false;notice=manual?'已更新，可点「预览恢复副本」核对。':'';
     if(manual&&$('copy47status'))manage();
   }catch(err){notice=err.message||'副本更新失败，请导出完整备份'}
   finally{
     try{invoke('cancel')}catch{}
     busy=false;refresh();arm();
   }
 }
 async function preview(){
   if(!enabled||!db)return;
   if(busy)return toast('正在处理副本，请稍后再试');
   busy=true;const start=version,container=$('copy47status')||$('copy47');
   try{
     const length=Number(call('open'));
     if(!Number.isInteger(length)||length<8||length>cap)throw Error('无法读取副本，请使用外部备份');
     const blocks=[];
     for(let total=0;total<length;){
       const bytes=Uint8Array.from(atob(call('next')),c=>c.charCodeAt(0));
       total+=bytes.length;
       if(!bytes.length||total>length)throw Error('副本不完整，请使用外部备份');
       blocks.push(bytes);
       if(blocks.length%8===0)await new Promise(f=>setTimeout(f,0));
     }
     const data=await Archive30.read(new Blob(blocks));
     if(data.manifest.kind!=='light')throw Error('副本格式异常');
     const pack=await Migrate30.decode(data);
     if(container&&!container.isConnected)return;
     if(start!==version)throw Error('学习数据有变化，请重新核对');
     Vault40.confirmed(pack);
     Backup30.preview(pack);
   }catch(err){toast(err.message||'未能校验副本，请使用外部备份')}
   finally{try{invoke('cancel')}catch{}busy=false;arm()}
 }
 if(enabled)document.addEventListener('visibilitychange',()=>{if(!document.hidden)arm()});
 return {schedule,watch,arm,exists,panel,manage,toggle,run,preview,protect:()=>{protectedEmpty=true}};
})();
