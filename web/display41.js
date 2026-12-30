'use strict';
const Display41=(()=>{
  const tones={mist:'浅色',dark:'深色',system:'跟随系统'};
  const chosen=()=>Flow.prefs().theme==='paper'?'mist':(Object.hasOwn(tones,Flow.prefs().theme)?Flow.prefs().theme:'system');
  const detail=()=>tones[chosen()]+(chosen()==='system'?' · 当前'+(document.documentElement.dataset.tone==='dark'?'深色':'浅色'):'');
  const entry=()=>'<div class="theme-row41">'+Space.row('外观模式',detail(),"Display41.open()","palette")+'</div>';
  const view=()=>`<div class="tone41"><b>外观模式</b><div class="seg41" role="group" aria-label="外观模式">${Object.entries(tones).map(([key,name])=>`<button type="button" data-tone-choice="${key}" aria-pressed="${key===chosen()}" onclick="Display41.choose('${key}')">${name}</button>`).join('')}</div><small data-tone-label>${detail()}</small></div>`;
  function open(){modal('外观',view()+wide('主题与首页','Studio30.open()'))}
  function sync(){
    document.querySelectorAll('.theme-row41 small,[data-tone-label]').forEach(x=>x.textContent=detail());
    document.querySelectorAll('[data-tone-choice]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.toneChoice===chosen())));
  }
  function choose(key){
    if(!Object.hasOwn(tones,key))return;
    state.display41=true;state.reading={...Flow.prefs(),theme:key};
    Flow.style();save();Flow.buzz('select');
  }
  return {view,entry,open,choose,sync};
})();
