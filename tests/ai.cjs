// No keys, live models or outbound requests. Run with Node and playwright-core.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route(/^https?:/,r=>r.abort());
    await p.goto(require('node:url').pathToFileURL(path.join(root,'index.html')).href);
    const run=x=>p.evaluate(x);
    p.setDefaultTimeout(3000);
    await p.waitForFunction('db && document.querySelector("main").innerHTML.length');
    await p.evaluate('Opening.close()');
    await run(`demo();aiIndex=0;render('AI 核对')`);
    assert.equal(await run("AIReview.local(Q[1]).source"),'示例参考');
    await p.getByText('跳过',{exact:true}).click();
    assert.equal(await run("AIReview.local(Q[2]).ans"),'B');
    assert.equal(await run("acceptDraft(Q[2],JSON.stringify({answer:'B',explanation:'60 分钟'}))"),true);
    assert.equal(await run("Q[2].ans"),'');
    assert.equal(await run("$('exp').value"),'60 分钟');
    await run('applyDraft()');
    assert.equal(await run('Q[2].ans'),'B');
    assert.equal(await run('Q[2].original.ans'),'');
    await run(`
      state.banks=[{name:'空缺',rows:['AAA','BBB','CCC','DDD','EEE'].map((stem,i)=>C.make({stem,opts:['甲','乙'],ans:i===3?'A':''},i))}];
      state.i=0;aiIndex=0;render('AI 核对');
    `);
    await p.locator('.ai-tools summary').click();
    await p.locator('#aiBatch').check();
    const task=JSON.parse((await p.locator('#task').inputValue()).split('\n').pop());
    assert.equal(task.length,5);
    const make=(i,kv={})=>({id:task[i].id,answer:'B',explanation:'解释'+i,uncertain:false,...kv});
    await p.locator('#reply').fill(JSON.stringify([make(1),make(0),make(2,{uncertain:true}),make(3),make(4),make(4)]));
    await p.getByText('生成草稿',{exact:true}).click();
    assert.deepEqual(await run('Q.map(x=>drafts[x.id]?.exp||null)'),['解释0','解释1',null,null,null]);
    assert.equal(await run("Q[0].ans"),'');
    assert.equal(await run("Q[3].ans"),'A');
    await p.locator('#exp').fill('人工校正');
    await run('applyDraft()');
    assert.equal(await run("Q[0].exp"),'人工校正');
    assert.equal(await run("$('exp').value"),'解释1');
    await run('applyDraft()');
    for(const invalid of [{confidence:'low'},{confidence:0.5},{uncertain:'true'},{answer:'Z'},{id:'other'}, {explanation:[]}, {conflict:true}]){
      const data=JSON.stringify(JSON.stringify(make(2,invalid)));
      assert.equal(await run('acceptDraft(Q[2],'+data+')'),false);
    }
    await run(`state.banks.push({name:'资料',rows:[C.make({stem:'CCC',opts:['甲','乙'],ans:'A',exp:'同题'})]});render()`);
    assert.equal(await run("$('ans').value"),'A');
    await run(`state.banks[1].rows.push(C.make({stem:'CCC',opts:['甲','乙'],ans:'B',exp:'冲突'}));render()`);
    assert.equal(await run("$('ans').value"),'');
    assert(await run("AIReview.local(Q[2]).warning.includes('不一致')"));
    assert(!await run("AIReview.local({...Q[2],images:['pic']}).ans"));
    assert(!await run("AIReview.local({...Q[2],problem:'冲突'}).ans"));
    assert(!await run("!!$('task')"));
    await run("state.banks[1].rows.pop();render()");
    await run(`key='test-only';state.url='https://example.invalid/v1/chat/completions';state.model='mock';window.confirm=()=>true;
      window.fetch=async(url,options)=>({ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({answer:'A',explanation:'模拟模型'})}}]})})`);
    await run("ask()");
    assert.equal(await run("$('exp').value"),'模拟模型');
    assert.equal(await run("Q[2].ans"),'');
    assert(!await run("JSON.stringify(state).includes('test-only')"));
    assert(await run("document.documentElement.scrollWidth<=innerWidth"));
    await run("Q[2].flagReview=true;applyDraft()");
    assert.equal(await run('!!Q[2].flagReview'),false);
    assert.equal(await run('Q[2].exp'),'模拟模型');
    await run("Q[3].problem='答案表冲突';render();window.confirm=()=>false");
    assert.equal(await run("!!$('task')"),false);
    await p.locator('#ans').fill('B');
    await p.locator('#exp').fill('核对后修正');
    await run("applyDraft()");
    assert.equal(await run("Q[3].ans"),'A');
    assert.equal(await run("Q[3].problem"),'答案表冲突');
    await run("window.confirm=()=>true;applyDraft()");
    assert.equal(await run("Q[3].ans"),'B');
    assert.equal(await run("Q[3].original.problem"),'答案表冲突');
    assert.equal(await run("Q[3].problem"),undefined);
    await run(`window.fetch=async()=>({ok:true,json:async()=>{render('首页');return {choices:[{message:{content:JSON.stringify({answer:'A',explanation:'迟到的回复'})}}]}}})`);
    await run("ask()");
    assert.equal(await run("drafts[Q[4].id]"),undefined);
    // A single confirmed POST can create up to ten drafts and never writes the bank.
    await run(`
      state.i=0;aiIndex=0;drafts={};
      state.banks=[{name:'批量',rows:Array.from({length:16},(_,i)=>C.make({stem:'题目'+i,opts:['甲','乙'],ans:i===10?'A':''},i))}];
      render('AI 核对');
      Q[1].images=['data:image/png;base64,AAAA'];Q[2].problem='答案冲突';Q[3].opts=[];
      drafts[Q[4].id]={ans:'A',exp:'原草稿'};
      Q[5].note='不可发出的个人笔记';
      render();
      window.calls=[];window.prompts=[];window.allow=false;
      window.confirm=msg=>{prompts.push(msg);return allow};
      window.fetch=async(url,opts)=>{
        const prompt=JSON.parse(opts.body).messages[0].content;
        const sent=JSON.parse(prompt.split('\\n').pop());
        calls.push({url,prompt,sent});
        const item=i=>({id:sent[i].id,answer:'B',explanation:'依据演示条件进行比较，结果为第二项。'+sent[i].题干,uncertain:false});
        const data=[item(1),item(0),item(2),item(2),{...item(3),uncertain:true}, {...item(4),id:Q[15].id},item(6),{...item(7),id:null}];
        return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify(data)}}]})};
      };
    `);
    await p.locator('.ai-tools summary').click();
    await p.locator('#aiBatch').check();
    await p.locator('#aiSend').click();
    assert.equal(await run('calls.length'),0);
    for(const x of ['https://example.invalid','10 道题','选项','原答案','收费'])assert(await run('prompts[0].includes('+JSON.stringify(x)+')'));
    await run('allow=true;ask()');
    assert.equal(await run('calls.length'),1);
    assert.equal(await run('prompts.length'),2);
    assert(!await run('calls[0].prompt.includes("不可发出的个人笔记")'));
    assert.deepEqual(await run('calls[0].sent.map(t=>t.题干)'),[0,5,6,7,8,9,10,11,12,13].map(i=>'题目'+i));
    assert.equal(await run('drafts[Q[0].id].exp'),'依据演示条件进行比较，结果为第二项。题目0');
    assert.equal(await run('drafts[Q[5].id].exp'),'依据演示条件进行比较，结果为第二项。题目5');
    assert.equal(await run('drafts[Q[4].id].exp'),'原草稿');
    assert.equal(await run('Object.keys(drafts).length'),3);
    assert(await run("$('msg').textContent.includes('8 题未生成')"));
    assert.equal(await run('Q.filter(x=>x.exp).length'),0);
    await run("applyDraft()");
    assert.equal(await run('Q.filter(x=>x.exp).length'),1);
    await run(`
      aiIndex=4;render();
      window.fetch=async(url,opts)=>{
        const sent=JSON.parse(JSON.parse(opts.body).messages[0].content.split('\\n').pop());
        const data=sent.map(x=>({id:x.id,answer:'B',explanation:'不可写入的回复'}));
        render('首页');render('AI 核对');
        return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify(data)}}]})};
      }
    `);
    await p.locator('.ai-tools summary').click();
    await p.locator('#aiBatch').check();
    await run('ask()');
    assert.equal(await run('Object.keys(drafts).length'),2);
    assert(!await run("$('aiSend').disabled"));
    assert.deepEqual(errors,[]);
    console.log('AI checks OK · single, batch, IDs, uncertainty, conflicts, local match, manual edits, mock model');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
