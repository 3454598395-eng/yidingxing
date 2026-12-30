'use strict';
const Vault=(()=>{
  const {list,row,info,chips,tag,field}=Space;
  let owner,focus,entries,visible;
  const docs=()=>owner.docs||[],linked=(q,x)=>q.links?.includes(x.id);
  const searchText=q=>[q.stem,q.topic,q.note,q.section,q.exp,...q.opts,...q.keywords||[]].join('\n');
  function open(here=false){
    if(!Space.bank())return;
    focus=here&&page==='练习'?session.rows[idx]:null;
    owner=state.banks.find(x=>x.rows.includes(focus))||b;
    modal('个人知识库',info((focus?'关联第 '+focus.n+' 题 · ':'')+owner.name+(focus?'\n来源 · '+(focus.origin||'未记录文件名')+'　'+(focus.section||''):''))+
      `<input type="search" id="vQuery" placeholder="查资料、随题笔记、错题与考点" oninput="Vault.filter()">`+
      chips([tag('添加资料','Vault.edit()'),tag('易混点对照','Vault.compare()'),focus?'':tag('跨库检索','Vault.all()')])+`<div id="vDocs"></div>`);
    filter();
  }
  function all(){entries=state.banks;filter(true);$('vQuery').oninput=()=>filter(true);$('vQuery').placeholder='搜索全部题库与资料'}
  function filter(across=false){
    const t=$('vQuery').value.trim().toLowerCase(),items=[],questions=[];
    for(const bank of across?entries:[owner]){
      for(const x of bank.docs||[]){
        const n=[x.name,x.tags,x.text].join(' ').toLowerCase();
        if(t&&!n.includes(t))continue;
        const hit=focus&&(linked(focus,x)||x.tags.split(/[,，、\s]+/).some(w=>w.length>1&&searchText(focus).includes(w)));
        items.push({x,bank,hit});
      }
      if(!focus)for(const q of bank.rows)if((t||q.note||q.r?.wrong||q.links?.length)&&searchText(q).toLowerCase().includes(t))questions.push({q,bank});
    }
    items.sort((a,b)=>Number(!!b.hit)-Number(!!a.hit));
    visible=[...items,...questions];
    $('vDocs').innerHTML=info(`${items.length} 份资料　${questions.length} 道关联或匹配题`)+list(...visible.slice(0,80).map(({x,q,bank,hit},i)=>x?row((hit?'相关 · ':'')+x.name,bank.name+' · '+(x.tags||x.type),`Vault.view(${i})`,'题库'):row(q.note?.slice(0,75)||q.stem.slice(-65),(q.r?.wrong?'错题 · ':'')+bank.name+' · 第 '+q.n+' 题',`Vault.view(${i})`,'pen')))+(visible.length?'':info('支持教材、讲义、PPTX 与笔记。添加关键词或在做题时手动关联。'));
  }
  function view(i){
    const {x,q,bank}=visible[i];owner=bank;
    if(q){
      const related=docs().filter(x=>linked(q,x));
      const startAt=visible.length;
      visible.push(...related.map(x=>({x,bank})));
      modal('随题资料',`<div class="v-card">${esc(q.stem)}</div>`+info(q.note||'尚未添加笔记')+(related.length?list(...related.map((x,j)=>row(x.name,x.tags,'Vault.view('+(startAt+j)+')','题库'))):info('未手动关联'))+big('练这道题',`Vault.practice(${i})`)+wide('返回知识库','Vault.open()'));return;
    }
    const j=docs().indexOf(x),qs=bank.rows.filter(t=>linked(t,x));
    const tags=x.tags.split(/[,，、\s]+/).filter(t=>t.length>1);
    const rec=tags.length?bank.rows.filter(t=>!linked(t,x)&&tags.some(z=>searchText(t).includes(z))).slice(0,100):[];
    const text=x.type==='对照'?table(x.text):`<div class="v-card" style="max-height:39dvh;overflow:auto">${esc(x.text)}</div>`;
    modal(x.name,info([x.type,x.tags].filter(Boolean).join(' · '))+text+
     chips([focus?tag(linked(focus,x)?'取消关联本题':'关联本题',`Vault.link(${j})`):'',tag('编辑',`Vault.edit(${j})`),tag('返回知识库','Vault.back()')])+
     info(`手动关联 ${qs.length} 题，含错题 ${qs.filter(t=>t.r?.wrong).length} 道。另有 ${rec.length} 道关键词匹配。`)+
     (!focus&&qs.length?big('练习关联题',`Vault.practiceDoc(${j})`):'')+
     (!focus?list(...[...qs,...rec].slice(0,35).map(t=>row(t.stem.slice(-48),linked(t,x)?'已关联 · 点按移除':'点按关联',`Vault.link(${j},${bank.rows.indexOf(t)},${i})`,'mark'))):''));
  }
  function link(j,k,i){
    const x=docs()[j],q=k===undefined?focus:owner.rows[k],a=new Set(q.links||[]);
    a.has(x.id)?a.delete(x.id):a.add(x.id);q.links=[...a];save();if(k===undefined)back();else view(i);
  }
  function back(){open(!!focus)}
  function edit(j=-1,compare=false){
    const x=docs()[j]||{};
    modal(compare?'易混点对照':'添加与编辑',field('名称',`<input id="docTitle" maxlength="160" value="${esc(x.name||'')}">`)+
      field('关键词，用空格分开',`<input id="docTags" maxlength="500" value="${esc(x.tags||'')}">`)+
      field('类别',`<select id="docKind">${['笔记','教材','课件','对照'].map(t=>`<option ${(compare?'对照':x.type)===t?'selected':''}>${t}</option>`).join('')}</select>`)+
      (compare?info('每行一个维度，竖线分隔。保存后显示表格。'):field('读取文本，支持 TXT、MD、DOCX、PDF、PPTX','<input id="vFile" type="file" accept=".txt,.md,.docx,.pdf,.pptx" onchange="Vault.read(this)">'))+
      field('正文',`<textarea id="docText" style="height:22vh" maxlength="850000">${esc(x.text||(compare?'比较项 | 概念 A | 概念 B\n关键区别 |  | \n常见误区 |  | ':''))}</textarea>`)+big('保存到知识库',`Vault.commit(${j})`)+(j>=0?wide('删除这份资料',`Vault.remove(${j})`):''));
  }
  function compare(){if(!Space.bank())return;focus=page==='练习'?session.rows[idx]:null;owner=state.banks.find(x=>x.rows.includes(focus))||b;edit(-1,true)}
  function table(t){return '<div class="v-table"><table>'+t.split('\n').map((l,i)=>'<tr>'+l.split(/[|｜\t]/).map(c=>i?`<td>${esc(c.trim())}</td>`:`<th>${esc(c.trim())}</th>`).join('')+'</tr>').join('')+'</table></div>'}
  function ppt(bytes){
    const z=Documents.officeArchive(bytes),names=[...z.keys()].filter(k=>/^ppt\/slides\/slide\d+\.xml$/.test(k)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
    return names.map((k,i)=>{
      const dom=new DOMParser().parseFromString(new TextDecoder().decode(z.get(k)()),'application/xml');
      return '第 '+(i+1)+' 张\n'+[...dom.getElementsByTagNameNS('*','t')].map(n=>n.textContent).join('\n');
    }).join('\n\n');
  }
  async function read(el){
    const f=el.files[0];if(!f)return;
    try{
      if(f.size>42e6)throw Error('资料超过 42 MB，请先拆分');
      const slides=/\.pptx$/i.test(f.name);
      const t=slides?ppt(new Uint8Array(await f.arrayBuffer())):(await Documents.read(f,false,true)).text;
      if(!el.isConnected)return;
      if(!t?.trim()||t.length>850000)throw Error('没有可读文字或超过 85 万字，请用文本版或分章导入');
      $('docTitle').value=f.name.slice(0,160);$('docText').value=t;
      if(slides)$('docKind').value='课件';
    }catch(e){toast(e.message)}
  }
  function commit(j){
    const v={id:docs()[j]?.id||C.id(),name:$('docTitle').value.trim(),type:$('docKind').value,tags:$('docTags').value.trim(),text:$('docText').value.trim(),at:Date.now()};
    if(j>=0&&docs()[j]?.page33){
      v.page33={...docs()[j].page33};
      if(v.text!==docs()[j].text)delete v.page33.noteAt;
    }
    if(j<0&&docs().length>=10000)return toast('本库资料已达上限，请另建题库');
    if(!v.name||!v.text||v.text.length>850000)return toast('请填写标题和正文，正文最多 85 万字');
    if(j<0)(owner.docs??=[]).unshift(v);else owner.docs[j]=v;
    if(focus&&!linked(focus,v))(focus.links??=[]).push(v.id);
    save();back();
  }
  function remove(j){
    if(!confirm('将这份资料和关联记录移到回收站？题目与原始文件保留。'))return;
    const [x]=owner.docs.splice(j,1);const ids=owner.rows.filter(q=>q.links?.includes(x.id)).map(q=>q.id);for(const q of owner.rows)if(q.links)q.links=q.links.filter(k=>k!==x.id);Everyday30.hold('doc',x,owner,ids);back();
  }
  function lookup(t){
    const out=$('terms');if(!out)return;
    const lines=[];if(t.trim())for(const bank of state.banks)for(const x of [...bank.docs||[],...bank.rows.filter(q=>q.note||q.exp).map(q=>({name:'第 '+q.n+' 题',text:[q.note,q.exp].join('\n')}))]){
      const k=x.text.toLowerCase().indexOf(t.toLowerCase());if(k>=0)lines.push(x.name+' · '+x.text.slice(Math.max(0,k-30),k+100));if(lines.length>=5)break;
    }
    out.innerHTML=info(lines.join('\n\n')||'查找本机资料、随题笔记与解析。');
  }
  return {open,edit,commit,view,filter,all,link,read,compare,lookup,back,remove,ppt,practice:i=>start('关联练习',0,[visible[i].q]),practiceDoc:j=>start('关联练习',0,owner.rows.filter(q=>linked(q,docs()[j])))};
})();
