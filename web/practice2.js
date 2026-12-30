
'use strict';
const Practice2=(()=>{
  const {tag,chips,info}=Space;
  const current=()=>session.rows[idx],answer=()=>session.res[idx];
  let active=null,t0,anchor,selected='',pending;
  const reasons=['知识缺口','概念混淆','漏读条件','计算失误','改错答案','时间不够','不确定'];
  function pause(){if(active){active.elapsed=(active.elapsed||0)+Math.max(0,Math.round(performance.now()-t0));active=null}}
  function begin(){
    pause();
    if(document.hidden||page!=='练习'||answer().done||session.mode==='背题')return;
    t0=performance.now();active=answer();
  }
  document.addEventListener('visibilitychange',begin);
  function picked(q,r){
    if(q.kind!=='multi'){
      if(!r.first)r.first=r.v;
      else if((r.prev||r.first)!==r.v)r.changes=1+(r.changes||0);
    }else if(r.v.length<(r.prev||'').length)r.changes=1+(r.changes||0);
    r.prev=r.v;begin();
  }
  function record(q,r){
    const result={elapsed:r.elapsed||0,changes:r.changes||0,belief:r.belief??null,beliefMarked:r.belief!=null,...(r.trail?.length?{trail:r.trail.slice(-15)}:{})};
    if(q.opts.length)result.choice=r.v;
    if(r.first){result.first=r.first;result.firstOK=C.graded(q,r.first);r.firstOK=result.firstOK}
    if(r.points)result.points=r.points;
    return result;
  }
  function splitText(q){
    const s=q.stem.replace(/\r\n?/g,'\n');
    if(q.material&&s.startsWith(q.material)&&s.length>q.material.length)return [q.material,s.slice(q.material.length).trim()];
    const i=Math.max(...['\n','。','！','？','；'].map(k=>s.lastIndexOf(k,s.length-2)));
    return i>0&&s.length-i<150?[s.slice(0,i+1).trim(),s.slice(i+1).trim()]:[s,''];
  }
  function mark(el,q,auto){
    const terms=[...new Set([...(q.highlights||[]),...(auto?q.keywords||[]:[])])].filter(s=>s&&s.length<=100);
    if(!terms.length||!el)return;
    const rex=new RegExp(terms.sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'gu');
    const it=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),nodes=[];while(it.nextNode())nodes.push(it.currentNode);
    for(const node of nodes){
      const text=node.data;let start=0,out=document.createDocumentFragment();
      for(const m of text.matchAll(rex)){out.append(text.slice(start,m.index));const e=document.createElement('mark');e.textContent=m[0];out.append(e);start=m.index+m[0].length}
      if(start){out.append(text.slice(start));node.replaceWith(out)}
    }
  }
  function mount(main,at=null){
    const preview=Number.isInteger(at);
    if(!preview){$('v-pop')?.remove();begin()}
    const q=preview?session.rows[at]:current(),r=preview?session.res[at]:answer(),p=Space.pref(),reader=main.querySelector('.q-reader'),title=reader.querySelector('.q-title');
    if(!title)return;
    const large=(innerHeight<660&&q.stem.length>=140)||q.stem.length>=215||q.material?.length>=95||q.images.length&&q.stem.length>90;
    const split=r.split??(p.split==='always'||p.split!=='never'&&large);
    if(large||split||r.split!==undefined){
      const jump=main.querySelector('.jump-label');
      jump.insertAdjacentHTML('beforebegin',btn(split?'整页':'双区','Practice2.toggle()','v-toggle'));
      if(split){
        const [source,prompt]=splitText(q),wrap=document.createElement('div');
        wrap.className='v-split';main.classList.add('v-case');reader.before(wrap);
        wrap.innerHTML=`<article aria-label="病例资料" tabindex="0" class="v-source"><div>${esc(source)}</div></article><div class="v-bar"><div class="v-reading"><span class="v-hint"></span></div><div role="separator" aria-label="调整两区大小" tabindex="0" aria-valuemin="24" aria-valuemax="76"><i></i><span class="v-reset" role="status"></span></div>${btn('展开','Practice2.expand(this)','v-expand')}</div>`;
        const pane=wrap.firstChild;
        for(const el of reader.querySelectorAll(':scope > img'))pane.append(el);
        if(prompt){title.textContent=prompt;title.classList.add('v-prompt')}else title.remove();
        wrap.append(reader);setBar(wrap,r);if(anchor?.source===source)pane.scrollTop=anchor.top;
        if(!preview)anchor={source,top:pane.scrollTop};
        if(!preview)pane.onscroll=()=>{if(anchor?.source===source)anchor.top=pane.scrollTop};
        if(!Modes34.paper(session))mark(pane,q,(r.done||session.mode==='背题'||state.hints30===true)&&state.hints30!==false);
      }
    }
    if(!Modes34.paper(session)){
      mark(title,q,(r.done||session.mode==='背题'||state.hints30===true)&&state.hints30!==false);mark(reader.querySelector('.breakdown'),q,true);
      if(session.mode==='先回忆'&&!r.revealed&&!r.done&&q.opts.length){
        reader.querySelector('.sheet').hidden=true;
        const action=main.querySelector('.q-move button');action.textContent='查看选项';action.onclick=reveal;
      }
    }
    if(+p.font0)main.querySelectorAll('.q-title,.v-source').forEach(e=>e.style.setProperty('font-size',p.font0+'px','important'));
    if(+p.font1)reader.style.setProperty('--option',p.font1+'px','important');
    if(+p.font2)main.querySelectorAll('.q-feedback p,.breakdown,.breakdown p').forEach(e=>e.style.setProperty('font-size',p.font2+'px','important'));
  }

  function reveal(){answer().revealed=true;Practice30.change();quiz(true)}
  function expand(el){
    const wrap=el.closest('.v-split'),pane=wrap.querySelector('.v-source');
    const rect=pane.getBoundingClientRect(),bar=wrap.querySelector('.v-bar'),prev=bar.getBoundingClientRect();
    const full=wrap.classList.toggle('expanded');el.textContent=full?'收起':'展开';
    el.setAttribute('aria-expanded',String(full));
    const move=document.querySelector('.q-move');move.inert=full;
    if(!Space.motion()||!pane.animate)return;
    const next=bar.getBoundingClientRect(),dx=prev.left-next.left,dy=prev.top-next.top;
    const timing={duration:325,easing:'cubic-bezier(.17,.8,.2,1)'};
    const slide='translate3d('+dx+'px,'+dy+'px,0)';
    for(const node of [pane,bar])node.getAnimations().forEach(a=>a.cancel());
    bar.animate([{transform:slide},{transform:'none'}],timing);
    if(full){
      const now=pane.getBoundingClientRect();
      pane.animate([{clipPath:'inset(0px '+Math.max(0,now.width-rect.width)+'px '+Math.max(0,now.height-rect.height)+'px 0px)'},{clipPath:'inset(0px 0px 0px 0px)'}],timing);
    }else{
      for(const node of [wrap.querySelector('.q-reader'),move])node.animate([{transform:slide,opacity:0},{transform:'none',opacity:1}],timing);
    }
  }
  function setBar(wrap,r){
    const bar=wrap.querySelector('[role=separator]');
    const length=wrap.firstElementChild.textContent.length,items=wrap.querySelectorAll('.sheet>.opt').length;
    const isRow=()=>getComputedStyle(wrap).flexDirection==='row';
    const initial=()=>{
      if(isRow())return Math.min(56,44+Math.round(length/112));
      if(r.done)return 27;
      const share=innerHeight<695?28:innerHeight<790?33:42;
      return share+(length>610?6:length<180?-4:0)+(items<4?4:items>5?-5:0);
    };
    const reset=bar.querySelector('.v-reset');
    let pct,limit=76;
    function measure(){
      // Keep enough room to reach choices and the submit row, including
      // when a saved manual ratio is restored on a smaller display.
      const row=isRow(),extent=row?wrap.clientWidth:wrap.clientHeight;
      limit=extent?Math.max(24,Math.min(76,Math.floor(100*(1-(row?230:162)/extent)))):76;
      bar.setAttribute('aria-valuemax',limit);
      bar.setAttribute('aria-orientation',row?'vertical':'horizontal');
    }
    function update(n,manual=false){
      pct=Math.round(Math.min(limit,Math.max(24,n)));
      wrap.style.setProperty('--ratioV',pct+'%');
      bar.setAttribute('aria-valuenow',pct);
      bar.setAttribute('aria-valuetext','病例资料占 '+pct+'%');
      wrap.closest('main')?.style.setProperty('--splitShare',pct+'%');
      if(manual){state.pane=pct;reset.textContent=''}
    }
    measure();update(+state.pane||initial());
    const pane=wrap.firstElementChild;
    // Size from actual line wrapping after fonts, extra controls and images
    // have landed. Refit a rotated screen without moving the reading anchor.
    const reader=wrap.querySelector('.q-reader'),last=reader.querySelector('.sheet>.opt:last-child');
    const autoFit=(resized=false)=>{
      if(!wrap.isConnected||state.pane||!last||r.done||reader.scrollTop>2||(!resized&&pane.scrollTop>2)||!wrap.clientHeight||
        getComputedStyle(wrap).flexDirection!=='column'||wrap.classList.contains('expanded'))return;
      const controls=reader.querySelector('.confidence-wrap summary');
      const end=(controls||last).getBoundingClientRect().bottom,limits=reader.getBoundingClientRect();
      if(end<limits.top||last.offsetHeight===0)return;
      const slack=limits.bottom-end-9,spare=Math.max(0,pane.scrollHeight-pane.clientHeight);
      const dy=Math.min(slack,spare);
      if(Math.abs(dy)>wrap.clientHeight*.014)update(Math.min(61,pct+Math.round(100*dy/wrap.clientHeight)));
    };
    autoFit();
    requestAnimationFrame(()=>autoFit());
    pane.querySelectorAll('img').forEach(img=>img.addEventListener('load',()=>autoFit(),{once:true}));
    const hint=wrap.querySelector('.v-hint');
    wrap.querySelector('.v-expand').setAttribute('aria-expanded','false');
    function more(){
      const over=pane.scrollHeight>pane.clientHeight+8;
      const below=over&&pane.scrollHeight-pane.clientHeight-pane.scrollTop>8;
      pane.classList.toggle('more-below',below);
      pane.classList.toggle('more-above',pane.scrollTop>8);
      const note=below?'还有下文':over?'已读完':'';
      if(hint.textContent!==note)hint.textContent=note;
    }
    pane.addEventListener('scroll',more,{passive:true});requestAnimationFrame(more);
    let feedback;
    function refit(){
      measure();update(+state.pane||initial());
      if(!state.pane)autoFit(true);
    }
    bar.addEventListener('resetcase',()=>{
      refit();more();clearTimeout(feedback);
      reset.textContent='已重置';
      feedback=setTimeout(()=>{reset.textContent=''},1050);
    });
    if(window.ResizeObserver){
      let w=wrap.clientWidth,h=wrap.clientHeight,frame;
      const watcher=new ResizeObserver(()=>{
        if(!wrap.isConnected){watcher.disconnect();cancelAnimationFrame(frame);return}
        if(!wrap.classList.contains('expanded')&&(w!==wrap.clientWidth||h!==wrap.clientHeight)){
          w=wrap.clientWidth;h=wrap.clientHeight;
          cancelAnimationFrame(frame);
          frame=requestAnimationFrame(()=>{if(wrap.isConnected&&!drag)refit()});
        }
        more();
      });
      watcher.observe(wrap);watcher.observe(pane);
    }
    // Preserve the initial distance to the handle, even when grabbing
    // the edge of its hit area. A tap must not lock the automatic layout.
    let lastTap=0,drag=null;
    function finish(e){
      if(!drag||drag.id!==e.pointerId)return;
      const {moved,x,y}=drag;drag=null;
      more();
      if(moved){lastTap=0;save();return}
      if(e.type==='pointerup'&&e.pointerType==='touch'&&Math.hypot(x-e.clientX,y-e.clientY)<9){
        const t=performance.now();if(lastTap>0&&t-lastTap<370){lastTap=0;resetSplit()}else lastTap=t;
      }else lastTap=0;
    }
    bar.onpointerup=bar.onpointercancel=bar.onlostpointercapture=finish;
    bar.ondblclick=()=>{if(wrap.isConnected)resetSplit()};
    bar.title='拖动调整，双击恢复自动分区';
    bar.onpointerdown=e=>{
      if(drag||e.button!==0)return;
      const box=wrap.getBoundingClientRect(),row=getComputedStyle(wrap).flexDirection==='row';
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,pct,row,size:row?box.width:box.height,moved:false};
      bar.setPointerCapture(e.pointerId);e.preventDefault();
    };
    bar.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId||!drag.size)return;
      const d=drag.row?e.clientX-drag.x:e.clientY-drag.y;
      if(!drag.moved&&Math.abs(d)<4)return;
      drag.moved=true;
      update(drag.pct+100*d/drag.size,true);
    };
    bar.onkeydown=e=>{if(e.key==='Home'){e.preventDefault();e.stopPropagation();resetSplit();return}if(e.key.startsWith('Arrow')){e.stopPropagation();e.preventDefault();update(pct+(/Down|Right/.test(e.key)?4:-4),true)}};
  }
  function resetSplit(){
    delete state.pane;save();
    if(!$('overlay').hidden)quiz(true);
    document.querySelector('main .v-bar [role=separator]')?.dispatchEvent(new Event('resetcase'));
  }
  function toggle(){const r=answer();r.split=!document.querySelector('.v-split');Practice30.change();quiz(true);document.querySelector('.q-reader').scrollTop=0}
  function feedback(q,r){
    const next=missing(q)?btn('前往核对',`checkQuestion(${Q.indexOf(q)})`,'v-tag'):r.ok===false?tag('记录错因','Practice2.reason()'):tag('制卡','Deck.edit(-1,true)');
    return `<div class="v-feedback">${chips([next,btn('翻课本','Library30.fromPractice()','v-tag lib30-go'),tag('更多解析工具','Practice2.tools()')])}</div>`;
  }
  function tools(){
    const q=current(),i=Q.indexOf(q);
    modal('解析工具',Space.list(
      Space.row('作答轨迹','查看改选与把握度','Practice30.trace('+i+')','clock'),
      Space.row('笔记',q.note?'查看和补充':'写下本题的易错点','notes()','pen'),
      Space.row('制成记忆卡','加入复习','Deck.edit(-1,true)','tab'),
      Space.row('关联资料','查找个人知识库','Vault.open(true)','题库'),
      Space.row(missing(q)?'前往核对':'标记答案问题','请对照原题再确认',missing(q)?`checkQuestion(${i})`:'flagAnswer()','tick'))+
      `<h3>AI 辅助</h3>${Space.info('调用模型会消耗额度。可先查看原解析与资料。')}`+
      Space.list(Space.row('深度解析','原题检查与补充','Clinic.inspect()','sparkle'),
      Space.row('随题追问','围绕这道题提问','Tutor.open()','search'),
      valid(q)&&!q.images.length?Space.row('同类题','根据原题生成练习','Coach.variants(session.rows[idx])','grid'):'',
      q.ans?Space.row('重新生成本题解析','只处理当前题目','Ai30.renew()','practice'):''));
  }
  function menu(q,end){
    const reset=state.pane&&document.querySelector('.v-split')?btn('恢复自动分区比例','Practice2.resetSplit()','list-item'):'';
    return reset+(end?'':btn(icon('sparkle',19)+'随题提示','hint()','list-item')+btn(icon('tick',19)+(q.mastered?'取消掌握标记':'标为已掌握'),'Study.clearMastery()','list-item'))+
      `<details class="tool-group"><summary>阅读与显示</summary>
        ${end?'':btn(state.focus30?'退出简洁练习':'简洁练习','Everyday30.focus()','list-item')+btn('双区 / 整页','Practice2.toggle()','list-item')+btn(state.hints30===true?'关闭关键词提示':'作答时显示关键词','state.hints30=state.hints30!==true;save();quiz(true)','list-item')+btn('朗读本题','Flow.speak()','list-item')}
        ${btn('分区字号与外观','Space.style()','list-item')+btn(Flow.prefs().focus?'退出沉浸':'沉浸阅读','Flow.focus()','list-item')+btn('阅读与交互','Flow.options()','list-item')}
      </details>`;
  }
  function reason(){
    const q=current(),x=state.log.findLast(t=>t.id===q.id&&!t.ok);
    if(!x)return toast('这道题还没有错题记录');
    const tips=[x.firstOK?'初选正确，后来改错':x.changes?'提交前改过答案':'',x.belief?'作答时信心不足':'',x.elapsed>90000?'用时超过 90 秒':''].filter(Boolean);
    modal('这次为什么错了？',info(tips.join(' · ')||'选择最符合的一项，也可以稍后记录。')+chips(reasons.map((k,i)=>tag((x.reason===k?'✓ ':'')+k,`Practice2.reasonSave(${i})`)))+wide('让 AI 分析本次选择','Clinic.inspect("错因")'));
  }
  function reasonSave(i){const x=state.log.findLast(t=>t.id===current().id&&!t.ok);if(x)x.reason=reasons[i];save();dismiss();toast('已记录 · '+reasons[i])}
  function rubric(q){
    const parts=q.ans.split(/[\n；;]+|(?=[①-⑨])/).filter(x=>x.trim()).slice(0,80);
    return parts.map(x=>`<label class="v-check"><input type="checkbox" class="point" onchange="Practice2.points()">${esc(x)}</label>`).join('')+`<small id="points">逐项勾选后自行判断，不自动给分</small>${wide('AI 逐点比对','Clinic.inspect("简答")')}`;
  }
  function points(){
    const x=document.querySelectorAll('.point:checked').length+'/'+document.querySelectorAll('.point').length;answer().points=x;$('points').textContent='已覆盖 '+x+' 项';
  }
  document.addEventListener('selectionchange',()=>{
    clearTimeout(pending);
    pending=setTimeout(()=>{
      const s=getSelection();$('v-pop')?.remove();
      if(!s?.rangeCount||s.isCollapsed||Modes34.paper(session)||page!=='练习'||!$('overlay').hidden||!s.anchorNode?.parentElement?.closest('.v-source,.q-title,.breakdown'))return;
      const value=s.toString().trim();if(!value||value.length>100)return;
      selected=value;
      const e=document.createElement('button');e.id='v-pop';e.textContent='固定 · 重点 · 笔记';e.onpointerdown=ev=>ev.preventDefault();e.onclick=()=>term(selected);document.body.append(e);
    },200);
  });
  function term(word=''){
    $('v-pop')?.remove();modal('划重点与查词',Space.field('选中题干文字或输入词语',`<input id="vWord" maxlength="100" value="${esc(word)}" oninput="Vault.lookup(this.value)">`)+chips([tag('划重点 / 取消','Practice2.highlight()'),document.querySelector('.v-source')?tag('临时固定','Practice30.pin()'):'',tag('添加笔记',"Practice30.useWord('note')"),tag('复制',"Practice30.useWord('copy')"),tag('AI 释义','Clinic.term()'),tag('易混点对照','Vault.compare()')])+chips((current().highlights||[]).map(x=>tag(esc(x),`Practice2.term(${JSON.stringify(x)})`)))+'<div id="terms"></div>');Vault.lookup(word);
  }
  function highlight(){
    const t=$('vWord').value.trim(),q=current();if(!t||!(q.stem+q.exp).includes(t))return toast('请输入题干或解析中的原词');
    const h=new Set(q.highlights);if(h.has(t))h.delete(t);else if(h.size>=60)return toast('每题最多 60 处重点');else h.add(t);
    q.highlights=[...h];save();quiz(true);
  }
  function capture(){const pane=document.querySelector('.v-source');if(pane&&anchor)anchor.top=pane.scrollTop}
  return {capture,mount,expand,toggle,resetSplit,feedback,tools,menu,pause,picked,record,reason,reasonSave,rubric,points,reveal,term,highlight};

})();
