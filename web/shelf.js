'use strict';
const Shelf=(()=>{
  const fixed={id:'textbook',name:'课本'},slot=id=>'material:'+id,meta='materials-v1',cols=()=>[fixed,...s.sections];
  const label=id=>cols().find(x=>x.id===id)?.name||'课本';
  const weight=n=>n<1048576?Math.max(1,Math.round(n/1024))+' KB':(n/1048576).toFixed(1)+' MB';
  const extensions='.pdf,.epub,.pptx,.docx,.txt,.md';
  let s={sections:[],docs:[]},ready,section=fixed.id,filter='',busy=false,active,seq=0,found=[],hits=[],attachList=[];
  const get=k=>new Promise((ok,no)=>{
    if(!db)return no(Error('本地存储不可用，无法读取资料'));
    const r=db.transaction('data').objectStore('data').get(k);
    r.onsuccess=()=>ok(r.result);r.onerror=()=>no(Error('无法读取资料'));
  });
  // A new reader position writes through the same store as books. Do not
  // let a slow read from a previous library replace a just-restored catalog.
  let epoch=0,loaded=false,writing=0,updates;
  const invalidate=()=>{ready=null;loaded=false;epoch++};
  const notify=()=>{try{updates?.postMessage('refresh')}catch{}};
  try{
    updates=new BroadcastChannel('ydx-catalog-33');
    updates.onmessage=invalidate;
  }catch{}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)invalidate()});
  function init(){
    if(ready)return ready;
    const version=epoch;
    const task=get(meta).then(d=>{
      if(epoch!==version)return;
      s=d||{sections:[],docs:[]};loaded=true;
      if(!cols().some(x=>x.id===section))section=fixed.id;
    }).finally(()=>{if(task===ready)ready=null});
    return ready=task;
  }
  const cached=()=>loaded&&!writing&&!ready;
  async function change(fn,put,drop,extra){
    if(!db)throw Error('本地存储不可用');
    writing++;invalidate();
    try{await new Promise((ok,no)=>{
      const tx=db.transaction('data','readwrite'),store=tx.objectStore('data'),r=store.get(meta);
      let result,error;
      r.onsuccess=()=>{try{
          result=r.result||{sections:[],docs:[]};fn(result);store.put(result,meta);
          if(put)store.put(put.data,slot(put.id));if(drop)store.delete(slot(drop));if(extra)extra(store);
        }catch(e){error=e;tx.abort()}};
      tx.oncomplete=()=>{s=result;loaded=true;notify();ok()};
      tx.onabort=()=>no(error||Error('未能保存资料，请检查可用空间'));
    })}finally{writing--}
  }
  const report=e=>{const t=e.message||'请重新选择资料';if($('sError'))$('sError').textContent=t;else toast(t)};
  function exists(data,id){if(id!==fixed.id&&!data.sections.some(x=>x.id===id))throw Error('分区已改变，请重新选择')}
  const options=id=>cols().map(x=>`<option value="${x.id}" ${id===x.id?'selected':''}>${esc(x.name)}</option>`).join('');
  const view=()=>`<div id="shelf"><div class="s-head"><input id="sSearch" aria-label="搜索资料" type="search" placeholder="搜索全部资料名称" value="${esc(filter)}" oninput="Shelf.search(this.value)">${round('more','Shelf.organize()','管理分区')}</div>
    <div id="sTabs" class="s-tabs"></div><div id="lib30Bar"></div><div id="sDocs"></div>
    <small class="s-foot">资料保存在本机。${btn('备份书架与进度','Backup30.open()')}</small></div>`;
  async function recent(){
    const el=$('sRecent');
    if(!cached())try{await init()}catch{return}
    if(!el?.isConnected)return;
    previewHome(el.parentElement);
  }
  function previewHome(root){
    const el=root.querySelector('#sRecent');if(!el)return;
    let x;for(const book of s.docs)if(book.pos!=null&&(!x||x.at<book.at))x=book;
    if(!x)return;
    el.innerHTML=`<button onclick="Shelf.resume('${x.id}')">${icon('资料',22)}<span><small>继续阅读 · 第 ${x.pos+1} ${x.unit}</small><strong>${esc(x.name)}</strong></span>${icon('next',16)}</button>`;
    el.hidden=false;
  }
  function resume(id){section=s.docs.find(x=>x.id===id)?.section||fixed.id;filter='';render('资料');read(id)}
  function mount(){
    const target=$('sDocs');
    const after=()=>{if($('sDocs')===target)Surface.shelfReady()};
    if(cached()){
      paint();queueMicrotask(after);return;
    }
    if(s.docs.length||s.sections.length)paint();
    init().then(()=>{if($('sDocs')===target){paint();after()}}).catch(err=>{
      if($('sDocs')===target){paint();report(err)}
    });
  }
  function preview(el){paint(el)}
  function paint(root=null){
    const ghost=root?.nodeType===1,get=ghost?id=>root.querySelector('#'+id):$;
    if(!get('sDocs'))return;
    const prev=Surface.marker(get('sTabs')),t=filter.trim().toLowerCase();
    const rootID=Library30.root(s,section);get('sTabs').innerHTML=cols().filter(x=>!x.parent).map(x=>`<button aria-pressed="${!t&&x.id===rootID}" onclick="Shelf.go('${x.id}')">${esc(x.name)}</button>`).join('')+
      `<button class="s-more" aria-label="新建分区" onclick="Shelf.edit()">${icon('plus',16)} 新建分区</button>`;
    const bar=get('sTabs'),selected=bar.querySelector('[aria-pressed=true]');
    const order=new Map(s.docs.map((x,i)=>[x,i]));
    const docs=s.docs.filter(x=>t?[x.name,x.file,label(x.section)].join(' ').toLowerCase().includes(t):x.section===section)
      .sort((a,b)=>Number(!!b.star)-Number(!!a.star)||b.at-a.at);
    const grid=Library30.grid(section,t),empty=!s.docs.length&&!t;
    get('shelf').classList.toggle('lib-empty',empty);
    const head=get('shelf').querySelector('.s-head');
    head.hidden=empty&&!s.sections.length;
    get('sSearch').hidden=empty;
    if(get('lib30Bar'))get('lib30Bar').innerHTML=Library30.bar(s,section,t,grid,docs.length);
    get('sDocs').innerHTML=(t?`<small class="s-result">搜索结果 · ${docs.length} 份</small>`:'')+
      (docs.length?`<div class="${grid?'book-grid':'document-list'}">${docs.map((x,i)=>tile(x,grid,order.get(x))).join('')}</div>`:
      `<section class="empty-shelf">${t?icon('search',38):'<div class="lib-prints" aria-hidden="true">'+[2,1,0].map(i=>'<i>'+Folio.coast(i,true)+'</i>').join('')+'</div>'}<h2>${t?'没有找到资料':section===fixed.id?'把常读的课本放在这里':'这个分区还没有资料'}</h2>
      <p>${t?'换个名称或分区试试。':'支持课本、课件和笔记，阅读进度会自动保存。'}</p>
      ${t?btn('清除搜索',`Shelf.go('${section}')`,'soft'):big('选择文件','Shelf.add()')}</section>`);
    if(selected&&selected!==bar.firstElementChild)bar.scrollLeft=Math.max(0,selected.offsetLeft-bar.offsetLeft-25);
    else if(!ghost)bar.scrollLeft=0;
    if(ghost)return;
    Surface.segment(bar,prev,!t&&get('sDocs'));Surface.shelfReady();
  }
  function tile(x,grid,i){
    const detail=x.pos!=null?'读到 '+(x.pos+1)+' / '+x.count+' '+x.unit:x.count+' '+x.unit+' · '+weight(x.size);
    const picture=grid?`<div class="s-cover cover${i%4}">${(x.jacket||x.cover)?`<img loading="lazy" src="${x.jacket||x.cover}" alt="">`:`${Folio.coast(i,true)}<span>${esc(x.name.slice(0,22))}</span><em>${esc(x.ext.toUpperCase())}</em>`}</div>`:`<div class="format-badge">${esc(x.ext.toUpperCase())}</div>`;
    return `<article><button data-book="${x.id}" class="s-open" onclick="Shelf.read('${x.id}')">${picture}<span class="s-titletext"><b>${x.star?'★ ':''}${esc(x.name)}</b><small>${filter?esc(label(x.section))+' · ':''}${detail}</small>${Library30.progress(x)}</span></button>${round('more',`Shelf.manage('${x.id}')`,'管理资料')}</article>`;
  }
  function go(id){filter='';section=id;if($('sSearch'))$('sSearch').value='';paint()}
  function organize(){
    modal('管理分区',Space.info('课本为固定分区。移除其他分区前请先移走文件。')+Space.list(...cols().map(x=>Space.row(x.name,s.docs.filter(y=>y.section===x.id).length+' 份'+(x===fixed?' · 固定':''),x===fixed?`dismiss();Shelf.go('textbook')`:`Shelf.edit('${x.id}')`,'资料')))+big('新建分区','Shelf.edit()'));
  }
  function edit(id){
    if(id===fixed.id)return;
    const old=s.sections.find(x=>x.id===id);
    modal(old?'编辑分区':'新建分区',`<label for="sName">分区名称</label><input id="sName" placeholder="如 课堂课件、考前笔记" maxlength="38" value="${esc(old?.name)}">${Library30.parents(s,id,old?.parent)}<small id="sError" role="status"></small>`+big(old?'完成':'创建',`Shelf.rename('${old?.id||''}')`)+(old?btn('删除空分区',`Shelf.removeSection('${old.id}')`,'link'):''));
    $('sName').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)rename(id)};$('sName').focus();
  }
  async function rename(id){
    const node=$('sName'),name=node.value.trim(),next=id||C.id(),parent=$('libParent')?.value||'';if(!name)return report(Error('请填写分区名称'));
    try{await change(data=>{
      if([fixed,...data.sections].some(x=>x.id!==id&&x.name.toLowerCase()===name.toLowerCase()))throw Error('分区已存在，请换一个名称');
      if(parent)exists(data,parent);
      if(id){exists(data,id);Object.assign(data.sections.find(x=>x.id===id),{name,parent})}else data.sections.push({id:next,name,parent});
      Migrate30.catalog(data);
    });if(node.isConnected){dismiss();go(next)}}catch(e){report(e)}
  }
  async function removeSection(id){
    if(id===fixed.id)return;
    if(s.sections.some(x=>x.parent===id))return report(Error('请先移动子分区'));if(s.docs.some(x=>x.section===id))return report(Error('分区中还有文件，请先移到其他分区'));
    if(!confirm('删除空分区「'+label(id)+'」？'))return;
    try{await change(d=>{if(d.sections.some(x=>x.parent===id))throw Error('请先移动子分区');if(d.docs.some(x=>x.section===id))throw Error('分区中还有文件');d.sections=d.sections.filter(x=>x.id!==id)});dismiss();go(fixed.id)}catch(e){report(e)}
  }
  function manage(id){
    const x=s.docs.find(d=>d.id===id);if(!x)return;
    modal('管理资料',`<label for="sRename">显示名称</label><input id="sRename" maxlength="160" value="${esc(x.name)}">
    <label for="sMove">所在分区</label><select id="sMove">${options(x.section)}</select>
    <label class="v-check"><input id="sStar" type="checkbox" ${x.star?'checked':''}>在分区内置顶</label><small>${esc(x.file)} · ${weight(x.size)}</small><div id="sError" role="status"></div>
    ${big('保存更改',`Shelf.relocate('${id}')`)}${b?wide('作为当前题库的参考资料',`Shelf.use('${id}')`):''}
    ${Library30.manage(x)}${btn('移除本机副本',`Shelf.remove('${id}')`,'link')}`);
  }
  async function relocate(id){
    const name=$('sRename').value.trim(),to=$('sMove').value,star=$('sStar').checked;
    if(!name)return report(Error('请填写显示名称'));
    try{await change(d=>{exists(d,to);Object.assign(d.docs.find(x=>x.id===id),{name,section:to,star})});dismiss();go(to)}catch(e){report(e)}
  }
  async function remove(id){
    if(!confirm('将资料及阅读位置移入本机回收站？原始文件与已摘录的笔记会保留。'))return;
    await Everyday30.holdBook(id);
  }
  async function add(){
    if(busy)return toast('正在导入，请稍候');
    try{await init()}catch(e){return report(e)}
    if(page!=='资料')return;
    modal('导入资料',`<label for="sDest">保存到分区</label><select id="sDest">${options(section)}</select>
    <label class="filebox">${icon('upload',25)}<b>选择本机文件</b><small>PDF、EPUB、DOCX、PPTX、TXT、MD</small>
    <input id="sFiles" type="file" multiple accept="${extensions}" onchange="Shelf.selected(this)"></label><div id="sChosen"></div>
    <small>PDF 可看原页，支持扫描本。Word 和 PPT 还原常见图文与表格，复杂版式可导出原件。无加密 PDF 单份上限 256 MB，其他格式 32 MB。</small>
    <div id="sError" role="status"></div><button class="primary" id="sSave" onclick="Shelf.upload()" disabled>导入本机</button>`);
  }
  function selected(el){$('sChosen').textContent=[...el.files].map(x=>x.name).join('、');$('sSave').disabled=!el.files.length}


  function epub(a){
    const z=Documents.officeArchive(a),parse=path=>{
      if(!z.has(path))throw Error('电子书内容缺失');
      const s=new TextDecoder().decode(z.get(path)());
      if(/<!ENTITY/i.test(s))throw Error('不支持带有自定义实体的电子书');
      const d=new DOMParser().parseFromString(s.replace(/<!DOCTYPE[^>]*>/ig,''),'application/xml');
      if(d.querySelector('parsererror'))throw Error('无法读取电子书章节');
      return d;
    };
    const find=(d,k)=>[...d.getElementsByTagNameNS('*',k)];
    const main=find(parse('META-INF/container.xml'),'rootfile')[0]?.getAttribute('full-path');
    const doc=parse(main),items=new Map(find(doc,'item').map(e=>[e.getAttribute('id'),e.getAttribute('href')]));
    const results=[];
    for(const x of find(doc,'itemref')){
      const f=items.get(x.getAttribute('idref'));if(!f)continue;
      const path=decodeURIComponent(new URL(f,'https://library.invalid/'+main).pathname.slice(1));
      const chapter=parse(path),body=find(chapter,'body')[0];if(!body)continue;
      for(const e of ['script','style','noscript'])find(body,e).forEach(n=>n.remove());
      for(const e of ['p','h1','h2','h3','li','br'])find(body,e).forEach(n=>n.append('\n'));
      const t=body.textContent.trim();if(t)results.push(t);
    }
    return results;
  }
  let api;
  async function pdfOpen(file){
    if(!api)api=(async()=>{
      const [main,worker]=['pdfmain','pdfworker'].map(id=>URL.createObjectURL(new Blob([Uint8Array.from(atob($(id).textContent),s=>s.charCodeAt(0))],{type:'text/javascript'})));
      try{
        const lib=await import(main);lib.GlobalWorkerOptions.workerSrc=worker;
        if(typeof Worker!=='function')await import(worker);
        return lib;
      }finally{URL.revokeObjectURL(main)}
    })();
    let lib;
    try{lib=await api}catch{api=null;throw Error('阅读组件加载失败，请重试或更新系统浏览器组件')}
    try{
      return await lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,disableFontFace:true,useWorkerFetch:false,stopAtErrors:false,maxImageSize:42000000}).promise;
    }catch(e){
      if(e.name==='PasswordException')throw Error('请先提供无需密码的 PDF');
      if(e.name==='InvalidPDFException')throw Error('PDF 格式异常，请确认文件完整');
      if(e.name==='NotReadableError')throw Error('系统未能读取文件，请先存到本机再选择');
      throw Error('PDF 阅读器未能打开文件（'+(e.name||'未知错误')+'），请重试或更新系统浏览器组件');
    }
  }
  async function canvasFor(doc,n,width,owner){
    const pg=await doc.getPage(n),m=pg.getViewport({scale:1});
    const vp=pg.getViewport({scale:Math.min(width/m.width,3400/m.height)});
    const c=document.createElement('canvas');c.width=Math.ceil(vp.width);c.height=Math.ceil(vp.height);
    if(owner&&!owner.isConnected){c.width=c.height=0;throw Error('已离开此页')}
    const ctx=c.getContext('2d',{alpha:false}),task=pg.render({canvasContext:ctx,viewport:vp});
    if(owner)owner.task48=task;
    try{await task.promise;return c}
    catch(e){c.width=c.height=0;throw e}
    finally{if(owner)owner.task48=null;pg.cleanup()}
  }
  async function parse(f){
    const ext=f.name.split('.').pop().toLowerCase(),pdf=ext==='pdf';
    if(!extensions.split(',').includes('.'+ext))throw Error('文件格式不支持');
    if(!f.size||f.size>(pdf?256:32)*1048576)throw Error('文件为空或过大');
    const x={ext,id:C.id(),name:f.name.replace(/\.[^.]+$/,'').slice(0,160)||f.name,file:f.name,at:Date.now(),size:f.size,last:f.lastModified,unit:'页'};
    // Import a local snapshot. A file-picker URL may expire outside the current session.
    // Do not park a content:// backed File in IndexedDB. Some WebViews
    // allow reading it but abort when the file is written to the database.
    const chunks=[],span=1024*1024;
    for(let i=0;i<f.size;i+=span)chunks.push(new Blob([await f.slice(i,i+span).arrayBuffer()]));
    const original=new Blob(chunks,{type:f.type});
    if(pdf){
      const doc=await pdfOpen(original);
      try{x.count=doc.numPages;
        try{const c=await canvasFor(doc,1,280);const url=c.toDataURL('image/jpeg',.85);if(url.startsWith('data:image'))x.cover=url}catch{}
      }finally{await doc.destroy()}
      return {x,data:{original}};
    }
    let pages;
    if(ext==='epub'){pages=epub(new Uint8Array(await original.arrayBuffer()));x.unit='章'}
    else if(['pptx','docx'].includes(ext)){
      const office=Office30.open(new Uint8Array(await original.arrayBuffer()),ext);pages=office.pages;office.dispose();x.unit=ext==='pptx'?'张':'段';
    }
    else{
      const text=(await Documents.read(f,false,true)).text.replace(/\{\{img:\d+\}\}/g,'〔图片请看原件〕').trim();
      pages=Array.from(text.matchAll(/[\s\S]{1,1800}(?:\n|$)|[\s\S]{1800}/g),m=>m[0]);x.unit='段';
    }
    if(!pages.join('').trim()||pages.join('').length>8000000)throw Error('无可读正文或内容过长，请分册导入');
    x.count=pages.length;return {x,data:{original,pages}};
  }
  async function upload(){
    if(busy||!$('sFiles')?.files.length)return;
    const files=[...$('sFiles').files],to=$('sDest').value,box=$('sError'),results=[];let count=0;
    busy=true;for(const k of ['sSave','sDest','sFiles'])$(k).disabled=true;
    try{for(const [i,f] of files.entries()){
      if(!box.isConnected)break;
      box.textContent=`正在导入 ${i+1} / ${files.length}　${f.name}`;
      try{
        if(s.docs.some(d=>d.file===f.name&&d.size===f.size&&d.last===f.lastModified)&&!confirm('已有同名、同大小及修改时间的资料。再导入一份？'))continue;
        const {x,data}=await parse(f);
        if(!box.isConnected)break;
        x.section=to;await change(d=>{exists(d,to);d.docs.unshift(x)},{id:x.id,data});count++;
      }catch(e){results.push(f.name+' · '+e.message)}
    }}finally{
      busy=false;if($('shelf'))go(to);
      if(box.isConnected){
        if(results.length){box.textContent='已导入 '+count+' 份。'+results.join('。');$('sSave').disabled=false;$('sSave').textContent='完成';$('sSave').onclick=()=>dismiss()}
        else {dismiss();if(count)Library30.arrived(s.docs[0]?.id);toast('已导入 '+count+' 份资料')}
      }
    }
  }
  function exit(skip=false){seq++;Reading30.close(active,skip);if(active?.doc)active.doc.destroy().catch(()=>{});active=null}
  function close(){exit();render('资料')}
  async function read(id,at){
    exit();const job=seq,x=s.docs.find(x=>x.id===id);if(!x)return;
    try{
      const data=await get(slot(id));if(job!==seq||page!=='资料')return;
      const doc=x.ext==='pdf'?await pdfOpen(data.original):null;
      if(job!==seq||page!=='资料'){if(doc)await doc.destroy();return}
      let office;
      if(['pptx','docx'].includes(x.ext)){
        try{
          office=Office30.open(new Uint8Array(await data.original.arrayBuffer()),x.ext);
          if(office.pages.length!==data.pages.length){office.dispose();office=null}
        }catch{}
      }
      if(job!==seq||page!=='资料'){office?.dispose();if(doc)await doc.destroy();return}
      active={id,x,doc,office,pages:data.pages,zoom:Math.max(.8,Math.min(x.ext==='pdf'?3:2,Number(x.zoom40)||1)),n:x.pos||0,cache:new Map(),run:0};
      draw(`<div id="reader"><header>${round('back','Shelf.close()','返回资料')}<span>${esc(x.name)}</span>${round('mark','Shelf.bookmark(true)','切换书签')}${round('search','Shelf.find()','搜索正文')}${round('more','Shelf.tools()','阅读选项')}</header>
        ${Library30.readerBar(active)}<div id="bookPage" tabindex="0" aria-label="资料正文"></div>
        <div id="pageMove"><button aria-label="上一页" onclick="Shelf.step(-1)">${icon('back',18)}</button>
          <button type="button" id="lib48Chapter" onclick="Library30.contents()" aria-label="查看当前章节">${icon('资料',17)}<span>${x.ext==='pdf'?'PDF':esc(x.ext.toUpperCase())}</span></button>
          <label><input type="number" inputmode="numeric" id="sPos" aria-label="跳转页码" min="1" max="${x.count}" onchange="Shelf.turn(+this.value-1)" onkeydown="if(event.key==='Enter')this.blur()"> / ${x.count} ${x.unit}</label><button aria-label="下一页" onclick="Shelf.step(1)">${icon('next',18)}</button></div></div>`);
      const mark=$('reader').querySelector('[aria-label="切换书签"]');mark.id='lib30Mark';mark.setAttribute('aria-pressed',String(!!x.marks?.includes(active.n)));
      const reader=active;
      await turn(Number.isInteger(at)&&at>=0&&at<x.count?at:active.n);
      if(active===reader&&reader.doc)void Library30.toc(reader).then(()=>Library30.runningTitle(reader));
    }catch(e){report(e)}
  }
  async function turn(n){
    const a=active;if(!a)return;const x=a.x;
    if(!Number.isInteger(n)||n<0||n>=x.count){$('sPos').value=a.n+1;return toast('请输入 1 到 '+x.count+' 的页码')}
    Shelf40.appearance(a);const token=++a.run,dir=Math.sign(n-a.n);a.n=n;
    const frame=$('bookPage');$('sPos').value=n+1;
    $('pageMove').querySelector('button').disabled=n===0;$('pageMove').lastElementChild.disabled=n===x.count-1;
    try{
      if(a.doc||Reading30.continuous(a)){await Reading30.show(a,n,dir);return}
      Reading30.showText(a,n);
      if(dir&&Space.motion()&&frame.animate){
        const timing={duration:282,easing:'cubic-bezier(.17,.75,.22,1)'};
        frame.firstElementChild.animate([{opacity:.38,transform:'translate3d('+dir*27+'px,0,0)'},{opacity:1,transform:'none'}],timing);
        $('sPos').animate([{opacity:.3,transform:'translateY('+dir*5+'px)'},{opacity:1,transform:'none'}],timing);
      }

    }catch(e){if(active===a&&token===a.run)frame.textContent='显示失败，请重试。'+e.message}
  }
  async function pageText(a,i){
    const scan=a.x?.ocr30?.find(x=>x.n===i);if(scan)return scan.text;
    if(a.pages)return a.pages[i]||'';
    if(a.cache.has(i))return a.cache.get(i);
    const pg=await a.doc.getPage(i+1),content=await pg.getTextContent();
    let t='',prev;for(const item of content.items){
      if(!item.str)continue;
      if(prev!=null&&Math.abs(prev-item.transform[5])>4)t+='\n';
      t+=item.str+(item.hasEOL?'\n':'');prev=item.transform[5];
    }pg.cleanup();a.cache.set(i,t);return t;
  }
  function tools(){
    const a=active;if(!a)return;
    const marks=a.x.marks||[];
    modal('阅读选项',Library30.tools(a)+Space.chips([Space.tag('缩小','Shelf.zoom(-1)'),Space.tag('原始大小','Shelf.zoom(0)'),Space.tag('放大','Shelf.zoom(1)')])+
      wide(marks.includes(a.n)?'移除本页书签':'添加书签','Shelf.bookmark()')+Space.list(...marks.map(i=>Space.row('第 '+(i+1)+' '+a.x.unit,'',`dismiss();Shelf.turn(${i})`,'mark'))));
  }
  async function bookmark(quiet=false){
    const a=active;if(!a)return;
    const n=a.n,m=new Set(a.x.marks||[]);m.has(n)?m.delete(n):m.add(n);
    try{const marks=[...m].sort((x,y)=>x-y);await change(d=>{d.docs.find(x=>x.id===a.id).marks=marks});a.x.marks=marks;if(active===a){$('lib30Mark').setAttribute('aria-pressed',String(m.has(a.n)));if(!quiet)tools();else Library30.marked(m.has(n))}}catch(e){report(e)}
  }
  function zoom(by){
    const a=active;if(!a)return;dismiss();
    Reading30.zoom(a,by?a.zoom+by*.25:1);
  }

  function find(){
    const a=active;if(!a)return;
    modal('搜索正文',`<div class="lib48-search"><div><input id="sKeyword" aria-label="查找正文关键词" type="search" placeholder="输入词语" maxlength="100">${btn('查找','Shelf.locate()','soft')}</div><small id="sProgress" role="status">搜索可提取的文字和已保存的识字结果。</small><div id="sHits" tabindex="0" aria-label="搜索结果"></div></div>`);
    $('sKeyword').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)locate()};$('sKeyword').focus();
    if(a.search48){$('sKeyword').value=a.search48.key;void locate(true)}
  }
  let searching=0;
  async function locate(restore=false){
    const input=$('sKeyword'),key=input.value.normalize('NFKC').toLowerCase().replace(/\s/g,''),a=active,bar=$('sProgress'),list=$('sHits'),task=++searching;
    if(!a)return;list.textContent='';
    if(!key){bar.textContent='请输入关键词';a.search48=null;return}
    input.blur();bar.textContent='正在读取章节…';
    const prev=restore&&a.search48?.top||0;
    a.search48={key:input.value};list.onscroll=()=>{if(a.search48)a.search48.top=list.scrollTop};
    const live=()=>bar.isConnected&&active===a&&task===searching;
    const outlines=await Library30.toc(a);
    if(!live())return;
    const rows=document.createDocumentFragment();let total=0,failed=0,last='',hits=0;
    function show(){
      list.append(rows);
      if(prev>0&&!list.dataset.touched)list.scrollTop=prev;
    }
    list.ontouchstart=list.onwheel=()=>{list.dataset.touched='1'};
    for(let i=0;i<a.x.count;i++){
      if(!live())return;
      if(i%8===0){show();bar.textContent='正在查找 '+(i+1)+' / '+a.x.count+'　·　已匹配 '+total+' '+a.x.unit}
      if(i%25===24)await new Promise(resolve=>setTimeout(resolve,0));
      let source;
      try{source=await pageText(a,i)}catch{failed++;last='';continue}
      if(!live())return;
      // Embedded fonts can yield Kangxi radical code points such as ⼆ instead of 二.
      source=source.normalize('NFKC');
      Library30.inspectPage(a,i,source);
      if(!outlines.length){
        const heading=a.detect48?.get(i)?.chapter;
        if(heading)last=heading==='目录'?'':heading;
        if(last)(a.scanned48??=new Map()).set(i,last);
      }
      const raw=source.replace(/\s/g,''),lower=raw.toLowerCase(),at=lower.indexOf(key);
      if(at<0)continue;
      total++;
      const position=Library30.searchPlaces(a,i,raw),sections=[];
      for(let index=at;index>=0;index=lower.indexOf(key,index+key.length)){
        hits++;
        const info=position(index),previous=sections.at(-1);
        if(previous&&previous.info.chapter===info.chapter&&previous.info.section===info.section)previous.count++;
        else sections.push({at:index,info,count:1});
      }
      for(const {at,info,count} of sections){
        const b=document.createElement('button');
        const loc=[info.chapter||'未标明章节',info.section].filter(Boolean);
        const pos=[info.print,(a.doc?'PDF ':'第 ')+(i+1)+' '+a.x.unit,count>1?count+' 处':''].filter(Boolean);
        b.dataset.page=i+1;b.className='lib48-hit';
        b.innerHTML=`<span>${esc(loc[0])}</span>${loc[1]?'<small>'+esc(loc[1])+'</small>':''}<b>${esc(pos.join('　·　'))}</b><p>${at>18?'…':''}${esc(raw.slice(Math.max(0,at-18),at))}<mark>${esc(raw.slice(at,at+key.length))}</mark>${esc(raw.slice(at+key.length,at+key.length+40))}${raw.length>at+key.length+40?'…':''}</p>`;
        b.onclick=()=>{if(live()){a.search48.top=list.scrollTop;dismiss();Shelf.turn(i)}};
        rows.append(b);
      }
    }
    if(!live())return;
    show();Library30.runningTitle(a);
    bar.textContent='有 '+total+' '+a.x.unit+' 匹配　·　共 '+hits+' 处'+(failed?'，另有 '+failed+' '+a.x.unit+' 读取失败':'')+(!total?'。扫描件需先识字。':'');
  }

  async function attach(){
    if(!b)return;
    try{await init();attachList=s.docs.slice();
      modal('从资料选择',Space.info('选定后可指定范围。只在你确认 AI 请求时发送匹配的文字片段。')+
      Space.list(...attachList.map(x=>Space.row(x.name,label(x.section)+' · '+x.count+' '+x.unit,`Shelf.use('${x.id}')`,'资料')))+wide('前往资料导入',"render('资料')"));
    }catch(e){report(e)}
  }
  function use(id){
    const x=s.docs.find(d=>d.id===id);if(!x||!b)return;
    modal('用作题库参考',Space.info(x.name+' → '+b.name)+`<div class="fields"><label>起始${x.unit}<input id="rFrom" type="number" min=1 value="1"></label><label>结束${x.unit}<input id="rTo" type="number" max="${x.count}" value="${x.count}"></label></div><small id="sError" role="status">仅拷贝文字到当前题库的本地参考库。扫描本只提取已确认保存的识别文字。</small>${big('添加参考',`Shelf.bind('${id}',this)`)}`);
  }
  async function bind(id,button){
    const owner=b,from=+$('rFrom').value,to=+$('rTo').value,x=s.docs.find(d=>d.id===id);
    if(!Number.isInteger(from)||!Number.isInteger(to)||from<1||to<from||to>x.count)return report(Error('范围有误'));
    const bar=$('sError');button.disabled=true;let a;
    try{
      const data=await get(slot(id));a={x,doc:x.ext==='pdf'?await pdfOpen(data.original):null,pages:data.pages,cache:new Map()};
      const pages=[];let size=0;
      for(let i=from-1;i<to;i++){
        if(!bar.isConnected||owner!==b)return;
        const text=await pageText(a,i);pages.push(text);size+=text.length;
        if(size+(owner.references||[]).reduce((sum,t)=>sum+t.size,0)>3500000)throw Error('本库参考文字合计最多 350 万字，请缩小范围');
        if(i%5===0)bar.textContent='已读取 '+pages.length+' / '+(to-from+1);
      }
      if(!pages.some(t=>t.trim()))throw Error('未找到可用文字，原文件仍可在资料中阅读');
      if(!bar.isConnected||owner!==b)return;
      owner.references=[...(owner.references||[]),{title:x.name,pages,size,unit:x.unit,offset:from-1}];save();dismiss();toast('已添加到「'+owner.name+'」的参考资料');
    }catch(e){if(bar.isConnected)report(e)}finally{if(a?.doc)await a.doc.destroy();button.disabled=false}
  }
  return {reset(){invalidate();notify();exit(true);s={sections:[],docs:[]};section=fixed.id;ready=null;found=[];hits=[];attachList=[];filter=''},busy:()=>busy,get,change,init,bookcase:()=>s,active:()=>active,paint,parse,pageText,pdfOpen,canvasFor,report,options,section:()=>section,view,mount,recent,preview,previewHome,resume,search(t){filter=t;paint()},edit,rename,organize,removeSection,manage,relocate,remove,go,add,selected,upload,read,exit,close,step:d=>Shelf40.step(d),turn,find,locate,tools,zoom,bookmark,attach,use,bind};
})();

