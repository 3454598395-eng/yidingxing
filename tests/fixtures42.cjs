// Synthetic, non-personal fixtures only. Test runners replace transport before navigation.
const table=(...rows)=>'<table>'+rows.map(a=>'<tr>'+a.map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')+'</table>';
const home='学生主页 您好，示例同学！第 12 教学周 <a href="/eams/teach/grade/course/person.action">我的成绩</a>';
const course='<pre>'+JSON.stringify({success:true,uid:505,channelList:[{cataid:100000002,content:{clazz:{data:[{name:'一班',id:38}]},cpi:51,enc:'fixture-only',pEnc:'fixture-proof',course:{data:[{name:'病理学',id:10,teacherfactor:'示例教师'},{name:'药理学',id:11,job:0,publishJobNum:7}]}}}]})+'</pre>';
const pages={home,grade:home,
schedule:'<input name="ids" value="32"><input name="semester.id" value="110">',
exam:'<p>已选择学期</p><input id="semesterCalendar_target" value="110">',
room:'<main>空教室</main>',course,
work:'<ul class="nav"><li data-course-name="病理学"><p>合成作业</p><span class="status">未提交</span><div class="time">剩余 2 小时</div></li><li><p>待批任务</p><span>待批阅</span></li></ul>',
cxexam:'<p>正在加载</p>',cxtable:table(['序号','考试','时间','班级','状态','操作']).replace('<table>','<table class="dataTable">').replace('</table>','<tr class="dataTr"><td>1</td><td>随堂测验</td><td>2031-05-01 09:00</td><td></td><td>未开始</td><td></td></tr></table>'),
progress:'<div>学习统计</div>'};
const payload={
  '/eams/teach/grade/course/person.action':'<a href="person!historyCourseGrade.action">历史成绩</a>',
  '/eams/teach/grade/course/person!historyCourseGrade.action':table(['课程名称','成绩','总评成绩','学分','学期'],['药理学','40','92','3','秋季']),
  '/eams/courseTableForStd!courseTable.action':'2026-2027学年 1 学期'+table(['序号','课程名称','任课教师','学分','性质','类别','校区','周次','方式','甲','乙','时间','地点'],['1','[110]病理学','示例教师','4','必修','','','1-16周','','','','星期二[3-4]','实验楼 205'])+table(['实验课程','实验项目','实验地点','周次','星期','节次'],['生理学','示例实验','实验楼','2-12周','三','5-6']),
  '/eams/stdExamTable!examTable.action':table(['考试批次','课程名称','考试日期','考试安排','考试地点','考场座位号','考试情况'],['期末','合成考试','2030-05-06','09:00–11:00','公教楼 203','18','正常']),
  '/api/idleclassroom/campus':{code:200,data:['开元校区','西苑校区']},
  '/api/idleclassroom/building/开元校区':{code:0,data:['文科楼','公教楼']},
  '/api/idleclassroom/week/开元校区':[{weekOfSemester:12,startDay:'2020-01-01',endDay:'2035-01-01'}],
  '/api/idleclassroom/detail':{code:200,data:{pages:1,records:[{classroom:'公教 103',building:'公教楼',seat:96}]}},
  '/stat2/study-data/job':{status:true,data:{job:3,publishJobNum:5}}
};
module.exports={pages,payload};
if(require.main===module)process.stdout.write(JSON.stringify(module.exports));

