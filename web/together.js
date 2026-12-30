'use strict';
const Together=(()=>{
  const {info,list,row,chips,tag,field}=Space;
  let active,receipt,challenge;
  const groups=()=>state.rooms||[];
  function open(){
    modal('组队刷题',info('线下分享挑战文件，大家在各自的设备答题。回传成绩和留言后在本机汇总，无需账号。')+chips([tag('发起挑战','Together.create()'),tag('导入挑战或成绩','Together.receive()')])+list(...groups().map((g,i)=>row(g.name,g.code+' · '+g.ids.length+' 题 · '+g.scores.length+' 份成绩',`Together.room(${i})`,'我的'))));
  }
  const clean=q=>Object.fromEntries(['n','stem','opts','ans','exp','kind','score','section','images','material','caseTag','blankAnswers'].filter(k=>q[k]!=null).map(k=>[k,q[k]]));
  function share(){
    if(!Space.bank()||!confirm('导出本库题目、选项、原图、答案、解析和章节。请先确认可分享、无个人信息。学习记录、笔记、密钥与知识库不会导出。'))return;
    const questions=Q.map(q=>{const x=clean(q);if(!valid(q)){x.ans='';delete x.blankAnswers}return x});
    Space.download({questions},'医定行-纯题库.json');
  }
  function create(){
    if(!Space.idle())return;
    modal('发起挑战',info(b.name+' · 只包含已核对的客观题，按原顺序取题。为保证题组完整，可能少于目标题数。')+field('主题','<input id="teamName" value="一起练习" maxlength="60">')+
      field('题数上限','<input id="teamLimit" type="number" value="20" min="1" max="200">')+field('限时分钟','<input id="teamMins" type="number" value="20" min="1" max="180">')+
      big('建立小组','Together.build()'));
  }
  function build(){
    const rows=Flow.assemble(Q,false,Math.max(1,Math.min(200,Math.round(+$('teamLimit').value))),true);
    if(!rows.length)return toast('没有符合条件的题目');
    const g={code:C.id().slice(-8).toUpperCase(),name:$('teamName').value.trim()||'一起练习',minutes:Math.max(1,Math.min(180,Math.round(+$('teamMins').value))),ids:rows.map(q=>q.id),questions:rows.map(clean),scores:[]};
    if(JSON.stringify(g).length>26000000)return toast('题目太大，请减少题数');
    (state.rooms??=[]).unshift(g);save();room(0);
  }
  function room(i){
    active=groups()[i];const g=active;
    if(!g)return open();
    const best=g.scores.slice().sort((a,b)=>b.correct-a.correct||a.seconds-b.seconds);
    modal(g.name,info('挑战码 '+g.code+' · '+g.ids.length+' 题 · '+g.minutes+' 分钟\n成绩由成员自行提交，适合自习交流。')+big('参加这一轮','Together.join()')+
      chips([tag('分享题目','Together.send()'),tag('收取成绩','Together.receive()'),tag('返回小组','Together.open()')])+
      '<h3>本轮成绩和讨论</h3>'+(best.length?best.map((s,i)=>`<div class="v-tile"><b>${i+1}. ${esc(s.alias)}　${s.correct} / ${g.ids.length}</b>${info(s.seconds+' 秒 · '+(s.note||'没有留言'))}${btn('分享这份成绩',`Together.resend(${g.scores.indexOf(s)})`)}</div>`).join(''):info('尚未收到成绩'))+wide('移除此小组','Together.remove()'));
  }
  function send(){
    if(!confirm('挑战包含题目、答案、解析与图片，接收者能查看答案。请确认有分享权限且已去除个人信息。'))return;
    const {code,name,minutes,questions}=active;
    Space.download({format:'YDX-Team-2',code,name,minutes,questions},'挑战-'+code+'.json');
  }
  function join(){
    const g=active,bank=state.banks.find(x=>x.rows.some(q=>q.id===g.ids[0]));
    if(!bank)return toast('此挑战的题库已不在本机');
    const m=new Map(bank.rows.map(q=>[q.id,q])),rows=g.ids.map(k=>m.get(k));
    if(rows.some((q,i)=>!q||!valid(q)||JSON.stringify(clean(q))!==JSON.stringify(g.questions[i])))return toast('原题已变化，请按最新版本重新发起挑战');
    state.i=state.banks.indexOf(bank);b=bank;Q=bank.rows;
    start('考试',0,rows,{team:g.code,minutes:g.minutes,questions:false,mix:false,limit:0});
  }
  function result(){
    active=groups().find(x=>x.code===session.team);
    if(!active)return '';
    receipt={format:'YDX-Score-2',code:active.code,uid:C.id(),total:session.rows.length,correct:session.res.filter(x=>x.ok).length,seconds:Math.max(0,Math.min(10800,Math.ceil((Date.now()-session.end)/1000)+60*session.options.minutes))};
    return wide('发送组队成绩与留言','Together.feedback()');
  }
  function feedback(){
    modal('组队成绩',info('仅导出昵称、总题数、答对数、用时、挑战码、成绩编号和留言。')+field('昵称','<input id="alias" maxlength="24">')+field('讨论与留言','<textarea id="remark" maxlength="400" placeholder="例如第 3 题我还想讨论一下"></textarea>')+big('记入本机并导出','Together.reply()'));
  }
  function reply(){
    const alias=$('alias').value.trim()||'同学',note=$('remark').value.trim();
    const s={...receipt,alias,note};if(!active.scores.some(x=>x.uid===s.uid))active.scores.push(s);
    save();dismiss();Space.download(s,'成绩-'+active.code+'.json');
  }
  function receive(){
    modal('接收文件',field('挑战或成绩文件','<input type="file" accept=".json,application/json" id="teamFile" onchange="Together.read(this)">')+'<div id="teamPreview"></div>');
  }
  async function read(el){
    const f=el.files[0];if(!f||f.size>32000000)return toast('文件不能超过 32 MB');
    try{const data=JSON.parse(await f.text());if(el.isConnected)ingest(data)}catch(e){toast(e.message||'无法读取')}
  }
  function ingest(x){
    const fail=()=>{throw Error('文件格式或挑战码不匹配')};
    if(typeof x?.code!=='string'||!/^[A-Z0-9]{8}$/.test(x.code))fail();
    const i=groups().findIndex(g=>g.code===x.code);
    if(x.format==='YDX-Score-2'){
      if(i<0)fail();
      const g=groups()[i];
      if(typeof x.alias!=='string'||typeof x.uid!=='string'||typeof x.note!=='string'||x.total!==g.ids.length||!Number.isInteger(x.correct)||x.correct<0||x.correct>x.total||!Number.isInteger(x.seconds)||x.seconds<0||x.seconds>10800)fail();
      if(g.scores.some(s=>s.uid===x.uid))return toast('这份成绩已收取');
      if(!confirm(x.alias.slice(0,24)+' · '+x.correct+' / '+x.total+'，加入本轮成绩？'))return;
      g.scores.push({format:x.format,code:x.code,uid:x.uid.slice(0,64),alias:x.alias.slice(0,24),note:x.note.slice(0,400),total:x.total,correct:x.correct,seconds:x.seconds});save();return room(i);
    }
    if(x.format!=='YDX-Team-2'||!Array.isArray(x.questions)||!x.questions.length||x.questions.length>200||!Number.isInteger(x.minutes)||x.minutes<1||x.minutes>180||typeof x.name!=='string')fail();
    if(i>=0)return room(i);
    const rows=x.questions.map((v,i)=>C.make(clean(v),i));
    if(rows.some(q=>!valid(q)||!q.opts.length))fail();
    const g={code:x.code,name:x.name.slice(0,60),minutes:x.minutes,ids:rows.map(q=>q.id),questions:rows.map(clean),scores:[]};
    if(!confirm('收到「'+g.name+'」共 '+rows.length+' 道题。作为独立题库加入本机？'))return;
    state.banks.push({name:g.name+' · '+x.code,rows});(state.rooms??=[]).unshift(g);save();render('学习');room(0);
  }
  return {open,share,create,build,room,send,join,result,feedback,reply,receive,read,ingest,resend:i=>Space.download(active.scores[i],'成绩-'+active.code+'.json'),remove(){if(confirm('移除本机小组和成绩？题库仍会保留。')){state.rooms.splice(groups().indexOf(active),1);save();open()}}};
})();
