//
//  EventProtocol.swift
//  TimeTracker
//
//  Base protocol for all timing events - the core plugin interface
//

import Foundation

/// Protocol that all timing events must conform to
/// This enables the plugin architecture where different event types
/// can have custom behavior while sharing the core timing engine
protocol EventProtocol: Identifiable, Codable, Sendable {
    /// Unique identifier for the event
    var id: UUID { get }

    /// Display title for the event
    var title: String { get set }

    /// Description of the event
    var eventDescription: String? { get set }

    /// Type of timing (countdown vs scheduled)
    var timingType: TimingType { get }

    /// When the event should trigger
    var triggerDate: Date { get set }

    /// Current state of the event
    var state: EventState { get set }

    /// Whether this event recurs
    var isRecurring: Bool { get }

    /// Recurrence rule if recurring
    var recurrenceRule: RecurrenceRule? { get set }

    /// Plugin identifier (e.g., "medicine", "cooking", "exercise")
    var pluginIdentifier: String { get }

    /// Plugin-specific data stored as key-value pairs
    var pluginData: [String: AnyCodable] { get set }

    /// Date the event was created
    var createdAt: Date { get }

    /// Last modified date
    var modifiedAt: Date { get set }

    // MARK: - Action Hooks

    /// Called when the event triggers (reaches scheduled time or countdown finishes)
    func onTrigger() async throws

    /// Called when the event is marked as complete
    func onComplete() async throws

    /// Called when the event is cancelled
    func onCancel() async throws

    /// Called when the event is paused (for countdown timers)
    func onPause() async throws

    /// Called when the event is resumed (for countdown timers)
    func onResume() async throws
}

// MARK: - Default Implementations

extension EventProtocol {
    /// Default implementation - does nothing
    func onTrigger() async throws {
        // Override in specific event types
    }

    /// Default implementation - does nothing
    func onComplete() async throws {
        // Override in specific event types
    }

    /// Default implementation - does nothing
    func onCancel() async throws {
        // Override in specific event types
    }

    /// Default implementation - does nothing
    func onPause() async throws {
        // Override in specific event types
    }

    /// Default implementation - does nothing
    func onResume() async throws {
        // Override in specific event types
    }

    /// Helper to get remaining time for countdown events
    var remainingTime: TimeInterval? {
        guard timingType == .countdown else { return nil }
        let remaining = triggerDate.timeIntervalSinceNow
        return remaining > 0 ? remaining : 0
    }

    /// Helper to check if event is overdue
    var isOverdue: Bool {
        return state == .active && Date() > triggerDate
    }

    /// Helper to format remaining time
    var formattedRemainingTime: String {
        guard let remaining = remainingTime else {
            return "N/A"
        }

        let hours = Int(remaining) / 3600
        let minutes = Int(remaining) / 60 % 60
        let seconds = Int(remaining) % 60

        if hours > 0 {
            return String(format: "%02d:%02d:%02d", hours, minutes, seconds)
        } else {
            return String(format: "%02d:%02d", minutes, seconds)
        }
    }
}
