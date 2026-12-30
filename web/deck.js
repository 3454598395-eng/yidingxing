'use strict';
const Deck=(()=>{
  const {list,info,row,chips,tag,field}=Space;
  const engine=FSRS.fsrs({enable_fuzz:false});
  let bank,link,pic='',mask,active,shown;
  const cards=()=>bank.flash||[],at=x=>new Date(x.card?.due||0).getTime();
  function open(){
    if(!Space.bank())return;
    bank=b;
    const next=cards().filter(x=>at(x)<=Date.now()).length;
    modal('记忆卡',info(bank.name+' · FSRS 间隔复习')+`<div class="v-score">${next} 张待复习</div>`+info('共 '+cards().length+' 张。根据每次回忆的难易程度安排下一次复习。')+
     (next?big('开始复习','Deck.review()'):'')+chips([tag('新建卡片','Deck.edit()'),tag('错题制卡','Deck.wrong()'),tag('Anki 交换','Deck.anki()')])+
     '<input id="cardFilter" type="search" placeholder="找卡片" oninput="Deck.filter()"><div id="cardList"></div>');filter();
  }
  function filter(){
    const t=$('cardFilter').value.trim();
    $('cardList').innerHTML=list(...cards().map((x,i)=>({x,i})).filter(({x})=>(x.front+x.back).includes(t)).slice(0,60).map(({x,i})=>row(x.front.slice(0,54),x.kind+' · '+(!x.card?'新卡':C.day(at(x))),`Deck.edit(${i})`,'mark')));
  }
  function edit(i=-1,here=false){
    const q=here?session.rows[idx]:null;
    bank=state.banks.find(x=>x.rows.includes(q))||b;
    const x=cards()[i];link=x?.qid||q?.id;
    pic=x?.pic||q?.images[0]||'';mask=(x?.mask||[25,35,48,25]).slice();
    modal('编辑记忆卡',field('类型',`<select id="fcKind" onchange="Deck.scene()">${['正反面','挖空','遮图','中英术语','易混对照'].map(k=>`<option ${k===x?.kind?'selected':''}>${k}</option>`).join('')}</select>`)+
      field('正面 · 挖空请用 [[词语]]',`<textarea id="fcFront" maxlength="50000">${esc(x?.front||q?.stem||'')}</textarea>`)+
      field('背面 · 答案或提示',`<textarea id="fcBack" maxlength="50000">${esc(x?.back||q&&[valid(q)?q.opts.length?[...q.ans].map(k=>q.opts[C.ABC.indexOf(k)]).join('、'):q.ans:'',q.exp].filter(Boolean).join('\n')||'')}</textarea>`)+
      '<div id="fcExtra"></div>'+big('保存记忆卡',`Deck.commit(${i},${here})`)+(x?wide('删除这张卡',`Deck.remove(${i})`):''));scene();
  }
  const figure=(src,rect)=>src?`<div class="v-figure"><img alt="卡片插图" src="${esc(src)}">${rect?`<span class="v-mask" style="left:${rect[0]}%;top:${rect[1]}%;width:${rect[2]}%;height:${rect[3]}%"></span>`:''}</div>`:'';
  function scene(){
    if($('fcKind').value!=='遮图'){$('fcExtra').innerHTML='';return}
    $('fcExtra').innerHTML=field('选取图片','<input type="file" accept="image/jpeg,image/png,image/webp" onchange="Deck.image(this)">')+'<div id="fcPic"></div>'+['水平位置','垂直位置','遮挡宽度','遮挡高度'].map((k,i)=>field(k,`<input type="range" id="mask${i}" min="${i<2?0:4}" max="${i<2?96:100}" value="${mask[i]}" oninput="Deck.adjust()">`)).join('');adjust();
  }
  function adjust(){mask=mask.map((_,i)=>+$('mask'+i).value);for(let i=0;i<2;i++)mask[i+2]=Math.min(mask[i+2],100-mask[i]);$('fcPic').innerHTML=figure(pic,mask)}
  function image(el){
    const f=el.files[0];if(!f||f.size>6000000)return toast('请使用 6 MB 以内的图片');
    const r=new FileReader();r.onload=()=>{if(el.isConnected&&C.pic(r.result)){pic=r.result;adjust()}};r.readAsDataURL(f);
  }
  function commit(i,here){
    const kind=$('fcKind').value,front=$('fcFront').value.trim(),back=$('fcBack').value.trim();
    if(!front||!back&&kind!=='挖空'||kind==='遮图'&&!pic||kind==='挖空'&&!/\[\[.+?\]\]/.test(front))return toast('请补齐卡片内容，检查图片或挖空标记');
    const c={id:cards()[i]?.id||C.id(),kind,front,back,qid:link,at:Date.now(),card:cards()[i]?.card};
    if(kind==='遮图')Object.assign(c,{pic,mask});
    if(i>=0)bank.flash[i]=c;else (bank.flash??=[]).unshift(c);
    save();if(here){dismiss();toast('已加入记忆卡')}else open();
  }
  function review(){
    active=cards().filter(x=>at(x)<=Date.now()).sort((a,b)=>Number(!!b.card)-Number(!!a.card)||at(a)-at(b))[0];
    if(!active){open();toast('这轮完成了');return}shown=false;show();
  }
  function show(reveal=false){
    shown=reveal;
    const x=active,front=x.kind==='挖空'?x.front.replace(/\[\[(.+?)\]\]/g,reveal?'$1':'▢▢▢'):x.front;
    const now=new Date();
    modal(x.kind,`<div class="v-card">${esc(front)}${figure(x.pic,reveal?null:x.mask)}</div>`+
      (reveal?`<div class="v-card">${esc(x.back)}</div><div class="v-grades">`+['重来','困难','良好','简单'].map((k,i)=>{
        const n=engine.next(x.card||FSRS.createEmptyCard(now),now,i+1).card,mins=Math.ceil((n.due-now)/60000);
        return btn(k+`<small>${mins<1440?mins+' 分':Math.round(mins/1440)+' 天'}</small>`,`Deck.grade(${i+1})`,'v-grade');
      }).join('')+'</div>':big('显示答案','Deck.show(true)'))+wide('返回卡片','Deck.open()'));
  }
  function grade(n){
    if(!shown||!cards().includes(active))return;
    const now=new Date();active.card=engine.next(active.card||FSRS.createEmptyCard(now),now,n).card;active.at=Date.now();save();review();
  }
  function wrong(){
    const ids=new Set(cards().map(x=>x.qid)),qs=Q.filter(q=>q.r?.wrong&&valid(q)&&!ids.has(q.id)).slice(0,100);
    if(!qs.length)return toast('没有尚未制卡的已核对错题');
    if(!confirm('将 '+qs.length+' 道错题做成正反面卡片？'))return;
    for(const q of qs)(bank.flash??=[]).push({id:C.id(),qid:q.id,kind:'正反面',front:[q.stem,...q.opts.map((o,i)=>C.ABC[i]+'. '+o)].join('\n').slice(0,50000),back:[C.showAnswer(q),q.exp].join('\n').slice(0,50000),at:Date.now()});
    save();open();
  }
  function anki(){
    modal('Anki 交换',info('交换正反面两列纯文本，不包含图片、遮图卡或复习记录。桌面端可下载 TSV，也可以复制文本。')+field('每行一张卡，用制表符分隔','<textarea id="tsv"></textarea>')+big('追加导入','Deck.importText()')+field('选择 TSV 文件','<input type="file" accept=".tsv,.txt" onchange="Deck.file(this)">')+chips([tag('导出 TSV','Deck.exportText()'),tag('复制现有卡片','Deck.copy()')]));
  }
  const tsv=()=>cards().filter(x=>!x.pic).map(x=>[x.front.replace(/\[\[.+?\]\]/g,'____'),x.kind==='挖空'?x.front.replace(/\[\[(.+?)\]\]/g,'$1')+' '+x.back:x.back].map(y=>y.replace(/[\r\n\t]/g,' ')).join('\t')).join('\n');
  function importText(){
    const rows=$('tsv').value.split(/\r?\n/).filter(t=>t.trim()&&!t.startsWith('#')).map(t=>t.split('\t'));
    if(!rows.length||rows.length>5000||rows.some(([a,b])=>!a||!b||a.length>50000||b.length>50000))return toast('需要两列非空文本，最多 5000 张');
    if(!confirm('追加 '+rows.length+' 张卡片？'))return;
    for(const [front,back] of rows)(bank.flash??=[]).push({id:C.id(),kind:'正反面',front,back,at:Date.now()});save();open();
  }
  return {open,filter,edit,commit,scene,image,adjust,review,show,grade,wrong,anki,importText,async file(el){const f=el.files[0];if(f&&f.size<10000000){const t=await f.text();if(el.isConnected)$('tsv').value=t}else toast('请选择 10 MB 以内的文件')},copy(){const t=tsv();$('tsv').value=t;copyText(t)},exportText(){if(!tsv())return toast('尚无文本卡');Space.download(tsv(),'医定行记忆卡.tsv','text/tab-separated-values')},remove(i){if(confirm('将这张卡及复习进度移到回收站？')){Everyday30.hold('card',bank.flash.splice(i,1)[0],bank);open()}}};
})();
