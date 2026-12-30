'use strict';
// Four independent layers: static atmosphere, pre-rendered 3D geometry,
// shallow water and touch/air. Everything is local and uses a single clock.
const GroveArt=(()=>{
 const TAU=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x)),fade=x=>clamp(x)**2*(3-2*clamp(x));
 function random(s){return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)}
 const urls=new Map(),images=new Map();
 function image(key){
   key=String(key);
   if(!urls.has(key)){
     const data=atob(document.getElementById('ydx-tree-'+key).textContent);
     const bytes=new Uint8Array(data.length);
     for(let i=0;i<data.length;i++)bytes[i]=data.charCodeAt(i);
     urls.set(key,URL.createObjectURL(new Blob([bytes],{type:'image/webp'})));
   }
   return urls.get(key);
 }
 function asset(key){
   key=String(key);
   if(!images.has(key)){
     const im=new Image();im.decoding='async';
     const ready=new Promise((resolve,reject)=>{im.onload=()=>resolve(im);im.onerror=reject});
     im.src=image(key);
     images.set(key,{im,ready});
   }
   return images.get(key);
 }
 function layer(w,h,d){
   const a=document.createElement('canvas');size(a,w,h,d);return a;
 }
 function size(a,w,h,d){
   a.width=Math.round(w*d);a.height=Math.round(h*d);
   a.getContext('2d').setTransform(a.width/w,0,0,a.height/h,0,0);
 }
 function fill(g,p){
   p.forEach((color,i)=>g.addColorStop(i/(p.length-1),color));return g;
 }
 function wash(c,y,a,b){return fill(c.createLinearGradient(0,y,0,a),b)}
 function disc(c,x,y,r,col,h=r){
   c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,h,0,0,TAU);c.fill();
 }
 function glow(c,x,y,r,h,col){
   c.save();c.translate(x,y);c.scale(r,h);
   const g=c.createRadialGradient(0,0,0,0,0,1);
   c.fillStyle=fill(g,[col,col.slice(0,7)+Math.round(parseInt(col.slice(7),16)*.31).toString(16).padStart(2,'0'),col.slice(0,7)+'00']);
   c.fillRect(-1,-1,2,2);c.restore();
 }
 const lights=[
  {sky:['#85cce1','#bee4e9','#fff0d3','#ffd9ab'],ridge:['#edcaaa','#c7c4b2','#89b7b2','#5b9998','#306f73','#20586a'],fog:'#fff1d6',water:['#deece0','#8bcdc8','#43979e','#217783'],sun:'#fffbdc',tint:null},
  {sky:['#a096d0','#e7bbd3','#ffba9b','#ffd57d'],ridge:['#e6a289','#d08c85','#ae7e89','#865e83','#5a5279','#374162'],fog:'#ffcca2',water:['#ffcf99','#eea499','#987ba2','#50587d'],sun:'#fff7c8',tint:['#ffd9a618','#85375538']},
  {sky:['#0d1e42','#1d3964','#435f8c','#999ccb'],ridge:['#8078a1','#626fa0','#414f82','#31416a','#1a3459','#0f2944'],fog:'#99b0cc',water:['#6884ab','#315e86','#1a4262','#0e2749'],sun:'#e0f5ff',tint:['#606cb74a','#0c245595']}
 ];
 // The ridges are continuous silhouettes. Midpoint displacement keeps the
 // coastline stable through growth, species changes, and dusk transitions.
 function mountain(c,r,w,h,y,s,j,p){
   const edge=[.255,.225,.189,.136,.09,.048][j]*s;
   const n=512,pts=new Float32Array(n+1);
   for(let i=0;i<=8;i++){
     const t=i/8;
     pts[i*64]=y-edge*(.34+Math.abs(t-.51)*1.23+.25*r()+.23*Math.sin(i*1.71+j*1.4))-.006*s;
   }
   for(let step=64;step>=2;step>>=1)
     for(let k=0;k<n;k+=step)pts[k+step/2]=(pts[k]+pts[k+step])*.5+edge*(r()-.5)*.56*(step/64)**.74;
   c.beginPath();c.moveTo(0,y+1);
   for(let i=0;i<=n;i++){
     const x=i*w/n,q=Math.min(y-1,pts[i]);c.lineTo(x,q);
     if(j>=3&&r()<.48){
       const a=(.11+r()**2)*(j-2)*s*.008;
       c.lineTo(x+a*.21,q-a*.21);c.lineTo(x+a*.12,q-a*.24);c.lineTo(x+a*.22,q-a);
       c.lineTo(x+a*.36,q-a*.38);c.lineTo(x+a*.28,q-a*.43);c.lineTo(x+a*.51,q+.5);
     }
   }
   c.lineTo(w,y+1);c.closePath();
   c.fillStyle=wash(c,y-edge,y,[p.ridge[j],p.ridge[j],p.fog+(j<3?'e2':j===5?'42':'8d')]);c.fill();
 }
 function sky(canvas,box,v){
   const {w,h,level:y,s}=box,c=canvas.getContext('2d'),p=lights[v],night=v===2,r=random(135);
   c.fillStyle=wash(c,0,y,p.sky);c.fillRect(0,0,w,h);
   const x=w*.809,sy=Math.max(85,y-s*(night?.336:v===1?.273:.319)),radius=s*(night?.039:.044);
   glow(c,x,sy,s*.58,s*.55,night?'#93dcff34':'#fff5c09a');
   if(night){
     for(let i=0;i<270;i++){
       const x=w*r(),q=y*r()**1.1;
       c.globalAlpha=.12+r()*.74;
       disc(c,x,q,.19+r()**3*s*.002,'#fffbea');
     }
     c.globalAlpha=1;
   }
   glow(c,x,sy,radius*3.4,radius*3.4,night?'#d3f8ff62':'#ffffd49f');
   disc(c,x,sy,radius,p.sun);
   if(night){
     for(let i=0;i<21;i++){
       const a=r()*TAU,d=r()*radius*.78;
       disc(c,x+Math.cos(a)*d,sy+Math.sin(a)*d,radius*r()*.18,'#85adc724');
     }
   }
   // Long ribbons of high cloud silhouetted against the light.
   for(let i=0;i<18;i++){
     const center=w*r(),cy=y-(.14+r()*.31)*s,len=s*(.07+.32*r());
     for(let k=0;k<9;k++){
       const t=r()-.5;c.globalAlpha=(.02+r()*.085)*(night?.35:1);
       disc(c,center+t*len,cy+t*s*.01-r()**2*s*.013,len*(.21+r()*.35),night?'#adcff9':'#fffbeb',s*(.0008+r()*.006));
     }
   }
   c.globalAlpha=1;
   // Small wisps at varying heights soften the boundary of the sky.
   const cloud=random(423);
   for(let i=0;i<8;i++){
      const origin=(i%2?.94:.065)*w,base=y*(.26+cloud()*.45);
      for(let j=0;j<14;j++){
        const u=cloud(),z=cloud();
        glow(c,origin+(.5-u)*w*.51,base+s*(.056*(.5-u)+.033*(z-.5)),s*(.056+z*.202),s*(.003+z*.042),night?'#9faff10b':'#fffef631');
      }
   }
   for(let j=0;j<6;j++){
     mountain(c,r,w,h,y,s,j,p);
     if(j<5){
       for(let q=0;q<9;q++){
         const u=cloud();
         glow(c,w*u,y-.024*s*(5-j)*(.45+u*.86),s*(.13+cloud()*.25),s*(.005+.028*cloud()),p.fog+(night?'21':'3e'));
       }
     }
     if(j===2||j===4)glow(c,x,y-s*.095,.55*s,.27*s,night?'#adccff2f':v?'#ffb46f90':'#fff1c196');
   }
   c.fillStyle=wash(c,y,h,p.water);c.fillRect(0,y,w,h-y);
   c.save();c.translate(0,y);c.scale(1,-.8);c.globalAlpha=.31;
   const cut=Math.min(y,(h-y)/.8);
   c.drawImage(canvas,0,(y-cut)*canvas.height/h,canvas.width,cut*canvas.height/h,0,0-cut,w,cut);c.restore();
   glow(c,x,y,.16*w,.4*s,night?'#c1edff75':'#fff0b8b2');
   for(let i=0;i<800;i++){
     const a=r(),q=y+a*a*(h-y),b=r();
     c.globalAlpha=.04+.18*r();
     disc(c,r()*w,q,(.002+r()**3*.046)*s,b>.3?p.sun:p.ridge[4],.16+r()*a*.6);
   }
   for(let i=0;i<120;i++){
     const a=r(),b=r()-.5;
     c.globalAlpha=.64*(1-a)*r();disc(c,x+b*s*(.05+a*.28),y+a*a*(h-y),s*(.001+r()*.026),p.sun,.2+r()*.74);
   }
   c.globalAlpha=1;
 }
 function blend(c,v,y,h){
    const tint=lights[v].tint;if(!tint)return;
    c.save();c.globalCompositeOperation='source-atop';c.fillStyle=wash(c,y,y+h,tint);
    c.fillRect(0,0,2000,2000);c.restore();
 }
 function tree(c,k,x,y,a,t){
   // Root coordinates are shared by all four physical models.
   const f=fade((t-.12)/.15),m=fade((t-.278)/.152),g=fade((t-.54)/.4);
   const draw=(key,width,alpha)=>{
     if(alpha<.002)return;
     c.globalAlpha=alpha;
     c.drawImage(asset(key).im,x-width*.5,y-width*.837,width,width);
   };
   const u=a*(.18+.82*t**.80);
   glow(c,x-.05*u,y,u*.36,u*.052,'#2f271d72');
   glow(c,x,y,u*.124,u*.038,'#221810bb');
   draw('bud',a*(1.08+3*t),1-f);
   draw('young',a*(.587+1.24*t),f*(1-m));
   draw('twig'+k,u,m*(1-g));
   draw(k,u,g);
   c.globalAlpha=1;
 }
 function plant(canvas,box,spec,p){
   const c=canvas.getContext('2d'),{w,h,x,y,a}=box,{kind,v}=spec;
   c.clearRect(0,0,w,h);
   c.drawImage(asset('shore').im,x-a*.5,y-.285*a,a,.5*a);
   tree(c,kind,x,y,a*[.705,.706,.731,.735,.724,.718,.719,.72,.74,.743,.726,.813][kind],p);
   blend(c,v,y-a*.51,a*.66);
   if(v){
     const lx=x-.232*a,ly=y-.082*a;
     glow(c,lx,ly,a*.096,a*.112,v===2?'#ffbd5dda':'#ffac416b');
     glow(c,lx,ly+.07*a,.15*a,.056*a,'#ffd36369');
     disc(c,lx,ly,.008*a,'#ffecb7',.011*a);
   }
 }
 function compose(canvas,box,bg,fg){
   const c=canvas.getContext('2d'),{w,h,x,y,a,s}=box;
   const line=y+a*.122;
   c.drawImage(bg,0,0,w,h);
   // Break the reflected silhouette into short, progressively softer strips.
   const seed=random(53),d=fg.height/h,reach=Math.min(h-line,a*.34);
   c.save();c.translate(0,line);c.scale(1,-1);
   for(let b=0;b<reach;){
     const u=b/reach,dy=.97+u+seed()*1.25,ry=(line-b*1.39-dy)*d;
     const shift=(.22+u)*s*.035*(seed()-.5+.34*Math.sin(b*.65));
     c.globalAlpha=(.28+.18*seed())*(1-u)**1.35;
     c.drawImage(fg,0,ry,fg.width,dy*d*1.38,shift,-b-dy,w,dy+.42);
     b+=dy;
   }
   c.restore();
   glow(c,x,line-.015*a,a*.47,a*.073,'#0e3e4589');
   c.drawImage(fg,0,0,w,h);
   return line;
 }


 const petals=['#ffe8ef','#ffed87','#ffdf76','#ff854a','#fff7ed','#e0d2ff','#bbd776','#ffb936','#fa667a','#efb8d7','#e6ca69','#c1a3fc'];
 function flake(c,x,y,r,a,col){
   c.save();c.translate(x,y);c.rotate(a);c.fillStyle=col;
   c.scale(r,.75*r*(.78+Math.sin(a*2)*.47));c.beginPath();
   c.moveTo(-1,0);c.quadraticCurveTo(-.2,-1.35,1,0);c.quadraticCurveTo(-.1,1.3,-1,0);c.fill();
   c.restore();
 }
 function air(state,now,t){
   const {box,spec,fx,line,particles}=state;
   const {s,w,h,x,y,a,level}=box,{v,kind}=spec;
   const c=fx.getContext('2d'),p=lights[v],night=v===2;
   c.clearRect(0,0,w,h);
   const sec=(now-state.start)/1000;Lake40.air(c,w,h,s,level,sec,night,spec.album);
   for(let i=0;i<56;i++){
     const [u,b,d]=particles[i],l=.5+.5*Math.sin(sec*1.7+d*60);
     const q=level+b*(h-level);
     if(q<line&&Math.abs(u*w-x)<a*.432)continue;
     c.globalAlpha=.54*l;
     disc(c,u*w+Math.sin(sec*.54+b*7)*s*.019,q,d*l*.032*s+.2,p.sun,.25+l*.37);
   }
   c.globalAlpha=1;
   // Light travels over a few narrow wavelets instead of refreshing the whole painting.
   for(let i=0;i<14;i++){
     const [u,b,d]=particles[i];
     const h0=(u+.059*sec)%1,q=line+h0*s*.172;
     if(q>h-3)continue;
     const wave=Math.sin(sec*1.9+b*24),offset=(1.5+3*h0)*wave;
     const sx=x+(b-.52)*a*.66,l=d*a*.16+9,scale=state.canvas.height/h;
     c.globalAlpha=.82*Math.sin(Math.PI*h0);
     c.drawImage(state.canvas,sx*scale,q*scale,l*scale,2.6*scale,sx+offset,q,l,2.6);
   }
   if(night){
      const k=(sec+7)%12;
      if(k<1.55){
         c.save();c.translate(w*(.86-k*.32),level*(.17+k*.245));c.rotate(-.55);
         c.globalAlpha=Math.sin(k/1.55*Math.PI)**2;
         c.fillStyle=fill(c.createLinearGradient(0,0,s*.24,0),['#fffcebb5','#e7faff00']);
         c.fillRect(0,-.52,s*.24,1.04);glow(c,0,0,5,5,'#fffcefbf');c.restore();
      }
   }
   // Concentric ripples propagate on a receding horizontal plane.
   c.strokeStyle=p.sun;c.lineWidth=.85;
   for(let i=0;i<4;i++){
     const time=(sec*.21+i*.25)%1;
     c.globalAlpha=.47*Math.sin(time*Math.PI)*(1-time);
     const x0=x+[-.32,.2,.36,-.223][i]*a;
     c.beginPath();c.ellipse(x0,line+[.025,.085,-.02,.12][i]*s,s*(.023+time*.13),s*(.004+time*.019),0,0,TAU);c.stroke();
   }
   for(let i=0;i<(night?34:23);i++){
     const [d,u,b]=particles[i],phase=sec*(.19+d*.32)+b*TAU;
     const alpha=(Math.sin(phase*2.5)+1)*.46;
     const px=x+(d-.5)*w+Math.sin(phase)*.045*s,py=y+(.116-u*.455)*s+Math.cos(phase*2)*.023*s;
     c.globalAlpha=alpha;
     if(night||i%4===0)glow(c,px,py,6,6,'#fff184b0');
     disc(c,px,py,.58+b*1.19,night?'#fff9ac':'#fffbea');
   }
   // Time advances as a sunlit arc across the water. The timer remains
   // authoritative, even after pause, wake, or a foreground transition.
   if(spec.run||state.preview){
     const radius=Math.min(.37*a,w*.41),depth=.048*a,cy=line+s*.037;
     const angle=Math.PI*(1-t);
     c.save();c.lineCap='round';
     c.strokeStyle=night?'#e6f6ff':'#fff9dc';c.globalAlpha=.26;c.lineWidth=1;
     c.beginPath();c.ellipse(x,cy,radius,depth,0,0,Math.PI);c.stroke();
     c.lineWidth=1.6;c.globalAlpha=.82;
     c.beginPath();c.ellipse(x,cy,radius,depth,0,angle,Math.PI);c.stroke();
     const px=x+radius*Math.cos(angle),py=cy+depth*Math.sin(angle);
     glow(c,px,py,11+2*Math.sin(sec*2),7,'#ffe499cc');disc(c,px,py,2.5,'#fffbdb');
     for(let k=0;k<2;k++){
       const life=(sec*.46+k*.5)%1;
       c.globalAlpha=.52*(1-life)**1.4;c.lineWidth=.85;c.beginPath();
       c.ellipse(px,py,life*.14*s,life*.022*s,0,0,TAU);c.stroke();
     }
     c.restore();
   }
   if(!spec.album){
     for(let i=0;i<11;i++){
       const [d,u,b]=particles[i],life=(d+sec*(.145+u*.108))%1;
       c.globalAlpha=Math.sin(life*Math.PI)*clamp((t-.35)*1.6);
       flake(c,x+(.48*(b-.5)+life*.22+Math.sin(life*9+i)*.06)*a,y+a*((-.243-u*.15)*t+life*.358),(.004+b*.006)*s,sec*(b*2+1)+i,petals[kind]);
     }
   }
   // A pair of distant swifts gliding across the valley.
   if(!night&&box.s>=240){
     c.strokeStyle='#2c455c';c.lineWidth=1.16;c.lineCap='round';
     for(let i=0;i<3;i++){
       const u=(.21+sec*.023)%1.32-.08,b=i*.035;
       const cx=w*u-s*b,cy=level-(.316+.025*Math.cos(u*9+i*.54)-i*.006)*s;
       const r=(.011-i*.0016)*s,dy=(-.27+.36*Math.sin(6*sec-i))*r;
       c.globalAlpha=.62-i*.1;c.beginPath();c.moveTo(cx-r,cy+dy);
       c.quadraticCurveTo(cx-r*.3,cy-r*.4,cx,cy);c.quadraticCurveTo(cx+r*.3,cy-r*.43,cx+r,cy+dy-r*.36);c.stroke();
     }
   }
   c.globalAlpha=1;
   for(const f of state.pulses){
     const z=(now-f.at)/f.duration;if(z<0||z>1)continue;
     if(f.water){
       c.strokeStyle=p.sun;c.lineWidth=1;
       for(let i=0;i<3;i++){
         const u=clamp(z*1.3-i*.14);
         c.globalAlpha=(1-u)*.88;
         c.beginPath();c.ellipse(f.x,f.y,s*u*.217,s*u*.045,0,0,TAU);c.stroke();
       }
     }else for(let j=0;j<(f.big?52:13);j++){
       const [d,u,b]=particles[j],life=clamp((z-b*.21)*1.27),r=1-(1-life)**3;
       c.globalAlpha=clamp((1-life)*3)*clamp(life*10);
       const dx=(d-.5)*s*(f.big?1.12:.53),dy=s*(f.big?.36:.19);
       const q=f.y+dy*(1.3*life*life-(.21+.56*u)*r),xx=f.x+dx*r+Math.sin(life*6)*s*.03;
       if(j%4===1)glow(c,xx,q,7,7,'#fff898eb');
       flake(c,xx,q,(.003+b*.008)*s,life*9+j,j%4?petals[kind]:p.sun);
     }
   }
   c.globalAlpha=1;
   state.pulses=state.pulses.filter(f=>now-f.at<f.duration);
 }
 function measure(canvas,spec){
   const w=canvas.clientWidth,h=canvas.clientHeight,s=Math.min(w,h);
   const safe=parseFloat(getComputedStyle(canvas.closest('section').querySelector('header')).paddingTop)||0;
   const room=Math.max(120,h-safe-61);
   const a=Math.min(w*.945,h*(spec.run?.67:1.14),room*1.155,spec.album?room*.92:Infinity);
   const y=spec.run?Math.min(h*.684,h-134):spec.album?h*.72:Math.min(h*.724,h*.57+.177*a);
   
   return {w,h,s,a,y,x:w/2,level:y-a*.064};
 }
 let cur=null;
 function tearDown(){
   if(!cur)return;
   const st=cur;cur=null;
   cancelAnimationFrame(st.id);st.observer?.disconnect();st.visibility?.disconnect();st.pending++;
   for(const a of [st.bg,st.fg])if(a)a.width=a.height=1;
 }
 function render(st,p){
   const {canvas,bg,fg,box,spec}=st;
   plant(fg,box,spec,p);
   st.line=compose(canvas,box,bg,fg);
   st.phase=p;
 }
 function frame(st,now){
   if(cur!==st)return;
   if(!st.canvas.isConnected){tearDown();return}
   if(document.hidden||st.asleep||!st.loaded||!st.motion)return;
   const {spec}=st;
   if(now-st.last>=(st.weak?41:st.preview||st.pulses.length?15:31)){
     const preview=!!st.preview;
     const p=preview?clamp((now-st.preview)/5700):spec.p;
     if(preview||p!==st.phase){
       if(preview||!spec.run||Math.abs(p-st.phase)>.035||p===1)render(st,p);
       else if(now-st.drawTime>135){
         const k=clamp((now-st.drawTime)/490),next=st.phase+(p-st.phase)*k;
         render(st,Math.abs(p-next)<.00004?p:next);st.drawTime=now;
       }
     }
     if(preview&&p===1){st.preview=0;st.done?.();st.done=null;pulse(null,null,true)}
     air(st,now,st.phase);st.last=now;
   }
   if(!spec.paused||st.pulses.length||st.preview)st.id=requestAnimationFrame(n=>frame(st,n));
 }
 function wake(st){cancelAnimationFrame(st.id);frame(st,performance.now())}
 function pulse(x,y,big=false){
   const st=cur;if(!st?.loaded||!st.motion)return;
   const {box}=st;st.pulses=st.pulses.slice(-2);
   st.pulses.push({x:x??box.x,y:y??box.y-box.a*.31,big,water:y!=null&&y>st.line-.02*box.a,at:performance.now(),duration:big?2450:1200});
   if(st.spec.paused)wake(st);
 }
 function preview(done){
   if(!cur?.loaded||!cur.motion)return false;
   cur.done=done;cur.preview=performance.now();wake(cur);return true;
 }
 function endPreview(){
    if(!cur)return;
    if(cur.awaiting){cur.pending++;cur.awaiting=false}
    if(!cur.preview)return;
    cur.preview=0;cur.done=null;render(cur,cur.spec.p);
 }
 function layout(st,animate){
   if(st!==cur||!st.canvas.isConnected)return;
   const {canvas,fx,spec}=st,box=measure(canvas,spec);
   const {w,h}=box;if(w<1||h<1)return;
   const changed=!st.box||st.box.w!==w||st.box.h!==h;
   if(changed){
     const d=Math.min(devicePixelRatio||1,st.weak?1.6:2.5,Math.sqrt(1810000/(w*h)));
     size(canvas,w,h,d);size(fx,w,h,Math.min(d,1.65));
     st.bg=layer(w,h,d);st.fg=layer(w,h,d);st.box=box;
   }
   if(changed||st.v!==spec.v){sky(st.bg,box,spec.v);st.v=spec.v}
   if(st.loaded){
     if(st.motion&&animate&&!changed&&st.drawTime){
       // Preserve the previous image on a separate compositor layer while
       // the next island is drawn. An interrupted switch starts from here.
       const old=st.prior;
       const prior=document.createElement('canvas');prior.width=canvas.width;prior.height=canvas.height;
       const copy=prior.getContext('2d');copy.drawImage(canvas,0,0);
       if(old?.isConnected){
         copy.globalAlpha=parseFloat(getComputedStyle(old).opacity);
         copy.drawImage(old,0,0);old.remove();
       }
       prior.setAttribute('aria-hidden','true');st.prior=prior;canvas.parentElement.append(prior);
       const a=prior.animate([{opacity:1},{opacity:0}],{duration:445,easing:'cubic-bezier(.3,.08,.21,1)'});
       a.onfinish=a.oncancel=()=>{prior.remove();if(st.prior===prior)st.prior=null};
     }
     render(st,st.preview?st.phase:spec.p);st.drawTime=performance.now();
     if(st.motion&&animate&&!st.prior){
       canvas.animate([{opacity:.68},{opacity:1}],{duration:420,easing:'cubic-bezier(.23,.74,.14,1)'});
     }
     if(st.motion)wake(st);else fx.getContext('2d').clearRect(0,0,w,h);
   }else canvas.getContext('2d').drawImage(st.bg,0,0,w,h);
 }
 function scene(canvas,kind,p,v,flags={}){
   const motion=Space.motion(),spec={kind,p,v,...flags};
   if(cur?.canvas!==canvas){
     tearDown();const r=random(73494);
     const st=cur={canvas,fx:canvas.nextElementSibling,pulses:[],start:performance.now(),
       particles:Array.from({length:56},()=>[r(),r(),r()]),last:-100,motion,pending:0,
       weak:navigator.hardwareConcurrency<=4||navigator.deviceMemory<=3};
     st.observer=new ResizeObserver(()=>{
       if(st.box&&(st.canvas.clientWidth!==st.box.w||st.canvas.clientHeight!==st.box.h))layout(st,false);
     });
     st.observer.observe(canvas);
     if(window.IntersectionObserver){
       st.visibility=new IntersectionObserver(entries=>{
          if(st!==cur)return;
          const sleeping=!entries[entries.length-1].isIntersecting;
          if(st.asleep!==sleeping){st.asleep=sleeping;wake(st)}
       });
       st.visibility.observe(canvas);
     }
   }
   const st=cur,old=st.spec;
   st.spec=spec;st.motion=motion;
   const same=old&&old.album===spec.album&&old.kind===kind&&old.v===v&&old.run===spec.run;
   if(same&&st.loaded&&old.paused===spec.paused&&!spec.bloom&&old.run){
     if(!motion||document.hidden||spec.paused)render(st,p);
     return;
   }
   st.preview=0;st.done=null;st.awaiting=false;
   const keys=['shore',kind,...(spec.run||p<1?['bud','young','twig'+kind]:[])];
   const token=++st.pending;
   if(!st.box)layout(st,false);
   const show=()=>{
     if(cur!==st||token!==st.pending||!canvas.isConnected)return;
     st.loaded=true;
     if(old&&!same)st.pulses=[];
     layout(st,!same);
     if(spec.bloom)pulse(null,null,true);
   };
   const assets=keys.map(asset);
   if(assets.every(o=>o.im.complete&&o.im.naturalWidth))show();
   else Promise.all(assets.map(o=>o.ready)).then(show).catch(()=>{if(cur===st)canvas.setAttribute('aria-label','未能读取本地树木图像')});
 }
 // Decode only the species being previewed. Switching views invalidates
 // pending asynchronous work without forcing a redraw of the study page.
 function startPreview(done){
   const st=cur;if(!st?.motion||!st.loaded)return;
   const key=++st.pending;st.awaiting=true;
   Promise.all(['bud','young','twig'+st.spec.kind].map(k=>asset(k).ready)).then(()=>{
     if(st===cur&&st.pending===key){st.awaiting=false;if(!preview(done))done()}
   }).catch(done);
   return true;
 }
 document.addEventListener('visibilitychange',()=>{
   if(cur&&!document.hidden)wake(cur);
 });
 function header(canvas,v){
    if(!canvas?.isConnected||!canvas.clientWidth)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    size(canvas,w,h,Math.min(devicePixelRatio,2));
    sky(canvas,{w,h,level:h*.79,s:h*1.69},v);
 }
 return {scene,image,pulse,header,startPreview,endPreview,tearDown};
})();
