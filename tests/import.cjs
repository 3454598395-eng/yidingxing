// Run with node tests/import.cjs [blank-template.xlsx]. Needs playwright-core, Chrome, Python 3.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {execFileSync} = require('node:child_process')
const {chromium} = process.argv.includes('--logic-only')?{}:require('playwright-core')
const C = require('../web/core.js')
const q = (ans='',n='1',extra={}) => C.make({n,stem:'选择',opts:['甲','乙','丙'],ans,...extra})
function checkLogic() {
  const source = '知识练习\n一、单项选择题\n1. A student studies vitamin A in a class. Which?\nA. one B. two\n答案：B\n解析：说明\n2. 维生素 A 与 B 的区别？\nA. A 型 B. B 型\n3. 【多项选择题】选出奇数。\nA 1 B 2 C 3\n4. 【判断题】判断题干。\n参考答案\n2. A  3. CA  4. 错误'
  const rows = C.parseText(source)
  assert.deepEqual(rows.map(x=>x.ans),['B','A','AC','B'])
  assert.deepEqual(rows.map(x=>x.kind),['single','single','multi','tf'])
  assert.equal(rows[0].section,'知识练习')
  assert.equal(rows[0].stem,'A student studies vitamin A in a class. Which?')
  assert.deepEqual(rows[1].opts,['A 型','B 型'])
  assert.equal(rows[1].stem,'维生素 A 与 B 的区别？')
  assert.equal(C.graded(rows[2],'A, C'),true)
  assert.equal(C.graded(rows[2],'A'),false)
  assert.equal(C.make({stem:'答',type:'填空题',ans:'正确'}).kind,'blank')
  assert.equal(C.parseText('1. 答题时间（A）是多少？\nA. 一 B. 二')[0].ans,'')
  assert.equal(C.parseText('1. 分析现象。\nA. 一 B. 二')[0].stem,'分析现象。')
  const untyped=q(), explicit=q('','2',{type:'单选题'})
  assert.equal(C.mergeKey([untyped,explicit],'1. AC 2. AC'),1)
  assert.equal(untyped.kind,'multi')
  assert.ok(explicit.problem)
  assert.equal(C.graded(explicit,'A'),null)
  const duplicate=C.dedupe([q('A'),q('B'),q('B')])
  assert.equal(duplicate.rows.length,1)
  assert.equal(duplicate.duplicates,2)
  assert.equal(duplicate.conflicts,1)
  assert.equal(C.graded(duplicate.rows[0],'A'),null)
  assert.equal(C.graded(q('A','1',{problem:'待核对'}),'A'),null)
  assert.equal(C.graded(q('A','1',{opts:['甲','','丙']}),'A'),null)
  const mixed=C.dedupe([q('A'),q('X')]).rows[0]
  assert.ok(mixed.problem)
  assert.equal(C.graded(mixed,'A'),null)
  const pair=[q('','01'),q('','1')]
  assert.equal(C.mergeKey(pair,'1. A'),0)
  assert.equal(C.graded(pair[0],'A'),null)
  const conflict=q('A')
  C.mergeKey([conflict],'1. B 解析：不同')
  assert.ok(conflict.problem)
  assert.equal(C.graded(conflict,'B'),null)
  const twice=q()
  assert.equal(C.mergeKey([twice],'1. A\n1. B'),0)
  assert.ok(twice.problem)
  const pasted=[q(),q('','2')]
  assert.equal(C.mergeKey(pasted,'题号\t答案\t解析\n2\tB\t第二题\n1\tC\t第一题'),2)
  assert.deepEqual(pasted.map(x=>x.exp),['第一题','第二题'])
  console.log('PASS 导入题型、题号、英语题干、冲突、判分')
}
async function checkFiles(){
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const p=await browser.newPage()
    for(const name of ['core','files'])await p.addScriptTag({path:path.resolve(__dirname,'../web/'+name+'.js')})
    const xlsx=execFileSync('python3',['-c',`
import sys,io,zipfile
f=io.BytesIO()
with zipfile.ZipFile(f,'w',compression=zipfile.ZIP_DEFLATED) as z:
 rows=[('解析','正确答案','题号'),('2. A 不可当作答案','B','002'),('第一题，另有说明','A','1')]
 src='<worksheet><sheetData>'
 for i,row in enumerate(rows,1):
  src+='<row>'+''.join('<c t="inlineStr" r="%s%d"><is><t>%s</t></is></c>'%(k,i,t) for k,t in zip('ABC',row))+'</row>'
 z.writestr('xl/worksheets/sheet1.xml',src+'</sheetData></worksheet>')
sys.stdout.buffer.write(f.getvalue())
`]).toString('base64')
    const sample=fs.readFileSync(path.resolve(__dirname,'示例题库.xlsx'),'base64')
    const blank=process.argv[2]?fs.readFileSync(process.argv[2],'base64'):null
    const data=await p.evaluate(async({sample,xlsx,blank})=>{
      const make=(s,ext='xlsx')=>new File([ext==='xlsx'?Uint8Array.from(atob(s),x=>x.charCodeAt(0)):s],'test.'+ext)
      const template=await Documents.read(make(sample))
      const keys=[]
      for(const f of [make(xlsx),make('题号,答案,解析\n2,B,"第二题, 一句话"\n1,A,第一题','csv'),make('序号\t答案\t解析\n2\tB\t第二题\n1\tA\t第一题','tsv')]){
        const rows=Core.parseText('1. 一\nA. 1 B. 2\n2. 二\nA. 1 B. 2')
        const {text}=await Documents.read(f,true)
        keys.push({count:Core.mergeKey(rows,text),rows})
      }
      const errors=[]
      for(const f of [make('答案,解析\nA,无题号','csv'),...(blank?[make(blank)]:[])]){
        try{await Documents.read(f,f.name.endsWith('csv'))}catch(e){errors.push(e.message)}
      }
      return {rows:template.rows,keys,errors}
    },{sample,xlsx,blank})
    assert.equal(data.rows.length,1)
    assert.equal(data.rows[0].ans,'B')
    assert.deepEqual(data.rows[0].opts,['1','2'])
    for(const key of data.keys){
      assert.equal(key.count,2)
      assert.deepEqual(key.rows.map(r=>r.ans),['A','B'])
    }
    assert.equal(data.keys[0].rows[1].exp,'2. A 不可当作答案')
    assert.equal(data.keys[1].rows[1].exp,'第二题, 一句话')
    assert.match(data.errors[0],/题号/)
    if(blank)assert.match(data.errors[1],/未找到含题干/)
    console.log('PASS Chrome 实读原格式示例、XLSX/CSV/TSV 独立答案表、异常表头'+(blank?'、空白模板':''))
  }finally{await browser.close()}
}
checkLogic()
if(!process.argv.includes('--logic-only'))checkFiles().catch(e=>{console.error(e);process.exitCode=1})
