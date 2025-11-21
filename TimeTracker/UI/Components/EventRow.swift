//
//  EventRow.swift
//  TimeTracker
//
//  Individual event row component
//

import SwiftUI

/// Displays a single event in a list
struct EventRow: View {
    let event: BaseEvent
    let onComplete: () -> Void
    let onPause: () -> Void
    let onResume: () -> Void

    var body: some View {
        HStack(spacing: 12) {
            // Icon
            Image(systemName: iconName)
                .font(.title2)
                .foregroundStyle(iconColor)
                .frame(width: 40)

            // Content
            VStack(alignment: .leading, spacing: 4) {
                Text(event.title)
                    .font(.headline)

                if let description = event.eventDescription {
                    Text(description)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }

                HStack(spacing: 8) {
                    // State badge
                    stateBadge

                    Spacer()

                    // Time display
                    timeDisplay
                }
            }

            Spacer()

            // Actions
            if event.state == .active || event.state == .pending {
                actionButtons
            }
        }
        .padding(.vertical, 8)
    }

    // MARK: - Subviews

    private var stateBadge: some View {
        Text(event.state.displayName)
            .font(.caption2)
            .fontWeight(.semibold)
            .padding(.horizontal, 8)
            .padding(.vertical, 4)
            .background(stateColor.opacity(0.2))
            .foregroundStyle(stateColor)
            .clipShape(Capsule())
    }

    private var timeDisplay: some View {
        Group {
            if event.timingType == .countdown {
                if let remaining = event.remainingTime, remaining > 0 {
                    Text(event.formattedRemainingTime)
                        .font(.system(.title3, design: .monospaced))
                        .fontWeight(.bold)
                        .foregroundStyle(.primary)
                } else {
                    Text("00:00")
                        .font(.system(.title3, design: .monospaced))
                        .fontWeight(.bold)
                        .foregroundStyle(.red)
                }
            } else {
                Text(event.triggerDate, style: .relative)
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
        }
    }

    private var actionButtons: some View {
        HStack(spacing: 8) {
            if event.state == .paused {
                Button {
                    onResume()
                } label: {
                    Image(systemName: "play.fill")
                        .font(.caption)
                        .foregroundStyle(.blue)
                }
                .buttonStyle(.borderless)
            } else if event.timingType == .countdown && event.state == .active {
                Button {
                    onPause()
                } label: {
                    Image(systemName: "pause.fill")
                        .font(.caption)
                        .foregroundStyle(.orange)
                }
                .buttonStyle(.borderless)
            }

            Button {
                onComplete()
            } label: {
                Image(systemName: "checkmark.circle.fill")
                    .font(.caption)
                    .foregroundStyle(.green)
            }
            .buttonStyle(.borderless)
        }
    }

    // MARK: - Computed Properties

    private var iconName: String {
        switch event.timingType {
        case .countdown:
            return "timer"
        case .scheduled:
            return event.isRecurring ? "repeat.circle" : "calendar.badge.clock"
        }
    }

    private var iconColor: Color {
        switch event.state {
        case .active:
            return .blue
        case .pending:
            return .gray
        case .triggered:
            return .orange
        case .completed:
            return .green
        case .paused:
            return .yellow
        case .cancelled:
            return .red
        }
    }

    private var stateColor: Color {
        switch event.state {
        case .active:
            return .blue
        case .pending:
            return .gray
        case .triggered:
            return .orange
        case .completed:
            return .green
        case .paused:
            return .yellow
        case .cancelled:
            return .red
        }
    }
}

// MARK: - Preview

#Preview {
    List {
        EventRow(
            event: .countdown(title: "Cooking Timer", duration: 300),
            onComplete: {},
            onPause: {},
            onResume: {}
        )

        EventRow(
            event: .scheduled(
                title: "Take Medicine",
                triggerDate: Date().addingTimeInterval(3600),
                isRecurring: true
            ),
            onComplete: {},
            onPause: {},
            onResume: {}
        )
    }
}
