import ActivityKit
import Foundation

struct WorkoutAttributes: ActivityAttributes {
  let start: Date

  struct ContentState: Codable, Hashable {
    let start: Date
    let restUntil: Date
    let title: String
    let subtitle: String
    let detail: String
  }
}
