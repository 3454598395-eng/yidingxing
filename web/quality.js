
'use strict';
const Quality=(()=>{
  const norm=x=>String(x??'').normalize('NFKC').replace(/\s+/gu,'');
  const stemKey=s=>norm(s).replace(/^[【〔](?:第)?\d+章[·\-]\d+[】〕]/,'');
  const same=(a,b)=>norm(a)===norm(b);
  function format(x){
    if(!x||!Number.isInteger(x.page)||x.page<1||x.page>20000||!Number.isInteger(x.template)||x.template<0||x.template>8||
        !/^[A-E]$/.test(x.letter)||typeof x.originalExplanation!=='string'||x.originalExplanation.length>60000||!Array.isArray(x.issues))return;
    return {page:x.page,n:String(x.n).slice(0,20),letter:x.letter,originalNote:String(x.originalNote||'').slice(0,600),template:x.template,
      issues:x.issues.slice(0,15).map(x=>String(x).slice(0,130)),originalExplanation:x.originalExplanation};
  }
  function tagged(text){
    if(!text||!text.includes('【答案】')||/共用题干|共用选项|【共用材料】/.test(text))return;
    const count=(text.match(/【答案】/g)||[]).length;
    const unmarked=[...text.matchAll(/^[ \t]*(\d{1,4})[ \t]+(?=\S)/gm)];
    if(unmarked.length!==count||unmarked.length<1)return;
    if(text.slice(0,unmarked[0].index).length>200||/【答案】/.test(text.slice(0,unmarked[0].index)))return;
    const cleaner=text.replace(/^([ \t]*)(\d{1,4})[ \t]+(?=\S)/gm,'$1$2. ');
    const rows=C.parseText(cleaner);if(rows.length!==count)return;
    for(const [i,q] of rows.entries()){
      if(!q.opts.length&&/^[A-H]\s+\S/.test(q.ans)){
        const orig=q.ans;q.ans=orig.slice(1).trim();q.kind='short';
        q.exp=(q.exp?q.exp+'\n':'')+'原卷 '+orig[0]+' · 未列选项，按要点自评';
      }
    }
    return rows;
  }
  function noContext(q){
    if(/如下表|见下图|如图所示|见附图|据图判断|根据下表/.test(q.stem)&&!q.images?.length&&!q.material&&!/[|\t].*[|\t]/.test(q.stem))return '题干引用图表，需核对原件';
    if(!q.opts?.length&&(/^以上(?:都|均)|^上述各/.test(q.ans)||q.kind==='short'&&/^[A-E]$/.test(q.ans)&&/下列|哪项|以下|选项/.test(q.stem)))return '缺少原选项，无法还原答案含义';
    if(!q.material&&/^(?:据上题|根据上述病例|上述病例|请结合上文|前述患者|此患者最)/.test(q.stem))return '疑似缺少共用材料';
    return '';
  }
  function mark(rows){
    for(const q of rows){const msg=noContext(q);if(msg&&!q.problem)q.problem=msg}
  }
  function disambiguate(rows){
    const groups=new Map();
    for(const q of rows){const k=C.fingerprint(q);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(q)}
    for(const items of groups.values()){
      if(items.length===1)continue;
      const conflict=new Set(items.filter(q=>q.ans).map(q=>norm(q.ans))).size>1;
      const ambiguous=!items[0].opts.length&&new Set(items.map(q=>q.section+'-'+q.n)).size>1;
      if(conflict||ambiguous)for(const [i,q] of items.entries()){
        q.stem='〔'+(q.section||'原题')+' · '+q.n+' · '+(i+1)+'〕'+q.stem;
        if(conflict)q.problem='相同题干的原答案不同，已分别保留';
      }
    }
  }
  function mismatch(s){
    for(const m of norm(s).matchAll(/(?<![.\d])(0\.\d+)[(（=≈](\d+(?:\.\d+)?)%(?=解离|离解|电离|[)）、,，。;；!！]|$)/gu)){
      if(Math.abs(Number(m[1])*100-Number(m[2]))>.1)return true;
    }
    return false;
  }
  function template(q,e,answer=q.ans){
    return isTemplate(q.stem,e,answer,q.opts?.[C.ABC.indexOf(norm(answer))],!!q.opts?.length);
  }
  function isTemplate(stem,e,answer,choice,hasOpts){
    const t=norm(e);if(!t)return false;
    const a=norm(answer),chosen=hasOpts&&a.length===1?norm(choice):a;
    const txt=chosen?t.replaceAll(chosen,'#'):t;
    if(/^(?:解析[:：])?(?:本题|该题|此题)?(?:的)?(?:正确)?(?:答案|选择|选项|应选|故选)(?:为|是|就是|:)?[A-H、，,#]+(?:项)?[。.!！]?$/.test(txt))return true;
    const sentences=txt.split(/[。!！\n]/).filter(Boolean);
    if(sentences.length>1&&new Set(sentences).size===1)return true;
    return TaggedBook.templates.includes(txt)||/^.{0,60}(?:最符合题意|与相应知识点不符|符合题意|故选[A-H]|是正确答案|符合题干所问概念或特点|是适宜的药物或处理选择)[。.!！]?$/.test(txt)&&!/(?:因此|由于|因为|根据|从而|[=→])/.test(txt)||
      /^(?:(?:本题|该项)?(?:正确)?答案(?:为|是|:)?|应选|选|故选)?(?:[A-H]+|#)(?:项)?(?:正确)?[。.！!]?$/.test(txt)||norm(stem)===t||a===t;
  }
  // Only the four fields used by the text classifier cross this local
  // boundary. Never clone a bank, its images, notes, AI credentials or log.
  const inspected=new WeakMap();
  function choiceOf(q){
    if(!q.opts?.length)return;
    const key=q.ans?.length===1&&C.ABC.includes(q.ans)?q.ans:norm(q.ans);
    return key.length===1?q.opts[C.ABC.indexOf(key)]:undefined;
  }
  const snapshot=q=>({exp:q.exp,stem:q.stem,ans:q.ans,choice:choiceOf(q),hasOpts:!!q.opts?.length});
  const matches=(c,q)=>c&&c.exp===q.exp&&c.ans===q.ans&&c.stem===q.stem&&c.hasOpts===!!q.opts?.length&&c.choice===choiceOf(q);
  function weak(q,cacheOnly=false){
    if(!q.exp)return false;
    if(!q.verified&&(q.booklet?.template>0||q.booklet?.issues?.includes('解析数值矛盾')))return true;
    const c=inspected.get(q);
    if(matches(c,q))return c.weak;
    if(cacheOnly===true)return undefined;
    const item=snapshot(q);
    item.weak=inspectText(item);inspected.set(q,item);return item.weak;
  }
  function inspectText({exp,stem,ans,choice,hasOpts}){
    return isTemplate(stem,exp,ans,choice,hasOpts)||mismatch(exp)||/原解析套用答案/.test(exp);
  }
  let running=null,source;
  function stopScan(){
    running?.();running=null;
  }
  function offload(){
    if(typeof Worker!=='function')return;
    // Serialize only pure functions from this bundle. Question text always
    // travels as message data and is never interpreted as JavaScript.
    source??=[
      "'use strict';", 'const TaggedBook={templates:'+JSON.stringify(TaggedBook.templates)+'};',
      'const norm='+norm.toString()+';', 'const same='+same.toString()+';',
      isTemplate.toString(),mismatch.toString(),inspectText.toString(),
      'self.onmessage=e=>self.postMessage(e.data.map(inspectText));'
    ].join('\n');
    const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
    try{return new Worker(url)}finally{URL.revokeObjectURL(url)}
  }
  // One live scan. A newly mounted page reuses completed rows. A worker
  // failing to start (e.g. an older WebView) falls back to bounded idle work.
  function checkAll(el,owner,area,done,progress){
    if(!el||!owner)return;
    stopScan();
    const rows=owner.rows;
    let i=0,worker=null,timer,watchdog,idle=false,stopped=false,batch=[],first=0;
    const live=()=>!stopped&&el.isConnected&&page===area&&b===owner&&owner.rows===rows;
    function stop(){
      if(stopped)return;
      stopped=true;clearTimeout(watchdog);worker?.terminate();worker=null;
      if(idle)window.cancelIdleCallback?.(timer);else clearTimeout(timer);
      if(running===stop)running=null;
    }
    running=stop;
    function schedule(){
      idle=typeof window.requestIdleCallback==='function';
      timer=idle?window.requestIdleCallback(local,{timeout:60}):setTimeout(local,8);
    }
    function fallback(){
      if(stopped)return;
      clearTimeout(watchdog);worker?.terminate();worker=null;
      i=first;batch=[];schedule();
    }
    function local(deadline){
      if(!live())return stop();
      const end=performance.now()+3;
      do{
        const limit=Math.min(rows.length,i+16);
        while(i<limit)weak(rows[i++]);
      }while(i<rows.length&&performance.now()<end&&(!deadline||deadline.timeRemaining()>1));
      progress?.(i);
      if(i<rows.length)return schedule();
      finish();
    }
    function finish(){
      if(!live())return stop();
      // A reply can arrive after an edit, deletion or reorder. Revalidate the
      // current rows before publishing, without rerunning text checks inline.
      let found=0;
      for(let k=0;k<rows.length;k++){
        const value=weak(rows[k],true);
        if(value===undefined){i=k;return worker?send():schedule()}
        if(value)found++;
      }
      stop();done(found);
    }
    function send(){
      if(!live())return stop();
      first=i;batch=[];
      let bytes=0;
      while(i<rows.length&&batch.length<448&&bytes<196608&&i-first<3072){
        const q=rows[i++];
        if(weak(q,true)!==undefined)continue;
        const data=snapshot(q);
        bytes+=data.stem.length+data.exp.length+(data.choice?.length||0)+(data.ans?.length||0);
        batch.push({q,data});
      }
      if(!batch.length){
        if(i===rows.length)return finish();
        timer=setTimeout(send,0);return;
      }
      watchdog=setTimeout(fallback,4000);
      try{worker.postMessage(batch.map(x=>x.data))}catch{fallback()}
    }
    function accept({data}){
      if(stopped||!worker)return;
      clearTimeout(watchdog);
      if(!live())return stop();
      if(!Array.isArray(data)||data.length!==batch.length||data.some(x=>typeof x!=='boolean'))return fallback();
      for(let j=0;j<batch.length;j++){
        const item=batch[j];item.data.weak=data[j];
        if(matches(item.data,item.q))inspected.set(item.q,item.data);
      }
      progress?.(i);send();
    }
    function begin(){
      if(!live())return stop();
      try{worker=offload()}catch{}
      if(!worker)return schedule();
      worker.onerror=event=>{event.preventDefault();fallback()};
      worker.onmessageerror=fallback;worker.onmessage=accept;
      send();
    }
    // Leave the current touch and layout free to paint.
    timer=setTimeout(begin,0);
  }
  function finishOverview(el,owner){
    checkAll(el,owner,'首页',found=>{
      el.textContent=found?found+' 题建议优化解析':'答案与解析已补齐';
      el.removeAttribute('data-checking31');
    });
  }
  function risk(q){
    return q.problem||noContext(q)||(/[⋯…]|\.{3,}/.test(q.stem)?'题干含省略，需补充原文':'')||C.invalid(q);
  }
  // Deliberately narrow. A clause about an alternative scenario does not
  // claim an answer for this question. Preserve letters in terms like HbA1c.
  function conclusionIssue(q,a,text){
    const expected=C.canonical(q,a);
    if(!expected||!q.opts?.length)return '';
    const lead=text.normalize('NFKC').split(/【(?:考试提醒|记忆方法|易混点)】/)[0];
    const claims=/(?:故选|所以选|因此选|(?:正确|本题|最终|参考)?答案(?:应为|就是|为|是|:)|正确答案|本题(?:应)?选(?:择)?|应选(?:择)?)\s*[:：]?\s*(?:选项)?\s*([A-Z](?:(?:\s*[,、和与及+]\s*|\s*)[A-Z]){0,25})(?!\s*(?:[A-Za-z0-9型类组细蛋]|反应蛋白))/g;
    for(const m of lead.matchAll(claims)){
      const before=lead.slice(Math.max(0,m.index-90),m.index).split(/[。；;？！\n]/).at(-1);
      if(/(?:不|非|未|无须|无需|不宜|不可|不该|并非|不能|错误|原卷|原题|原|备选|假设|假如|如果|若|改为|改成|换成|此时|否则|则)\s*$/.test(before)||/(?:若|如果|假如|改为|改成|换成|假设).{0,70}$/.test(before))continue;
      const key=m[1].replace(/[和与及+]/g,',');
      if(key.length>1&&/^[A-Z]{2,}$/.test(key)&&[...key].some(c=>!q.opts[C.ABC.indexOf(c)]))continue;
      if(C.canonical(q,key)!==expected)return '解析结论与答案不一致';
    }
    return '';
  }
  function optionLines(text){
    const section=text.split('【选项辨析】')[1]?.split('【')[0]||text;
    return [...section.matchAll(/(?:^|[\n。；;])\s*(?:选项)?[（(]?([A-ZＡ-Ｚ])(?:项)?\s*[.．、:：）)]\s*([^。；;\n]+)/g)]
      .map(m=>[m[1].normalize('NFKC'),norm(m[2])]);
  }
  // Check explicit decisions, not whether a statement is factually true.
  // In a negative question the chosen statement may itself be incorrect.
  function optionIssue(q,answer,entries){
    const key=C.canonical(q,answer);
    if(!key||!entries.length)return '';
    for(const [k,t] of entries){
      if(C.ABC.indexOf(k)>=q.opts.length)return '解析含原题没有的选项';
      const vote=/^(?:本题)?(?:应选|入选|应当选择|应选择|可选|选择此项)(?:$|[,:。]|因为|理由)/.test(t)?1:
        /^(?:本题)?(?:应排除|排除|不选|不应选|不应选择|不入选|不符合题意)(?:$|[,:。]|因为|理由)/.test(t)?-1:0;
      if(vote&&(vote>0)!==key.includes(k))return '选项 '+k+' 的取舍与答案不一致';
    }
    return '';
  }
  // A source booklet can supply a key and an answer hint but no listed
  // alternatives. Do not turn a review of the hint into invented choices.
  function absentChoices(q,a,e){
    if(q.opts?.length||q.kind!=='short')return '';
    const answer=norm(a),text=String(e||'').normalize('NFKC');
    if(q.ans&&!/^[A-H]$/i.test(norm(q.ans))&&/^(?:答案[为是:]?)?(?:选项)?[A-H]项?$/i.test(answer))return '要点题不能改成字母答案';
    // Bare letters in terminology and material headings need context. Explicit
    // votes, named choices and a structured breakdown are stronger evidence.
    const section=text.split('【选项辨析】')[1]?.split('【')[0]||'';
    const lists=optionLines(text);
    if(/(?:^|[。；;\n])\s*[A-H](?:\.(?!\d)|、(?!\s*[A-H](?:[、，,或与和]|型|类|组)))\s*\S/.test(text)||
       section&&optionLines(section).length||
       q.booklet&&new Set(lists.map(x=>x[0])).size>=2||
       lists.some(([,v])=>/^(?:应选|本题应选|应排除|不选|排除|入选|不符合题意|符合题意|不应选)/.test(v))||
       /(?:所以选|故选|因此选|本题应选|本题选|本题答案为|(?<!不)应选)\s*(?:选项)?[A-H](?!\s*(?:[A-Za-z0-9型类组细蛋]|反应蛋白))/.test(text)||
       /(?:选项\s*[A-H](?!\s*(?:[A-Za-z0-9型类组细蛋]|反应蛋白))|(?<![a-zA-Z])[A-H]\s*项)\s*(?:[,:]?\s*(?:应选|不选|应排除|不应选|正确|错误|排除|符合|不符合|是|为)|[:])/.test(text)||
       /(?:其余|其他|另外)\s*(?:的)?选项(?:均|都|皆)?(?:不符合|错误|应排除|排除|不正确)/.test(norm(text)))
      return '原题未列选项，解析中却有选项取舍';
    return '';
  }
  function critique(q,a,e,strict=false){
    const notes=[],answer=String(a||''),v=String(e||'').trim();
    if(/(?:判断题干具体问什么|检查否定词的作用范围|uncertain\s*[:：=]|keyToCheck|(?:图表|关键条件|病例前文)[:：]无|禁止编造选项|仅返回\s*JSON|不能假造选项)/i.test(v))notes.push('重复提示词或空字段');
    const absent=absentChoices(q,answer,v);if(absent)notes.push(absent);
    if(!v||template(q,v,answer)||strict&&norm(v).length<12)notes.push('缺少可核对的解释');
    if(mismatch(v))notes.push('小数与百分数不符');
    if(q.opts.length){
      const issue=conclusionIssue(q,answer,v);if(issue)notes.push(issue);
    }
    if(/无法判断|缺少关键|题干不完整|无法确定|信息不足|不可确定/.test(v))notes.push('模型指出条件不足');
    if(/答案|反选|一项|排除/.test(v)&&/无效$/.test(q.stem)&&/要求选出不符合|要求选出错误/.test(v))notes.push('可能误判题干的否定范围');
    if(strict){
      if(!/(?:因为|因此|所以|由于|从而|根据|导致|当|而|只有|若|则|意味着|通过|决定|引起|说明|取决于|可见|属于|提示|可知|换算|可得|=|≈|→|÷|×)/.test(v))notes.push('未交代判断依据');
      if(/[一二三四五六七八九十百\d]+倍|半衰期为|求.*(?:值|比)|计算/.test(q.stem+q.ans)&&/\d/.test(q.stem)&&!/[=≈→÷×\/]|相除|减半|除以/.test(v))notes.push('计算题缺少计算过程');
      if(/(?:https?:\/\/|doi:|PMID|第\s*\d+\s*页)/i.test(v))notes.push('模型自行给出的出处未核实');
    }
    return [...new Set(notes)].join(' · ');
  }
  // Review cues only. No point scores and no correction of source text.
  function reviewCues(q,ans,v,style){
    const reasons=[],stem=norm(q.stem),body=norm(v),opts=q.opts||[];
    const lead=body.split(/【(?:题干分析|选项辨析|易混点|考试提醒|记忆方法)】/)[0];
    if(/【[^】]+】(?:【|$)/.test(body))reasons.push('解析含空标题');
    if(/(?:另一个|两个|多个|均为|均可).{0,5}(?:也正确|合理答案|可能正确|都成立)|题目有歧义|缺少原图|无法唯一|不能唯一|无法排除其他选项/.test(body))reasons.push('模型提示存在歧义');
    if(/(?:https?:\/\/|doi[:：]|PMID|第\s*\d+\s*页|《[^》]{1,60}》.{0,6}第[一二三四五六七八九十\d]+版)/i.test(v))reasons.push('解析中的出处未与参考原文核对');
    if(/(?:哪一?[个项种条]|哪些|下列|选择|以下|选出|说法|叙述|描述).{0,35}(?:不正确|不属于|不符合|不包括|不在|不含|有误|错误|不恰当|除外|不宜|不能|不应|不是)|除了?.{0,8}(?:以外|之外)|除外[?？。]*$/.test(stem)&&
       (!/(?:不正确|错误|不属|不符|不包|不宜|不能|不应|不恰当|不是|除外|应排除|例外|否定|反向|不含|不在|有误)/.test(body)||/(?:本题|题目|题干)(?:要求|是要|询问|要)?(?:选择|选出|找出)(?:说法)?正确/.test(lead)))reasons.push('请核对否定词与所选项的关系');
    const quantities=t=>[...t.matchAll(/(?<![\d.])(\d+(?:\.\d+)?)(μg|ug|mg|kg|mmol|mL|ml|g|岁|小时|分钟|周|天|个月|%)(?![A-Za-z])/g)].map(m=>[m[1],m[2].replace('mL','ml')]);
    const given=quantities(stem),stated=quantities(lead);
    for(const [v,u] of given){
      if(stated.some(([a,b])=>v===a&&u!==b&&/^(?:μg|ug|mg|kg|g)$/.test(b)&&/^(?:μg|ug|mg|kg|g)$/.test(u)&&![b,u].every(x=>x==='ug'||x==='μg')&&!given.some(([x,y])=>x===a&&y===b)))
        reasons.push('同一数值出现了不同质量单位');
      if(u==='岁'&&given.filter(x=>x[1]==='岁').length===1&&/患者|患儿|病人|男性|女性/.test(stem)&&
        [...lead.matchAll(/(?:本例|本题|患者|患儿|病人)(?:年龄|为|是|仅|只有|今年|已经|已|,)*(\d+)岁/g)].some(m=>m[1]!==v))reasons.push('解析引用的年龄与题干不同');
    }
    if(/(?:本例|本题|题中|题干|患者|患儿)(?:已|为|的|在|持续|时间为|发病|病程|用药|治疗|服药|症状持续|,)*\d+(?:天|小时|分钟|个月|周)/.test(lead)){
      const dates=given.filter(x=>/^(天|小时|分钟|个月|周)$/.test(x[1]));
      if(dates.length===1&&stated.some(([a,u])=>a!==dates[0][0]&&u===dates[0][1])&&!stated.some(([a,u])=>a===dates[0][0]&&u===dates[0][1]))
        reasons.push('请核对题干中的时长');
    }
    if(opts.length&&v.includes('【选项辨析】')){
      const entries=optionLines(v),issue=optionIssue(q,ans,entries);
      if(issue)reasons.push(issue);
      if(new Set(entries.map(x=>x[0])).size!==entries.length)reasons.push('选项标签重复');
    }
    if(opts.length&&['options','detail'].includes(style)){
      const lines=new Map();
      for(const [k,t] of optionLines(v)){
        if(C.ABC.indexOf(k)>=opts.length)reasons.push('解析含原题没有的选项');
        if(lines.has(k))reasons.push('选项标签重复');
        lines.set(k,t);
      }
      const missing=opts.map((_,i)=>C.ABC[i]).filter(k=>!lines.has(k));
      if(missing.length)reasons.push('缺少逐项辨析 '+missing.join('、'));
      if([...lines.values()].some(t=>t.length<5||/^(?:正确|错误|对|错|符合题意|不符合题意|应排除|不选)$/.test(t)))reasons.push('个别选项没有给出理由');
      if(new Set(lines.values()).size<lines.size)reasons.push('不同选项的理由完全相同');
    }
    if(style&&/因为(?:第.{1,3}个|该|这个)?选项符合题干指定的条件|根据题意.{0,6}符合题意|满足题目给出的判断条件|其余选项(?:都|均)?不符合题意/.test(lead)&&
       !opts.some(x=>norm(x).length>=2&&lead.includes(norm(x))))reasons.push('判断依据没有指出具体条件');
    return [...new Set(reasons)].join(' · ');
  }
  function reason(q){
    if(mismatch(q.exp)||!q.verified&&q.booklet?.issues?.includes('解析数值矛盾'))return '小数和百分数可能不一致。建议对照原卷核算换算关系。';
    if(!q.verified&&q.booklet?.template>0||/原解析套用答案/.test(q.exp))return '解析用了固定句式。建议检查是否说明了题干里的关键条件。';
    if(template(q,q.exp))return '解析可能只复述了题目或答案。建议补充能区分选项的判断依据。';
    return '该题已更新，请以当前题目和解析为准。';
  }
  function flags(q){
    const out=[];if(weak(q))out.push('解析有套话或数值疑点');
    if(risk(q))out.push(risk(q));
    if(!q.verified&&q.booklet?.issues)out.push(...q.booklet.issues);
    return [...new Set(out)];
  }
  const detail='先判断题干具体问什么，检查否定词的作用范围、关键条件、图表、病例前文及单位。缺少关键信息就标 uncertain:true 并明确缺什么，不猜测。不要假造选项或出处。给出简明可核验的解释，包含决定性题干线索、对应原理、结论。若有计算，列公式、代入数值与单位，检查小数和百分数换算。按实际选项说明最易混淆项，若题目未列选项则不能写字母或生成干扰项。严禁只重复答案或说符合题意。';
  function importHint(rows){
    const n=rows.filter(weak).length;
    return n?`<small class="quality-hint">${n} 道解析存在套话或数值疑点，入库后可在 AI 整理中心查看。</small>`:'';
  }
  function conflicts(q,raw,local){
    if(local){
      if(!same(q.material,local.material))return '共用材料与原文不符';
      if(q.kind!==local.kind)return '题型与原文识别结果不一致';
      if(!same(q.stem,local.stem)||q.opts.length!==local.opts.length||q.opts.some((o,i)=>!same(o,local.opts[i])))return '题干或选项未逐项对应原题';
      if(local.ans&&!same(q.ans,local.ans))return '原答案与模型答案不一致';
      if(q.ans&&!local.ans)return '原文没有可确认的答案';
      if(!same(q.exp,local.exp))return '原解析被改写或遗漏';
    }else{
      const text=norm(raw);
      if(q.exp&&!text.includes(norm(q.exp)))return '原解析无法对应';
      if(q.ans&&!q.opts.length&&!text.includes(norm(q.ans)))return '原文中未找到答案';
      if(q.ans&&q.opts.length&&!text.includes('答案:'+q.ans)&&!text.includes('【答案】'+q.ans))return '需核对原答案归属';
    }
    return '';
  }
  return {reason,finishOverview,checkAll,stopScan,absentChoices,conclusionIssue,optionLines,optionIssue,format,tagged,mark,disambiguate,weak,flags,risk,template,detail,importHint,critique,reviewCues,conflicts};
})();

