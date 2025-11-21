//
//  BaseEvent.swift
//  TimeTracker
//
//  Base implementation of EventProtocol
//

import Foundation

/// Base concrete implementation of EventProtocol
/// Can be used directly or subclassed for specific event types
struct BaseEvent: EventProtocol {
    let id: UUID
    var title: String
    var eventDescription: String?
    let timingType: TimingType
    var triggerDate: Date
    var state: EventState
    var isRecurring: Bool
    var recurrenceRule: RecurrenceRule?
    let pluginIdentifier: String
    var pluginData: [String: AnyCodable]
    let createdAt: Date
    var modifiedAt: Date

    init(
        id: UUID = UUID(),
        title: String,
        eventDescription: String? = nil,
        timingType: TimingType,
        triggerDate: Date,
        state: EventState = .pending,
        isRecurring: Bool = false,
        recurrenceRule: RecurrenceRule? = nil,
        pluginIdentifier: String = "base",
        pluginData: [String: AnyCodable] = [:],
        createdAt: Date = Date(),
        modifiedAt: Date = Date()
    ) {
        self.id = id
        self.title = title
        self.eventDescription = eventDescription
        self.timingType = timingType
        self.triggerDate = triggerDate
        self.state = state
        self.isRecurring = isRecurring
        self.recurrenceRule = recurrenceRule
        self.pluginIdentifier = pluginIdentifier
        self.pluginData = pluginData
        self.createdAt = createdAt
        self.modifiedAt = modifiedAt
    }

    // MARK: - Convenience Initializers

    /// Create a countdown timer event
    static func countdown(
        title: String,
        duration: TimeInterval,
        pluginIdentifier: String = "base",
        pluginData: [String: AnyCodable] = [:]
    ) -> BaseEvent {
        BaseEvent(
            title: title,
            timingType: .countdown,
            triggerDate: Date().addingTimeInterval(duration),
            state: .active,
            pluginIdentifier: pluginIdentifier,
            pluginData: pluginData
        )
    }

    /// Create a scheduled event
    static func scheduled(
        title: String,
        triggerDate: Date,
        isRecurring: Bool = false,
        recurrenceRule: RecurrenceRule? = nil,
        pluginIdentifier: String = "base",
        pluginData: [String: AnyCodable] = [:]
    ) -> BaseEvent {
        BaseEvent(
            title: title,
            timingType: .scheduled,
            triggerDate: triggerDate,
            state: .pending,
            isRecurring: isRecurring,
            recurrenceRule: recurrenceRule,
            pluginIdentifier: pluginIdentifier,
            pluginData: pluginData
        )
    }
}

// MARK: - Equatable

extension BaseEvent: Equatable {
    static func == (lhs: BaseEvent, rhs: BaseEvent) -> Bool {
        lhs.id == rhs.id
    }
}

// MARK: - Hashable

extension BaseEvent: Hashable {
    func hash(into hasher: inout Hasher) {
        hasher.combine(id)
    }
}
