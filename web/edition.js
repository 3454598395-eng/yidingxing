'use strict';
// Small actions for the study surfaces. The scrub preview never mutates an answer.
const Edition=(()=>{
  const can=()=>Space.motion()&&typeof Element.prototype.animate==='function';
  const spring='cubic-bezier(.19,.82,.23,1)';
  const play=(el,frames,d=280,easing=spring)=>can()&&el?.animate?.(frames,{duration:d,easing});
  const money=(n,t)=>n.toLocaleString('zh-CN')+t;
  let previous=null,activeScrub=null;
  function remember(to){
    if(Math.abs(to-idx)>1&&session.rows[to])previous={from:idx,at:to,s:session};
  }
  function nextPending(){
    for(let n=1;n<=session.rows.length;n++){
      const at=(idx+n)%session.rows.length,r=session.res[at];
      if(!r.done&&!Cards32.started(r))return at;
    }
    return -1;
  }
  function navigator(){
    const next=nextPending(),stars=session.rows.filter(q=>q.star).length;
    const back=previous?.s===session&&previous.at===idx&&previous.from!==idx;
    return `<div class="fast-jump">
      <form onsubmit="event.preventDefault();Edition.seek(this.elements.position.value)">
       <input aria-label="直接跳到题号" name="position" inputmode="numeric" type="number" placeholder="输入题号" min="1" max="${session.rows.length}" required>
       <button type="submit">跳转 ${icon('arrow',17)}</button>
      </form>
      <div class="jump-pills">${next>=0&&next!==idx?btn('下一道未答','jump('+next+')'):''}
      ${stars?btn('只看收藏 · '+stars,'Edition.starred()'):''}
      ${back?btn('回到第 '+(previous.from+1)+' 题','jump('+previous.from+')'):''}</div></div>`;
  }
  function seek(value){
    const to=Number(value)-1;
    if(!Number.isInteger(to)||!session.rows[to])return toast('请输入 1 到 '+session.rows.length+' 的题号');
    if(to===idx)dismiss();else jump(to);
  }
  function starred(at=0){
    const list=session.rows.map((q,i)=>q.star?i:-1).filter(i=>i!==-1);
    modal('本组收藏',btn(icon('back',14)+' 答题卡','cards()')+pageControls(at,list.length,50,'Edition.starred')+
    '<div class="cards">'+list.slice(at,at+50).map(i=>btn(i+1,'jump('+i+')',idx===i?'here':'')).join('')+'</div>');
  }
  function action(main,at,interactive=false){
    const button=main.querySelector('.q-move .primary'),r=session.res[at],q=session.rows[at];
    if(!button)return;
    const choosing=q.opts.length&&!r.done&&session.mode!=='背题'&&!Modes34.paper(session)&&!(session.mode==='先回忆'&&!r.revealed);
    const value=choosing&&r.v&&session.mode!=='防背答案'?Study.letters(r,r.v):'';
    let label=button.querySelector('.answer-indicator');
    const old=label?.textContent||'';
    if(!value){label?.remove();button.classList.remove('ready');return}
    if(!label){
      button.insertAdjacentHTML('afterbegin','<span class="answer-indicator" aria-hidden="true"></span>');
      label=button.firstElementChild;
    }
    button.classList.add('ready');
    label.textContent=value;
    if(interactive&&old!==value){
      play(label,[{transform:'translate3d(-9px,0,0) scale(.84)',opacity:0},{transform:'translate3d(1px,0,0) scale(1.04)',opacity:1,offset:.68},{transform:'none',opacity:1}]);
      if(!old)play(button,[{transform:'scale(.98)'},{transform:'none'}],230);
    }
  }
  function stop(){
    if(!activeScrub)return;
    const {node,bubble,old}=activeScrub;
    node.style.setProperty('--cursor',old);node.classList.remove('seeking');bubble.remove();
    activeScrub=null;
  }
  function track(main,at,preview){
    const progress=main.querySelector('.progress'),n=session.rows.length;
    if(!progress)return;
    const t=(at+1)/n;
    const meter=document.createElement('div');
    meter.className='journey';
    meter.style.setProperty('--cursor',String(t));
    meter.innerHTML='<i aria-hidden="true"><b></b><em></em></i>';
    meter.setAttribute('role','slider');
    meter.tabIndex=0;
    for(const [k,v] of Object.entries({'aria-label':'滑动定位题目','aria-valuenow':at+1,'aria-valuemin':1,'aria-valuemax':n,'aria-valuetext':`第 ${at+1} 题，共 ${n} 题`}))meter.setAttribute(k,v);
    progress.hidden=true;progress.after(meter);
    if(preview)return;
    const start=e=>{
      if(!e.isPrimary||e.button!==0||n<2||activeScrub)return;
      Flow.pause();meter.setPointerCapture(e.pointerId);
      const bubble=document.createElement('aside');bubble.className='scrub-info';bubble.ariaHidden='true';
      bubble.innerHTML='<b></b><small></small><p></p>';document.body.append(bubble);
      activeScrub={node:meter,id:e.pointerId,bubble,rect:meter.getBoundingClientRect(),s:session,from:at,target:-1,x:e.clientX,y:e.clientY,old:String(t)};
      meter.classList.add('seeking');move(e);
      play(bubble,[{transform:'translateY(-5px) scale(.96)',opacity:.1},{transform:'none',opacity:1}],190);
    };
    const move=e=>{
      const a=activeScrub;
      if(!a||a.id!==e.pointerId)return;
      const {rect,bubble}=a,ratio=Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width));
      a.cancel=Math.abs(e.clientY-a.y)>67;
      const dest=Math.max(0,Math.min(n-1,Math.ceil(ratio*n)-1));
      a.moved ||= Math.abs(e.clientX-a.x)>5;
      if(a.target===dest&&a.lastCancel===a.cancel)return;
      const prior=a.target;
      a.target=dest;a.lastCancel=a.cancel;
      const r=session.res[dest],q=session.rows[dest];
      meter.style.setProperty('--cursor',(dest+1)/n);
      bubble.style.top=Math.min(innerHeight-130,rect.bottom+6)+'px';
      const box=Math.min(innerWidth-32,322);
      bubble.style.left=Math.max(16,Math.min(innerWidth-box-16,rect.left+rect.width*ratio-box/2))+'px';
      bubble.style.width=box+'px';
      bubble.firstElementChild.textContent=a.cancel?'松开取消':'第 '+(dest+1)+' 题';
      bubble.querySelector('small').textContent=a.cancel?'':r.done?'已提交':r.v?'已作答':'未答';
      bubble.lastElementChild.textContent=a.cancel?'将手指移回进度条继续定位':q.stem.slice(0,110);
      if(prior>=0&&n<=28)Flow.buzz('tap');
    };
    meter.onpointerdown=start;meter.onpointermove=move;
    meter.onpointerup=meter.onpointercancel=meter.onlostpointercapture=e=>{
      const a=activeScrub;if(!a||e.pointerId!==a.id)return;
      stop();
      if(e.type==='pointerup'&&a.s===session&&idx===a.from&&a.node.isConnected&&a.moved&&!a.cancel&&a.target!==idx){Flow.buzz('select');jump(a.target)}
      else if(e.type==='pointerup'&&!a.moved&&!a.cancel&&a.node.isConnected)cards();
    };
    meter.onkeydown=e=>{
      const to={ArrowLeft:at-1,ArrowRight:at+1,ArrowUp:at+1,ArrowDown:at-1,Home:0,End:n-1}[e.key];
      if(to===undefined)return;
      e.preventDefault();e.stopPropagation();if(to>=0&&to<n&&to!==idx){jump(to);document.querySelector('.journey')?.focus({preventScroll:true})}
    };
    if(previous?.s!==session)previous=null;
  }
  function mount(main,area,at=idx,preview=false){
    if(!preview)stop();
    main.classList.add('edition');
    if(typeof Practice30!=='undefined')Practice30.mount?.(main,area,at,preview);
    if(typeof Ai30!=='undefined')Ai30.mount?.(main,area,at,preview);
    if(typeof Backup30!=='undefined')Backup30.mount?.(main,area,at,preview);
    if(typeof Studio30!=='undefined')Studio30.mount(main,area,at,preview);
    const header=main.querySelector(':scope>header.home-head');
    if(header&&area!=='首页'){
      const note={'题库':money(state.banks.length,' 份题库'),'资料':'我的书架','复习':'今日任务','我的':'学习记录','学习':'工具与计划'}[area];
      if(note&&header.firstChild?.nodeType===3){
        const heading=document.createElement('div');heading.className='nameplate';heading.textContent=area;
        header.firstChild.replaceWith(heading);
      }
    }
    if(area==='练习'){
      const q=session.rows[at];
      track(main,at,preview);action(main,at);
      const counter=main.querySelector('.q-counter');
      if(counter&&q.star)counter.dataset.saved='true';
      if(!Modes34.paper(session)&&(q.note||q.ink?.length)){
        const bar=main.querySelector('.q-number');
        bar?.insertAdjacentHTML('beforeend',btn(icon('pen',16),'notes()','quick-note'));
        bar?.lastElementChild.setAttribute('aria-label','打开本题笔记');
      }
      const feedback=main.querySelector('.q-feedback[role=status]');
      if(feedback){
        const result=feedback.querySelector('h3');
        const text=feedback.querySelector(':scope >p');
        if(text&&text.querySelector('br')){
          const values=Array.from(text.childNodes).filter(x=>x.nodeType===3).map(x=>x.textContent);
          if(values.length===2&&values.every(x=>x.includes('　'))){
            const lines=document.createElement('div');lines.className='verdict-detail';
            for(const v of feedback.classList.contains('ok')&&q.opts.length?values.slice(1):values){
              const row=document.createElement('div'),key=document.createElement('span'),val=document.createElement('span');
              key.textContent=v.slice(0,v.indexOf('　'));
              val.textContent=v.slice(v.indexOf('　')+1);
              row.append(key,val);lines.append(row);
            }
            text.replaceWith(lines);
          }
        }
        const mark=feedback.classList.contains('ok')?'tick':feedback.classList.contains('bad')?'x':'pen';
        result?.insertAdjacentHTML('afterbegin','<i class="verdict">'+icon(mark,16)+'</i>');
      }
      return;
    }
    if(area==='我的'||area==='首页'){
      const land=main.querySelector('.profile .landscape,.folio-focus .landscape,.first-print .landscape');
      if(land)land.classList.add('frontispiece');
    }
    if(area==='资料'&&!main.querySelector('#reader')){
      const box=main.querySelector('#shelf .s-head');
      if(box)box.insertAdjacentHTML('afterbegin','<i class="magnifier">'+icon('search',19)+'</i>');
    }
    if(area==='复习'){
      const tools=main.querySelector('.v-chips');
      if(tools&&main.querySelector('.review-tools'))main.querySelector('.review-tools').after(tools);
    }
    if(area==='题库'){
      const label=main.querySelector('.d-section-head');
      if(label)label.insertAdjacentHTML('beforeend','<small>'+money(state.banks.reduce((n,b)=>n+b.rows.length,0),' 题')+'</small>');
    }
  }
  function roll(main,start,timing){
    const rail=main.querySelector('.journey');
    if(!can()||!rail||!Number.isFinite(start))return;
    const final=Number(rail.style.getPropertyValue('--cursor'));
    const dot=rail.querySelector('em'),fill=rail.querySelector('b');
    for(const el of [dot,fill])el?.getAnimations().forEach(a=>a.cancel());
    const w=rail.clientWidth,position=p=>Math.max(4,Math.min(w-4,p*w)),dx=position(start)-position(final);
    dot?.animate([{transform:`translate(calc(-50% + ${dx}px),-50%)`},{transform:'translate(-50%,-50%)'}],timing);
    fill.animate([{transform:`scaleX(${start})`},{transform:`scaleX(${final})`}],timing);
  }
  function ready(main,stay){
    if(stay)return;
    const title=main.querySelector('.home-head .nameplate');
    if(title&&!Motion.tabChange()&&!Glide.wasDragging())play(title,[{transform:'translateY(3px)',opacity:.7},{transform:'none',opacity:1}],265);
  }
  function beforeAnswer(){
    const bar=document.querySelector('.v-bar');
    return {bar:bar?.getBoundingClientRect().top,scroll:document.querySelector('.q-reader')?.scrollTop||0};
  }
  function answered(reader,result,old){
    const previousTop=old.bar;
    const frame=reader.getBoundingClientRect(),box=result.getBoundingClientRect();
    const bar=document.querySelector('.v-bar');
    const fullyReadable=box.bottom<frame.bottom+5&&box.top>=frame.top-1;
    // Keep short, already visible questions still. On longer answers, reveal
    // just enough room for the verdict before switching to a full analysis.
    const overflow=box.bottom-frame.bottom;
    if(!fullyReadable&&overflow>0&&overflow<frame.height*.25&&box.height<=frame.height*.8){
      reader.scrollTop+=overflow+5;
    }else if(!fullyReadable){
      if(box.height>.58*frame.height){
        // Keep the last option out of the top margin without stretching the answer card.
        reader.style.paddingBottom=Math.max(8,frame.height-box.height-7)+'px';
      }
      reader.scrollTop+=box.top-frame.top-6;
    }
    const delta=bar&&previousTop?previousTop-bar.getBoundingClientRect().top:0;
    if(Math.abs(delta)>1){
      play(bar,[{transform:'translateY('+delta+'px)'},{transform:'none'}],360);
      play(reader,[{transform:'translateY('+delta+'px)'},{transform:'none'}],360);
    }
    // Keep the final scroll anchor correct even if the user immediately
    // starts reading. Only the contents move, clipped by the reader itself.
    const offset=reader.scrollTop-old.scroll;
    if(can()&&Math.abs(offset)>5){
      const dy=Math.max(-72,Math.min(offset,Math.min(frame.height*.29,118)));
      const far=Math.abs(offset)>Math.abs(dy)+2;
      for(const row of reader.children){
        if(row!==result&&row.offsetHeight)play(row,[{transform:'translateY('+dy+'px)',opacity:far?.22:1},{transform:'none',opacity:1}],329);
      }
      play(result,[{opacity:.16,transform:'translateY('+dy+'px)'},{opacity:1,transform:'none'}],329);
    }else play(result,[{opacity:.48,transform:'translateY(9px)'},{opacity:1,transform:'none'}],283);
    play(document.querySelector('.q-move .primary'),[{transform:'scale(.983)'},{transform:'none'}],238);
    play(result.querySelector('.verdict'),[{transform:'scale(.6) rotate(-15deg)'},{transform:'scale(1.1)',offset:.68},{transform:'none'}],372);
    const row=reader.querySelector('.opt.correct .letter');
    play(row,[{transform:'scale(.88)'},{transform:'scale(1.09)',offset:.7},{transform:'none'}],332);
  }
  return {mount,ready,roll,action,beforeAnswer,answered,navigator,seek,starred,remember,stop};
})();
