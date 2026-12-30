'use strict';
const Clinic=(()=>{
  const {list,row,info,chips,tag,field}=Space;
  let issues=[],pairs=[],target,proposals,operation,staged,offset=0,batch=[],candidates=[];
  const category=q=>q.topic||q.section||'';
  function flags(q){
    const a=[];
    if(C.invalid(q)||q.problem||q.flagReview)a.push(q.problem||C.invalid(q)||'待核对');
    if(!q.ans)a.push('缺少答案');
    if(q.opts.length&&new Set(q.opts.map(t=>t.trim())).size!==q.opts.length)a.push('存在相同选项');
    if(!q.exp)a.push('缺少解析');
    else {
      if(q.exp.trim().length<12||q.exp.trim()===q.stem.trim())a.push('解析依据可能不足');
      const m=q.exp.match(/(?:正确答案|故选|应选|答案)[为是选：:\s]*([A-Z]{1,6})(?![a-zA-Z])/i);
      if(m&&q.ans&&q.opts.length&&m[1].toUpperCase()!==q.ans)a.push('解析中的答案疑似冲突');
      if(/待核对|无法判断|缺图|图像不可辨|可能有误/.test(q.exp))a.push('解析含不确定表述');
    }
    a.push(...Quality.flags(q).filter(x=>!a.includes(x)));
    if(q.images.length)a.push('图片题建议人工核图');
    if(q.audit?.issue)a.push(q.audit.issue);
    return a;
  }
  const normal=s=>s.normalize('NFKC').toLowerCase().replace(/下列|以下|哪(?:一)?(?:个|种|项)|最有可能|最可能|请问|关于|的是|应当|首先考虑|首选考虑/g,'').replace(/高血压病/g,'高血压').replace(/心肌梗死|心肌梗塞/g,'心梗').replace(/青霉素|盘尼西林/g,'青霉素').replace(/呼吸困难|气促/g,'呼吸困难').replace(/[\s\p{P}]/gu,'').slice(0,1600);
  function grams(s){
    const g=new Set();for(let i=0;i<s.length-1;i++)g.add(s.slice(i,i+2));return g;
  }
  function dice(a,b){if(!a.size||!b.size)return 0;let n=0;for(const v of a)if(b.has(v))n++;return 2*n/(a.size+b.size)}
  function near(rows){
    // Bounded inverted index. A pair is only a candidate, never an automatic deletion.
    const seen=new Map(),history=[],out=[];
    for(let i=0;i<rows.length&&out.length<500;i++){
      const q=rows[i],s=normal(q.stem),a=grams(s),o=grams(normal(q.opts.slice().sort().join(' '))),tokens=[...a].slice(-96);
      const counts=new Map();
      for(const k of tokens){
        const bucket=seen.get(k)||[];
        for(const j of bucket)counts.set(j,(counts.get(j)||0)+1);
        if(bucket.length===18)bucket.shift();bucket.push(i);seen.set(k,bucket);
      }
      for(const [j,hits] of [...counts].sort((a,b)=>b[1]-a[1]).slice(0,6)){
        const t=history[j];if(!t||rows[j].kind!==q.kind||q.material&&q.material===rows[j].material&&q.stem!==rows[j].stem)continue;
        const d=s===t.s?1:dice(a,t.a),p=dice(o,t.o);
        if(d>=.76||d>=.48&&p>=.68||p>.96&&d>.25)out.push({i:j,j:i,why:`文字相似度 ${Math.round(d*100)}% · 选项 ${Math.round(p*100)}%`});
      }
      history.push({s,a,o});if(i>2500)history[i-2501]=null;
    }
    return out;
  }
  async function open(){
    if(!Space.idle())return;
    modal('题库体检','<p id="healthRun">正在检查本机题目…</p>');const el=$('healthRun'),bank=b;
    await new Promise(r=>setTimeout(r,18));
    if(!el.isConnected)return;
    issues=Q.map((q,i)=>({i,flags:flags(q)})).filter(x=>x.flags.length);
    pairs=[];for(let i=0;i<Q.length&&pairs.length<500;i+=2000){
      const base=Math.max(0,i-60);
      pairs.push(...near(Q.slice(base,i+2000)).filter(x=>x.j+base>=i).map(x=>({...x,i:x.i+base,j:x.j+base})));
      if(Q.length>2000){el.textContent='正在检查 '+Math.min(Q.length,i+2000)+' / '+Q.length;await new Promise(r=>setTimeout(r,0));if(!el.isConnected||bank!==b)return}
    }
    summary();
  }
  function summary(at=0){
    offset=at;
    modal('题库体检',info(b.name+' · 本机规则初筛，疑点需人工核对')+`<div class="v-score">${issues.length} 道待看</div>`+info(`共 ${Q.length} 题，${Q.filter(q=>!q.ans).length} 道缺答案，${Q.filter(q=>!q.exp).length} 道缺解析，${pairs.length} 组相似候选。`)+
      chips([tag('相似题 · '+pairs.length,'Clinic.duplicates()'),tag('AI 语义去重','Clinic.semantic()'),tag('提取考点','Clinic.topics()'),tag('批量核对','render("整理中心")')])+
      list(...issues.slice(at,at+25).map(({i,flags})=>row('第 '+Q[i].n+' 题 · '+Q[i].stem.slice(-30),flags.join(' · '),`Clinic.inspect("解析",${i})`,'tick')))+pageControls(at,issues.length,25,'Clinic.summary'));
  }
  function duplicates(at=0){
    modal('相似题候选',info('本机比较同义词、题干和选项。分段初筛最多显示 500 组，可能漏掉远距离改写。AI 可以在选定范围内继续比对。')+
      chips([tag('AI 语义去重','Clinic.semantic()'),tag('返回体检','Clinic.summary()')])+
      list(...pairs.slice(at,at+30).map(({i,j,why},n)=>row(`第 ${Q[i].n} 题与第 ${Q[j].n} 题`,why,`Clinic.pair(${n+at})`,'题库')))+pageControls(at,pairs.length,30,'Clinic.duplicates'));
  }
  const raw=q=>`<div class="v-card">${esc(q.stem)}${pics(q)}\n${esc(q.opts.map((o,i)=>C.ABC[i]+'. '+o).join('\n'))}\n答案　${esc(q.ans||'无')}\n${esc(q.exp||'缺少解析')}</div>`;
  function pair(n){
    const {i,j}=pairs[n],a=Q[i],d=Q[j];
    modal('逐题对比',info('核对否定词、数量与图片。合并保留第一道，汇总笔记和记录。答案冲突的题须先修正。')+raw(a)+raw(d)+big('合并为第一道题',`Clinic.merge(${n})`)+wide('保留两题','Clinic.duplicates()'));
  }
  function undoPoint(){
    if(!Space.idle())return false;
    const ids=new Set(Q.map(x=>x.id));
    const snap={name:b.name,at:Date.now(),rows:Q,log:state.log.filter(x=>ids.has(x.id)),flash:b.flash};
    if(JSON.stringify(snap).length>22000000){toast('题库过大，无法创建安全快照。请先分库');return false}
    b.snapshots=[structuredClone(snap),...b.snapshots||[]].slice(0,3);return true;
  }
  function restore(n){
    const x=b.snapshots[n];if(!Space.idle()||!x||!confirm('将当前题目、笔记、卡片和作答记录回退到所选时间。快照后的修改会撤销，确认继续？'))return;
    if(!undoPoint())return;
    const ids=new Set([...Q,...x.rows].map(t=>t.id));
    state.log=state.log.filter(t=>!ids.has(t.id)).concat(structuredClone(x.log)).sort((a,b)=>(a.at||0)-(b.at||0));b.rows=structuredClone(x.rows);b.flash=structuredClone(x.flash||[]);updated('已恢复快照');
  }
  function updated(text){delete b.round;delete b.pos;delete b.task;save();render('题库');toast(text)}
  function merge(n){
    const {i,j}=pairs[n],a=Q[i],d=Q[j];
    if(!a||!d||a===d)return;
    if(d.ink?.length||d.versions?.length||d.audit||drafts[d.id]||d.blankAnswers||a.blankAnswers)return toast('这两题含手写、历史稿或多空规则，请保留两题并人工核对');
    if(a.kind!==d.kind||JSON.stringify(a.images)!==JSON.stringify(d.images)||JSON.stringify(a.opts)!==JSON.stringify(d.opts)||a.ans&&d.ans&&a.ans!==d.ans||a.caseTag!==d.caseTag||a.material!==d.material||a.problem||d.problem)return toast('选项、图片、答案或共用材料不同，请先核对修订');
    if(!confirm('确认两题含义一致？将保留第一道题干。可在题库管理中恢复快照。')||!undoPoint())return;
    a.ans||=d.ans;a.exp||=d.exp;if(d.star&&!a.star&&d.starAt48)a.starAt48=d.starAt48;a.star=!!(a.star||d.star);a.flagReview=!!(a.flagReview||d.flagReview);
    a.note=[a.note,d.note,d.exp!==a.exp?d.exp:'','合并来源 · '+(d.origin||b.name)+' 第 '+d.n+' 题\n'+d.stem].filter(Boolean).join('\n');
    for(const k of ['highlights','links','keywords'])a[k]=[...new Set([...(a[k]||[]),...(d[k]||[])])].slice(0,k==='links'?10000:60);
    for(const t of state.log)if(t.id===d.id)t.id=a.id;
    for(const c of b.flash||[])if(c.qid===d.id)c.qid=a.id;
    if(d.r){
      const r=a.r||{},latest=(d.r.last||0)>(r.last||0)?d.r:r;
      a.r={...latest,tries:(r.tries||0)+d.r.tries,wrong:(r.wrong||0)+(d.r.wrong||0)};
    }
    b.rows.splice(j,1);updated('已合并 · 可在快照中撤销');
  }
  function manage(){
    if(!Space.idle())return;
    modal('题库管理',info(b.name+' · '+Q.length+' 题')+list(
      row('智能文件夹','保存并重复使用筛选条件','Find.saved()','search'),row('比对新版题库','先看变化，保留题目笔记和记录','Clinic.diff()','题库'),
      row('批量修改','选择题目后统一修改','Clinic.batch()','pen'),row('导出纯题库','不含笔记、个人作答、资料或设置','Together.share()','upload'))+
      '<h3>本机快照</h3>'+info('保留最近三份题目和学习记录快照，资料文件与设置单独保存。')+wide('立即保存快照','Clinic.snapshot()')+
      list(...(b.snapshots||[]).map((x,i)=>row(new Date(x.at).toLocaleString(),x.rows.length+' 题 · 点按回退',`Clinic.restore(${i})`,'复习'))));
  }
  function batchOpen(){
    batch=Q;
    modal('批量修改',field('筛选题目','<input id="batchQuery" placeholder="题干、章节或考点" oninput="Clinic.match()">')+
      field('操作','<select id="batchKind"><option>添加收藏</option><option>取消收藏</option><option>更改章节</option><option>设置考点</option><option>标记待核对</option></select>')+
      field('章节或考点名称','<input id="batchName" maxlength="120">')+big('保存所选','Clinic.bulk()')+chips([tag('选择全部匹配','Clinic.choose(true)'),tag('全部取消','Clinic.choose(false)')])+'<div id="vBatch"></div>');match();
  }
  let selected=new Set();
  function match(){const t=$('batchQuery').value;batch=Q.filter(q=>[q.stem,q.topic,q.section].join(' ').includes(t));selected.clear();showBatch()}
  function showBatch(){$('vBatch').innerHTML=info(`匹配 ${batch.length} 题，列出前 100 道，已选 ${selected.size} 道。`)+batch.slice(0,100).map((q,i)=>`<label class="v-check"><input type="checkbox" onchange="Clinic.select(${i},this.checked)" ${selected.has(q)?'checked':''}>${esc(q.stem.slice(-53))}</label>`).join('')}
  function bulk(){
    const i=$('batchKind').selectedIndex,v=$('batchName').value.trim();
    if(!selected.size||[2,3].includes(i)&&!v)return toast('请选择题目并填好需要的名称');
    if(!confirm('将修改 '+selected.size+' 道题，确认继续？')||!undoPoint())return;
    for(const q of selected){
      if(i<2){if(i===0&&!q.star)q.starAt48=Date.now();if(i===1)delete q.starAt48;q.star=i===0;}else if(i===2)q.section=v;else if(i===3)q.topic=v;else q.flagReview=true;
    }
    updated('批量修改已完成');
  }
  function diff(){modal('比对新版题库',info('先按相同题干和选项匹配，再按唯一题号提出建议。原库独有的题保留。')+field('选择新版文件','<input id="revisionFile" type="file" accept=".txt,.docx,.pdf,.json,.xlsx,.csv" onchange="Clinic.readDiff(this)">')+'<div id="revisionList"></div>')}
  async function readDiff(el){
    const file=el.files[0];if(!file)return;
    try{
      const d=await Documents.read(file),rs=C.dedupe(d.rows||C.parseText(d.text,d.images)).rows;if(!el.isConnected)return;
      const bySig=new Map(Q.map(q=>[C.fingerprint(q),q])),byNo=new Map(),used=new Set();
      for(const q of Q)byNo.set(q.n,byNo.has(q.n)?null:q);
      staged=[];
      for(const q of rs){
        q.origin=file.name;
        const exact=bySig.get(C.fingerprint(q)),a=exact||byNo.get(q.n);
        if(a&&!used.has(a)){
          used.add(a);
          if(!exact||q.ans!==a.ans||q.exp!==a.exp||q.section!==a.section)staged.push({a,q,exact:!!exact});
        }else if(!exact)staged.push({q});
      }
      $('revisionList').innerHTML=info(`识别 ${rs.length} 题。新增或变化 ${staged.length} 题，未匹配的原题保留。每次最多处理 200 项。`)+
        (staged.length?big('应用勾选的变更','Clinic.applyDiff()'):'')+staged.slice(0,200).map(({a,q,exact},i)=>`<details><summary>${esc(q.n)} · ${a?exact?'答案、解析或章节有变化':'仅题号相同，请核实':'新增'}</summary>${a?raw(a):''}${raw(q)}<label class="v-check"><input type="checkbox" class="v-diff" value="${i}">采用这份新题</label></details>`).join('');
    }catch(e){toast(e.message)}
  }
  function applyDiff(){
    const items=[...document.querySelectorAll('.v-diff:checked')].map(e=>staged[+e.value]);if(!items.length)return toast('请展开并选择变更');
    if(!confirm('应用 '+items.length+' 项变更？旧题及学习记录可通过快照回退。')||!undoPoint())return;
    b.revision30=C.id();for(const {q} of items)q.revision30=b.revision30;
    for(const {a,q} of items)if(!a)Q.push(q);else{
      Lab.snapshot(a);
      for(const k of ['blankAnswers','caseTag','material','problem','audit','flagReview','verified','source','answerSource','explanationSource'])delete a[k];
      Object.assign(a,{...q,id:a.id});delete drafts[a.id];
    }
    updated('新版变更已保存');
  }

  const tasks={解析:'核对答案与解析质量。说明充分性、冲突、逐项理由和不能确定的部分。',错因:'根据原选项顺序和本次选择，给出可能的错因与区分要点。不要替学习者断定原因。',简答:'逐点对照参考答案和学生回答，列出覆盖、遗漏和不确定的要点，不给最终分数。',图片:'先逐项描述图上确实看清的标记及不确定区域，再结合题干给出解题依据。禁止补造图像信息。',考点:'提取一个精确考点和不超过 6 个原文重点。'};
  
  async function ask(prompt,description,done,images=[],dual=false){
    const output=$('vAnswer');if(!output||operation)return;
    let op;
    try{
      const task30=images.length?'image':'explain',cfg={...AiMeter.model(Model.config(),task30),task30},configs=[cfg];
      if(dual){
        const url=$('altUrl')?.value.trim(),model=$('altName')?.value.trim()||state.otherModel;
        if(!model)throw Error('请填写第二个模型名称');
        if(url){const u=new URL(url),token=$('altKey').value.trim();if(u.protocol!=='https:'||u.username||u.password||u.hash||!token)throw Error('第二个接口需要 HTTPS 地址和独立密钥');configs.push({url:u.href,origin:u.origin,model,token})}
        else configs.push({...cfg,model});
      }
      if(images.length){images=await Privacy30.review(images);if(!output.isConnected)return}
      for(const c of configs)if(!Model.consent(c,description+(dual?' · 双模型高用量':'')))return;
      const input=images.length?[{type:'text',text:prompt},...images.map(url=>({type:'image_url',image_url:{url}}))]:prompt;
      op=Model.start();operation=op;
      output.innerHTML=info('正在等待模型返回…')+wide('停止请求','Clinic.cancel()');
      const all=[];
      for(const c of configs){if(!output.isConnected)return;all.push(await Model.send(c,input,op,/JSON 数组/.test(prompt)?'list':/JSON 对象/.test(prompt)?'object':''))}
      if(output.isConnected)done(all,output);
    }catch(e){if(output.isConnected)output.innerHTML=info(e.message||'回复格式异常，请重试')}
    finally{if(op){Model.complete(op);operation=null}}
  }
  const payload=q=>({stem:q.stem,kind:q.kind,options:q.opts,answer:q.ans,explanation:q.verified?q.exp:q.booklet?.originalExplanation||q.exp});
  function inspect(task='解析',i=-1){
    if(page==='练习'&&Modes34.paper(session))return;
    target=i<0?session.rows[idx]:Q[i];const q=target;
    if(!q)return;
    if(q.images.length&&task==='解析')task='图片';
    modal('考点与解析',info('第 '+q.n+' 题 · '+(flags(q).join(' · ')||'本机检查未发现明显格式问题'))+raw(q)+
      field('选择任务',`<select id="vTask">${Object.keys(tasks).filter(k=>k!=='图片'||q.images.length).filter(k=>k!=='简答'||q.kind==='short').map(k=>`<option ${task===k?'selected':''}>${k}</option>`).join('')}</select>`)+
      info(q.images.length?'此题发送时会附上 '+q.images.length+' 张原图，请确认图片已脱敏且模型支持视觉输入。':'仅发送本题及所选任务需要的作答内容。')+
      (q.images.length?Privacy30.option():'')+big('生成分析草稿','Clinic.analyze()')+
      `<details><summary>与第二个模型交叉检查 · 高用量</summary>${field('模型名称',`<input id="altName" maxlength="256" value="${esc(state.otherModel||'')}">`)}${field('第二个 HTTPS 接口，留空使用主接口','<input type="url" id="altUrl" autocomplete="off">')}${field('不同接口须另填密钥，本次使用','<input type="password" id="altKey" autocomplete="off">')}${wide('分别请求并对照','Clinic.analyze(true)')}</details><div id="vAnswer"></div>`+
      (i>=0?chips([tag('打开原题',`start("核对",0,[Q[${i}]])`),tag('返回体检','Clinic.summary()')]):''));
  }
  const clean=(x,n=40000)=>typeof x==='string'?x.trim().slice(0,n):'';
  const marks=(q,arr)=>Array.isArray(arr)?[...new Set(arr.map(x=>clean(x,80)).filter(t=>t&&(q.stem+'\n'+q.exp).includes(t)))].slice(0,8):[];
  function analyze(dual=false){
    const q=target,k=$('vTask').value;
    if(q.images.length>10||q.images.reduce((a,s)=>s.length+a,0)>16000000)return toast('题图总量过大，请先缩减');
    const response=page==='练习'&&session.rows[idx]===q?session.res[idx].v:state.log.findLast(x=>x.id===q.id)?.choice;
    const attempt=['错因','简答'].includes(k)?response:undefined;
    if(['错因','简答'].includes(k)&&!attempt)return toast('请先作答，再分析本次回答');
    if(['解析','图片'].includes(k)&&Quality.risk(q)&&!q.images.length){
      $('vAnswer').innerHTML=info('暂不生成结论 · '+Quality.risk(q)+'。补齐材料后再核对。');return;
    }
    const prompt=(['解析','图片'].includes(k)?Quality.detail:'')+tasks[k]+' 仅输出 JSON 对象，字段 topic 是考点，keywords 是题干或原解析中的原词数组，analysis 是完整推理依据与核对建议，answer 是候选答案，uncertain 是布尔值。'+JSON.stringify({...payload(q),attempt});
    ask(prompt,'本题题干、选项、答案与解析'+(attempt?'和本次回答':'')+(q.images.length?'以及 '+q.images.length+' 张图片':''),(texts,out)=>{
      proposals=texts.map(t=>{
        let obj;try{obj=Model.json(t)}catch{obj={analysis:t,uncertain:true}}
        const answer=clean(obj.answer,5000),notes=[];
        if(['解析','图片'].includes(k)){
          const choice=C.canonical(q,answer);
          if(!choice||q.ans&&q.ans!==choice)notes.push('与当前答案不符或无有效答案');
          const fault=Quality.critique(q,choice,clean(obj.analysis),true);
          if(fault)notes.push(fault);
          if(q.booklet?.issues.includes('解析数值矛盾')&&!/矛盾|冲突|错误|写反|有误|不符|换算|更正|不一致/.test(clean(obj.analysis)))notes.push('原解析的数值矛盾尚未解释');
        }
        return {warning:notes.join(' · '),analysis:clean(obj.analysis),topic:clean(obj.topic,120),keywords:marks(q,obj.keywords),answer:clean(obj.answer,5000),uncertain:obj.uncertain!==false||!!notes.length};
      });
      const split=dual&&proposals[0].answer!==proposals[1].answer;
      out.innerHTML=info((split?'两个模型的候选答案不同，请核实。':'')+'模型建议仅供学习，原答案和原解析会保留。')+proposals.map((p,i)=>`<div class="v-card">${dual?'模型 '+(i+1)+'　':''}${p.uncertain?'待核实':'草稿'}\n${esc([p.warning,p.topic,p.keywords.join(' · '),p.answer,p.analysis].filter(Boolean).join('\n'))}</div>`+chips([p.topic||p.keywords.length?tag('保存考点和重点',`Clinic.accept(${i},true)`):'',p.analysis&&!p.uncertain?tag('追加到笔记',`Clinic.accept(${i},false)`):''])).join('');
      out.scrollIntoView({block:'nearest'});
    },q.images,dual);
  }
  function accept(i,point){
    const p=proposals[i],q=target;
    if(!point&&p.uncertain)return toast('该建议尚需核实，未写入笔记');
    if(point){if(p.topic)q.topic=p.topic;q.keywords=p.keywords}
    else {const newNote=[q.note,'AI 分析 · 待核对\n'+p.analysis].filter(Boolean).join('\n\n');if(newNote.length>1000000)return toast('笔记太长，请先精简');q.note=newNote}
    save();if(page==='练习')quiz(true);else dismiss();toast('已保存，题目答案未更改');
  }
  function term(){
    const t=$('vWord').value.trim();if(!t)return toast('请输入要查询的词语');
    modal('AI 释义',info(t)+'<div id="vAnswer"></div>');
    ask('仅解释学习术语并举一个易混点，资料不足时说明。术语为 '+JSON.stringify(t),'所选词语',([s],out)=>out.innerHTML=`<div class="v-card">${esc(s)}</div>`);
  }
  const range=()=>field('从第几题开始，按库内排序',`<input type="number" id="rangeAt" min="1" max="${Q.length}" value="1">`)+field('每批题数，最多 30','<input id="rangeN" type="number" value="15" min="1" max="30">');
  function chunk(){
    const first=Math.max(0,Math.floor(+$('rangeAt').value)-1),limit=Math.max(1,Math.min(30,Math.floor(+$('rangeN').value)));
    return Q.slice(first,first+limit).map((q,i)=>({id:first+i,stem:q.stem.slice(0,2600),options:q.opts.map(t=>t.slice(0,350))}));
  }
  function topics(){
    if(!Space.idle())return;
    modal('考点与重点',info('本机根据章节、重复术语和题干提示词提取候选。也可以用模型核对。勾选后才会写入，自动重点在提交后显示。')+range()+chips([tag('本机提取','Clinic.extract()'),tag('AI 提取','Clinic.extract(true)')])+'<div id="vAnswer"></div>');
  }
  function extract(ai=false){
    const rows=chunk();if(!rows.length)return toast('请检查题号范围');
    if(ai)return ask('仅返回 JSON 数组，每项含整数 id、考点 topic 和题干中值得注意的原词数组 keywords，最多六个。不要答题。'+JSON.stringify(rows),'这 '+rows.length+' 道题的文字与选项，长文本可能截断',([t])=>showPoints(Model.json(t),rows));
    const seg=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh',{granularity:'word'}):null;
    showPoints(rows.map(({id,stem})=>{
      const q=Q[id],words=seg?[...seg.segment(stem)].filter(z=>z.isWordLike).map(z=>z.segment):stem.split(/[\s，。；、]/);
      const score=w=>(q.exp.includes(w)?6:0)+(q.section.includes(w)?4:0)+Math.min(6,w.length);
      const common=words.filter(w=>w.length>=2&&w.length<25&&!/患者|以下|下列|选项|正确|答案|可能|哪个|哪项|情况|关于|错误|考虑|^(\d+)$/.test(w)).sort((a,b)=>score(b)-score(a));
      const signal=stem.match(/不正确|不包括|不符合|最可能|首选|除外|错误|不属于|\d+(?:\.\d+)?\s*(?:mmHg|mg|mmol\/L|小时|周|天|℃)/gi)||[];
      return {id,topic:q.topic||q.section||common[0]||'',keywords:[...new Set([...signal,...common])].slice(0,6)};
    }),rows);
  }
  function showPoints(xs,rows){
    if(!Array.isArray(xs))throw Error('未返回有效列表');
    candidates=rows.map(({id})=>{const v=xs.find(x=>x?.id===id);return {q:Q[id],topic:clean(v?.topic,120),keywords:marks(Q[id],v?.keywords)}}).filter(v=>v.topic||v.keywords.length);
    $('vAnswer').innerHTML=candidates.length?chips([tag('全选','Clinic.checkAll()')])+candidates.map(({q,topic,keywords},i)=>`<label class="v-check"><input type="checkbox" class="vPoint" value="${i}">${esc('第 '+q.n+' 题 · '+q.stem.slice(-39))}</label>${field('考点',`<input id="pt${i}" maxlength="120" value="${esc(topic)}">`)}${field('重点，用竖线分隔',`<input id="kw${i}" value="${esc(keywords.join('|'))}">`)}`).join('')+big('保存勾选的考点与重点','Clinic.savePoints()'):info('没有可靠候选');
  }
  function savePoints(){
    const xs=[...document.querySelectorAll('.vPoint:checked')];if(!xs.length)return toast('请先选择候选');if(!undoPoint())return;
    for(const el of xs){const i=+el.value,{q}=candidates[i];q.topic=$('pt'+i).value.trim()||q.topic;q.keywords=marks(q,$('kw'+i).value.split(/[|｜]/))}
    save();dismiss();toast('已更新 '+xs.length+' 道题');
  }
  function semantic(){modal('AI 语义去重',info('每次比较同一批内的题意。相同材料、不同设问的题要分开，模型只提出建议。')+range()+big('开始比对','Clinic.askPairs()')+'<div id="vAnswer"></div>')}
  function askPairs(){
    const xs=chunk();if(xs.length<2)return toast('至少选两道题');
    ask('找改写后含义、条件和设问都相同的重复题。数字、否定或问题不同不算。只返回 JSON 数组，每项 i 和 j 为原始数字 id，why 为相同理由。'+JSON.stringify(xs),'所选 '+xs.length+' 题题干与选项，长文本可能截断',([t],out)=>{
      const data=Model.json(t);if(!Array.isArray(data))throw Error('模型格式错误');
      const ids=new Set(xs.map(x=>x.id));let n=0;
      for(const x of data.slice(0,450))if(ids.has(x.i)&&ids.has(x.j)&&x.i!==x.j){
        pairs.unshift({i:Math.min(x.i,x.j),j:Math.max(x.i,x.j),why:'AI 建议 · '+clean(x.why,250)});n++;
      }
      out.innerHTML=info('找到 '+n+' 组候选')+wide('逐组查看','Clinic.duplicates()');
    });
  }
  return {open,summary,near,flags,duplicates,pair,merge,manage,snapshot(){if(undoPoint()){save();manage()}},restore,batch:batchOpen,match,select(i,on){on?selected.add(batch[i]):selected.delete(batch[i]);$('vBatch').querySelector('.v-sub').textContent='已选 '+selected.size+' 题'},choose(on){selected=new Set(on?batch:[]);showBatch()},bulk,diff,readDiff,applyDiff,inspect,analyze,accept,term,topics,extract,savePoints,semantic,askPairs,cancel(){operation?.abort()},checkAll(){document.querySelectorAll('.vPoint').forEach(x=>x.checked=true)}};
})();
