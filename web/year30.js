'use strict';
// Statistics come from scored local events only. The exported poster deliberately
// excludes filenames, titles, questions, names, notes and calendar dates.
const Year30=(()=>{
 const months=n=>n+1+' 月';
 const stamp=d=>Number(d.slice(5,7))+' 月 '+Number(d.slice(-2))+' 日';
 function read(year){
   const xs=state.log.filter(x=>x.day.startsWith(year+'-')&&typeof x.ok==='boolean').sort((a,b)=>a.day.localeCompare(b.day)||(a.at||0)-(b.at||0));
   if(!xs.length)return;
   const days=[...new Set(xs.map(x=>x.day))],monthly=Array(12).fill(0);
   let chain=0,longest=0,prev=0;
   for(const day of days){
     const now=Date.parse(day+'T00:00:00Z');
     chain=now-prev===86400000?chain+1:1;longest=Math.max(longest,chain);prev=now;
   }
   const bank=new Map(),studied=new Map(),wrong=new Set(),recovered=new Set();
   for(const b of state.banks)for(const q of b.rows)bank.set(q.id,b);
   for(const x of xs){
     monthly[Number(x.day.slice(5,7))-1]++;
     const a=bank.get(x.id);if(a)studied.set(a,(studied.get(a)||0)+1);
     if(!x.ok)wrong.add(x.id);else if(wrong.has(x.id))recovered.add(x.id);
   }
   const top=[...studied].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([b,n])=>[b.name,n]);
   return {year,days:days.length,first:stamp(days[0]),last:stamp(days.at(-1)),longest,total:xs.length,
    unique:new Set(xs.map(x=>x.id)).size,recovered:recovered.size,wrong:wrong.size,monthly,top,accuracy:rate(xs)};
 }
 const title=['开始','足迹','回望'];
 function entry(y){
   return btn(Scenes30.cameo('year')+'<span><b>翻开这一年</b><small>三页回忆 · 可保存长图</small></span>'+icon('next',16),'Year30.open('+y+')','yr-entry');
 }
 const bars=m=>`<div class="yr-months" role="img" aria-label="${m.map((n,i)=>months(i)+' '+n+' 次').join('，')}">${m.map((n,i)=>`<span><em style="height:${n?Math.max(4,102*n/Math.max(...m,1)):0}px"></em>${i+1}</span>`).join('')}</div>`;
 function open(y){
   const d=read(y);if(!d)return Report.year(y);
   const peak=Math.max(...d.monthly),ties=d.monthly.reduce((a,x,i)=>x===peak?[...a,i]:a,[]);
   const pages=[
    [0,'学习的第一天',d.first,'今年第一次留下作答记录。'+(d.days>1?'到 '+d.last+'，共有 '+d.days+' 天在练习。':''),Scenes30.cameo('year')],
    [1,'这一年的节奏',d.days+' 天',d.longest>1?'最长连续练习 '+d.longest+' 天。':'记录了 '+d.total+' 次有效作答。',bars(d.monthly)+'<small>'+(ties.length===1?months(ties[0])+' 练得最多，共 '+peak+' 次':'按月统计 · 单月最多 '+peak+' 次')+'</small>'],
    [2,'再看一遍',d.recovered?d.recovered+' 道题':d.unique+' 道题',d.recovered?'做错之后，你又答对过。':'这一年里，你练过的不同题目。',d.top.length?'<div class="yr-top"><small>练习最多的题库</small>'+d.top.map(([name,n])=>`<div><span>${esc(name)}</span><b>${n} 次</b></div>`).join('')+'</div>':'']
   ];
   modal(y+' · 学习回忆',`<div class="yr-track" id="yrTrack" aria-label="年度记录" tabindex="0" onscroll="Year30.focus()" onkeydown="Year30.key(event)">${pages.map(([i,t,v,detail,art])=>`<article class="yr-page">${Folio.coast(i,true)}<div><small>0${i+1}　/　${t}</small><h2>${v}</h2><p>${detail}</p>${art}</div></article>`).join('')}</div>
    <div id="yrDots">${title.map((t,i)=>`<button onclick="Year30.go(${i})" aria-pressed="${i===0}">${t}</button>`).join('')}</div>
    ${big('保存年度长图','Year30.poster('+y+',this)')}${Film40.entry(y)}<small class="yr-foot">仅保存统计数据，不含题库名称、题目与笔记。</small>${btn('查看全年明细','Report.year('+y+')','yr-back')}`);
 }
 function focus(){
    const el=$('yrTrack');if(!el)return;
    const i=Math.round(el.scrollLeft/Math.max(1,el.clientWidth));
    for(const [k,b] of [...$('yrDots').children].entries())b.setAttribute('aria-pressed',String(i===k));
 }
 function go(i){
   const el=$('yrTrack');if(!el)return;
   el.scrollTo({left:i*el.clientWidth,behavior:Space.motion()?'smooth':'instant'});
 }
 function key(e){
   if(!['ArrowRight','ArrowLeft'].includes(e.key))return;
   const el=$('yrTrack');e.preventDefault();e.stopPropagation();go(Math.round(el.scrollLeft/el.clientWidth)+(e.key==='ArrowRight'?1:-1));
 }
 async function load(url){
   if(!url)return;
   return new Promise(resolve=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>resolve();img.src=url});
 }
 async function poster(y,button){
   if(button.disabled)return;button.disabled=true;
   const c=document.createElement('canvas');c.width=1080;c.height=1920;
   try{
     const d=read(y);if(!d)throw Error('没有已判分记录');
     const g=c.getContext('2d'),ink='#243439',teal='#266963',muted='#576a70';
     const plate=document.querySelector('.yr-page .landscape');
     const src=plate?getComputedStyle(plate).backgroundImage.match(/data:image\/jpeg;base64,[a-zA-Z0-9+/=]+/)?.[0]:'';
     const [sky,person]=await Promise.all([load(src),load(Scenes30.sprite('year'))]);
     if(!button.isConnected)return;
     const box=(x,h,w,v,color,r=0)=>{g.fillStyle=color;g.beginPath();g.roundRect(x,h,w,v,r);g.fill()};
     const text=(s,y,size,color=ink,bold=500,x=85)=>{g.fillStyle=color;g.font=bold+' '+size+'px system-ui, sans-serif';g.fillText(s,x,y,990-x)};
     box(0,0,1080,1920,'#f8f6f1');box(0,0,1080,690,'#305854');
     if(sky){
       const scale=Math.max(1080/sky.width,690/sky.height);
       g.save();g.beginPath();g.rect(0,0,1080,690);g.clip();g.drawImage(sky,(1080-sky.width*scale)*.6,(690-sky.height*scale)*.5,sky.width*scale,sky.height*scale);g.restore();
     }
     const wash=g.createLinearGradient(0,0,980,600);wash.addColorStop(0,'#112432a9');wash.addColorStop(1,'#12272f21');box(0,0,1080,690,wash);
     text('医定行    /    '+d.year+' 年学习回忆',122,37,'white',560);
     text(d.days+' 天',334,122,'white',620);text('这一年，我练过 '+d.unique+' 道题。',436,46,'white');
     box(58,593,964,280,'#fffefb',48);
     if(person)g.drawImage(person,668,512,290,316);
     text('作答 '+d.total+' 次',730,58,ink,600,108);text('正确率 '+d.accuracy,800,36,muted,490,108);
     text('每月作答',995,50,ink,610);
     const max=Math.max(...d.monthly);
     for(let i=0;i<12;i++){
       const v=d.monthly[i],h=Math.max(7,Math.round(235*v/max)),x=91+i*76;
       if(v)box(x,1342-h,43,h,v===max?'#db8059':'#4f8b80',20);
       text(i+1,1402,29,muted,500,x+(i<9?12:3));
     }
     text('最长连续学习 '+d.longest+' 天',1540,47,teal,600);
     if(d.recovered)text(d.recovered+' 道错题，后来又答对过。',1624,39,ink);
     box(85,1744,910,2,'#d7ded9');
     text('医定行',1834,42,ink,640);text('依据本机已判分记录',1834,30,muted,480,705);
     const file=await new Promise(ok=>c.toBlob(ok,'image/png'));
     if(button.isConnected)toast(await Backup30.saveBlob(file,'医定行-'+y+'-学习回忆.png'));
   }catch(e){toast(e.message||'长图保存失败，请重试')}
   finally{c.width=0;button.disabled=false}
 }
 return {open,entry,focus,go,key,read,poster};
})();
