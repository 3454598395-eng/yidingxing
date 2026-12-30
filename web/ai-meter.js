'use strict';
// Only numeric usage and a task label are persisted. Neither question text,
// endpoint, authorization, raw responses nor any paid key is in this ledger.
const AiMeter=(()=>{
 const storage='ydx-usage-30';
 const tasks={chat:'文字答疑',arrange:'题库整理',verify:'答案核对',explain:'解析优化',image:'图片与扫描',general:'其他请求'};
 const flash='deepseek-flash',pro='deepseek-v4-pro';
 const pref=()=>state.budget30||{};
 let cached=[],memory=[];
 const money=x=>x>0&&x<.00001?'< ¥0.00001':'¥'+x.toFixed(x>=1?3:5);
 const value=v=>Number.isFinite(+v)?Math.max(0,Math.min(1e6,+v)):0;
 function price(cfg){
   const actual=Provider.official(cfg.url);
   if(actual&&cfg.model===flash)return [2,8,.04];
   if(actual&&cfg.model===pro)return [9,27,.30];
   if(state.inPrice>0&&state.outPrice>0)return [state.inPrice,state.outPrice,state.inPrice];
   return null;
 }
 function estimate(cfg,input,output,hits=0){
   const prices=price(cfg);if(!prices)return null;
   const [a,b,c]=prices;
   return ((input-hits)*a+output*b+hits*c)/1e6;
 }
 const checkText=content=>Array.isArray(content)?content.map(x=>x.text||'').join('\n'):String(content);
 const hasImage=content=>Array.isArray(content)&&content.some(x=>x.type==='image_url');
 function concerns(content){
   const t=checkText(content),hits=[];
   for(const [name,re] of [
     ['密钥',/(?:sk-|api[_-]?key\s*[:：=])[\w-]{12,}/i],
     ['电话',/(?:^|\D)(?:\+?86[- ]?)?1[3-9]\d[- ]?\d{4}[- ]?\d{4}(?=\D|$)/],
     ['身份证号',/(?:^|\D)\d{6}(?:19|20)\d{9}[\dxX](?=\D|$)/],
     ['邮箱',/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i],
     ['姓名或就诊信息',/(?:患者姓名|姓名|床号|住院号|病历号|门诊号|家庭住址|身份证号|学号)\s*[:：=]?\s*[\u4e00-\u9fffA-Za-z0-9]{2,}/u]
   ])if(re.test(t))hits.push(name);
   return hits;
 }
 function model(cfg,task){
   const other=pref().models?.[task];
   return Provider.official(cfg.url)&&[flash,pro].includes(other)&&!(task==='image'&&other===pro)?{...cfg,model:other}:cfg;
 }
 async function modify(fn){
   if(!db){const v=fn(memory);cached=memory;return v}
   return new Promise((resolve,reject)=>{
     const tx=db.transaction('data','readwrite'),store=tx.objectStore('data'),req=store.get(storage);
     let result,problem,next;
     req.onsuccess=()=>{
       try{
         const today=C.day(),rows=(req.result||[]).filter(r=>r.day===today||r.day>=C.day(C.after(Date.now(),-364))||r.status==='held');
         result=fn(rows);next=rows;
         store.put(rows,storage);
       }catch(e){problem=e;tx.abort()}
     };
     tx.onabort=()=>reject(problem||Error('用量记录保存失败，已停止新的请求'));
     tx.oncomplete=()=>{cached=next;resolve(result)};
   });
 }
 async function load(){
   if(!db)return;
   const st=db.transaction('data').objectStore('data'),r=st.get(storage);
   await new Promise(resolve=>{r.onsuccess=()=>{cached=r.result||[];resolve()};r.onerror=resolve});
 }
 function sum(rows,field){return rows.reduce((a,r)=>a+(Number(r[field])||0),0)}
 function policy(task,cfg,body){
   const custom=!Provider.official(cfg.url),p=pref(),cap=+p.day||+p.run;
   if(cap&&!price(cfg))throw Error('预算已开启。请先填写自定义接口的输入和输出单价');
   const image=hasImage(body.messages.at(-1)?.content);
   const input=body.messages.reduce((n,m)=>n+new TextEncoder().encode(checkText(m.content)).length+128,512);
   const imgCount=image?body.messages.at(-1).content.filter(x=>x.type==='image_url').length:0;
   const per=task==='verify'?1100:task==='explain'?1700:1250;
   const isPro=cfg.model===pro;
   const normal=cfg.count30?Math.max(1800,cfg.count30*per):4608;
   const max=Math.min(body.max_tokens||32768,cfg.limit30||Math.max(isPro?8000:0,normal*(isPro?2:1)));
   if(!custom||cap)body.max_tokens=max;
   // UTF-8 byte count plus prompt overhead is a deliberately conservative
   // planning allowance. Image token counts vary by provider and resolution.
   const hold=estimate(cfg,input+imgCount*8192,max);
   return {hold,task,image};
 }
 function freshRun(){return {id:C.id(),used:0}}
 const runs=new WeakMap();
 async function reserve(cfg,body,op){
   const t=cfg.task30||(hasImage(body.messages.at(-1)?.content)?'image':'general');
   const policyInfo=policy(t,cfg,body),{hold}=policyInfo;
   const id=C.id(),day=C.day();
   let run=cfg.run30||runs.get(op);if(!run){run=freshRun();runs.set(op,run)}
   return modify(rows=>{
     const used=sum(rows.filter(r=>r.day===day),'debit'),session=sum(rows.filter(r=>r.run===run.id),'debit');
     const d=value(pref().day),cap=value(pref().run);
     if(d&&used+hold>d)throw Error('已达每日预算或剩余额度不足，未发送本批。请查看用量或缩小批次');
     if(cap&&session+hold>cap)throw Error('本轮预算不足，未发送本批。可减小每批题数或调整预算');
     const held={id,run:run.id,day,time:Date.now(),task:t,official:Provider.official(cfg.url),model:cfg.model.slice(0,100),status:'held',debit:hold};
     rows.push(held);return held;
   });
 }
 async function finish(ticket,usage,cfg,status){
   if(!ticket)return;
   await modify(rows=>{
     const item=rows.find(r=>r.id===ticket.id);if(!item)return;
     const good=v=>Number.isSafeInteger(v)&&v>=0&&v<1e10;
     const input=usage?.prompt_tokens??usage?.input_tokens,output=usage?.completion_tokens??usage?.output_tokens;
     item.status=status;
     if(good(input)&&good(output)){
       const miss=usage.prompt_cache_miss_tokens;
       const hits=usage.prompt_cache_hit_tokens??usage.prompt_tokens_details?.cached_tokens??(good(miss)?input-miss:null);
       item.unknownCache=!good(hits)||hits>input;
       item.input=input;item.output=output;item.hits=good(hits)&&hits<=input?hits:0;
       item.cost=estimate(cfg,input,output,item.hits);
       if(item.cost!=null&&item.official&&[flash,pro].includes(cfg.model)){
         // Beijing time at dispatch. Holidays can only lower this estimate.
         const peak=busyTime(item.time);
         item.rate=peak?'peak':'off';
         if(!peak)item.cost/=2;
       }
       item.debit=item.cost;
     }else if(status==='rejected')item.debit=0;
     // Interrupted requests can still be billable. Retain their reservation
     // for this day's local cap and show a separate unknown-usage label.
   });
 }
 async function guard(cfg,content){
   const flags=concerns(content);
   if(flags.includes('密钥'))throw Error('内容可能含有密钥，已停止发送，请移除后再试');
   if(flags.length&&!confirm('输入中可能包含'+flags.join('、')+'。请先去除身份信息。已核实并仍要发送本批？'))throw Error('已取消发送，本批未上传');
 }
 function costLine(configs,inChars,n,style='standard'){
   const tokenIn=Math.ceil(.85*inChars),tokenOut=n*({quick:200,standard:450,detail:720,options:750,compare:490,memory:310}[style]||450);
   const est=configs.map(cfg=>estimate(cfg,tokenIn,tokenOut));
   return est.some(x=>x==null)?'未设单价，服务可能收费':'预估 '+money(est.reduce((a,v)=>a+v,0))+' · 每模型约 '+(tokenIn+tokenOut).toLocaleString()+' token';
 }
 function label(cfg,info){
   const high=cfg.model===pro||/图|轮对话|变式|独立|多份|全文|多页/.test(info);
   return high?'用量可能较高。':'';
 }
 function panel(){
   const f=pref();
   return `<details class="am-settings"><summary>模型分工与预算</summary>
    <small>默认沿用所选模型。分工只用于 DeepSeek 官方地址。图片使用支持图片的模型，Pro 和双模型请求消耗较高。</small>
    <div class="fields">${Object.entries(tasks).filter(([k])=>k!=='general').map(([k,n])=>`<label>${n}<select id="am-${k}"><option value="">沿用</option>${(k==='image'?[flash]:[flash,pro]).map(v=>`<option value="${v}" ${f.models?.[k]===v?'selected':''}>${v===pro?'Pro · 高用量':'Flash'}</option>`).join('')}</select></label>`).join('')}</div>
    <div class="fields">${[['day','每日上限'],['run','每轮上限']].map(([k,n])=>`<label>${n}（元）<input id="am-${k}" type="number" step="0.01" min="0" inputmode="decimal" value="${value(f[k])}"></label>`).join('')}</div>
    <small>0 为不设上限。本机按最大输出和保守输入预留费用，剩余不足时阻止下一次请求。每轮指一次请求或一组批次，重试与续做沿用原队列额度。仅管理本机用量，平台实际扣费可能不同。</small></details>`;
 }
 function configure(){
   if(!$('am-day'))return;
   state.budget30={models:Object.fromEntries(Object.keys(tasks).map(k=>[k,$('am-'+k)?.value||''])),day:value($('am-day').value),run:value($('am-run').value)};
 }
 function compact(rows=cached.filter(r=>r.day===C.day())){
   return '今日 '+rows.length+' 次生成请求 · '+(sum(rows,'input')+sum(rows,'output')).toLocaleString()+' 已回传 token';
 }

 function busyTime(at){
   const bj=new Date(at+28800000),w=bj.getUTCDay(),h=bj.getUTCHours();
   return w>=1&&w<=5&&((h>=9&&h<12)||(h>=14&&h<18));
 }
 const periodNames={day:'日',week:'周',month:'月',year:'近一年'};
 function range(type,offset=0){
   const d=new Date();d.setHours(0,0,0,0);
   if(type==='week')d.setDate(d.getDate()-(d.getDay()+6)%7+7*offset);
   else if(type==='month'){d.setDate(1);d.setMonth(d.getMonth()+offset)}
   else d.setDate(d.getDate()+(type==='year'?-364:offset));
   const start=C.day(d);
   if(type==='month'){d.setMonth(d.getMonth()+1);d.setDate(0)}
   else d.setDate(d.getDate()+(type==='week'?6:type==='year'?364:0));
   return [start,C.day(d)];
 }
 function selection(type,offset=0){
   const [start,end]=range(type,offset),rows=cached.filter(r=>r.day>=start&&r.day<=end);
   return stats(rows);
 }
 function stats(rows){
   const known=rows.filter(x=>x.input!=null),priced=known.filter(x=>x.cost!=null);
   const unknown=rows.filter(x=>x.input==null&&x.status!=='rejected');
   const cost=sum(priced,'cost'),partial=priced.length<known.length||unknown.length>0;
   const input=sum(known,'input'),output=sum(known,'output');
   return {input,output,total:(input+output).toLocaleString('zh-CN'),known,priced,unknown,rows,
     amount:priced.length?money(cost)+(partial?' *':''):partial?'待核实':'¥0.00'};
 }
 let shown=[],mode='day',skip=0,limit=40;
 function detail(i){
   const x=shown[i];if(!x)return;
   const amounts=x.input!=null?'输入 '+x.input+' token，'+(x.unknownCache?'缓存命中未返回':'其中缓存命中 '+x.hits)+'。输出 '+x.output+' token。':'未收到用量数据。';
   const rate=x.rate==='peak'?'高峰参考价':x.rate==='off'?'空闲参考价':x.official===false?'自设单价':'记录时参考价';
   const bill=x.cost!=null?'按'+rate+'估算 '+money(x.cost):x.status==='rejected'?'服务拒绝请求。':x.debit?'本机预留 '+money(x.debit)+'，请核对服务商账单。':'没有足够的计价数据。';
   modal('本次请求',Space.info((tasks[x.task]||'生成')+' · '+x.model)+Space.info(new Date(x.time).toLocaleString('zh-CN'))+
     Space.info(amounts)+Space.info(bill)+Space.info('用量记录不保存题目、回复与密钥。')+wide('返回用量记录','AiMeter.report(undefined,undefined,true)'));
 }
 function entry(){
   return `<div class="wallet48"><div id="balance48" aria-live="polite"></div>
     <div class="useHead48"><strong>本机用量</strong>${btn('费用明细 '+icon('next',14),'AiMeter.report()')}</div>
     <div id="usage48">${numbers()}</div>
     <small>按服务回传的 token 估算，含本机各模型。${pref().day?'今日预算 '+money(pref().day):'实际扣费以平台为准。'}</small></div>`;
 }
 function numbers(){
   return ['day','week','month'].map((k,i)=>{
     const v=selection(k);
     return `<button type="button" onclick="AiMeter.report('${k}')"><span>${['今日','本周','本月'][i]} · token</span><b>${v.total}</b><span>${esc(v.amount)}</span></button>`;
   }).join('');
 }
 let walletOp;
 function stop(){walletOp?.abort();walletOp=null}
 function wallet(body,disabled=false){
   const el=$('balance48');if(!el)return;
   el.innerHTML=`<div class="useHead48"><strong>DeepSeek 余额</strong><button class="link" ${disabled?'disabled':''} onclick="AiMeter.refresh(true)">${disabled?'查询中…':'刷新余额'}</button></div>${body}`;
 }
 async function refresh(explicit=false){
   stop();
   const el=$('balance48');
   if(!el||page!=='AI 服务')return;
   const preset=$('presetTab')?.getAttribute('aria-pressed')==='true';
   el.hidden=!preset;if(!preset)return;
   const fresh=$('token').value.trim();
   if(fresh&&!explicit){wallet('<small>密钥更改后可点刷新查询。</small>');return}
   const secret=fresh||(Provider.official(state.url)?key:'');
   if(!secret){wallet('<small>填入密钥后可查询账号余额。只向 DeepSeek 官方发送查询，不附带题库。</small>');return}
   if(/[\s\x00-\x1f]/.test(secret)){wallet('<small>请检查密钥中是否包含空格或换行。</small>');return}
   const op=walletOp=new AbortController(),timer=setTimeout(()=>op.abort('timeout'),12000);
   wallet('',true);
   const current=()=>walletOp===op&&el.isConnected&&page==='AI 服务'&&(fresh||key===secret);
   try{
     const r=await Service.request('https://api.deepseek.com/user/balance',{method:'GET',redirect:'error',credentials:'omit',cache:'no-store',signal:op.signal,headers:{Authorization:'Bearer '+secret}});
     if(!current())return;
     if(!r.ok){wallet('<small>'+esc(Provider.error(r.status))+'</small>');return}
     const data=await r.json();
     if(!current())return;
     const rows=Array.isArray(data?.balance_infos)?data.balance_infos.filter(x=>x&&['CNY','USD'].includes(x.currency)&&valid(x.total_balance)):[];
     function valid(v){return typeof v==='string'&&/^-?\d{1,14}(\.\d{1,10})?$/.test(v)}
     if(!rows.length)throw Error();
     wallet(rows.map(x=>`<div class="balanceValue48"><b>${x.currency==='CNY'?'¥':'US$'}${esc(x.total_balance)}</b><span>${valid(x.topped_up_balance)?'充值 '+esc(x.topped_up_balance):''} ${valid(x.granted_balance)?' · 赠金 '+esc(x.granted_balance):''}</span></div>`).join('')+(data.is_available===false?'<small>账户当前不可用，请核对平台余额。</small>':''));
   }catch{
     if(current())wallet('<small>'+(op.signal.aborted?'查询超时，请重试。':'未能读取余额，请检查网络或用安装版重试。')+'</small>');
   }finally{clearTimeout(timer);if(walletOp===op)walletOp=null}
 }
 function mount(){
   const el=$('usage48');if(!el)return;
   load().then(()=>{if(el.isConnected)el.innerHTML=numbers()});
   refresh();
 }
 function invalidate(){
   stop();const el=$('balance48');
   if(el){el.hidden=$('presetTab')?.getAttribute('aria-pressed')!=='true';wallet('<small>保存后再次打开会自动查询，也可手动刷新。</small>')}
 }
 async function report(type,offset,keep=false){
   if(type!==undefined)mode=type===true?'year':Object.hasOwn(periodNames,type)?type:'day';
   else if(!keep)mode='day';
   if(!keep){skip=offset||0;limit=40}
   await load();
   const v=selection(mode,skip),[start,end]=range(mode,skip);
   const title=mode==='month'?start.slice(0,7):start===end?start:start+' 至 '+end;
   shown=v.rows.slice().sort((a,b)=>b.time-a.time);
   const notes=[v.unknown.length?v.unknown.length+' 次未返回用量，暂计预留 '+money(sum(v.unknown,'debit'))+'。':'',
     v.known.length>v.priced.length?(v.known.length-v.priced.length)+' 次缺少单价。':''].join('');
   modal('模型用量与预算',`<div class="cost48"><div class="seg41">${Object.entries(periodNames).map(([k,n])=>`<button aria-pressed="${k===mode}" onclick="AiMeter.report('${k}')">${n}</button>`).join('')}</div>
     <div class="useHead48">${mode==='year'||start<=C.day(C.after(Date.now(),-364))?'<i></i>':round('back',`AiMeter.report('${mode}',${skip-1})`,'上一'+periodNames[mode])}<b>${title}</b>${skip<0?round('next',`AiMeter.report('${mode}',${skip+1})`,'下一'+periodNames[mode]):'<i></i>'}</div>
     <h2>${v.total} token</h2><p>估算 ${esc(v.amount)}　·　${v.known.length} 次返回用量</p>
     <div class="am-grid"><div><b>${v.input.toLocaleString()}</b>输入 token</div><div><b>${v.output.toLocaleString()}</b>输出 token</div></div>
     <small>${notes?'* '+notes+'费用仅含可估算部分。':''}仅统计本机最近 365 天的生成请求，按设备日期汇总。今日预算 ${pref().day?money(pref().day):'未设上限'}，单轮 ${pref().run?money(pref().run):'未设上限'}。</small>
     <details><summary>估算方法</summary><small>每百万 token，高峰期 Flash 缓存命中、未命中、输出分别为 0.04、2、8 元，Pro 分别为 0.30、9、27 元。按请求发起时的北京时间，周一至周五 9–12 点、14–18 点按高峰计，其余时段减半。未扣除法定节假日折扣，未返回命中量时按未命中估算，旧记录沿用当时的估价。预算按高峰价预留，其他接口使用自设单价。最终以服务商账单为准。</small></details>
     <h3>请求明细 · ${shown.length} 次</h3><div id="requests48"></div></div>`);
   showRows();
 }
 function showRows(more=false){
   if(more)limit+=40;
   const list=$('requests48');if(!list)return;
   list.innerHTML=Space.list(...shown.slice(0,limit).map((r,i)=>Space.row(r.model+' · '+(tasks[r.task]||'生成'),new Date(r.time).toLocaleString('zh-CN')+' · '+(r.input!=null?(r.input+r.output)+' token':'用量未知')+' · '+(r.cost!=null?money(r.cost):r.status==='rejected'?'服务拒绝':'待核实'),'AiMeter.detail('+i+')','chart')))+(shown.length>limit?wide('查看更多','AiMeter.showRows(true)'):'');
 }
 return {price,estimate,model,concerns,guard,reserve,finish,policy,load,report,detail,panel,configure,compact,label,costLine,freshRun,entry,mount,refresh,stop,invalidate,showRows};
})();
