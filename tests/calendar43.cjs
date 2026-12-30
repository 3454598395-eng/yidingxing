'use strict';
const assert=require('node:assert/strict'),fs=require('fs');
const T=new Function(fs.readFileSync('web/term43.js','utf8')+';return Term43;')();
const DAY=86400000,term='2026-2027学年第一学期';
const firstDay='2026-08-24',lastDay='2027-01-17',at=T.date('2026-12-29 12:30');
const week=n=>[n,T.iso(T.date(firstDay)+(n-1)*7*DAY),T.iso(T.date(firstDay)+(n*7-1)*DAY)];
assert.equal(at,Date.parse('2026-12-29T04:30:00Z'));
assert.equal(T.date('01 月 04 日 09:00',at),Date.parse('2027-01-04T09:00+08:00'));
assert.equal(T.date('2026-02-29'),0);
assert.equal(T.validDay('2026-02-31'),false);
assert.equal(T.identifier('2026–2027 学年 · 第一学期'),'2026-1');
assert.equal(T.identifier('2027年春季学期'),'2026-2');
assert.equal(T.identifier('2026-2027-1'),'2026-1');
assert.equal(T.identifier('2026-12-29'),'');
assert.equal(T.clock({},null,at).week,0);
for(const cfg of [{term,firstDay,lastDay},{term,calendar:[week(18),week(19),week(20)]},{term,week:12,anchor:T.date('2026-11-11')},{term,correction:{term:'2026-1',start:firstDay}}]){
 const run=t=>T.clock(cfg,null,t);
 assert.equal(run(at).week,19);
 assert.equal(T.iso(run(at).first(19)),'2026-12-28');
 assert.equal(run(Date.parse('2027-01-03T15:59:59.999Z')).week,19);
 assert.equal(run(Date.parse('2027-01-03T16:00:00.000Z')).week,20);
 assert.equal(run(T.date('2027-03-08')).week,0);
}
assert.equal(T.clock({term,firstDay,lastDay,week:1,anchor:at},null,at).week,19);
assert.equal(T.clock({term,calendar:[week(19)],week:1,anchor:at},null,T.date('2027-01-04')).week,20);
const known=T.clock({term,week:1,anchor:at,correction:{term:'2026-1',start:'2026-08-31'},calendar:[week(19)]},null,at);
assert.equal(known.week,19);assert.equal(known.via,'学校周历');
assert.equal(T.clock({term,week:12,anchor:at-7*DAY,calendar:[week(18),week(20)]},null,at).week,0);
assert.equal(T.clock({term,firstDay,lastDay},null,T.date('2027-01-18')).week,0);
assert.equal(T.clock({term,firstDay,lastDay},null,T.date('2026-08-23')).week,0);
assert.equal(T.clock({firstDay},null,T.date('2026-08-28')).term.key,'2026-1');
assert.equal(T.clock({firstDay:'2027-03-01',term:'2026–2027学年第二学期'},null,T.date('2027-03-07')).week,1);
assert.equal(T.clock({firstDay:'2027-03-01',term:'2026–2027学年第二学期'},null,T.date('2027-03-08')).week,2);
assert.deepEqual(T.ranges([week(19),week(19),[53,'2026-12-01','2026-12-31'],[1,'foo','bar']]),[week(19)]);
console.log('PASS Shanghai Monday and year rollover, week 19/20, no default on missing date, school calendar priority, vacation and new term');
for(const x of ['1–12','第11至18周','1-20周（双）','双周','1-13,20-21','119','1 9'])assert(!T.occurs(x,19),x);
for(const x of ['1、9、19','单周','1～20周(单)','第19周','第1、19周','全周','每周','17 18 19','单1-19周','1-9(双)，11-19（单）'])assert(T.occurs(x,19),x);
assert(!T.occurs('',0));
console.log('PASS inclusive ranges, parity, individual weeks, full-width punctuation and non-consecutive lists');
const sample={cache:{schedule:{meta:{term},rows:[['流行病学','周二','实验楼','张老师 李老师','1–19',term]]},course:{rows:[
 ['流行病学','张老师','一班','','','','','c22.11',''],
 ['《流行病学》','付老师','自修','','','','','c22.12',''],
 ['选修课','','','','','','','c90.12','2025-2026学年第一学期']
]}},edu:{term,firstDay},p:{}};
const realNow=Date.now;
try{
 Date.now=()=>at;
 const ctx=T.context(sample),q=r=>ctx.info('work',r).group;
 assert.deepEqual(sample.cache.course.rows.map(x=>ctx.info('course',x).group),['current','unknown','other']);
 const task=['作业一','流行病学','未交','2027-01-08 19:00'];
 assert.equal(q(task),'unknown');assert.equal(q([...task,'c22.11']),'current');
 assert.equal(q([...task,'c22.12']),'unknown');
 assert.equal(q([...task,'c22.10']),'unknown');
 assert.equal(q(['旧作业','流行病学','未提交','剩余8270小时11分钟','c22.11']),'unknown');
 assert.equal(q(['笔记','流行病学','未提交','约 2027-12-09 09:44','c22.11']),'unknown');
 assert.equal(q(['报告','流行病学','未提交','2027-12-09 09:44','c22.11']),'other');
 sample.p.pins={term:'2026-1',items:{'id:c22.12':'other'}};
 assert.equal(T.context(sample).info('work',[...task,'c22.12']).group,'other');
 Date.now=()=>Date.parse('2027-03-01T00:00:00+08:00');
 assert.equal(T.context(sample).info('course',sample.cache.course.rows[1]).group,'unknown');
}finally{Date.now=realNow}
console.log('PASS two identically named classes, unrelated instructor, far-future estimated date, temporary classification and expiry');
