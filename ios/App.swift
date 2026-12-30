import SwiftUI
import WebKit
import UniformTypeIdentifiers
import Security
import AVFoundation
import UserNotifications
#if YDX_EXTRAS
import ActivityKit
#endif
#if YDX_EXTRAS
import WidgetKit
#endif

@MainActor
final class QuickActions: NSObject, UIApplicationDelegate {
    static weak var view: WKWebView?
    static var pending: String?
    static func choose(_ item: UIApplicationShortcutItem) {
        if ["find","resume","cards","review"].contains(item.type) {
            pending=item.type
            flush()
        }
    }
    static func flush() {
        guard let value=pending, let web=view, !web.isLoading else { return }
        pending=nil
        web.evaluateJavaScript("Space.shortcut('\(value)')", completionHandler:nil)
    }
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        application.shortcutItems = [
            ("find","智能查找","magnifyingglass"),("resume","继续练习","play"),
            ("cards","记忆卡","rectangle.stack"),("review","错题复习","arrow.counterclockwise")
        ].map { UIApplicationShortcutItem(type:$0.0,localizedTitle:$0.1,localizedSubtitle:nil,icon:UIApplicationShortcutIcon(systemImageName:$0.2)) }
        return true
    }
    func application(_ application: UIApplication, configurationForConnecting session: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        if let item=options.shortcutItem { Self.choose(item) }
        let config=UISceneConfiguration(name:nil,sessionRole:session.role)
        config.delegateClass=QuickScene.self
        return config
    }
}
final class QuickScene: NSObject, UIWindowSceneDelegate {
    func windowScene(_ windowScene: UIWindowScene, performActionFor item: UIApplicationShortcutItem, completionHandler: @escaping (Bool) -> Void) {
        QuickActions.choose(item)
        completionHandler(true)
    }
}
struct GardenEdges: Equatable {
    let top: Int
    let bottom: Int
    let night: Bool
    init?(_ message: [String:Any]) {
        guard let a=message["top"] as? Int,let b=message["bottom"] as? Int,
              (0...0xffffff).contains(a),(0...0xffffff).contains(b),let dark=message["night"] as? Bool else {return nil}
        top=a;bottom=b;night=dark
    }
    func color(_ rgb: Int) -> Color {
        Color(red:Double(rgb>>16)/255,green:Double((rgb>>8)&255)/255,blue:Double(rgb&255)/255)
    }
}
@main struct QuizApp: App {
    @UIApplicationDelegateAdaptor(QuickActions.self) private var shortcuts
    @State private var tone = "mist"
    @State private var followSystem = false
    @State private var garden: GardenEdges?
    private var barStyle: ColorScheme? {
        if let garden { return garden.night ? .dark : .light }
        return followSystem ? nil : (tone == "dark" ? .dark : .light)
    }
    private var surface: Color {
        switch tone {
        case "dark": return Color(red:16/255,green:19/255,blue:23/255)
        case "paper": return Color(red:247/255,green:243/255,blue:235/255)
        default: return Color(red:244/255,green:246/255,blue:249/255)
        }
    }
    var body: some Scene {
        WindowGroup {
            // Only the background extends beneath the status bar and home indicator.
            Browser { value, auto, edges in
                garden = edges
                tone = value
                followSystem = auto
            }
            .background {
                if let garden {
                    LinearGradient(stops:[
                        .init(color:garden.color(garden.top), location:0.25),
                        .init(color:garden.color(garden.bottom), location:0.75)
                    ],startPoint:.top,endPoint:.bottom).ignoresSafeArea()
                } else {
                    surface.ignoresSafeArea()
                }
            }
            .preferredColorScheme(barStyle)
        }
    }
}

struct Browser: UIViewRepresentable {
    var applyAppearance: (String,Bool,GardenEdges?) -> Void
    func makeCoordinator() -> Handler {
        let h = Handler()
        h.applyAppearance = applyAppearance
        return h
    }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.preferences.javaScriptCanOpenWindowsAutomatically = false
        config.userContentController.add(context.coordinator, name: "ydxBackup")
        config.userContentController.addScriptMessageHandler(context.coordinator, contentWorld: .page, name: "ydxService")
        for name in ["ydxFocus","ydxFeel","ydxSpeech","ydxDocument","ydxCamera","ydxAppearance","ydxCampus41"] {
            config.userContentController.add(context.coordinator, name:name)
        }
        for name in ["ydxVault","ydxArchive","ydxLocalText"] {
            config.userContentController.addScriptMessageHandler(context.coordinator, contentWorld:.page, name:name)
        }
        #if YDX_EXTRAS
        config.userContentController.addScriptMessageHandler(context.coordinator, contentWorld:.page, name:"ydxCloud")
        #endif
        let web = WKWebView(frame: .zero, configuration: config)
        web.uiDelegate = context.coordinator
        web.navigationDelegate = context.coordinator
        web.allowsLinkPreview = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        let page = context.coordinator.home
        web.loadFileURL(page, allowingReadAccessTo: page)
        return web
    }

    func updateUIView(_ web: WKWebView, context: Context) {}

    static func dismantleUIView(_ web: WKWebView, coordinator: Handler) {
        web.configuration.userContentController.removeScriptMessageHandler(forName: "ydxBackup")
        web.configuration.userContentController.removeScriptMessageHandler(forName: "ydxService", contentWorld: .page)
        for name in ["ydxFocus","ydxFeel","ydxSpeech","ydxDocument","ydxCamera","ydxAppearance","ydxCampus41"] {
            web.configuration.userContentController.removeScriptMessageHandler(forName:name)
        }
        for name in ["ydxVault","ydxArchive","ydxLocalText","ydxCloud"] {
            web.configuration.userContentController.removeScriptMessageHandler(forName:name,contentWorld:.page)
        }
        coordinator.cancelRequests()
        coordinator.finish(nil)
    }

    @MainActor
    final class Handler: NSObject, WKUIDelegate, WKNavigationDelegate, WKScriptMessageHandler,
                         UIDocumentPickerDelegate, UIAdaptivePresentationControllerDelegate, WKScriptMessageHandlerWithReply {
        var applyAppearance: ((String,Bool,GardenEdges?)->Void)?
        let home = Bundle.main.url(forResource: "index", withExtension: "html")!
        private var selected: (([URL]?) -> Void)?
        private var temporaryFolder: URL?
        private let stream = ArchiveStream()
        private weak var cameraWeb: WKWebView?
        private let speech = AVSpeechSynthesizer()
        private var printController: UIPrintInteractionController?
        private var requests = [String: URLSessionDataTask]()
        private lazy var service: URLSession = {
            let config = URLSessionConfiguration.ephemeral
            config.httpShouldSetCookies = false
            config.httpCookieStorage = nil
            config.urlCache = nil
            config.urlCredentialStorage = nil
            config.timeoutIntervalForResource = 120
            return URLSession(configuration: config, delegate: NoRedirect(), delegateQueue: nil)
        }()
        func cancelRequests() {
            stream.cancel()
            service.invalidateAndCancel()
            requests.removeAll()
        }

        func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage,
                                   replyHandler: @escaping (Any?, String?) -> Void) {
            guard message.frameInfo.isMainFrame,message.webView?.url?.standardizedFileURL == home.standardizedFileURL else {replyHandler(nil,"无效页面");return}
            if message.name == "ydxLocalText" {return LocalText.read(message.body,reply:replyHandler)}
            if message.name == "ydxArchive" {
                guard let web = message.webView, let root = presenter(web), selected == nil, temporaryFolder == nil else { return replyHandler(nil,"请先关闭已打开的系统面板") }
                do {
                    if let url = try stream.receive(message.body) {
                        temporaryFolder = url.deletingLastPathComponent()
                        showPicker(UIDocumentPickerViewController(forExporting:[url],asCopy:true),in:root)
                    }
                    return replyHandler("ok",nil)
                } catch { stream.cancel();return replyHandler(nil,"导出未完成，请检查存储空间后重试") }
            }
            if message.name == "ydxVault" {
                guard let input=message.body as? [String:String],let result=Vault.perform(input) else { replyHandler(nil,"保存失败");return }
                replyHandler(result,nil);return
            }
            #if YDX_EXTRAS
            if message.name == "ydxCloud" { handleCloud(message.body,replyHandler);return }
            #endif
            guard message.name == "ydxService", message.frameInfo.isMainFrame,
                  message.webView?.url?.standardizedFileURL == home.standardizedFileURL,
                  let values = message.body as? [String: Any],
                  let id = values["id"] as? String, !id.isEmpty, id.count < 100 else {
                replyHandler(nil, "无效请求"); return
            }
            if values["cancel"] as? Bool == true {
                requests.removeValue(forKey: id)?.cancel()
                replyHandler(true, nil); return
            }
            guard requests.count < 6, requests[id] == nil,
                  let raw = values["url"] as? String, let url = URL(string: raw),
                  url.scheme == "https", url.host != nil, url.user == nil, url.password == nil, url.fragment == nil,
                  let method = values["method"] as? String,
                  let auth = values["authorization"] as? String, auth.rangeOfCharacter(from: .newlines) == nil,
                  let body = values["data"] as? String, body.utf8.count <= 128 * 1024 * 1024,
                  (method == "POST" && auth.hasPrefix("Bearer ") && body.hasPrefix("{")) ||
                  (method == "GET" && (raw == "https://api.deepseek.com/models" || raw == "https://api.deepseek.com/user/balance") && body.isEmpty && auth.hasPrefix("Bearer ")) ||
                  (["PUT","GET"].contains(method) && auth.hasPrefix("Basic ") && url.pathExtension == "json" &&
                   url.query == nil && (method == "GET" ? body.isEmpty : body.hasPrefix("{"))) else {
                replyHandler(nil, "请核对服务地址及请求格式"); return
            }
            var req = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 120)
            req.httpMethod = method
            req.setValue(auth, forHTTPHeaderField: "Authorization")
            if method != "GET" {
                req.httpBody = Data(body.utf8)
                req.setValue("application/json", forHTTPHeaderField: "Content-Type")
            }
            let task = service.dataTask(with: req) { [weak self] data, response, error in
                let code = (response as? HTTPURLResponse)?.statusCode ?? 0
                let limit = (method == "GET" ? 128 : 5) * 1024 * 1024
                let value = method == "PUT" ? "" : data.flatMap { $0.count <= limit ? String(data: $0, encoding: .utf8) : nil }
                DispatchQueue.main.async {
                    self?.requests.removeValue(forKey: id)
                    if error == nil, code != 0, let text = value {
                        replyHandler(["status":code, "text":text], nil)
                    } else { replyHandler(nil, "服务不可用") }
                }
            }
            requests[id] = task
            task.resume()
        }

        private func presenter(_ web: WKWebView) -> UIViewController? {
            guard let root = web.window?.rootViewController,
                  root.presentedViewController == nil, !root.isBeingDismissed else { return nil }
            return root
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            QuickActions.view=webView
            QuickActions.flush()
        }

        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            let local = action.targetFrame?.isMainFrame == true &&
                        action.request.url?.standardizedFileURL == home.standardizedFileURL
            decisionHandler(local ? .allow : .cancel)
        }

        func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                     initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
            guard frame.isMainFrame, let root = presenter(webView) else { return completionHandler(false) }
            let alert = UIAlertController(title: "医定行", message: message, preferredStyle: .alert)
            alert.addAction(UIAlertAction(title: "取消", style: .cancel) { _ in completionHandler(false) })
            alert.addAction(UIAlertAction(title: "确认", style: .default) { _ in completionHandler(true) })
            root.present(alert, animated: true)
        }

        func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                     initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
            guard frame.isMainFrame, let root = presenter(webView) else { return completionHandler() }
            notice(message, in: root, done: completionHandler)
        }

        private func notice(_ text: String, in root: UIViewController, done: @escaping () -> Void = {}) {
            let alert = UIAlertController(title: "医定行", message: text, preferredStyle: .alert)
            alert.addAction(UIAlertAction(title: "知道了", style: .default) { _ in done() })
            root.present(alert, animated: true)
        }

        // Earlier iOS versions provide the built-in WebKit upload interface.
        @available(iOS 18.4, *)
        func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                     initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
            guard frame.isMainFrame, let root = presenter(webView),
                  selected == nil, temporaryFolder == nil else { return completionHandler(nil) }
            let picker = UIDocumentPickerViewController(forOpeningContentTypes: [.data], asCopy: true)
            picker.allowsMultipleSelection = parameters.allowsMultipleSelection
            selected = completionHandler
            showPicker(picker, in: root)
        }

        private func showPicker(_ picker: UIDocumentPickerViewController, in root: UIViewController) {
            picker.delegate = self
            picker.presentationController?.delegate = self
            root.present(picker, animated: true)
        }

        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            guard message.frameInfo.isMainFrame,let localWeb=message.webView,localWeb.url?.standardizedFileURL == home.standardizedFileURL else {return}
            if message.name == "ydxCampus41" {
                Portal41.show(message.body,localWeb)
                return
            }
            if message.name == "ydxAppearance" {
                guard let body=message.body as? [String:Any],let tone=body["tone"] as? String, ["dark","paper","mist"].contains(tone) else {return}
                applyAppearance?(tone,body["auto"] as? Bool ?? false,GardenEdges(body))
                return
            }
            if message.name != "ydxBackup" {feature(message,web:localWeb);return}
            guard message.name == "ydxBackup", message.frameInfo.isMainFrame,
                  let web = message.webView, web.url?.standardizedFileURL == home.standardizedFileURL,
                  let root = presenter(web), selected == nil, temporaryFolder == nil,
                  let json = message.body as? String, json.first == "{", json.last == "}" else { return }
            let fs = FileManager.default
            let folder = fs.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
            do {
                try fs.createDirectory(at: folder, withIntermediateDirectories: false)
                temporaryFolder = folder
                let url = folder.appendingPathComponent("医定行备份.json")
                try Data(json.utf8).write(to: url, options: [.atomic, .completeFileProtection])
                showPicker(UIDocumentPickerViewController(forExporting: [url], asCopy: true), in: root)
            } catch {
                finish(nil)
                notice("无法导出文件，请改用复制备份。", in: root)
            }
        }

        func finish(_ urls: [URL]?) {
            if let folder = temporaryFolder { try? FileManager.default.removeItem(at: folder) }
            temporaryFolder = nil
            let callback = selected
            selected = nil
            callback?(urls)
        }

        func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
            finish(urls)
        }

        func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) { finish(nil) }
        func presentationControllerDidDismiss(_ presentationController: UIPresentationController) { finish(nil) }
    }
}

private final class NoRedirect: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask,
                    willPerformHTTPRedirection response: HTTPURLResponse,
                    newRequest request: URLRequest, completionHandler: @escaping (URLRequest?) -> Void) {
        completionHandler(nil)
    }
}

extension Browser.Handler: UIImagePickerControllerDelegate, UINavigationControllerDelegate {
    fileprivate func feature(_ msg:WKScriptMessage,web:WKWebView) {
        let value=msg.body as? String ?? ""
        switch msg.name {
        case "ydxFocus":
            guard let stamp=Double(value),stamp.isFinite else {return}
            let center=UNUserNotificationCenter.current()
            let key="app.weber.ydx.focus"
            if stamp == -1 {
                center.requestAuthorization(options:[.alert,.sound]) { allowed,_ in
                    if !allowed {DispatchQueue.main.async { [weak web] in
                        web?.evaluateJavaScript("toast('通知未开启，专注仍可在应用内计时')")
                    }}
                }
                return
            }
            center.removePendingNotificationRequests(withIdentifiers:[key])
            let end=Date(timeIntervalSince1970:stamp/1000)
            let seconds=end.timeIntervalSinceNow
            #if YDX_EXTRAS
            let old=Activity<FocusRecord>.activities
            for activity in old {Task { await activity.end(nil,dismissalPolicy:.immediate) }}
            if seconds>1, seconds<=10801, ActivityAuthorizationInfo().areActivitiesEnabled {
                let content=ActivityContent(state:FocusRecord.ContentState(end:end),staleDate:end)
                _ = try? Activity.request(attributes:FocusRecord(since:Date()),content:content,pushType:nil)
            }
            #endif
            if seconds>0,seconds<=10801 {
                let info=UNMutableNotificationContent()
                info.title="杏林 · 专注时间到"
                info.body="回到医定行，查看本次学习记录。"
                info.sound = .default
                center.add(UNNotificationRequest(identifier:key,content:info,
                    trigger:UNTimeIntervalNotificationTrigger(timeInterval:max(1,seconds),repeats:false)),withCompletionHandler:nil)
            }
        case "ydxFeel":
            switch value {
            case "ok": UINotificationFeedbackGenerator().notificationOccurred(.success)
            case "wrong": UINotificationFeedbackGenerator().notificationOccurred(.warning)
            case "select": UIImpactFeedbackGenerator(style:.soft).impactOccurred()
            default:UISelectionFeedbackGenerator().selectionChanged()
            }
        case "ydxSpeech":
            speech.stopSpeaking(at:.immediate)
            if !value.isEmpty {
                let line=AVSpeechUtterance(string:String(value.prefix(25000)))
                line.voice=AVSpeechSynthesisVoice(language:"zh-CN")
                line.rate=0.46
                speech.speak(line)
            }
        case "ydxCamera":
            guard let parent=presenter(web) else{return}
            guard UIImagePickerController.isSourceTypeAvailable(.camera) else {notice("相机不可用，请选择照片或文件。",in:parent);return}
            let camera=UIImagePickerController()
            cameraWeb=web
            camera.sourceType = .camera
            camera.delegate=self
            parent.present(camera,animated:true)
        case "ydxDocument":
            guard let args=msg.body as? [String:String],let parent=presenter(web),selected==nil,temporaryFolder==nil else{return}
            if let html=args["print"],html.utf8.count<=32*1024*1024 {
                let panel=UIPrintInteractionController.shared
                let info=UIPrintInfo(dictionary:nil);info.jobName="医定行 · 复习资料";info.outputType = .general
                panel.printInfo=info
                let css="<meta charset='utf-8'><style>body{font:14px -apple-system;line-height:1.58}p{white-space:pre-wrap;margin:6px 0}.paper-title{font-size:24px;font-weight:bold}.paper-h{font-size:17px;font-weight:bold;margin-top:15px;page-break-after:avoid}img{max-width:90%;max-height:380px}</style>"
                let formatter=UIMarkupTextPrintFormatter(markupText:css+html)
                formatter.perPageContentInsets=UIEdgeInsets(top:32,left:30,bottom:32,right:30)
                panel.printFormatter=formatter
                printController=panel
                panel.present(animated:true){[weak self] _,_,_ in self?.printController=nil}
                return
            }
            guard let name=args["name"],[".docx",".tsv",".json"].contains(where: { name.hasSuffix($0) }),!name.contains("/"),!name.contains("\\"),
                  let raw=args["encoded"],raw.count<46*1024*1024,
                  let data=Data(base64Encoded:raw),(!name.hasSuffix(".docx") || data.starts(with:[0x50,0x4b,3,4])) else{return}
            let fs=FileManager.default,folder=fs.temporaryDirectory.appendingPathComponent(UUID().uuidString,isDirectory:true)
            do{
                try fs.createDirectory(at:folder,withIntermediateDirectories:false)
                temporaryFolder=folder
                let url=folder.appendingPathComponent(name)
                try data.write(to:url,options:[.atomic,.completeFileProtection])
                showPicker(UIDocumentPickerViewController(forExporting:[url],asCopy:true),in:parent)
            }catch{finish(nil);notice("无法导出文档，请减少单次导出题数。",in:parent)}
        default:break
        }
    }
    func imagePickerControllerDidCancel(_ picker:UIImagePickerController) {
        picker.dismiss(animated:true);cameraWeb=nil
    }
    func imagePickerController(_ picker:UIImagePickerController,didFinishPickingMediaWithInfo info:[UIImagePickerController.InfoKey:Any]) {
        defer {picker.dismiss(animated:true);cameraWeb=nil}
        guard let img=info[.originalImage] as? UIImage,let web=cameraWeb,
              web.url?.standardizedFileURL==home.standardizedFileURL else{return}
        let f=min(1,2200/max(img.size.width,img.size.height))
        let size=CGSize(width:img.size.width*f,height:img.size.height*f)
        let fmt=UIGraphicsImageRendererFormat();fmt.opaque=true;fmt.scale=1
        let photo=UIGraphicsImageRenderer(size:size,format:fmt).image{ _ in img.draw(in:CGRect(origin:.zero,size:size)) }
        if let jpg=photo.jpegData(compressionQuality:0.94){
            web.callAsyncJavaScript("Scan.captured(photo)",arguments:["photo":jpg.base64EncodedString()],in:nil,in:.page,completionHandler:nil)
        }
    }
}


#if YDX_EXTRAS
extension Browser.Handler {
    fileprivate func handleCloud(_ body:Any, _ reply:@escaping (Any?,String?)->Void) {
        guard let d=body as? [String:Any],let action=d["action"] as? String else{reply(nil,"参数不正确");return}
        if action=="widget" {
            let id="group.app.weber.ydx.preview"
            guard FileManager.default.containerURL(forSecurityApplicationGroupIdentifier:id) != nil,
                  let defaults=UserDefaults(suiteName:id),let payload=d["payload"] as? [String:Any] else{reply(nil,"未启用应用组");return}
            defaults.set(payload,forKey:"summary");WidgetCenter.shared.reloadTimelines(ofKind:"YiDingToday")
            reply(true,nil);return
        }
        let uuid=UserDefaults.standard.string(forKey:"cloudDevice") ?? UUID().uuidString
        UserDefaults.standard.set(uuid,forKey:"cloudDevice")
        let json=d["payload"] as? String, requested=d["name"] as? String
        DispatchQueue.global(qos:.utility).async {
            func finish(_ value:Any?=nil){DispatchQueue.main.async{reply(value,value==nil ? "请检查云盘或稍后重试":nil)}}
            let fs=FileManager.default
            guard let base=fs.url(forUbiquityContainerIdentifier:"iCloud.app.weber.ydx.preview") else {finish();return}
            do{
                let dir=base.appendingPathComponent("Documents",isDirectory:true).appendingPathComponent("YiDingXing",isDirectory:true)
                try fs.createDirectory(at:dir,withIntermediateDirectories:true)
                let coordinator=NSFileCoordinator()
                var fail:NSError?,output:Any?
                if action=="save",let text=json,text.utf8.count<=128*1024*1024,text.hasPrefix("{"){
                    let target=dir.appendingPathComponent("题库-"+String(uuid.prefix(12))+".json")
                    coordinator.coordinate(writingItemAt:target,options:.forReplacing,error:&fail) { url in
                        do {try Data(text.utf8).write(to:url,options:.atomic);output=true}catch{}
                    }
                } else {
                    let urls=try fs.contentsOfDirectory(at:dir,includingPropertiesForKeys:[.contentModificationDateKey],options:.skipsHiddenFiles).filter{$0.lastPathComponent.hasPrefix("题库-") && $0.pathExtension=="json"}
                    if action=="list" {output=urls.map{$0.lastPathComponent}.sorted()}
                    if action=="read",let source=urls.first(where:{$0.lastPathComponent==requested}){
                        let meta=try source.resourceValues(forKeys:[.ubiquitousItemDownloadingStatusKey,.isSymbolicLinkKey])
                        guard meta.isSymbolicLink != true else{finish();return}
                        if meta.ubiquitousItemDownloadingStatus == .notDownloaded {try fs.startDownloadingUbiquitousItem(at:source);finish();return}
                        coordinator.coordinate(readingItemAt:source,options:[],error:&fail){url in
                            if let size=try? url.resourceValues(forKeys:[.fileSizeKey]).fileSize,size<=128*1024*1024 {
                                output=try? String(contentsOf:url,encoding:.utf8)
                            }
                        }
                    }
                }
                finish(fail==nil ? output:nil)
            }catch{finish()}
        }
    }
}
#endif

