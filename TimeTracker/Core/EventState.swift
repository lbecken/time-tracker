//
//  EventState.swift
//  TimeTracker
//
//  State management for timing events
//

import Foundation

/// Lifecycle state of a timing event
enum EventState: String, Codable {
    /// Event is scheduled but not yet active
    case pending

    /// Event is currently running/active
    case active

    /// Event has been triggered
    case triggered

    /// Event has been completed
    case completed

    /// Event has been paused
    case paused

    /// Event has been cancelled
    case cancelled

    var displayName: String {
        switch self {
        case .pending:
            return "Pending"
        case .active:
            return "Active"
        case .triggered:
            return "Triggered"
        case .completed:
            return "Completed"
        case .paused:
            return "Paused"
        case .cancelled:
            return "Cancelled"
        }
    }

    var color: String {
        switch self {
        case .pending:
            return "gray"
        case .active:
            return "blue"
        case .triggered:
            return "orange"
        case .completed:
            return "green"
        case .paused:
            return "yellow"
        case .cancelled:
            return "red"
        }
    }
}
