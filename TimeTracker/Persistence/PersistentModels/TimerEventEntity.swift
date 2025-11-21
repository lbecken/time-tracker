//
//  TimerEventEntity.swift
//  TimeTracker
//
//  SwiftData model for persisting events
//

import Foundation
import SwiftData

/// SwiftData model for persisting timer events
/// Stores the serialized event data along with indexable fields
@Model
final class TimerEventEntity {
    /// Unique identifier (indexed for lookups)
    @Attribute(.unique) var id: UUID

    /// Plugin identifier for filtering
    var pluginIdentifier: String

    /// Encoded event data (BaseEvent as JSON)
    @Attribute(.externalStorage) var encodedEventData: Data

    /// Next trigger date (indexed for efficient queries)
    var nextTriggerDate: Date

    /// Current state (indexed for filtering active events)
    var state: String

    /// Title for quick display
    var title: String

    /// Timing type
    var timingType: String

    /// Created date
    var createdAt: Date

    /// Modified date
    var modifiedAt: Date

    init(
        id: UUID,
        pluginIdentifier: String,
        encodedEventData: Data,
        nextTriggerDate: Date,
        state: String,
        title: String,
        timingType: String,
        createdAt: Date,
        modifiedAt: Date
    ) {
        self.id = id
        self.pluginIdentifier = pluginIdentifier
        self.encodedEventData = encodedEventData
        self.nextTriggerDate = nextTriggerDate
        self.state = state
        self.title = title
        self.timingType = timingType
        self.createdAt = createdAt
        self.modifiedAt = modifiedAt
    }

    /// Create entity from BaseEvent
    static func from(_ event: BaseEvent) throws -> TimerEventEntity {
        let encoder = JSONEncoder()
        encoder.dateEncodingStrategy = .iso8601
        let encodedData = try encoder.encode(event)

        return TimerEventEntity(
            id: event.id,
            pluginIdentifier: event.pluginIdentifier,
            encodedEventData: encodedData,
            nextTriggerDate: event.triggerDate,
            state: event.state.rawValue,
            title: event.title,
            timingType: event.timingType.rawValue,
            createdAt: event.createdAt,
            modifiedAt: event.modifiedAt
        )
    }

    /// Convert entity to BaseEvent
    func toEvent() throws -> BaseEvent {
        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .iso8601
        return try decoder.decode(BaseEvent.self, from: encodedEventData)
    }
}
