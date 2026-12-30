
'use strict';
const Space=(()=>{
  const pref=()=>state.appearance||{}, tabs=()=>navs.filter(t=>t!=='学习');
  const row=(a,d,f,i='next')=>btn(`<i>${icon(i,20)}</i><span><b>${esc(a)}</b>${d?`<small>${esc(d)}</small>`:''}</span>${icon('next',14)}`,f,'v-item');
  const list=(...items)=>`<div class="v-list">${items.join('')}</div>`;
  const field=(caption,content)=>`<label class="v-field">${caption}${content}</label>`;
  const chips=(items)=>`<div class="v-chips">${items.filter(Boolean).join('')}</div>`;
  const tag=(label,f)=>btn(label,f,'v-tag');
  const info=t=>`<p class="v-sub">${esc(t)}</p>`;
  const tools=[
    ['智能查找','按条件组卷、练习或打开功能','Find.open()','search'],
    ['记忆卡','到期复习、挖空与遮图','Deck.open()','复习'],
    ['个人知识库','资料、笔记与易混点对照','Vault.open()','题库'],
    ['复习计划','多科冲刺与专注计时','Report.plan()','chart'],
    ['学情回顾','错因、改答与考点掌握','Report.open()','chart'],
    ['题库体检','重复、答案冲突和解析质量','Clinic.open()','tick'],
    ['题库管理','智能文件夹、版本对比与批量修改','Clinic.manage()','grid'],
    ['组队刷题','分享同一套题，交换成绩与讨论','Together.open()','我的'],
    ['年度报告','用真实记录回看这一年','Report.year()','mark'],
    ['外观与快捷操作','配色、字号与常用入口','Space.style()','pen'],
    ['练习工坊','针对薄弱环节练一组','Practice30.open()','sliders'],
    ['医学笔记','对照表、机制图与考前速查','Workshop30.open()','题库'],
    ['专注森林','计时、我的杏林与成就','Grove35.open()','sprout'],
    ['做题森林','答题、订正、用时和收藏','Forest44.open()','sprout']
  ];
  const item=i=>row(...tools[i]);
  function hub(){
    return `<div class="v-hub"><button class="v-search" onclick="Find.open()">${icon('search',21)}想练什么题？<small>智能查找</small></button><div class="v-grid"><div><h3>日常学习</h3>${list(row('DeepSeek 对话','知识点答疑与追问','Chat41.open()','sparkle'),...[12,13,10,1,2,11,3,4].map(item))}</div><div><h3>题库与交流</h3>${list(...[5,6,7].map(item))}</div><div><h3>我的空间</h3>${list(...[8,9].map(item))}</div></div><div class="v-chips">${tag('体验长病例','Space.sample()')}</div></div>`;
  }
  let readyFlag=false;
  function sample(){
    const data=JSON.parse($('sampleV2').textContent),i=state.banks.findIndex(x=>x.sample20);
    if(i>=0)choose(i);
    else {pending=C.dedupe(Documents.parseJSON(data));add(data.name);b.sample20=true;save()}
    start('病例阅读',3,Q);
  }
  function ready(){readyFlag=true;setTimeout(()=>{if(window.ydxAction)shortcut(window.ydxAction)},450)}
  function shortcut(s){
    window.ydxAction=s;
    if(!readyFlag)return;
    window.ydxAction=null;Opening.close();
    if(page==='练习')return toast('结束当前练习后再使用快捷操作');
    const fn={import:()=>render('导入'),find:()=>Find.open(),cards:()=>Deck.open(),review:()=>render('复习'),resume:()=>Practice30.current()?Practice30.resume():b?start():render('首页'),space:()=>render('学习')}[s];
    if(typeof fn==='function')fn();
  }
  function motion(){return !pref().still&&!matchMedia('(prefers-reduced-motion: reduce)').matches}
  function enter(main,nav,dest){Motion.enter(main,dest)}
  // Previous releases wrote 'blue' even when the user only changed text size.
  const accent=()=>pref().accent==='blue'&&!pref().colorChoice?'varied':pref().accent||'varied';
  function mount(main,stay){
    const p=pref(),root=document.documentElement;
    root.dataset.accent=accent();root.dataset.area=page;root.dataset.still=!!p.still;root.dataset.clean=!!p.clean;
    if(page==='练习')Practice2.mount(main,stay);else Practice2.pause();
    decorate(main,page,false);
    Report.clock();
  }
  function decorate(main,area,preview){
    const p=pref();
    if(area==='首页'&&p.pin!==undefined)main.querySelector('header')?.insertAdjacentHTML('afterend',`<div class="v-pin">${list(item(+p.pin))}</div>`);
    if(area==='资料'&&main.querySelector('#shelf'))preview?Shelf.preview(main):Shelf.mount();
    if(area==='首页'&&main.querySelector('#sRecent'))preview?Shelf.previewHome(main):Shelf.recent();
    if(area==='我的')main.querySelector('header')?.insertAdjacentHTML('afterend',Folio.profile(main)+list(item(12),item(13),row('DeepSeek 对话','文字提问与图片识字','Chat41.open()','sparkle'),row('AI 服务',Provider.summary(),'Provider.open()','sparkle'),row('学习空间','知识库、组队、复习计划与年度报告',"render('学习')",'学习'),row('校园账号与自动续登','教务、学习通与离线数据','Campus41.settings()','sliders'),Display41.entry(),Dock.entry(),row('主题与首页','整套搭配或单独换色','Studio30.open()','palette'),item(9)));
  }
  const pick=(key,values,def)=>`<select id="vp-${key}">${Object.entries(values).map(([k,label])=>`<option value="${k}" ${String(pref()[key]??def)===k?'selected':''}>${label}</option>`).join('')}</select>`;
  function style(){
    const sizes={0:'跟随阅读设置',15:'15',16:'16',17:'17',18:'18',20:'20',22:'22'};
    const colors={varied:['#cf4866','#e58939','#109384','#ea6680','#9661dc'],blue:['#1266cc'],mint:['#00816b'],iris:['#7355cc'],ocean:['#087c9e']};
    modal('外观与快捷操作',`${Display41.view()}${Studio30.options()}<div class="color-row" aria-hidden="true"></div>${field('强调色',pick('accent',{varied:'随页面变化',blue:'晴空蓝',mint:'薄荷绿',iris:'鸢尾紫',ocean:'海湾青'},'varied'))}${field('首页常用入口',pick('pin',{'-1':'保持简洁',...Object.fromEntries(tools.map(([a],i)=>[i,a]))},-1))}
    ${['题干','选项','解析'].map((t,i)=>field(t+'字号',pick('font'+i,sizes,0))).join('')}
    ${field('长病例',pick('split',{auto:'自动双区',always:'总是双区',never:'默认整页'},'auto'))}
    ${[['clean','首页隐藏统计'],['still','减少动态效果']].map(([k,t])=>`<label class="v-check"><input id="vp-${k}" type="checkbox" ${pref()[k]?'checked':''}>${t}</label>`).join('')}
    ${big('完成','Space.apply()')}${wide('主题、触感与翻页','Flow.options()')}`);
    const menu=$('vp-accent'),preview=document.querySelector('.color-row');
    menu.value=accent();
    const swatch=()=>{
      const list=colors[menu.value]||colors.varied;
      preview.innerHTML=list.map(c=>'<i style="background:'+c+'"></i>').join('');
      if(motion()&&preview.animate)preview.animate([{transform:'scale(.95)',opacity:.5},{transform:'none',opacity:1}],{duration:240,easing:'ease-out'});
    };
    menu.onchange=swatch;swatch();
  }
  function apply(){
    const p={};for(const el of document.querySelectorAll('[id^=vp-]'))p[el.id.slice(3)]=el.type==='checkbox'?el.checked:el.value;
    if(p.pin==='-1')delete p.pin;
    p.colorChoice=true;state.appearance=p;save();if(page==='练习')quiz(true);else render();
  }
  function download(data,name,mime='application/json'){
    const raw=typeof data==='string'?data:JSON.stringify(data);
    if((mime==='text/tab-separated-values'||mime==='application/json')&&(window.YdxAndroid?.documentFile||window.webkit?.messageHandlers?.ydxDocument)){
      const encoded=Documents.base64(new TextEncoder().encode(raw));
      if(encoded.length>=46000000)return toast('导出内容过大，请拆分');
      if(window.YdxAndroid?.documentFile)return YdxAndroid.documentFile(name,encoded);
      return window.webkit.messageHandlers.ydxDocument.postMessage({name,encoded});
    }
    if(mime==='application/json'&&window.YdxAndroid?.saveBackup)return YdxAndroid.saveBackup(raw);
    if(mime==='application/json'&&window.webkit?.messageHandlers?.ydxBackup)return window.webkit.messageHandlers.ydxBackup.postMessage(raw);
    const link=document.createElement('a'); link.href=URL.createObjectURL(new Blob([raw],{type:mime}));link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000);
  }
  function bank(){
    if(b)return true;
    modal('先添加题库',info('导入自己的题目，或试用示例后再使用这个功能。')+big('导入题库',"render('导入')")+wide('返回首页',"render('首页')"));return false;
  }
  function idle(){if(!bank())return false;if(Lab.running()||state.exam){toast('请先结束考试或暂停整理任务');return false}return true}
  document.addEventListener('keydown',e=>{
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();shortcut('find')}
  });
  return {pref,tabs,sample,decorate,ready,enter,mount,hub,style,apply,row,info,field,chips,tag,list,download,bank,idle,shortcut,motion};
})();

