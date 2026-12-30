'use strict';
// Stable buttons preserve keyboard focus and pointer capture across page changes.
// Only the small vector layer and tab hit boxes change while the spring is moving.
const Dock=(()=>{
  const modes={stretch:['伸缩标签','墨色标签伸缩，图标向两边让位'],flip:['翻面选中','前后两枚按键一起翻面'],tabs:['抽屉书签','彩色书签随手指升起'],lens:['磨砂透镜','放大镜下的图标'],islands:['双岛开合','两侧为选中项让位'],ink:['墨滴相连','墨色随移动拉开、聚拢']};
  const glyph={
    教务:'M2 8 12 3 22 8 12 13ZM6 11v5c2.6 3.3 9.4 3.3 12 0v-5M22 8v7',
    学习通:'M6 3.5h12a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-6L7 22v-3.5H6a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3ZM10 8l5 3-5 3Z',
    首页:'M12 4H6a3 3 0 0 0-3 3v11a3 3 0 0 0 3 3h11a3 3 0 0 0 3-3v-6M18 3a2.12 2.12 0 0 1 3 3l-9.4 9.4-4.1 1.1 1.1-4.1ZM16 5l3 3',
    题库:'M12 6C9.8 4.1 5.7 3.7 3.5 4.1Q2.3 4.3 2.3 5.6V17.6Q2.3 18.8 3.6 18.7Q8.9 18.2 12 20.6Q15.1 18.2 20.4 18.7Q21.7 18.8 21.7 17.6V5.6Q21.7 4.3 20.5 4.1C18.3 3.7 14.2 4.1 12 6V20.2',
    资料:'M2.6 8V6.9Q2.6 4.2 5.4 4.2H9Q10 4.2 10.9 5.1L12.5 6.9H18.7Q21.4 6.9 21.4 9.7V17Q21.4 20 18.4 20H5.6Q2.6 20 2.6 17V8ZM2.7 10.4H21.2',
    复习:'M4 9A8.8 8.8 0 1 1 4.7 17M2.2 5.5 3 10.2 7.6 9.3M12 7.2V12L15.3 14.2',
    我的:'M16.3 7.2A4.3 4.3 0 1 1 7.7 7.2A4.3 4.3 0 0 1 16.3 7.2ZM12 14C7.1 14 4.3 16.3 4.3 19.2Q4.3 21 6.4 21H17.6Q19.7 21 19.7 19.2C19.7 16.3 16.9 14 12 14Z',
    学习:'M2.4 7 12 2.7 21.6 7 12 11.4ZM3 11.8 12 16 21 11.8M3 16.6 12 20.9 21 16.6'
  };
  Object.assign(paths,glyph);
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const allow=()=>!reduce.matches&&!Space.pref().still;
  const mode=()=>Object.hasOwn(modes,state.dock)?state.dock:'stretch';
  let live,example,chosen,uid=0;
  // Opening the sheet makes nav inert. Some WebViews retarget the held
  // finger's release click to the shortcut now beneath it. Only swallow
  // that click. A new pointer press or keyboard activation always wins.
  let openingShortcut=false,releaseAt=0;
  const resetShortcut=()=>{openingShortcut=false;releaseAt=0};
  window.addEventListener('pointerdown',resetShortcut,true);
  window.addEventListener('keydown',resetShortcut,true);
  window.addEventListener('blur',resetShortcut);
  window.addEventListener('click',e=>{
    // When the destination restores its previous scroll offset, WebKit can
    // retarget the synthetic click to a row underneath the original tab.
    // A fresh pointerdown, key press or accessibility activation always wins.
    if(releaseAt&&e.detail>0&&performance.now()-releaseAt<480){
      resetShortcut();e.preventDefault();e.stopImmediatePropagation();return;
    }
    if(!openingShortcut)return;
    resetShortcut();
    if(e.detail>0&&$('overlay').contains(e.target)){
      e.preventDefault();e.stopImmediatePropagation();
    }
  },true);
  const axis=v=>({p:v,v:0,t:v});
  const fixed=x=>Math.round(x*100)/100;
  // One advancing meniscus. A lagged, narrow wake gathers into the head.
  // Monotonic controls on either flank avoid the old pair of mirrored lobes.
  function drop(a,b,y,r){
    const dx=a-b,dir=Math.sign(dx)||1;
    const pull=Math.min(Math.abs(dx)*1.42,r*4.1);
    const u=1-Math.exp(-pull/(r*.82));
    const h=r*(1-.105*u),nose=r*(1-.036*u);
    const tip=r+Math.min(Math.abs(dx),pull*.86),round=h*(1-.90*u);
    const pt=(x,v)=>fixed(b+dir*x)+' '+fixed(y+v);
    const k=.552285;
    // At rest the control points coincide with a circle's four quadrants.
    const waist=tip-round,shoulder=round*k;
    const flank=waist*.33;
    return 'M'+pt(0,-h)
      +'C'+pt(-nose*k,-h)+' '+pt(-nose,-k*h)+' '+pt(-nose,0)
      +'C'+pt(-nose,k*h)+' '+pt(-nose*k,h)+' '+pt(0,h)
      +'C'+pt(flank,h)+' '+pt(waist*.50,round)+' '+pt(waist,round)
      +'C'+pt(waist+shoulder,round)+' '+pt(tip,shoulder)+' '+pt(tip,0)
      +'C'+pt(tip,-shoulder)+' '+pt(waist+shoulder,-round)+' '+pt(waist,-round)
      +'C'+pt(waist*.50,-round)+' '+pt(flank,-h)+' '+pt(0,-h)+'Z';
  }
  function build(el,names,active,theme,commit){
    const keys=theme==='flip',tabs=theme==='tabs',solid=keys||tabs;
    const id='dock'+ ++uid, N=names.length;
    let frame=0,then=0,w=0,h=0,down=null,ignore=false,destroyed=false,target=active;
    const pos=axis(active),tail=axis(active),hold=axis(0),selected=names.map((_,i)=>axis(+(i===active)));
    const axes=[pos,tail,hold,...selected];
    let boxes=[],unit=0,extra=0,margin=0,linked=null;
    // Only change attributes that moved. Steady icons and 3D keys should not
    // invalidate the rail while a different pair is in motion.
    const write=(node,key,v)=>{if(node.style[key]!==v)node.style[key]=v};
    // Keep the stretch label and its inverse artwork in compositor space.
    // Native WebKit accessibility can apply a transformed hit area twice.
    const ribbon=theme==='stretch';
    const scaleHits=ribbon&&!window.webkit?.messageHandlers&&!CSS.supports('-webkit-touch-callout','none');
    const shape=theme==='ink'?'path':'rect';
    el.dataset.style=theme;
    const ink=x=>`<svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85"><path d="${glyph[x]}"/></svg>`;
    const label=x=>x==='首页'?'刷题':x;
    const face=x=>keys?`<i aria-hidden="true" class="pivot"><i class="key-face front">${ink(x)}</i><i class="key-edge top"></i><i class="key-edge bottom"></i><i class="key-face rear">${ink(x)}<b>${label(x)}</b></i></i>`:tabs?`<i class="ribbon" aria-hidden="true">${ink(x)}<b>${label(x)}</b></i>`:'';
    el.classList.toggle('key-dock',solid);
    el.innerHTML=`<div class="d-rail" aria-hidden="true"></div><div class="d-half d-left" aria-hidden="true"></div><div class="d-half d-right" aria-hidden="true"></div>
    ${ribbon?`<div class="lane33" aria-hidden="true">${names.map(ink).join('')}</div>
      <div class="d-focus capsule33" aria-hidden="true"><div class="lane33">${names.map(ink).join('')}</div></div>`:`    <svg aria-hidden="true" class="d-drawing" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" focusable="false">
      <defs>
        <linearGradient id="${id}gel" x1=".25" y1="0" x2=".7" y2="1"><stop stop-color="var(--gel-top)"/><stop offset=".85" stop-color="var(--gel-bottom)"/></linearGradient>
        <clipPath id="${id}crop"><${shape}/></clipPath>
        <g id="${id}line" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.78">
          ${names.map(x=>`<path d="${glyph[x]}"/>`).join('')}
        </g>
      </defs>
      <use class="d-normal" href="#${id}line" xlink:href="#${id}line"/>
      <${shape} class="d-focus" fill="url(#${id}gel)"/>
      <g clip-path="url(#${id}crop)"><use class="d-invert" href="#${id}line" xlink:href="#${id}line"/></g>
      <path class="d-flying" stroke="currentColor" stroke-width="1.82" stroke-linejoin="round" stroke-linecap="round" fill="none"/>
    </svg>
`}
    ${names.map((x,i)=>`<button type="button" class="d-hit" data-slot="${i}" data-destination="${x}" aria-label="${label(x)}" title="${label(x)}"><span aria-hidden="true">${label(x)}</span>${face(x)}</button>`).join('')}`;
    const get=s=>el.querySelector(s);
    const buttons=[...el.querySelectorAll('.d-hit')],letters=buttons.map(b=>b.firstChild),inks=[...el.querySelectorAll('defs g path')];
    const cap=get('.d-focus'),inside=ribbon?cap.firstElementChild:null;
    const lanes=ribbon?[...el.querySelectorAll('.lane33')].map(x=>[...x.children]):[];
    const parts=ribbon?[]:[cap,get('clipPath').firstElementChild],fly=get('.d-flying'),left=get('.d-left'),right=get('.d-right');
    const metric=()=>{
      w=el.clientWidth;h=el.clientHeight;
      margin=theme==='islands'?0:Math.min(5,Math.max(1,(w-N*44)/2));
      const space=w-2*margin-N*44;
      extra=ribbon&&space>=40?Math.min(58,space):0;
      el.classList.toggle('stack41',!extra);
      el.classList.toggle('small41',w/N<45);
      unit=(w-2*margin-extra)/N;
      if(ribbon&&w&&unit>0){
        cap.style.width=fixed(unit+extra-3)+'px';cap.style.height=fixed(h*.745)+'px';
        inside.style.width=w+'px';inside.style.height=h+'px';
        if(scaleHits)for(const button of buttons){
          button.style.width=unit+'px';button.style.transformOrigin='0 50%';
        }
      }
    };
    const stroke=(node,k,v)=>{if(node.getAttribute(k)!==String(v))node.setAttribute(k,String(v))};
    const set=(key,val)=>{for(const node of parts)stroke(node,key,val)};
    const capsule=(x,y,width,height)=>{
      if(ribbon){
        const dx=x-width/2,dy=y-height/2,kx=width/(unit+extra-3),ky=height/(h*.745);
        write(cap,'transform',`translate3d(${fixed(dx)}px,${fixed(dy)}px,0) scale(${kx},${ky})`);
        write(inside,'transform',`scale(${1/kx},${1/ky}) translate3d(${fixed(-dx)}px,${fixed(-dy)}px,0)`);
        return;
      }
      set('x',fixed(x-width/2));set('y',fixed(y-height/2));set('width',fixed(width));set('height',fixed(height));set('rx',fixed(height/2));
    };
    const half=(node,sz)=>{node.style.width=fixed(Math.max(0,sz))+'px';node.style.opacity=clamp(sz/19)};
    function paint(){
      if(!w||!h||unit<=0)return;
      const center=h/2,halfUnit=unit/2,pressure=clamp(hold.p),span=clamp(pos.p,-.045,N-1+.045);
      const leftEdge=i=>margin+unit*i;
      const x=leftEdge(span)+halfUnit+extra/2;
      const width=unit+extra,headX=clamp(x,margin+width/2,w-margin-width/2);
      const speed=down?.drag?down.speed||0:pos.v;
      const travel=clamp(Math.abs(speed)*.033),fall=clamp(Math.abs(tail.p-pos.p)*1.1+travel*.25);
      const shift=clamp(speed*.23,-6,6);
      let anchor=margin,room=extra;
      const tiny=extra===0;
      if(solid){
        capsule(headX,center,unit-3,h-7);
      }else if(theme==='stretch'){
        const cx=clamp(headX-shift*.39,width/2-1,w-width/2+1);
        const grow=Math.min(2*(Math.min(cx,w-cx)-width/2-1),travel*14+pressure*4);
        capsule(cx,center,width-3+grow,h*.745+pressure*4-travel*3);
      }else if(theme==='ink'){
        const a=leftEdge(clamp(tail.p,0,N-1))+halfUnit;
        set('d',drop(a,headX,center,Math.min(halfUnit-1,center-7)+pressure*2));
      }else if(theme==='lens'){
        const size=Math.min(unit-1,h-9)+pressure*4;
        capsule(headX,center,size+travel*14,size-travel*4);
      }else{
        const size=Math.min(unit-2,h-5),gap=size/2+3;
        const cy=center-fall*9-pressure*3;
        half(left,headX-gap<12?0:headX-gap);half(right,w-headX-gap<12?0:w-headX-gap);
        capsule(headX,cy,size+fall*4+pressure*3,size-fall*4+pressure*3);
        const s=.79+pressure*.06;
        stroke(fly,'d',glyph[names[target]]);
        stroke(fly,'transform',`translate(${headX} ${cy-6}) rotate(${shift*1.2}) scale(${s*(1-.36*fall)} ${s}) translate(-12 -12)`);
      }
      for(let i=0;i<N;i++){
        const degree=selected[i].p,power=clamp(degree),add=i===N-1?room:Math.min(room,extra*power);room-=add;
        const bw=unit+add,cx=anchor+bw/2;
        boxes[i]=[anchor,anchor+bw];
        const button=buttons[i],lbl=letters[i];
        // Keep accessibility frames in layout coordinates. WebKit can count a
        // translated hit target twice when calculating the AX button bounds.
        if(scaleHits){
          write(button,'transform',`translate3d(${fixed(anchor)}px,0,0) scaleX(${bw/unit})`);
        }else{
          write(button,'width',fixed(bw)+'px');write(button,'left',fixed(anchor)+'px');
        }
        if(solid){
          const tile=button.lastElementChild;
          if(keys){
            const pressed=pressure*(down?.slot===i||down?.drag&&i===target?1:0);
            write(tile,'transform','translateZ('+fixed(-Math.sin(power*Math.PI)*3.1-pressed*2.3)+'px) rotateX('+fixed(degree*180+pressed*3.3)+'deg)');
            // Both neighbouring keycaps show the dark well at the crossover.
            const depth=String(fixed(Math.sin(power*Math.PI)*.33));if(tile.style.getPropertyValue('--depth')!==depth)tile.style.setProperty('--depth',depth);
          }else{
            tile.style.transform='translate3d(0,'+fixed((1-degree)*25+pressure*2*(down?.slot===i?1:0))+'px,0) rotate('+fixed(-selected[i].v*.23)+'deg)';
            tile.lastElementChild.style.opacity=fixed(clamp((power-.36)*1.7));
          }
          anchor+=bw;continue;
        }
        const iconX=cx-(tiny?0:(names[i].length===3?23:19)*power);
        const iconY=center-(tiny?6*power:0);
        const dist=Math.abs(cx-headX),focus=clamp(1-dist/Math.max(22,halfUnit+6));
        const zoom=tiny?.89-.11*power+pressure*focus*.04:.94+.055*power+pressure*focus*.04;
        if(ribbon){
          const placement=`translate3d(${fixed(iconX-12)}px,${fixed(iconY-12)}px,0) scale(${fixed(zoom)})`;
          write(lanes[0][i],'transform',placement);write(lanes[1][i],'transform',placement);
        }else stroke(inks[i],'transform',`translate(${fixed(iconX)} ${fixed(iconY)}) scale(${fixed(zoom)}) translate(-12 -12)`);
        if(theme==='islands')stroke(inks[i],'opacity',fixed(clamp((dist-25)/12)*(1-power)));
        const visible=clamp((power-.76)/.23)*clamp((Math.min(15,bw*.25)-dist)/7)*(theme==='islands'?1-fall:1);
        write(lbl,'opacity',String(fixed(visible)));
        if(visible)write(lbl,'transform',`scaleX(${scaleHits?unit/bw:1}) translate3d(${tiny?0:13}px,${tiny?10:0}px,0)`);
        anchor+=bw;
      }
    }
    function settle(){for(const a of axes){a.p=a.t;a.v=0}}
    function stop(){cancelAnimationFrame(frame);frame=0;then=0}
    function tick(t){
      frame=0;
      if(!el.isConnected||destroyed||el.hidden){then=0;linked=null;return}
      const dt=then?Math.min(.052,(t-then)/1000):.009;then=t;
      // Substeps keep the same response across 60 and 120 Hz, including interrupted jumps.
      const steps=Math.max(1,Math.ceil(dt*180)),delta=dt/steps;
      let busy=false;
      // While the content is sliding, sample its actual easing, including
      // interrupted reversals. No second spring competes with the gesture.
      if(linked){
        const {animation,from}=linked;
        const p=animation.effect?.getComputedTiming().progress;
        if(p==null||animation.playState==='finished'||!allow()){
          linked=null;
          for(const [a] of from){a.p=a.t;a.v=0}
        }else{
          for(const [a,start] of from){
            const next=start+(a.t-start)*p;
            a.v=clamp((next-a.p)/Math.max(.008,dt),-34,34);a.p=next;
          }
          busy=true;
        }
      }
      for(const a of axes){
        if(a===tail&&theme==='ink'){
          const lag=pos.p-a.p;
          if(Math.abs(lag)<.0008){a.p=pos.p;a.v=0}
          else {a.p+=lag*(1-Math.exp(-dt*12));busy=true}
          continue;
        }
        if(a===tail&&theme!=='ink'&&theme!=='islands'){a.p=a.t;a.v=0;continue}
        if(linked&&a!==tail&&a!==hold)continue;
        const speed=a===tail?17:a===pos?(down?.drag?47:32):a===hold?34:keys?25:tabs?23:30;
        const damping=a===tail?.91:a===pos?.82:keys?.77:tabs?.69:.90;
        if(Math.abs(a.t-a.p)<.001&&Math.abs(a.v)<.012){a.p=a.t;a.v=0;continue}
        for(let j=0;j<steps;j++){
          a.v+=(speed*speed*(a.t-a.p)-2*damping*speed*a.v)*delta;
          a.p+=a.v*delta;
        }
        busy=true;
      }
      if(!allow()){settle();busy=false}
      paint();
      if(busy)frame=requestAnimationFrame(tick);else then=0;
    }
    const animate=instant=>{
      if(instant||!allow()){linked=null;stop();settle();paint()}
      else if(!frame)frame=requestAnimationFrame(tick);
    };
    function aim(i,progress=i){
      target=i;pos.t=tail.t=progress;
      selected.forEach((a,j)=>a.t=solid&&down?.drag?clamp(1-Math.abs(j-progress)):+(j===i));
    }
    function update(i,instant=false){
      // paint() owns label opacity and position, including reversals.
      // A second animation on the label previously overrode both for 268 ms.
      linked=null;active=i;aim(i);
      buttons.forEach((b,j)=>{if(j===i)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
      if(!w)metric();
      animate(instant);
    }
    function pick(i){
      if(i===active&&el.tagName==='NAV'&&page===names[i])window.scrollTo({top:0,behavior:allow()?'smooth':'instant'});
      if(i!==active||el.tagName==='NAV'&&page!==names[i]){
        Flow.buzz('select');commit(i,names[i]);
      }
    }
    function direct(progress,i){
      linked=null;aim(i,progress);
      selected.forEach((a,k)=>a.t=clamp(1-Math.abs(k-progress)));
      if(!allow())return animate(true);
      for(const a of [pos,...selected]){a.p=a.t;a.v=0}
      paint();animate();
    }
    function link(animation){
      if(!allow()||!animation?.effect||down)return;
      linked={animation,from:[pos,...selected].map(a=>[a,a.p])};
      animate();
    }
    let holdTimer;
    const abort=()=>{clearTimeout(holdTimer);ignore=true;down=null;hold.t=0;aim(active);animate()};
    el.onpointerdown=e=>{
      const b=e.target.closest('button');if(!b||e.button!==0||!e.isPrimary)return;
      ignore=false;
      const rect=el.getBoundingClientRect();
      down={id:e.pointerId,slot:+b.dataset.slot,x:e.clientX,y:e.clientY,left:rect.left,scale:w/rect.width,last:e.timeStamp,px:e.clientX,speed:0,drag:false,buttons:boxes.map(x=>[...x])};
      try{b.setPointerCapture?.(e.pointerId)}catch{}
      hold.t=1;animate();
      clearTimeout(holdTimer);
      if(el.tagName==='NAV')holdTimer=setTimeout(()=>{
        if(!down||down.drag||el.hidden||!el.isConnected||!$('overlay').hidden)return;
        const slot=down.slot;abort();Studio30.shortcuts(names[slot]);
        openingShortcut=!$('overlay').hidden;
      },482);
    };
    // On WebViews which dispatch pointerup before the native pan takes
    // ownership, a short vertical swipe should never commit a tab or tap.
    const vertical=(dx,dy)=>dy>9&&dy>dx;
    const localX=e=>clamp((e.clientX-down.left)*down.scale,0,w);
    const slotAt=px=>{
      const i=down.buttons.findIndex(x=>x[1]>=px);
      return i<0?N-1:i;
    };
    el.onpointermove=e=>{
      if(!down||e.pointerId!==down.id)return;
      const dx=Math.abs(e.clientX-down.x),dy=Math.abs(e.clientY-down.y);
      if(vertical(dx,dy))return abort();
      if(dx>9||dy>9)clearTimeout(holdTimer);
      if(!down.drag&&(dx<6||dx<dy*1.25))return;
      clearTimeout(holdTimer);
      const speed=1000*(e.clientX-down.px)*down.scale/Math.max(8,e.timeStamp-down.last)/unit;
      down.speed=clamp(.47*down.speed+.53*speed,-34,34);down.px=e.clientX;down.last=e.timeStamp;
      down.drag=true;
      const px=localX(e),i=slotAt(px);
      const progress=clamp((px-margin-(unit+extra)/2)/unit,0,N-1);
      if(i!==target)Flow.buzz('tap');
      direct(progress,i);
    };
    el.onpointerup=e=>{
      if(!down||e.pointerId!==down.id)return;
      clearTimeout(holdTimer);
      const dx=Math.abs(e.clientX-down.x),dy=Math.abs(e.clientY-down.y);
      // A fast swipe can deliver pointerup in the next slot before the
      // last coalesced move. Use release coordinates in the initial boxes.
      const drag=down.drag||(dx>=10&&dx>=dy*1.25);
      const cancel=dy>65||vertical(dx,dy)||(!drag&&Math.max(dx,dy)>9);
      const slot=drag?slotAt(localX(e)):down.slot;
      if(down.drag&&!cancel&&e.timeStamp-down.last<70&&!solid)pos.v=clamp(down.speed*.28,-6,6);
      down=null;hold.t=0;
      // WebKit may consume a synthetic click after a captured touch.
      // Commit on release and keep click for keyboard and accessibility actions.
      ignore=true;
      if(el.tagName==='NAV'){
        releaseAt=performance.now();
        if(e.cancelable)e.preventDefault();
      }
      if(cancel)aim(active);
      else {aim(slot);pick(slot)}
      animate();
    };
    el.onpointercancel=el.onlostpointercapture=()=>{if(down)abort()};
    el.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      if(ignore&&e.detail){ignore=false;return}
      pick(+b.dataset.slot);
    };
    el.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();e.stopPropagation();
      const i=e.key==='Home'?0:e.key==='End'?N-1:clamp(+e.target.closest('button').dataset.slot+(e.key==='ArrowRight'?1:-1),0,N-1);
      buttons[i].focus({preventScroll:true});pick(i);
    };
    function resize(){if(!el.hidden){metric();paint()}}
    const observer=new ResizeObserver(resize);observer.observe(el);
    const handle=()=>animate(!allow());
    reduce.addEventListener?.('change',handle);
    update(active,true);
    return {update,names,theme,resize,link,scrub(p,animation){
      if(!animation)direct(p,Math.round(p));
      else {aim(Math.round(p),p);link(animation)}
    },destroy(){clearTimeout(holdTimer);destroyed=true;stop();observer.disconnect();reduce.removeEventListener?.('change',handle)}};
  }


  // The visual shell can finish retreating, but hit testing and the
  // accessibility tree must switch to the practice controls immediately.
  let flight=null;
  function lift(nav,show){
    const moving=flight?.playState==='running',style=moving?getComputedStyle(nav):null;
    const off={transform:'translate3d(0,32px,0) scale(.935)',opacity:0};
    const on={transform:'none',opacity:1};
    const first=moving?{transform:style.transform,opacity:style.opacity}:show?off:on;
    flight?.cancel();flight=null;delete nav.dataset.retreat;
    if(!allow()||!nav.animate)return;
    if(!show)nav.dataset.retreat='true';
    const clip=flight=nav.animate([first,show?on:off],{duration:show?325:181,easing:show?'cubic-bezier(.2,.8,.22,1)':'cubic-bezier(.36,0,.7,.4)'});
    clip.onfinish=clip.oncancel=()=>{if(flight===clip){flight=null;delete nav.dataset.retreat}};
  }
  function route(nav,dest,hidden){
    nav.oncontextmenu=e=>e.preventDefault();
    nav.ontouchend=e=>{if(releaseAt&&e.cancelable)e.preventDefault()};
    const names=Space.tabs(), theme=mode(), current=names.indexOf(dest);
    if(hidden||current<0){if(live&&!nav.hidden)lift(nav,false);nav.inert=true;nav.hidden=true;return}
    const show=nav.hidden;
    nav.inert=false;nav.hidden=false;nav.classList.add('dock-bar');
    if(!live||live.names.join()!==names.join()||live.theme!==theme){
      live?.destroy();live=build(nav,names,current,theme,(i,x)=>render(x));
    }else{
      if(show)live.resize();
      live.update(current,show);
    }
    if(show&&live)lift(nav,true);
  }
  let demoIndex=0;
  function studio(){
    chosen=mode();demoIndex=Space.tabs().indexOf('首页');
    modal('底栏动效',`<div class="d-stage">
      <div id="dockExample" class="dock-bar" role="group" aria-label="底栏预览"></div>
      <small id="exampleHint" aria-live="polite"></small></div>
      <div class="d-presets" role="group" aria-label="选择底栏样式">${Object.entries(modes).map(([k,[name]])=>`<button data-mode="${k}" aria-label="${name}" onclick="Dock.preview('${k}')" aria-pressed="false"><i class="mode-mark" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></i><span>${name}</span>${icon('tick',14)}</button>`).join('')}</div>
      <p class="d-note">${allow()?'点按或横拖上方预览，试试切换手感。':'已开启减少动态效果，预览会直接切换。'}</p>${big('应用到底栏','Dock.apply()')}${btn('应用配套主题','Dock.pair()','wide')}`);
    preview(chosen,false);
  }
  function preview(k,hop=true){
    chosen=k;clear();
    document.querySelectorAll('.d-presets [data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===k));
    $('exampleHint').textContent=modes[k][1];
    const el=$('dockExample');
    example=build(el,Space.tabs(),demoIndex,k,i=>{demoIndex=i;example.update(i)});
    if(hop){demoIndex=demoIndex===2?0:2;example.update(demoIndex)}
  }
  function clear(){example?.destroy();example=null}
  function apply(){
    state.dock=chosen;save();dismiss();
    route(document.querySelector('nav'),Space.tabs().includes(page)?page:'我的',false);
    const info=$('dockCurrent');if(info)info.textContent=modes[mode()][0];
    Flow.buzz('ok');
  }
  function entry(){return `<button class="v-item d-entry" aria-label="底栏动效" onclick="Dock.studio()"><i>${icon('dock',21)}</i><span><b>底栏动效</b><small id="dockCurrent">${modes[mode()][0]}</small></span>${icon('next',14)}</button>`}
  function tryStyle(el,k){clear();example=build(el,Space.tabs(),0,k,i=>example.update(i))}
  function pair(){Studio30.detail(['stretch','tabs','lens','flip','islands','ink'].indexOf(chosen))}
  return {tryStyle,pair,link(a){live?.link(a)},scrub(p,a){live?.scrub(p,a)},route,clear,apply,preview,studio,entry,mode};
})();

