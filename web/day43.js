'use strict';
// Device time for a personal greeting. Campus records always use school time.
const Dream43=(()=>{
 const periods=[
   {from:5, key:'dawn',hi:'早上好',line:'一起迎接新的一天',scene:['door','knock','wipe']},
   {from:11,key:'noon',hi:'中午好',line:'记得好好吃饭',scene:['nap','peek','door']},
   {from:14,key:'tea',hi:'下午好',line:'伸个懒腰，再出发',scene:['stack','wipe','peek']},
   {from:18,key:'dusk',hi:'晚上好',line:'今天也辛苦了',scene:['knock','door','stack']},
   {from:22,key:'night',hi:'晚上好',line:'记得早点休息',scene:['nap','peek','knock']}
 ];
 const at=(hour=new Date().getHours())=>periods.slice().reverse().find(p=>p.from<=hour)||periods[4];
 const brief=p=>p.hi+(p.key==='night'?'<span class="night44">，早点休息</span>':'');
 // The small live portrait is independent of the full-size character rig.
 // Scope the paint servers as well as joint names (including swipe previews).
 let serial=0;
 const head=Xing.figure(true).replaceAll('data-joint=','data-dm=').replace('class="xing-art"','class="dream-face"');
 function portrait(whole=false){
   const art=whole?Xing.figure(false).replaceAll('data-joint=','data-dm=').replace('class="xing-art"','class="dream-face"'):head;
   return art.replaceAll('xk-','dm'+(++serial)+'-');
 }
 function home(title='教务'){
   const p=at();
   return `<div class="dream-home" data-sky="${p.key}"><button type="button" class="xh-badge" aria-label="小梦 · 重看开屏" onclick="Opening.play(true)">${portrait()}</button><div class="dream-copy"><strong>${title}</strong><small>${brief(p)}</small></div></div>`;
 }
 function refresh(){
   if(document.hidden)return;
   const p=at();
   for(const h of document.querySelectorAll('main .dream-home')){
     if(h.dataset.sky===p.key)continue;
     h.dataset.sky=p.key;h.querySelector('small').innerHTML=brief(p);
   }
 }
 // No frequent timers, animation frames or full-page updates on the home page.
 let alarm;
 function arm(){
   clearTimeout(alarm);
   if(document.hidden)return;
   refresh();
   const now=new Date(),next=new Date(now);
   next.setHours(periods.find(p=>p.from>now.getHours())?.from??29,0,0,40);
   alarm=setTimeout(arm,Math.max(100,next-now));
 }
 window.addEventListener('pageshow',arm);
 window.addEventListener('pagehide',()=>clearTimeout(alarm));
 document.addEventListener('visibilitychange',arm);
 window.addEventListener('focus',arm);
 const flight=`<g stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none" opacity=".82">
   <path d="M0 8q6-1 9 3q2-6 8-7M26 1q4 0 6 3q1-4 5-5M-16 20q4 0 6 3q2-5 6-5"/></g>`;
 const leaf=`<path d="M0 0Q3-16 20-12Q17 2 0 0" fill="#65ae7d"/><path d="M0 0L15-10" stroke="#cde9ae" fill="none" stroke-width="1.2"/>`;
 const plane=`<path d="M-28-6L23-17L-17 1Z" fill="#fffaf1"/><path d="M-17 1L23-17L-12 11Z" fill="#c98361"/><path d="M-12 11L-9 3L23-17Z" fill="#ac6859"/><path d="M-11 0L23-17L-1 10Z" fill="#ff9869"/>`;
 const objects={
   dawn:`<g transform="translate(282 66)"><g class="dm-flight">${flight}</g></g>`,
   noon:`<g transform="translate(280 75)"><g class="dm-leaf">${leaf}</g></g><g transform="translate(312 49) scale(.59)"><g class="dm-leaf second">${leaf}</g></g>`,
   tea:`<g transform="translate(294 78)"><g class="dm-plane">${plane}</g></g>`,
   dusk:`<g transform="translate(111 78)"><g class="dm-flight">${flight}</g></g>`
 };
 const spark=(x,y,i)=>`<g transform="translate(${x} ${y})"><path d="M0-5Q0-1 4 0Q0 0 0 5Q0 0-4 0Q0 0 0-5" class="dm-star" fill="#ffebb1" style="animation-delay:${-i*.38}s"/></g>`;
 function sky(p){
   const night=p.key==='night',late=night||p.key==='dusk';
   const [x,y,r]=({dawn:[83,100,30],noon:[104,62,22],tea:[92,75,24],dusk:[310,110,37],night:[335,63,22]})[p.key];
   const stars=night?[[72,54],[48,124],[372,38],[350,94],[114,103],[249,119],[303,158],[181,128]].map(([x,y],i)=>spark(x,y,i)).join(''):'';
   return `<svg class="dm-horizon" viewBox="0 0 420 234" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
     <radialGradient id="dm-glow"><stop stop-color="var(--shine)" stop-opacity=".78"/><stop offset="1" stop-color="var(--shine)" stop-opacity="0"/></radialGradient>
     <linearGradient id="dm-disc" x2="0" y2="1"><stop stop-color="var(--disc1)"/><stop offset="1" stop-color="var(--disc2)"/></linearGradient>
    </defs>
    ${stars}
    <g transform="translate(${x} ${y})"><g class="dm-sun">
      <circle r="${4*r}" fill="url(#dm-glow)"/>
      ${night?'<path d="M8-22A23 23 0 1 0 22 10A24 24 0 0 1 8-22" fill="url(#dm-disc)"/>':`<circle r="${r}" fill="url(#dm-disc)"/>`}
    </g></g>
    <g class="dm-cloud" opacity="${late?'.13':'.58'}" fill="#fff9f0">
      <path d="M-30 102Q20 101 32 95T65 94Q73 94 85 100L128 102Z"/>
      <path d="M264 95Q300 94 315 88T348 87Q358 82 379 89T461 95Z"/>
    </g>
    ${objects[p.key]||''}
   </svg>`;
 }
 return {home,at,sky,refresh,portrait};
})();
