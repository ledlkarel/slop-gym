import ActivityKit
import Foundation
import UIKit

@objc(WorkoutActivity)
final class WorkoutActivity: NSObject {
  private typealias Workout = Activity<WorkoutAttributes>
  private var pending: Task<Void, Never>?
  private var started: Date?

  @MainActor private lazy var chime = RestChime()

  @objc static func requiresMainQueueSetup() -> Bool { false }

  // React Native calls the module on a serial queue. Keep updates ordered even
  // across ActivityKit suspension points (e.g. skip immediately after a set).
  @objc func sync(_ payload: String) {
    let previous = pending
    pending = Task { @MainActor in
      await previous?.value
      do {
        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .millisecondsSince1970
        let state = try decoder.decode(WorkoutAttributes.ContentState?.self, from: Data(payload.utf8))
        chime.sync(until: state?.restUntil)
        try await reconcile(state)
      } catch {
        NSLog("Slop Gym Live Activity: %@", error.localizedDescription)
      }
    }
  }

  @MainActor
  private func reconcile(_ state: WorkoutAttributes.ContentState?) async throws {
    var current: Workout?
    for activity in Workout.activities {
      if current == nil, activity.attributes.start == state?.start,
         activity.activityState == .active || activity.activityState == .stale {
        current = activity
      } else {
        await activity.end(nil, dismissalPolicy: .immediate)
      }
    }
    guard let state else {
      started = nil
      return
    }

    // WidgetKit stops the timer at zero. iOS may defer the stale layout
    // while suspended, so clear the deadline on the next foreground sync too.
    let expiry = state.restUntil > Date() ? state.restUntil : nil
    let content = ActivityContent(state: state, staleDate: expiry)
    if let current {
      started = state.start
      if current.content.state != state || current.content.staleDate != expiry {
        await current.update(content)
      }
    } else if started != state.start, ActivityAuthorizationInfo().areActivitiesEnabled,
              UIApplication.shared.applicationState == .active {
      // Respect a swipe to dismiss this workout's activity.
      _ = try Workout.request(attributes: WorkoutAttributes(start: state.start), content: content)
      started = state.start
    }
  }
}
