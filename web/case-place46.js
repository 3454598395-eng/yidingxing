'use strict';
// Store a character offset, not a copy of the case or a clinician's text.
// UTF-16 offsets match DOM Range both before and after a highlight splits
// the source into multiple text nodes. No geometry work in the scroll event.
const CasePlace46=(()=>{
 let observer;
 const layout=body=>[body.offsetWidth,body.offsetHeight];
 function reader(pane){
   const body=pane.firstElementChild;
   if(!body||!pane.clientHeight)return;
   const walker=document.createTreeWalker(body,NodeFilter.SHOW_TEXT);
   const nodes=[];
   let len=0,node;
   while((node=walker.nextNode())){
     if(!node.length)continue;
     nodes.push({node,start:len});len+=node.length;
   }
   if(!len)return;
   const range=document.createRange(),box=pane.getBoundingClientRect();
   const scale=box.height/pane.offsetHeight;
   if(!scale)return;
   function position(offset){
     let a=0,b=nodes.length-1;
     while(a<b){
       const mid=(a+b+1)>>1;
       if(nodes[mid].start<=offset)a=mid;
       else b=mid-1;
     }
     const {node,start}=nodes[a];
     range.setStart(node,offset-start);range.setEnd(node,offset-start+1);
     const char=range.getBoundingClientRect();
     return char.height?(char.top-box.top)/scale:null;
   }
   return {len,position};
 }
 function record(pane,r){
   const top=Math.max(0,pane.scrollTop);
   if(top===r.caseTop&&r.casePos46){
     const [w,h]=layout(pane.firstElementChild);
     if(w===r.casePos46.w&&h===r.casePos46.h)return;
   }
   r.caseTop=top;
   r.caseEnd30=top>0&&pane.scrollHeight-pane.clientHeight-top<=2;
   delete r.casePos46;
   if(!top||r.caseEnd30)return;
   const body=pane.firstElementChild;
   if(!body||body.getBoundingClientRect().bottom<=pane.getBoundingClientRect().top)return;
   const text=reader(pane);if(!text)return;
   // First full line. Binary search avoids enumerating every glyph of a case.
   let low=0,high=text.len;
   while(low<high){
     const mid=(low+high)>>>1,dy=text.position(mid);
     if(dy===null||dy< -1)low=mid+1;
     else high=mid;
   }
   if(low>=text.len)return;
   const gap=text.position(low);
   if(gap==null||gap>pane.clientHeight)return;
   const [w,h]=layout(body);
   r.casePos46={offset:low,gap:Math.round(gap),w,h,len:text.len};
 }
 function target(pane,r,fallback){
   if(r.caseEnd30)return pane.scrollHeight;
   const p=r.casePos46,body=pane.firstElementChild;
   if(!p||!body||!Number.isInteger(p.offset)||!Number.isFinite(p.gap))return fallback;
   const [w,h]=layout(body);
   if(w===p.w&&h===p.h)return fallback;
   const text=reader(pane);
   if(!text||p.len!==text.len||p.offset<0||p.offset>=text.len)return fallback;
   const dy=text.position(p.offset);
   return dy===null?fallback:pane.scrollTop+dy-p.gap;
 }
 function stop(){observer?.disconnect();observer=null}
 function watch(pane,r){
   if(!window.ResizeObserver||!pane.firstElementChild)return;
   const body=pane.firstElementChild;
   const key=()=>body.offsetWidth+'|'+body.offsetHeight+'|'+pane.clientHeight;
   let last=key();
   const o=new ResizeObserver(()=>{
     if(!pane.isConnected||observer!==o){o.disconnect();return}
     const next=key();if(next===last||!pane.clientHeight)return;
     last=next;
     if(!r.caseEnd30&&!r.casePos46)return;
     pane.scrollTop=target(pane,r,r.caseTop||0);
   });
   observer=o;o.observe(body);o.observe(pane);
 }
 return {record,target,watch,stop};
})();

