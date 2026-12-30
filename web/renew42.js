// Local opt-in renewal for a single owner on the official login screen.
// Adapted from SundayCampus CampusPortal.swift (MIT). No form values are read.
function renew42(school, username, password, inspectOnly) {
  'use strict';
  if(window!==window.top||location.protocol!=='https:'||location.port||location.username||location.password||
    !(school ? ['cas.haust.edu.cn','cas-haust-edu-cn-s.haust.edu.cn'].includes(location.hostname)&&/^\/(?:cas|authserver)\/login(?:;[jJ][sS][eE][sS][sS][iI][oO][nN][iI][dD]=[a-zA-Z0-9._-]+)?\/?$/.test(location.pathname) :
      location.hostname==='passport2.chaoxing.com'&&location.pathname==='/login'))return 'refused';
  const visible=el=>el&&el.getClientRects().length&&!el.disabled&&getComputedStyle(el).visibility!=='hidden';
  const find=q=>Array.from(document.querySelectorAll(q)).filter(visible);
  const fields=find('input'),input=fields.filter(el=>!el.readOnly);
  const hint=el=>[el.id,el.name,el.placeholder,el.autocomplete,el.className,el.getAttribute('aria-label')].join(' ');
  const challenge=()=>find('input').some(el=>/验证码|短信码|动态码|captcha|verify.?code|one-time-code|yzm|otp/i.test(hint(el)))||
    find('.geetest_panel,.slider-captcha,iframe[src*="captcha"],iframe[src*="geetest"],iframe[src*="verify"],[class*=captcha],[id*=captcha]').length||
    /安全验证|滑动验证|密码.{0,8}(?:错误|不正确)|登录失败|账号异常|访问过于频繁|账号锁定|二次认证|身份验证|动态口令|尝试次数过多|账号或密码有误|用户不存在|无效凭证|账号冻结|请修改密码|触发限制/.test(document.body.innerText);
  if(challenge())return 'verify';
  const accounts=input.filter(el=>/^(text|tel|number|email)$/.test(el.type));
  const user=school?(accounts.find(el=>/user|account|student|学号|工号|账号|用户名/i.test(hint(el)))||
    (accounts.length===1?accounts[0]:null)):document.querySelector('#phone');
  const pass=school?input.find(el=>el.type==='password'):document.querySelector('#pwd');
  const login=school?find('button,input[type=submit],input[type=button],[role=button],a').find(el=>/^(立即登录|登录|确认登录|统一身份认证登录)$/.test((el.innerText||el.getAttribute('value')||el.getAttribute('aria-label')||'').replace(/\s/g,''))):document.querySelector('#loginBtn');
  if(![login,pass,user].every(visible)||pass.type!=='password'||pass.readOnly||user.readOnly)return 'missing';
  const safeForm=()=>[login,user,pass].every(el=>{
    const action=el.getAttribute('formaction')||el.form?.action;
    try{return !action||new URL(action,document.baseURI).origin===location.origin}catch{return false}
  });
  if(!safeForm()||window.__ydx42Attempt||pass.form!==user.form||login.form&&pass.form!==login.form)return 'refused';
  // Probe only the shape of a settled form. Never spend the one attempt
  // on a loading placeholder or a verification challenge.
  if(inspectOnly)return 'ready';
  if(!username||!password)return 'refused';
  window.__ydx42Attempt=true;
  const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
  for(const [node,str] of [[user,username],[pass,password]]){
    set.call(node,str);
    for(const type of ['input','change','keyup'])node.dispatchEvent(new Event(type,{bubbles:true}));
  }
  setTimeout(()=>{if([user,pass,login].every(x=>x.isConnected&&visible(x))&&safeForm()&&!challenge())login.click()},120);
  return 'sent';
}
