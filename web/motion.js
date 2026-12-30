'use strict';
const Motion=(()=>{
  const move=(x=0,y=0,z=1)=>`translate3d(${x}px,${y}px,0) scale(${z})`;
  const ease='cubic-bezier(.19,.79,.21,1)',leave='cubic-bezier(.32,.03,.67,.62)';
  const motion=()=>Space.motion()&&typeof Element.prototype.animate==='function';
  const play=(el,keyframes,duration,easing=ease)=>el?.animate(keyframes,{duration,easing});
  const surface=()=>document.querySelector('main');
  let last='',lastDest='',lastIdx=-1,work=null,incoming,stage,sheet,resume;
  // A transient inert layer holds the outgoing nodes. Shadow isolation avoids
  // duplicate form ids, event handlers on the new page, or a second render.
  // Large data URLs belong on matching elements, not inherited custom
  // properties. Share the parsed sheets among the three inert overlays.
  let rules,sheets;
  function prepare(){
    if(rules)return;
    rules=document.querySelector('style').textContent.replace(/@font-face\s*\{[^}]*\}/gi,'')+'\n *{transition:none!important;animation:none!important;pointer-events:none!important}body{overflow:visible!important}';
    if(typeof CSSStyleSheet!=='undefined'&&CSSStyleSheet.prototype.replaceSync&&'adoptedStyleSheets' in ShadowRoot.prototype){
      try{
        sheets=[rules,document.getElementById('plates').textContent].map(source=>{
          const sheet=new CSSStyleSheet();sheet.replaceSync(source);return sheet;
        });
      }catch{ sheets=null }
    }
  }
  // Parsing the large shadow styles while the splash is visible can steal a
  // frame. Layers still call prepare() synchronously if a quick tap needs one.
  function warm(){
    if(rules)return;
    if(document.getElementById('opening')){
      document.addEventListener('ydx-opening-end',warm,{once:true});
      return;
    }
    if(window.requestIdleCallback)requestIdleCallback(prepare,{timeout:650});
    else setTimeout(prepare,90);
  }
  setTimeout(warm,180);
  function layer(){
    prepare();
    const host=document.createElement('div');
    host.className='departing';host.inert=true;host.setAttribute('aria-hidden','true');
    host.style.cssText='position:fixed;inset:0;pointer-events:none;overflow:hidden;isolation:isolate;z-index:2';
    const root=host.attachShadow({mode:'closed'});
    if(sheets)root.adoptedStyleSheets=sheets;
    else{
      const style=document.createElement('style');style.textContent=rules;
      root.append(style,document.getElementById('plates').cloneNode(true));
    }
    const wrap=document.createElement('html'),body=document.createElement('body');
    wrap.append(body);root.append(wrap);host.hidden=true;document.body.append(host);
    function clear(){host.getAnimations().forEach(a=>a.cancel());host.hidden=true;body.replaceChildren();host.style.opacity='';host.style.transform='';host.style.clipPath=''}
    function show(){
      if(!host.hidden)clear();
      Object.assign(wrap.dataset,document.documentElement.dataset);
      host.hidden=false;
    }
    function retire(t,held=false){
      // Tab slides set fill on creation. Walking the outgoing shadow tree here
      // would force style resolution twice on each tap.
      if(!held)for(const animation of [...host.getAnimations(),...wrap.getAnimations({subtree:true})])animation.effect?.updateTiming?.({fill:'forwards'});
      clearTimeout(host.cleanup);host.cleanup=setTimeout(clear,t+35);
    }
    return {host,body,clear,retire,show(){clearTimeout(host.cleanup);show()}};
  }
  // One visual row per still-visible slice. On a second tap, freeze the
  // actual viewport crop instead of jumping the intermediate page to x=0.
  let journey=null,tabChange=false;
  const layers=[];
  const xOf=el=>{const m=getComputedStyle(el).transform;return m==='none'?0:new DOMMatrixReadOnly(m).m41};
  function available(){
    const idle=layers.find(s=>s.host.hidden);
    if(idle)return idle;
    const item=layer();layers.push(item);return item;
  }
  function reset(retain=false){
    incoming?.cancel();incoming=null;work=null;
    if(!retain){for(const s of layers)if(!s.host.hidden)s.clear()}
    stage=null;journey=null;
  }
  function interrupt(main,enabled,previous,next){
    if(!enabled||!journey||incoming?.playState!=='running'||journey.width!==innerWidth)return;
    const x=xOf(main);
    if(Math.abs(x)<.8)return;
    const cuts=[];
    for(const item of journey.cuts){
      const s=item.s;if(s.host.hidden)continue;
      const offset=xOf(s.host);
      const l=Math.max(item.l,-offset),r=Math.max(item.r,offset);
      if(l+r>innerWidth-1){s.clear();continue}
      cuts.push({s,x:offset,l,r});
    }
    // Reversing the very last tap uses the original destination as the
    // live page. Both pages start at exactly the previous composite position.
    if(cuts.length===1&&journey.previous===next&&Math.abs(cuts[0].x-x)>innerWidth-1){
      const start={tx:x,width:innerWidth+12};reset();return {start};
    }
    if(!cuts.length)return;
    // Keep the pool bounded even if an accessibility switch sends an
    // arbitrary stream of taps. Prefer the slices with the most visible area.
    while(cuts.length>=6){
      let least=0;
      for(let i=1;i<cuts.length;i++)if(cuts[i].l+cuts[i].r>cuts[least].l+cuts[least].r)least=i;
      cuts.splice(least,1)[0].s.clear();
    }
    for(const c of cuts){
      const h=c.s.host;
      clearTimeout(h.cleanup);h.getAnimations().forEach(a=>a.cancel());
      h.style.transform=move(c.x);h.style.clipPath=`inset(0 ${c.r}px 0 ${c.l}px)`;
    }
    return {cuts,x};
  }
  function travel(main,previous,dir,drag,retained){
    // A tapped campus tab exposes adjacent, immediately actionable segments.
    // Keep their hit boxes still while the previous page leaves. A gesture
    // continues from the actual finger position, including a reversed gesture.
    if(!drag&&!retained&&(last==='教务'||last==='学习通')){
      const duration=236;
      stage.host.animate([{opacity:1,transform:move(0)},{opacity:0,transform:move(-dir*16)}],
        {duration:182,easing:'cubic-bezier(.3,.04,.3,1)',fill:'forwards'});
      incoming=play(main,[{opacity:.12},{opacity:1}],duration,'cubic-bezier(.3,.18,.19,1)');
      stage.retire(duration,true);
      Dock.link(incoming);
      return;
    }
    const swap=Glide.exchange(stage.host,main,dir,drag,true,retained?.x||0);
    const cuts=retained?.cuts||[];
    for(const {s,x} of cuts){
      s.host.animate([{transform:move(x)},{transform:move(x-dir*(innerWidth+12))}],{...swap.timing,fill:'forwards'});
      s.retire(swap.duration,true);
    }
    const x=retained?.x||0;
    if(cuts.length)stage.host.style.clipPath=`inset(0 ${Math.max(0,x)}px 0 ${Math.max(0,-x)}px)`;
    cuts.push({s:stage,l:Math.max(0,-x),r:Math.max(0,x)});
    incoming=swap.animation;stage.retire(swap.duration,true);
    journey={cuts,previous,width:innerWidth};
    Dock.link(incoming);
  }
  const roots=new Set(['首页','资料','我的','题库','复习','学习','教务','学习通']);
  let scrolled=false;
  function before(main,stay,reading){
    scrolled=!!(window.scrollY||window.scrollX);
    const next=reading?'阅读':page,turn=next==='练习'&&last===next&&idx!==lastIdx;
    const should=!!last&&!stay&&(next!==last||turn)&&motion()&&main.childNodes.length;
    const previous=last,oldIdx=lastIdx;
    last=next;lastIdx=idx;
    const drag=Glide.take(previous,next);
    resume=previous;tabChange=false;
    if(!should){reset();return}
    const scroll=window.scrollY;
    const offsets=[...main.querySelectorAll('.v-source,.q-reader,#bookPage,.s-tabs,.chips')].map(x=>[x,x.scrollLeft,x.scrollTop]);
    const initial=incoming?.playState==='running'?getComputedStyle(main).transform:'none';
    const retained=interrupt(main,!drag&&roots.has(previous)&&roots.has(next),previous,next);
    reset(!!retained?.cuts);
    stage=available();stage.show();
    const node=document.createElement('main');
    node.className=main.className;Object.assign(node.dataset,main.dataset);node.style.cssText=main.style.cssText;
    while(main.firstChild)node.append(main.firstChild);
    stage.body.append(node);
    stage.body.style.cssText=`position:absolute;inset:0 0 auto 0;top:${-scroll}px;min-height:100%;background:none!important;`;
    offsets.forEach(([x,l,t])=>{if(l)x.scrollLeft=l;if(t)x.scrollTop=t});
    work={previous,oldIdx,turn,node,initial,drag:retained?.start||drag,retained};
  }
  function enter(main,dest){
    const from=lastDest;lastDest=dest;
    Glide.restore(resume,last);
    const pack=work;work=null;
    if(!pack||!motion()){stage?.clear();return}
    const {previous,turn,node,oldIdx,initial,drag}=pack,host=stage.host;
    const tab=roots.has(previous)&&roots.has(last),sign=navs.indexOf(dest)>=navs.indexOf(from)?1:-1;
    host.style.zIndex='2';host.style.background='transparent';
    const portal=!turn&&Surface.route(previous,last,tab);
    if(portal){
      const bg=getComputedStyle(document.body).backgroundColor;
      const ms=portal.back?303:364;
      if(portal.back){
        host.style.background=bg;
        const frames=Surface.unfold(host,portal.rect,true);
        // Remove the text while the back plate is still opaque. Otherwise
        // two unrelated paragraphs can overlap in the last few frames.
        if(frames){
          play(node,[{opacity:1,transform:'none'},{opacity:0,transform:move(0,0,.96)}],155,'cubic-bezier(.36,.05,.32,1)');
          play(host,[frames[1],{offset:.43,opacity:1},{...frames[0],opacity:0}],ms,'cubic-bezier(.35,.05,.16,1)');
        }
        incoming=play(main,[{transform:move(0,0,.976),opacity:.65},{transform:'none',opacity:1}],ms);
      }else{
        host.style.zIndex='0';main.classList.add('moving-forward');
        play(host,[{transform:initial,opacity:1},{transform:move(0,0,.97),opacity:0}],ms);
        const frames=Surface.unfold(main,portal.rect,true);
        if(frames)incoming=play(main,[{...frames[0],backgroundColor:bg,opacity:0},{offset:.53,opacity:1},{...frames[1],backgroundColor:bg}],ms);
      }
      stage.retire(ms);
    }else if(turn){
      const dir=idx>oldIdx?1:-1;
      const [old,front]=Glide.pair(node,main);
      if(!front||!old){stage.clear();return}
      Glide.hideExcept(node,old);
      const swap=Glide.exchange(old,front,dir,drag);
      incoming=swap.animation;
      Edition.roll(main,drag?.progress??((oldIdx+1)/session.rows.length),swap.timing);
      play(main.querySelector('.q-counter b'),[{opacity:.55,transform:move(0,dir*4)},{opacity:1,transform:'none'}],205);
      stage.retire(swap.duration);
    }else if(tab){
      tabChange=true;travel(main,previous,sign,drag,pack.retained);
    }else{
      const back=roots.has(last)||last==='整理中心'&&previous==='AI 核对';
      const delta=Math.min(innerWidth*.84,550),ms=back?298:346;
      const bg=getComputedStyle(document.body).backgroundColor;
      host.style.background=bg;
      if(back){
        play(host,[{transform:initial,opacity:1},{transform:move(delta),opacity:0}],ms);
        incoming=play(main,[{transform:move(-delta*.24,0,.975),opacity:.62},{transform:'none',opacity:1}],ms);
      }else{
        host.style.zIndex='0';main.classList.add('moving-forward');
        play(host,[{transform:initial,opacity:1},{transform:move(-delta*.23,0,.972),opacity:0}],ms);
        incoming=play(main,[{transform:move(delta),opacity:.78,backgroundColor:bg},{transform:'none',opacity:1,backgroundColor:bg}],ms);
      }
      stage.retire(ms);
    }
  }
  function follow(a,dx,dy){Glide.follow(a,dx,dy)}
  function release(a,commit){Glide.release(a,commit)}
  let slide=null,anchor;
  function present(el,replacing){
    sheet?.clear();slide=null;
    const panel=el.firstElementChild,phone=matchMedia('(max-width: 759px)').matches;
    if(motion()){
      if(!replacing)play(el,[{backgroundColor:'transparent'},{backgroundColor:'rgba(15,23,40,.25)'}],210);
      if(!replacing)anchor=Surface.origin();
      const frames=!replacing&&Surface.unfold(panel,anchor);
      if(frames)play(panel,frames,351);
      else play(panel,replacing?[{transform:move(0,10,.985),opacity:.46},{transform:'none',opacity:1}]:
        phone?[{transform:'translate3d(0,100%,0)'},{transform:move(0,-2),offset:.87},{transform:'none'}]:
        [{transform:move(0,18,.955),opacity:.15},{transform:'none',opacity:1}],replacing?201:phone?384:261,'cubic-bezier(.17,.79,.23,1)');
    }
    const handle=panel.firstElementChild;
    if(!phone||!handle)return;
    handle.classList.add('pull-sheet');
    handle.onpointerdown=e=>{
      if(e.button||!e.isPrimary||e.target.closest('button,input,select,textarea,a')||!motion())return;
      slide={pointer:e.pointerId,y:e.clientY,t:e.timeStamp,delta:0};
      handle.setPointerCapture(e.pointerId);
    };
    handle.onpointermove=e=>{
      if(slide?.pointer!==e.pointerId)return;
      const dy=e.clientY-slide.y;
      if(!slide.delta&&Math.abs(dy)<6)return;
      panel.getAnimations().forEach(x=>x.cancel());
      slide.delta=dy<0?Math.max(-8,dy*.1):dy;
      panel.style.transform=move(0,slide.delta);
      el.style.backgroundColor=`rgba(15,23,40,${.25*Math.max(.17,1-dy/510)})`;
    };
    handle.onpointerup=handle.onpointercancel=e=>{
      if(slide?.pointer!==e.pointerId)return;
      const d=slide.delta,v=d/Math.max(1,e.timeStamp-slide.t);
      slide=null;
      if(e.type==='pointerup'&&(d>Math.min(104,panel.offsetHeight*.28)||d>32&&v>.6)){dismiss();return}
      if(d)play(panel,[{transform:move(0,d)},{transform:'none'}],270);
      panel.style.transform='';el.style.backgroundColor='';
    };
  }
  function hide(el){
    const panel=el.firstElementChild;if(!panel||el.hidden)return;
    slide=null;
    if(motion()&&!document.body.classList.contains('printing')){
      const start=getComputedStyle(panel).transform,scroll=panel.scrollTop;
      sheet??=layer();sheet.show();sheet.host.style.zIndex='6';
      sheet.body.style.cssText='background:transparent!important';
      const wrap=document.createElement('div');wrap.id='overlay';
      wrap.style.backgroundColor=getComputedStyle(el).backgroundColor;
      const copy=panel.cloneNode(true);sheet.body.append(wrap);wrap.append(copy);copy.scrollTop=scroll;
      if(panel.classList.contains('g35-sheet')){
        const src=panel.querySelectorAll('canvas');
        copy.querySelectorAll('canvas').forEach((c,i)=>{if(src[i]?.width)c.getContext('2d').drawImage(src[i],0,0)});
        const body=copy.querySelector('.g-body');
        if(body)body.scrollTop=panel.querySelector('.g-body').scrollTop;
      }
      const phone=matchMedia('(max-width: 759px)').matches;
      play(sheet.host,[{opacity:1},{opacity:0}],210,leave);
      const frames=!panel.style.transform&&Surface.unfold(copy,anchor);
      if(frames)play(copy,frames.reverse(),224,'cubic-bezier(.3,.05,.65,.6)');
      else play(copy,[{transform:start},{transform:phone?'translate3d(0,100%,0)':move(0,12,.96)}],224,'cubic-bezier(.3,.05,.65,.6)');
      sheet.retire(224);
    }
    el.style.backgroundColor='';
  }
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',e=>{
    if(e.matches){reset();sheet?.clear();document.getAnimations().forEach(a=>a.cancel())}
  });
  return {wasScrolled:()=>scrolled,before,enter,present,hide,follow,release,layer,tabChange:()=>tabChange,interrupt:()=>reset()};
})();

