import Foundation
import ActivityKit
struct FocusRecord: ActivityAttributes {
    struct ContentState: Codable, Hashable { let end: Date }
    let since: Date
}

