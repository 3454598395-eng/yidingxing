import XCTest
final class Grove35: XCTestCase {
    @MainActor func testLocalGrove() throws {
        continueAfterFailure=false
        let app=XCUIApplication()
        app.launch()
        let web=app.webViews.firstMatch
        XCTAssertTrue(web.waitForExistence(timeout:35))
        func item(_ title:String)->XCUIElement {
            web.descendants(matching:.any).matching(NSPredicate(format:"label BEGINSWITH %@",title)).firstMatch
        }
        func tap(_ title:String){
            let n=item(title)
            XCTAssertTrue(n.waitForExistence(timeout:9),title+" "+web.debugDescription.prefix(6500))
            n.tap()
        }
        func shot(_ title:String){
            Thread.sleep(forTimeInterval:0.46)
            let a=XCTAttachment(screenshot:XCUIScreen.main.screenshot())
            a.name=title;a.lifetime = .keepAlways;add(a)
        }
        if item("跳过开屏").waitForExistence(timeout:6){shot("opening35")}
        XCTAssertTrue(item("跳过开屏").waitForNonExistence(timeout:12))
        let open=web.buttons.matching(NSPredicate(format:"label BEGINSWITH %@","专注种树")).firstMatch
        XCTAssertTrue(open.waitForExistence(timeout:12),web.debugDescription)
        open.tap()
        tap("银杏");shot("choose35")
        tap("晨光，切换至落日"); shot("dusk36")
        tap("落日，切换至月夜"); shot("night36")
        if item("预览生长").exists {
            tap("预览生长")
            Thread.sleep(forTimeInterval:2.3)
            shot("leaf36")
            XCTAssertTrue(item("预览生长").waitForExistence(timeout:7))
        }
        tap("月夜，切换至晨光")
        tap("开始专注")
        XCTAssertTrue(item("收起去学习").waitForExistence(timeout:7))
        shot("live35")
        tap("净屏");shot("clean36")
        web.coordinate(withNormalizedOffset:CGVector(dx:0.54,dy:0.48)).tap()
        XCTAssertTrue(item("暂停").waitForExistence(timeout:5))
        tap("暂停")
        shot("paused35")
        tap("收起去学习")
        app.terminate();app.launch()
        XCTAssertTrue(web.waitForExistence(timeout:35))
        Thread.sleep(forTimeInterval:4.5)
        XCTAssertTrue(open.waitForExistence(timeout:12))
        open.tap()
        XCTAssertTrue(item("已暂停").waitForExistence(timeout:9),web.debugDescription)
        tap("继续");Thread.sleep(forTimeInterval:2.0)
        tap("提前结束");tap("确认提前结束")
        tap("我的杏林");shot("island35")
        tap("成就");shot("badges35")
        tap("种树")
        tap("再种一棵")
        tap("杏花")
        let field=item("自定分钟").exists ? item("自定分钟") : web.textFields.firstMatch
        XCTAssertTrue(field.waitForExistence(timeout:8),web.debugDescription)
        field.tap()
        field.typeText("1")
        if app.keyboards.count>0,let done=["Done","完成"].map({app.buttons[$0]}).first(where:{$0.exists}){
            done.tap()
        }
        tap("开始专注 · 1 分钟")
        XCTAssertTrue(item("收起去学习").waitForExistence(timeout:7))
        Thread.sleep(forTimeInterval:29)
        shot("young35")
        XCTAssertTrue(item("你的杏花长成了").waitForExistence(timeout:40),web.debugDescription)
        shot("grown35")
        tap("去看我的杏林")
        XCTAssertTrue(web.descendants(matching:.any).matching(NSPredicate(format:"label CONTAINS %@", "杏花 · 已入林")).firstMatch.waitForExistence(timeout:5),web.debugDescription)
        shot("first35")
        let island=item("杏林小岛")
        XCTAssertTrue(island.waitForExistence(timeout:3))
        island.coordinate(withNormalizedOffset:CGVector(dx:0.50,dy:0.49)).tap()
        shot("recall36")
        XCTAssertTrue(web.descendants(matching:.any).matching(NSPredicate(format:"label CONTAINS %@", "刷题 · 1 分钟")).firstMatch.waitForExistence(timeout:5))
        tap("成就")
        XCTAssertTrue(web.descendants(matching:.any).matching(NSPredicate(format:"label CONTAINS %@", "已获得 1 / 8")).firstMatch.waitForExistence(timeout:6),web.debugDescription)
        shot("earned35")
    }
}
