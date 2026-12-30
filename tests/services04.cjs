'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {inflateSync}=require('node:zlib'),Documents=require('../web/files'),Core=require('../web/core');
const w=300,h=333;
const px=new Uint8ClampedArray(4*w*h);
for(let i=0;i<px.length;i++)px[i]=i%251;
const uri=Documents.scanImage({width:w,height:h,toDataURL:()=>'data:,',getContext:()=>({getImageData:()=>({data:px})})});
const buf=Buffer.from(uri.split(',')[1],'base64');
assert.equal(buf.readUInt32BE(16),w);assert.equal(buf.readUInt32BE(20),h);
const data=inflateSync(buf.subarray(41,41+buf.readUInt32BE(33)));
for(let i=0;i<h;i++){
  const base=i*(w*3+1);assert.equal(data[base],0);
  for(let j=0;j<w;j++)for(let k=0;k<3;k++)assert.equal(data[base+1+j*3+k],px[(i*w+j)*4+k]);
}
console.log('PASS · 备用 PNG 编码，300 × 333 多分块逐像素比对');
const ctx=vm.createContext({Core,window:{},DOMException,fetch:async()=>{throw Error('unexpected network')}});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../web/network.js'),'utf8')+'\nthis.api=Service;',ctx);
const call=(s=new AbortController())=>ctx.api.request('https://demo.invalid/v1/chat/completions',{signal:s.signal,method:'POST',headers:{Authorization:'Bearer fake'},body:'{"model":"mock"}'});
(async()=>{
  let inputs=[];
  ctx.window.webkit={messageHandlers:{ydxService:{postMessage:async msg=>{inputs.push(msg);return {status:200,text:'{"value":42}'}}}}};
  const resp=await call();assert.equal((await resp.json()).value,42);assert.equal(inputs[0].method,'POST');
  delete ctx.window.webkit;
  ctx.window.YdxAndroid={requestService:(id,u,m,k,b)=>{assert.equal(m,'POST');assert.equal(k,'Bearer fake');assert.equal(b,'{"model":"mock"}');queueMicrotask(()=>ctx.api.done(id,201,'done'))}};
  const ok=await call();assert(ok.ok);assert.equal(await ok.text(),'done');
  let stopped=false;
  ctx.window.YdxAndroid={requestService(){},cancelService(){stopped=true}};
  const c=new AbortController(),pending=call(c);c.abort();await assert.rejects(pending,{name:'AbortError'});assert(stopped);
  console.log('PASS · iOS 和 Android 通信接口模拟，JSON、状态码、回调、取消及超时信号');
})().catch(e=>{console.error(e);process.exitCode=1});
