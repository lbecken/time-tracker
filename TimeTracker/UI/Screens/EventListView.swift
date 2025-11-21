//
//  EventListView.swift
//  TimeTracker
//
//  Main event list screen
//

import SwiftUI

/// Main screen displaying all timer events
struct EventListView: View {
    @StateObject private var viewModel: EventListViewModel
    @State private var showingAddEvent = false
    @State private var showingQuickTimer = false

    init(timingEngine: TimingEngine) {
        _viewModel = StateObject(wrappedValue: EventListViewModel(timingEngine: timingEngine))
    }

    var body: some View {
        NavigationStack {
            ZStack {
                if viewModel.isLoading {
                    ProgressView("Loading events...")
                } else if viewModel.events.isEmpty {
                    emptyState
                } else {
                    eventList
                }
            }
            .navigationTitle("Time Tracker")
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Menu {
                        Button {
                            showingQuickTimer = true
                        } label: {
                            Label("Quick Timer", systemImage: "timer")
                        }

                        Button {
                            showingAddEvent = true
                        } label: {
                            Label("Scheduled Event", systemImage: "calendar.badge.plus")
                        }
                    } label: {
                        Image(systemName: "plus.circle.fill")
                            .font(.title3)
                    }
                }
            }
            .sheet(isPresented: $showingQuickTimer) {
                QuickTimerSheet { title, duration in
                    await viewModel.createCountdownTimer(
                        title: title,
                        duration: duration
                    )
                    showingQuickTimer = false
                }
            }
            .sheet(isPresented: $showingAddEvent) {
                AddEventSheet { title, date, description in
                    await viewModel.createScheduledEvent(
                        title: title,
                        triggerDate: date,
                        description: description
                    )
                    showingAddEvent = false
                }
            }
            .alert("Error", isPresented: $viewModel.showError) {
                Button("OK", role: .cancel) {}
            } message: {
                if let errorMessage = viewModel.errorMessage {
                    Text(errorMessage)
                }
            }
        }
        .task {
            await viewModel.onAppear()
        }
    }

    // MARK: - Subviews

    private var emptyState: some View {
        VStack(spacing: 20) {
            Image(systemName: "timer")
                .font(.system(size: 60))
                .foregroundStyle(.secondary)

            Text("No Events")
                .font(.title2)
                .fontWeight(.semibold)

            Text("Tap + to create your first timer or event")
                .font(.subheadline)
                .foregroundStyle(.secondary)
                .multilineTextAlignment(.center)

            Button {
                showingQuickTimer = true
            } label: {
                Label("Create Quick Timer", systemImage: "timer.circle.fill")
                    .font(.headline)
                    .padding()
                    .background(.blue)
                    .foregroundStyle(.white)
                    .clipShape(RoundedRectangle(cornerRadius: 12))
            }
        }
        .padding()
    }

    private var eventList: some View {
        List {
            // Active Events
            if !viewModel.activeEvents.isEmpty {
                Section("Active") {
                    ForEach(viewModel.activeEvents) { event in
                        EventRow(
                            event: event,
                            onComplete: {
                                Task {
                                    await viewModel.completeEvent(event)
                                }
                            },
                            onPause: {
                                Task {
                                    await viewModel.pauseEvent(event)
                                }
                            },
                            onResume: {
                                Task {
                                    await viewModel.resumeEvent(event)
                                }
                            }
                        )
                        .swipeActions(edge: .trailing, allowsFullSwipe: false) {
                            Button(role: .destructive) {
                                Task {
                                    await viewModel.deleteEvent(event)
                                }
                            } label: {
                                Label("Delete", systemImage: "trash")
                            }

                            Button {
                                Task {
                                    await viewModel.completeEvent(event)
                                }
                            } label: {
                                Label("Complete", systemImage: "checkmark")
                            }
                            .tint(.green)
                        }
                    }
                }
            }

            // Grouped Events by State
            ForEach(viewModel.groupedEvents, id: \.state) { group in
                if group.state != .active { // Already shown above
                    Section(group.state.displayName) {
                        ForEach(group.events) { event in
                            EventRow(
                                event: event,
                                onComplete: {
                                    Task {
                                        await viewModel.completeEvent(event)
                                    }
                                },
                                onPause: {
                                    Task {
                                        await viewModel.pauseEvent(event)
                                    }
                                },
                                onResume: {
                                    Task {
                                        await viewModel.resumeEvent(event)
                                    }
                                }
                            )
                            .swipeActions(edge: .trailing, allowsFullSwipe: true) {
                                Button(role: .destructive) {
                                    Task {
                                        await viewModel.deleteEvent(event)
                                    }
                                } label: {
                                    Label("Delete", systemImage: "trash")
                                }
                            }
                        }
                    }
                }
            }
        }
        .listStyle(.insetGrouped)
    }
}

// MARK: - Quick Timer Sheet

struct QuickTimerSheet: View {
    @Environment(\.dismiss) private var dismiss
    @State private var title = ""
    @State private var minutes = 5
    @State private var seconds = 0

    let onCreate: (String, TimeInterval) async -> Void

    var body: some View {
        NavigationStack {
            Form {
                Section("Timer Details") {
                    TextField("Title", text: $title)

                    Picker("Minutes", selection: $minutes) {
                        ForEach(0..<60) { minute in
                            Text("\(minute)").tag(minute)
                        }
                    }

                    Picker("Seconds", selection: $seconds) {
                        ForEach(0..<60) { second in
                            Text("\(second)").tag(second)
                        }
                    }
                }

                Section {
                    HStack {
                        Text("Total Duration")
                        Spacer()
                        Text("\(minutes)m \(seconds)s")
                            .foregroundStyle(.secondary)
                    }
                }
            }
            .navigationTitle("Quick Timer")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") {
                        dismiss()
                    }
                }

                ToolbarItem(placement: .confirmationAction) {
                    Button("Create") {
                        Task {
                            let duration = TimeInterval(minutes * 60 + seconds)
                            await onCreate(title.isEmpty ? "Timer" : title, duration)
                        }
                    }
                    .disabled(minutes == 0 && seconds == 0)
                }
            }
        }
    }
}

// MARK: - Add Event Sheet

struct AddEventSheet: View {
    @Environment(\.dismiss) private var dismiss
    @State private var title = ""
    @State private var description = ""
    @State private var triggerDate = Date().addingTimeInterval(3600) // 1 hour from now

    let onCreate: (String, Date, String?) async -> Void

    var body: some View {
        NavigationStack {
            Form {
                Section("Event Details") {
                    TextField("Title", text: $title)

                    TextField("Description (optional)", text: $description, axis: .vertical)
                        .lineLimit(3...6)
                }

                Section("Schedule") {
                    DatePicker(
                        "Trigger Time",
                        selection: $triggerDate,
                        in: Date()...
                    )
                }
            }
            .navigationTitle("New Event")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") {
                        dismiss()
                    }
                }

                ToolbarItem(placement: .confirmationAction) {
                    Button("Create") {
                        Task {
                            await onCreate(
                                title.isEmpty ? "Event" : title,
                                triggerDate,
                                description.isEmpty ? nil : description
                            )
                        }
                    }
                }
            }
        }
    }
}

// MARK: - Preview

#Preview {
    let dataManager = try! SwiftDataManager()
    let notificationService = NotificationService()
    let backgroundService = BackgroundTaskService()
    let timingEngine = TimingEngine(
        dataManager: dataManager,
        notificationService: notificationService,
        backgroundTaskService: backgroundService
    )

    return EventListView(timingEngine: timingEngine)
}
