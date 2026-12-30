import Foundation
import WebKit
import Security
#if os(iOS)
import UIKit
#else
import AppKit
#endif

// Login credentials are entered in a native dialog and never returned to the study page.
// Each portal has its own data store. This WebView has no application script handlers.
private struct Login42 {
    let service:String
    var key:String { "portal42."+service }
    var query:[String:Any] {
        [kSecClass as String:kSecClassGenericPassword,kSecAttrService as String:(Bundle.main.bundleIdentifier ?? "ydx")+".portal42",kSecAttrAccount as String:service]
    }
    var enabled:Bool { UserDefaults.standard.bool(forKey:key+".enabled") }
    var paused:Bool { enabled && UserDefaults.standard.bool(forKey:key+".paused") }
    var allowed:Bool { enabled && !paused && Date().timeIntervalSince1970 - UserDefaults.standard.double(forKey:key+".last") >= 900 }
    func write(_ account:String,_ password:String)->Bool {
        let user=account.trimmingCharacters(in:.whitespacesAndNewlines)
        guard !user.isEmpty,user.count<=150,!password.isEmpty,password.count<=1024,
              let data=try? JSONEncoder().encode([user,password]) else{return false}
        let attrs=[kSecValueData as String:data,kSecAttrAccessible as String:kSecAttrAccessibleWhenUnlockedThisDeviceOnly] as [String:Any]
        var status=SecItemUpdate(query as CFDictionary,attrs as CFDictionary)
        if status==errSecItemNotFound { status=SecItemAdd(query.merging(attrs){_,b in b} as CFDictionary,nil) }
        guard status==errSecSuccess else{return false}
        UserDefaults.standard.set(true,forKey:key+".enabled")
        verified()
        UserDefaults.standard.removeObject(forKey:key+".last")
        return true
    }
    func fetch()->[String]? {
        guard allowed else{return nil}
        var q=query
        q[kSecReturnData as String]=true
        q[kSecMatchLimit as String]=kSecMatchLimitOne
        var item:CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary,&item)==errSecSuccess,let data=item as? Data,
              let pair=try? JSONDecoder().decode([String].self,from:data),pair.count==2 else{return nil}
        UserDefaults.standard.set(Date().timeIntervalSince1970,forKey:key+".last")
        UserDefaults.standard.set(true,forKey:key+".paused")
        return pair
    }
    func verified(){UserDefaults.standard.removeObject(forKey:key+".paused")}
    @discardableResult func erase()->Bool {
        UserDefaults.standard.removeObject(forKey:key+".enabled")
        UserDefaults.standard.removeObject(forKey:key+".last")
        let status=SecItemDelete(query as CFDictionary)
        return status==errSecSuccess || status==errSecItemNotFound
    }
}
@MainActor
final class Portal41: NSObject, WKNavigationDelegate {
    private struct BundleData:Decodable {
        let routes:[String:[String]],reader:String,collector:String,renew:String,steps:[String:String]
    }
    private static var active:Portal41?
    private static var stores=[String:WKWebsiteDataStore]()
    private weak var parent:WKWebView?
    private let view:WKWebView
    private let id:String, kind:String, service:String, code:String, target:URL
    private let action:String,silent:Bool,skipLogin:Bool,source:BundleData,options:[String:String]
    private var credentials:Login42 { Login42(service:service) }
    private var school:Bool { service=="教务" }
    private var automated:Bool { ["sync","rooms"].contains(action) }
    private var reading=false,visible=false,renewed=false,loginTried=false,roomTried=false,manual=false
    private var semesterID=""
    private var parts=[String:Any]()
    private var targets=[(Int,URL,String)]()
    private var progressContext=""
    private var courseIndex=0
    private var courseFetchBegan=Date()
    private var authHops=0, formProbes=0
    private var interactive=false
    private var step="",todo=[String](),sequence=0,cycle=0
    private var started=Date()
    private var watch:Task<Void,Never>?
    #if os(iOS)
    private let panel=UIViewController()
    private let hint=UILabel()
    #else
    private var panel:NSPanel!
    private let hint=NSTextField(labelWithString:"")
    #endif
    static func show(_ input:Any,_ parent:WKWebView) {
        guard let data=input as? [String:Any],let kind=data["kind"] as? String,
              let id=data["id"] as? String,id.count<100,
              let file=Bundle.main.url(forResource:"Campus41",withExtension:"json"),
              let bytes=try? Data(contentsOf:file),
              let source=try? JSONDecoder().decode(BundleData.self,from:bytes),
              let route=source.routes[kind],route.count==3,let url=URL(string:route[2]) else{return}
        let action=data["action"] as? String ?? (data["clear"] as? Bool==true ? "clear":"browse")
        if let old=active {
            if (action != "cancel" || data["targetId"] as? String == old.id) && old.service==route[0] && ["cancel","clear","forget"].contains(action) && old.automated {
                old.complete("cancel")
            }else{
                parent.callAsyncJavaScript("Campus41.receive(id,'{\"error\":\"busy\"}')",arguments:["id":id],in:nil,in:.page,completionHandler:nil)
                return
            }
        }
        let item=Portal41(parent,id,kind,route[0],source,url,data,action)
        active=item
        item.begin()
    }
    private init(_ p:WKWebView,_ request:String,_ mode:String,_ account:String,_ config:BundleData,_ url:URL,_ input:[String:Any],_ act:String){
        parent=p;id=request;kind=mode;service=account;target=url;source=config;action=act
        silent=input["silent"] as? Bool ?? false
        skipLogin=input["noRenew"] as? Bool ?? false
        options=(input["options"] as? [String:String] ?? [:]).filter{["campus","building","date","progress"].contains($0.key) && $0.value.count<90}
        code="("+config.reader+"\n)('"+mode+"')"
        let cfg=WKWebViewConfiguration()
        if Self.stores[account]==nil {
            if #available(iOS 17.0,macOS 14.0,*) {
                let key=account=="教务" ? "CA6F9307-CFA9-4571-ADB1-BB8E861B3F25":"9B5AE899-8EC8-4DAC-A3BD-96C22958FBEB"
                Self.stores[account]=WKWebsiteDataStore(forIdentifier:UUID(uuidString:key)!)
            } else { Self.stores[account] = .nonPersistent() }
        }
        cfg.websiteDataStore=Self.stores[account]!
        cfg.preferences.javaScriptCanOpenWindowsAutomatically=false
        view=WKWebView(frame:CGRect(x:0,y:0,width:390,height:760),configuration:cfg)
        super.init()
        view.navigationDelegate=self
        view.allowsBackForwardNavigationGestures=true
    }
    private func begin() {
        switch action {
        case "status","cancel":complete()
        case "settings":settings()
        case "forget":complete(credentials.erase() ? nil:"storage")
        case "clear":
            let ok=credentials.erase()
            view.configuration.websiteDataStore.removeData(ofTypes:WKWebsiteDataStore.allWebsiteDataTypes(),modifiedSince:.distantPast){[weak self] in self?.complete(ok ? nil:"storage")}
        case "sync","rooms":
            todo=action=="rooms" ? ["room"] : (school ? ["home","schedule","exam","grade","room"]:["course","work","cxexam"])
            watch=Task{[weak self] in
                while !Task.isCancelled {
                    try? await Task.sleep(nanoseconds:1_000_000_000)
                    guard let s=self,Self.active===s else{return}
                    if Date().timeIntervalSince(s.started) > (s.manual ? 210:20) {
                        if s.manual {s.complete("timeout")} else {s.record(["error":"timeout"])}
                    }
                }
            }
            next()
        default:open()
        }
    }
    private func credentialResult(_ ok:Bool){
        guard ok else{return complete("savedFailed")}
        // Opting into renewal is not a logout. Keep the current CAS session.
        complete()
    }
    private func settings(){
        let note="仅填写自己的"+(school ? "学校统一认证账号":"学习通手机号")+"和密码。仅在本机钥匙串保存。登录过期时尝试一次，遇到验证需本人操作。更换账号请先退出原账号。"
        #if os(iOS)
        guard let root=parent?.window?.rootViewController,root.presentedViewController==nil else{return complete("busy")}
        let a=UIAlertController(title:service+"自动续登",message:note,preferredStyle:.alert)
        a.addTextField{$0.placeholder="账号";$0.autocapitalizationType = .none;$0.autocorrectionType = .no;$0.textContentType = .username}
        a.addTextField{$0.placeholder="密码";$0.isSecureTextEntry=true;$0.textContentType = .password}
        a.addAction(UIAlertAction(title:"取消",style:.cancel){[weak self] _ in self?.complete("cancel")})
        a.addAction(UIAlertAction(title:"保存并启用",style:.default){[weak self,weak a] _ in
            guard let self=self,let inputs=a?.textFields else{return}
            let ok=self.credentials.write(inputs[0].text ?? "",inputs[1].text ?? "")
            inputs.forEach{$0.text=""}
            self.credentialResult(ok)
        })
        root.present(a,animated:true)
        #else
        guard let win=parent?.window else{return complete("busy")}
        let a=NSAlert();a.messageText=service+"自动续登";a.informativeText=note
        a.addButton(withTitle:"保存并启用");a.addButton(withTitle:"取消")
        let form=NSView(frame:NSRect(x:0,y:0,width:270,height:66))
        let user=NSTextField(frame:NSRect(x:0,y:36,width:270,height:26))
        let pass=NSSecureTextField(frame:NSRect(x:0,y:0,width:270,height:26))
        user.placeholderString="账号";pass.placeholderString="密码"
        user.nextKeyView=pass;form.addSubview(user);form.addSubview(pass)
        a.accessoryView=form;a.window.initialFirstResponder=user
        a.beginSheetModal(for:win){[weak self] response in
            guard let self=self else{return}
            defer{user.stringValue="";pass.stringValue=""}
            guard response == .alertFirstButtonReturn else{return self.complete("cancel")}
            self.credentialResult(self.credentials.write(user.stringValue,pass.stringValue))
        }
        #endif
    }
    private func complete(_ error:String?=nil){
        var result:[String:Any]=["parts":parts,"interactive":interactive,"renewed":renewed,"saved":credentials.enabled,"paused":credentials.paused,"action":action]
        if let error=error { result["error"]=error }
        guard let data=try? JSONSerialization.data(withJSONObject:result),let value=String(data:data,encoding:.utf8) else{return finish("")}
        finish(value)
    }
    private func next(){
        guard !todo.isEmpty else{return progress()}
        let value=todo.removeFirst()
        navigate(value)
    }
    private func announce(_ phase:String){
        guard let p=parent,p.url?.standardizedFileURL==Bundle.main.url(forResource:"index",withExtension:"html")?.standardizedFileURL else{return}
        p.callAsyncJavaScript("Campus41.receive(id,JSON.stringify({phase:phase}))",arguments:["id":id,"phase":phase],in:nil,in:.page,completionHandler:nil)
    }
    private func returnToApp(){
        guard visible else{return}
        visible=false
        #if os(iOS)
        if panel.presentingViewController != nil {panel.dismiss(animated:true)}
        #else
        if let panel=panel {panel.sheetParent?.endSheet(panel);panel.orderOut(nil)}
        #endif
    }
    private func navigate(_ value:String) {
        guard Self.active===self,let link=source.steps[value],let url=URL(string:link),trusted(url) else{return complete("page")}
        step=value;cycle=0;manual=false;sequence+=1;started=Date();announce(value)
        load(url)
    }
    private func progress(){
        guard !targets.isEmpty, Date().timeIntervalSince(courseFetchBegan)<40 else{return complete()}
        let (index,url,proof)=targets.removeFirst()
        progressContext=proof
        step="progress";courseIndex=index;sequence+=1;cycle=0;started=Date();announce(step)
        let token=sequence
        DispatchQueue.main.asyncAfter(deadline:.now()+0.55){[weak self] in
            guard let self=self,Self.active===self,token==self.sequence else{return}
            self.load(url)
        }
    }
    private func record(_ input:[String:Any]) {
        var value=input
        if (step=="home" || step=="schedule"), let info=value["meta"] as? [String:Any],
           let term=info["semester"] as? String,term.range(of:"^[0-9]{1,10}$",options:.regularExpression) != nil {
            semesterID=term
        }
        guard Self.active===self else{return}
        let error=value["error"] as? String
        if step=="progress" {
            progressContext=""
            guard error==nil,let row=(value["records"] as? [[String]])?.first,row.count==3,
                  var courses=parts["course"] as? [String:Any],var records=courses["records"] as? [[String]],
                  records.indices.contains(courseIndex) else{
                if error=="login" || error=="busy" || error=="timeout" {targets.removeAll()}
                return progress()
            }
            records[courseIndex]=Array(records[courseIndex].prefix(3))+row+Array(records[courseIndex].dropFirst(6))
            courses["records"]=records;parts["course"]=courses
            return progress()
        }
        if error==nil && (step=="home" || step=="schedule" || step=="course" || step=="roomAuth") {
            // Only a confirmed, authenticated portal landing can lift a pause.
            // A room-only or arbitrary page is not evidence of a valid login.
            if step != "roomAuth", credentials.paused,
               value["ready"] as? Bool == true || value["records"] is [[String]] {
                credentials.verified()
            }
            returnToApp()
        }
        if step=="login" {return complete(error ?? "login")}
        if step=="course",let links=value.removeValue(forKey:"progressTargets") as? [[String:Any]],let records=value["records"] as? [[String]]{
            courseFetchBegan=Date()
            for link in links {
                guard let i=link["index"] as? Int,records.indices.contains(i),let href=link["url"] as? String,
                    href.count<2048,let url=URL(string:href),trusted(url),url.host=="stat2-ans.chaoxing.com",
                    url.path=="/study-data/index",url.port==nil,url.fragment==nil else{continue}
                let proof=String(((link["pEnc"] as? String) ?? "").prefix(4096))
                if let picked=options["progress"], !picked.isEmpty {
                    let row=records[i]
                    let match = row.count>7 && !row[7].isEmpty ? row[7] : (row.first ?? "")
                    if match==picked{targets=[(i,url,proof)];break}
                }else if targets.count<8{targets.append((i,url,proof))}
            }
        }
        if step=="room",error=="login",!roomTried {roomTried=true;navigate("roomAuth");return}
        if step=="cxexam",error != nil {navigate("cxtable");return}
        let key=step=="roomAuth" ? "room" : (step=="cxtable" ? "cxexam" : step)
        // Never return transient routing information or authentication fields to the study app.
        parts[key]=value.filter{["ready","records","meta","verifiedEmpty","error"].contains($0.key)}
        if key=="home",let error=error,error != "page" {return complete(error)}
        if key=="course",let reason=error {return complete(reason)}
        if error=="busy" && key != "room" {
            if school && key != "home" && todo.contains("room") {todo=["room"]}
            else{return complete("busy")}
        }
        if school && !todo.isEmpty {
            sequence+=1
            let token=sequence
            started=Date()
            DispatchQueue.main.asyncAfter(deadline:.now()+0.7){[weak self] in
                guard let self=self,Self.active===self,self.sequence==token else{return}
                self.next()
            }
        } else {next()}
    }
    private func prompt(_ why:String) {
        if silent {return complete(why)}
        if action=="sync" && step != "roomAuth" {interactive=true}
        manual=true;started=Date()
        if !visible{open()}
        message(why=="verify" || why=="paused" ? "请在官网完成验证，完成后自动同步" : "请在官方页面登录，登录后自动同步")
    }
    private func needLogin(){
        if action=="rooms" && step=="roomAuth" {return prompt("login")}
        guard step=="home" || step=="login" || step=="course" || (step=="schedule" && parts["home"].flatMap { ($0 as? [String:Any])?["ready"] as? Bool } != true) else{return record(["error":"login"])}
        guard let u=view.url,trusted(u),let host=u.host else{return complete("login")}
        if manual || renewed {return prompt("verify")}
        if step=="course" && !loginTried && host != "passport2.chaoxing.com" {
            loginTried=true;navigate("login");return
        }
        let canFill=school ? (["cas.haust.edu.cn","cas-haust-edu-cn-s.haust.edu.cn"].contains(host) &&
            u.path.range(of:#"^/(?:cas|authserver)/login(?:;(?i:jsessionid)=[a-zA-Z0-9._-]+)?/?$"#,options:.regularExpression) != nil) :
            (host=="passport2.chaoxing.com" && u.path=="/login")
        if !canFill && school && ["jwgl-haust-edu-cn-s.haust.edu.cn","vpn.haust.edu.cn"].contains(host) && cycle<3 {
            later(start:true);return
        }
        guard canFill,!skipLogin,credentials.allowed else{return prompt(credentials.paused ? "paused":"login")}
        // Check the settled form before reserving the one allowed attempt.
        // SPA hydration or a challenge must not spend the credential retry.
        let token=sequence
        view.callAsyncJavaScript("return ("+source.renew+"\n)(school,null,null,true)",arguments:["school":school],in:nil,in:.defaultClient){[weak self] result in
            guard let self=self,Self.active===self,token==self.sequence,
                  !self.view.isLoading,self.view.url==u,!self.manual,!self.renewed else{return}
            guard case .success(let raw)=result,let state=raw as? String else{return self.prompt("verify")}
            if state=="missing" && self.formProbes<5 {
                self.formProbes+=1
                self.later(start:true,delay:0.35)
                return
            }
            guard state=="ready" else{return self.prompt("verify")}
            self.renewLogin(token)
        }
    }
    private func renewLogin(_ token:Int) {
        guard let pair=credentials.fetch() else{return prompt("savedFailed")}
        renewed=true
        view.callAsyncJavaScript("return ("+source.renew+"\n)(school,user,pass)",arguments:["school":school,"user":pair[0],"pass":pair[1]],in:nil,in:.defaultClient){[weak self] result in
            guard let self=self,Self.active===self,self.sequence==token else{return}
            guard case .success(let answer)=result,answer as? String=="sent" else{
                self.prompt("verify");return
            }
            self.message("正在等待官方认证…")
            self.later(start:true,delay:3.5)
        }
    }
    private func later(start:Bool,delay:Double=0.34){
        let token=sequence
        cycle+=1
        DispatchQueue.main.asyncAfter(deadline:.now()+delay){[weak self] in
            guard let self=self,Self.active===self,token==self.sequence,!self.view.isLoading else{return}
            self.evaluate(start)
        }
    }
    private func evaluate(_ start:Bool) {
        let token=sequence
        guard Self.active===self,let url=view.url,trusted(url) else{return}
        let which:String
        if step=="roomAuth" {which="room"}
        else if step=="login" && url.host=="mooc1-api.chaoxing.com"{which="course"}
        else{which=step}
        var input=which=="progress" && url.host=="stat2-ans.chaoxing.com" && url.path=="/study-data/index" ? ["pEnc":progressContext]:options
        if ["schedule","exam","grade"].contains(which),!semesterID.isEmpty { input["semester"]=semesterID }
        let args:[String:Any]=["step":which,"options":input,"mode":start ? "start":"poll"]
        view.callAsyncJavaScript("return ("+source.collector+"\n)(step,options,mode)",arguments:args,in:nil,in:.defaultClient){[weak self] result in
            guard let self=self,Self.active===self,token==self.sequence,!self.view.isLoading else{return}
            guard case .success(let value)=result,let text=value as? String,let data=text.data(using:.utf8),data.count<680000,
                  let part=try? JSONSerialization.jsonObject(with:data) as? [String:Any] else{return self.record(["error":"page"])}
            if part["wait"] as? Bool==true{return self.later(start:false)}
            let error=part["error"] as? String
            if error=="login" {return self.needLogin()}
            if self.step=="login",which=="course",part["records"] is [[String]] {
                // Some official redirects already return the course list.
                self.step="course"
            }
            if self.step=="login" || (self.step=="course" && part["ready"] as? Bool==true) {
                if part["ready"] as? Bool==true || part["records"] != nil {
                    self.authHops+=1
                    if self.authHops>2 {return self.complete("login")}
                    if part["ready"] as? Bool==true {self.parts["home"]=["ready":true,"meta":part["meta"] ?? [:]]}
                    self.navigate("course")
                }else{
                    self.prompt("login")
                }
                return
            }
            if self.step=="course" && error=="page" && !self.loginTried {return self.needLogin()}
            if self.step=="home" && error=="page" && url.path.hasPrefix("/eams/") && !url.path.lowercased().contains("login") {
                self.returnToApp();return self.record(part)
            }
            if self.step=="home" && part["ready"] as? Bool != true && self.manual {
                self.message("请完成认证，若已登录可点「继续同步」");return
            }
            if self.step=="home" && error=="page" && !self.silent {return self.prompt("login")}
            self.record(part)
        }
    }
    @objc private func resumeSync(){
        if step=="room" || step=="roomAuth" { navigate("room");return }
        navigate(school ? "home":"course")
    }
    private func open(_ wait:Int=0){
        visible=true
        let actions:[(String,Selector)]=automated ? [("取消",#selector(close)),("后退",#selector(back)),("继续同步",#selector(resumeSync))] : [("关闭",#selector(close)),("后退",#selector(back)),("登录",#selector(login)),("查询页",#selector(go)),("读取本页",#selector(read))]
        #if os(iOS)
        guard let root=parent?.window?.rootViewController else{return complete("busy")}
        if let presented=root.presentedViewController {
            // The settings alert can still be dismissing while the next
            // foreground request reaches the sign-in form.
            guard wait<15, presented.isBeingDismissed || presented is UIAlertController else{return complete("busy")}
            DispatchQueue.main.asyncAfter(deadline:.now()+0.08){[weak self] in
                guard let self=self,Self.active===self,self.visible else{return}
                self.open(wait+1)
            }
            return
        }
        if view.superview != nil {root.present(panel,animated:true);return}
        panel.modalPresentationStyle = .fullScreen
        panel.view.backgroundColor = .systemBackground
        panel.overrideUserInterfaceStyle=parent?.window?.overrideUserInterfaceStyle ?? .unspecified
        let row=UIStackView()
        row.distribution = .fillProportionally;row.spacing=4
        for (title,action) in actions{
            let button=UIButton(type:.system)
            button.setTitle(title,for:.normal);button.titleLabel?.font = .systemFont(ofSize:15,weight: action == #selector(read) ? .semibold : .regular)
            button.addTarget(self,action:action,for:.touchUpInside)
            row.addArrangedSubview(button)
        }
        hint.font = .systemFont(ofSize:12);hint.textColor = .secondaryLabel;hint.textAlignment = .center
        hint.adjustsFontSizeToFitWidth=true;hint.minimumScaleFactor=0.72
        let stack=UIStackView(arrangedSubviews:[row,hint,view])
        stack.axis = .vertical;stack.spacing=5;stack.translatesAutoresizingMaskIntoConstraints=false
        panel.view.addSubview(stack)
        let safe=panel.view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([row.heightAnchor.constraint(equalToConstant:44),hint.heightAnchor.constraint(equalToConstant:19),
            stack.leadingAnchor.constraint(equalTo:safe.leadingAnchor),stack.trailingAnchor.constraint(equalTo:safe.trailingAnchor),
            stack.topAnchor.constraint(equalTo:safe.topAnchor),stack.bottomAnchor.constraint(equalTo:safe.bottomAnchor)])
        root.present(panel,animated:true)
        #else
        guard let win=parent?.window else{return finish("")}
        let rect=NSRect(x:0,y:0,width:min(1030,max(670,win.frame.width-40)),height:min(790,max(470,win.frame.height-90)))
        panel=NSPanel(contentRect:rect,styleMask:[.titled,.resizable],backing:.buffered,defer:false)
        panel.title=service+" · 官方页面";panel.isReleasedWhenClosed=false
        panel.minSize=NSSize(width:590,height:390)
        let row=NSStackView(views:actions.map{NSButton(title:$0.0,target:self,action:$0.1)})
        row.spacing=12;hint.textColor = .secondaryLabelColor;hint.alignment = .center
        let root=panel.contentView!
        for el in [row,hint,view] as [NSView]{el.translatesAutoresizingMaskIntoConstraints=false;root.addSubview(el)}
        NSLayoutConstraint.activate([row.centerXAnchor.constraint(equalTo:root.centerXAnchor),row.topAnchor.constraint(equalTo:root.topAnchor,constant:10),
            hint.topAnchor.constraint(equalTo:row.bottomAnchor,constant:4),hint.centerXAnchor.constraint(equalTo:root.centerXAnchor),
            view.topAnchor.constraint(equalTo:hint.bottomAnchor,constant:7),view.bottomAnchor.constraint(equalTo:root.bottomAnchor),
            view.leadingAnchor.constraint(equalTo:root.leadingAnchor),view.trailingAnchor.constraint(equalTo:root.trailingAnchor)])
        win.beginSheet(panel)
        #endif
        if !automated {go()}
    }
    private func message(_ text:String){
        #if os(iOS)
        hint.text=text
        #else
        hint.stringValue=text
        #endif
    }
    private func trusted(_ url:URL?)->Bool{
        guard let url=url,url.scheme?.lowercased()=="https",let host=url.host?.lowercased(),
              url.port==nil||url.port==443,url.user==nil,url.password==nil else{return false}
        let suffix=service=="教务" ? "haust.edu.cn" : "chaoxing.com"
        return host==suffix || host.hasSuffix("."+suffix) || (service=="学习通" && (host=="haust.edu.cn" || host.hasSuffix(".haust.edu.cn")))
    }
    @objc private func login(){
        let link=service=="教务" ? "https://jwgl-haust-edu-cn-s.haust.edu.cn/eams/homeExt.action" : "https://passport2.chaoxing.com/login?fid=&newversion=true&refer=https%3A%2F%2Fi.chaoxing.com"
        if let url=URL(string:link){load(url)}
    }
    private func load(_ url:URL){
        message("正在打开 "+(url.host ?? ""))
        view.load(URLRequest(url:url,cachePolicy:.reloadIgnoringLocalCacheData,timeoutInterval:35))
    }
    @objc private func back(){if view.canGoBack{view.goBack()}}
    @objc private func go(){load(target)}
    @objc private func close(){if automated {parts=[:];complete("cancel")}else{finish("")}}
    @objc private func read(){
        guard !reading,!view.isLoading,trusted(view.url) else{return message("请等待官方页面加载完成")}
        reading=true;message("正在读取列表…")
        view.evaluateJavaScript(code,in:nil,in:.defaultClient){[weak self] result in
            guard let self=self,Self.active===self else{return}
            self.reading=false
            guard case .success(let value)=result,let text=value as? String,text.utf8.count<=600000,
                  let data=text.data(using:.utf8),let obj=try? JSONSerialization.jsonObject(with:data) as? [String:Any] else{return self.message("读取失败，可复制表格后粘贴")}
            if let error=obj["error"] as? String {
                self.message(error=="login" ? "请登录后点「查询页」" : "请打开对应的查询结果再读，或复制表格后粘贴")
                return
            }
            self.finish(text)
        }
    }
    private func finish(_ text:String){
        guard Self.active===self else{return}
        view.stopLoading();view.navigationDelegate=nil;watch?.cancel()
        returnToApp()
        Self.active=nil
        guard let parent=parent,parent.url?.standardizedFileURL==Bundle.main.url(forResource:"index",withExtension:"html")?.standardizedFileURL else{return}
        parent.callAsyncJavaScript("Campus41.receive(id,payload)",arguments:["id":id,"payload":text],in:nil,in:.page,completionHandler:nil)
    }
    func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void){
        if let frame=action.targetFrame,!frame.isMainFrame,action.request.url?.absoluteString=="about:blank"{decisionHandler(.allow);return}
        guard trusted(action.request.url) else{
            decisionHandler(.cancel)
            if action.targetFrame?.isMainFrame != false{message("此链接不属于当前官方站点，已停止跳转")}
            return
        }
        if action.targetFrame==nil{decisionHandler(.cancel);webView.load(action.request);return}
        decisionHandler(.allow)
    }
    func webView(_ webView:WKWebView,didFinish navigation:WKNavigation!){
        if automated {
            sequence+=1
            cycle=0
            message("登录后自动读取 · "+(view.url?.host ?? ""))
            later(start:true,delay:0.16);return
        }
        message((view.url?.host ?? "")+" · 登录后可点「查询页」")
    }
    func webView(_ webView:WKWebView,didStartProvisionalNavigation navigation:WKNavigation!){sequence+=1}
    private func failed(_ error:Error){if (error as NSError).code != NSURLErrorCancelled{if automated{if step=="room" && !roomTried{return record(["error":"login"])};return record(["error":"network"])};message("未能打开，请检查校园网或登录后重试")}}
    func webView(_ webView:WKWebView,didFailProvisionalNavigation navigation:WKNavigation!,withError error:Error){failed(error)}
    func webView(_ webView:WKWebView,didFail navigation:WKNavigation!,withError error:Error){failed(error)}
}
