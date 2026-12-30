function collect42(step,options,mode) {
  'use strict';
  // @ADAPTERS@
  const key='__ydx42_'+step;
  const answer = o=>JSON.stringify(o);
  if (location.protocol!=='https:'||location.port||window.top!==window) return answer({error:'page'});
  if(mode==='poll')return window[key]||answer({error:'busy'});
  const host=location.hostname, school=host.endsWith('.haust.edu.cn');
  const pending=answer({wait:true});
  window[key]=pending;
  const login=()=>answer({error:'login'});
  // CAS may render a blank root before either showing the form or redirecting
  // an already-authenticated user. Avoid spending the one attempt on that root.
  if(/^cas(?:-haust-edu-cn-s)?\.haust\.edu\.cn$/.test(host)&&
     ![...document.querySelectorAll('input[type=password]')].some(x=>x.getClientRects().length)&&
     !/验证码|验证|扫码|密码错误|登录失败/.test(document.body?.innerText||'')){
    let tick=0;
    const probe=()=>{
      if(++tick>=8||document.querySelector('input[type=password]')?.getClientRects().length||
         /验证码|验证|扫码|密码错误|登录失败/.test(document.body?.innerText||''))window[key]=login();
      else setTimeout(probe,250);
    };
    setTimeout(probe,250);return pending;
  }
  if (/^cas(?:-haust-edu-cn-s)?\.haust\.edu\.cn$/.test(host)||host==='passport2.chaoxing.com'||[...document.querySelectorAll('input[type=password]')].some(x=>x.getClientRects().length&&getComputedStyle(x).visibility!=='hidden'))return login();
  if(['jwgl-haust-edu-cn-s.haust.edu.cn','vpn.haust.edu.cn'].includes(host)&&![...document.querySelectorAll('input[type=password]')].some(x=>x.getClientRects().length&&getComputedStyle(x).visibility!=='hidden')){
    const sso=[...document.querySelectorAll('button,a,[role=button],.el-button,input[type=button],input[type=submit]')].find(el=>el.getClientRects().length&&!el.disabled&&/^(统一身份认证登录|统一身份认证|统一认证登录|立即登录|登录)$/.test((el.innerText||el.value||'').replace(/\s/g,'')));
    if(sso&&!document.querySelector('table tr td, #myCourseTable')){
      if(!window.__ydxSchoolEntry){window.__ydxSchoolEntry=true;sso.target='_self';sso.click()}
      return login();
    }
  }
  if(host==='i.chaoxing.com'&&(step==='login'||step==='course'))step='home';
  const run=async()=>{
    let result;
    for(let n=0;n<4;n++){
      if(n)await new Promise(r=>setTimeout(r,430));
      result=await (school?academic42:chaoxing42)(step,options||{});
      if(result.error!=='page'||n>=2||!['work','cxexam','cxtable','schedule','exam','home','grade','progress'].includes(step))break;
    }
    return result;
  };
  run().then(o=>{window[key]=answer(o||{error:'page'})}).catch(()=>{window[key]=answer({error:'network'})});
  return pending;
}
