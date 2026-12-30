'use strict';

// v0.1 saved its entire state. Read only learning data, even from nested objects.
// v0.2 and v0.3 share backup schema 0.2, which keeps the same top-level shape and adds a format marker.
const YdxBackup=(()=>{
  const maxBytes=128*1024*1024;
  const check=(ok,why='备份格式不正确，请选择医定行导出的 JSON 文件')=>{if(!ok)throw Error(why)};
  const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  function str(s,max=1024*1024){
    check(typeof s==='string'&&s.length<=max,'备份中的文字格式有误或过长');
    return s;
  }
  function integer(n,max){
    check(Number.isSafeInteger(n)&&n>=0&&n<=max,'备份中的数字超出有效范围');
    return n;
  }
  function flags(v,x,fields){
    for(const k of fields)if(x[k]!=null){check(typeof x[k]==='boolean');v[k]=x[k]}
  }
  function review(r){
    check(obj(r));
    const next={};
    for(const k of ['tries','wrong','stage','due','last'])if(r[k]!=null)
      next[k]=integer(r[k],k==='stage'?5:['due','last'].includes(k)?253402300799999:2147483647);
    flags(next,r,['needs','ok']);
    for(const [k,max] of [['ease',3],['strength',1],['interval',36500]])if(r[k]!=null){
      check(Number.isFinite(r[k])&&r[k]>=0&&r[k]<=max,'复习参数异常');next[k]=r[k];
    }
    check((next.wrong||0)<=(next.tries||0)&&(!next.needs||next.due!=null),'复习记录异常，请检查备份');
    return next;
  }
  function read(x,remap){
    check(obj(x)&&Array.isArray(x.banks)&&x.banks.length,'备份里没有可恢复的题库');
    check(!x.format||x.format==='YiDingXing');
    if(x.format)check(['0.1', '0.2', '0.3', '0.4', '0.5', '0.6', '0.7', '0.8', '0.9', '1.0', '2.0'].includes(x.version),'不支持此备份版本，请更新应用');
    check(x.banks.length<=4096&&Array.isArray(x.log??[])&&(x.log||[]).length<=1000000);
    const ids=new Map(),occupied=new Set();
    if(remap)for(const bank of state.banks)for(const q of bank.rows)occupied.add(q.id);
    let count=0;
    function question(r,index){
      check(obj(r)&&typeof r.kind==='string'&&Object.hasOwn(C.types,r.kind)&&Array.isArray(r.opts)&&r.opts.length<=26);
      const old=str(r.id,256);
      check(old.trim()&&!ids.has(old),'备份中的题目标识为空或重复，无法匹配练习记录');
      let id=old;
      if(remap){do{id=C.id()}while(occupied.has(id)||id===old)}
      occupied.add(id);ids.set(old,id);
      const q={id,n:str(r.n??String(index+1),256),stem:str(r.stem),kind:r.kind,
        opts:r.opts.map(o=>str(o)),ans:str(r.ans??''),exp:str(r.exp??''),
        section:str(r.section??''),score:r.score??1,images:[]};
      check(q.stem.trim()&&Number.isFinite(q.score)&&q.score>=0.1&&q.score<=1000,'题干为空或题目分值异常');
      if(q.kind==='tf')check(q.opts.length===2&&q.opts[0]==='正确'&&q.opts[1]==='错误');
      if(q.kind==='blank'||q.kind==='short')check(!q.opts.length);
      if(q.opts.length&&q.ans)check(C.canonical(q,q.ans)===q.ans,'答案与选项不符，请核实备份');
      if(r.images!=null){
        check(Array.isArray(r.images)&&r.images.length<=1024);
        q.images=r.images.map(s=>{check(typeof s==='string'&&C.pic(s),'题图必须是内嵌的本地图片');return s});
      }
      for(const k of ['note','problem','source','answerSource','explanationSource','source30','typo30'])if(r[k]!=null)q[k]=str(r[k]);
      flags(q,r,['star','flagReview','inferredChoice','mastered','verified']);
      if(q.star&&r.starAt48!=null)q.starAt48=integer(r.starAt48,253402300799999);
      if(r.material!=null)q.material=str(r.material);
      if(r.caseTag)q.caseTag=str(r.caseTag,180);
      if(r.booklet&&typeof Quality!=='undefined'){const source=Quality.format(r.booklet);if(source)q.booklet=source}
      if(r.ink!=null)q.ink=Ink.validate(r.ink);
      if(r.blankAnswers!=null){
        check(q.kind==='blank'&&Array.isArray(r.blankAnswers)&&r.blankAnswers.length>0&&r.blankAnswers.length<=1000);
        q.blankAnswers=r.blankAnswers.map(group=>{check(Array.isArray(group)&&group.length>0);return group.map(x=>str(x))});
      }
      if(r.original!=null){
        check(obj(r.original));
        q.original={ans:str(r.original.ans??''),exp:str(r.original.exp??'')};
        if(r.original.problem!=null)q.original.problem=str(r.original.problem);
      }
      if(r.belief!=null)q.belief=integer(r.belief,2);flags(q,r,['synthetic']);if(r.revision30)q.revision30=str(r.revision30,64);
      if(r.topic!=null)q.topic=str(r.topic,120);
      if(r.origin)q.origin=str(r.origin,4096);
      for(const k of ['highlights','keywords','links'])if(r[k]!=null){
        check(Array.isArray(r[k])&&r[k].length<=(k==='links'?10000:60));q[k]=r[k].map(t=>str(t,128));
      }
      if(r.versions!=null){
        check(Array.isArray(r.versions)&&r.versions.length<=20);
        q.versions=r.versions.map(v=>{
          check(obj(v));const item={ans:str(v.ans),exp:str(v.exp),source:str(v.source),at:integer(v.at,253402300799999)};
          flags(item,v,['verified','flagReview']);for(const k of ['answerSource','explanationSource'])if(v[k])item[k]=str(v[k]);if(v.problem)item.problem=str(v.problem);
          if(Array.isArray(v.blankAnswers))item.blankAnswers=v.blankAnswers.map(g=>{check(Array.isArray(g));return g.map(x=>str(x))});
          return item;
        });
      }
      if(r.audit!=null){
        const a=r.audit;check(obj(a)&&Array.isArray(a.models)&&a.models.length<=2&&Array.isArray(a.proposals)&&a.proposals.length<=2);
        q.audit={at:integer(a.at,253402300799999),models:a.models.map(x=>str(x,256)),issue:str(a.issue),mode:str(a.mode,32),proposals:a.proposals.map(p=>{
          check(obj(p));const item={modelIndex:integer(p.modelIndex??0,1),ans:str(p.ans,4000),exp:str(p.exp,16000),topic:str(p.topic||'',120)};
          if(p.citation)item.citation={loc:str(p.citation.loc,1000),quote:str(p.citation.quote,120),imported:true};return item;
        })};
        if(a.resolution)q.audit.resolution=str(a.resolution);
      }
      if(r.r!=null)q.r=review(r.r);
      return q;
    }
    const banks=x.banks.map(b=>{
      check(obj(b)&&Array.isArray(b.rows)&&b.rows.length,'备份中含空题库');
      count+=b.rows.length;check(count<=200000,'题目超过 20 万道，请拆分备份');
      const bank={name:str(b.name,4096),rows:b.rows.map(question)};
      flags(bank,b,['pinned']);if(b.folder)bank.folder=str(b.folder,160);if(b.duplicates)bank.duplicates=integer(b.duplicates,10000000);
      if(b.goal!=null)bank.goal=integer(b.goal,1000);
      if(b.deadline){check(/^\d{4}-\d\d-\d\d$/.test(b.deadline)&&Number.isFinite(Date.parse(b.deadline)));bank.deadline=b.deadline}
      if(b.guide)bank.guide=str(b.guide,120000);
      if(b.smart){check(Array.isArray(b.smart)&&b.smart.length<=60);bank.smart=b.smart.map(s=>str(s,180))}
      if(b.docs){
        check(Array.isArray(b.docs)&&b.docs.length<=10000);
        bank.docs=b.docs.map(d=>{
          const item={id:str(d.id,128),type:str(d.type,24),name:str(d.name,160),text:str(d.text,850000),tags:str(d.tags||'',500),at:integer(d.at||0,253402300799999)};
          if(d.page33!=null){
            const loc=d.page33;
            check(obj(loc)&&typeof loc.id==='string'&&/^[\w-]{1,128}$/.test(loc.id)&&!(loc.id in Object.prototype),'随题资料的原件标识无效');
            item.page33={id:loc.id,n:integer(loc.n,999999)};
            if(loc.noteAt!=null){
              const at=integer(loc.noteAt,item.text.length-1);
              check(at>0&&item.text[at]==='\n'&&at+1<item.text.length,'摘录与批注分隔位置不正确');
              item.page33.noteAt=at;
            }
          }
          return item;
        });
      }
      if(b.flash){
        check(Array.isArray(b.flash)&&b.flash.length<=200000);
        bank.flash=b.flash.map(c=>{
          const f={id:str(c.id,128),kind:str(c.kind,24),front:str(c.front,50000),back:str(c.back,50000),at:integer(c.at||0,253402300799999)};
          if(ids.has(c.qid))f.qid=ids.get(c.qid);
          if(c.pic){
            check(C.pic(c.pic)&&Array.isArray(c.mask)&&c.mask.length===4);
            f.pic=str(c.pic,25000000);f.mask=c.mask.map(t=>integer(t,100));
          }
          if(c.card){
            const r=c.card;
            const date=x=>{check(typeof x==='string'||x instanceof Date||Number.isFinite(x));const y=new Date(x);check(Number.isFinite(y.getTime()));return y};
            const item={due:date(r.due)};
            if(r.last_review)item.last_review=date(r.last_review);
            for(const k of ['stability','difficulty','elapsed_days','scheduled_days','reps','lapses','state','learning_steps']){
              const n=r[k]??0;check(Number.isFinite(n)&&n>=0&&n<=1e8);item[k]=n;
            }
            check([0,1,2,3].includes(item.state));f.card=item;
          }
          return f;
        });
      }
      if(b.revision30)bank.revision30=str(b.revision30,64);
      if(b.pos!=null)bank.pos=integer(b.pos,bank.rows.length-1);
      if(b.studyPos!=null)bank.studyPos=integer(b.studyPos,bank.rows.length-1);
      return bank;
    });
    const log=[];
    for(const item of x.log||[]){
      check(obj(item));
      if(!ids.has(item.id))continue; // A deleted bank may leave old activity records.
      const day=str(item.day,10);
      check(/^\d{4}-\d\d-\d\d$/.test(day)&&Number.isFinite(Date.parse(day))&&
        new Date(day).toISOString().slice(0,10)===day&&typeof item.ok==='boolean','练习记录的日期或结果无效');
      const extra={};
      for(const k of ['elapsed','changes','belief'])if(item[k]!=null)extra[k]=integer(item[k],k==='belief'?2:1e12);
      for(const k of ['choice','first','reason','points'])if(item[k]!=null)extra[k]=str(item[k],128);
      flags(extra,item,['firstOK','beliefMarked']);
      if(item.trail!=null){check(Array.isArray(item.trail)&&item.trail.length<=15);extra.trail=item.trail.map(x=>str(x,26))}
      log.push({id:ids.get(item.id),day,ok:item.ok,...extra,...(item.at==null?{}:{at:integer(item.at,253402300799999)})});
    }
    return {banks,log,i:integer(x.i??0,banks.length-1)};
  }
  function size(n){check(n<=maxBytes,'单份备份不能超过 128 MB')}
  function serialize(which,subset,title){
    check(state.banks.length,'请先添加题库');
    let data=state;
    if(Number.isInteger(which)){
      const bank=state.banks[which];check(!!bank);
      if(subset){
        const rows=bank.rows.filter((_,i)=>subset.has(i));
        check(rows.length,'当前没有可导出的题目');
        data={banks:[{name:bank.name+' · '+title,rows}],i:0,log:state.log};
      }else data={banks:[bank],i:0,log:state.log};
    }
    const text=JSON.stringify({format:'YiDingXing',version:'2.0',...read(data,false)});
    size(new Blob([text]).size);
    return text;
  }
  function parse(raw){
    size(raw.length);size(new Blob([raw]).size);
    let data;
    try{data=JSON.parse(raw.replace(/^\uFEFF/,''))}catch{throw Error('JSON 格式有误，请检查备份是否完整')}
    return read(data,true);
  }
  return {serialize,parse,size,projection:x=>read(x,false)};
})();

function settings(){
  const {list,row}=Space;
  return `${Display41.view()}${Backup30.tile()}
  ${list(row('换设备与迁移','了解手机与电脑之间如何接续','Backup30.guide()','tab'),
    row('回收站','找回误删的内容','Everyday30.trash()','undo'),row('资料占用','查看题库与书架的大小','Backup30.usage()','资料'))}
  ${list(row('AI 服务',Provider.summary(),'Provider.open()','sparkle'),row('外观与快捷操作','配色、字号与常用入口','Space.style()','palette'),
    row('惯用手与快捷键','按键、防误退、屏幕常亮','Studio30.controls()','sliders'))}
  <details class="desk-more"><summary>其他备份方式与局域网传输</summary>${Native.cloudUI()}<div class="transfer-row">${btn('WebDAV 备份','Transfer.dav()','soft')}${btn('局域网同步','Transfer.pair()','soft')}</div></details>
  <details class="desk-more" id="legacySettings"><summary>旧版备份与合并 · JSON / ZIP</summary><section>
  <small>本机共 ${state.banks.length} 个题库。清理应用、浏览器数据或更换设备前，请先备份。包含题图、题库知识库、笔记、卡片和答题记录。JSON 不含原书、阅读位置与答题草稿，跨设备建议用上方的完整备份。组队、界面设置与快照仅在本机。</small>
  ${big('导出 JSON 备份','exportBackup()')}
  ${btn('复制备份文本','copyBackup()','soft')}
  <textarea id=copyFallback aria-label="手动复制备份" readonly hidden></textarea>
  <hr><label for=restore>选择备份文件 · JSON 或原版 ZIP</label><input id=restore type=file accept=".json,.zip,application/json,application/zip,text/plain" onchange="if(this.files.length)$('bak').value=''">
  <label for=bak>或粘贴备份文本</label><textarea id=bak spellcheck=false placeholder="在这里粘贴完整 JSON" oninput="if(this.value)$('restore').value=''"></textarea>
  <small>「合并」会按同名题库匹配并去重。「追加」单独保留一份副本。接口、模型和密钥均不参与备份与恢复。</small>
  ${big('预览并合并','recover(true).catch(e=>toast(e.message))')}
  ${btn('追加恢复','recover().catch(e=>toast(e.message))','soft')}</section>
  </details>`;
}
async function configure(){
  let url,model,token;
  try{({url,model,token}=Provider.credentials())}catch(e){return toast(e.message)}
  if(Lab.running())return toast('请先暂停整理任务');
  if(url){
    let dest;try{dest=new URL(url)}catch{}
    if(dest?.protocol!=='https:'||dest.username||dest.password||dest.hash||
       Array.from(dest.searchParams.keys()).some(k=>/^(?:api[_-]?key|key|token|access[_-]?token|authorization)$/i.test(k)))
      return toast('请使用不含账号和密钥的 HTTPS 接口地址');
  }
  if(token&&(!url||!model))return toast('请补充接口地址和模型名称');
  let resolved;const anchor=$('url');
  if($('rememberKey')?.checked&&!model)return toast('请填写模型名称');
  try{resolved=await Native.credentials(url,token)}catch(e){return toast(e.message)}
  if(anchor!==$('url'))return;
  if(key!==resolved||state.url!==url)Chat41.reset();
  Lab.configure();AiMeter.configure();state.url=url;state.model=model;key=resolved;
  $('token').value='';const tx=save();Provider.back();
  if(tx)tx.addEventListener('complete',()=>toast('设置已保存'),{once:true});
}
async function copyText(t){
  const box=$('copyFallback')||$('task')||$('bak');
  try{await navigator.clipboard.writeText(t);toast('已复制')}
  catch{
    if(!box)return toast('复制失败，请手动选择文字');
    box.hidden=false;box.value=t;box.focus();box.select();box.setSelectionRange(0,t.length);
    toast('已选中文本，请手动复制');
  }
}
function backupText(){return YdxBackup.serialize()}
function copyBackup(){try{return copyText(backupText())}catch(e){toast(e.message)}}
function exportBackup(which,subset,title){
  let text;
  try{text=YdxBackup.serialize(which,subset,title)}catch(e){return toast(e.message)}
  try{
    const apple=window.webkit?.messageHandlers?.ydxBackup;
    if(apple?.postMessage)apple.postMessage(text);
    else if(window.YdxAndroid?.saveBackup)window.YdxAndroid.saveBackup(text);
    else{
      const link=document.createElement('a');
      const href=URL.createObjectURL(new Blob([text],{type:'application/json;charset=utf-8'}));
      link.href=href;link.download='医定行备份-'+C.day()+'.json';document.body.appendChild(link);
      try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(href),60000)}
      return toast('已请求下载，请检查下载列表');
    }
    toast('请在系统面板中选择保存位置');
  }catch{toast('无法导出文件，请使用「复制备份文本」')}
}

async function recover(merge=false){
  const input=$('restore');
  if(!input||input.dataset.busy)return;
  input.dataset.busy='1';
  try{await restoreSelected(input,merge)}finally{delete input.dataset.busy}
}
async function restoreSelected(input,merge){
  const file=input.files[0],raw=$('bak').value;
  if(!file&&!raw.trim())return toast('请先选择备份文件 · JSON 或原版 ZIP或粘贴备份文本');
  if(file)YdxBackup.size(file.size);
  const data=file&&/\.zip$/i.test(file.name)?Migration.unpack(new Uint8Array(await file.arrayBuffer())):Migration.read(file?await file.text():raw);
  if(input!==$('restore')||file!==input.files[0]||raw!==$('bak').value)return;
  if(merge)return Transfer.preview(data);
  const n=data.banks.reduce((s,b)=>s+b.rows.length,0);
  if(!confirm(`${data.notice?data.notice+'\n\n':''}将新增 ${data.banks.length} 个题库，共 ${n} 道题，追加 ${data.log.length} 条练习记录。已有数据会保留，确定恢复吗？`))return;
  const before=state;
  state={...before,banks:before.banks.concat(data.banks),log:before.log.concat(data.log),
    i:before.banks.length?before.i:data.i};
  try{
    const tx=save();
    if(db&&!tx)throw Error('未能写入题库，原数据已保留');
    if(tx?.addEventListener)await new Promise((resolve,reject)=>{
      tx.addEventListener('complete',resolve,{once:true});
      tx.addEventListener('abort',()=>reject(Error('恢复失败，请检查本机存储空间')),{once:true});
    });
  }catch(e){state=before;throw e}
  if(input===$('restore'))render('题库');
  toast(db?'已追加 '+data.banks.length+' 个题库，共 '+n+' 道题':'已临时载入，关闭应用前请备份');
}
