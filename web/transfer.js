'use strict';
// Validate every remote backup through the same whitelist as on-disk backups.
const Transfer=(()=>{
  const cap=128*1024*1024;
  let profile=null,peer=null,slot=null,transfer=null,receiving,bytes,expire,uploading=false;
  const say=s=>{const line=$('syncStatus');if(line)line.textContent=s;else toast(s)};
  const status='<div class="sync-status" id="syncStatus" role="status"></div>';
  const actions=(a,b)=>`<div class="row">${a}${b}</div>`;
  function dav(){
    modal('WebDAV 备份',`<small>使用你自己的 HTTPS 文件地址。上传会更新该文件，建议单独建立医定行专用目录。文档包含题目、图片、笔记与学习记录。</small>
      <label>完整文件地址<input id="davURL" type="url" autocomplete="off" placeholder="https://…/ydx.json" value="${esc(profile?.url||'')}"></label>
      <label>账号<input id="davUser" autocomplete="off" value="${esc(profile?.user||'')}"></label>
      <label>应用密码<input id="davPassword" type="password" autocomplete="off" placeholder="${profile?'地址和账号不变时，可留空沿用':'仅本次打开有效'}"></label>
      ${actions(btn('读取备份','Transfer.remote(false)','soft'),big('立即上传','Transfer.remote(true)'))}
      ${status}
      <hr><h3>自动备份</h3>
      <select id="davInterval" aria-label="自动备份频率">${[[0,'关闭'],[1,'每天'],[7,'每周']].map(([v,t])=>`<option value="${v}" ${v===(profile?.days||0)?'selected':''}>${t}</option>`).join('')}</select>
      <p><small>仅本次打开且在前台时按间隔检查，不在后台唤醒。关闭应用后需重新配置。网页端需服务允许跨域 GET 和 PUT。</small></p>
      ${btn('保存本次设置','Transfer.schedule()','soft')}`);
  }
  function readProfile(){
    const u=new URL($('davURL').value.trim()),user=$('davUser').value.trim(),secret=$('davPassword').value;
    if(u.protocol!=='https:'||u.username||u.password||u.hash||u.search||!u.pathname.endsWith('.json')||!user||user.includes(':'))throw Error('请填写 HTTPS 的 .json 文件地址与账号，不要在地址中放密码');
    if(!secret&&profile?.url===u.href&&profile.user===user)return profile;
    if(!secret)throw Error('请填写应用密码');
    const token=btoa(Array.from(new TextEncoder().encode(user+':'+secret),x=>String.fromCharCode(x)).join(''));
    return {url:u.href,user,token,days:0,last:0};
  }
  async function requestDav(p,send,data){
    const op=new AbortController(),timeout=setTimeout(()=>op.abort(),90000);
    try{
      const headers={Authorization:'Basic '+p.token};
      if(send)headers['Content-Type']='application/json';
      const res=await Service.request(p.url,{method:send?'PUT':'GET',redirect:'error',credentials:'omit',cache:'no-store',headers,body:send?data:undefined,signal:op.signal});
      if(!res.ok)throw Error('WebDAV 返回 '+res.status+'，请核对目录与权限');
      if(send)return;
      YdxBackup.size(Number(res.headers.get('content-length')||0));
      if(!res.body?.getReader)return res.text();
      const reader=res.body.getReader(),utf=new TextDecoder(),parts=[];let length=0;
      while(true){
        const next=await reader.read();if(next.done)break;
        length+=next.value.length;
        if(length>cap){await reader.cancel();throw Error('备份文件过大')}
        parts.push(utf.decode(next.value,{stream:true}));
      }
      return parts.join('')+utf.decode();
    }finally{clearTimeout(timeout)}
  }
  function schedule(){
    const days=+$('davInterval').value;
    if(!days){profile=null;say('已关闭自动备份，连接信息已清除');$('davPassword').value='';return}
    try{
      const p=readProfile();
      if(!confirm(`本次打开期间，允许每 ${days} 天向 ${p.url} 自动上传全部学习数据并更新同名文件？首次检查在前台进行。`))return;
      p.days=days;profile=p;$('davPassword').value='';say('已开启，首次备份将在前台检查时上传。');
    }catch(e){say(e.message)}
  }
  async function remote(send,automatic=false){
    if(uploading)return;
    const host=$('davURL');
    try{
      const p=automatic?profile:readProfile(),payload=send?backupText():null;
      if(!automatic&&!confirm((send?'将全部题库、笔记、批注与记录上传并覆盖同名文件':'使用本次账号读取备份，预览后再决定是否合并')+'\n'+p.url+'，确认继续？'))return;
      uploading=true;if(!automatic)say(send?'正在备份…':'正在读取…');
      const text=await requestDav(p,send,payload);
      if(send)p.last=Date.now();
      if(!automatic&&host!==$('davURL'))return;
      if(!automatic){profile=p;$('davPassword').value=''}
      if(!send)return preview(text);
      say('备份完成 · '+new Date().toLocaleTimeString());
    }catch(e){
      if(automatic&&profile)profile.days=0;
      say((automatic?'自动备份已暂停。':'')+(e instanceof TypeError?'请检查地址、网络和跨域权限':e.message));
    }finally{uploading=false}
  }
  function tick(){
    if(profile?.days&&state.banks.length&&document.visibilityState==='visible'&&page!=='练习'&&Date.now()-profile.last>=profile.days*86400000)remote(true,true);
  }
  setInterval(tick,60000);document.addEventListener('visibilitychange',tick);

  // One direction per transfer. Preserve local edits; exact repeat imports stay idempotent.
  function combine(local,incoming){
    const banks=local.banks.map(x=>({...x,rows:x.rows.map(q=>({...q}))})),map=new Map();
    let added=0,updated=0,conflicts=0,events=0;
    const append=(list,newText)=>!newText||list?.includes(newText)?list:[list,newText].filter(Boolean).join('\n\n');
    for(const bank of incoming.banks){
      const matches=banks.filter(x=>x.name===bank.name);
      let dest=matches.length===1?matches[0]:null;
      if(Number.isInteger(incoming.target)&&banks[incoming.target]?.name===bank.name)dest=banks[incoming.target];
      if(!dest&&matches.length>1)throw Error('本机有多份同名题库「'+bank.name+'」，请先重命名或选择追加恢复。');
      if(!dest){dest={...bank,rows:[]};banks.push(dest)}
      if(dest!==bank){
        dest.smart=[...new Set([...(dest.smart||[]),...(bank.smart||[])])].slice(0,60);
        const docs=new Map((dest.docs||[]).map(x=>[x.id,x]));
        for(const x of bank.docs||[])if(!docs.has(x.id)||docs.get(x.id).at<x.at)docs.set(x.id,x);
        if(docs.size)dest.docs=[...docs.values()];
      }
      const lookup=new Map(dest.rows.map(q=>[C.fingerprint(q),q]));
      if(lookup.size!==dest.rows.length)throw Error('题库内有相同题目，无法唯一匹配，请追加恢复。');
      for(const q of bank.rows){
        const signature=C.fingerprint(q);let dst=lookup.get(signature);
        if(!dst){dest.rows.push(q);lookup.set(signature,q);added++;map.set(q.id,q.id);continue}
        map.set(q.id,dst.id);const before=JSON.stringify(dst);
        const conflict=(dst.ans&&q.ans&&q.ans!==dst.ans)||q.problem||dst.problem;
        if(conflict){
          conflicts++;dst.flagReview=true;
          const memo='同步待核对 · '+(q.problem||'另一份答案 '+(q.ans||'缺失'))+'\n'+q.exp;
          dst.note=append(dst.note,memo);
        }else if(!q.flagReview&&!(q.source==='AI 整理原文'&&!q.verified)){
          dst.ans ||=q.ans;dst.exp ||=q.exp;
        }
        if(q.note)dst.note=append(dst.note,q.note);
        if(q.star&&!dst.star){dst.star=true;if(q.starAt48)dst.starAt48=q.starAt48}
        dst.origin||=q.origin;
        for(const k of ['highlights','keywords','links'])if(q[k])dst[k]=[...new Set([...(dst[k]||[]),...q[k]])].slice(0,k==='links'?10000:60);
        if(q.ink){
          const hash=new Set((dst.ink||[]).map(v=>JSON.stringify(v)));
          const all=[...dst.ink||[],...q.ink.filter(v=>!hash.has(JSON.stringify(v)))];
          dst.ink=Ink.validate(all);
        }
        if((q.r?.last||0)>(dst.r?.last||0)){dst.r={...q.r};dst.mastered=!!q.mastered;if(q.belief!=null)dst.belief=q.belief}
        if(!dst.topic&&q.topic)dst.topic=q.topic;
        if(before!==JSON.stringify(dst))updated++;
      }
      const cards=new Map((dest.flash||[]).map(x=>[x.id,x]));
      for(const x of bank.flash||[])if(!cards.has(x.id)||cards.get(x.id).at<x.at)cards.set(x.id,{...x,qid:map.get(x.qid)});
      if(cards.size)dest.flash=[...cards.values()];
    }
    const log=local.log.slice(),counts=new Map(),tag=v=>JSON.stringify([v.id,v.day,v.ok,v.at||0]);
    for(const v of log)counts.set(tag(v),(counts.get(tag(v))||0)+1);
    for(const item of incoming.log){
      const v={...item,id:map.get(item.id)};if(!v.id)continue;
      const k=tag(v),n=counts.get(k)||0;
      if(n)counts.set(k,n-1);else{log.push(v);events++}
    }
    return {banks,log,added,updated,conflicts,events};
  }
  function preview(text){
    try{return showPreview(text)}catch(e){toast(e.message)}
  }
  function showPreview(text){
    const received=typeof text==='string'?YdxBackup.parse(text):text,proposed=combine(state,received);
    transfer={received};
    modal('核对同步内容',`${received.notice?'<p>'+esc(received.notice)+'</p>':''}<div class="metrics">${metric(proposed.added,'新增题目')+metric(proposed.updated,'更新题目')+metric(proposed.events,'新增记录')}</div>
      <p>同名题库按题干、题型、原选项和题图匹配。保留本机答案，有冲突时写入笔记并标记待核对。本次冲突 ${proposed.conflicts} 题。</p>
      <small>会合并收藏、笔记和手写批注，复习进度取较新的记录。建议操作前先导出备份。</small>
      ${big('确认合并到本机','Transfer.apply()')}${btn('取消','dismiss()','soft')}`);
  }
  async function apply(){
    if(Lab.running())return toast("请先暂停整理任务");
    if(!transfer||!db)return toast('本机存储不可用');
    const active=transfer;
    if(active.applying)return;
    active.applying=true;
    const old=state;
    try{
      const {banks,log}=combine(state,transfer.received);
      Vault40.snapshot("合并前");
      state={...state,banks,log};const tx=save();
      if(!tx)throw Error();
      await new Promise((ok,fail)=>{tx.oncomplete=ok;tx.onabort=fail});
      if(Number.isInteger(active.received.target)){pending=null;importText=null}
      transfer=null;render('题库');toast('同步已合并');
    }catch{active.applying=false;state=old;toast('合并失败，已保留原题库')}
  }
  function close(){
    clearTimeout(expire);if(peer){peer.onconnectionstatechange=null;peer.close()}
    peer=null;slot=null;receiving=null;bytes=0;
  }
  function pair(){
    close();
    modal('局域网同步',`<p>在同一 Wi-Fi 下连接自己的两台设备。使用本地数据通道，无需云盘。一次单向合并，反向同步时交换角色。</p>
      <small>双方需支持 WebRTC，在两台设备间私下复制连接信息。仅接受自己另一台设备生成的内容。连接不通时可导出 JSON 备份。</small>
      ${big('发送本机题库','Transfer.connect(true)')}${btn('接收并核对','Transfer.connect(false)','soft')}${status}`);
  }
  function bind(dc,send){
    slot=dc;dc.binaryType='arraybuffer';dc.bufferedAmountLowThreshold=65536;
    dc.onopen=()=>{if(slot!==dc)return;say(send?'已连接，请确认发送范围。':'已连接，等待对方发送…');if(send&&$('sendSlot'))$('sendSlot').hidden=false};
    dc.onmessage=e=>{
      if(slot!==dc)return;
      try{
        if(send){if(e.data==='ready')say('对方已收到并可预览，等待对方确认合并。');return}
        if(e.data==='end'){
          if(!receiving||bytes===0)throw Error('没有收到数据');

          const payload=new Blob(receiving);receiving=null;
          payload.text().then(raw=>{if(slot!==dc)return;dc.send('ready');preview(raw);setTimeout(()=>{if(dc===slot)close()},1500)}).catch(e=>say('无法读取备份。'+e.message));
          return;
        }
        if(!(e.data instanceof ArrayBuffer)||(bytes+=e.data.byteLength)>cap)throw Error('传输超限或格式异常');
        (receiving??=[]).push(e.data);say('已接收 '+(bytes/1024/1024).toFixed(2)+' MB');
      }catch(e){say(e.message);close()}
    };
  }
  async function connect(send){
    if(!window.RTCPeerConnection)return say('当前系统未开放 WebRTC，请用备份文件或 WebDAV。');
    if(send&&!state.banks.length)return say('没有可发送的题库');
    close();
    modal(send?'发送端':'接收端',`<small>${send?'把邀请发给另一台设备，再粘贴对方的回应。':'粘贴另一台设备的邀请，生成回应并传回。'}保持本页开启，10 分钟后断开。</small>
      <label>${send?'本机邀请':'本机回应'}</label><textarea id="task" readonly rows=2></textarea>${btn('复制连接信息',"copyText($('task').value)")}
      <label>${send?'对方回应':'对方邀请'}</label><textarea id="peerInput" rows=2 autocomplete="off" spellcheck="false"></textarea>
      ${btn(send?'连接':'生成回应','Transfer.link('+send+')','soft')}${status}
      <div id="sendSlot" hidden><select id="sendWhich" aria-label="发送范围"><option value="-1">全部题库</option>${state.banks.map((x,i)=>`<option value="${i}">${esc(x.name)}</option>`).join('')}</select>${big('确认并发送','Transfer.transmit()')}</div>`);
    try{
      const pc=peer=new RTCPeerConnection({iceServers:[]});
      expire=setTimeout(()=>{if(pc===peer){close();say('本次连接已到期')}},600000);
      pc.onconnectionstatechange=()=>{if(peer===pc&&pc.connectionState==='failed')say('连接未成功，请检查是否同一 Wi-Fi。')};
      if(send){bind(pc.createDataChannel('ydx'),true);await describe(pc,await pc.createOffer())}
      else pc.ondatachannel=e=>{if(peer===pc&&!slot&&e.channel.label==='ydx')bind(e.channel,false)};
    }catch(e){say('无法建立本机连接，请改用文件同步。')}
  }
  async function describe(pc,desc){
    await pc.setLocalDescription(desc);
    if(pc.iceGatheringState!=='complete')await new Promise(done=>{
      pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')done()};setTimeout(done,4500);
    });
    if(pc!==peer||!$('task'))return;
    const sdp=pc.localDescription.sdp;
    if(!/a=candidate:.* typ host/.test(sdp))return say('未取得局域网地址，请检查本机网络权限。');
    $('task').value=JSON.stringify({type:desc.type,sdp});say('已生成，请传给另一台设备。');
  }
  async function link(send){
    try{
      const raw=$('peerInput').value.trim();if(raw.length>32000)throw Error();
      const desc=JSON.parse(raw),pc=peer;
      if(!pc||desc.type!==(send?'answer':'offer')||typeof desc.sdp!=='string'||!/m=application /.test(desc.sdp)||/m=(audio|video) /.test(desc.sdp))throw Error();
      if(!desc.sdp.split(/\r?\n/).filter(s=>s.startsWith('a=candidate:')).every(s=>s.includes(' typ host')))throw Error();
      await pc.setRemoteDescription({type:desc.type,sdp:desc.sdp});
      if(!send)await describe(pc,await pc.createAnswer());
    }catch{say('请检查角色及对方发来的完整连接信息。')}
  }
  async function transmit(){
    const dc=slot,which=+$('sendWhich').value;
    if(!dc||dc.readyState!=='open')return say('连接已关闭');
    if(!confirm('向已连接的设备发送'+(which<0?'全部题库':state.banks[which].name)+'及相关题图、笔记与记录？'))return;
    $('sendSlot').hidden=true;
    try{
      const data=new TextEncoder().encode(YdxBackup.serialize(which<0?undefined:which));
      for(let i=0;i<data.length;i+=12288){
        while(dc.bufferedAmount>262144&&dc===slot&&dc.readyState==='open')await new Promise(r=>setTimeout(r,30));
        if(dc!==slot||dc.readyState!=='open')throw Error();
        dc.send(data.slice(i,i+12288));
      }
      dc.send('end');say('发送完毕，等待接收确认。');
    }catch{say('传输中断，请重连或改用文件备份。')}
  }
  return {dav,pair,remote,schedule,connect,link,transmit,apply,combine,preview,close,requestDav,leave(){if($('peerInput'))close();transfer=null}};
})();

