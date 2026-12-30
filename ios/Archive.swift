import Foundation
import Security
import Vision

/// A webpage is only allowed to name a local temporary file. Its destination
/// is always chosen in a native save panel or Files picker.
final class ArchiveStream {
    private var file: URL?
    private var handle: FileHandle?
    private var total = 0
    private let manager = FileManager.default
    private let allowed = Set(["ydx","json","png","txt","md","tsv","pdf","zip","docx","epub","pptx","csv","mp4","webm"])
    enum Failure: Error { case invalidRequest }
    deinit { cancel() }
    func cancel() {
        try? handle?.close()
        if let file { try? manager.removeItem(at:file.deletingLastPathComponent()) }
        file = nil
        handle = nil
        total = 0
    }
    func receive(_ body: Any) throws -> URL? {
        guard let input = body as? [String:String], let value = input["value"] else { throw Failure.invalidRequest }
        switch input["action"] {
        case "begin":
            cancel()
            guard !value.hasPrefix("."), value.utf8.count <= 240,
                  value.rangeOfCharacter(from:CharacterSet(charactersIn:"/\\:").union(.controlCharacters)) == nil,
                  allowed.contains((value as NSString).pathExtension.lowercased()) else { throw Failure.invalidRequest }
            let folder = manager.temporaryDirectory.appendingPathComponent("YDX-Export-" + UUID().uuidString, isDirectory:true)
            try manager.createDirectory(at:folder,withIntermediateDirectories:false,attributes:[.posixPermissions:0o700])
            let url = folder.appendingPathComponent(value)
            file = url
            #if os(iOS)
            try Data().write(to:url,options:[.completeFileProtection])
            #else
            try Data().write(to:url)
            #endif
            handle = try FileHandle(forWritingTo:url)
        case "part":
            guard let handle, value.utf8.count <= 524288, let data = Data(base64Encoded:value), !data.isEmpty,
                  total + data.count < 17 * 1024 * 1024 * 1024 else { throw Failure.invalidRequest }
            try handle.write(contentsOf:data)
            total += data.count
        case "end":
            guard let handle, let file, total > 0 else { throw Failure.invalidRequest }
            try handle.close()
            self.handle = nil
            self.file = nil
            self.total = 0
            return file
        case "cancel": cancel()
        default: throw Failure.invalidRequest
        }
        return nil
    }
}

/// This request runs inside Vision on this device. No API credentials are used.
enum LocalText {
    static func read(_ value:Any, reply:@escaping(Any?,String?)->Void) {
        guard let encoded=value as? String, encoded.hasPrefix("/9j/") || encoded.hasPrefix("iVBORw0KGgo") else {return reply(nil,"请使用 JPEG 或 PNG 图片")}
        guard encoded.utf8.count<16000000 else {return reply(nil,"图片过大，请缩小识别区域")}
        DispatchQueue.global(qos:.userInitiated).async {
            guard let data=Data(base64Encoded:encoded) else {return DispatchQueue.main.async{reply(nil,"图片读取失败")}}
            let recognize=VNRecognizeTextRequest()
            recognize.recognitionLevel = .accurate
            recognize.recognitionLanguages = ["zh-Hans","en-US"]
            recognize.usesLanguageCorrection = false
            do {
                try VNImageRequestHandler(data:data,options:[:]).perform([recognize])
                let lines=(recognize.results ?? []).compactMap{$0.topCandidates(1).first?.string}
                let text=String(lines.joined(separator:"\n").prefix(100000))
                DispatchQueue.main.async { reply(text,nil) }
            } catch { DispatchQueue.main.async{reply(nil,"本机文字识别暂不可用")} }
        }
    }
}

enum Vault {
    private static var lookup:[String:Any] {
        [kSecClass as String:kSecClassGenericPassword,
         kSecAttrService as String:(Bundle.main.bundleIdentifier ?? "ydx")+".provider",
         kSecAttrAccount as String:"primary"]
    }
    static func perform(_ input:[String:String])->String? {
        let url=input["url"] ?? ""
        switch input["action"] {
        case "read":
            var query=lookup
            query[kSecReturnData as String]=true
            query[kSecMatchLimit as String]=kSecMatchLimitOne
            var item:CFTypeRef?
            guard SecItemCopyMatching(query as CFDictionary,&item)==errSecSuccess,
                  let data=item as? Data,let saved=try? JSONDecoder().decode([String:String].self,from:data),
                  !url.isEmpty,saved["url"]==url else { return "" }
            return saved["value"]
        case "save":
            guard URL(string:url)?.scheme=="https",let value=input["value"],!value.isEmpty,value.count<=4096,
                  let data=try? JSONEncoder().encode(["value":value,"url":url]) else {return nil}
            let update:[String:Any]=[kSecValueData as String:data,kSecAttrAccessible as String:kSecAttrAccessibleWhenUnlockedThisDeviceOnly]
            let rc=SecItemUpdate(lookup as CFDictionary,update as CFDictionary)
            if rc==errSecItemNotFound {
                return SecItemAdd(lookup.merging(update){_,v in v} as CFDictionary,nil)==errSecSuccess ? "ok":nil
            }
            return rc==errSecSuccess ? "ok":nil
        case "delete":
            let rc=SecItemDelete(lookup as CFDictionary)
            return (rc==errSecSuccess || rc==errSecItemNotFound) ? "ok":nil
        default:return nil
        }
    }
}

