'use strict';
// Same character, two sizes. Keep the static portrait as a cached resource so
// list redraws and a swipe preview never create a second live SVG timeline.
const Opening=(()=>{
 const portrait='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(Xing.figure(true));
 const badge=()=>`<button type="button" class="xh-badge" aria-label="小梦 · 重看开屏" onclick="Opening.play(true)"><img alt="" draggable="false" src="${portrait}"></button>`;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const duration=3690,settle=duration-535;
 const clamp=x=>Math.min(1,Math.max(x,0));
 const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 let active=null,pending=false;
 const dawn=`<svg viewBox="0 0 800 280" preserveAspectRatio="none" aria-hidden="true">
   <path fill="currentColor" opacity=".12" d="M0 30C140 60 160 107 268 109S420 167 592 81Q711 13 800 0V280H0Z"/>
   <path fill="currentColor" opacity=".17" d="M0 80Q114 90 214 142T499 163C640 129 727 54 800 51V280H0Z"/>
   <path fill="currentColor" opacity=".22" d="M0 113C192 173 242 124 357 166Q513 234 674 146Q741 120 800 115V280H0Z"/>
   <path fill="currentColor" opacity=".34" d="M0 141C155 155 227 225 361 213C609 198 599 221 800 145V280H0Z"/>
   <path fill="currentColor" opacity=".33" d="M0 204C192 251 320 191 495 236Q661 249 800 205V280H0Z"/>
 </svg>`;
 function close(){
   pending=false;
   const a=active;if(!a)return;
   active=null;a.arrival?.cancel();a.sweep?.cancel();cancelAnimationFrame(a.frame);clearTimeout(a.timeout);
   a.el.remove();document.documentElement.classList.remove('xh-present');
   document.dispatchEvent(new Event('ydx-opening-end'));
   for(const [e,inert] of a.blocked)e.inert=inert;
   if(a.focus?.isConnected&&a.focus!==document.body)a.focus.focus?.({preventScroll:true});
 }
 function boot(){
   if(!Space.motion()||state.exam||window.ydxAction||!['首页','教务'].includes(page))return;
   if(document.hidden){pending=true;return}
   play();
 }
 function echo(a,x,y,small){
   const drop=document.createElement('i');
   drop.className='xh-wave'+(small?' reply':'');
   drop.style.left=x+'px';drop.style.top=y+'px';a.el.append(drop);
   drop.addEventListener('animationend',()=>drop.remove(),{once:true});
 }
 function respond(a,event){
   if(a!==active||a.leaving||a.still||a.hold||a.time-a.touch<425||a.count>=3)return;
   a.count++;a.touch=a.time;a.reply=a.time+185;
   a.last=a.time+125;a.finish=Math.max(a.finish,a.time+1150);
   const x=event?.clientX??innerWidth/2,y=event?.clientY??innerHeight/2;
   a.look=clamp(x/innerWidth)*2-1;
   echo(a,x,y,true);
   a.el.dataset.replied='true';a.hint.textContent='小梦收到啦';
 }
 function drawAt(t){
   const a=active;if(!a)return;
   a.time=t;
   const appear=ease(t/495),name=ease((t-472)/486);
   const z=1-.14*(1-appear)+.013*Math.sin(Math.PI*ease((t-205)/560));
   // The tip and bookmark settle just after the main gesture. No new timers.
   a.pose.paperTime=a.still?null:t;
   a.pose.touchTime=a.reply;
   a.art.style.transform=`translateY(${(1-appear)*29}px) scale(${z})`;
   a.art.style.opacity=.25+.75*appear;
   a.welcome.style.opacity=name;
   a.welcome.style.transform=`translateY(${(1-name)*12}px)`;
   a.hint.style.opacity=a.still?0:ease((t-1260)/360)*(1-ease((t-a.finish+420)/360));
   if(a.scene!=='knock'){Scenes30.animate(a,t);a.last=t;return}
   const times=a.reply>0?[...Xing.knocks.filter(n=>n<a.reply-180),a.reply]:Xing.knocks;
   const progress=Math.max(...times.map(n=>ease((t-n+32)/49)*(1-ease((t-n-17)/245))));
   a.background.style.transform=`scale(${1+.019*progress})`;
   a.pose(t,a.reply,a.look*ease((t-a.reply+170)/145)*(1-ease((t-a.reply-350)/353)));
   if(a.hold||a.still)return;
   for(const n of times){
     if(a.last<n&&t>=n&&t-n<124){
       a.el.dataset.strikes=String(++a.strikes);
       const hand=a.el.querySelector('[data-joint=fist]').getBoundingClientRect();
       echo(a,hand.left+hand.width*.56,hand.top+hand.height*.28,false);
       Flow.buzz('tap');
     }
   }
   a.last=t;
 }
 function leave(a){
   if(a.leaving)return;
   a.leaving=true;
   if(!Space.motion()||!a.art.animate)return close();
   const target=document.querySelector('main .xh-badge');
   const dest=target?.getBoundingClientRect(),start=a.art.getBoundingClientRect();
   const fly=dest?.width&&dest.top>=0&&dest.bottom<innerHeight&&innerHeight>485;
   // The portrait is a crop of the very same SVG. Follow its centre
   // instead of the feet along a shallow arc, independently of display Hz.
   const travel=()=>{
     const x=dest.x+dest.width*.5-(start.x+start.width*.538);
     const y=dest.y+dest.height*.5-(start.y+start.height*.375);
     const bend=Math.min(32,Math.abs(x)*.087+9)*Math.sign(x||1);
     const scale=dest.width*1.417/start.width;
     return Array.from({length:33},(_,i)=>{
       const u=i/32,p=ease(u),arc=Math.sin(p*Math.PI),shrink=ease(u*1.14);
       const transform=`translate3d(${x*p+bend*arc}px,${y*p-18*arc}px,0) rotate(${arc*5*Math.sign(x)}deg) scale(${1-(1-scale)*shrink})`;
       return {transform,opacity:1-ease((u-.67)/.3)};
     });
   };
   const curve='cubic-bezier(.33,.02,.22,1)';
   const anim=(el,frames,time,delay=0,easing=curve)=>el.animate(frames,{duration:time,delay,easing,fill:'both'});
   anim(a.background,[{opacity:1},{opacity:0}],421,30);
   anim(a.welcome,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(10px)'}],176);
   anim(a.hint,[{opacity:0},{opacity:0}],170);
   anim(a.skip,[{opacity:1},{opacity:0}],170);
   if(fly)a.arrival=anim(target,[{opacity:0,transform:'scale(.89)'},{opacity:1,transform:'scale(1.04)',offset:.69},{opacity:1,transform:'scale(1)'}],185,328,'ease-out');
   const end=anim(a.art,fly?travel():[{transform:'none',opacity:1},{transform:'translateY(-13px) scale(.96)',opacity:0}],518,0,fly?'linear':curve);
   const done=()=>{if(a===active)close()};
   end.addEventListener('finish',done,{once:true});a.timeout=setTimeout(done,605);
 }
 function play(force=false,hold=false){
   close();
   const still=!Space.motion()&&!hold;
   if((!force&&!hold&&(still||document.hidden))||state.exam)return;
   Dream43.refresh();
   const greeting=Dream43.at();
   const el=document.createElement('div');el.id='opening';el.className='xh-screen';
   el.dataset.sky=greeting.key;if(still)el.dataset.quiet='true';
   el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','医定行 · 小梦来敲门');
   el.innerHTML=`<div class="xh-daylight" aria-hidden="true">${Dream43.sky(greeting)}${dawn}</div>
   <div class="xh-lockup">
      <div class="xh-art" role="img" aria-label="小梦，带着奶油色折角和紫色书签的浅绿色纸页小人">${Xing.figure()}</div>
      <div class="dm-welcome"><div class="xh-title">医定行</div><div class="dm-say">${greeting.hi}，${greeting.line}</div></div>
      <div class="xh-hint" aria-live="polite">轻触屏幕，回应小梦</div>
   </div>
   <button type="button" class="xh-skip" aria-label="跳过开屏">${still?'关闭':'跳过'}</button>`;
   const get=s=>el.querySelector('.xh-'+s),a=active={
      el,focus:document.activeElement,hold,still,blocked:[],frame:0,time:0,touch:-1000,reply:-5000,last:-1,
      count:0,look:0,strikes:0,finish:settle,art:get('art'),background:get('daylight'),title:get('title'),welcome:el.querySelector('.dm-welcome'),
      hint:get('hint'),skip:get('skip'),pose:Xing.rig(el.querySelector('.xing-art'))
   };
   Scenes30.prepare(a,Scenes30.pick(greeting.scene));
   el.setAttribute('aria-label',el.getAttribute('aria-label')+' · '+greeting.hi);
   document.body.append(el);document.documentElement.classList.add('xh-present');
   for(const e of document.querySelectorAll('body>main,body>nav,body>#overlay')){a.blocked.push([e,e.inert]);e.inert=true}
   a.skip.onclick=e=>{e.stopPropagation();close()};
   el.onclick=e=>{if(e.target!==a.skip){if(still)close();else respond(a,e)}};
   if(hold||still){drawAt(still?2310:1790);return}
   a.start=performance.now();
   const step=now=>{
     if(active!==a)return;
     let t=Math.max(0,now-a.start);
     if(a.scene==='door'){
       // Don't skip a large part of the swing if WKWebView is still starting.
       // The timeline is time-based at both 60 and 120 Hz. Keep normal 30 Hz
       // steps too, and bound any added time even on a heavily loaded device.
       // The hand and the leading edge share the same timeline.
       if(a.sweep&&a.sweep.playState!=='finished'){
         t=Number(a.sweep.currentTime)||0;
         a.start=now-t;
       }
       const dt=t-a.time;
       if(dt>39&&(!a.sweep||a.sweep.playState==='finished')){
         const delay=Math.min(dt-22,Math.max(0,500-(a.slip||0)));
         a.slip=(a.slip||0)+delay;a.start+=delay;t-=delay;
       }
     }
     if(t>=a.finish)return leave(a);
     drawAt(t);a.frame=requestAnimationFrame(step);
   };
   a.step=step;
   if(a.scene==='door'){
     // Paint the first frame before starting the clock. Setup and the first
     // WebKit layout should not consume the first part of the action.
     drawAt(0);
     a.frame=requestAnimationFrame(()=>{
       if(active!==a)return;
       a.frame=requestAnimationFrame(now=>{
         if(active!==a)return;
         a.start=now;Door35.run(a);step(now);
       });
     });
   }else step(a.start);
 }
 document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&pending){pending=false;boot();return}
    const a=active;if(!a||a.still||a.hold)return;
    if(document.hidden){
      if(a.leaving)return close();
      cancelAnimationFrame(a.frame);a.sleep=performance.now();
      if(a.sweep&&a.sweep.playState!=='finished')a.sweep.pause();
    }else if(a.sleep){
      if(performance.now()-a.sleep>4500)return close();
      if(a.sweep?.playState==='paused')a.sweep.play();
      a.start=performance.now()-a.time;a.sleep=0;a.frame=requestAnimationFrame(a.step);
    }
 });
 document.addEventListener('keydown',e=>{
   if(!active)return;
   e.stopImmediatePropagation();
   if(e.key==='Escape'){e.preventDefault();close()}
   else if(e.key==='Tab'){e.preventDefault();active.skip.focus({preventScroll:true})}
   else if((e.code==='Space'||e.key==='Enter')&&e.target!==active.skip){e.preventDefault();respond(active)}
 },true);
 window.addEventListener('pagehide',close);
 reduce.addEventListener?.('change',e=>{if(e.matches)close()});
 return {boot,badge,play,close,drawAt,duration};
})();
