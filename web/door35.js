'use strict';
// Door-only rig. Work in stage space for the hinge, grip and planted soles.
// Every other joint is animated in the character's own coordinate system.
const Door35=(()=>{
 const f=x=>+x.toFixed(3), attr=(el,k,v)=>{if(el.getAttribute(k)!==String(v))el.setAttribute(k,v)};
 const move=(n,v)=>attr(n,'transform',v), alpha=(n,x)=>attr(n,'opacity',f(x));
 const step=(t,l,h)=>{let q=Math.max(0,Math.min(1,(t-l)/(h-l)));return q*q*q*(10-15*q+6*q*q)};
 const arc=(t,l,h,r)=>step(t,l,h)*(1-step(t,h,r));
 const frame=`<g data-joint="hall" stroke-linejoin="round">
 <defs>
  <linearGradient id="hall-wall" x2=".1" y2="1"><stop stop-color="#ffe3af"/><stop offset=".6" stop-color="#fff4d9"/><stop offset="1" stop-color="#f7cfad"/></linearGradient>
  <linearGradient id="door-face" x2=".6" y2="1"><stop stop-color="#e4daf1"/><stop offset=".6" stop-color="#bfadd9"/><stop offset="1" stop-color="#9886bc"/></linearGradient>
  <linearGradient id="hall-wood" x2="1" y2=".8"><stop stop-color="#fbfaf1"/><stop offset="1" stop-color="#e5d5c2"/></linearGradient>
  <linearGradient id="hall-glass" x2=".35" y2="1"><stop stop-color="#fffbdf"/><stop offset="1" stop-color="#ffdb9b"/></linearGradient>
 </defs>
 <rect x="52" width="226" y="20" height="287" rx="15" fill="url(#hall-wood)" stroke="#937f74" stroke-width="2.5"/>
 <rect x="65" width="200" y="33" height="270" rx="5" fill="url(#hall-wall)" stroke="#a48a74" stroke-width="3"/>
 <path d="M66 190Q106 168 168 197T264 171V256H66Z" fill="#edbb94" opacity=".53"/>
 <path d="M66 212Q102 192 159 220T264 200V264H66Z" fill="#e4a080" opacity=".6"/>
 <path d="M66 244H264V301H66Z" fill="#ffe6bf"/><path d="M70 248H261M58 301V37Q58 26 69 26H259" fill="none" stroke="#fff5e4" stroke-width="3"/>
 <path d="M36 308H294" stroke="#ba9986" stroke-linecap="round" stroke-width="3"/>
 <path data-joint="beam" fill="#ffcd72" opacity=".32"/>
 </g>`;
 // A rigid door turns as one surface. The compositor can keep rotating it
 // during the WKWebView startup work, with no path or gradient rebuilds.
 const front=`<div class="xh-projection35" aria-hidden="true"><div class="xh-leaf35">
   <div class="xh-tail35"></div><div class="xh-rim35"></div>
   <svg class="xh-face35" viewBox="0 0 198 268" preserveAspectRatio="none" stroke-linejoin="round" stroke-linecap="round">
     <path data-joint="panel" d="M1 1H197V267H1Z" fill="url(#door-face)" stroke="#8674a3" stroke-width="1.4"/>
     <rect x="8" y="8" width="182" height="252" rx="2.5" stroke="#fcf8ff" fill="none" stroke-width="2.2"/>
     <path d="M36 108V66C36-14 162-14 162 66V108Z" fill="url(#hall-glass)" stroke="#9b88ae" stroke-width="3"/>
     <path d="M61 39Q68 34 78 32L149 91V105H138Z" fill="white" opacity=".45"/>
     <rect x="23" y="169" width="152" height="73" rx="4" fill="#b4a0cd" stroke="#9c8ab6" stroke-width="1.8"/>
     <rect x="17" y="130" width="17" height="32" rx="4" fill="#76628b"/>
     <g class="xh-lever35"><path d="M26 140H57" stroke="#9b683e" stroke-width="10"/><path d="M26 140H57" stroke="#ffcd77" stroke-width="6.5"/></g>
   </svg></div></div>`;
 const angle=t=>step(t,90,1550)*1.786+.024*arc(t,1220,1515,1820);
 const turn=t=>'rotateY('+angle(t).toFixed(7)+'rad)';
 function run(a){
   if(!a.leaf.animate)return;
   const duration=1820;
   const keys=Array.from({length:92},(_,i)=>({transform:turn(i*20)}));
   a.sweep=a.leaf.animate(keys,{duration,fill:'both',easing:'linear'});
 }
 function prepare(svg,figure,a){
   svg.querySelector('[data-joint="shade"]').insertAdjacentHTML('beforebegin',frame);
   a.art.insertAdjacentHTML('beforeend',front);
   a.projection=a.art.lastElementChild;
   a.leaf=a.projection.firstElementChild;
   a.lever=a.leaf.querySelector('.xh-lever35');
 }
 function pose(a,t,react){
   const g=a.g,S=(x,y)=>step(t,x,y),A=(x,y,z)=>arc(t,x,y,z);
   const swing=angle(t),c=Math.cos(swing),sn=Math.sin(swing);
   const X=u=>264-198*c*u/(1-.141*u*sn);
   const away=S(1390,1980);
   if(!a.sweep)a.leaf.style.transform=turn(t);
   if(away<1){
     if(t<=700||a.hold)a.lever.setAttribute('transform',`rotate(${f(10.5*A(110,288,613))} 26 140)`);
     alpha(g.beam,.33*S(480,1050));
     attr(g.beam,'d','M65 302H'+f(Math.min(265,X(1)))+'L'+f(Math.min(244,X(1)-23))+' 342H21Z');
     const scale=(1-.093*away).toFixed(6);
     move(g.hall,`translate(165 231) scale(${scale}) translate(-165 -231)`);
     a.projection.style.transform=`scale(${scale})`;
   }
   alpha(g.hall,1-away);a.projection.style.opacity=1-away;
   const left=S(892,1506),right=S(1440,2060),stride=(left+right)*.5;
   const liftL=A(900,1190,1495),liftR=A(1440,1705,2045);
   const wave=A(1800,2190,3020),peek=A(526,902,1460),smile=Math.max(react,A(1910,2290,2840));
   const zoom=.625+.375*S(670,2280),cx=164+4*stride,base=297+36*stride;
   const sx=cx-168*zoom,sy=base-333*zoom;
   move(g.figure,`translate(${f(sx)} ${f(sy)}) scale(${zoom.toFixed(6)})`);
   move(g.shade,`translate(${f(cx)} ${f(base)}) scale(${(.47+.53*stride).toFixed(5)} .76) translate(-168 -333)`);
   const sway=-3.1*A(841,1369,1750)+2.5*A(1440,1900,2180);
   // Plant each shoe in stage space until the other shoe has landed.
   a.pose.paint({
    stepL:(136-23*left-sx)/zoom-113,stepR:(202+30*right-sx)/zoom-232,
    liftL:327-(293+34*left-12*liftL-sy)/zoom,liftR:319-(288+31*right-13*liftR-sy)/zoom,
    shinL:30+9*liftL,shinR:-30-6*liftR,
    lean:-6.2*peek+sway-3*smile,dx:-6*peek,dy:-3.8*(liftL+liftR)+2.6*(A(1370,1515,1670)+A(1880,2040,2240)),
    look:-6*peek+react*a.look*5,down:-1.5*peek+2*smile,
    wave:23*(1-S(890,1640))+wave*(-11+12*Math.sin(t*.018))-12*react,
    blink:Math.max(A(1087,1160,1260),A(2730,2830,2930)),smile,
    curl:-1.3*peek+1.7*(liftL+liftR)-1.2*wave,ribbon:7*(liftL-liftR)+2*wave
   });
 }
 return {prepare,pose,run};
})();
