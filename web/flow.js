'use strict';
// A packet is indivisible. An explicit limit is an upper bound, never a request to split a case.
const Flow=(()=>{
  const prefs=()=>state.reading||{};
  function packets(rows){
    let last,groups=[];
    for(const q of rows){
      const material=q.material?.split(/\n(?:补充资料|新增资料|进一步检查|补充病史|新资料|病情变化)[:：]/)[0];
      const key=q.caseTag||material;
      if(!key||key!==last)groups.push([]);
      groups.at(-1).push(q);last=key;
    }
    return groups;
  }
  function assemble(rows,random,limit=0,exam=false){
    let sets=packets(rows);
    if(exam)sets=sets.filter(g=>g.every(q=>valid(q)&&q.opts.length));
    if(random&&sets.length>1){
      Study.shuffle(sets);
      // A two-question quiz should not look unchanged half the time.
      let i=0;
      if((!limit||limit>=rows.length)&&sets.every(g=>g.every(q=>rows[i++]===q))){
        sets.push(...sets.splice(0,1+Math.floor(Math.random()*(sets.length-1))));
      }
    }
    const chosen=[];
    for(const g of sets)if(!limit||chosen.length+g.length<=limit)chosen.push(...g);
    return chosen;
  }
  // One projection only. Match complete references instead of replacing
  // individual Latin characters in scientific names or previously mapped text.
  const letter='[A-ZＡ-Ｚ]',group=letter+'(?:(?:[ \\t]*[,，、与和及或+][ \\t]*|[ \\t]*)'+letter+'){0,25}';
  const explicit=new RegExp('((?:正确答案|本题答案|参考答案|答案|故选|应选|本题选|因此选|所以选|选择|排除|选项)(?:应为|就是|是|为|择)?[ \\t]*[：:]?[ \\t]*(?:选项)?[ \\t]*)('+group+')(?![A-Za-zＡ-Ｚ0-9型类组细蛋])|(?<![A-Za-zＡ-Ｚ0-9])('+group+')(?=选项|项|正确|错误|不对|符合|不符|为正确|为错误|应排除|不应选|应选|为答案)|(^|[\\n；;。]|【选项辨析】)([ \\t]*[（(]?)('+letter+')(?=(?:项)?[ \\t]*[：:.．、）)])','gu');
  function project(text,r){
    if(!r.order)return text;
    const abc=C.ABC.slice(0,r.order.length);
    function mapped(s,sort){
      const keys=s.normalize('NFKC').replace(/[^A-Z]/g,'');
      if([...keys].some(k=>!abc.includes(k)))return s;
      if(sort&&keys.length===s.length&&new Set(keys).size===keys.length)return Study.letters(r,keys);
      return s.replace(/[A-ZＡ-Ｚ]/gu,k=>Study.letters(r,k.normalize('NFKC')));
    }
    return text.replace(explicit,(whole,prefix,key,suffix,sep,space,tag,offset)=>{
      if(key)return prefix+mapped(key,/答案|[应故此以题]选/.test(prefix));
      if(suffix){
        if(/(?:维生素|凝血因子|免疫球蛋白|蛋白|抗原|抗体|酶|因子|激素)[ \t]*$/.test(text.slice(Math.max(0,offset-10),offset)))return whole;
        return mapped(suffix,false);
      }
      return sep+space+mapped(tag,false);
    });
  }
  function explain(q,r){
    if(!r.order)return esc(q.exp);
    const legend=r.order.map((k,i)=>C.ABC[k]+' → '+C.ABC[i]).join('　');
    return esc(project(q.exp,r))+'<details class="original"><summary>查看原文与字母对照</summary><small>原题 → 当前　'+legend+'</small><p>'+esc(q.exp)+'</p></details>';
  }
  function buzz(kind='tap'){
    if(prefs().haptic===false)return;
    try{
      const ios=window.webkit?.messageHandlers?.ydxFeel;
      if(ios)ios.postMessage(kind);
      else if(window.YdxAndroid?.feel)YdxAndroid.feel(kind);
      else if(kind!=='tap')navigator.vibrate?.(kind==='wrong'?[14,50,14]:14);
    }catch{}
  }
  const check=(k,l,def=false)=>`<label class="switch">${l}<input id="flow-${k}" type="checkbox" ${(prefs()[k]??def)?'checked':''}></label>`;
  const list=(id,label,arr)=>`<label>${label}<select id="flow-${id}">${arr.map(([n,t])=>`<option value="${n}" ${(prefs()[id]??(id==='theme'?'system':null))===n?'selected':''}>${t}</option>`).join('')}</select></label>`;
  function options(){
    modal('阅读与交互',`<div class="fields">
      ${list('theme','外观',[['mist','雾白'],['paper','暖纸'],['dark','夜读'],['system','跟随系统']])}
      ${list('font','阅读字体',[['auto','系统'],['song','宋体'],['sans','黑体']])}
      ${list('line','行距',[['auto','默认'],['tight','紧凑'],['room','舒展']])}
      ${list('size','字号',[['normal','标准'],['compact','小字'],['large','大字']])}
      </div>${check('focus','沉浸阅读')+check('swipe','左右滑动切题',true)+check('pageSwipe','左右滑动切换栏目',true)+check('auto','答对后自动下一题')+check('haptic','触觉反馈',true)}
      <small>开启减少动态效果时，自动跳过开屏。</small><small>长按排除选项，再点取消排除。答对后停留 1.8 秒，滚动阅读会取消自动切题。考试时不自动跳题。</small><details><summary>外接键盘与电脑</summary><small>按字母选择对应选项，左右方向键切题。练习时可用回车提交或前往下一题。输入文字或打开面板时暂停快捷键。</small></details>
      ${big('保存偏好','Flow.savePrefs()')}`);
    $('flow-size').value=state.textSize||'normal';
  }
  function savePrefs(){
    const p=state.reading={};
    for(const k of ['theme','line','font','size'])p[k]=$('flow-'+k).value;
    for(const k of ['focus','auto','swipe','pageSwipe','haptic'])p[k]=$('flow-'+k).checked;
    state.display41=true;state.textSize=p.size;save();style();render();buzz('ok');
  }
  function style(){
    const p=prefs(),root=document.documentElement;
    const night=window.YdxAndroid?.night41?.()??matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.tone=!p.theme||p.theme==='system'?(night?'dark':'mist'):p.theme;
    root.style.colorScheme=root.dataset.tone==='dark'?'dark':'light';
    Display41.sync();
    root.dataset.font=p.font||'auto';root.dataset.spacing=p.line||'auto';
    root.classList.toggle('focus-mode',!!p.focus);
    appearance();
  }
  function appearance(){
    const tone=document.documentElement.dataset.tone,p=prefs();
    const panel=document.querySelector('#overlay>.g35-sheet');
    const sky=Number(panel?.dataset.sky),run=panel?.querySelector('#g35')?.dataset.view==='timer';
    let top,bottom;
    if(panel&&[0,1,2].includes(sky)){
      top=[0x85cce1,0xa096d0,0x0d1e42][sky];
      bottom=run&& !matchMedia('(min-width:660px) and (min-aspect-ratio:1/1)').matches?
        (panel.classList.contains('g-quiet')?[0x217783,0x50587d,0x0e2749]:[0x103e57,0x203c57,0x092a45])[sky]:
        sky===2||tone==='dark'?0x132329:sky===1?0xfffbf6:0xfbfcf9;
      if(matchMedia('(min-width:730px)').matches){
        // The tablet sheet floats above the original, dimmed page.
        top=bottom=undefined;
      }
    }
    document.querySelector('meta[name=theme-color]')?.setAttribute('content',top!=null?'#'+top.toString(16).padStart(6,'0'):tone==='dark'?'#101317':tone==='paper'?'#f7f3eb':'#f4f6f9');
    try{
      window.webkit?.messageHandlers?.ydxAppearance?.postMessage({tone,auto:!p.theme||p.theme==='system',...(top==null?{}:{top,bottom,night:sky===2})});
      window.YdxAndroid?.appearance?.(top==null?tone:[tone,top,bottom].join("|"));
    }catch{}
  }
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',style);
  let timer,armed,silent,advance;
  const cancel=()=>{clearTimeout(timer);Motion.release(armed);armed=null};
  const pause=()=>clearTimeout(advance);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();cancel();stopReading()}});
  document.addEventListener('pointerdown',e=>{
    pause();cancel();silent=null;
    const el=e.target.closest('.q-reader');if(!el||page!=='练习'||e.button!==0||!e.isPrimary||e.target.closest('textarea,input,details,canvas,.formula'))return;
    const option=e.target.closest('.opt');
    const a=armed={x:e.clientX,y:e.clientY,id:e.pointerId,el,option,idx,session};
    if(!option||session.res[idx].done||session.mode==='背题'||session.mode==='逐项判断')return;
    timer=setTimeout(()=>{
      if(a!==armed||a.idx!==idx||session!==a.session||!option.isConnected)return;
      const r=session.res[idx],j=Study.src(r,[...option.parentElement.children].indexOf(option)),c=C.ABC[j];
      if(r.v.includes(c)){toast('已选答案不能排除');cancel();return}
      r.excluded=(r.excluded||'').includes(c)?r.excluded.replace(c,''):(r.excluded||'')+c;
      option.classList.toggle('excluded',r.excluded.includes(c));option.setAttribute('aria-description',r.excluded.includes(c)?'已排除':'');
      Practice30.change();silent={option,time:Date.now()};buzz('select');cancel();
    },460);
  },{passive:true});
  document.addEventListener('pointermove',e=>{
    if(!armed||e.pointerId!==armed.id)return;
    const dx=e.clientX-armed.x,dy=e.clientY-armed.y;
    if(Math.abs(dx)>8||Math.abs(dy)>8)clearTimeout(timer);
    if(!armed.lock&&Math.abs(dy)>19&&Math.abs(dy)>Math.abs(dx))return cancel();
    if(prefs().swipe!==false)Motion.follow(armed,dx,dy);
  },{passive:true});
  document.addEventListener('pointercancel',cancel);
  window.addEventListener('blur',cancel);
  document.addEventListener('pointerup',e=>{
    const a=armed;if(!a||a.id!==e.pointerId)return;
    clearTimeout(timer);armed=null;
    const dx=e.clientX-a.x,dy=e.clientY-a.y,to=idx+(dx<0?1:-1);
    const ok=idx===a.idx&&session===a.session&&a.el.isConnected&&prefs().swipe!==false&&session.rows[to]&&Math.abs(dx)>=65&&Math.abs(dx)>=Math.abs(dy)*1.65;
    if(a.lock||ok)silent={option:a.el,time:Date.now()};
    Motion.release(a,!!ok);
    if(ok)jump(to);
  });
  document.addEventListener('contextmenu',e=>{if(e.target.closest('.opt'))e.preventDefault()});
  document.addEventListener('click',e=>{
    if(silent&&Date.now()-silent.time<500&&silent.option.contains(e.target)){
      e.preventDefault();e.stopImmediatePropagation();
    }
    silent=null;
  },true);
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||
        page!=='练习'||!session||!$('overlay').hidden||$('opening')||
        e.target.closest?.('input,textarea,select,[contenteditable]'))return;
    const q=session.rows[idx],r=session.res[idx];
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();jump(idx+(e.key==='ArrowRight'?1:-1));return;
    }
    if(e.key==='Enter'&&!e.target.closest?.('button,summary,a')){
      if(Modes34.paper(session)){
        e.preventDefault();
        if(idx+1<session.rows.length)jump(idx+1);else handIn();
        return;
      }
      e.preventDefault();
      if(r.done||session.mode==='背题'){if(idx+1<session.rows.length)jump(idx+1)}
      else if(r.v.trim())submit();
      return;
    }
    if(!r.done&&session.mode!=='背题'&&session.mode!=='防背答案'&&/^[a-z]$/i.test(e.key)&&q.opts.length){
      if(session.mode==='先回忆'&&!r.revealed)return;
      const i=C.ABC.indexOf(e.key.toUpperCase());
      if(i<q.opts.length){
        e.preventDefault();pick(C.ABC[Study.src(r,i)]);
      }
    }
  });
  function next(){
    const i=idx,r=session.res[i],s=session;
    buzz(r.ok==null?'tap':r.ok?'ok':'wrong');
    pause();
    if(!prefs().auto||!r.ok||s.end||!s.rows[i+1])return;
    const reader=document.querySelector('.q-reader');
    reader?.addEventListener('wheel',pause,{once:true});reader?.addEventListener('touchstart',pause,{once:true});
    advance=setTimeout(()=>{if(page==='练习'&&idx===i&&s===session&&$('overlay').hidden&&!document.hidden)jump(i+1)},1800);
  }
  function focus(){state.reading={...prefs(),focus:!prefs().focus};style();save();quiz(true)}
  function stopReading(){try{window.speechSynthesis?.cancel();window.YdxAndroid?.readText('');window.webkit?.messageHandlers?.ydxSpeech?.postMessage('')}catch{}}
  function speak(){
    const q=session.rows[idx],r=session.res[idx];
    const t=[q.stem,...q.opts.map((_,i)=>C.ABC[i]+'。'+q.opts[Study.src(r,i)])].join('。');
    dismiss();stopReading();
    if(window.webkit?.messageHandlers?.ydxSpeech)window.webkit.messageHandlers.ydxSpeech.postMessage(t);
    else if(window.YdxAndroid?.readText)YdxAndroid.readText(t);
    else if(window.speechSynthesis){const u=new SpeechSynthesisUtterance(t);u.lang='zh-CN';u.rate=.94;speechSynthesis.speak(u)}
    else return toast('此设备没有可用的朗读服务');
    toast('正在朗读，切换题目或点更多可停止');
  }
  function mix(){
    modal('跨科组卷',`<small>勾选题库。考试只纳入可计分客观题，病例按组保留。答题记录回到原题库。</small>${state.banks.map((x,i)=>`<label class="switch">${esc(x.name)} · ${x.rows.length} 题<input class="mix-bank" type=checkbox value="${i}" ${i===state.i?'checked':''}></label>`).join('')}${big('配置考试','Flow.mixed(true)')}${btn('混合练习','Flow.mixed(false)','soft')}`);
  }
  function mixed(exam){
    const rows=[...document.querySelectorAll('.mix-bank:checked')].flatMap(x=>state.banks[+x.value].rows);
    if(!rows.length)return toast('请至少选一个题库');
    if(exam)Study.config(true,rows);else start('随机',0,rows);
  }
  function review(id){
    const i=state.banks.findIndex(x=>x.rows.some(q=>q.id===id));
    if(i<0)return;
    state.i=i;b=state.banks[i];Q=b.rows;save();checkQuestion(Q.findIndex(q=>q.id===id));
  }
  function find(){
    modal('全局搜题',`<input type="search" id="omni" placeholder="输入题干、章节、选项、解析或笔记" oninput="Flow.results()" autocomplete="off"><div id="hits"></div>`);
    results();$('omni').focus();
  }
  function results(){
    const s=$('omni').value.trim().toLowerCase(),hits=[];
    let count=0;
    state.banks.forEach((bank,k)=>bank.rows.forEach((q,i)=>{
      if(![q.stem,...q.opts,q.section,q.note,q.exp,bank.name,bank.folder].join(' ').toLowerCase().includes(s))return;
      count++;if(hits.length<60)hits.push(btn(`<span><small>${esc(bank.name)} · ${esc(q.n)}</small>${esc(q.stem.slice(-90))}</span>`,`choose(${k});start('定位',${i})`,'list-item'));
    }));
    $('hits').innerHTML=`<small>${count} 道题${count>60?'，仅显示前 60 道，输入更多关键词可缩小范围':''}</small>`+hits.join('');
  }
  return {packets,assemble,explain,project,options,savePrefs,prefs,style,appearance,buzz,next,pause,focus,speak,stopReading,mix,mixed,review,find,results};
})();
