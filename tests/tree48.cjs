"use strict";
module.exports=async function tapTree(p,f){
  const box=p.locator('canvas.land48');
  await box.scrollIntoViewIfNeeded();
  await p.waitForFunction(f=>$('forest44').view44.map?.points().some(x=>x.plot.f===f),f);
  await p.waitForTimeout(340);
  const point=await p.evaluate(f=>{
    const m=$('forest44').view44.map,r=$('forest44').querySelector('canvas').getBoundingClientRect();
    const t=m.points().find(t=>t.plot.f===f&&m.hit(t.x,t.y-t.size*.37)?.plot.slot===t.plot.slot);
    return [r.left+t.x,r.top+t.y-t.size*.37];
  },f);
  await p.touchscreen.tap(...point);
  await p.waitForTimeout(450);
};
