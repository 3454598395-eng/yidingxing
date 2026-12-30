const assert=require('node:assert/strict'),fs=require('node:fs'),C=require('../web/core');
const load=n=>fs.readFileSync(__dirname+'/'+n,'utf8').replace(/\r/g,'');
const example=C.parseText(load('病例题组与共用选项.txt'));
assert.equal(example.length,5);
assert.deepEqual(example.map(q=>q.ans),['C','C','C','A','C']);
assert.ok(!example[0].stem.includes('补充资料')&&example[1].stem.includes('补充资料')&&example[0].stem.includes('患者')&&!example[2].stem.includes('患者'));
assert.deepEqual(example[3].opts,example[4].opts);assert.equal(example[4].opts.length,4);
const samples=['共用病例','【共用题干】','根据以下材料，回答 1-2 题：','（1—2题共用题干）','1-2题共用病例','结合下列病例，完成1至2题','A3型题','A4型题'];
for(const marker of samples){
 const ans=C.parseText(marker+'\n某时刻记录 3 项。{{img:0}}\n1. 第一问？\nA. 1 B. 3\n2. 第二问？\nA. 3 B. 2\n参考答案\n1. B 2. A',['data:image/png;base64,AA=='])
 assert.equal(ans.length,2,marker);assert.ok(ans.every(x=>x.stem.includes('某时刻')&&x.images.length===1),marker);
 assert.deepEqual(ans.map(x=>x.ans),['B','A']);
}
let q=C.make({stem:'填写两空',kind:'blank',blankAnswers:[['一','1'],['二','2']]});
assert.equal(C.graded(q,'一；2'),true);assert.equal(C.graded(q,'二；1'),false);
assert.equal(C.table([['题干','共用病例','A','B','正确答案'],['哪一项？','背景','甲','乙','B']])[0].stem,'背景\n哪一项？');
let r=C.review(null,false,Date.now());
let times=[];
for(let i=0;i<4;i++){
 const now=r.due;
 r=C.review(r,true,now);times.push(r.interval);
 if(i===0)assert.equal(C.review(r,true,now).stage,1);
}
assert.deepEqual(times.slice(0,2),[1,6]);assert.ok(times[2]>6&&times[3]>times[2]&&!r.needs);
const missed=C.review(r,false);assert.ok(missed.needs&&missed.stage===0&&missed.strength===0);
console.log('PASS · 8 种共用题干引导语、共用题图、补充资料、范围边界、B1 共用选项、集中答案、表格材料、多空候选与自适应间隔',times);
if(process.argv[2]){
 const original=fs.readFileSync(process.argv[2],'utf8').replace(/\r/g,'');
 const samples=[original.split('### 14.2')[1].split('```text\n')[1].split('```')[0],'共用题干\n材料：某驾驶人'+original.split('共用题干\n材料：某驾驶人')[1].split('```')[0]];
 for(const s of samples){const rows=C.parseText(s);assert.equal(rows.length,2);assert.ok(rows.every(q=>q.material&&q.stem.includes(q.material)&&q.ans))}
 console.log('PASS · 原包导入文档两组样例均正确拆分为 2 道，共用材料、选项和答案存在');
}
