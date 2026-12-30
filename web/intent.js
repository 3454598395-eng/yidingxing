'use strict';
// A model can suggest filters only. The local preview always requires confirmation.
async function suggestFilter(){
  const input=$('command'),message=input?.value.trim();
  if(!message)return;
  const content=$('intent');
  let op;
  try{
    const cfg=Model.config();
    if(!Model.consent(cfg,'输入框中的文字，不附带题库、笔记或学习记录'))return;
    op=Model.start();
    content.innerHTML=Space.info('正在理解这句话…')+wide('停止','Model.stop();Find.preview()');
    const prompt='把用户的话改写为本地刷题筛选条件。只输出 JSON 对象。keyword 是最关键的原词或空，bank 是用户话中明确提到的科目原词或空，days 是最近天数，count 是题数，wrong 是至少错过的次数，minutes 是考试分钟数，flags 是从 收藏、未做、到期、蒙对、改答、长病例、先回忆、单选、多选、简答、随机 中选择的字符串数组。未指定的数字为 0。若不是筛选或做题请求返回 {"unsupported":true}。输入为 '+JSON.stringify(message);
    const obj=Model.json(await Model.send(cfg,prompt,op));
    if(!input.isConnected||input.value.trim()!==message)return;
    const numeric=(k,max)=>Number.isInteger(obj?.[k])&&obj[k]>0&&obj[k]<=max?obj[k]:0;
    const literal=k=>typeof obj?.[k]==='string'&&obj[k].length<=32&&message.includes(obj[k])?obj[k]:'';
    const f=Array.isArray(obj?.flags)?[...new Set(obj.flags.filter(t=>['收藏','未做','到期','蒙对','改答','长病例','先回忆','单选','多选','简答','随机'].includes(t)))]:[];
    const d=numeric('days',3650),n=numeric('count',2000),w=numeric('wrong',2000),m=numeric('minutes',600);
    const word=literal('keyword'),name=literal('bank');
    const query=[name,d&&'近'+d+'天',w&&'错过'+w+'次',...f,word&&'「'+word+'」',n&&n+'道',m&&'限时'+m+'分钟'].filter(Boolean).join(' ');
    if(!query||obj.unsupported||Find.parse(query).route||Find.parse(query).error)throw Error('没有识别到可用的筛选条件，请换个说法');
    input.value=query;Find.preview();
    content.insertAdjacentHTML('afterbegin',Space.info('AI 改写建议，核对条件后再开始。原话为「'+message+'」'));
  }catch(e){
    if(input.isConnected&&input.value.trim()===message){Find.preview();content.insertAdjacentHTML('afterbegin',Space.info(e.message||'无法理解，请更换说法'))}
  }finally{if(op)Model.complete(op)}
}
