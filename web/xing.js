'use strict';
// 小梦 · C. The folded corner, pleat, ribbon and little boots are separate
// paper layers. The artboard and the 240 × 240 portrait share the same paths.
const Xing=(()=>{
 const clamp=x=>Math.max(0,Math.min(1,x)),f=x=>Math.round(1000*x)/1000;
 const ease=x=>{x=clamp(x);return x*x*x*(10+x*(6*x-15))};
 const step=(t,l,r)=>ease((t-l)/(r-l));
 const arc=(t,l,h,r)=>step(t,l,h)*(1-step(t,h,r));
 const knocks=[1070,1570];
 // Bake a tiny tile once. No turbulence filters or bitmap work per frame.
 function grain(){
   const c=document.createElement('canvas');c.width=c.height=96;
   const ctx=c.getContext('2d');if(!ctx)return '';
   let v=63071;
   const next=()=>((v=Math.imul(v,1664525)+1013904223>>>0)/4294967296);
   const d=ctx.createImageData(96,96);
   for(let i=0;i<d.data.length;i+=4){
     const a=next()+next()+next()-1.5,b=a>0?255:53;
     d.data[i]=b;d.data[i+1]=b;d.data[i+2]=b-9;
     d.data[i+3]=Math.round(Math.abs(a)*(a>0?61:33));
   }
   ctx.putImageData(d,0,0);
   for(let i=0;i<184;i++){
     const x=next()*96,y=next()*96,a=next()*Math.PI*2,l=2+next()*5;
     ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+l*Math.cos(a),y+l*Math.sin(a));
     ctx.strokeStyle=i%3?'rgba(255,253,207,.18)':'rgba(88,87,63,.10)';ctx.lineWidth=.78;ctx.stroke();
   }
   return c.toDataURL();
 }
 const noise=grain();
 const ramps={
  sheet:['#f1f0cf','#d9dfc2','#cbd3b4','#d5d9b8'],
  plane:['#e4e8cb','#ccd3b5','#bac3a1','#929e79'],
  back:['#bac49d','#8c9978','#879568','#b7c29d'],
  shade:['#394025aa','#50553770','#51573832','#45432c00'],
  hand:['#dde3bd','#c7cead','#a9b18c','#7a8762'],
  foot:['#d8dfb5','#b3be98','#94a47c','#74825e'],
  stem:['#6c7c57','#8b9972','#a7b38d','#c7cead'],
  under:['#aa8d68','#d8bd95','#f3dcba','#fff4d7'],
  cream:['#fffdf0','#fff8e6','#f9e9ce','#efd5ae'],
  silk:['#343452','#444263','#5a597e','#474567'],
  dark:['#272122','#342d2c','#393130','#423c37'],
  sun:['#fffce990','#fff8d647','#efdab11f','#ffdcaf00'],
  ground:['#65472f68','#59413445','#67544c1a','#7e555000'],
  glow:['#efa48090','#eca07b65','#eca07b29','#efb79200']
 };
 const rad=['ground','glow','sun','foot'];
 const colors=Object.entries(ramps).map(([k,c])=>{
   const tag=rad.includes(k)?'radialGradient':'linearGradient';
   const a=rad.includes(k)?(k==='foot'?'cx=".3" cy=".2" r=".87"':'cx=".5" cy=".5" r=".5"'):
   k==='shade'?'x1=".35" y1=".28" x2=".5" y2=".64"':k==='sheet'?'x1="1" y1="1" x2=".12" y2=".05"':
   k==='hand'?'x1=".85" y1=".05" x2=".27" y2=".93"':k==='under'?'x1=".48" y1=".01" x2=".6" y2=".8"':
   k==='silk'?'x1=".2" y1=".06" x2=".64" y2="1"':'x1=".2" y1=".05" x2=".73" y2=".99"';
   return `<${tag} id="xk-${k}" ${a}>${c.map((v,i)=>`<stop offset="${[0,.38,.74,1][i]}" stop-color="${v}"/>`).join('')}</${tag}>`;
 }).join('');
 const defs=`<defs>${colors}
 <pattern id="xk-fibre" patternUnits="userSpaceOnUse" width="52" height="52"><image href="${noise}" width="52" height="52"/></pattern>
 <linearGradient id="xk-seam" gradientUnits="userSpaceOnUse" x1="182" y1="136" x2="169" y2="116">
 <stop stop-color="#595430" stop-opacity="0"/><stop offset=".72" stop-color="#62573b" stop-opacity=".17"/><stop offset="1" stop-color="#372f1c" stop-opacity=".43"/></linearGradient>
 <linearGradient id="xk-cast" gradientUnits="userSpaceOnUse" x1="180" y1="249" x2="188" y2="276">
 <stop stop-color="#32401f" stop-opacity=".57"/><stop offset="1" stop-color="#36391d" stop-opacity="0"/></linearGradient></defs>`;
 const paper=(d,paint,rim='',opacity=.9)=>`<path d="${d}" fill="url(#xk-${paint})" ${rim?'stroke="'+rim+'" stroke-width="1.25"':''}/><path d="${d}" fill="url(#xk-fibre)" opacity="${opacity}"/>`;
 const boot=(side,x,y,tilt)=>`<g data-joint="foot${side}" transform="translate(${x} ${y}) rotate(${tilt})">
   <path d="M-11-85L-10-12Q-6 3 12-5L11-85Z" fill="url(#xk-stem)"/>
   ${paper('M-12-18C-8-28 2-28 12-26Q38-22 35-6Q32 4 6 2Q-18 0-12-18Z','foot','#55582a22')}
   <path d="M5-24Q27-23 32-13" stroke="#ffffe173" stroke-width="1.25" fill="none"/>
   </g>`;
 const feet=boot('L',115,328,31)+boot('R',231,319,-32);
 // Blunt folded tip instead of a hand. The same joint is the contact point
 // for the screen ripple and the bookmark's wave.
 const wing=`<g data-joint="wing">
   ${paper('M228 180Q253 145 301 122C309 118 312 123 308 132Q287 176 254 220L228 230Z','hand','#ecf0d64d')}
   <path d="M250 158Q274 137 302 123" stroke="#fcf8d97a" stroke-width="1.35" fill="none"/>
   <path d="M250 160L263 151L266 200L245 219Z" fill="url(#xk-shade)" opacity=".4"/>
   <g data-joint="fist"><circle cx="305" cy="126" r="5" fill="transparent"/></g>
   <g data-joint="knock" fill="none" stroke="#e49b46" stroke-linecap="round" stroke-width="3.6" opacity="0"><path d="M296 111l-1-11m13 12 6-14m4 24 12-5"/></g>
 </g>`;
 const rear=`<g data-joint="back">
  ${paper('M31 284Q25 284 30 276L108 145L152 99L164 271Z','back')}
  <path d="M57 213L75 251L112 247L144 117Z" fill="#354225" opacity=".32"/>
  <g data-joint="ribbon">
   <path d="M84 203L112 199L90 271L80 257L60 268Z" fill="#393a27" opacity=".34"/>
   ${paper('M83 201L110 201L88 267Q87 270 86 267L78 255L61 265Q59 266 60 263Z','silk','#32294488',.65)}
   <path d="M85 206L63 261" stroke="#b2a7cb" fill="none" opacity=".47"/>
  </g>
  ${paper('M151 103L68 196Q55 209 59 218L65 230Q61 210 79 210L123 207Z','plane')}
  <path d="M60 211Q62 208 119 206" stroke="#edf3d281" stroke-width="1.6" fill="none"/>
 </g>`;
 const sheet=`<g data-joint="page">
  ${paper('M88 281L149 126L253 130L270 259Q272 265 266 266L92 284Z','plane')}
  <path d="M87 283L258 209L269 259L97 283Z" fill="url(#xk-cast)"/>
  <path d="M92 284L264 223L261 200Z" fill="#374420" opacity=".28"/>
  ${paper('M88 280L143 116Q146 105 152 101L238 27Q244 22 245 30L264 214Q265 219 260 220L93 284Q86 286 88 280Z','sheet','#92a77659')}
  <path d="M89 281L145 112M149 105L240 26" stroke="#fffce8" stroke-opacity=".74" stroke-width="1.6" fill="none"/>
  <path d="M92 283L259 219Q263 218 263 214" fill="none" stroke="#faf9d2" stroke-width="1.5" opacity=".68"/>
  <path d="M125 155L203 103L241 39L210 125L119 179Z" fill="url(#xk-seam)" opacity=".79"/>
 </g>`;
 const corner=`<g data-joint="corner">
  <path fill="#535531" opacity=".17" d="M129 157L210 104L233 47L173 100Z"/>
  ${paper('M129 153L145 111Q147 101 164 97L210 97L207 102L131 154Q127 157 129 153Z','under','#ead3b180')}
  <path d="M130 153L204 103" stroke="#fff5dba8" stroke-width="1.5" fill="none"/>
  ${paper('M144 113Q145 105 153 98L238 26Q244 21 245 27Q242 23 238 32L215 98Q214 102 210 102L166 102Q149 101 144 113Z','cream','#fffce18c')}
  <path d="M146 108Q149 102 156 97L239 26" fill="none" stroke="#fffef3" opacity=".88" stroke-width="1.8"/>
  <path d="M156 102L213 102" stroke="#9e7b4a" opacity=".25" stroke-width="1.2"/>
 </g>`;
 const face=`<g data-joint="face">
  <g data-joint="blush" fill="url(#xk-glow)" opacity="0"><ellipse cx="174" cy="176" rx="18" ry="11"/><ellipse cx="242" cy="168" rx="16" ry="10"/></g>
  <g data-joint="eyes" fill="url(#xk-dark)" stroke="#1b1816" stroke-width=".6">
    <ellipse cx="191" cy="158" rx="5.6" ry="12.4" transform="rotate(-8 191 158)"/>
    <ellipse cx="225" cy="153" rx="5.3" ry="12" transform="rotate(-8 225 153)"/>
  </g>
  <g data-joint="happy" opacity="0" fill="none" stroke="#37312d" stroke-width="4.6" stroke-linecap="round">
   <path d="M184 160Q190 149 198 158M218 155Q224 144 232 153"/>
  </g>
  <g data-joint="sleep" opacity="0" fill="none" stroke="#423731" stroke-width="3.4" stroke-linecap="round">
   <path d="M184 158q7 7 14-2M218 153q7 7 14-2"/>
  </g>
 </g>`;
 function figure(bust=false){
  return `<svg xmlns="http://www.w3.org/2000/svg" class="xing-art" viewBox="${bust?'63 15 240 240':'0 0 340 360'}" aria-hidden="true" data-mascot="小梦">
   ${defs}${bust?'':'<ellipse data-joint="shade" cx="168" cy="333" rx="145" ry="14" fill="url(#xk-ground)"/>'}
   <g data-joint="figure">${bust?'':feet}<g data-joint="upper">${wing}${rear}${sheet}${corner}${face}</g></g>
  </svg>`;
 }
 const attr=(n,a,v)=>{if(n&&n.getAttribute(a)!==String(v))n.setAttribute(a,v)};
 const transform=(n,v)=>attr(n,'transform',v);
 const alpha=(n,v)=>attr(n,'opacity',f(clamp(v)));
 const joint=svg=>Object.fromEntries([...svg.querySelectorAll('[data-joint]')].map(n=>[n.dataset.joint,n]));
 function rig(svg){
  const g=joint(svg);
  function paint(p={}){
   const {lean=0,dx=0,dy=0,sx=1,sy=1,blink=0,smile=0,sleep=0,look=0,down=0,wave=0,reach=1,curl=0,ribbon=0,shinL=30,shinR=-30,liftL=0,liftR=0,stepL=0,stepR=0,contact=0}=p;
   transform(g.upper,`translate(${f(168+dx)} ${f(262+dy)}) rotate(${f(lean)}) scale(${f(sx)} ${f(sy)}) translate(-168 -262)`);
   const t=pose.paperTime,u=t-pose.touchTime;
   const bounce=t==null||!(pose.touchTime>0)?0:arc(u,15,225,455)-.46*arc(u,225,465,755);
   const breath=t==null?0:Math.sin((t-170)*.0044)*step(t,0,480);
   transform(g.corner,`rotate(${f(curl+.8*breath+2.2*bounce)} 148 106)`);
   transform(g.ribbon,`rotate(${f(ribbon-1.6*breath-4.6*bounce)} 98 204)`);
   transform(g.wing,`translate(247 196) rotate(${f(wave)}) scale(${f(reach)}) translate(-247 -196)`);
   transform(g.face,`translate(${f(look)} ${f(down)})`);
   const eyes=clamp(Math.max(smile,sleep,blink));
   transform(g.eyes,`translate(0 156) scale(1 ${f(1-.95*eyes)}) translate(0 -156)`);
   alpha(g.eyes,1-step(Math.max(smile,sleep),.45,.75));alpha(g.happy,step(smile,.61,.88));
   alpha(g.sleep,step(sleep,.61,.88));alpha(g.blush,smile*.76);alpha(g.knock,contact);
   transform(g.footL,`translate(${f(113+stepL)} ${f(327-liftL)}) rotate(${f(shinL)})`);
   transform(g.footR,`translate(${f(232+stepR)} ${f(319-liftR)}) rotate(${f(shinR)})`);
  }
  function pose(t,reply=-5000,look=0){
   const A=(a,b,c)=>arc(t,a,b,c);
   const times=reply>0?[...knocks.filter(n=>n<reply-180),reply]:knocks;
   const pulse=(l,r,offset=0)=>Math.max(...times.map(n=>A(n-l+offset,n+offset,n+r+offset)));
   const push=pulse(137,237),draw=pulse(191,131,-131),echo=pulse(105,207,123);
   const wave=reply>0?A(reply+35,reply+295,reply+874):A(1770,2250,2900);
   const up=A(95,484,759),intro=1-step(t,0,632);
   const bounce=1.8*Math.sin(t*.0037);
   paint({lean:-8*intro+2.5*draw-3*push-2*up-4*wave,dy:12*intro-3*up-bounce+3*draw-4*push,
     dx:-6*intro-4*draw-2*push,sy:1-.033*draw+.028*push+.014*up,sx:1+.011*draw+.018*push,
     look:-6*intro+5*look+4*A(414,715,998),down:5*intro-2*push,smile:wave,
     blink:Math.max(A(337,438,535),A(1552,1626,1721),A(2799,2870,2972)),
     wave:22*intro-15*draw-8*push+wave*(-10+10*Math.sin(t*.018)),reach:.99-.13*draw+.24*push,
     curl:2*up-1.2*draw+1.8*echo-1.5*wave,ribbon:5*up+6*echo-3*wave,
     liftR:8*up+4*wave,shinR:-31-8*wave,contact:pulse(40,180,34)});
  }
  pose.paint=paint;pose.g=g;return pose;
 }
 return {figure,rig,knocks,step,arc,f,attr,transform,alpha,joint};
})();
