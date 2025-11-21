//
//  AppEntry.swift
//  TimeTracker
//
//  Main app entry point
//

import SwiftUI
import SwiftData
import UserNotifications

/// Main app structure
@main
struct TimeTrackerApp: App {
    // MARK: - State

    @UIApplicationDelegateAdaptor(AppDelegate.self) private var appDelegate

    // MARK: - Services

    @StateObject private var timingEngine: TimingEngine

    // MARK: - Initialization

    init() {
        // Initialize services
        let dataManager = try! SwiftDataManager()
        let notificationService = NotificationService()
        let backgroundTaskService = BackgroundTaskService()

        // Initialize timing engine
        let engine = TimingEngine(
            dataManager: dataManager,
            notificationService: notificationService,
            backgroundTaskService: backgroundTaskService
        )

        _timingEngine = StateObject(wrappedValue: engine)
    }

    // MARK: - Scene

    var body: some Scene {
        WindowGroup {
            EventListView(timingEngine: timingEngine)
                .modelContainer(for: [TimerEventEntity.self])
                .task {
                    // Request notification permissions on launch
                    try? await timingEngine.notificationService.requestAuthorization()
                }
        }
    }
}

// MARK: - App Delegate

class AppDelegate: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    var backgroundTaskService: BackgroundTaskService?

    func application(
        _ application: UIApplication,
        didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
    ) -> Bool {
        // Set up notification delegate
        UNUserNotificationCenter.current().delegate = self

        // Initialize background task service
        backgroundTaskService = BackgroundTaskService()
        Task { @MainActor in
            await backgroundTaskService?.registerTasks()
        }

        return true
    }

    // MARK: - Background Tasks

    func applicationDidEnterBackground(_ application: UIApplication) {
        Task { @MainActor in
            await backgroundTaskService?.handleAppDidEnterBackground()
        }
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        Task { @MainActor in
            await backgroundTaskService?.handleAppDidBecomeActive()
        }

        // Clear badge count
        UIApplication.shared.applicationIconBadgeNumber = 0
    }

    // MARK: - Notification Delegate

    /// Handle notification when app is in foreground
    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        willPresent notification: UNNotification,
        withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
    ) {
        // Show notification even when app is in foreground
        completionHandler([.banner, .sound, .badge])
    }

    /// Handle notification tap
    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        didReceive response: UNNotificationResponse,
        withCompletionHandler completionHandler: @escaping () -> Void
    ) {
        let userInfo = response.notification.request.content.userInfo

        // Extract event ID
        guard let eventIdString = userInfo["eventId"] as? String,
              let eventId = UUID(uuidString: eventIdString) else {
            completionHandler()
            return
        }

        // Handle action
        Task { @MainActor in
            // Here you would route to the specific event
            // or perform actions based on the notification action
            switch response.actionIdentifier {
            case "COMPLETE_ACTION":
                print("User tapped Complete for event: \(eventId)")
                // Call timingEngine.completeEvent(eventId)

            case "SNOOZE_ACTION":
                print("User tapped Snooze for event: \(eventId)")
                // Create new event 5 minutes from now

            case "CANCEL_ACTION":
                print("User tapped Cancel for event: \(eventId)")
                // Call timingEngine.deleteEvent(eventId)

            case UNNotificationDefaultActionIdentifier:
                print("User tapped notification for event: \(eventId)")
                // Navigate to event detail

            default:
                break
            }

            completionHandler()
        }
    }
}
