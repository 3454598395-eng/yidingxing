'use strict';
// Local A4 renderer. Preview and file use the very same layout. Every page is
// flattened before saving so even a receiver without Chinese fonts can print.
const Paper30=(()=>{
 const {info,chips,tag}=Space;
 const W=595,H=842,L=41,R=554,top=61,bottom=783;
 let request,job=0,visible=0;
 const font=(size,bold)=>`${bold?'600':'400'} ${size}px system-ui,"PingFang SC","Noto Sans CJK SC",sans-serif`;
 const split=(ctx,t,max)=>{
   const result=[];let line='',w=0;
   const push=()=>{result.push(line);line='';w=0};
   for(const c of String(t).replace(/\r\n?/g,'\n')){
     if(c==='\n'){push();continue}
     const dx=ctx.measureText(c).width;
     if(w+dx>max&&line)push();
     if(!line&&c===' ')continue;
     line+=c;w+=dx;
   }
   if(line||!result.length)push();return result;
 };
 const image=async url=>{const im=new Image();im.src=url;await im.decode();return im};
 async function layout(req,alive=()=>true,report=()=>{}){
   const {rows,headline,size,space,kind,explain}=req;
   const pages=[],ctx=document.createElement('canvas').getContext('2d');
   let sheet,y;
   const line=size*1.6;
   const page=(label='练习')=>{sheet={label,blocks:[]};pages.push(sheet);y=top};
   const ensure=h=>{if(y+h>bottom&&sheet.blocks.length)page(sheet.label)};
   const para=(t,bold=false,indent=0,pt=size,ink='#252d35')=>{
     ctx.font=font(pt,bold);const lh=pt*1.6;
     for(const text of split(ctx,t,R-L-indent)){
       ensure(lh);sheet.blocks.push({text,x:L+indent,y:y+pt,bold,pt,ink});y+=lh;
     }
   };
   const answer=(q,i)=>{
     ensure(line*(explain?3:2));y+=4;
     para('第 '+(i+1)+' 题　'+(q.opts.length?q.ans+'　'+C.showAnswer(q):q.ans),true,0,size,'#155e58');
     if(explain)para('解析　'+(q.exp||'暂无解析'),false,0,size-1,'#425065');
     y+=8;
   };
   if(req.cover&&kind!=='sheet'){
     page('封面');y=138;
     if(req.course)para(req.course,true,0,15,'#427168');
     y+=24;para(headline,true,0,25);y+=26;
     para(rows.length+' 道题　　'+C.day(),false,0,13,'#607272');y+=95;
     for(const t of ['姓名','学号','班级','成绩']){para(t+'　_________________________________',false,0,14);y+=22}
   }
   function sheetOnly(){
     page('答题纸');para(headline,true,0,16);
     para('姓名　______________　　学号　________________　　共 '+rows.length+' 题',false,0,11);y+=18;
     rows.forEach((q,i)=>{
       const n=q.opts.length,letters=C.ABC.slice(0,n).split('').map(v=>'['+v+']').join('   ');
       ensure(n?Math.ceil(n/12)*24:110);
       para((i+1)+'.　'+(n?letters:(q.kind==='short'?'简答':'填空')),true,0,12);
       if(!n)for(let j=0;j<3;j++){y+=24;sheet.blocks.push({line:true,x:L+18,y})}
       y+=10;
     });
   }
   if(kind==='sheet'){sheetOnly();return pages}
   page();para(headline,true,0,19);para(C.day()+'　·　'+rows.length+' 道题',false,0,10,'#687580');y+=12;
   for(let i=0;i<rows.length;i++){
     if(!alive())throw Error('已取消');
     const q=rows[i];ctx.font=font(size,true);
     const estimated=split(ctx,q.stem,R-L).length+q.opts.length+2;
     if(estimated*line<bottom-top)ensure(estimated*line);else ensure(line*4);
     para((i+1)+'.　'+q.stem,true);
     for(const url of q.images){
       if(!C.pic(url))continue;
       const im=await image(url),ratio=Math.min((R-L-14)/im.naturalWidth,260/im.naturalHeight);
       const w=im.naturalWidth*ratio,h=im.naturalHeight*ratio;
       ensure(h+12);sheet.blocks.push({url,x:L+14,y:y+6,w,h});y+=h+12;
     }
     for(let j=0;j<q.opts.length;j++)para(C.ABC[j]+'.　'+q.opts[j],false,14);
     const gap=space+(q.opts.length?0:2);
     for(let k=0;k<gap&&y+line<=bottom;k++){y+=line;sheet.blocks.push({line:true,x:L+15,y:y-4})}
     y+=10;
     if(kind==='inline')answer(q,i);
     report(i+1,rows.length);
     if(i%10===9)await new Promise(r=>setTimeout(r,0));
   }
   if(req.sheet)sheetOnly();
   if(kind==='end'){
     page('答案');para(explain?'答案与解析':'参考答案',true,0,19);y+=12;
     for(let i=0;i<rows.length;i++){
       if(!alive())throw Error('已取消');answer(rows[i],i);
       if(i%10===9)await new Promise(r=>setTimeout(r,0));
     }
   }
   return pages;
 }
 async function draw(pages,n,scale=2){
   const c=document.createElement('canvas');c.width=Math.floor(W*scale);c.height=Math.floor(H*scale);
   const g=c.getContext('2d',{alpha:false});g.scale(scale,scale);
   g.fillStyle='white';g.fillRect(0,0,W,H);g.fillStyle='#285c5a';g.font=font(10,true);g.fillText('医定行　·　'+pages[n].label,L,32);
   g.fillStyle='#7c8084';g.textAlign='right';g.font=font(9);g.fillText((n+1)+'  /  '+pages.length,R,32);g.textAlign='left';g.fillStyle='#c5cfce';g.fillRect(L,44,R-L,.65);
   for(const item of pages[n].blocks){
     if(item.url){const pic=await image(item.url);g.drawImage(pic,item.x,item.y,item.w,item.h)}
     else if(item.line){g.fillStyle='#bbc6ce';g.fillRect(item.x,item.y,R-item.x,.4)}
     else{g.font=font(item.pt,item.bold);g.fillStyle=item.ink;g.fillText(item.text,item.x,item.y,R-item.x)}
   }
   return c;
 }
 async function pdf(pages,alive=()=>true,report=()=>{}){
   if(!pages.length||pages.length>1200)throw Error('页数过多，请分批导出');
   const enc=new TextEncoder(),out=[],xref=[0];let offset=0;
   const put=p=>{const v=typeof p==='string'?enc.encode(p):p;out.push(v);offset+=v.size??v.byteLength};
   const obj=(k,s)=>{xref[k]=offset;put(k+' 0 obj\n'+s+'\nendobj\n')};
   put('%PDF-1.4\n');put(Uint8Array.from([37,226,227,207,211,10]));
   obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
   obj(2,`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')}] >>`);
   for(let i=0;i<pages.length;i++){
     if(!alive())throw Error('已取消');
     const c=await draw(pages,i,2.35),jpg=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.93));
     if(jpg?.type!=='image/jpeg')throw Error('无法生成这一页，请重试');
     const p=3+i*3,cmd=`q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q\n`;
     obj(p,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 ${p+1} 0 R >> >> /Contents ${p+2} 0 R >>`);
     xref[p+1]=offset;put(`${p+1} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.size} >>\nstream\n`);
     put(jpg);put('\nendstream\nendobj\n');c.width=c.height=0;
     obj(p+2,`<< /Length ${cmd.length} >>\nstream\n${cmd}endstream`);
     report(i+1,pages.length);
     if(offset>384*1048576)throw Error('单份文件太大，请减少题量');
   }
   const at=offset;
   put(`xref\n0 ${xref.length}\n0000000000 65535 f \n`);
   for(const v of xref.slice(1))put(String(v).padStart(10,'0')+' 00000 n \n');
   put(`trailer\n<< /Root 1 0 R /Size ${xref.length} >>\nstartxref\n${at}\n%%EOF\n`);
   return new Blob(out,{type:'application/pdf'});
 }
 function open(input,headline='错题练习',kind='end'){
   const rows=input.filter(valid);if(!rows.length)return toast('本次没有可导出的有效题目');
   const existing=rows===request?.rows?request:null;
   request={rows,headline,kind,size:existing?.size||12,space:existing?.space??1,explain:existing?.explain??true};
   form();
 }
 function form(){
   const x=request;job++;x.pages=null;
   modal('PDF 打印排版',info('本机排版 · '+x.rows.length+' 道可判分题。原题顺序不变。')+
    `<label>标题<input id="paper30Title" maxlength=76 value="${esc(x.headline.slice(0,76))}"></label>
    ${x.rows.length>500?`<div class="fields"><label>起始题号<input type=number min=1 max=${x.rows.length} id="paper30Begin" value="${x.begin||1}"></label><label>结束题号<input type=number min=1 max=${x.rows.length} id="paper30End" value="${x.end||500}"></label></div><small>单份最多 500 题，可选择范围。</small>`:''}
    <label>答案位置<select id="paper30Kind" onchange="$('paper30Ex').disabled=['off','sheet'].includes(this.value)">
      ${[['end','单独放在最后'],['inline','每题后显示'],['off','只打印题目'],['sheet','仅打印空白答题纸']].map(([k,t])=>`<option value="${k}" ${x.kind===k?'selected':''}>${t}</option>`).join('')}</select></label>
    <div class="fields"><label>字号<select id="paper30Size">${[10,11,12,14,16].map(v=>`<option value="${v}" ${v===x.size?'selected':''}>${v} pt</option>`).join('')}</select></label>
    <label>答题留白<select id="paper30Space">${[0,1,2,3,5,8].map(v=>`<option value="${v}" ${v===x.space?'selected':''}>${v} 行</option>`).join('')}</select></label></div>
    <label class="v-check"><input id="paper30Ex" type=checkbox ${x.explain?'checked':''} ${['off','sheet'].includes(x.kind)?'disabled':''}>保留解析</label>
    <details ${x.cover||x.sheet?'open':''}><summary>封面与答题纸</summary>
      <label class="v-check"><input id="paper40Cover" type=checkbox ${x.cover?'checked':''}>添加封面</label>
      <label>学校与课程<input maxlength=60 id="paper40Course" value="${esc(x.course||'')}" placeholder="选填，显示在封面上"></label>
      <label class="v-check"><input id="paper40Sheet" type=checkbox ${x.sheet?'checked':''}>附空白答题纸</label>
      <small>只打印答题纸时，自动省略封面、题目和答案。</small>
    </details>`+
    big('预览排版','Paper30.preview()')+info('固定为 A4 图像页，适合打印。保留原题文字与题图，公式保留原始写法。可编辑文本请用 Word 导出。'));
 }
 async function preview(){
   const req=request;if(!req||!$('paper30Title'))return;
   const begin=Number($('paper30Begin')?.value||1),end=Number($('paper30End')?.value||req.rows.length);
   if(!Number.isInteger(begin)||!Number.isInteger(end)||begin<1||end<begin||end>req.rows.length||end-begin>=500)return toast('请检查题号范围，单次最多 500 题');
   Object.assign(req,{begin,end,sheet:$('paper40Sheet').checked,cover:$('paper40Cover').checked,course:$('paper40Course').value.trim(),headline:$('paper30Title').value.trim()||'复习练习',kind:$('paper30Kind').value,size:+$('paper30Size').value,space:+$('paper30Space').value,explain:$('paper30Ex').checked});
   modal('PDF 预览','<div id="paper30Info" role="status">正在排版…</div><div id="paper30Body"></div>'+chips([tag('调整排版','Paper30.form()')]));
   const node=$('paper30Info'),token=++job,alive=()=>token===job&&node.isConnected;
   try{
     req.pages=await layout({...req,rows:req.rows.slice(begin-1,end)},alive,(k,n)=>{node.textContent='正在排版　'+k+' / '+n});
     if(!alive())return;
     const answerSheet=req.pages.findIndex(x=>x.label==='答题纸');
     const key=req.pages.findIndex(x=>x.label==='答案');
     $('paper30Body').innerHTML=chips([tag('上页','Paper30.page(-1)'),tag('下页','Paper30.page(1)'),answerSheet!==-1?tag('答题纸',`Paper30.page(${answerSheet},true)`):'',key!==-1?tag('查看答案页',`Paper30.page(${key},true)`):'',tag('第一页','Paper30.page(0,true)')])+'<div id="paper30Image"></div>'+big('保存 PDF','Paper30.savePDF(this)');
     await page(0,true);
   }catch(e){if(alive())node.textContent=e.message}
 }
 async function page(move,absolute=false){
   if(!request?.pages?.length||!$('paper30Image'))return;
   const n=visible=Math.max(0,Math.min(request.pages.length-1,absolute?move:visible+move)),el=$('paper30Image');
   const frame=await draw(request.pages,n,1.35);
   if(!el.isConnected||visible!==n)return;
   frame.style.cssText='width:100%;max-height:53dvh;object-fit:contain;display:block;border-radius:7px;background:#b2b8c31a';
   frame.setAttribute('aria-label','第 '+(n+1)+' 页');el.replaceChildren(frame);
   $('paper30Info').textContent='第 '+(n+1)+' / '+request.pages.length+' 页 · '+request.pages[n].label;
 }
 async function savePDF(el){
   if(!request?.pages||el.disabled)return;
   const req=request;el.disabled=true;
   try{
     const file=await pdf(req.pages,()=>el.isConnected,(i,n)=>{el.textContent='渲染第 '+i+' / '+n+' 页'});
     if(!el.isConnected)return;
     toast(await Backup30.saveBlob(file,req.headline+'.pdf'));
   }catch(e){if(el.isConnected)toast(e.message)}
   finally{el.disabled=false;el.textContent='保存 PDF'}
 }
 return {open,form,preview,page,savePDF,layout,draw,pdf,wrong(){open(Q.filter(q=>q.r?.wrong),'错题复习 · '+b.name)}};
})();
