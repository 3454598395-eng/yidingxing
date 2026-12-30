import AppKit
import WebKit
import UniformTypeIdentifiers

private final class NoRedirect: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest, completionHandler: @escaping (URLRequest?) -> Void) { completionHandler(nil) }
}

@main
@MainActor
final class App: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, WKScriptMessageHandlerWithReply {
    static func main() {
        let application = NSApplication.shared
        let delegate = App()
        application.delegate = delegate
        withExtendedLifetime(delegate) { application.run() }
    }
    private var window:NSWindow!
    private var web:WKWebView!
    private let stream = ArchiveStream()
    private let home=Bundle.main.url(forResource:"index",withExtension:"html")!
    private let test=CommandLine.arguments.contains("--smoke")
    private var requests=[String:URLSessionDataTask]()
    private lazy var network:URLSession = {
        let config=URLSessionConfiguration.ephemeral
        config.httpCookieStorage=nil
        config.httpShouldSetCookies=false
        config.urlCredentialStorage=nil
        config.urlCache=nil
        config.timeoutIntervalForResource=120
        return URLSession(configuration:config,delegate:NoRedirect(),delegateQueue:nil)
    }()
    private var printer:WKWebView?
    func applicationDidFinishLaunching(_ note:Notification) {
        let app=NSApplication.shared
        app.setActivationPolicy(test ? .accessory : .regular)
        let bar=NSMenu()
        func submenu(_ title:String)->NSMenu {
            let item=NSMenuItem(title:title,action:nil,keyEquivalent:"")
            let m=NSMenu(title:title)
            item.submenu=m;bar.addItem(item)
            return m
        }
        let main=submenu("医定行")
        main.addItem(withTitle:"关于医定行",action:#selector(NSApplication.orderFrontStandardAboutPanel(_:)),keyEquivalent:"")
        main.addItem(withTitle:"隐藏医定行",action:#selector(NSApplication.hide(_:)),keyEquivalent:"h")
        main.addItem(withTitle:"退出医定行",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        let edit=submenu("编辑")
        for (t,a,k) in [("撤销","undo:","z"),("剪切","cut:","x"),("复制","copy:","c"),("粘贴","paste:","v"),("全选","selectAll:","a")] {
            edit.addItem(withTitle:t,action:Selector(a),keyEquivalent:k)
        }
        let study=submenu("学习")
        for (t,s,k) in [("智能查找","find","k"),("继续练习","resume","1"),("错题复习","review","2"),("记忆卡","cards","3"),("学习空间","space","4"),("导入题库","import","o")] {
            let it=study.addItem(withTitle:t,action:#selector(action(_:)),keyEquivalent:k)
            it.representedObject=s;it.target=self
        }
        let win=submenu("窗口")
        win.addItem(withTitle:"最小化",action:#selector(NSWindow.performMiniaturize(_:)),keyEquivalent:"m")
        win.addItem(withTitle:"关闭",action:#selector(NSWindow.performClose(_:)),keyEquivalent:"w")
        app.windowsMenu=win;app.mainMenu=bar
        let config=WKWebViewConfiguration()
        config.preferences.javaScriptCanOpenWindowsAutomatically=false
        if test { config.websiteDataStore = .nonPersistent() }
        for name in ["ydxDocument","ydxBackup","ydxAppearance","ydxCampus41"] {config.userContentController.add(self,name:name)}
        for name in ["ydxService","ydxArchive","ydxVault","ydxLocalText"] {
            config.userContentController.addScriptMessageHandler(self,contentWorld:.page,name:name)
        }
        web=WKWebView(frame:NSRect(x:0,y:0,width:1100,height:760),configuration:config)
        web.uiDelegate=self;web.navigationDelegate=self
        window=NSWindow(contentRect:web.frame,styleMask:[.titled,.resizable,.closable,.miniaturizable,.unifiedTitleAndToolbar],backing:.buffered,defer:false)
        window.title="医定行"
        window.minSize=NSSize(width:415,height:530)
        window.contentView=web
        window.isReleasedWhenClosed=false
        window.center()
        if !test {
            window.setFrameAutosaveName("StudyWindow")
            window.makeKeyAndOrderFront(nil)
            app.activate(ignoringOtherApps:true)
        } else {
            DispatchQueue.main.asyncAfter(deadline:.now()+40){fputs("TIMEOUT\n",stderr);exit(3)}
        }
        web.loadFileURL(home,allowingReadAccessTo:home)
    }
    @objc func action(_ sender:NSMenuItem){
        guard let name=sender.representedObject as? String else{return}
        web.evaluateJavaScript("Space.shortcut('\(name)')",completionHandler:nil)
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool{true}
    func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void){
        if webView === printer { decisionHandler(action.request.url?.scheme=="about" ? .allow : .cancel); return }
        decisionHandler(action.targetFrame?.isMainFrame==true && action.request.url?.standardizedFileURL==home.standardizedFileURL ? .allow:.cancel)
    }
    func webView(_ webView:WKWebView,didFinish navigation:WKNavigation!){
        if webView === printer {
            let op=webView.printOperation(with:NSPrintInfo.shared)
            op.runModal(for:window,delegate:nil,didRun:nil,contextInfo:nil)
            return
        }
        guard test else{return}
        let code="""
        // Opening the database precedes the restore transaction and Grove35.boot().
        // Exercise the first usable home screen, including the current mascot.
        const loaded=()=>db&&document.querySelector('main .dream-home .xh-badge');
        for(let n=0;n<160&&!loaded();n++)await new Promise(r=>setTimeout(r,70));
        if(!loaded())throw new Error('home did not hydrate');
        if(!loaded().getAttribute('aria-label').includes('小梦'))throw new Error('mascot');
        Opening.close();
        if(page!=='首页'||Space.tabs().join('|')!=='首页|教务|学习通|题库|资料|复习|我的')throw Error('dock');
        document.querySelector('main .f44-home').click();
        if(!$('forest44')||!document.querySelector('.f44-scene.empty'))throw Error('forest empty');
        dismiss();
        const restorePick=Scenes30.pick;Scenes30.pick=()=>'door';
        Opening.play(true,true);
        for(let t=0;t<=3150;t+=1000/120)Opening.drawAt(t);
        if(!document.querySelector('#opening [data-joint=footL]')||$('opening').innerHTML.includes('NaN'))throw Error('door');
        Opening.close();Scenes30.pick=restorePick;
        Grove35.open(1);Grove35.choose(2);Grove35.begin();
        state.sprout35.from-=60050;Grove35.tick();Grove35.tick();
        Grove35.switchTo(1);
        if(state.grove35.length!==1||state.grove35[0].kind!==2||!document.querySelector('.g-print48')||!$('g35Scene').toDataURL().startsWith('data:image'))throw Error('grove');
        Grove35.switchTo(2);dismiss();demo();start();pick("A");submit();
        if(!session.res[0].ok) throw new Error('grade');
        toggleStar();jump(1);pick('A');render("首页");
        document.querySelector('main .f44-home').click();
        const forest=$('forest44').view44.s;
        if(forest.counts.join(' ')!=='1 0 0 1')throw Error('forest grade '+forest.counts);
        Forest44.locate(0,0);
        if(!document.querySelector('.f44-row.selected'))throw Error('forest detail');
        dismiss();
        start('防背答案',0,[Q[0]]);pick('B');render("首页");
        if (Sessions31.size()!==2) throw new Error('parallel drafts');
        Sessions31.select(b.paused31[0].token);
        if (idx!==1||session.res[idx].v!=='A'||session.res[idx].done||state.log.length!==1)throw Error('resume unsent');
        render('学习');Find.open('限时二十分钟');if(Find.parse('限时二十分钟').minutes!==20) throw new Error('command');
        dismiss();Space.sample();if(!document.querySelector('.v-source'))throw new Error("case");
        render("学习");Deck.open();Vault.open();Report.open();Together.open();
        const data=YdxBackup.parse(backupText());if(data.banks.length!==2)throw new Error('backup');
        dismiss();
        const input=Migrate30.encode(await Migrate30.collect(true));
        const packed=await Archive30.write(input,'full','isolated-test');
        const restored=await Migrate30.decode(await Archive30.read(packed.archive,'isolated-test'));
        if(restored.study.grove35[0].ms!==60000||restored.study.banks.length!==2||restored.study.log.length!==1||restored.study.banks[0].paused31?.[0].res[0].v!=='B')throw Error('archive round trip');
        const c=document.createElement('canvas');c.width=1000;c.height=260;
        const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
        g.fillStyle='#000';g.font='bold 84px Helvetica';g.fillText("Review 2048",95,165);
        for (const type of ['image/jpeg','image/png']) {
          const text=await Reading30.localOCR().postMessage(c.toDataURL(type,.93).split(',')[1]);
          if(!text.includes('2048'))throw Error('Vision OCR could not read synthetic test number '+type);
        }
        dismiss();render('首页');
        const grades=state.log.length;
        Modes34.setup(true);
        $('play34').requestSubmit();
        if(session.mode!=='整卷自测'||session.end||session.rows.length!==4)throw Error("self-test");
        pick('A');document.querySelector('main .flag46').click();
        jump(1);render('首页');Practice30.options();
        const current46=$('continue46').querySelector('.active46 .primary');
        if(!current46||!$('continue46').querySelector('[data-go=firstFlag]'))throw Error("missing saved flags");
        current46.click();
        if(idx!==1||session.res[0].v!=='A'||state.log.length!==grades||document.querySelector('.q-feedback'))throw Error("early feedback");
        handIn();
        if(!session.res[0].review40||!document.querySelector('.m34-submit .flagged46'))throw Error("missing review reminder");
        document.querySelector('.flagged46').click();
        if($('review32').querySelectorAll('.cards button').length!==1)throw Error("flag filter");
        $('review32').querySelector('.cards button').click();
        if(idx!==0||session.res[0].v!=='A')throw Error("flagged cursor");
        handIn();Modes34.deliver();
        if(page!=='结果'||!$('paper34')||state.log.length!==grades+1||state.papers40[0].items.length!==4||state.papers40[0].items.filter(x=>x.status==='未答').length!==3)throw Error("self-test grade and blank accounting");
        render('导入');$('raw').value='1. Sample question?\\nA. 1 B. 2\\n答案：A';
        await preview();
        Modes34.imported(pending.title);
        const name=$('bankName34');
        name.value='命名实测';$('name34').requestSubmit();
        for(let n=0;n<80&&name.isConnected;n++)await new Promise(r=>setTimeout(r,25));
        if(b.name!=='命名实测'||name.isConnected)throw Error("rename");
        return 'PASS WKWebView draft selector, flagged hand-in review, dock, question forest, door poses, grove, focus archive, saved bank name, self-test resumption, single final grading, IndexedDB, two practice sets, grade, command, split case, deck, knowledge, report, team, encrypted archive round trip, and Vision OCR 2048. '+data.log.length;
        """
        webView.callAsyncJavaScript(code,arguments:[:],in:nil,in:.page){ result in
            switch result {
            case .success(let s):print(s);exit(0)
            case .failure(let err):print("FAIL",err as NSError);exit(2)
            }
        }
    }
    func webView(_ webView:WKWebView,runOpenPanelWith parameters:WKOpenPanelParameters,initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping([URL]?)->Void){
        let panel=NSOpenPanel()
        panel.allowsMultipleSelection=parameters.allowsMultipleSelection
        panel.canChooseDirectories=false
        panel.beginSheetModal(for:window){r in completionHandler(r == .OK ? panel.urls:nil)}
    }
    func webView(_ webView:WKWebView,runJavaScriptConfirmPanelWithMessage message:String,initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping(Bool)->Void){
        let a=NSAlert();a.messageText="医定行";a.informativeText=message;a.addButton(withTitle:"确认");a.addButton(withTitle:"取消")
        a.beginSheetModal(for:window){r in completionHandler(r == .alertFirstButtonReturn)}
    }
    func webView(_ webView:WKWebView,runJavaScriptAlertPanelWithMessage message:String,initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping()->Void){
        let a=NSAlert();a.messageText="医定行";a.informativeText=message
        a.beginSheetModal(for:window){_ in completionHandler()}
    }
    func userContentController(_ controller:WKUserContentController,didReceive msg:WKScriptMessage) {
        guard msg.frameInfo.isMainFrame,msg.webView === web,web.url?.standardizedFileURL==home.standardizedFileURL else{return}
        if msg.name=="ydxCampus41" {Portal41.show(msg.body,web);return}
        if msg.name=="ydxAppearance",let options=msg.body as? [String:Any]{
            window.appearance=options["auto"] as? Bool == true ? nil : NSAppearance(named:options["tone"] as? String=="dark" ? .darkAqua : .aqua)
            return
        }
        let name:String,data:Data
        if msg.name=="ydxBackup",let text=msg.body as? String,text.first=="{"{
            name="医定行备份.json";data=Data(text.utf8)
        }else if let args=msg.body as? [String:String]{
            if let h=args["print"] {
                let cfg=WKWebViewConfiguration();cfg.defaultWebpagePreferences.allowsContentJavaScript=false
                printer=WKWebView(frame:NSRect(x:0,y:0,width:734,height:960),configuration:cfg)
                printer?.navigationDelegate=self
                printer?.loadHTMLString("<meta charset=utf-8><meta http-equiv='Content-Security-Policy' content=\"default-src 'none'; img-src data:; style-src 'unsafe-inline'\"><style>body{font:16px -apple-system;line-height:1.6}img{max-width:100%}p{white-space:pre-wrap}</style>"+h,baseURL:nil)
                return
            }
            guard let n=args["name"],!n.contains("/"),[".json",".tsv",".docx"].contains(where:{n.hasSuffix($0)}),let s=args["encoded"],let d=Data(base64Encoded:s) else{return}
            name=n;data=d
        }else{return}
        let p=NSSavePanel();p.nameFieldStringValue=name
        p.beginSheetModal(for:window){r in
            if r == .OK,let u=p.url {do{try data.write(to:u,options:.atomic)}catch{NSAlert(error:error).runModal()}}
        }
    }
    func userContentController(_ controller:WKUserContentController,didReceive msg:WKScriptMessage,replyHandler reply:@escaping(Any?,String?)->Void){
        guard msg.frameInfo.isMainFrame,msg.webView === web,web.url?.standardizedFileURL==home.standardizedFileURL else{return reply(nil,"无效页面")}
        if msg.name=="ydxLocalText"{return LocalText.read(msg.body,reply:reply)}
        if msg.name=="ydxVault" {
            guard let v=msg.body as? [String:String], let answer=Vault.perform(v) else{return reply(nil,"钥匙串未授权")}
            return reply(answer,nil)
        }
        if msg.name=="ydxArchive" {
            do {
                if let url=try stream.receive(msg.body){
                    let panel=NSSavePanel()
                    panel.nameFieldStringValue=url.lastPathComponent
                    panel.canCreateDirectories=true
                    panel.beginSheetModal(for:window){ result in
                        guard result == .OK, let dest=panel.url else{
                            try? FileManager.default.removeItem(at:url.deletingLastPathComponent());return
                        }
                        DispatchQueue.global(qos:.userInitiated).async {
                            let fm=FileManager.default
                            defer {try? fm.removeItem(at:url.deletingLastPathComponent())}
                            do {
                                if fm.fileExists(atPath:dest.path){
                                    let folder=try fm.url(for:.itemReplacementDirectory,in:.userDomainMask,appropriateFor:dest,create:true)
                                    defer {try? fm.removeItem(at:folder)}
                                    let temp=folder.appendingPathComponent(url.lastPathComponent)
                                    try fm.copyItem(at:url,to:temp)
                                    _ = try fm.replaceItemAt(dest,withItemAt:temp)
                                }else{try fm.copyItem(at:url,to:dest)}
                            }catch{DispatchQueue.main.async {NSAlert(error:error).runModal()}}
                        }
                    }
                }
                return reply("ok",nil)
            } catch {stream.cancel();return reply(nil,"导出未完成，请检查设备空间")}
        }
        guard msg.name=="ydxService",let v=msg.body as? [String:Any],let id=v["id"] as? String else{return reply(nil,"无效请求")}
        if v["cancel"] as? Bool==true{requests[id]?.cancel();return reply(true,nil)}
        guard let s=v["url"] as? String,let u=URL(string:s),u.scheme=="https",u.host != nil,u.user==nil,u.password==nil,
              let m=v["method"] as? String,let a=v["authorization"] as? String,
              (m=="POST" && a.hasPrefix("Bearer ")) || (m=="GET" && (s=="https://api.deepseek.com/models" || s=="https://api.deepseek.com/user/balance") && (v["data"] as? String)=="" && a.hasPrefix("Bearer ")) || (["GET","PUT"].contains(m) && a.hasPrefix("Basic ") && u.pathExtension=="json"),
              let body=v["data"] as? String,body.utf8.count<=134217728 else{return reply(nil,"无效请求")}
        var req=URLRequest(url:u);req.httpMethod=m;req.setValue(a,forHTTPHeaderField:"Authorization")
        if m != "GET"{req.httpBody=Data(body.utf8);req.setValue("application/json",forHTTPHeaderField:"Content-Type")}
        let task=network.dataTask(with:req){data,response,err in
            DispatchQueue.main.async{
                self.requests[id]=nil
                guard err==nil,let r=response as? HTTPURLResponse,let d=data,d.count<=134217728 else{return reply(nil,"网络请求未完成")}
                reply(["status":r.statusCode,"text":String(decoding:d,as:UTF8.self)],nil)
            }
        }
        requests[id]=task;task.resume()
    }
}
