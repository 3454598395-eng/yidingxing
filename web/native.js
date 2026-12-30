'use strict';
const Native=(()=>{
  const handlers=()=>window.webkit?.messageHandlers;
  const supported=()=>!!(handlers()?.ydxVault||window.YdxAndroid?.remember);
  async function vault(action,url='',value=''){
    if(handlers()?.ydxVault)return handlers().ydxVault.postMessage({action,url,value});
    if(window.YdxAndroid?.remember)return YdxAndroid.remember(action,url,value);
    throw Error('当前环境没有系统密钥存储');
  }
  function form(){
    return supported()?`<label class="switch">在本机安全保存密钥<input type=checkbox id="rememberKey" ${state.keepKey?'checked':''}></label><small>与完整接口地址绑定。关闭此选项并保存将清除本机密钥。更换接口需重新填写。</small>`:'<small>此版本只在当前会话使用密钥，关闭后需重新填写。</small>';
  }
  async function restore(){
    const url=state.url;
    if(!supported()||!state.keepKey||!url)return;
    try{
      const saved=await vault('read',url);
      if(!key&&state.keepKey&&url===state.url&&typeof saved==='string'&&saved){key=saved;if(page==='AI 服务')AiMeter.refresh()}
      if(!key&&state.keepKey)toast('未取到已保存的密钥，请重新填写');
    }catch{toast('系统存储暂不可用，请重新填写密钥')}
  }
  async function credentials(url,token){
    const keep=!!$('rememberKey')?.checked;
    if(keep&&!token&&state.keepKey&&url===state.url)token=key;
    if(keep&&(!url||!token))throw Error('保存密钥需要完整接口和密钥');
    if(keep&&token.length>4096)throw Error('密钥过长');
    if(keep||state.keepKey&&supported()){
      const ok=await vault(keep?'save':'delete',url,keep?token:'');
      if(ok!=='ok')throw Error('密钥存储不可用，可关闭保存选项，仅本次使用');
    }
    state.keepKey=keep;return token;
  }
  function cloudUI(){
    if(!handlers()?.ydxCloud)return '';
    return `<section><h3>iCloud 同步</h3><small>将已确认的学习数据写入本机专属的 iCloud 文件，另一台设备可预览后合并。不会自动覆盖其他设备的文件。</small><div class="transfer-row">${btn('上传本机副本',"Native.cloud('save')",'soft')}${btn('查看云端',"Native.cloud('list')",'soft')}</div><div id="cloudInfo"></div>
    <label class="switch">小组件显示学习进度<input type="checkbox" ${state.widget?'checked':''} onchange="Native.toggle(this.checked)"></label><small>开启后在桌面显示今日题量、待复习数量与考试倒计时。</small></section>`;
  }
  let publishing,widgetLast='',syncing=false;
  function widget(){
    if(!handlers()?.ydxCloud)return;
    clearTimeout(publishing);
    publishing=setTimeout(async()=>{
      const deck=state.banks[state.i],p=deck&&state.widget?Pace.plan(deck):null;
      const v=p?{day:C.day(),done:p.done,goal:p.goal,due:p.dueRows.length,date:deck.deadline||''}:{};
      if(JSON.stringify(v)===widgetLast)return;
      try{await handlers().ydxCloud.postMessage({action:'widget',payload:v});widgetLast=JSON.stringify(v)}catch{if(state.widget)toast('组件共享未启用，请检查应用组签名')}
    },500);
  }
  async function cloud(action,index){
    if(syncing)return;syncing=true;
    try{
      const data={action};
      if(action==='save'){
        if(!confirm('将全部已保存题库、图片、笔记和学习记录上传到 iCloud，并更新本设备的同名副本？'))return;
        data.payload=backupText();
      }
      if(action==='read')data.name=cloudFiles[index];
      const target=$('cloudInfo');
      if(target)target.textContent='正在连接 iCloud…';
      const reply=await handlers().ydxCloud.postMessage(data);
      if(!target||$('cloudInfo')!==target)return;
      if(action==='save')target.textContent='已写入云盘目录，等待系统同步';
      if(action==='list'){
        cloudFiles=reply;
        target.innerHTML=reply.length?reply.map((f,i)=>btn(esc(f),'Native.cloud("read",'+i+')','list-item')).join(''):'尚无云端副本';
      }
      if(action==='read'){target.textContent='已读取';Transfer.preview(reply)}
    }catch(e){if($('cloudInfo'))$('cloudInfo').textContent='暂时无法同步，请检查 iCloud、签名权限和文件下载状态后重试。'}
    finally{syncing=false}
  }
  let cloudFiles=[];
  return {form,restore,vault,credentials,supported,cloudUI,widget,cloud,toggle(on){state.widget=on;save()}};
})();
