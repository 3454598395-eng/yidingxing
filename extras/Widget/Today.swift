import SwiftUI
import WidgetKit

struct PlanEntry:TimelineEntry {
    let date:Date
    let done:Int
    let goal:Int
    let due:Int
    let exam:String
    let active:Bool
}
struct Provider:TimelineProvider {
    func placeholder(in context:Context)->PlanEntry {PlanEntry(date:Date(),done:12,goal:30,due:5,exam:"今日学习",active:true)}
    func getSnapshot(in context:Context,completion:@escaping (PlanEntry)->Void) {completion(context.isPreview ? placeholder(in:context):read())}
    func getTimeline(in context:Context,completion:@escaping(Timeline<PlanEntry>)->Void) {
        let next=Calendar.current.startOfDay(for:Calendar.current.date(byAdding:.day,value:1,to:Date()) ?? Date())
        completion(Timeline(entries:[read()],policy:.after(next)))
    }
    func read()->PlanEntry {
        let data=UserDefaults(suiteName:"group.app.weber.ydx.preview")?.dictionary(forKey:"summary") ?? [:]
        let f=DateFormatter();f.locale=Locale(identifier:"en_US_POSIX");f.dateFormat="yyyy-MM-dd"
        let today=Date(),fresh=f.string(from:today)==data["day"] as? String
        var title="今日学习"
        if let date=f.date(from:data["date"] as? String ?? ""),let days=Calendar.current.dateComponents([.day],from:Calendar.current.startOfDay(for:today),to:date).day,days>=0 {
            title=days==0 ? "今天考试":"距考试 \(days) 天"
        }
        return PlanEntry(date:today,done:fresh ? data["done"] as? Int ?? 0:0,goal:data["goal"] as? Int ?? 0,due:fresh ? data["due"] as? Int ?? 0:-1,exam:title,active:!data.isEmpty)
    }
}
struct StudyCard:View {
    let e:PlanEntry
    var body:some View {
        VStack(alignment:.leading,spacing:8){
            Label(e.exam,systemImage:"book.fill").font(.caption).foregroundStyle(.blue)
            if e.active {
                HStack(alignment:.firstTextBaseline,spacing:4){
                    Text("\(e.done)").font(.system(size:40,weight:.semibold,design:.rounded))
                    Text("/ \(e.goal) 题").font(.subheadline).foregroundStyle(.secondary)
                }.minimumScaleFactor(0.7)
                ProgressView(value:Double(min(e.done,e.goal)),total:Double(max(1,e.goal)))
                Text(e.due<0 ? "打开医定行刷新":"待复习 \(e.due) 题").font(.caption).foregroundStyle(.secondary)
            }else{Text("医定行").font(.title.bold());Text("在设置中开启进度共享").font(.caption)}
        }.frame(maxWidth:.infinity,alignment:.leading).containerBackground(for:.widget){
            LinearGradient(colors:[Color(.systemBackground),Color.blue.opacity(0.13)],startPoint:.topLeading,endPoint:.bottomTrailing)
        }
    }
}
import ActivityKit

@main struct StudyWidgets: WidgetBundle {
    var body: some Widget { Today(); LakeWidget() }
}
struct LakeWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: FocusRecord.self) { ctx in
            HStack {
                Label("杏林 · 专注",systemImage:"leaf.fill").foregroundStyle(.mint)
                Spacer()
                Text(timerInterval: ctx.attributes.since...ctx.state.end, countsDown:true)
                    .font(.title2.monospacedDigit()).frame(width:115)
            }.padding(20)
        } dynamicIsland: { ctx in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) { Label("专注",systemImage:"leaf.fill").foregroundStyle(.mint) }
                DynamicIslandExpandedRegion(.trailing) {
                    Text(timerInterval: ctx.attributes.since...ctx.state.end, countsDown:true).monospacedDigit().frame(width:96)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    ProgressView(timerInterval:ctx.attributes.since...ctx.state.end, countsDown:false).tint(.mint)
                }
            } compactLeading: {
                Image(systemName:"leaf.fill").foregroundStyle(.mint)
            } compactTrailing: {
                Text(timerInterval:ctx.attributes.since...ctx.state.end, countsDown:true).monospacedDigit().frame(width:60)
            } minimal: {
                Image(systemName:"leaf.fill").foregroundStyle(.mint)
            }
        }
    }
}
struct Today:Widget{
    var body:some WidgetConfiguration{
        StaticConfiguration(kind:"YiDingToday",provider:Provider()){StudyCard(e:$0)}
            .configurationDisplayName("医定行 · 今日").description("查看今日进度、待复习和考试日期").supportedFamilies([.systemSmall,.systemMedium])
    }
}
