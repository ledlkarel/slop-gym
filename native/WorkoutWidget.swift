import ActivityKit
import SwiftUI
import WidgetKit

private let mint = Color(red: 0.48, green: 0.84, blue: 0.64)
private let workoutURL = URL(string: "cz.osobni.slopgym://workout")
private typealias Context = ActivityViewContext<WorkoutAttributes>

private extension ActivityViewContext where Attributes == WorkoutAttributes {
  var resting: Bool { !isStale && state.restUntil > max(state.start, Date()) }
  var symbol: String { resting ? "timer" : "dumbbell.fill" }
}

private struct WorkoutClock: View {
  let context: Context
  var compact = false

  var body: some View {
    Group {
      if context.resting {
        Text(timerInterval: context.state.start...context.state.restUntil, countsDown: true)
      } else {
        Text(context.state.start, style: .timer)
      }
    }
    .font(.system(size: compact ? 15 : 30, weight: .semibold, design: .rounded))
    .monospacedDigit()
    .multilineTextAlignment(.trailing)
    .lineLimit(1)
    .minimumScaleFactor(0.65)
    .foregroundStyle(mint)
    .frame(width: compact ? 54 : 100)
  }
}

private struct WorkoutPanel: View {
  let context: Context

  var body: some View {
    HStack(spacing: 8) {
      VStack(alignment: .leading, spacing: 5) {
        Label(context.state.subtitle, systemImage: "dumbbell.fill")
          .font(.subheadline.weight(.semibold))
          .foregroundStyle(mint)
        Text(context.state.title)
          .font(.headline)
          .lineLimit(2)
        if !context.state.detail.isEmpty {
          Text(context.state.detail)
            .font(.subheadline.weight(.medium))
            .foregroundStyle(.white.opacity(0.8))
            .lineLimit(1)
            .minimumScaleFactor(0.8)
        }
      }
      Spacer(minLength: 0)
      VStack(alignment: .trailing, spacing: 2) {
        Label(context.resting ? "Rest" : "Workout", systemImage: "timer")
          .font(.caption.weight(.medium))
          .foregroundStyle(.white.opacity(0.75))
        WorkoutClock(context: context)
        if context.resting {
          HStack(spacing: 4) {
            Image(systemName: "stopwatch")
            Text(context.state.start, style: .timer)
              .monospacedDigit()
              .multilineTextAlignment(.trailing)
              .frame(width: 58)
          }
          .font(.caption)
          .foregroundStyle(.white.opacity(0.8))
          .accessibilityLabel("Workout time")
        }
      }
    }
    .foregroundStyle(.white)
  }
}

@main
struct WorkoutWidget: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: WorkoutAttributes.self) { context in
      WorkoutPanel(context: context)
        .padding(16)
        .activityBackgroundTint(Color(white: 0.095))
        .activitySystemActionForegroundColor(mint)
        .widgetURL(workoutURL)
    } dynamicIsland: { context in
      DynamicIsland {
        DynamicIslandExpandedRegion(.bottom) {
          WorkoutPanel(context: context)
            .padding(.horizontal, 6)
            .padding(.bottom, 6)
        }
      } compactLeading: {
        Image(systemName: context.symbol).foregroundStyle(mint)
      } compactTrailing: {
        WorkoutClock(context: context, compact: true)
      } minimal: {
        if context.resting {
          WorkoutClock(context: context, compact: true)
            .scaleEffect(0.65)
            .frame(width: 35)
        } else {
          Image(systemName: context.symbol).foregroundStyle(mint)
        }
      }
      .widgetURL(workoutURL)
      .keylineTint(mint)
    }
  }
}
