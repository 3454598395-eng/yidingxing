'use strict';
// The transcript stays on this device, outside study backups. Changing
// questions switches the composer and request scope, not the visible thread.
const Chat41=(()=>{
  let messages=[],draft='',ref='',run,active,tokenRef=null,reading=false,epoch=0;
  const prefix='ydx-chat-48:',ttl=30*86400000;
  let current='',drafts=new Map(),meta=new Map(),loaded,opening=0,saveTimer,dirty=false,ready=false;
  let used=0,includePrevious=false,saveError=false;
  const validTime=t=>Number.isFinite(t)&&Date.now()-t<ttl;
  const byTime=()=>[...meta.values()].sort((a,b)=>b.time-a.time);
  const stamp=t=>new Date(t).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
  const safeId=s=>typeof s==='string'&&/^[a-zA-Z0-9_.-]{1,100}$/.test(s);
  function warn(){
    saveError=true;
    if($('chInfo41'))$('chInfo41').textContent='未能写入本机，离开前请复制重要内容。';
    else toast('对话未能保存到本机');
  }
  function write(id,row){
    if(!db){if(row)warn();return}
    try{
      const tx=db.transaction('data','readwrite'),st=tx.objectStore('data');
      if(row)st.put(row,prefix+id);else st.delete(prefix+id);
      tx.onabort=warn;
      tx.oncomplete=()=>{if(current===id)saveError=false};
    }catch{warn()}
  }
  function prune(){
    const expired=[...meta.values()].filter(x=>!validTime(x.time));
    for(const x of expired){meta.delete(x.id);write(x.id,null)}
    if(current&&!validTime(used)&&!active){
      discard();
      if($('chatBox41')){dismiss();toast('这段对话已满 30 天未使用，已自动清除')}
    }
    if(expired.length&&$('history48'))history();
  }
  function synopsis(x){
    const all=x.messages,first=all[0]?.content||x.drafts[0]?.[1]||'未发送的对话';
    return {id:x.id,time:x.time,title:first.slice(0,100),count:all.length/2,unsent:x.drafts.length};
  }
  function boot(){
    if(loaded)return loaded;
    loaded=new Promise(done=>{
      if(!db){ready=true;done();return}
      const tx=db.transaction('data','readwrite'),store=tx.objectStore('data');
      const req=store.openCursor(IDBKeyRange.bound(prefix,prefix+'\uffff'));
      let latest=null;
      req.onsuccess=()=>{
        const cur=req.result;if(!cur)return;
        const x=cur.value;
        if(!validTime(x?.time))cur.delete();
        else if(safeId(x.id)&&cur.key===prefix+x.id&&Array.isArray(x.messages)&&Array.isArray(x.drafts)){
          meta.set(x.id,synopsis(x));
          if(!latest||latest.time<x.time)latest=x;
        }
        cur.continue();
      };
      tx.oncomplete=()=>{if(latest&&!current)restore(latest);ready=true;done()};
      tx.onabort=()=>{warn();ready=true;done()};
    });
    setInterval(prune,3600000);
    document.addEventListener('visibilitychange',()=>document.hidden?flush():prune());
    window.addEventListener('pagehide',flush);
    return loaded;
  }
  function restore(x){
    current=x.id;used=x.time;messages=x.messages;ref=x.ref||'';
    drafts=new Map(x.drafts);draft=drafts.get(ref)||'';run=AiMeter.freshRun();
    tokenRef=null;includePrevious=false;
  }
  function rememberDraft(){
    if(draft.trim()&&!AiMeter.concerns(draft).includes('密钥'))drafts.set(ref,draft);
    else drafts.delete(ref);
  }
  function flush(){
    clearTimeout(saveTimer);
    if(!dirty||!current)return;
    dirty=false;rememberDraft();
    if(!messages.length&&!drafts.size){
      if(meta.delete(current))write(current,null);
      return;
    }
    const row={id:current,time:used,messages,ref,drafts:[...drafts]};
    meta.set(current,synopsis(row));write(current,row);
  }
  function changed(now=false){
    used=Date.now();dirty=true;clearTimeout(saveTimer);
    if(now)flush();else saveTimer=setTimeout(flush,280);
  }
  function discard(){
    clearTimeout(saveTimer);dirty=false;leave();current='';drafts.clear();draft='';messages=[];ref='';used=0;
    run=null;tokenRef=null;includePrevious=false;
  }
  function reset(){flush();discard()}
  function history(){
    if(active||reading)return;
    flush();
    const rows=byTime().filter(x=>validTime(x.time));
    modal('对话记录',`<div id="history48"><div class="chbar41">${btn('返回对话','Chat41.open()')}${btn('新对话','Chat41.clear()')}</div>
      <small>仅存于本机，不进学习备份。每段对话连续 30 天未打开或编辑会自动清除。</small>
      <input type="search" placeholder="搜索对话标题" aria-label="搜索对话标题" oninput="Chat41.search(this.value)">
      <div class="historyRows48">${rows.map(x=>`<div><button class="historyJump48" onclick="Chat41.recall('${x.id}')"><strong>${esc(x.title)}</strong><small>${stamp(x.time)} · ${x.count} 轮${x.unsent?' · 有草稿':''}${current===x.id?' · 当前':''}</small></button>${round('bin46',`Chat41.remove('${x.id}')`,'删除这段对话')}</div>`).join('')}</div>
      <p id="histEmpty48" ${rows.length?'hidden':''}>${rows.length?'没有匹配的对话':'还没有对话记录'}</p></div>`);
  }
  function search(t){
    let found=false;
    for(const el of document.querySelectorAll('.historyRows48>div')){
      el.hidden=!el.querySelector('strong').textContent.toLowerCase().includes(t.trim().toLowerCase());
      if(!el.hidden)found=true;
    }
    $('histEmpty48').hidden=found;
  }
  function recall(id){
    const slot=$('history48');
    if(!slot||!meta.has(id))return;
    if(!validTime(meta.get(id).time)){prune();return}
    if(id===current)return open();
    if(!db)return toast('本机存储不可用');
    const ticket=++opening,req=db.transaction('data').objectStore('data').get(prefix+id);
    req.onsuccess=()=>{
      if(!slot.isConnected||ticket!==opening||!meta.has(id))return;
      if(!validTime(req.result?.time)){meta.delete(id);history();return}
      reset();restore(req.result);open();
    };
    req.onerror=()=>toast('对话未能打开，请稍后重试');
  }
  function remove(id){
    if(!meta.has(id)||!confirm('从本机删除这段对话和草稿？此操作无法撤销。'))return;
    if(current===id)discard();
    meta.delete(id);write(id,null);history();
  }
  function selectDraft(i){
    if(active||reading)return;
    const value=[...drafts.keys()][i];if(value==null)return;
    rememberDraft();ref=value;draft=drafts.get(ref)||'';includePrevious=false;open();
  }
  const context=()=>{
    const pairs=[];let count=0;
    for(let i=messages.length-2;i>=0&&pairs.length<6;i-=2){
      const q=messages[i],a=messages[i+1];
      if(!includePrevious&&(q.scope||'')!==ref)continue;
      count+=q.content.length+a.content.length;
      if(count>12000)break;
      pairs.unshift({role:q.role,content:q.content},{role:a.role,content:a.content});
    }
    return pairs;
  };
  const configured=()=>Provider.official(state.url)&&key;
  function settings(){
    const url=Provider.official(state.url)?state.url:'https://api.deepseek.com/chat/completions';
    const model=Provider.official(state.url)&&state.model||'deepseek-flash';
    return {...AiMeter.model({url,model},'chat'),task30:'chat',run30:run,token:configured()||$('chatKey41')?.value.trim()};
  }
  function blocked(){return page==='练习'&&(!session||Modes34.paper(session))}
  function open(withQuestion=false,resultIndex=null){
    if(blocked())return toast('交卷后再来提问');
    if(!ready){
      const ticket=++opening,here=page,attempt=session,row=idx;
      return boot().then(()=>{if(ticket===opening&&page===here&&attempt===session&&idx===row)open(withQuestion,resultIndex)});
    }
    prune();
    if(tokenRef!==null&&tokenRef!==(configured()||''))reset();
    if(!current){current=C.id();run=AiMeter.freshRun()}
    const at=page==='结果'?resultIndex:idx;
    const q=withQuestion&&['练习','结果'].includes(page)&&session?.rows[at];
    if(q){
      const choices=q.opts.map((_,i)=>C.ABC[i]+'. '+q.opts[Study.src(session.res[at],i)]);
      const scope=JSON.stringify([b?.id,q.id,session.res[at]?.order||null]);
      if(scope!==ref){
        rememberDraft();ref=scope;includePrevious=false;
        draft=drafts.get(ref)??[typeof q.material==='string'&&!q.stem.includes(q.material)?q.material:'',q.stem,...choices,'请讲讲这道题的判断依据和易混点。'].filter(Boolean).join('\n');
      }
    }
    changed(true);
    tokenRef=configured()||'';
    Flow.stopReading();const cfg=settings();
    modal('DeepSeek 对话',`<div id="chatBox41" class="${ref?'question41':''}">
      <div class="chbar41"><small>${esc(cfg.model)} · ${cfg.model==='deepseek-v4-pro'?'用量较高':'按用量计费'}</small><div class="chActions48">${btn('记录','Chat41.history()')}${btn('新对话','Chat41.clear()')}</div></div>
      <div id="thread41" tabindex="0" role="log" aria-label="对话记录"></div>
      ${configured()?'':`<label class="chkey41">仅此次输入 DeepSeek 密钥<input type="password" id="chatKey41" autocomplete="off" spellcheck="false" placeholder="也可在「我的 → AI 服务」配置"></label>`}
      <details class="scope48"><summary><span id="scope41"></span></summary>
        <small>对话与草稿仅保存在本机，30 天不用自动清除。发送前请去除个人信息。</small>
        ${messages.some(m=>m.role==='user'&&(m.scope||'')!==ref)?`<label><input type="checkbox" ${includePrevious?'checked':''} onchange="Chat41.include(this.checked)">也带上其他题目的最近对话</label>`:''}
      </details>
      ${[...drafts.keys()].some(k=>k!==ref)?`<details class="scope48"><summary>其他草稿</summary>${[...drafts].map(([k,v],i)=>k===ref?'':btn(esc(v.slice(0,45)),`Chat41.selectDraft(${i})`)).join('')}</details>`:''}
      <textarea id="ask41" maxlength="10000" rows="${draft.length>60?5:3}" placeholder="输入问题，或粘贴识别的文字…" aria-label="发送前可编辑的问题" oninput="Chat41.change(this)"></textarea>
      <div class="chbar41">${btn(icon('plus',15)+' 图片识字','Chat41.pick()','chpic41')}<input id="chPhoto41" type="file" accept="image/*" hidden onchange="Chat41.photo(this)">${btn('发送','Chat41.send()','chsend41')}</div>
      <small id="chInfo41" role="status"></small></div>`);
    $('ask41').value=draft;
    $('ask41').onkeydown=e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)&&!e.isComposing){e.preventDefault();send()}};
    thread();update(saveError||!db?'当前对话可能无法保存，离开前请复制重要内容。':'');
  }
  function thread(){
    const root=$('thread41');if(!root)return;
    root.innerHTML=messages.length?messages.map((m,i)=>`${i&&m.role==='user'&&m.scope!==messages[i-2].scope?'<div class="topic48">换一道题</div>':''}<div class="chmsg41 ${m.role}"><b>${m.role==='user'?'我':'DeepSeek'}</b><div>${esc(m.content)}</div>${m.role==='assistant'?btn('复制',`Chat41.copy(${i})`):''}</div>`).join(''):
      `<div class="chIntro41">${ref?icon('sparkle',26):'<span class="dm-thinking" aria-hidden="true">'+Dream43.portrait(true)+'</span>'}<strong>${ref?'从这道题开始':'想弄懂哪个知识点？'}</strong>${ref?'核对下方题干和选项，图片需单独识字。':'可在练习题号旁点「问 AI」带入当前题。'}<small>仅作学习参考，请核对教材。聊天内容不写入备份。</small>
        ${ref?`<div class="chModes41">${['先给提示','逐项辨析','易混点'].map((t,i)=>btn(t,'Chat41.prompt('+i+')')).join('')}</div>`:''}</div>`;
    root.scrollTop=root.scrollHeight;
  }
  async function copy(i){
    const text=messages[i]?.content;if(!text)return;
    try{await navigator.clipboard.writeText(text);toast('已复制')}catch{
      const range=document.createRange(),selection=getSelection();
      range.selectNodeContents($('thread41').children[i].querySelector('div'));selection.removeAllRanges();selection.addRange(range);
      toast(document.execCommand('copy')?'已复制':'已选中，可手动复制');
    }
  }
  function update(note=''){
    if(!$('chatBox41'))return;
    const count=context().length/2;
    $('scope41').textContent='发送至 api.deepseek.com · '+(count?'含最近 '+count+' 轮对话':'仅下方文字')+'，请去除个人信息';
    $('chInfo41').textContent=saveError?'未写入本机，离开前请复制重要内容。':note;
    for(const el of document.querySelectorAll('.chActions48 button,.scope48 input,.scope48 button'))el.disabled=!!active||reading;
    $('ask41').readOnly=!!active;
    const button=document.querySelector('#chatBox41 .chsend41');
    button.textContent=active?'停止':'发送';button.disabled=reading;
    document.querySelector('#chatBox41 .chpic41').disabled=reading||!!active;
  }
  function prompt(i){
    const text=['先给我一条解题提示，暂时不要公布答案。','按当前字母顺序，逐项解释正确或错误的依据。','请对比本题易混知识点，给出区分方法。'][i];
    const input=$('ask41');
    if(!text||!input||reading||active)return;
    draft=draft.replace(/(?:请讲讲这道题的判断依据和易混点。|先给我一条解题提示，暂时不要公布答案。|按当前字母顺序，逐项解释正确或错误的依据。|请对比本题易混知识点，给出区分方法。)$/,'').trimEnd()+'\n'+text;
    input.value=draft;changed();input.scrollTop=input.scrollHeight;
  }
  function change(input){draft=input.value;changed()}
  async function send(){
    if(active){active.abort();return}
    if(blocked()||reading||!$('ask41'))return;
    const text=draft=$('ask41').value.trim(),cfg=settings();
    if(!text||text.length>10000)return update('请输入 1 至 10000 个字符');
    if(!cfg.token)return update('请先填写 DeepSeek 密钥');
    if(tokenRef!==(configured()||''))return update('服务设置已改变，请新建对话');
    const here=epoch,box=$('chatBox41'),op=active=new AbortController();
    update('正在思考…');
    let note='';
    try{
      const content=await Model.send(cfg,text,op,'',true,context());
      if(op.signal.aborted||here!==epoch||box!==$('chatBox41'))return;
      messages.push({role:'user',content:text,scope:ref},{role:'assistant',content});
      draft=$('ask41').value='';$('ask41').rows=2;
      changed(true);thread();note='回复仅供学习，请核对原始资料。';
    }catch(e){note=op.signal.aborted?'已停止，草稿保留。':(e.message||'未收到回复')+'。草稿保留，可再次发送。'}
    finally{if(active===op){active=null;update(note)}}
  }
  function pick(){
    if(!Reading30.localOCR()&&!window.TextDetector&&!Local41.bundled())
      return update('此设备未提供本机识字。请用系统相册提取文字后粘贴，原图不会上传。');
    $('chPhoto41').click();
  }
  async function photo(input){
    const file=input.files?.[0];input.value='';
    if(!file||active||reading)return;
    if(!file.type.startsWith('image/')||file.size>20*1024*1024)return update('请选择 20 MB 内的照片');
    const here=epoch,url=URL.createObjectURL(file),img=new Image(),c=document.createElement('canvas');
    reading=true;update('正在本机识别，原图不会上传…');
    let note='识别完成。请校对数字、单位和否定词，确认后再发送。';
    try{
      img.src=url;await img.decode();
      const scale=Math.min(1,2200/Math.max(img.naturalWidth,img.naturalHeight));
      c.width=img.naturalWidth*scale;c.height=img.naturalHeight*scale;
      const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);
      if(epoch!==here)return;
      const local=Reading30.localOCR(),text=local?await local.postMessage(c.toDataURL('image/jpeg',.92).split(',')[1]):await Local41.read(c);
      if(epoch!==here||!input.isConnected)return;
      if(!text?.trim())throw Error();
      const combined=[draft,text.trim().replace(/([\u3400-\u9fff]) +(?=[\u3400-\u9fff])/g,'$1')].filter(Boolean).join('\n');
      if(combined.length>10000)return void(note='合并后文字超过 10000 字，请先裁剪图片。');
      $('ask41').value=draft=combined;changed();$('ask41').rows=5;
    }catch{note='本机未识别到有效文字，请裁剪后重试或粘贴。未上传图片。'}
    finally{URL.revokeObjectURL(url);c.width=0;if(epoch===here){reading=false;update(note)}}
  }
  function leave(){opening++;flush();Local41.cancel();epoch++;active?.abort();active=null;reading=false}
  function clear(){if(active||reading)return;reset();open()}
  return {boot,open,send,prompt,clear,change,pick,photo,leave,copy,reset,history,search,recall,remove,selectDraft,include(on){includePrevious=on;update()}};
})();
