'use strict';
// The only clock for the scene remains GroveArt's. Sound starts on a user gesture.
const Lake40=(()=>{
 const sounds=['湖水','细雨','林间风','壁炉','自习室','翻书','夜虫','白噪声'];
 const M=GroveModel,levels=()=>state.sound40||[],limits=[0,0,0,0,0,0,1,2,3,5,7,10];
 const goal=i=>limits[i]||0;
 const count=()=>(state.grove35||[]).filter(x=>x.ok).length;
 function locked(i){return goal(i)>count()}
 const season=()=>Math.floor(((new Date().getMonth()+10)%12)/3);
 function air(c,w,h,s,level,sec,night,forest){
   const v=season(),winter=v===3;
   c.save();
   for(let i=0;i<(winter?29:16);i++){
     const t=(sec*(.042+.005*(i%5))+i*.1131)%1,off=Math.sin(i+sec*.62);
     const y=t*level,x=((i*.731+1+.16*t+off*.029)%1)*w;
     c.globalAlpha=Math.sin(t*Math.PI)*(.4+.06*(i%7));
     if(v===1){if(!night)continue;c.fillStyle='#fffbb6';c.globalAlpha*=.5+.5*off;c.beginPath();c.arc(x,level*.66+y*.39,1.6,0,Math.PI*2);c.fill()}
     else{
       c.fillStyle=winter?'#fff':v===0?'#ffd2d9':i%2?'#e68734':'#ffcd54';
       const r=Math.min(2.6,s*.0038)+i%3*.4;
       c.beginPath();c.ellipse(x,y,r,winter?r:r*.53,off+i,0,Math.PI*2);c.fill();
     }
   }
   c.restore();
 }
 function controls(){
   const support=!!(window.webkit?.messageHandlers?.ydxFocus||window.YdxAndroid?.focus40);
   return `<details class="sounds40"><summary>环境音 · ${levels().some(n=>n)?'自定义':'静音'}</summary>
    <div class="cols40">${sounds.map((s,i)=>`<label><span>${s}</span><input type="range" min="0" max="100" step="1" value="${levels()[i]||0}" aria-label="${s}音量" oninput="Lake40.adjust(${i},this)"></label>`).join('')}</div>
    <label>淡出<select onchange="Lake40.fade(+this.value)">${[0,5,15,30,45,60].map(k=>`<option value="${k}" ${(state.fade40||0)===k?'selected':''}>${k?k+' 分钟后':'收树时'}</option>`).join('')}</select></label>
    <div class="actions40">${btn('试听 10 秒','Lake40.preview()')}${btn('全部静音','Lake40.mute()')}</div>
    <small>本机合成 · 从开始专注计时。暂停时静音，锁屏播放取决于系统。</small></details>
    ${support?`<label>系统倒计时提醒<input type="checkbox" ${state.alert40?'checked':''} onchange="Lake40.alert(this.checked)"></label><small>请允许系统通知。仅倒计时，暂停或提前结束会取消提醒。</small>`:''}`
 }
 let ctx,master,outputs=[],sample,closeAt;
 function startAudio(){
   clearTimeout(closeAt);
   if(!ctx){
     const Audio=window.AudioContext||window.webkitAudioContext;
     ctx=new Audio();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
   }
   if(ctx.state==='suspended')ctx.resume().catch(()=>{});
 }
 function make(i){
   const rate=24000,len=rate*9,buf=ctx.createBuffer(1,len,rate),arr=buf.getChannelData(0);
   let slow=0,fast=0,prev=0;
   const p=Math.PI*2;
   for(let j=0;j<len;j++){
     const t=j/rate,w=Math.random()*2-1,a=Math.min(1,t*16,(9-t)*16);
     slow+=.022*(w-slow);fast+=.34*(w-fast);
     const z=t%3,wave=.65+.31*Math.sin(p*t/4.5);
     let v=0;
     if(i===0)v=(slow*1.5+fast*.13)*wave+.022*Math.sin(2*p*335*t+4*Math.sin(t*14))*Math.exp(-z*3);
     if(i===1)v=fast*.32+w*.09;
     if(i===2)v=slow*1.64*wave;
     if(i===3){if(Math.random()<.0005)prev=.93;prev*=.992;v=slow+prev*w*.6}
     if(i===4)v=slow*.85+.022*Math.sin(p*99*t)+.025*fast;
     if(i===5)v=fast*.55*Math.exp(-((t%4.5-1.1)**2)/.018)+w*.12*Math.exp(-((t%4.5-1.36)**2)/.003);
     if(i===6)v=.075*Math.sin(p*3540*t+3*Math.sin(t*32))*Math.max(0,Math.sin(p*8*t))**2*(.5+.5*Math.sin(p*t/1.5));
     if(i===7)v=w*.29;
     arr[j]=a*v;
   }
   const source=ctx.createBufferSource(),gain=ctx.createGain();
   source.buffer=buf;source.loop=true;gain.gain.value=0;
   source.connect(gain);gain.connect(master);source.start();return {source,gain};
 }
 function stop(){
   clearTimeout(sample);if(!ctx)return;
   master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setTargetAtTime(0,ctx.currentTime,.09);
   clearTimeout(closeAt);closeAt=setTimeout(()=>{ctx?.close().catch(()=>{});ctx=null;outputs=[]},650);
 }
 function mix(preview=false){
   try{
     if(!levels().some(n=>n))return stop();
     const r=state.sprout35;
     if(!preview&&(!r||!M.running(r)))return stop();
     const ms=preview?10000:Math.min(M.limit(r),state.fade40?state.fade40*60000:Infinity)-M.spent(r);
     if(ms<=0)return stop();
     startAudio();clearTimeout(sample);
     const t=ctx.currentTime;
     for(let i=0;i<sounds.length;i++){
       const value=(levels()[i]||0)/100;
       if(!value&&!outputs[i])continue;
       const channel=outputs[i]??=make(i);channel.gain.gain.setTargetAtTime(value,t,.06);
     }
     const gain=master.gain;gain.cancelScheduledValues(t);gain.setTargetAtTime(.37,t,.14);
     gain.setTargetAtTime(0,t+Math.max(.2,ms/1000-1.8),.37);
     sample=setTimeout(stop,ms+200);
   }catch{toast('本机环境音不可用');stop()}
 }
 function adjust(i,el){
   (state.sound40??=Array(8).fill(0))[i]=+el.value;
   el.closest('details').querySelector('summary').textContent='环境音 · '+(levels().some(n=>n)?'自定义':'静音');
   el.onchange=()=>save();if(state.sprout35||ctx)mix(!state.sprout35);
 }
 function mute(){
   state.sound40=[];stop();save();
   document.querySelectorAll('.sounds40 input').forEach(el=>el.value=0);
   const t=document.querySelector('.sounds40 summary');if(t)t.textContent='环境音 · 静音';
 }
 function preview(){if(!levels().some(n=>n))return toast('请先调高想听的环境音');mix(!state.sprout35)}
 function notify(ask=false){
   const r=state.sprout35;
   const end=state.alert40&&r?.mode==='down'&&M.running(r)?r.from+M.target(r)-r.elapsed:0;
   try{
     const v=String(ask?-1:end>Date.now()?end:0);
     window.webkit?.messageHandlers?.ydxFocus?.postMessage(v);window.YdxAndroid?.focus40?.(v);
   }catch{}
 }
 function sync(){mix();if(state.alert40)notify()}
 function seen(id,n){
   const r=state.sprout35;if(!r?.from)return;
   const visits=state.visits40??={};
   if(visits.start!==r.started){visits.start=r.started;visits.ids=[]}
   const key=id+':'+n;if(!visits.ids.includes(key))visits.ids.push(key);
 }
 function study(r){
   const earlier=new Set(),ids=new Set(),review=new Set();
   const a=r.parts;
   for(const x of state.log){
     if(!x.at)continue;
     if(x.at<r.at&&!x.ok)earlier.add(x.id);
     if(x.at<r.at||x.at>r.end||!a.some(([l,h])=>x.at>=l&&x.at<=h))continue;
     ids.add(x.id);if(earlier.has(x.id))review.add(x.id);
   }
   return [ids.size?'提交 '+ids.size+' 题':'',review.size?'其中错题 '+review.size+' 道':'',r.pages40?'打开 '+r.pages40+' 页':''].filter(Boolean).join(' · ');
 }
 function finish(x,r){if(x&&state.visits40?.start===r.started)x.pages40=state.visits40.ids.length;delete state.visits40}
 return {goal,locked,count,season,air,controls,sync,adjust,preview,stop,mute,seen,study,finish,fade(n){state.fade40=n;save();if(state.sprout35)mix()},alert(on){state.alert40=on;notify(on);if(on&&state.sprout35)notify();save()}};
})();
