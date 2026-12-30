'use strict';
const {chromium}=require('playwright-core'),path=require('node:path'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),assert=require('node:assert/strict');
const out=path.resolve('build/check41');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const br=await chromium.launch({channel:'chrome'}),errors=[];
 try{
  const p=await br.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const ev=s=>p.evaluate(s),ready=s=>p.waitForFunction(s);
  p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:/,r=>r.abort());await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);
  await ready("db&&document.querySelector('main.edition')");
  await ev("Opening.close();demo();render('首页')");
  const dock=p.locator('nav.dock-bar');
  for(const [width,tone] of [[390,'mist'],[320,'dark'],[430,'dark'],[844,'mist']]){
    await p.setViewportSize({width,height:width===844?390:844});
    for(const style of ['stretch','lens','tabs','flip','ink','islands']){
      await ev(`state.dock='${style}';Display41.choose('${tone}');render('首页');`);
      await p.waitForTimeout(245);
      const buttons=dock.locator('.d-hit');
      assert.equal(await buttons.count(),7);
      const trace=await ev(`new Promise(resolve=>{
        const nav=document.querySelector('nav.dock-bar'),buttons=[...nav.querySelectorAll('.d-hit')],data=[];
        const label=b=>b.querySelector('.rear b,.ribbon b')||b.querySelector('span');
        let n=0;
        function loop(t){
          if(n===0||n===3||n===5||n===7)buttons[({0:3,3:0,5:4,7:1})[n]].click();
          const b=buttons[1],l=label(b),r=l.getBoundingClientRect();
          data.push([Math.round(t),+getComputedStyle(l).opacity,r.x,r.y,r.width,r.height,page]);
          if(++n<51)requestAnimationFrame(loop);else resolve(data);
        }
        requestAnimationFrame(loop)
      })`);
      const last=trace.slice(-6);
      assert(last.every(x=>x[1]>.98&&x[4]>10&&x[5]>6&&x[6]==='教务'),JSON.stringify({width,style,last,errors}));
      if(!['flip','tabs'].includes(style)){
        const index=trace.findIndex((x,i)=>i>7&&x[1]>.97);
        assert(index!==-1&&trace.slice(index).every(x=>x[1]>.91),'label faded: '+style+width+JSON.stringify(trace.map(x=>x[1])));
      }
      const geom=await ev(`[...document.querySelectorAll('nav.dock-bar .d-hit')].map(b=>{
        const r=b.getBoundingClientRect(),l=(b.querySelector('.rear b,.ribbon b')||b.querySelector('span')).getBoundingClientRect();
        return [r.x,r.width,l.x,l.width,document.elementFromPoint(r.x+r.width*.5,r.y+r.height/2)?.closest('.d-hit')===b]
      })`);
      assert(geom.every(x=>x[4]&&x[1]>=43.8),style+width+JSON.stringify(geom));
      const [x,w,l,t]=geom[1];assert(l>=x-.5&&l+t<=x+w+.5,style+': label bounds '+geom[1]);
      const rect=await dock.boundingBox();
      await p.screenshot({path:path.join(out,'dock-'+width+'-'+style+'.png'),clip:{x:0,y:Math.max(0,rect.y-12),width,height:rect.height+23}});
      if(width===320){
        const a=await buttons.nth(1).boundingBox(),b=await buttons.nth(3).boundingBox();
        await p.mouse.move(a.x+20,a.y+26);await p.mouse.down();await p.mouse.move(b.x+20,b.y+26,{steps:8});await p.mouse.up();await ready("page==='题库'");
      }
      if(width===390){
        for(const item of ['复习','资料','教务','我的']){await dock.getByRole('button',{name:item,exact:true}).tap();await ready("page==='"+item+"'");await p.waitForTimeout(105)}
      }
      console.log('PASS',width,tone,style,'7 hits, reverse, selected label',last[0][1]);
    }
  }
  assert.deepEqual(errors,[]);
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
