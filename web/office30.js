'use strict';
// Offline, read-only projections of Word and PowerPoint. Only local image
// relationships and text nodes are used. No embedded objects, links or macros.
const Office30=(()=>{
 const nodes=(el,name)=>[...(el?.getElementsByTagNameNS('*',name)||[])];
 const one=(el,name)=>el?.getElementsByTagNameNS('*',name)?.[0];
 const attr=(el,k)=>[...(el?.attributes||[])].find(a=>a.localName===k)?.value;
 const num=(x,v=0)=>Number.isFinite(+x)?+x:v;
 const clamp=(x,a,b)=>Math.min(Math.max(x,a),b);
 const content=p=>nodes(p,'t').map(x=>x.textContent).join('');
 const color=(el,fallback='')=>{
   const hex=attr(one(el,'srgbClr'),'val');return /^[a-f0-9]{6}$/i.test(hex)?'#'+hex:fallback;
 };
 function open(bytes,ext){
   const z=Documents.officeArchive(bytes),urls=new Map();
   const get=path=>z.has(path)?Documents.xml(z,path):null;
   function links(path){
     const end=path.lastIndexOf('/')+1;
     const refs=new Map();
     for(const r of nodes(get(path.slice(0,end)+'_rels/'+path.slice(end)+'.rels'),'Relationship')){
       if((attr(r,'TargetMode')||'').toLowerCase()==='external')continue;
       let target=attr(r,'Target')||'';if(/[:\\?#]/.test(target))continue;
       try{target=decodeURIComponent(new URL(target,'https://reading.invalid/'+path).pathname.slice(1))}catch{continue}
       if(z.has(target))refs.set(attr(r,'Id'),target);
     }
     return refs;
   }
   function img(path,cls=''){
     if(!path||!z.has(path)||!(/^(ppt|word)\/media\/[^/]+\.(?:jpe?g|png|webp|gif)$/i.test(path)))return '<small>插图请查看原件</small>';
     if(!urls.has(path)){
       const type='image/'+path.split('.').at(-1).toLowerCase().replace('jpg','jpeg');
       urls.set(path,URL.createObjectURL(new Blob([z.get(path)()],{type})));
     }
     return `<img loading="lazy" class="${cls}" src="${urls.get(path)}" alt="原文插图">`;
   }
   const dispose=()=>{for(const url of urls.values())URL.revokeObjectURL(url);urls.clear()};
   if(ext==='docx'){
     const path='word/document.xml',doc=get(path),root=one(doc,'body'),refs=links(path);
     if(!root)throw Error('无法读取 Word 正文');
     const blocks=[[]],pages=[''];
     for(const p of root.children){
       const table=p.localName==='tbl';
       if(!table&&p.localName!=='p')continue;
       const text=table?nodes(p,'tr').map(r=>nodes(r,'tc').map(content).join('\t')).join('\n'):content(p);
       const hasImage=one(p,'blip')||one(p,'imagedata');
       if(!text.trim()&&!hasImage)continue;
       const t=(text||'〔插图〕')+'\n';
       if(pages.at(-1)&&pages.at(-1).length+t.length>1800){pages.push('');blocks.push([])}
       pages[pages.length-1]+=t;blocks.at(-1).push(p);
     }
     function paragraph(p){
       const heading=/^(?:Heading|标题|[1-3])/i.test(attr(one(p,'pStyle'),'val')||'');
       let html='';
       for(const r of nodes(p,'*')){
         if(r.localName==='t'){
           const s=esc(r.textContent);html+=one(r.parentElement,'b')?'<b>'+s+'</b>':s;
         }
         if(['br','cr'].includes(r.localName))html+='<br>';
         if(r.localName==='tab')html+='　';
         if(r.localName==='blip'||r.localName==='imagedata')html+=img(refs.get(attr(r,'embed')||attr(r,'id')));
       }
       return '<p'+(heading?' class="office-h"':'')+'>'+html+'</p>';
     }
     function table(tbl){
       return '<div class="office-table"><table>'+nodes(tbl,'tr').map(r=>'<tr>'+nodes(r,'tc').map(c=>'<td>'+nodes(c,'p').map(paragraph).join('')+'</td>').join('')+'</tr>').join('')+'</table></div>';
     }
     return {pages,dispose,html:n=>blocks[n]?.map(p=>p.localName==='tbl'?table(p):paragraph(p)).join('')};
   }
   const file='ppt/presentation.xml',deck=get(file),refs=links(file),dim=one(deck,'sldSz');
   const w=Math.max(1,num(attr(dim,'cx'),12192000)),h=Math.max(1,num(attr(dim,'cy'),6858000));
   let order=nodes(deck,'sldId').map(x=>refs.get(x.getAttribute('r:id'))).filter(x=>x&&/^ppt\/slides\/slide\d+\.xml$/.test(x));
   if(!order.length)order=[...z.keys()].filter(k=>/^ppt\/slides\/slide\d+\.xml$/.test(k)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
   if(!order.length)throw Error('未找到幻灯片');
   const pages=order.map((path,n)=>'第 '+(n+1)+' 张\n'+nodes(get(path),'t').map(x=>x.textContent).join('\n'));
   function html(n){
     const slide=get(order[n]),refs=links(order[n]),root=one(slide,'spTree');
     const origin=one(slide,'bg'),bg=color(origin,'#ffffff');
     const extras=[],objects=[];let textPlaced=0;
     const tree=(el,tx=0,ty=0,sx=1,sy=1)=>{
       for(const x of el?.children||[]){
         if(!['sp','pic','graphicFrame','grpSp','cxnSp'].includes(x.localName))continue;
         const tf=one(x,'xfrm'),off=one(tf,'off'),ext=one(tf,'ext');
         const x0=tx+num(attr(off,'x'))*sx,y0=ty+num(attr(off,'y'))*sy,dx=num(attr(ext,'cx'))*sx,dy=num(attr(ext,'cy'))*sy;
         if(x.localName==='grpSp'){
           const a=one(tf,'chOff'),b=one(tf,'chExt'),ax=dx/Math.max(1,num(attr(b,'cx'))),ay=dy/Math.max(1,num(attr(b,'cy')));
           tree(x,x0-num(attr(a,'x'))*ax,y0-num(attr(a,'y'))*ay,ax,ay);continue;
         }
         const pix=one(x,'blip'),shape=one(x,'spPr'),tbl=one(x,'tbl');
         const bitmap=pix?img(refs.get(attr(pix,'embed'))):'';
         let block='',text=content(x);
         if(tbl){
           block='<table>'+nodes(tbl,'tr').map(tr=>'<tr>'+nodes(tr,'tc').map(tc=>'<td>'+esc(content(tc))+'</td>').join('')+'</tr>').join('')+'</table>';
         }else{
           for(const p of nodes(x,'p')){
             const runs=nodes(p,'r').map(r=>{
               const pr=one(r,'rPr'),sz=clamp(num(attr(pr,'sz'),1800)*12700/w,.65,9),ink=color(pr,'#1f2632');
               return `<span style="font-size:${sz}cqw;color:${ink};font-weight:${attr(pr,'b')==='1'?650:400}">${esc(content(r))}</span>`;
             });
             const align={ctr:'center',r:'right',l:'left'}[attr(one(p,'pPr'),'algn')]||'left';
             block+=`<div style="text-align:${align}">${runs.join('')||esc(content(p))}</div>`;
           }
         }
         if(dx<=0||dy<=0||!Number.isFinite(dx+dy+x0+y0)){
           if(bitmap||tbl)extras.push(bitmap||block);continue;
         }
         if(text.trim())textPlaced+=nodes(x,'t').length;
         const solid=[...(shape?.children||[])].find(y=>y.localName==='solidFill'),fill=color(solid,'transparent');
         const style=`left:${x0*100/w}%;top:${y0*100/h}%;width:${dx*100/w}%;height:${dy*100/h}%;background:${fill};transform:rotate(${num(attr(tf,'rot'))/60000}deg)`;
         objects.push(`<div style="${style}">${bitmap}${block}</div>`);
       }
     };
     tree(root);
     const show=objects.length&&(textPlaced||one(slide,'blip'));
     const text=`<div class="office-lines">${esc(pages[n])}</div>`;
     return (show?`<div class="office-slide" style="aspect-ratio:${w} / ${h};background:${bg}">${objects.join('')}</div>`:'')+extras.join('')+
         (show&&textPlaced===nodes(slide,'t').length?`<details><summary>幻灯片文字 · 第 ${n+1} 张</summary>${text}</details>`:text);
   }
   return {pages,html,dispose};
 }
 return {open};
})();
