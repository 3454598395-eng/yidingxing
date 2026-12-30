'use strict';
const Backup30=(()=>{
 const {row,list,info,chips,tag}=Space;
 const names={full:'完整备份',light:'轻量备份',delta:'增量备份',rollback:'恢复前副本',auto:'自动快照'};
 const prev='ydx-before-30',snap='ydx-snapshot-30';
 let transferring=false,saving=false,review,day='',warning=false;
 const size=n=>n>1073741824?(n/1073741824).toFixed(2)+' GB':n>=1048576?(n/1048576).toFixed(1)+' MB':n>=1024?Math.ceil(n/1024)+' KB':n+' B';
 const when=t=>new Date(t).toLocaleString('zh-CN',{year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
 const summary=s=>s.banks.length+' 个题库 · '+s.banks.reduce((n,z)=>n+z.rows.length,0)+' 道题 · '+s.log.length+' 次作答'+(s.grove35?.length?' · '+s.grove35.length+' 次专注':'');
 const tile=()=>list(row('完整备份与恢复','包含书架原件、笔记和练习进度','Backup30.open()','archive'));
 function check(){
   if(!db)throw Error('本机存储不可用，请先导出轻量备份');
   if(Lab.running()||AIReview.busy()||Shelf.busy()||state.exam||page==='练习')throw Error('请先结束考试，或暂停导入、AI 整理与练习');
 }
 async function saveBlob(blob,name,progress=()=>{}){
   if(saving)throw Error('有一份文件正在导出，请稍后再试');
   if(!blob?.size)throw Error('文件没有内容');
   const apple=window.webkit?.messageHandlers?.ydxArchive,android=window.YdxAndroid;
   name=name.replace(/[\\/\x00-\x1f:*?"<>|]/g,'_').replace(/^\.+/,'');
   if(name.length>120)name=name.slice(0,100)+name.slice(-16);
   if(!apple?.postMessage&&!android?.archive){
     const link=document.createElement('a'),url=URL.createObjectURL(blob);
     link.href=url;link.download=name;document.body.append(link);
     try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),120000)}
     return '已请求下载，请核对下载文件';
   }
   saving=true;let started=false;
   async function bridge(action,value=''){
     const r=apple?await apple.postMessage({action,value}):android.archive(action,value);
     if(r!=='ok')throw Error(r||'无法保存，请检查设备空间');
   }
   try{
     await bridge('begin',name);started=true;
     for(let at=0;at<blob.size;){
       const buf=new Uint8Array(await blob.slice(at,at+384*1024).arrayBuffer());
       await bridge('part',Documents.base64(buf));at+=buf.length;progress('交给系统',at,blob.size);
       if(android&&at%(3*1024*1024)===0)await new Promise(r=>setTimeout(r,0));
     }
     await bridge('end');return '请在系统窗口中确认保存';
   }catch(e){if(started)try{await bridge('cancel')}catch{}throw e}
   finally{saving=false}
 }
 // Local rollback data is written in the *same* IndexedDB transaction as the
 // replacement. On a failed write the active shelf, journal and main stay intact.
 async function apply(pack){
   check();
   if(state.sprout35)throw Error('请先结束本轮专注，再恢复备份');
   const full=!!pack.catalog,oldState=state;
   const next={...state,...pack.study};delete next.exam;delete next.steps40;delete next.retry40;
   const before={study:{banks:state.banks,log:state.log,i:state.i,pendingAI:drafts,portfolio30:state.portfolio30||[],grove35:state.grove35||[],papers40:state.papers40||[],builders40:state.builders40||[],recall40:state.recall40||{}},at:Date.now(),kind:'rollback'};
   const old=full?await Shelf.get('materials-v1')||{sections:[],docs:[]}:null;
   if(full){
     before.catalog=old;before.docs=new Map();
     for(const d of old.docs){
       const v=await Shelf.get('material:'+d.id);
       if(!v?.original)throw Error('原书架有资料缺失，无法创建回退副本');
       before.docs.set(d.id,v);
     }
     for(const x of pack.catalog.docs)Migrate30.original(x,pack.docs.get(x.id));
   }
   check();if(state!==oldState)throw Error('本机数据已改变，请重新核对后再试');
   await new Promise((ok,no)=>{
     let tx;
     try{tx=db.transaction('data','readwrite',{durability:'strict'})}
     catch{tx=db.transaction('data','readwrite')}
     const s=tx.objectStore('data');
     tx.oncomplete=ok;
     tx.onabort=()=>{
       const cause=tx.error?.name||'AbortError';
       no(Error(cause==='QuotaExceededError'?'本机存储空间不足，原数据已保留。腾出空间后再试。':
         '未能写入，原数据已保留。请重新选择本地文件后再试（'+cause+'）'));
     };
     try{
       s.put(before,prev);s.put(next,'main');
       s.delete(IDBKeyRange.bound('ydx-delta-30:','ydx-delta-30:\uffff'));
       if(full){
         for(const d of old.docs)if(!pack.docs.has(d.id))s.delete('material:'+d.id);
         for(const d of pack.catalog.docs)s.put(pack.docs.get(d.id),'material:'+d.id);
         s.put(pack.catalog,'materials-v1');
       }
     }catch(e){tx.abort();no(Error('保存失败，已取消本次替换'))}
   });
   state=next;Legacy40.saved(state);StudyCopy47.schedule();Spring40.reset();Grove35.boot(true);session=null;idx=0;aiIndex=0;review=null;
   AIReview.reset();Shelf.reset();if(typeof Library30!=='undefined')Library30.reset?.();if(typeof Workshop30!=='undefined')Workshop30.reset?.();
   Native.widget();render('首页');toast('恢复完成，可在备份中回到替换前');
 }
 // The first change of a day retains the preceding on-disk learning state.
 // This read and snapshot are isolated from the live save transaction: low
 // disk space must never block an answer from being committed.
 function protect(){
   if(!db||day===C.day()||warning)return;
   const current=C.day();day=current;
   try{
     const tx=db.transaction('data'),st=tx.objectStore('data'),r=st.get('main'),prior=st.get(snap),journal=Practice30.journal(st);
     tx.oncomplete=()=>{
       const v=r.result;
       if(prior.result?.day===current)return;
       if(!v?.banks?.length&&!v?.portfolio30?.length&&!v?.grove35?.length){day='';return}
       try{
         Practice30.replay(v,journal.result);
         const study={banks:v.banks,log:v.log,i:v.i,pendingAI:v.pendingAI||{},portfolio30:v.portfolio30||[],grove35:v.grove35||[],papers40:v.papers40||[],builders40:v.builders40||[],recall40:v.recall40||{}};
         const t=db.transaction('data','readwrite');t.onabort=()=>{warning=true};
         t.objectStore('data').put({day:current,study,kind:'auto',at:Date.now()},snap);
       }catch{warning=true}
     };
   }catch{warning=true}
 }
 function open(){
   review=null;
   modal('备份与恢复',`<div class="bk30">
     <div class="bk30-summary" id="bkOverview">${esc(summary(state))}</div>
     ${list(row('完整备份','题库、资料原件、批注、书签与进度',"Backup30.form('full')",'archive'),
             row('轻量备份','题库、笔记、记录和练习草稿，不含书架',"Backup30.form('light')",'pen'),
             row('增量备份','选择一份完整备份，只保存此后的变化',"Backup30.form('delta')",'plus'))}
     ${info('完整、轻量与增量备份都会保留已结束的专注记录和杏林。正在计时或已暂停的一轮只在本机接续。')}
     ${big('从文件恢复','Backup30.form()')}
     ${StudyCopy47.panel()}
     ${window.YdxAndroid?.storage40?list(row('读取旧版数据','只读查看旧版本机资料，可另存为备份','Legacy40.open()','archive')):''}
     <div id="health40"></div><div id="bkLocal"></div>
     ${chips([tag('换设备说明','Backup30.guide()'),tag('查看占用','Backup30.usage()')])}
     ${info('备份不含接口、密钥及本机偏好。回收站、进行中的计时考试、组队与请求队列留在本机。')}
   </div>`);
   Vault40.health();const el=$('bkLocal'),ov=$('bkOverview');
   if(!db)return;
   Promise.all([Shelf.get(prev),Shelf.get(snap),Shelf.get('materials-v1')]).then(([p,a,s])=>{
     if(!el?.isConnected)return;
     const docs=s?.docs||[];
     ov.innerHTML+=`<small>${docs.length} 份资料 · 原件 ${size(docs.reduce((v,x)=>v+x.size,0))}</small>`;
     el.innerHTML=(p||a?list(...[p,a].filter(Boolean).map(x=>row(names[x.kind],when(x.at)+(x.catalog?' · 含书架':' · 仅学习数据'),`Backup30.local('${x.kind}')`,'back'))):'')+
        (warning?info('自动快照未能写入，请手动导出。'):'');
   }).catch(()=>{if(el.isConnected)el.textContent='本机副本暂不可用'});
 }
 function guide(){
   modal('换设备时怎么做',`<div class="bk30">
   <h2>1　先在旧设备导出</h2>${info('暂停整理任务，选「完整备份」。有私人笔记或病例材料时建议设密码并保存在其他安全位置。文件下载完再传输。')}
   <h2>2　把文件交给新设备</h2>${info('用隔空投送、数据线或自己的文件服务传输 .ydx。增量文件还需要当时选的那份完整备份，只带最新增量和对应的完整文件即可。')}
   <h2>3　先核对再替换</h2>${info('新设备安装医定行 4.8，先给已有资料留一份外部备份。在「我的 → 设置与备份 → 完整备份与恢复」选文件，核对数量和时间再确认。恢复后检查课本和草稿，再决定是否清理旧设备。')}
   <h2>为什么要手动换设备？</h2>${info('学习数据放在本机，没有托管整套教材与账号的同步服务。两台设备同时修改会产生不同版本。请先在一台完成学习，再用最新文件替换另一台。只想追加题库可用旧版 JSON 合并。')}
   ${wide('回到备份','Backup30.open()')}</div>`);
 }
 async function usage(){
   try{
     const s=await Shelf.get('materials-v1'),docs=s?.docs||[],src=state.banks.map(z=>[z.name,new Blob([JSON.stringify(z)]).size,'题库']);
     const all=[...src,...docs.map(x=>[x.name,x.size,'原件'])].sort((a,b)=>b[1]-a[1]);
     modal('资料占用',info('题库按 JSON 大小、资料按原件统计，不含索引、回退副本与系统缓存。')+`<h2>合计 ${size(all.reduce((n,r)=>n+r[1],0))}</h2>`+
       all.map(([n,t,k])=>`<div class="bk30-weight"><span>${esc(n)}<small>${k}</small></span>${size(t)}</div>`).join('')+wide('回到备份','Backup30.open()'));
   }catch(e){toast(e.message)}
 }
 const passwd=(id,title)=>`<label>${title}<input id="${id}" type=password autocomplete="new-password" maxlength=256 autocapitalize=off spellcheck=false></label>`;
 const baseInput=()=>`<label>对应的完整备份<input id="bkBase" type="file"></label>${passwd('bkBasePwd','完整备份密码 · 未加密留空')}`;
 function form(kind=''){
   const restore=!kind;
   modal(restore?'从文件恢复':names[kind],`<div class="bk30" id="bkForm">
     ${restore?`<label>选择 .ydx 文件<input type="file" id="bkFile"></label>${passwd('bkPwd','文件密码 · 未加密留空')}<details><summary>恢复的是增量备份</summary>${baseInput()}</details>${info('先检查文件，再显示预览。确认前不会改动本机学习数据。')}`:
     `${kind==='delta'?baseInput()+info('基于同一份完整备份的各次增量相互独立。每次恢复只需其中一份和对应的完整备份。'):''}
      ${passwd('bkPwd','设置备份密码 · 可选')+passwd('bkAgain','再输入一次密码')}
      ${info('留空会导出未加密文件。密码至少 8 位，丢失后无法找回。请把文件保存到应用之外。')}`}
     <div role="status" aria-live="polite" id="bkStatus"></div><progress max=1 value=0 hidden id="bkProgress"></progress>
     ${big(restore?'校验并预览':'生成文件',`Backup30.process('${kind}')`)}
     ${wide('返回','Backup30.open()')}
   </div>`);
 }
 async function process(kind){
   const panel=$('bkForm');if(!panel||transferring)return;
   const status=$('bkStatus'),pg=$('bkProgress'),pw=$('bkPwd').value;
   const progress=(text,done,total)=>{
     if(!panel.isConnected)throw Error('已取消');
     pg.hidden=false;pg.value=done/Math.max(total,1);status.textContent=text+'　'+Math.floor(pg.value*100)+'%';
   };
   const get=id=>$(id)?.files?.[0];
   try{
     transferring=true;panel.querySelectorAll('input,button').forEach(el=>el.disabled=true);
     if(kind!=='light'||db)check();
     if(kind&&pw!==$('bkAgain').value)throw Error('两次密码不一致');
     if(kind&&pw&&pw.length<8)throw Error('请使用至少 8 位密码');
     if(!kind&&!get('bkFile'))throw Error('请选择一份 .ydx 文件');
     if(kind==='delta'&&!get('bkBase'))throw Error('请选择完整备份作为基准');
     const file=get('bkFile'),baseFile=get('bkBase'),bp=$('bkBasePwd')?.value;
     if(kind==='delta'&&bp&&!pw&&!confirm('新的增量文件将以明文保存，是否继续？'))return;
     status.textContent='正在准备…';await new Promise(r=>setTimeout(r,30));
     const base=baseFile?await Archive30.read(baseFile,bp,null,progress):null;
     if(kind){
       const data=await Migrate30.collect(kind!=='light');
       const result=await Archive30.write(Migrate30.encode(data),kind,pw,base,progress);
       if(!panel.isConnected)return;
       const suffix=C.day()+'-'+new Date().toTimeString().slice(0,8).replaceAll(':','');
       const message=await saveBlob(result.archive,'医定行-'+names[kind]+'-'+suffix+'.ydx',progress);
       Vault40.note(kind);pg.value=1;status.textContent=message+' · '+size(result.archive.size)+(pw?' · 已加密':' · 未加密');
       panel.querySelectorAll('input[type=password]').forEach(el=>el.value='');
     }else{
       const result=await Archive30.read(file,pw,base,progress);
       if(base&&result.manifest.kind!=='delta')throw Error('请把增量文件放在第一个选择框，完整备份放在下方对应位置');
       const pack=await Migrate30.decode(result);
       if(panel.isConnected){Vault40.confirmed(pack);preview(pack)}
     }
   }catch(e){if(panel.isConnected){pg.hidden=true;status.textContent=e.message||'读取未完成，请重试'}}
   finally{transferring=false;panel.querySelectorAll('input,button').forEach(el=>el.disabled=false)}
 }
 async function local(kind){
   try{
     const value=await Shelf.get(kind==='rollback'?prev:snap);
     if(!value)return toast('本机没有这份副本');
     preview(value);
   }catch(e){toast(e.message)}
 }
 function preview(pack){
   review=pack;
   const s=pack.study,stats=s.banks.reduce((m,z)=>{m.cards+=z.flash?.length||0;m.drafts+=(z.draft30?1:0)+(z.paused31?.length||0);return m},{drafts:0,cards:0});
   modal('确认恢复范围',`<div class="bk30" id="bkReview"><h2>${names[pack.kind]}</h2>${info(when(pack.at)+(pack.size?' · '+size(pack.size)+(pack.encrypted?' · 已解密':' · 未加密'):'')+' · '+(pack.catalog?'含书架':'仅学习数据'))}
    <div class="bk30-summary">${esc(summary(s))}<small>${stats.drafts} 组练习草稿 · ${stats.cards} 张卡片 · ${s.portfolio30?.length||0} 篇医学笔记 · ${s.papers40?.length??'保留本机'} 份试卷档案</small>
    ${pack.catalog?`<small>${pack.catalog.docs.length} 份资料 · ${pack.catalog.docs.reduce((n,x)=>n+(x.marks?.length||0),0)} 枚书签</small>`:''}</div>
    ${Vault40.diff(pack)}<details><summary>查看内容</summary>${[...s.banks,...(pack.catalog?.docs||[])].map(x=>`<small>${esc(x.name)}</small>`).join('')}</details>
    ${info(s.grove35?'将恢复 '+s.grove35.length+' 次专注，替换本机杏林。':'这份备份没有专注数据，本机杏林会保留。')}
    ${info('本机现有 '+summary(state)+'。本次将替换学习数据'+(pack.catalog?'和整座书架':'，书架保持原样')+'。接口、密钥和外观保持不变。应用会保留一份替换前副本，再次恢复时更新。')}
    <div id="bkStatus" role="status"></div>${big('确认替换并恢复','Backup30.commit()')+wide('先不恢复','Backup30.open()')}
   </div>`);
 }
 async function commit(){
   if(!review||transferring)return;
   try{
     transferring=true;const node=$('bkStatus');if(node)node.textContent='正在写入本机…';
     await apply(review);
   }catch(e){if($('bkStatus'))$('bkStatus').textContent=e.message;else toast(e.message)}
   finally{transferring=false}
 }
 function leave(){if(!transferring){review=null;Vault40.clear()}}
 return {current:()=>review,tile,open,form,process,guide,usage,local,preview,apply,commit,saveBlob,size,protect,leave};
})();
