'use strict';
// One map for every scale. Only the visible diamond is rasterized; cell
// addresses do not depend on the size of the island or the category lens.
const Island48=(()=>{
 const tau=Math.PI*2,aspect=.56,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const first=[[0,0],[-1,-1],[1,-1],[-1,1],[1,1],[-2,0],[2,0],[0,2],[0,-2],
   [-2,-2],[2,2],[-2,2],[2,-2],[0,1],[0,-1],[1,0],[-1,0],
   [1,2],[-1,-2],[2,-1],[-2,1],[1,-2],[-1,2],[-2,-1],[2,1]];
 const initial=new Map(first.map(([i,j],n)=>[i*5+j,n]));
 function address(i,j){
   const r=Math.max(Math.abs(i),Math.abs(j));
   if(r<=2)return initial.get(i*5+j);
   const side=i===-r&&j<r?0:i===r&&j>-r?1:j===-r?2:3;
   const offset=[j,-j,-i,i][side]+r;
   // Rotate the four slots as a unit so repeating question types do
   // not divide a large map into four monochrome quadrants.
   return (2*r-1)**2+offset*4+((side+Math.floor(hash(r,offset)*4))&3);
 }
 const colors=['#f1bfca','#2a6d47','#edb632','#da4f28','#f2ecdd','#aa92ed','#6e9d3c'];
 const sprites=new Map();
 function load(k){
   if(!sprites.has(k)){
     const img=new Image();
     const promise=new Promise(resolve=>{
       img.onload=()=>{
         const c=document.createElement('canvas');c.width=c.height=384;
         const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(img,0,0,384,384);
         // A single bilinear sample of a full crown at map scale turns
         // the leaves into speckles. Average in steps, once per species.
         const levels=[c];
         for(let r=192;r>=12;r/=2){
           const layer=document.createElement('canvas');layer.width=layer.height=r;
           layer.getContext('2d').drawImage(levels.at(-1),0,0,r,r);levels.push(layer);
         }
         // Below twelve pixels retain a quiet silhouette and a readable
         // trunk. The individual tree and its record keep the same address.
         const tiny=document.createElement('canvas');tiny.width=tiny.height=24;
         const t=tiny.getContext('2d'),leaf=['#c78987','#25664b','#c89535','#b55a37','#ede1cc','#8978af','#55804b'][k];
         ellipse(t,13,21,7,1.7,'#254d3738');
         t.fillStyle='#614932';t.fillRect(11,9,2,12);
         if(k===1){
           poly(t,leaf,12,1,19,17,5,17);poly(t,'#163e3857',12,1,19,17,12,17);
         }else{
           const rx=k===6?5:7.6;
           ellipse(t,12,10,rx,7.6,leaf);ellipse(t,10.5,8,rx*.72,5,'#fff6c638');
         }
         const mini=document.createElement('canvas');mini.width=mini.height=12;
         mini.getContext('2d').drawImage(tiny,0,0,12,12);
         sprites.set(k,{levels,tiny,mini,promise});resolve();
       };
       img.onerror=()=>{sprites.delete(k);resolve()};
       img.src=GroveArt.image(k);
     });
     sprites.set(k,{promise});
   }
   return sprites.get(k).promise;
 }
 const ellipse=(g,x,y,a,b,c)=>{
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,tau);g.fill();
 };
 const poly=(g,c,...p)=>{
   g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fillStyle=c;g.fill();
 };
 function hash(i,j){
   let n=(Math.imul(i+71,2246822519)^Math.imul(j+31,3266489917))>>>0;
   return (Math.imul(n^(n>>>15),668265263)>>>0)/4294967296;
 }
 function ground(g,w,h,ox,oy,unit,n,cells,night){
   const a=unit*n/2,b=a*aspect,d=clamp(unit*.31,6,31);
   g.clearRect(0,0,w,h);g.save();g.translate(ox,oy);
   // An elliptical shadow beneath the two beveled, speckled soil faces.
   g.save();g.translate(0,b*.38+d);g.scale(1,.42);
   const shade=g.createRadialGradient(0,0,0,0,0,a*1.02);
   shade.addColorStop(0,'#06190fcc');shade.addColorStop(.5,'#051c1799');shade.addColorStop(1,'#031b1200');
   g.fillStyle=shade;g.fillRect(-a,-a,a*2,2*a);g.restore();
   for(const sign of [-1,1]){
     g.save();g.transform(sign,-aspect,0,1,0,b);
     const soil=g.createLinearGradient(0,0,0,d);
     soil.addColorStop(0,'#514123');soil.addColorStop(.49,sign<0?'#ac7041':'#83502f');soil.addColorStop(1,sign<0?'#795233':'#553722');
     g.fillStyle=soil;g.fillRect(0,-.8,a,d+.8);
     const step=Math.max(2,d*.34);
     const first=Math.floor(Math.max(0,sign===1?-ox:ox-w)/step);
     const last=Math.min(Math.ceil(a/step),first+Math.ceil(w/step)+2);
     for(let i=first;i<last;i++){
       const k=hash(i,sign),x=i*step;
       if(x+step*.5<a)ellipse(g,x+step*.33,d*(.48+.38*k),step*(.18+.3*k),step*.13,k>.62?'#ffd09038':'#44261449');
       if(k>.34)poly(g,'#5a742d',x,0,x+step*.51,d*(.29+k*.15),Math.min(a,x+step),0);
     }
     g.fillStyle=sign<0?'#7b9a44':'#4b773a';g.fillRect(0,-.9,a,d*.24+.9);
     g.fillStyle=sign<0?'#c9ea78':'#8aba60';g.fillRect(0,-.9,a,1.8);g.restore();
   }
   const grass=g.createLinearGradient(-a,-b,a,b);
   [['#e0ea8d',0],['#a8d86b',.49],['#66a55a',1]].forEach(([c,p])=>grass.addColorStop(p,c));
   poly(g,grass,-a,0,0,-b,a,0,0,b);
   if(unit>6)for(const {x,y,i,j} of cells){
      const u=unit/2,v=u*aspect,r=hash(i,j);
      poly(g,r>.45?'#e4f6a51f':'#317a4220',x-u,y,x,y-v,x+u,y,x,y+v);
      g.lineWidth=Math.min(1,unit*.027);g.strokeStyle='#366b342b';g.stroke();
      if(unit>20){
        g.fillStyle='#f5ffac54';g.fillRect(x-u*.3,y+v*.45,u*.085,.8);
        const cx=x+u*(r-.5),cy=y+v*(hash(j,i)-.5)*.89;
        g.lineCap='round';g.lineWidth=clamp(unit*.012,.7,1.4);
        for(let l=-1;l<=1;l++){
          g.strokeStyle=l===1?'#fcf7b79c':'#438a4270';g.beginPath();g.moveTo(cx+l*.035*unit,cy);
          g.lineTo(cx+l*.067*unit,cy-(l===0?.053:.032)*unit);g.stroke();
        }
        if(r>.8)ellipse(g,x+u*.38,y-v*.26,unit*.014,unit*.013,'#fff4ba');
      }
   }
   if(night)poly(g,'#174a654b',-a,0,0,-b,a,0,0,b);
   g.restore();
 }
 function mount(box,v,choose){
   const canvas=box.querySelector('canvas'),g=canvas.getContext('2d');
   const bg=document.createElement('canvas'),grass=bg.getContext('2d');
   const night=box.dataset.sky==='night'||document.documentElement.dataset.tone==='dark';
   const cam=v.cam??={x:0,y:0,z:1};
   const points=new Map();
   let w,h,scale,ox,oy,unit,dpr,grid,cells=[],hits=[],raf=0,animation,pressed,second,last=0,dirty=true,disposed=false,wait=0;
   let appeared=0,onscreen=true;
   const radius=Math.max(2,Math.ceil((Math.sqrt(v.s.total)-1)/2)),n=2*radius+1;
   const limit=()=>Math.max(4,Math.min(1e5,135/scale));
   function schedule(){
     if(disposed||raf||!onscreen||!canvas.isConnected||document.hidden)return;
     raf=requestAnimationFrame(frame);
   }
   function size(){
     if(!canvas.isConnected)return dispose();
     w=canvas.clientWidth;h=canvas.clientHeight;if(!w||!h)return;
     dpr=Math.min(3,window.devicePixelRatio||1,Math.sqrt(3200000/(w*h)));
     canvas.width=bg.width=Math.round(w*dpr);
     canvas.height=bg.height=Math.round(h*dpr);
     for(const c of [g,grass])c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
     scale=Math.min((w-16)/n,(h-65)/(n*aspect+.56));
     scale=Math.max(.0001,scale);dirty=true;schedule();
   }
   function check(){
     cam.z=clamp(cam.z,1,limit());
     if(cam.z===1){cam.x=cam.y=0;return}
     const edge=n*.5*(1-.63/cam.z);
     const i=clamp(cam.x+cam.y/aspect,-edge,edge),j=clamp(-cam.x+cam.y/aspect,-edge,edge);
     cam.x=(i-j)/2;cam.y=(i+j)*aspect/2;
   }
   function layout(){
     check();unit=cam.z*scale;
     ox=w/2-cam.x*unit;oy=h/2+13-cam.y*unit;grid=unit*Math.ceil(3.8/unit);
     box.classList.toggle('zoom48',cam.z>1.001);
     const minus=box.querySelector('.minus48'),plus=box.querySelector('.plus48');
     minus.disabled=cam.z<=1.001;plus.disabled=cam.z>=limit()-.01;
     const reset=box.querySelector('.reset48');
     reset.textContent=cam.z<=1.001?'全景':Math.round(cam.z*100)+'%';
     // Walk only the viewport in depth order. Downsample exceptionally
     // dense overviews and return to individual trees at a readable scale.
     const stride=Math.max(1,Math.ceil(3.8/unit)),half=unit*.5*aspect;
     const lo=Math.max(-2*radius,Math.floor(-oy/half)-3),hi=Math.min(2*radius,Math.ceil((h-oy)/half)+3);
     const left=Math.floor(-ox*2/unit)-2,right=Math.ceil((w-ox)*2/unit)+2;
     cells=[];hits=[];
     for(let diag=Math.ceil(lo/stride)*stride;diag<=hi;diag+=stride){
       const d=Math.min(2*radius+diag,2*radius-diag),start=Math.max(-d,left);
       for(let x=Math.ceil((start+diag)/(2*stride))*2*stride-diag;x<=Math.min(d,right);x+=stride*2){
         const i=(diag+x)/2,j=(diag-x)/2,slot=address(i,j),plot=v.s.plot(slot);
         const cell={i,j,x:x*unit/2,y:diag*half,plot,slot};
         cells.push(cell);
         if(!plot)continue;
         const size=unit*[.65,.79,.95][plot.level]*[.85,1,1,.84,1,.86,.94][plot.kind];
         hits.push({...cell,x:ox+cell.x,y:oy+cell.y,size});
       }
     }
     ground(grass,w,h,ox,oy,unit,n,cells,night);
     dirty=false;
   }
   function frame(now){
     raf=0;
     if(!canvas.isConnected)return dispose();
     if(!w||!h||!onscreen||disposed||document.hidden)return;
     const motion=Space.motion();
     if(animation){
       const p=motion?clamp((now-animation.time)/280,0,1):1;
       const k=1-(1-p)**3;
       for(const a of ['x','y','z'])cam[a]=animation.start[a]+k*(animation.goal[a]-animation.start[a]);
       if(p===1)animation=null;dirty=true;
     }
     if(dirty)layout();
     if(!appeared)appeared=now;
     const age=now-appeared,growing=motion&&age<720&&!points.size&&hits.length<180;
     g.clearRect(0,0,w,h);g.drawImage(bg,0,0,w,h);
     const wind=motion&&hits.length<120&&unit>22;
     for(const {plot,size,x,y,slot} of hits){
       const {kind,level,f}=plot;
       const dim=v.f!==-1&&v.f!==f;
       const tint=colors[kind];
       if(unit<12){
         g.globalAlpha=dim?.23:1;
         const miniature=sprites.get(kind)?.[grid*dpr>15?'tiny':'mini'];
         const length=grid*(.55+.074*level);
         if(miniature)g.drawImage(miniature,x-length*.5,y-length*.84,length,length);
         else ellipse(g,x,y-grid*.29,length*.32,length*.33,tint);
         continue;
       }
       const k=growing?clamp((age-slot%11*21)/430,0,1):1;
       const growth=1-(1-k)**3*.43;
       const art=sprites.get(kind)?.levels?.[clamp(Math.round(Math.log2(384/(size*dpr))),0,5)];
       g.globalAlpha=dim?.22:1;
       if(v.f===f)ellipse(g,x,y,unit*.33,unit*.17,'#fffad8a8');
       if(v.f===f&&v.selected===plot.index){
         g.strokeStyle='#fffce8';g.lineWidth=2;
         g.beginPath();g.ellipse(x,y,unit*.34,unit*.17,0,0,tau);g.stroke();
       }
       ellipse(g,x+size*.07,y+size*.007,size*.31,size*.082,'#2649163d');
       ellipse(g,x,y,size*.15,size*.04,'#324e1f66');
       if(art){
         const shear=wind?Math.sin(now*.0014+x*.013+y*.006)*.022:0;
         g.save();g.translate(x,y);g.transform(1,0,shear,growth,0,0);
         g.drawImage(art,-size*.49,-size*(kind===1?.84:.86),size,size);g.restore();
       }else ellipse(g,x,y-size*.39,size*.30,size*.34,tint);
     }
     g.globalAlpha=1;
     if(wind&&hits.length&&!points.size&&!animation){
       for(let i=0;i<7;i++){
         const t=(now*.000092+i*.271)%1,x=w*hash(i,4)+Math.sin(t*tau+i)*16,y=h*(.08+t*.72);
         ellipse(g,x,y,2.2,1.2,night?'#fff7beab':'#ffcabaac');
       }
     }
     if(animation||growing)schedule();
     else if(wind&&hits.length&&!points.size){clearTimeout(wait);wait=setTimeout(schedule,48)}
   }
   function animate(goal){
     if(!w)return;
     animation={start:{...cam},goal,time:performance.now()};schedule();
   }
   function zoom(k,x=w/2,y=h/2+13){
     if(k===0)return animate({x:0,y:0,z:1});
     const z=clamp(cam.z*k,1,limit());
     const anchor=(1/cam.z-1/z)/scale;
     animate(z===1?{x:0,y:0,z:1}:{x:cam.x+(x-w/2)*anchor,y:cam.y+(y-h/2-13)*anchor,z});
   }
   function hit(x,y){
     let found=null,best=Infinity;
     for(const t of hits){
       if(v.f!==-1&&v.f!==t.plot.f)continue;
       const d=Math.hypot(x-t.x,(y-t.y+t.size*.37)*.82);
       if(d<best&&d<Math.max(16,t.size*.44)){best=d;found=t}
     }
     return found;
   }
   function tap(x,y){
     if(!v.s.total)return;
     if(unit<36){zoom(Math.max(2,Math.min(5,55/unit)),x,y);return}
     const t=hit(x,y);
     if(t)choose(t.plot);
   }
   const local=e=>{
     const b=canvas.getBoundingClientRect();
     return {x:e.clientX-b.left,y:e.clientY-b.top};
   };
   const pair=()=>{
     const [a,b]=points.values();
     return {d:Math.max(3,Math.hypot(a.x-b.x,a.y-b.y)),x:(a.x+b.x)/2,y:(a.y+b.y)/2};
   };
   canvas.onpointerdown=e=>{
     if(e.button!==0)return;
     pendingTap=null;clearTimeout(timer);const p=local(e);animation=null;
     points.set(e.pointerId,p);canvas.setPointerCapture(e.pointerId);
     if(points.size===1)pressed={...p,start:{...cam},moved:false};
     else if(points.size===2){pressed.moved=true;second={...pair(),start:{...cam}}}
   };
   canvas.onpointermove=e=>{
     if(!points.has(e.pointerId))return;
     const p=local(e);points.set(e.pointerId,p);
     if(points.size===2&&second){
       const {d,x,y}=pair(),s=second.start,z=clamp(s.z*d/second.d,1,limit());
       cam.x=s.x+(second.x-w/2)/(s.z*scale)-(x-w/2)/(z*scale);
       cam.y=s.y+(second.y-h/2-13)/(s.z*scale)-(y-h/2-13)/(z*scale);cam.z=z;
     }else if(points.size===1&&pressed){
       const dx=p.x-pressed.x,dy=p.y-pressed.y;
       if(Math.hypot(dx,dy)<5&&!pressed.moved)return;
       pressed.moved=true;
       cam.x=pressed.start.x-dx/(scale*cam.z);cam.y=pressed.start.y-dy/(scale*cam.z);
     }else return;
     dirty=true;schedule();
   };
   function end(e){
     if(!points.has(e.pointerId))return;
     points.delete(e.pointerId);second=null;
     if(points.size===1){pressed={...[...points.values()][0],start:{...cam},moved:true};return}
     if(!points.size&&pressed&&!pressed.moved&&e.type==='pointerup'){
       const {x,y}=local(e),time=performance.now();
       if(time-last<270&&last){clearTimeout(timer);zoom(0);last=0}
       else if(cam.z>1.001){last=time;timer=setTimeout(()=>{if(canvas.isConnected&&!points.size)tap(x,y)},275)}
       else pendingTap={x,y};
     }
     pressed=null;schedule();
   }
   // A touch may synthesize a click *after* pointerup. If selecting a
   // tree scrolls first, that click can land on the newly exposed toolbar.
   let timer,pendingTap;
   canvas.onclick=()=>{
     const p=pendingTap;pendingTap=null;
     if(p)tap(p.x,p.y);
   };
   canvas.onpointercancel=canvas.onpointerup=end;
   canvas.addEventListener('wheel',e=>{
     if(!v.full&&!e.ctrlKey&&!e.metaKey)return;
     e.preventDefault();const {x,y}=local(e);
     zoom(Math.exp(-clamp(e.deltaY,-200,200)*.005),x,y);
   },{passive:false});
   canvas.onkeydown=e=>{
     if(['+','=','-','0'].includes(e.key)){e.preventDefault();zoom(e.key==='0'?0:e.key==='-'?.66:1.5);return}
     const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
     if(dir){e.preventDefault();animate({x:cam.x+dir[0]*1.2,y:cam.y+dir[1]*1.2,z:Math.max(cam.z,2)})}
   };
   const resize=new ResizeObserver(size),see=new IntersectionObserver(([e])=>{onscreen=e.isIntersecting;if(onscreen)schedule()});
   const visible=()=>schedule();
   function dispose(){
     disposed=true;resize.disconnect();see.disconnect();remove.disconnect();
     document.removeEventListener('visibilitychange',visible);clearTimeout(timer);clearTimeout(wait);cancelAnimationFrame(raf);
   }
   const remove=new MutationObserver(()=>{if(!canvas.isConnected)dispose()});
   remove.observe($('overlay'),{subtree:true,childList:true});
   document.addEventListener('visibilitychange',visible);
   resize.observe(canvas);see.observe(canvas);
   size();Promise.all(colors.map((_,i)=>load(i))).then(schedule);
   return {zoom,refresh:schedule,size,dispose,hit,points:()=>hits};
 }
 return {mount,address};
})();
