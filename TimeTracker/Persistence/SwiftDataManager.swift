//
//  SwiftDataManager.swift
//  TimeTracker
//
//  Manages SwiftData persistence for events
//

import Foundation
import SwiftData

/// Manages all SwiftData operations for events
/// Provides async interface for loading, saving, updating, and deleting events
actor SwiftDataManager {
    // MARK: - Properties

    private let modelContainer: ModelContainer
    private let modelContext: ModelContext

    // MARK: - Initialization

    init() throws {
        // Configure schema
        let schema = Schema([
            TimerEventEntity.self
        ])

        // Configure model container
        let modelConfiguration = ModelConfiguration(
            schema: schema,
            isStoredInMemoryOnly: false,
            allowsSave: true
        )

        do {
            modelContainer = try ModelContainer(
                for: schema,
                configurations: [modelConfiguration]
            )
            modelContext = ModelContext(modelContainer)
        } catch {
            print("Failed to create ModelContainer: \(error)")
            throw error
        }
    }

    // MARK: - Event Operations

    /// Load all events from persistence
    func loadEvents() async throws -> [BaseEvent] {
        let descriptor = FetchDescriptor<TimerEventEntity>(
            sortBy: [SortDescriptor(\.nextTriggerDate, order: .forward)]
        )

        let entities = try modelContext.fetch(descriptor)
        return try entities.map { try $0.toEvent() }
    }

    /// Load events by state
    func loadEvents(byState state: EventState) async throws -> [BaseEvent] {
        let predicate = #Predicate<TimerEventEntity> { entity in
            entity.state == state.rawValue
        }

        let descriptor = FetchDescriptor<TimerEventEntity>(
            predicate: predicate,
            sortBy: [SortDescriptor(\.nextTriggerDate, order: .forward)]
        )

        let entities = try modelContext.fetch(descriptor)
        return try entities.map { try $0.toEvent() }
    }

    /// Load events by plugin identifier
    func loadEvents(byPlugin pluginIdentifier: String) async throws -> [BaseEvent] {
        let predicate = #Predicate<TimerEventEntity> { entity in
            entity.pluginIdentifier == pluginIdentifier
        }

        let descriptor = FetchDescriptor<TimerEventEntity>(
            predicate: predicate,
            sortBy: [SortDescriptor(\.nextTriggerDate, order: .forward)]
        )

        let entities = try modelContext.fetch(descriptor)
        return try entities.map { try $0.toEvent() }
    }

    /// Load upcoming events (trigger date in the future)
    func loadUpcomingEvents() async throws -> [BaseEvent] {
        let now = Date()
        let predicate = #Predicate<TimerEventEntity> { entity in
            entity.nextTriggerDate > now &&
            (entity.state == EventState.pending.rawValue || entity.state == EventState.active.rawValue)
        }

        let descriptor = FetchDescriptor<TimerEventEntity>(
            predicate: predicate,
            sortBy: [SortDescriptor(\.nextTriggerDate, order: .forward)]
        )

        let entities = try modelContext.fetch(descriptor)
        return try entities.map { try $0.toEvent() }
    }

    /// Save a new event
    func saveEvent(_ event: BaseEvent) async throws {
        let entity = try TimerEventEntity.from(event)
        modelContext.insert(entity)
        try modelContext.save()
    }

    /// Update an existing event
    func updateEvent(_ event: BaseEvent) async throws {
        // Find existing entity
        let predicate = #Predicate<TimerEventEntity> { entity in
            entity.id == event.id
        }

        let descriptor = FetchDescriptor<TimerEventEntity>(predicate: predicate)
        let entities = try modelContext.fetch(descriptor)

        guard let existingEntity = entities.first else {
            throw SwiftDataError.eventNotFound
        }

        // Update entity
        let updatedEntity = try TimerEventEntity.from(event)
        existingEntity.pluginIdentifier = updatedEntity.pluginIdentifier
        existingEntity.encodedEventData = updatedEntity.encodedEventData
        existingEntity.nextTriggerDate = updatedEntity.nextTriggerDate
        existingEntity.state = updatedEntity.state
        existingEntity.title = updatedEntity.title
        existingEntity.timingType = updatedEntity.timingType
        existingEntity.modifiedAt = updatedEntity.modifiedAt

        try modelContext.save()
    }

    /// Delete an event
    func deleteEvent(_ eventId: UUID) async throws {
        let predicate = #Predicate<TimerEventEntity> { entity in
            entity.id == eventId
        }

        let descriptor = FetchDescriptor<TimerEventEntity>(predicate: predicate)
        let entities = try modelContext.fetch(descriptor)

        guard let entity = entities.first else {
            throw SwiftDataError.eventNotFound
        }

        modelContext.delete(entity)
        try modelContext.save()
    }

    /// Delete all events
    func deleteAllEvents() async throws {
        try modelContext.delete(model: TimerEventEntity.self)
        try modelContext.save()
    }

    /// Get count of events
    func getEventCount() async throws -> Int {
        let descriptor = FetchDescriptor<TimerEventEntity>()
        return try modelContext.fetchCount(descriptor)
    }

    /// Get count of active events
    func getActiveEventCount() async throws -> Int {
        let predicate = #Predicate<TimerEventEntity> { entity in
            entity.state == EventState.active.rawValue ||
            entity.state == EventState.pending.rawValue
        }

        let descriptor = FetchDescriptor<TimerEventEntity>(predicate: predicate)
        return try modelContext.fetchCount(descriptor)
    }
}

// MARK: - Errors

enum SwiftDataError: LocalizedError {
    case eventNotFound
    case saveFailed
    case deleteFailed

    var errorDescription: String? {
        switch self {
        case .eventNotFound:
            return "Event not found in database"
        case .saveFailed:
            return "Failed to save event"
        case .deleteFailed:
            return "Failed to delete event"
        }
    }
}
