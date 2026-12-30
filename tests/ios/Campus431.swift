import XCTest

// Run only in a disposable simulator via campus431.sh. A test-only listener
// supplies synthetic textarea contents. All other actions use the on-screen UI.
final class Campus431: XCTestCase {
    @MainActor func testCourseAndExam() throws {
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launch()
        let web = app.webViews.firstMatch
        XCTAssertTrue(web.waitForExistence(timeout: 20))
        func button(_ text: String, prefix: Bool = false) -> XCUIElement {
            let predicate = NSPredicate(format: prefix ? "label BEGINSWITH %@" : "label == %@", text)
            return web.buttons.matching(predicate).firstMatch
        }
        // A tab can enter from the side. Query its current coordinates after
        // two stable samples before XCUITest turns the frame into a tap point.
        func openSegment(_ label: String){
            let node = web.switches.matching(NSPredicate(format:"label == %@",label)).firstMatch
            XCTAssertTrue(node.waitForExistence(timeout:6),web.debugDescription)
            var from = node.frame
            let until = Date().addingTimeInterval(5)
            var settled=0
            while Date() < until && settled < 2 {
                Thread.sleep(forTimeInterval:0.09)
                let frame = node.frame
                let inside = web.frame.contains(frame) && !frame.isEmpty
                if inside && node.isHittable && abs(from.midX-frame.midX)<0.5 && abs(from.midY-frame.midY)<0.5 { settled+=1 }
                else { settled=0 }
                from=frame
            }
            XCTAssertEqual(settled,2,"Segment not stable")
            node.tap()
            let selected = web.switches.matching(NSPredicate(format:"label == %@ AND value == '1'",label)).firstMatch
            XCTAssertTrue(selected.waitForExistence(timeout:5),web.debugDescription)
        }
        func tap(_ text: String, prefix: Bool = false) {
            let item = button(text, prefix: prefix)
            XCTAssertTrue(item.waitForExistence(timeout: 6), "Missing \(text)\n" + web.debugDescription.prefix(10000))
            item.tap()
        }
        func assertText(_ value: String) {
            let row = web.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@",value)).firstMatch
            XCTAssertTrue(row.waitForExistence(timeout: 6), "Missing \(value)\n" + web.debugDescription.prefix(10000))
        }
        func shot(_ name: String) {
            Thread.sleep(forTimeInterval: 0.35)
            let item = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
            item.name = name
            item.lifetime = .keepAlways
            add(item)
        }
        func paste(_ category: String) {
            tap("更多")
            tap("粘贴表格")
            tap(category)
            tap("预览结果")
            tap("确认保存到本机")
        }
        func scope(_ name: String) {
            tap(name, prefix: true)
        }

        XCTAssertTrue(button("刷题").waitForExistence(timeout: 16))
        XCTAssertTrue(button("做题森林",prefix:true).waitForExistence(timeout: 6))
        shot("welcome44")
        tap("做题森林", prefix:true)
        assertText("从第一道题开始")
        web.switches["周"].tap()
        XCTAssertEqual(web.switches["周"].value as? String, "1")
        web.switches["日"].tap()
        XCTAssertEqual(web.switches["日"].value as? String, "1")
        shot("meadow44")
        tap("关闭")
        tap("教务")
        XCTAssertTrue(button("登录教务").waitForExistence(timeout: 16))
        paste("考试安排")
        assertText("未考 1 门")
        assertText("已结束")
        let upcoming = button("药理学", prefix: true)
        let past = button("病理学", prefix: true)
        XCTAssertTrue(upcoming.exists && past.exists, web.debugDescription)
        XCTAssertLessThan(upcoming.frame.minY, past.frame.minY)
        XCTAssertTrue(past.label.contains("已结束"), past.label)
        shot("exams")
        tap("病理学", prefix: true)
        assertText("教室 206")
        tap("关闭")
        print("PASS iOS: future exam first, ended exam labelled and still opens details")

        tap("学习通")
        paste("我的课程")
        scope("未确定学期")
        assertText("钱老师")
        assertText("王老师")
        shot("undecided")
        tap("暂不加入")
        XCTAssertTrue(button("已移出", prefix: true).waitForExistence(timeout: 5))
        tap("加入本学期")
        scope("本学期")
        assertText("王老师")
        shot("current")
        tap("移出本学期")
        scope("已移出")
        assertText("钱老师")
        assertText("王老师")
        shot("removed")
        print("PASS iOS: defer, include, remove, and access both removed courses")

        app.terminate()
        app.launch()
        XCTAssertTrue(button("学习通").waitForExistence(timeout: 16))
        tap("学习通")
        // A selected segmented control can be exposed as a toggle.
        openSegment("课程")
        scope("已移出")
        assertText("钱老师")
        assertText("王老师")
        tap("加回本学期")
        scope("本学期")
        assertText("钱老师")
        XCTAssertTrue(button("移出本学期").exists)
        shot("restored")
        print("PASS iOS: classification survives a cold restart, restored course appears in current term")
        paste("课程作业")
        // Read the scope rather than the similarly labelled refresh button.
        let all = web.buttons.matching(NSPredicate(format: "label BEGINSWITH '全部' AND label ENDSWITH '2'")).firstMatch
        XCTAssertTrue(all.waitForExistence(timeout: 6),web.debugDescription)
        all.tap()
        openSegment("待办")
        assertText("整理课堂笔记")
        assertText("明天 18:30 截止")
        shot("task47")
        let mark = web.descendants(matching:.any).matching(NSPredicate(format:"label BEGINSWITH '仅在本机标为完成，整理课堂笔记'")).firstMatch
        XCTAssertTrue(mark.waitForExistence(timeout:6), web.debugDescription)
        mark.tap()
        XCTAssertTrue(button("撤销").waitForExistence(timeout:2))
        shot("undo47")
        tap("撤销")
        assertText("明天 18:30 截止")
        XCTAssertTrue(mark.waitForExistence(timeout:4))
        print("PASS iOS: task time, local mark and undo")

        tap("刷题")
        tap("试用示例题库", prefix:true)
        tap("开始练习", prefix:true)
        func choose(_ title:String){
            let node=web.descendants(matching:.any).matching(NSPredicate(format:"label CONTAINS %@",title)).firstMatch
            XCTAssertTrue(node.waitForExistence(timeout:8),web.debugDescription)
            node.tap()
        }
        tap("收藏")
        choose("胃")
        tap("提交答案", prefix:true)
        assertText("回答有误")
        tap("返回")
        tap("做题森林", prefix:true)
        tap("错题红枫", prefix:true)
        tap("入门示例 · 1 下列哪项属于人体循环系统？ 红枫",prefix:true)
        tap("再练这一题",prefix:true)
        choose("心脏")
        tap("提交答案", prefix:true)
        tap("查看结果",prefix:true)
        assertText("回到做题森林")
        shot("feedback45")
        tap("回到做题森林",prefix:true)
        assertText("已订正")
        shot("return45")
        tap("关闭")
        tap("继续练习",prefix:true)
        assertText("哪些是偶数")
        shot("resume45")
        print("PASS iOS: favorite, incorrect answer, retry from red maple, correction, return to same tree and resume question 2")
        tap("返回")
        tap("整卷自测",prefix:true)
        tap("开始自测",prefix:true)
        // WKWebView presents aria-pressed as an accessibility switch.
        func marker(_ label:String, value:String) -> XCUIElement {
            let item = web.switches.matching(NSPredicate(format: "label == %@",label)).firstMatch
            XCTAssertTrue(item.waitForExistence(timeout:6), web.debugDescription)
            XCTAssertEqual(item.value as? String, value)
            return item
        }
        marker("标为待复查",value:"0").tap()
        _ = marker("移除复查标记",value:"1")
        tap("下一题",prefix:true)
        tap("交卷")
        assertText("待复查 1 题")
        shot("check46")
        tap("保存进度，回到首页")
        tap("2 组练习",prefix:true)
        assertText("顺序练习")
        shot("drafts46")
        tap("回到标记题",prefix:true)
        _ = marker("移除复查标记",value:"1")
        assertText("下列哪项属于人体循环系统")
        shot("flag46")
        print("PASS iOS: marked-only paper, preflight, two drafts, return to flagged question")

    }
}
