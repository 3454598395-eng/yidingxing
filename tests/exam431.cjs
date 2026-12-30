'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const T=new Function(fs.readFileSync('web/term43.js','utf8')+';return Term43;')();
const at=local=>Date.parse(local+'+08:00');
const ref=at('2026-12-30T12:00:00');
const status=(d,time,now,flag='',anchor=ref)=>
  T.examStatus(['样例',d,time,'模拟楼 203','09',flag],anchor,at(now));
const day='2026-12-30',noon=day+'T12:00:00';
const stamp=(t,range='09:00-11:30')=>status(day,range,day+'T'+t);
assert.equal(stamp('08:59:59.999').kind,'next');
assert.equal(stamp('08:59:59.999').change,at(day+'T09:00:00'));
assert.equal(stamp('09:00:00').kind,'live');
assert.equal(stamp('11:29:59.999').change,at(day+'T11:30:00'));
assert.equal(stamp('11:30:00').kind,'past');
assert.equal(stamp('11:30:00').archived,true);
assert.equal(stamp('11:30:00','09:00:00—11:30:45').kind,'live');
assert.equal(stamp('11:30:45','09:00:00—11:30:45').kind,'past');
assert.equal(status('','2026年12月30日（周三） ０９：００ 至 １１：３０',noon).kind,'past');
assert.equal(status('12月30日','09:00～11:30',noon).kind,'past');
assert.equal(status('2026/12/30','11:00–13:00',noon).kind,'live');
assert.equal(status('01月04日','08:30-10:30',noon).start,at('2027-01-04T08:30:00'));
assert.equal(status('12月29日','08:30-10:30','2027-01-03T08:00:00','',at('2027-01-02T08:00:00')).start,at('2026-12-29T08:30:00'));
const midnight='2026-12-31T00:00:00';
assert.equal(status(day,'23:20–00:30',midnight).kind,'live');
assert.equal(status(day,'23:20–00:30','2026-12-31T00:30:00').kind,'past');
assert.equal(status(day,'22:00–24:00','2026-12-30T23:59:59').change,at(midnight));
assert.equal(status(day,'22:00–24:00',midnight).kind,'past');
console.log('PASS Shanghai start and end instants, precision, combined date, full-width time, Dec-Jan and overnight');
assert.equal(stamp('08:00:00','09:00').kind,'next');
for(const single of ['09:00','09:00-09:00']){
  const open=stamp('09:01:00',single);
  assert.equal(open.kind,'verify');assert(!open.archived);assert.equal(open.change,at(midnight));
}
assert(!status(day,'',noon).archived);
assert(status(day,'',midnight).archived);
assert.equal(status('待定','09:00-10:00',noon).kind,'verify');
assert.equal(status('2026-02-30','09:00-10:00',noon).kind,'verify');
assert.equal(status(day,'07:00-09:00',noon,'延期').kind,'verify');
assert.equal(status(day,'13:00-15:00',noon,'已取消').kind,'cancelled');
assert.equal(status('','','2026-12-30T14:30:00','已结束').kind,'past');
console.log('PASS date only, missing or repeated end, invalid date, postponed, cancelled, officially ended');
const realNow=Date.now;
try{
  Date.now=()=>ref;
  const regular=['流行病学','甲老师','临床','','','','','c13.25'];
  const elective=['《流行病学》','乙老师','兴趣班','','','','','c13.80'];
  const hand=['内科学','丙老师','临床','60%','6','10'];
  const task=['补充练习','流行病学','未提交','2027-01-03 20:00','c13.80','','42'];
  const items={
    [T.courseKey(elective)]:'removed',[T.courseKey(regular)]:'current',
    [T.courseKey(hand)]:'removed',[T.taskKey('work',task)]:'other'
  };
  const sample={cache:{course:{rows:[regular,elective,hand]}},edu:{},p:{pins:{term:'2026-1',items}}};
  const run=()=>T.context(sample);
  const group=(r,k='work')=>run().info(k,r).group;
  assert.equal(group(task),'removed');
  assert.equal(group(task,'cxexam'),'removed');
  assert.equal(group([...task.slice(0,4),'c13.25']),'current');
  assert.equal(group(task.slice(0,4)),'unknown');
  assert.equal(run().linkedCourse([...task.slice(0,4),'c13.44']),null);
  assert.equal(group(['日志','内科学','未提交','']),'removed');
  assert.equal(group(['日志','内科学','未提交','','c98.22']),'unknown');
  sample.cache.course.rows.reverse();
  assert.equal(group([...hand.slice(0,3),'80%','8','10'],'course'),'removed');
  assert.equal(group(task),'removed');
  items[T.courseKey(elective)]='current';
  assert.equal(group(task),'other');  // original task override restored
  assert.equal(group(task,'cxexam'),'current');
  delete items[T.courseKey(elective)];
  assert.equal(group(elective,'course'),'unknown');
  Date.now=()=>at('2027-03-03T10:00:00');
  assert.equal(group(hand,'course'),'unknown');
  assert.equal(run().pick('work',task),undefined);
}finally{Date.now=realNow}
console.log('PASS separate class IDs, no ambiguous name fallback, offline progress changes, restored overrides and rollover');
