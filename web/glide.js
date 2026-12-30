'use strict';
// A single inert neighbour follows the same displacement as the live page.
// Index, history, elapsed time and scroll anchors change only at commit.
const Glide=(()=>{
  const root=()=>document.querySelector('main');
  const ease='cubic-bezier(.19,.78,.24,1)';
  const move=x=>'translate3d('+x+'px,0,0)';
  const allowed=()=>Space.motion()&&!!Element.prototype.animate;
  const positions=new Map();
  let bank,mask,current,hand,pending,arrived=false,returning,tapGuard;
  function pair(old,next){
    const a=old.querySelector('.v-source'),b=next.querySelector('.v-source');
    const shared=a&&b&&a.textContent===b.textContent&&
      a.querySelector('img')?.getAttribute('src')===b.querySelector('img')?.getAttribute('src');
    const selector=shared?'.q-reader':'.v-split,.q-reader';
    return [old.querySelector(selector),next.querySelector(selector)];
  }
  function hideExcept(panel,element){
    panel.style.visibility='hidden';panel.style.background='none';element.style.visibility='visible';
  }
  function target(a,dir){
    return a.tab?Space.tabs()[a.pos+dir]:session?.rows[a.idx+dir]?a.idx+dir:null;
  }
  function preview(a,dir){
    const to=target(a,dir);
    if(a.front)a.front.style.transform='';
    a.front=a.el;a.next=null;a.to=to;a.dir=dir;
    mask?.clear();
    if(to==null)return;
    mask??=Motion.layer();
    mask.show();mask.host.dataset.preview=a.tab?'page':'question';
    const next=document.createElement('main'),original=root();
    next.dataset.area=a.tab?to:'练习';
    next.className=a.tab?(to==='首页'?(b?'home':'welcome'):to==='资料'?'library':''):Modes34.paper(session)?'exam':'quiz';
    mask.body.style.cssText='position:absolute;inset:0 0 auto;min-height:100%;background:none!important;top:'+(-(a.tab?positions.get(to)||0:0))+'px';
    mask.body.append(next);
    if(a.tab){
      next.innerHTML=layoutFor(to);
      Space.decorate(next,to,true);Edition.mount(next,to,idx,true);
      a.next=next;
    }else{
      next.innerHTML=quiz(false,to,true);Practice2.mount(next,to);Edition.mount(next,'练习',to,true);
      [a.front,a.next]=pair(original,next);
      hideExcept(next,a.next);
    }
    if(typeof displayMath==='function')displayMath(next);
    a.front.getAnimations().forEach(x=>x.cancel());
    a.width=(a.tab?innerWidth:Math.max(a.front.offsetWidth,a.next.offsetWidth))+12;
    a.next.style.willChange='transform';
  }
  function finishBack(){
    returning?.cancel();returning=null;mask?.clear();
  }
  function follow(a,dx,dy){
    if(!a.el.isConnected||(!a.lock&&(Math.abs(dx)<10||Math.abs(dx)<Math.abs(dy)*1.65)))return;
    if(!a.lock){
      finishBack();Motion.interrupt();current=a;a.lock=true;
      try{a.el.setPointerCapture?.(a.id)}catch{}
      a.el.classList.add('panning');
    }
    if(!allowed())return;
    const dir=dx<0?1:-1;
    if(a.dir!==dir)preview(a,dir);
    a.tx=a.next?-dir*Math.min(Math.abs(dx),a.width):-dir*Math.min(46,Math.sqrt(Math.abs(dx))*2.8);
    a.front.style.transform=move(a.tx);
    if(a.next)a.next.style.transform=move(a.tx+dir*a.width);
    if(!a.tab){
      const steps=a.next?-a.tx/a.width:0;
      a.progress=(a.idx+1+steps)/session.rows.length;
      a.meter??=root().querySelector('.journey');
      a.meter?.style.setProperty('--cursor',String(a.progress));
    }
    if(a.tab&&a.next)Dock.scrub(a.pos-a.tx/a.width);
    else if(a.tab)Dock.scrub(a.pos);
  }
  function release(a,commit=false){
    if(!a?.lock||a!==current)return;
    current=null;a.el.classList.remove('panning');
    const {front,next,dir,width,tx}=a;
    if(!front)return;
    front.style.transform='';
    if(commit&&next){
      pending={to:a.to,dir,width,tx,progress:a.progress};
      mask.clear();
    }else if(allowed()&&tx){
      const timing={duration:Math.min(304,218+Math.abs(tx)*.37),easing:ease};
      returning=front.animate([{transform:move(tx)},{transform:'none'}],timing);
      if(next){
        next.animate([{transform:move(tx+dir*width)},{transform:move(dir*width)}],timing);
        mask.retire(timing.duration);
      }
    }else mask?.clear();
    if(a.tab&&!commit)Dock.scrub(a.pos,returning);
    if(!a.tab&&!commit&&a.meter){
      a.meter.style.setProperty('--cursor',String((a.idx+1)/session.rows.length));
      if(allowed())Edition.roll(root(),a.progress,{duration:232,easing:ease});
    }
  }
  function take(prev,next){
    if(current)release(current);
    finishBack();
    if(bank!==b){positions.clear();bank=b}
    else if(prev!==next&&Space.tabs().includes(prev))positions.set(prev,window.scrollY);
    const match=pending?.to===(next==='练习'?idx:next)?pending:null;
    pending=null;arrived=!!match;
    return match;
  }
  function restore(previous,next){
    if(previous!==next&&Space.tabs().includes(previous)&&positions.get(next))scrollTo(0,positions.get(next));
  }
  function exchange(left,right,sign,drag,tab=false,carry=0){
    // A tap has no intermediate hand position. Use viewport coordinates so
    // neither the incoming nor departing page needs a layout read here.
    const width=drag?.width||innerWidth+12;
    const tx=drag?.tx||0,dist=width*sign;
    const duration=drag?Math.round(145+135*(1-Math.min(1,Math.abs(tx)/width))):tab?324:295;
    const timing={duration,easing:drag?ease:'cubic-bezier(.24,.71,.19,1)'};
    left.animate([{transform:move(tx+carry)},{transform:move(carry-dist)}],tab?{...timing,fill:'forwards'}:timing);
    const animation=right.animate([{transform:move(tx+dist)},{transform:'none'}],timing);
    return {animation,duration,timing};
  }
  function valid(a){
    return a&&Flow.prefs().pageSwipe!==false&&a.el===root()&&a.page===page&&document.querySelector('#overlay')?.hidden&&!document.querySelector('#reader');
  }
  function cancel(){release(hand);hand=null}
  document.addEventListener('pointerdown',e=>{
    tapGuard=null;
    if(!e.isPrimary||e.button){cancel();return}
    const el=e.target.closest?.('main'),pos=Space.tabs().indexOf(page);
    if(!el||pos<0||e.target.closest('input,textarea,select,summary,[contenteditable=true],.s-tabs,.s30-subjects,.chips,.v-chips,canvas,.formula')||!valid({el,page}))return;
    hand={el,pos,tab:true,id:e.pointerId,page,x:e.clientX,y:e.clientY,t:e.timeStamp};
  },{passive:true});
  document.addEventListener('pointermove',e=>{
    if(!hand||hand.id!==e.pointerId)return;
    if(!valid(hand))return cancel();
    const dx=e.clientX-hand.x,dy=e.clientY-hand.y;
    if(!hand.lock&&Math.abs(dy)>10&&Math.abs(dx)<1.5*Math.abs(dy))return cancel();
    follow(hand,dx,dy);
  },{passive:true});
  document.addEventListener('pointerup',e=>{
    const a=hand;
    if(!a||e.pointerId!==a.id)return;
    hand=null;
    if(!a.lock)return;
    tapGuard=Date.now();
    const dx=e.clientX-a.x,d=Math.abs(dx),to=target(a,dx<0?1:-1);
    const commit=!!to&&valid(a)&&d>Math.abs(e.clientY-a.y)*1.45&&(d>Math.min(105,a.el.offsetWidth*.19)||d>42&&d/(e.timeStamp-a.t)>.56);
    release(a,commit);
    if(commit){Flow.buzz('select');render(to)}
  });
  document.addEventListener('click',e=>{
    if(tapGuard&&Date.now()-tapGuard<360&&e.target.closest?.('main')&&e.detail){
      e.preventDefault();e.stopImmediatePropagation();tapGuard=null;
    }
  },true);
  document.addEventListener('pointercancel',cancel);
  window.addEventListener('blur',cancel);
  return {follow,release,exchange,restore,take,pair,hideExcept,wasDragging:()=>arrived};
})();
