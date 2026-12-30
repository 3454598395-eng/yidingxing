'use strict';
const Query40=(()=>{
 const {info,tag,chips,list,row}=Space;
 const changed=/打乱(?:题目|题序|顺序)?|乱序|随机|顺序/;
 const no=/排除|去掉|不要|不含|不练|不包括/;
 const exclusions=/(?:排除|去掉|不要|不含|不练|不包括)(没做过|没做|未做|做过|已掌握|掌握|漏题|未答|收藏|多选|单选|最近\d+天(?:做过|练过)?)(?:的题?|题)?/g;
 function omitted(){
   const h=state.papers40||[];
   const p=h.find(p=>p.mode!=='原卷重练');
   if(!p)return [];
   const map=new Map(state.banks.flatMap(z=>z.rows.map(q=>[q.id,q])));
   return p.items.filter(t=>t.status==='未答').map(t=>map.get(t.q.id)).filter(Boolean);
 }
 function pace(){
   const v=state.log.slice(-100).map(x=>x.elapsed).filter(x=>x>3000&&x<300000).sort((a,b)=>a-b);
   return v[Math.floor(v.length/2)]||60000;
 }
 function plan(raw,s){
    if(/[「“"《]/.test(s)||/导出|打印|上传|付费|发送|删除|分享|清空|改答案|重置|覆盖|清除/.test(s))return;
    if(/^(?:查看|打开)?(?:考试档案|历次考试|考试记录|原卷重练)$/.test(s))return {route:[null,'考试档案',()=>Papers40.open()],raw};
    if(/^(?:打开)?(?:高级组卷|自由组卷)$/.test(s))return {route:[null,'自由组卷',()=>Space.bank()&&Compose40.open()],raw};
    if(/^(?:查看|打开)?(?:学习时间轴|时间轴|学习习惯)$/.test(s))return {route:[null,'学习时间轴',()=>Insights40.timeline()],raw};
    if(/^(?:打开|去)?(?:错题诊室|易混清单)$/.test(s))return {route:[null,'易混清单',()=>Insights40.open()],raw};
    if(/(?:考试|卷|自测).*(?:没做|未答|漏题|漏做)|^(?:(?:补做|上次|查看|练习|练)的?)?(?:漏题|未答题)$/.test(s)){
       return {raw,rows:omitted(),labels:['上次交卷','只补未答题'],exam:false};
    }
    const tm=s.match(/(?:专注|种树|番茄)(?:计时)?\s*(\d+)\s*分钟?/);
    if(tm&&+tm[1]>180)return {raw,error:'一轮专注最长 180 分钟，请缩短时长。'};
    const body=(tm?s.replace(tm[0],''):s).replace(/^[，,、\s先]+|[。！\s]+$/g,'');
    const pieces=body.split(/[,，、]?\s*(?:然后再?|接着|之后再|再(?:去)?(?=刷|做|练|学|复习|来|抽))\s*/).filter(Boolean);
    if((pieces.length>1||tm&&/刷|错|练|做|复习|题/.test(body))&&body){
       if(pieces.length>6)return {raw,error:'请分成不超过六段的练习。'};
       const steps=pieces.map(piece=>{
          const min=Number(piece.match(/(\d+)\s*分钟?/)?.[1]||0);
          const t=piece.replace(/\d+\s*分钟?/g,'').trim();
          if(/考试|卷|导入|重练|限时|发送|备份|导出|专注|种树|收费/.test(t))return null;
          const found=Find.parse(t||'练习');
          if(!found?.rows||found.error||found.exam||found.action&&found.action!=='practice')return null;
          const rows=min?Flow.assemble(found.rows,false,Math.max(1,Math.floor(min*60000/pace()))):found.rows;
          return {text:piece,rows};
       });
       if(steps.some(v=>!v))return {raw,error:'这组操作需要分别确认。请单独输入考试、导入或其他操作。'};
       return {raw,bundle:true,focus:Number(tm?.[1])||0,steps};
    }
    let rest=s,exclude=[];
    rest=rest.replace(exclusions,(_,key)=>{exclude.push(key);return ''});
    if(no.test(rest)&&!rest.includes('下列'))return {raw,error:'未能确定排除范围。可以写「排除已掌握」「排除多选」或「排除最近 7 天做过的题」。'};
    const confidence=/自信答错/.test(rest)&&/所有|全部|跨科/.test(rest);
    const mix=/打乱选项/.test(rest),random=changed.test(rest.replace('打乱选项',''))&&!/按(?:题库|原|导入)顺序/.test(rest);
    if(!exclude.length&&!confidence&&!mix&&!/打乱|乱序|按(?:题库|原|导入)顺序/.test(rest))return;
    const n=Number(rest.match(/(\d+)\s*(道|题)/)?.[1]||0);
    rest=rest.replace(/打乱选项|按(?:题库|原|导入)顺序|打乱(?:题目|题序|顺序)?|随机|乱序|\d+\s*(道|题)/g,'').replace('自信答错','答错').replace(/只做|过的|题库里|[,，。、]/g,x=>x==='题库里'?'题库':'');
    const found=Find.parse(rest.trim()||'练习');
    if(!found?.rows||found.action&&!['practice'].includes(found.action))return {raw,error:'请单独指定要练的题目范围。'};
    let rows=found.rows,labels=[...(found.labels||[])];
    const hide=new Set(),marked=new Set();
    const last=exclude.find(x=>x.includes('最近'));
    const from=last?C.day(C.after(Date.now(),1-Number(last.match(/\d+/)[0]))):null;
    for(const a of state.log){
      if(from&&a.day>=from)hide.add(a.id);
      if(a.beliefMarked&&a.belief===0&&a.ok===false)marked.add(a.id);
    }
    const miss=exclude.some(k=>['漏题','未答'].includes(k))?new Set(omitted()):null;
    rows=rows.filter(q=>!hide.has(q.id)&&!miss?.has(q)&&(!confidence||marked.has(q.id))&&!exclude.some(k=>
      ['没做过','没做','未做'].includes(k)?!q.r:k==='做过'?!!q.r:k.includes('掌握')?q.mastered:k==='收藏'?q.star:k==='多选'?q.kind==='multi':k==='单选'?q.kind==='single':false));
    labels.push(...exclude.map(k=>'排除'+k),confidence?'仅自信答错':'',random?'乱序练习':'顺序练习',mix?'打乱选项':'',n?'最多 '+n+' 题':'');
    return {...found,raw,labels:labels.filter(Boolean),rows:Flow.assemble(rows,random,n,found.exam),mix,random};
 }
 function preview(x){
   return `<div class="studio40"><h2>${x.focus?'专注 '+x.focus+' 分钟':'分段练习'}</h2>${x.steps.map((s,i)=>`<div class="line40"><b>${i+1}　${esc(s.text)}</b><span>${s.rows.length} 题</span></div>`).join('')}
   ${x.steps.some(t=>!t.rows.length)?info('部分条件没有匹配，先修改上方指令。'):info('各段依次练习，时长按近期速度估算。后续任务也可以从首页继续。')+big('开始这组练习','Find.execute()')}
   ${Command30.extras(x)}</div>`;
 }
 function perform(x){
   if(x.steps.some(t=>!t.rows.length))return;
   if(x.focus&&state.sprout35)return toast('已有专注计时，请先完成本轮');
   if(state.steps40?.length&&!confirm('用新计划替换尚未开始的练习段？'))return;
   if(x.focus){Grove35.open(x.focus);Grove35.begin();if(!state.sprout35)return;dismiss()}
   state.steps40=x.steps.map(t=>({text:t.text,ids:t.rows.map(q=>q.id)}));next();
 }
 function next(){
    const t=state.steps40?.shift();if(!t)return;
    const lookup=new Map(state.banks.flatMap(z=>z.rows.map(q=>[q.id,q])));
    const rows=t.ids.map(id=>lookup.get(id)).filter(Boolean);save();
    if(!rows.length){toast('原题已被移除，跳过本段');return render('首页')}
    start('分段练习',0,rows,{practice:false});
 }
 function pending(){
   const step=state.steps40?.[0];
   return step?list(row('下一段 · '+step.text,step.ids.length+' 题 · 点击开始','Query40.next()','play')):'';
 }
 return {plan,omitted,preview,perform,next,pending};
})();
