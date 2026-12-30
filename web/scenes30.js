'use strict';
// Every cameo and launch scene draws the same folded-paper character.
const Scenes30=(()=>{
 const scenes={knock:'敲敲屏幕',peek:'探头问好',door:'推门而来',stack:'接住课本',nap:'书桌小憩',wipe:'擦去雾气'};
 const memory='ydx-opening-30';
 let previous='';
 function pick(preferred=[]){
   try{previous=localStorage.getItem(memory)||previous}catch{}
   const options=[...Object.keys(scenes),...preferred,...preferred].filter(k=>k!==previous);
   const chosen=options[Math.floor(Math.random()*options.length)];
   previous=chosen;try{localStorage.setItem(memory,chosen)}catch{}
   return chosen;
 }
 const {step,arc,alpha,attr,f,transform:move}=Xing;
 const star=(x,y,r,fill='#f9bb61')=>`<g transform="translate(${x} ${y}) scale(${r})"><path d="M0-12Q2-1 11 0Q2 1 0 12Q-2 1-11 0Q-2-1 0-12" fill="${fill}"/></g>`;
 const stars=star(70,110,1.25)+star(92,87,.58,'#ed8977')+star(286,88,.92);
 const book=(x,y,w,c)=>`<g transform="translate(${x} ${y})">
   <path d="M${w} 0H10Q0 0 0 10T10 20H${w}Z" fill="${c}"/>
   <path d="M${w-1} 3H12Q4 3 4 10T12 17H${w-1}Z" fill="#fff6df"/>
   <path d="M${w-2} 5H14Q8 5 8 10M${w-6} 13H48" stroke="#dccfb5" fill="none"/>
   <path d="M29 3l-2 24 6-5 5 6 3-25Z" fill="#d89c63"/>
 </g>`;
 const journal=`<g stroke-linecap="round" stroke-linejoin="round">
   <path d="M64 258Q144 249 172 267Q212 251 283 260L271 319Q221 303 169 316Q124 305 55 317Z" fill="#706188"/>
   <path d="M69 248Q134 237 174 256Q213 239 279 250L269 310Q214 294 169 310Q114 295 59 310Z" fill="#e6d1aa"/>
   <path d="M70 243Q138 225 173 252Q213 230 280 241L267 304Q211 288 169 306Q116 288 60 303Z" fill="#fff9e8" stroke="#ded2bb"/>
   <path d="M173 252L169 305" stroke="#dfd2b8" stroke-width="2"/>
   <path d="M91 258q33-6 57 4m-59 9q33-6 55 3m50-10q27-9 55-6m-58 18q28-9 46-7" stroke="#c7bdac" stroke-width="2.5" fill="none"/>
   <path d="M177 253L163 317L169 313L175 320L184 251" fill="#84709c"/>
 </g>`;
 const glasses=`<g fill="#ddedff32" stroke="#4e485e" stroke-width="3.1" transform="rotate(-8 207 156)">
  <circle cx="188" cy="156" r="16"/><circle cx="228" cy="156" r="16"/><path d="M204 153Q208 150 212 153" fill="none"/></g>`;
 const props={
   peek:`<g data-joint="margin"><path d="M22 318L64 92L231 38L206 284Z" fill="#706087" opacity=".16"/>
     <path d="M15 311L57 87L214 36Q221 35 220 43L182 267Z" fill="#c9bbdf"/>
     <path d="M22 305L63 91L216 42L177 262Z" fill="#f7ecd6"/><path d="M17 302L58 85L210 38L169 255Z" fill="#fff9eb"/>
     <path d="M64 94L26 288" stroke="#decfb6" stroke-width="2"/><path d="M166 52l-11 60-9-9-16 14 11-58Z" fill="#9c87bd"/></g>`,
   stack:`<g data-joint="tower">${book(38,246,118,'#84719d')}${book(47,226,112,'#bf8062')}${book(29,206,118,'#68978c')}
     <g data-joint="slide">${book(42,186,109,'#a7799a')}</g></g>`,
   nap:`<g data-joint="desk">${journal}<g data-joint="zz" stroke="#9282b3" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none">
     <path d="M266 84h12l-12 14h12m10-37h15l-15 18h15M298 30h21l-21 21h21"/></g></g>`,
   wipe:`<g data-joint="dust">${stars}${star(66,200,.66)}${star(304,187,.92,'#eca583')}</g>`
 };
 function prepare(a,k){
   a.scene=k;a.el.dataset.scene=k;
   a.el.setAttribute('aria-label','医定行 · 小梦'+scenes[k]);
   const svg=a.el.querySelector('.xing-art');
   if(k==='door')Door35.prepare(svg,a.pose.g.figure,a);
   if(props[k])svg.insertAdjacentHTML('beforeend',props[k]);
   if(k==='wipe'){
     a.art.insertAdjacentHTML('beforeend','<i class="xh-fog" aria-hidden="true"></i>');
     a.fog=a.art.lastElementChild;
   }
   a.g=Xing.joint(svg);
   a.hint.textContent={knock:'轻触屏幕，回应小梦',nap:'轻触屏幕，叫醒小梦',stack:'轻触屏幕，帮小梦接住书',door:'轻触屏幕，和小梦打招呼',peek:'轻触屏幕，和小梦打招呼',wipe:'轻触屏幕，和小梦一起擦亮今天'}[k];
 }
 function animate(a,t){
   const {g,scene:k}=a,S=(x,y)=>step(t,x,y),A=(l,h,r)=>arc(t,l,h,r);
   const react=a.reply>0?A(a.reply-148,a.reply+176,a.reply+871):0;
   if(k==='door')return Door35.pose(a,t,react);
   const happy=a.reply>0?react:A(1780,2240,2830);
   const wave=A(1534,2155,2835);
   const p={lean:-3*happy+1.1*Math.sin(t*.003),dy:1.85*Math.sin(t*.004),look:react*a.look*6,
    smile:happy,wave:wave*(-10+13*Math.sin(t*.017))-12*react,blink:Math.max(A(478,558,642),A(2690,2777,2871)),
    curl:1.6*wave-1.4*react,ribbon:-4*wave+3*react,liftR:wave*5};
   if(k==='peek'){
     const emerge=S(75,895),lean=A(193,829,1466),stepOut=S(923,1700);
     move(g.margin,`translate(${-f(233*stepOut)} ${f(42*stepOut)}) rotate(${-f(8*stepOut)} 46 282)`);
     alpha(g.margin,1-S(1090,1595));alpha(g.shade,emerge);
     move(g.figure,`translate(${f(-95*(1-emerge)+9*lean)} 0)`);
     p.lean+=9*lean;p.look+=-8*lean;p.down=3*lean;
     p.liftL=9*A(932,1240,1574);p.liftR+=9*A(1309,1545,1852);
     p.ribbon+=7*A(1070,1394,1724);p.wave+=29*(1-stepOut);
   }else if(k==='stack'){
     const lean=A(207,981,1620),drift=A(477,1113,1783),settle=A(1360,1690,1944);
     const rise=1-S(0,700);
     move(g.tower,`translate(${f(-43*rise+6*lean)} ${f(9*rise-5*lean+5*settle)}) rotate(${f(7*rise-5*lean+1.2*settle)} 96 246)`);
     move(g.slide,`translate(${f(-33*drift+8*settle)} ${f(-12*drift)}) rotate(${f(-14*drift+4*settle)} 89 200)`);
     p.lean+=-4*lean+2*settle;p.dx=-5*lean;p.dy+=4*settle;p.down=7*drift;p.look-=9*drift;
     p.wave+=19*lean;p.curl-=2*drift;p.ribbon-=5*lean;
     if(!a.hold&&!a.still&&a.last<1660&&t>=1660)Flow.buzz('tap');
   }else if(k==='nap'){
     const wake=Math.min(1740,a.reply>0?a.reply+90:1740);
     const sleepy=1-S(wake-241,wake+251),jump=A(wake-190,wake+220,wake+585);
     const out=S(2260,3020);
     p.sleep=sleepy;p.smile*=1-sleepy;p.dy+=17*sleepy-7*jump;p.sy=1-.11*sleepy+.025*jump;
     p.down=7*sleepy;p.lean+=7*sleepy-3*jump;p.wave+=29*sleepy;p.curl+=2*sleepy;p.ribbon+=4*jump;
     move(g.desk,`translate(0 ${f(40*out)})`);alpha(g.desk,1-out);
     move(g.zz,`translate(${f(3+Math.sin(t*.003)*4)} ${f(18-18*S(0,1800))})`);alpha(g.zz,sleepy);
   }else if(k==='wipe'){
     const clear=S(300,1880),sweep=A(287,928,1949);
     p.lean-=6*sweep;p.wave-=32*sweep;p.look+=6*sweep;p.ribbon+=6*sweep;
     a.fog.style.setProperty('--x',f(91-78*clear)+'%');a.fog.style.setProperty('--y',f(50-19*sweep)+'%');
     a.fog.style.setProperty('--size',f(11+65*clear)+'%');a.fog.style.opacity=f(1-S(820,1764));
     alpha(g.dust,A(770,1538,2360));move(g.dust,`translate(0 ${f(23-38*clear)})`);
     a.title.style.clipPath=`inset(0 ${f((1-S(478,1590))*100)}% 0 0)`;
   }
   a.pose.paint(p);
 }
 const cache=new Map();
 function sprite(k){
   if(cache.has(k))return cache.get(k);
   const el=document.createElement('div');el.innerHTML=Xing.figure(k==='peek');
   const svg=el.querySelector('svg'),pose=Xing.rig(svg);
   const joyful=['goal','medal','happy','exam'].includes(k),studying=['ai','year','lamp'].includes(k);
   pose.paint({smile:+joyful,lean:joyful?-4:studying?2:0,down:studying?6:0,look:k==='offline'?-5:0,wave:joyful?-11:studying?16:0,blink:k==='offline'?.38:0});
   const add=x=>svg.insertAdjacentHTML('beforeend',x);
   if(joyful)add(stars);
   if(studying){pose.g.face.insertAdjacentHTML('beforeend',glasses);add(journal)}
   if(k==='sort')add(props.stack);
   if(k==='lamp')add('<path d="M40 296V138Q40 120 56 120H78" stroke-width="8" stroke="#cc975f" fill="none"/><path d="M56 110H95L117 149H36Z" fill="#ffc974"/><path d="M51 149H113L164 277H10Z" fill="#ffe39766"/>');
   if(k==='offline')add('<path d="M49 293h32m50 0h32" fill="none" stroke="#765775" stroke-width="7"/><path d="M72 278h27v31H72zm49 0h20v31h-20z" fill="#d68671"/><path d="M98 286h11m-11 12h11m-4-33-6-12m19 13 9-12" stroke-width="5" stroke="#ad7267"/>');
   if(k==='medal')add(`<path d="M218 190l26 65 26-65" stroke="#b46f68" stroke-width="13" fill="none"/><circle cx="244" cy="259" r="29" fill="#f8cb74"/>${star(244,259,1.65,'#fff4bd')}`);
   const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));
   cache.set(k,url);return url;
 }

 function cameo(k){return `<img class="xh-cameo" data-mood="${esc(k)}" draggable="false" alt="" src="${sprite(k)}">`}
 const days=()=>{const log=new Set(state.log.map(x=>x.day));let d=0;while(d<3660&&log.has(C.day(C.after(Date.now(),-d))))d++;return d};
 function goal(el){
   if(!el.isConnected||$('opening')||!Space.motion()||!b||!db||!state.log.length)return;
   const tag=C.day()+'-'+state.i;
   try{if(localStorage.getItem('ydx-cheer')===tag)return;localStorage.setItem('ydx-cheer',tag)}catch{return}
   const node=el.closest('.today-plan'),week=days()===7;
   if(!node)return;
   const mark=document.createElement('div');mark.className='xh-cheer';mark.role='status';
   mark.innerHTML=cameo(week?'medal':'goal')+'<span>'+(week?'连续学习七天':'今天的目标完成了')+'</span>';
   node.append(mark);
   const a=mark.animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none',offset:.16},{opacity:1,offset:.78},{opacity:0,transform:'translateY(-7px)'}],{duration:2390,easing:'ease-in-out'});
   a.onfinish=a.oncancel=()=>mark.remove();
 }
 function mount(main,area){
   if(area==='首页'&&!b){
     const badge=main.querySelector('.xh-brand .xh-badge');
     if(badge)badge.innerHTML=cameo('peek');
   }
   if(area==='结果'&&session?.end)main.querySelector('header')?.insertAdjacentHTML('afterend',cameo('exam'));
   if(area==='我的'&&daytimeLate()){
     const img=main.querySelector('.profile .xh-badge img');if(img)img.src=sprite('lamp');
   }
 }
 const daytimeLate=()=>new Date().getHours()>=22||new Date().getHours()<5;
 return {pick,prepare,animate,scenes,cameo,sprite,goal,mount};
})();
