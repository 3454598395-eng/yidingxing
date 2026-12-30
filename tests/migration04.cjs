'use strict';
// Build synthetic variants, including a ZIP and a local 1 × 1 PNG. No user's data.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const read=f=>fs.readFileSync(path.join(__dirname,'../web',f+'.js'),'utf8');
const inline='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const base={kind:'shiroha_quiz_full_backup',version:2,banks:[{name:'旧题库',id:42,questions:[
  {id:'q1',question:'看图选两项',type:'MULTIPLE',options:[{key:'B',text:'乙'},{key:'A',text:'甲'},{key:'C',text:'丙'}],answer:['A','C'],analysis:'解析',images:['assets/x.png']},
  {id:'q2',question:'判断',type:'JUDGE',answer:['错误'],analysis:'说明'},
  {id:'q3',question:'填写两项',type:'BLANK',blankAnswers:[['一','1'],['二','2']]},
  {id:'q4',question:'客观题',type:'SINGLE',options:['甲','乙'],answer:['B']},
  {id:'q5',question:'简答',type:'SHORT',answer:['要点']},
]}],wrongBook:[{bankId:'42',question:{id:'q1'},wrongCount:2,rightCount:1}],
favoriteQuestions:[{bankId:42,questionId:'q2'}],questionNotes:[{bankId:42,questionId:'q5',text:'手写以外的笔记'}],
studyRecords:[{bankId:42,timestamp:1750000000000,questionResults:[{question:{id:'q1'},correct:false}]}]};
const ctx=vm.createContext({TextDecoder,TextEncoder,Blob,btoa,atob,console,URL,state:{banks:[]},document:{addEventListener(){}},setInterval(){},module:undefined});
vm.runInContext(read('core')+'\nconst C=Core;\n'+['files','study','backup','migrate','transfer'].map(read).join('\n')+'\nthis.api={C,Migration,Transfer,YdxBackup}',ctx);
const {Migration,C,Transfer,YdxBackup}=ctx.api;
const bytes=execFileSync('python3',['-c',`import base64,io,sys,zipfile
b=io.BytesIO()
with zipfile.ZipFile(b,'w',compression=zipfile.ZIP_DEFLATED) as z:
    z.writestr('original/backup.json',sys.stdin.buffer.read())
    z.writestr('original/assets/x.png',base64.b64decode('${inline}'))
sys.stdout.buffer.write(b.getvalue())`],{input:JSON.stringify(base)});
const data=Migration.unpack(bytes),[first,tf,blank,single,short]=data.banks[0].rows;
assert.equal(first.ans,'AC');assert.equal(first.opts.join(''),'甲乙丙');assert.equal(first.images[0],'data:image/png;base64,'+inline);
assert.equal(first.r.wrong,2);assert.equal(first.r.tries,3);assert(first.r.needs);assert.equal(tf.ans,'B');assert(tf.star);
assert(C.graded(blank,'1；二'));assert.equal(single.ans,'B');assert.equal(short.note,'手写以外的笔记');assert.equal(data.log[0].id,first.id);
const text=Migration.read(JSON.stringify({native:base}));assert(text.banks[0].rows[0].problem.includes('图片缺失'));
const merged=Transfer.combine(data,Migration.unpack(bytes));assert.equal(merged.events,0);assert.equal(merged.added,0);
for(const version of ['0.1','0.2','0.3','0.4','0.5','0.6','0.7','0.8','0.9','1.0']){
  const prev={format:'YiDingXing',version,banks:data.banks,log:data.log,i:0,key:'not-exportable'};
  const got=Migration.read(JSON.stringify(prev));assert.equal(got.log[0].id,got.banks[0].rows[0].id);assert(!JSON.stringify(got).includes('not-exportable'));
}
assert.throws(()=>Migration.unpack(bytes.subarray(0,22)));
assert.throws(()=>YdxBackup.parse('{"banks":[]}'));
console.log('PASS · 合成原版 JSON / ZIP，五类题、乱序选项、图片、缺图、笔记、收藏、错题、日志、重复合并、0.1–1.0 备份与损坏输入');
