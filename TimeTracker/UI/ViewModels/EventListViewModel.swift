//
//  EventListViewModel.swift
//  TimeTracker
//
//  ViewModel for the main event list screen
//

import Foundation
import Combine

/// ViewModel for the event list screen
/// Coordinates between UI and TimingEngine
@MainActor
class EventListViewModel: ObservableObject {
    // MARK: - Published Properties

    @Published var events: [BaseEvent] = []
    @Published var activeEvents: [BaseEvent] = []
    @Published var isLoading = false
    @Published var errorMessage: String?
    @Published var showError = false

    // MARK: - Private Properties

    private let timingEngine: TimingEngine
    private var cancellables = Set<AnyCancellable>()
    private var updateTimer: AnyCancellable?

    // MARK: - Initialization

    init(timingEngine: TimingEngine) {
        self.timingEngine = timingEngine

        // Observe engine updates
        timingEngine.$events
            .receive(on: DispatchQueue.main)
            .assign(to: &$events)

        timingEngine.$activeEvents
            .receive(on: DispatchQueue.main)
            .assign(to: &$activeEvents)

        // Start update timer for countdown timers
        startUpdateTimer()
    }

    // MARK: - Lifecycle

    func onAppear() async {
        await loadEvents()
    }

    func onDisappear() {
        stopUpdateTimer()
    }

    // MARK: - Data Loading

    private func loadEvents() async {
        isLoading = true
        defer { isLoading = false }

        do {
            try await timingEngine.start()
        } catch {
            showError(message: "Failed to load events: \(error.localizedDescription)")
        }
    }

    // MARK: - Event Actions

    /// Create a new countdown timer
    func createCountdownTimer(
        title: String,
        duration: TimeInterval,
        description: String? = nil
    ) async {
        do {
            var event = BaseEvent.countdown(
                title: title,
                duration: duration
            )
            event.eventDescription = description

            try await timingEngine.addEvent(event)
        } catch {
            showError(message: "Failed to create timer: \(error.localizedDescription)")
        }
    }

    /// Create a new scheduled event
    func createScheduledEvent(
        title: String,
        triggerDate: Date,
        description: String? = nil,
        isRecurring: Bool = false,
        recurrenceRule: RecurrenceRule? = nil
    ) async {
        do {
            var event = BaseEvent.scheduled(
                title: title,
                triggerDate: triggerDate,
                isRecurring: isRecurring,
                recurrenceRule: recurrenceRule
            )
            event.eventDescription = description

            try await timingEngine.addEvent(event)
        } catch {
            showError(message: "Failed to create event: \(error.localizedDescription)")
        }
    }

    /// Delete an event
    func deleteEvent(_ event: BaseEvent) async {
        do {
            try await timingEngine.deleteEvent(event.id)
        } catch {
            showError(message: "Failed to delete event: \(error.localizedDescription)")
        }
    }

    /// Complete an event
    func completeEvent(_ event: BaseEvent) async {
        do {
            try await timingEngine.completeEvent(event.id)
        } catch {
            showError(message: "Failed to complete event: \(error.localizedDescription)")
        }
    }

    /// Pause an event
    func pauseEvent(_ event: BaseEvent) async {
        do {
            try await timingEngine.pauseEvent(event.id)
        } catch {
            showError(message: "Failed to pause event: \(error.localizedDescription)")
        }
    }

    /// Resume an event
    func resumeEvent(_ event: BaseEvent) async {
        do {
            try await timingEngine.resumeEvent(event.id)
        } catch {
            showError(message: "Failed to resume event: \(error.localizedDescription)")
        }
    }

    // MARK: - Helpers

    /// Get events grouped by state
    var groupedEvents: [(state: EventState, events: [BaseEvent])] {
        let grouped = Dictionary(grouping: events) { $0.state }
        let sortedStates: [EventState] = [.active, .pending, .triggered, .paused, .completed, .cancelled]

        return sortedStates.compactMap { state in
            guard let events = grouped[state], !events.isEmpty else { return nil }
            return (state, events)
        }
    }

    /// Get countdown timers only
    var countdownTimers: [BaseEvent] {
        events.filter { $0.timingType == .countdown }
    }

    /// Get scheduled events only
    var scheduledEvents: [BaseEvent] {
        events.filter { $0.timingType == .scheduled }
    }

    // MARK: - Private Methods

    private func startUpdateTimer() {
        // Update UI every second for countdown timers
        updateTimer = Timer.publish(every: 1.0, on: .main, in: .common)
            .autoconnect()
            .sink { [weak self] _ in
                self?.objectWillChange.send()
            }
    }

    private func stopUpdateTimer() {
        updateTimer?.cancel()
        updateTimer = nil
    }

    private func showError(message: String) {
        errorMessage = message
        showError = true
    }
}
