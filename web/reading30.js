'use strict';
// Large documents keep a window of live canvases. Other pages are represented
// by two spacers. Positions are (page, fraction), independent of screen width.
const Reading30=(()=>{
 const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
 const localOCR=()=>window.webkit?.messageHandlers?.ydxLocalText;
 const maxPixels=()=>document.documentElement.classList.contains('s30-lite')?2600:3350;
 // Reading used to default to one canvas. Honour explicit 4.8 choices and
 // existing two-page spreads, and default all other books to continuous flow.
 const continuous=a=>!!a&&!(a.doc&&state.reading30?.spread40)&&state.reading30?.mode48!=='single';
 const pane=()=>$('bookPage');
 const live=a=>a&&a===Shelf.active()&&pane()?.isConnected;
 function controls(a,n){
   if(!live(a))return;
   a.n=n;a.x.pos=n;Lake40.seen(a.id,n);Library30.runningTitle(a);
   if($('sPos')!==document.activeElement)$('sPos').value=n+1;
   $('pageMove').querySelector('button').disabled=n<=0;$('pageMove').lastElementChild.disabled=n>=a.x.count-(a.doc&&state.reading30?.spread40?2:1);
   $('lib30Mark')?.setAttribute('aria-pressed',String(!!a.x.marks?.includes(n)));
 }
 function remember(a,instant=false){
   if(!a||a.x.pos==null||!a.ready30)return;
   const write=()=>{
     clearTimeout(a.store30);a.store30=0;
     const {id,n}=a,at=Date.now(),offset30=a.x.offset30||0,lead48=a.x.lead48||0;
     if(a.saved30?.[3]===lead48&&a.saved30?.[2]===a.zoom&&a.saved30?.[0]===n&&Math.abs(a.saved30[1]-offset30)<.001)return;
     a.saved30=[n,offset30,a.zoom,lead48];a.x.at=at;
     Shelf.change(s=>{
       const x=s.docs.find(x=>x.id===id);
       if(x)Object.assign(x,{pos:n,offset30,lead48,at,zoom40:a.zoom});
     }).catch(()=>{if(live(a))toast('阅读位置未能保存')});
   };
   if(instant)write();
   else {clearTimeout(a.store30);a.store30=setTimeout(write,300)}
 }
 function close(a,skip=false){
   if(!a)return;
   if(!skip&&a.ready30){if(a.scroll30)capture(a);remember(a,true)}
   a.size48?.disconnect();a.ready30=false;
   clearTimeout(a.store30);clearTimeout(a.resize30);
   cancelAnimationFrame(a.scroll30);a.ro30?.disconnect();a.office?.dispose();a.run++;
   for(const el of (a.cache30||new Map()).values())releaseSheet(el)
   a.cache30?.clear();
 }
 function measure(a){
   const box=pane();
   a.width30=Math.max(100,box.clientWidth)*a.zoom/(a.doc&&state.reading30?.spread40?2:1);
   a.scale30=Math.max(.01,a.width30);
   const base=a.doc?a.shape30?.height/a.shape30?.width||1.414:a.x.ext==='pptx'?.67:1.6;
   a.h30=Math.ceil(a.width30*base)+10;
   a.gaps30=new Map();
   // Actual sizes vary for covers, spreads, and inserts. Reuse known ratios
   // after reflow so that jumping inside a mixed-size book is stable.
   if(a.doc)for(const [n,k] of a.shapes48??[])a.gaps30.set(n,Math.ceil(k*a.width30)+10);
   else if(a.textWidth48===a.width30)a.gaps30=a.textHeights48;
   else {a.textWidth48=a.width30;a.textHeights48=a.gaps30}
   a.offsets30=new Float64Array(a.x.count+1);
   offsets(a);
 }
 function offsets(a){
   let v=0;
   for(let i=0;i<a.x.count;i++){
     a.offsets30[i]=v;
     v+=a.gaps30.get(i)??a.h30;
   }
   a.offsets30[a.x.count]=v;
 }
 function top(a,n){return a.offsets30?.[n]||0}
 const height=(a,n)=>a.gaps30.get(n)||a.h30;
 function indexAt(a,y){
   let low=0,high=a.x.count;
   while(high-low>1){const m=(low+high)>>1;if(y<top(a,m))high=m;else low=m}
   return low;
 }
 function capture(a){
   if(!live(a)||!a.ready30)return;
   const el=pane(),y=Math.max(0,el.scrollTop);
   if(continuous(a)&&a.offsets30){
     let n=indexAt(a,y+Math.min(height(a,indexAt(a,y))*.44,el.clientHeight*.38));
     if(el.scrollHeight>el.clientHeight&&y+el.clientHeight>=el.scrollHeight-1)n=a.x.count-1;
     else if(el.scrollHeight<=el.clientHeight)n=a.n;
     if(a.n!==n)controls(a,n);
     a.x.offset30=clamp((y-top(a,n))/height(a,n),0,1);
     a.x.lead48=clamp((top(a,n)-y)/el.clientHeight,0,1);
     if(a.n!==a.center30)windowAt(a,n);
    }else {a.x.offset30=clamp(y/Math.max(el.scrollHeight,1),0,1);a.x.lead48=0}
   remember(a);
 }
 function travel(a,frac){
   const el=pane(),y=continuous(a)?top(a,a.n)+height(a,a.n)*frac-el.clientHeight*(a.x.lead48||0):el.scrollHeight*frac;
   el.scrollTop=Math.floor(Math.max(0,y));el.scrollLeft=Math.max(0,a.left30||0);
   a.left30=0;
 }
 const prefs=patch=>{state.reading30={...state.reading30,...patch};save()};
 function toggle(){
   const a=Shelf.active();if(!a)return;capture(a);prefs({mode48:continuous(a)?'single':'flow',spread40:false});
   dismiss();Shelf.turn(a.n);
 }
 function zoom(a,z,center){
   const box=pane();if(!live(a))return;
   const initial=a.zoom;z=clamp(z,.8,a.doc?3:2);
   if(z===initial)return;
   capture(a);
   const factor=z/initial,dx=center?.x??box.clientWidth/2,dy=center?.y??box.clientHeight/2;
   const h=continuous(a)?height(a,a.n):box.scrollHeight;
   const newY=(a.x.offset30||0)*h-(a.x.lead48||0)*box.clientHeight+dy-dy/factor;
   a.x.offset30=clamp(newY/Math.max(1,h),0,1);
   a.x.lead48=clamp(-newY*factor/Math.max(1,box.clientHeight),0,1);
   a.left30=Math.max(0,(box.scrollLeft+dx)*factor-dx);a.zoom=z;
   Shelf.turn(a.n);
 }
 function bind(a){
   const box=pane();if(!box||a.frame30===box)return;a.frame30=box;
   let pinch,last,tap0,initialWidth=box.clientWidth;
   box.addEventListener('scroll',()=>{
     if(!a.scroll30)a.scroll30=requestAnimationFrame(()=>{a.scroll30=0;capture(a)});
   },{passive:true});
   const picture=()=>box.querySelector('.lib30-pages,.lib30-sheet,.reading-text');
   const distance=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
   const center=(t,u=t)=>{
     const r=box.getBoundingClientRect();
     return {x:(t.clientX+u.clientX)/2-r.left,y:(t.clientY+u.clientY)/2-r.top};
   };
   function double(x){if(live(a)&&!window.getSelection()?.toString())zoom(a,a.zoom>1.2?1:a.doc?1.95:1.45,x)}
   box.addEventListener('dblclick',e=>{if(!e.sourceCapabilities?.firesTouchEvents&&a.doc){e.preventDefault();double(center(e))}});
   box.addEventListener('touchstart',e=>{
     if(e.touches.length===2){
       e.preventDefault();tap0=last=null;
       const at=center(e.touches[0],e.touches[1]),node=picture();
       pinch={d:distance(e.touches),at,node,z:a.zoom,next:a.zoom};
       if(node)node.style.transformOrigin=`${box.scrollLeft+at.x}px ${box.scrollTop+at.y}px`;
     }else if(e.touches.length===1)tap0={...center(e.touches[0]),t:performance.now()};
   },{passive:false});
   box.addEventListener('touchmove',e=>{
     if(!pinch||e.touches.length!==2)return;e.preventDefault();
     pinch.next=clamp(pinch.z*distance(e.touches)/Math.max(1,pinch.d),.8,a.doc?3:2);
     if(pinch.node)pinch.node.style.transform='scale('+pinch.next/pinch.z+')';
   },{passive:false});
   function release(e){
     if(pinch){
       const p=pinch;pinch=null;
       if(p.node){p.node.style.transform='';p.node.style.transformOrigin=''}
       if(e.type==='touchend')zoom(a,p.next,p.at);return;
     }
     if(!tap0||e.type==='touchcancel'||!a.doc||!e.changedTouches.length)return;
     const next=center(e.changedTouches[0]),now=performance.now(),near=p=>Math.hypot(p.x-next.x,p.y-next.y)<24;
     if(now-tap0.t<260&&near(tap0)){
       if(last&&now-last.t<330&&near(last)){last=null;e.preventDefault();double(next)}
       else last={...next,t:now};
     }
     tap0=null;
   }
   box.addEventListener('touchend',release,{passive:false});box.addEventListener('touchcancel',release,{passive:true});
   if(typeof ResizeObserver!=='undefined'){
     a.ro30=new ResizeObserver(()=>{
       if(!live(a)||!a.ready30||Math.abs(box.clientWidth-initialWidth)<3)return;
       initialWidth=box.clientWidth;clearTimeout(a.resize30);
       a.resize30=setTimeout(()=>{if(live(a))Shelf.turn(a.n)},130);
     });a.ro30.observe(box);
   }
 }
 function flush(){
   const a=Shelf.active();
   if(!live(a)||!a.ready30)return;
   if(a.scroll30)capture(a);
   remember(a,true);
 }
 window.addEventListener('pagehide',flush);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
 function releaseSheet(el){
   el.task48?.cancel();el.task48=null;
   const c=el.querySelector('canvas');if(c)c.width=c.height=0;
 }
 function sheet(a,n){
   const el=document.createElement('div');el.className='lib30-sheet';el.dataset.index=n;
   el.style.width=a.width30+'px';el.style.height=(height(a,n)-10)+'px';el.setAttribute('aria-label','第 '+(n+1)+' 页');
   el.innerHTML=`<div class="lib30-placeholder">${n+1}</div>`;
   return el;
 }
 function markText(text,notes=[]){
   const frag=document.createDocumentFragment();let at=0;
   const segments=[];
   for(const note of notes.slice(-500)){
     if(!note.text)continue;
     const pos=text.indexOf(note.text);
     if(pos!==-1)segments.push({pos,end:pos+note.text.length,color:note.color});
   }
   for(const piece of segments.sort((a,b)=>a.pos-b.pos)){
     if(piece.pos<at)continue;
     frag.append(text.slice(at,piece.pos));
     const m=document.createElement('mark');m.className='lib30-c'+piece.color;m.textContent=text.slice(piece.pos,piece.end);frag.append(m);at=piece.end;
   }
   frag.append(text.slice(at));return frag;
 }
 async function textLayer(a,n,el,token){
   if(!live(a)||!el.isConnected||a.run!==token)return;
   try{
     const pg=await a.doc.getPage(n+1),v=pg.getViewport({scale:1}),content=await pg.getTextContent();
     if(!live(a)||!el.isConnected||a.run!==token||!content.items.length||content.items.length>2400)return;
     const layer=document.createElement('div');layer.className='lib30-text';const ctx=document.createElement('canvas').getContext('2d');
     const [aa,bb,cc,dd,tx,ty]=v.transform,notes=a.x.notes30?.filter(x=>x.n===n),w=el.clientWidth||a.width30,scale=w/v.width;
     for(const item of content.items){
       if(!item.str?.trim()||!item.width)continue;
       const [ma,mb,mc,md,x,y]=item.transform,h=Math.hypot(mc,md)*scale;
       if(!Number.isFinite(h)||h<1||h>300)continue;
       const angle=Math.atan2(bb*ma+dd*mb,aa*ma+cc*mb);
       const style=content.styles[item.fontName]||{},asc=(style.ascent||.85)*h;
       const left=(x*aa+y*cc+tx)*scale+Math.sin(angle)*asc,top=(x*bb+y*dd+ty)*scale-Math.cos(angle)*asc;
       const span=document.createElement('span');ctx.font=h+'px sans-serif';
       const s=item.width*scale/Math.max(.001,ctx.measureText(item.str).width);
       Object.assign(span.style,{left:left+'px',top:top+'px',fontSize:h+'px',transform:`rotate(${angle}rad) scaleX(${s})`});
       if(notes?.length)span.append(markText(item.str,notes));else span.textContent=item.str;
       layer.append(span);if(item.hasEOL)layer.append(document.createElement('br'));
     }
     el.append(layer);pg.cleanup();
   }catch{/* A scanned page remains readable as the original canvas. */}
 }
 async function paint(a,n,el,token){
   if(!live(a)||a.run!==token||!el.isConnected)return;
   try{
     // Limit aggregate backing pixels on high-DPI devices while zoomed in.
     const width=Math.min(continuous(a)?Math.min(2100,maxPixels()):maxPixels(),Math.max(860,a.width30*Math.min(devicePixelRatio||1,2.4)));
     const c=await Shelf.canvasFor(a.doc,n+1,width,el);
     el.task48=null;
     if(!live(a)||a.run!==token||!el.isConnected){c.width=c.height=0;return}
     const k=c.height/c.width,h=Math.ceil(k*a.width30);c.style.width='100%';el.style.height=h+'px';
     (a.shapes48??=new Map()).set(n,k);
     if(continuous(a)&&height(a,n)!==h+10){
       const original=top(a,a.n);a.gaps30.set(n,h+10);offsets(a);spacers(a);
       if(n<a.n)pane().scrollTop+=top(a,a.n)-original;
       else if(n===a.n&&a.x.offset30)pane().scrollTop=original+height(a,n)*a.x.offset30;
       if(a.ready30&&n>=a.n)windowAt(a,a.n);
     }
     Shelf40.apply(a,n,c);el.replaceChildren(c);void textLayer(a,n,el,token);
   }catch(e){
     if(!live(a)||a.run!==token||!el.isConnected)return;
     el.innerHTML=`<div class="lib30-failed">第 ${n+1} 页未能显示${btn('重试',`Shelf.turn(${n})`)}</div>`;
   }
 }
 function spacers(a){
   if(!a.first30?.isConnected)return;
   a.first30.style.height=top(a,a.from30)+'px';
   a.last30.style.height=Math.max(0,top(a,a.x.count)-top(a,a.to30+1))+'px';
 }
 function queue(a,token){
   if(!live(a)||a.run!==token)return;
   while(a.tasks30.length&&a.work30<2){
     const [n,el]=a.tasks30.shift();
     if(!el.isConnected||el.dataset.started)continue;
     el.dataset.started='1';a.work30++;
     paint(a,n,el,token).finally(()=>{if(a.run===token){a.work30--;queue(a,token)}});
   }
 }
 function windowAt(a,n){
   if(!a.track30?.isConnected)return;
   const radius=clamp(Math.ceil(pane().clientHeight/Math.max(1,a.h30))+1,2,5);
   a.from30=Math.max(0,Math.min(n-radius,indexAt(a,top(a,n)-pane().clientHeight)-1));a.to30=Math.min(a.x.count-1,n+radius);
   a.to30=Math.max(a.to30,Math.min(a.x.count-1,indexAt(a,top(a,n)+pane().clientHeight)+1));
   a.center30=n;
   for(const [at,el] of a.cache30)if(at<a.from30||at>a.to30){
     a.size48?.unobserve(el);el.remove();releaseSheet(el);a.cache30.delete(at);
   }
   a.tasks30=[];
   let next=a.last30;
   for(let i=a.to30;i>=a.from30;i--){
     let el=a.cache30.get(i);if(!el){
       el=a.doc?sheet(a,i):textSheet(a,i);a.cache30.set(i,el);a.size48?.observe(el)
     }
     if(el.nextSibling!==next)a.track30.insertBefore(el,next);
     next=el;
     if(a.doc&&!el.dataset.started)a.tasks30.push([i,el]);
   }
   if(!a.doc){measureText(a);return}
   spacers(a);a.tasks30.sort((x,y)=>Math.abs(x[0]-n)-Math.abs(y[0]-n));
   queue(a,a.run);
 }
 // Text, office and EPUB sections have variable height and images can
 // finish loading after layout. Keep the same reading anchor on remeasure.
 function measureText(a){
   if(!live(a)||!a.track30?.isConnected)return;
   const reference=top(a,a.n),prior=height(a,a.n);
   let changed=false;
   for(const [i,node] of a.cache30){
     const h=node.offsetHeight+10;
     if(h>10&&height(a,i)!==h){a.gaps30.set(i,h);changed=true}
   }
   if(changed)offsets(a);
   spacers(a);
   if(changed&&a.ready30){
     const delta=top(a,a.n)-reference+(height(a,a.n)-prior)*(a.x.offset30||0);
     if(Math.abs(delta)>.5)pane().scrollTop+=delta;
     if(a.to30<a.x.count-1&&top(a,a.to30+1)<top(a,a.n)+pane().clientHeight)windowAt(a,a.n);
   }
 }
 async function show(a,n,dir){
   const el=pane(),token=a.run,frac=a.x.pos===n?a.x.offset30||0:0;
   a.ready30=false;bind(a);
   if(a.x.pos!==n||!continuous(a))a.x.lead48=0;
   a.size48?.disconnect();a.size48=null;
   for(const el of a.cache30?.values()||[])releaseSheet(el);
   if(a.doc&&!a.shape30)a.shape30=(await a.doc.getPage(1)).getViewport({scale:1});
   if(!live(a)||a.run!==token)return;
   measure(a);a.x.offset30=frac;controls(a,n);
   el.classList.toggle('lib30-flow',continuous(a));
   if(continuous(a)){
     const container=document.createElement('div');container.className='lib30-pages';a.track30=container;
     a.first30=document.createElement('div');a.last30=document.createElement('div');
     container.style.width=a.doc||a.x.ext==='pptx'?a.width30+'px':'100%';
     if(!a.doc&&typeof ResizeObserver!=='undefined')a.size48=new ResizeObserver(()=>{if(a.run===token)measureText(a)});
     container.append(a.first30,a.last30);el.replaceChildren(container);
     a.work30=0;a.cache30=new Map();windowAt(a,n);
     if(!a.doc)for(let pass=0;pass<6&&a.to30<a.x.count-1&&top(a,a.to30+1)<top(a,n)+pane().clientHeight;pass++)windowAt(a,n);
     travel(a,frac);
   }else{
     a.track30=null;a.cache30?.clear();
     if(state.reading30?.spread40){await Shelf40.spread(a,n,token,sheet,paint);if(live(a)&&a.run===token){travel(a,frac);a.ready30=true;remember(a,true)}return}
     const body=sheet(a,n);el.replaceChildren(body);
     await paint(a,n,body,token);
     if(!live(a)||a.run!==token)return;
     travel(a,frac);
     if(dir&&Space.motion())body.animate?.([{opacity:.32,transform:'translateX('+dir*22+'px)'},{opacity:1,transform:'none'}],{duration:270,easing:'cubic-bezier(.16,.77,.25,1)'});
   }
   a.ready30=true;remember(a,true);
 }
 function textSheet(a,n){
   const node=document.createElement('div');node.className='reading-text';node.dataset.index=n;node.setAttribute('aria-label','第 '+(n+1)+' '+a.x.unit);node.style.fontSize=17*a.zoom+'px';
   const rich=a.office?.html(n);
   if(rich){
     node.innerHTML=rich;node.classList.add('office-page');if(a.x.ext==='pptx'){node.classList.add('office-deck');node.style.width=(continuous(a)?100:100*a.zoom)+'%'}
     const notes=a.x.notes30?.filter(x=>x.n===n);
     if(notes?.length){
       const w=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);let x;const all=[];while(x=w.nextNode())all.push(x);
       for(const x of all)x.replaceWith(markText(x.textContent,notes));
     }
   }else node.append(markText(a.pages[n],a.x.notes30?.filter(x=>x.n===n)));
   return node;
 }
 function showText(a,n){
   a.ready30=false;bind(a);a.size48?.disconnect();a.track30=null;a.cache30?.clear();
   const el=pane(),frac=a.x.pos===n?a.x.offset30||0:0;
   el.classList.remove('lib30-flow');a.x.lead48=0;
   el.replaceChildren(textSheet(a,n));controls(a,n);travel(a,frac);a.x.offset30=frac;
   a.ready30=true;remember(a,true);
 }
 return {show,showText,close,continuous,toggle,zoom,capture,localOCR,markText};
})();
