'use strict';
const Surface=(()=>{
  const enabled=()=>Space.motion()&&!!Element.prototype.animate;
  const ease='cubic-bezier(.18,.78,.18,1)';
  const animate=(el,frames,duration=300,delay=0)=>enabled()&&el?.animate(frames,{duration,delay,easing:ease,fill:delay?'backwards':'none'});
  const box=el=>el?.getBoundingClientRect();
  let touch,opening,fromCover,returning,passing,restoreShelf=null;
  document.addEventListener('click',e=>{
    touch=null;
    const button=e.target.closest?.('button');
    if(!button||button.closest('nav')||button.closest('.q-reader')||!enabled())return;
    const jacket=button.querySelector('.little-book,.s-cover');
    const root=button.matches('.primary,.start-due')&&button.closest('.folio-focus,.review-scene')||jacket||button;
    const rect=box(root);
    if(!rect.width||!rect.height||rect.bottom<0||rect.y>innerHeight)return;
    touch={time:performance.now(),rect,small:box(button),jacket:!!jacket,bank:!!button.closest('.d-books'),sheet:!!button.closest('#overlay'),scroll:scrollY};
  },true);
  const recent=()=>enabled()&&touch&&performance.now()-touch.time<960?touch:null;
  function origin(){return recent()?.small}
  function route(previous,next,tab){
    passing?.remove();passing=null;returning=null;fromCover=null;
    const t=recent();touch=null;
    if(t?.bank&&next==='首页'){fromCover=t.rect;opening=null;return}
    if(opening&&next===opening.previous&&previous===opening.next){
      returning=opening;opening=null;
      if(returning.scroll&&next!=='资料')scrollTo(0,returning.scroll);
      return {back:true,rect:returning.rect};
    }
    if(tab){opening=null;return}
    if(!t||t.sheet||['结果','练习','阅读','AI 核对','设置','AI 服务','导入','整理中心','统计'].includes(previous))return;
    opening={previous,next,rect:t.rect,scroll:t.scroll};
    return {rect:t.rect};
  }
  // Restrict the animated region to the viewport, even for very long documents.
  function unfold(el,r,full=false){
    const bounds=box(el),w=bounds.width,h=bounds.height;
    if(!r||!w||!h)return;
    const x=Math.max(0,Math.min(w-1,r.x-bounds.left)),y=Math.max(0,Math.min(h-1,r.y-bounds.top));
    const l=Math.min(x,Math.max(0,w-r.width)),t=Math.min(y,Math.max(0,h-r.height));
    const right=Math.max(0,w-l-r.width),bottom=Math.max(0,h-t-r.height);
    const dx=full?0:Math.max(-innerWidth,Math.min(innerWidth,r.x-(l+bounds.left)));
    const dy=full?0:Math.max(-innerHeight,Math.min(innerHeight,r.y-(t+bounds.top)));
    return [
      {clipPath:`inset(${t}px ${right}px ${bottom}px ${l}px round 25px)`,transform:`translate3d(${dx}px,${dy}px,0)`,opacity:.52},
      {clipPath:'inset(0px 0px 0px 0px round 0px)',transform:'translate3d(0,0,0)',opacity:1}
    ];
  }
  function mount(main,stay){
    if(stay||!enabled()||Glide.wasDragging())return;
    restoreShelf=returning?.next==='阅读'?returning.scroll:null;
    const hero=main.querySelector('.folio-focus');
    if(fromCover&&hero){
      const end=box(hero),start=fromCover;
      const plate=document.createElement('div');
      plate.className='cover-flight';plate.setAttribute('aria-hidden','true');
      plate.style.cssText=`position:fixed;top:${end.top}px;left:${end.left}px;width:${end.width}px;height:${end.height}px;transform-origin:0 0;overflow:hidden;pointer-events:none;z-index:3;`;
      plate.innerHTML=Folio.coast(Studio30.lightIndex(),true);document.body.append(plate);passing=plate;
      const trip=animate(plate,[{transform:`translate3d(${start.left-end.left}px,${start.top-end.top}px,0) scale(${start.width/end.width},${start.height/end.height})`,borderRadius:'38px',opacity:1},{opacity:1,offset:.49},{transform:'none',borderRadius:'28px',opacity:0}],466);
      trip.onfinish=trip.oncancel=()=>plate.remove();
      animate(hero.querySelector('.folio-body'),[{transform:'translateY(8px)',opacity:0},{transform:'none',opacity:1}],286,155);
    }
    fromCover=null;returning=null;
    // On tab changes the content and the dock are already moving as one.
    // Never replay zero-to-total counters or an entrance for each row.
    if(Motion.tabChange()||document.getElementById('opening'))return;
    if(hero)animate(hero.querySelector('.sail'),[{transform:'translateX(8px)'},{transform:'none'}],760);
    for(const line of main.querySelectorAll('.ring-value'))animate(line,[{strokeDasharray:'0 100'},{strokeDasharray:line.getAttribute('stroke-dasharray')}],570,50);
    main.querySelectorAll('.review-leaf').forEach((li,i)=>animate(li,[{transform:'translate(-6px,6px) rotate(0deg) scale(.93)'},{transform:getComputedStyle(li).transform}],438,i*32));
    const rows=main.querySelectorAll('.library-line,.v-list,.today-plan,.ai-entry,.forecast,.d-actions,.document-list,.book-grid,.profile,.review-tools');
    Array.from(rows).slice(0,5).forEach((el,i)=>animate(el,[{transform:'translate3d(0,9px,0)',opacity:.28},{transform:'none',opacity:1}],280,12*i));
  }
  function marker(el){return enabled()&&box(el?.querySelector('.on,[aria-pressed=true]'))}
  function glide(button,old){
    if(!button||!old?.width||!enabled())return;
    const rect=box(button);if(!rect.width)return;
    const dx=old.left-rect.left,dy=old.top-rect.top;
    if(Math.abs(dx)<1&&Math.abs(dy)<1)return;
    const plate=document.createElement('i');plate.className='choice-motion';plate.ariaHidden='true';
    button.append(plate);
    const a=animate(plate,[{transform:`translate3d(${dx}px,${dy}px,0) scale(${old.width/rect.width},${old.height/rect.height})`},{transform:'translate3d(0,0,0) scale(1)'}],314);
    a.onfinish=a.oncancel=()=>plate.remove();
  }
  function segment(el,old,panel){
    if(!enabled()||!old?.width)return;
    const on=el.querySelector('.on,[aria-pressed=true]');
    if(!on)return;
    const rect=box(on),dx=rect.left-old.left;
    if(Math.abs(dx)<.5)return;
    glide(on,old);
    if(panel)animate(panel,[{opacity:.28,transform:`translate3d(${Math.sign(dx)*13}px,0,0)`},{opacity:1,transform:'none'}],282);
  }
  function selected(sheet,prev,multi){
    if(!multi)glide(sheet.querySelector('.picked'),prev);
  }
  function shelfReady(){
    if(restoreShelf!=null&&page==='资料')scrollTo(0,restoreShelf);
    restoreShelf=null;
  }
  return {mount,route,origin,unfold,marker,segment,selected,shelfReady,option:marker};
})();
