//
//  TimingEngine.swift
//  TimeTracker
//
//  Core timing engine - manages all events and triggers
//  Single source of truth for all timing operations
//

import Foundation
import Combine

/// Main timing engine that manages all events
/// Responsibilities:
/// - Track active countdown and scheduled events
/// - Trigger events at the appropriate time
/// - Handle event lifecycle (start, pause, resume, complete, cancel)
/// - Persist events across app restarts
/// - Coordinate with NotificationService and BackgroundTaskService
@MainActor
class TimingEngine: ObservableObject {
    // MARK: - Published Properties

    @Published private(set) var events: [BaseEvent] = []
    @Published private(set) var activeEvents: [BaseEvent] = []

    // MARK: - Private Properties

    private var timers: [UUID: AnyCancellable] = [:]
    private let dataManager: SwiftDataManager
    private let notificationService: NotificationService
    private let backgroundTaskService: BackgroundTaskService

    // MARK: - Initialization

    init(
        dataManager: SwiftDataManager,
        notificationService: NotificationService,
        backgroundTaskService: BackgroundTaskService
    ) {
        self.dataManager = dataManager
        self.notificationService = notificationService
        self.backgroundTaskService = backgroundTaskService
    }

    // MARK: - Lifecycle

    /// Start the engine - load persisted events and start timers
    func start() async throws {
        // Load events from persistence
        events = try await dataManager.loadEvents()

        // Update active events
        updateActiveEvents()

        // Start timers for active countdown events
        for event in activeEvents where event.timingType == .countdown {
            startTimer(for: event)
        }

        // Schedule notifications for scheduled events
        for event in activeEvents where event.timingType == .scheduled {
            try await scheduleNotification(for: event)
        }

        // Register background tasks
        await backgroundTaskService.registerTasks()
    }

    /// Stop the engine - clean up timers
    func stop() {
        // Cancel all timers
        timers.values.forEach { $0.cancel() }
        timers.removeAll()
    }

    // MARK: - Event Management

    /// Add a new event
    func addEvent(_ event: BaseEvent) async throws {
        var newEvent = event
        newEvent.modifiedAt = Date()

        // Add to in-memory collection
        events.append(newEvent)
        updateActiveEvents()

        // Persist
        try await dataManager.saveEvent(newEvent)

        // Start timer or schedule notification
        if newEvent.state == .active || newEvent.state == .pending {
            if newEvent.timingType == .countdown {
                startTimer(for: newEvent)
            } else {
                try await scheduleNotification(for: newEvent)
            }
        }
    }

    /// Update an existing event
    func updateEvent(_ event: BaseEvent) async throws {
        guard let index = events.firstIndex(where: { $0.id == event.id }) else {
            throw TimingEngineError.eventNotFound
        }

        var updatedEvent = event
        updatedEvent.modifiedAt = Date()

        events[index] = updatedEvent
        updateActiveEvents()

        // Persist
        try await dataManager.updateEvent(updatedEvent)

        // Restart timer or reschedule notification
        cancelTimer(for: updatedEvent.id)
        await notificationService.cancelNotification(for: updatedEvent.id)

        if updatedEvent.state == .active || updatedEvent.state == .pending {
            if updatedEvent.timingType == .countdown {
                startTimer(for: updatedEvent)
            } else {
                try await scheduleNotification(for: updatedEvent)
            }
        }
    }

    /// Delete an event
    func deleteEvent(_ eventId: UUID) async throws {
        guard let index = events.firstIndex(where: { $0.id == eventId }) else {
            throw TimingEngineError.eventNotFound
        }

        let event = events[index]

        // Cancel timer/notification
        cancelTimer(for: eventId)
        await notificationService.cancelNotification(for: eventId)

        // Remove from collection
        events.remove(at: index)
        updateActiveEvents()

        // Delete from persistence
        try await dataManager.deleteEvent(eventId)

        // Call onCancel hook
        try await event.onCancel()
    }

    /// Complete an event
    func completeEvent(_ eventId: UUID) async throws {
        guard let index = events.firstIndex(where: { $0.id == eventId }) else {
            throw TimingEngineError.eventNotFound
        }

        var event = events[index]

        // Call onComplete hook
        try await event.onComplete()

        // Handle recurring events
        if event.isRecurring, let recurrenceRule = event.recurrenceRule {
            // Calculate next occurrence
            if let nextDate = recurrenceRule.nextOccurrence(after: event.triggerDate) {
                event.triggerDate = nextDate
                event.state = .pending
                try await updateEvent(event)
                return
            }
        }

        // Mark as completed
        event.state = .completed
        event.modifiedAt = Date()

        events[index] = event
        updateActiveEvents()

        // Cancel timer/notification
        cancelTimer(for: eventId)
        await notificationService.cancelNotification(for: eventId)

        // Persist
        try await dataManager.updateEvent(event)
    }

    /// Pause an event (countdown timers only)
    func pauseEvent(_ eventId: UUID) async throws {
        guard let index = events.firstIndex(where: { $0.id == eventId }) else {
            throw TimingEngineError.eventNotFound
        }

        var event = events[index]

        guard event.timingType == .countdown else {
            throw TimingEngineError.cannotPauseScheduledEvent
        }

        guard event.state == .active else {
            throw TimingEngineError.invalidStateTransition
        }

        // Calculate remaining time and update trigger date
        let remaining = event.triggerDate.timeIntervalSinceNow
        event.state = .paused
        event.pluginData["remainingTime"] = AnyCodable(remaining)
        event.modifiedAt = Date()

        events[index] = event
        updateActiveEvents()

        // Cancel timer
        cancelTimer(for: eventId)

        // Persist
        try await dataManager.updateEvent(event)

        // Call onPause hook
        try await event.onPause()
    }

    /// Resume a paused event
    func resumeEvent(_ eventId: UUID) async throws {
        guard let index = events.firstIndex(where: { $0.id == eventId }) else {
            throw TimingEngineError.eventNotFound
        }

        var event = events[index]

        guard event.state == .paused else {
            throw TimingEngineError.invalidStateTransition
        }

        // Restore remaining time
        guard let remainingTimeValue = event.pluginData["remainingTime"],
              let remaining = remainingTimeValue.value as? TimeInterval else {
            throw TimingEngineError.missingRemainingTime
        }

        event.triggerDate = Date().addingTimeInterval(remaining)
        event.state = .active
        event.pluginData.removeValue(forKey: "remainingTime")
        event.modifiedAt = Date()

        events[index] = event
        updateActiveEvents()

        // Restart timer
        startTimer(for: event)

        // Persist
        try await dataManager.updateEvent(event)

        // Call onResume hook
        try await event.onResume()
    }

    // MARK: - Private Methods

    private func updateActiveEvents() {
        activeEvents = events.filter { event in
            event.state == .active || event.state == .pending
        }
    }

    private func startTimer(for event: BaseEvent) {
        let timeInterval = event.triggerDate.timeIntervalSinceNow

        guard timeInterval > 0 else {
            // Already expired, trigger immediately
            Task { await triggerEvent(event.id) }
            return
        }

        // Create a publisher that fires at the trigger date
        let timer = Timer.publish(every: timeInterval, on: .main, in: .common)
            .autoconnect()
            .first()
            .sink { [weak self] _ in
                Task { @MainActor in
                    await self?.triggerEvent(event.id)
                }
            }

        timers[event.id] = timer
    }

    private func cancelTimer(for eventId: UUID) {
        timers[eventId]?.cancel()
        timers.removeValue(forKey: eventId)
    }

    private func triggerEvent(_ eventId: UUID) async {
        guard let index = events.firstIndex(where: { $0.id == eventId }) else {
            return
        }

        var event = events[index]

        // Update state
        event.state = .triggered
        event.modifiedAt = Date()

        events[index] = event
        updateActiveEvents()

        // Persist
        try? await dataManager.updateEvent(event)

        // Call onTrigger hook
        try? await event.onTrigger()

        // Show notification
        await notificationService.showNotification(for: event)

        // Auto-complete if not recurring
        if !event.isRecurring {
            try? await completeEvent(eventId)
        }
    }

    private func scheduleNotification(for event: BaseEvent) async throws {
        try await notificationService.scheduleNotification(for: event)
    }
}

// MARK: - Errors

enum TimingEngineError: LocalizedError {
    case eventNotFound
    case cannotPauseScheduledEvent
    case invalidStateTransition
    case missingRemainingTime

    var errorDescription: String? {
        switch self {
        case .eventNotFound:
            return "Event not found"
        case .cannotPauseScheduledEvent:
            return "Cannot pause scheduled events, only countdown timers"
        case .invalidStateTransition:
            return "Invalid state transition"
        case .missingRemainingTime:
            return "Missing remaining time data for paused event"
        }
    }
}
