'use strict';
// The two installable builds use their platform HTTPS clients. The offline HTML uses fetch.
const Service=(()=>{
  const waiting=new Map();
  function done(id,code,text){
    const item=waiting.get(id);
    if(item){waiting.delete(id);item({status:code,text})}
  }
  async function request(url,opt){
    const ios=window.webkit?.messageHandlers?.ydxService,android=window.YdxAndroid;
    if(!ios?.postMessage&&!android?.requestService)return fetch(url,opt);
    const id=Core.id(),signal=opt.signal;
    if(signal.aborted)throw new DOMException('已停止','AbortError');
    const input={id,url,method:opt.method,authorization:opt.headers.Authorization,data:opt.body||''};
    const stop=()=>{
      if(ios?.postMessage)ios.postMessage({id,cancel:true}).catch(()=>{});
      else{android.cancelService(id);done(id,0,'')}
    };
    signal.addEventListener('abort',stop,{once:true});
    try{
      const reply=ios?.postMessage?await ios.postMessage(input):await new Promise((resolve,reject)=>{
        waiting.set(id,resolve);
        try{android.requestService(id,url,input.method,input.authorization,input.data)}catch(e){reject(e)}
      });
      if(signal.aborted)throw new DOMException('已停止','AbortError');
      if(!reply?.status||typeof reply.text!=='string')throw Error();
      return {status:reply.status,ok:reply.status>=200&&reply.status<300,headers:{get:()=>null},text:async()=>reply.text,json:async()=>JSON.parse(reply.text)};
    }catch(e){
      if(signal.aborted)throw new DOMException('已停止','AbortError');
      throw Error('连接失败，请检查 HTTPS 地址、网络、证书及服务端文件大小限制');
    }finally{waiting.delete(id);signal.removeEventListener('abort',stop)}
  }
  return {request,done};
})();
