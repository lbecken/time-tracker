//
//  TimingType.swift
//  TimeTracker
//
//  Core timing types for the timing engine
//

import Foundation

/// Defines the type of timing for an event
enum TimingType: String, Codable, CaseIterable {
    /// Countdown timer (e.g., 5 minutes from now)
    case countdown

    /// Scheduled for specific date/time (e.g., 2:30 PM today)
    case scheduled

    var displayName: String {
        switch self {
        case .countdown:
            return "Countdown"
        case .scheduled:
            return "Scheduled"
        }
    }

    var icon: String {
        switch self {
        case .countdown:
            return "timer"
        case .scheduled:
            return "calendar.badge.clock"
        }
    }
}
