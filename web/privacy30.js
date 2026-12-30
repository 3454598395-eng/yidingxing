'use strict';
// On-device crop and solid redaction. Never transfer the original pixels
// together with the flattened result. The full source stays in the library.
const Privacy30=(()=>{
 const option=()=>'<label class="switch">发送前逐张裁剪或打码<input id="redact30" type="checkbox"></label><small>图片用量较高。这里只修改待发送副本，遮盖姓名、病历号和人脸后再确认。</small>';
 let opened;
 async function edit(src,n,total){
   if(opened)throw Error('请先完成上一张图片');
   if(typeof src!=='string'||!/^data:image\/(jpeg|png|gif|webp);base64,/.test(src))throw Error('只能编辑本机图片');
   const image=new Image();image.src=src;await image.decode();
   const dialog=document.createElement('dialog');dialog.className='redact30';
   dialog.innerHTML=`<header>发送副本 · ${n} / ${total}<button data-close>取消</button></header>
     <small>拖动框选区域。打码用实色遮盖，裁剪只保留框内内容。原图留在本机。</small>
     <div class="redact30-frame"><canvas></canvas></div><div class="redact30-buttons"><button data-bind="mask" aria-pressed="true">打码</button><button data-bind="crop" aria-pressed="false">裁剪</button><button data-undo>撤销</button></div>
     <button class="primary" id="redact30done">使用当前副本</button>`;
   const canvas=dialog.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
   const scale=Math.min(1,2800/Math.max(image.naturalWidth,image.naturalHeight));
   const original={x:0,y:0,w:image.naturalWidth,h:image.naturalHeight};
   let bounds={...original},masks=[],history=[],mode='mask',down;
   function draw(box){
     const w=Math.max(1,Math.round(bounds.w*scale)),h=Math.max(1,Math.round(bounds.h*scale));
     if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
     ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
     ctx.drawImage(image,bounds.x,bounds.y,bounds.w,bounds.h,0,0,w,h);
     ctx.save();ctx.scale(w/bounds.w,h/bounds.h);ctx.translate(-bounds.x,-bounds.y);
     ctx.fillStyle='#101114';
     for(const {x,y,w,h} of masks)ctx.fillRect(x-2,y-2,w+4,h+4);
     if(box){
       ctx.fillStyle=mode==='crop'?'#8de2b664':'#29283dcb';ctx.fillRect(box.x,box.y,box.w,box.h);
       ctx.lineWidth=3/scale;ctx.strokeStyle='#ed633c';ctx.strokeRect(box.x,box.y,box.w,box.h);
     }
     ctx.restore();dialog.querySelector('[data-undo]').disabled=history.length===0;
   }
   function point(e){
     const r=canvas.getBoundingClientRect(),clamp=x=>Math.max(0,Math.min(x,1));
     return {x:bounds.x+bounds.w*clamp((e.clientX-r.x)/r.width),y:bounds.y+bounds.h*clamp((e.clientY-r.y)/r.height)};
   }
   const box=e=>{const p=point(e);return {x:Math.floor(Math.min(p.x,down.x)),y:Math.floor(Math.min(p.y,down.y)),w:Math.floor(Math.abs(p.x-down.x)),h:Math.floor(Math.abs(p.y-down.y))}};
   canvas.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;down={...point(e),id:e.pointerId};canvas.setPointerCapture(e.pointerId)};
   canvas.onpointermove=e=>{if(e.pointerId===down?.id)draw(box(e))};
   canvas.onpointerup=e=>{
     if(e.pointerId!==down?.id)return;const v=box(e);down=null;
     if(v.w>=5&&v.h>=5){
       history.push({bounds,masks:[...masks]});
       if(mode==='crop')bounds=v;else masks.push(v);
     }
     draw();
   };
   canvas.onpointercancel=()=>{down=null;draw()};
   dialog.querySelector('[data-undo]').onclick=()=>{const x=history.pop();if(!x)return;bounds=x.bounds;masks=x.masks;draw()};
   for(const el of dialog.querySelectorAll('[data-bind]'))el.onclick=()=>{
     mode=el.dataset.bind;for(const b of dialog.querySelectorAll('[data-bind]'))b.setAttribute('aria-pressed',String(b===el));
   };
   return new Promise((resolve,reject)=>{
     const close=result=>{
       if(opened!==dialog)return;
       opened=null;dialog.close();dialog.remove();canvas.width=1;canvas.height=1;
       if(result)resolve(result);else reject(Error('已取消，当前图片未发送'));
     };
     dialog.querySelector('[data-close]').onclick=()=>close();
     dialog.oncancel=e=>{e.preventDefault();close()};
     dialog.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();close()}};
     dialog.querySelector('#redact30done').onclick=()=>{draw();close(canvas.toDataURL('image/jpeg',.92))};
     document.body.append(dialog);opened=dialog;dialog.showModal();draw();
   });
 }
 async function review(images){
   if(!$('redact30')?.checked)return images;
   const out=[];
   for(const [i,v] of images.entries())out.push(await edit(v,i+1,images.length));
   return out;
 }
 return {option,edit,review};
})();
