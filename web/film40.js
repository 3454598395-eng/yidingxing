'use strict';
// Render a private portrait film from statistics. Never capture the screen or the microphone.
const Film40=(()=>{
 function format(){
   if(!window.MediaRecorder?.isTypeSupported||!HTMLCanvasElement.prototype.captureStream)return '';
   return ['video/mp4;codecs=avc1.42E01F','video/mp4','video/webm;codecs=vp8','video/webm'].find(x=>MediaRecorder.isTypeSupported(x))||'';
 }
 function entry(y){
   return format()?'<div class="gate40">'+btn('生成 15 秒年度短片','Film40.make('+y+',this)')+'</div>':'';
 }
 const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
 const picture=url=>new Promise(resolve=>{if(!url)return resolve();const a=new Image();a.onload=()=>resolve(a);a.onerror=()=>resolve();a.src=url});
 function draw(ctx,d,trees,[hill,mascot,...grove],time){
   const c=ctx,t=Math.min(time,14.99),slide=Math.floor(t/5),p=t%5;
   function ink(str,x,y,size,w=540,color='#173c39',align='left'){
     c.fillStyle=color;c.textAlign=align;c.font=w+' '+size+'px system-ui,sans-serif';c.fillText(str,x,y,596);
   }
   const bg=c.createLinearGradient(0,0,0,1280);
   bg.addColorStop(0,'#f9f4e9');bg.addColorStop(.53,'#f7ecd7');bg.addColorStop(1,'#7cb3a5');
   c.fillStyle=bg;c.fillRect(0,0,720,1280);
   if(hill){
     const s=Math.max(720/hill.width,790/hill.height)*(1.02+t*.004);
     c.save();c.beginPath();c.rect(0,460,720,820);c.clip();c.drawImage(hill,(720-s*hill.width)*.49,1280-s*hill.height,hill.width*s,hill.height*s);
     const v=c.createLinearGradient(0,460,0,1280);v.addColorStop(0,'#f8efdf');v.addColorStop(.43,'#f8efdf00');v.addColorStop(1,'#183f44cd');
     c.fillStyle=v;c.fillRect(0,460,720,820);c.restore();
   }
   ink('医定行',64,128,31,660);ink(d.year+'   /   学习回忆',656,128,26,500,'#497974','right');
   c.fillStyle='#96734d50';c.fillRect(64,171,592,1);
   const peak=Math.max(...d.monthly),first=trees[0];
   const scenes=[
     [d.days+' 天','这一年，留下了 '+d.total+' 次作答。','共练习了 '+d.unique+' 道不同的题'],
     [peak+' 次','练习最多的一个月','从一月到十二月的作答记录'],
     first?[trees.length+' 棵树','这一年，杏林里有了新的风景。','第一棵是'+GroveModel.trees[first.kind]]:d.recovered?[d.recovered+' 道题','曾经做错，后来又答对过。','给坚持再试一次的自己']:[d.longest+' 天','这一年，最长连续练习的天数。','走过的每一步，都算数']
   ];
   c.save();
   const enter=ease(p/.89);c.globalAlpha=(slide?enter:.6+enter*.4)*(slide<2?ease((5-p)/.61):1);
   c.translate(0,24*(1-enter));
   const [big,sub,foot]=scenes[slide];ink(big,59,359,111,620);ink(sub,64,453,39);ink(foot,65,517,29,450,'#4c706b');
   if(slide===1){
     d.monthly.forEach((v,i)=>{
       const h=v?Math.max(7,243*v/peak)*ease((p-.3-i*.081)/.77):0;
       c.fillStyle=v===peak?'#f4b164':'#317f72';c.beginPath();c.roundRect(71+49*i,897-h,34,h,10);c.fill();
       ink(i+1,88+49*i,950,24,560,'#fff','center');
     });
   }else if(slide===2&&first){
     const pos=[[359,960,323],[172,965,190],[544,972,189],[266,1008,179],[465,1013,158],[80,997,122],[611,1040,149]];
     const turf=c.createRadialGradient(360,960,8,360,960,400);
     turf.addColorStop(0,'#627f65');turf.addColorStop(1,'#627f6500');
     c.save();c.translate(0,720);c.scale(1,.26);c.fillStyle=turf;c.fillRect(-55,544,835,840);c.restore();
     grove.forEach((a,i)=>{
       if(!a)return;
       const [x,y,size]=pos[i],h=size*ease((p-.15-i*.23)/.85),w=h*a.width/a.height;
       if(h>0){
         c.fillStyle='#25473849';c.beginPath();c.ellipse(x,y-h*.018,w*.26,h*.029,0,0,Math.PI*2);c.fill();
         c.drawImage(a,x-w/2,y-h,w,h);
       }
     });
   }else if(mascot){
     const h=372,w=h*mascot.width/mascot.height;
     c.drawImage(mascot,360-w/2,629-5*Math.sin(t*1.9),w,h);
   }
   c.restore();
   for(let i=0;i<3;i++){
     c.fillStyle='#ffffff52';c.fillRect(64+i*201,1158,190,5);
     c.fillStyle='white';c.fillRect(64+i*201,1158,i<slide?190:i===slide?38*p:0,5);
   }
 }
 let cancel;
 async function make(y,button){
   if(cancel){cancel();return}
   const d=Year30.read(y),mimeType=format();if(!d||!mimeType)return toast('当前环境无法录制，请保存长图');
   const c=document.createElement('canvas');c.width=720;c.height=1280;
   const ctx=c.getContext('2d',{alpha:false}),chunks=[],label=button.textContent;
   let stream,rec,aborted=false,frame,done,failed;
   cancel=()=>{aborted=true;done?.()};
   const hide=()=>{if(document.hidden)cancel?.()};
   document.addEventListener('visibilitychange',hide);
   try{
     const trees=(state.grove35||[]).filter(x=>x.ok&&new Date(x.end-1).getFullYear()===Number(y)).sort((a,b)=>a.end-b.end);
     const art=document.querySelector('.yr-page .landscape');
     const sky=art&&getComputedStyle(art).backgroundImage.match(/data:image\/jpeg;base64,[a-zA-Z0-9+/=]+/)?.[0];
     const images=await Promise.all([picture(sky),picture(Scenes30.sprite('year')),...trees.slice(0,7).map(x=>picture(GroveArt.image(x.kind)))]);
     if(aborted||!button.isConnected)return;
     draw(ctx,d,trees,images,0);stream=c.captureStream(30);
     rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:3800000});
     rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
     const stopped=new Promise(resolve=>{
       rec.onstop=resolve;
       rec.onerror=()=>{failed=true;done?.();resolve()};
     });
     rec.start();
     const start=performance.now();
     await new Promise(resolve=>{
       done=resolve;
       function tick(){
         if(!button.isConnected||aborted){aborted=true;resolve();return}
         try{
           const t=(performance.now()-start)/1000;
           draw(ctx,d,trees,images,t);
           const value='取消生成 · '+Math.min(99,Math.floor(t/15*100))+'%';
           if(value!==button.textContent)button.textContent=value;
           if(t>=15)resolve();else frame=requestAnimationFrame(tick);
         }catch(e){failed=true;resolve()}
       }
       tick();
     });
     if(rec.state!=='inactive')rec.stop();
     await stopped;
     if(aborted||!button.isConnected){if(button.isConnected)toast('已取消生成');return}
     if(failed||!chunks.length)throw Error();
     const ext=mimeType.includes('mp4')?'mp4':'webm';
     button.disabled=true;button.textContent='正在保存…';
     toast(await Backup30.saveBlob(new Blob(chunks,{type:'video/'+ext}),'医定行-'+y+'-学习回忆.'+ext));
   }catch(e){toast('此设备未能生成短片，可改存年度长图')}
   finally{
     cancelAnimationFrame(frame);stream?.getTracks().forEach(t=>t.stop());c.width=0;
     document.removeEventListener('visibilitychange',hide);button.textContent=label;button.disabled=false;cancel=null;
   }
 }
 return {make,entry,format};
})();
