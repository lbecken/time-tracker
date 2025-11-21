//
//  BackgroundTaskService.swift
//  TimeTracker
//
//  Manages background task execution for the app
//

import Foundation
import BackgroundTasks

/// Manages background tasks for event processing
/// Ensures events trigger even when app is not running
@MainActor
class BackgroundTaskService {
    // MARK: - Constants

    static let backgroundRefreshTaskIdentifier = "com.timetracker.refresh"
    static let backgroundProcessingTaskIdentifier = "com.timetracker.processing"

    // MARK: - Properties

    private var isRegistered = false

    // MARK: - Registration

    /// Register background task handlers
    func registerTasks() async {
        guard !isRegistered else { return }

        // Register background refresh task
        BGTaskScheduler.shared.register(
            forTaskWithIdentifier: Self.backgroundRefreshTaskIdentifier,
            using: nil
        ) { task in
            Task { @MainActor in
                await self.handleBackgroundRefresh(task: task as! BGAppRefreshTask)
            }
        }

        // Register background processing task
        BGTaskScheduler.shared.register(
            forTaskWithIdentifier: Self.backgroundProcessingTaskIdentifier,
            using: nil
        ) { task in
            Task { @MainActor in
                await self.handleBackgroundProcessing(task: task as! BGProcessingTask)
            }
        }

        isRegistered = true

        // Schedule initial tasks
        await scheduleBackgroundTasks()
    }

    /// Schedule background tasks
    func scheduleBackgroundTasks() async {
        await scheduleBackgroundRefresh()
        await scheduleBackgroundProcessing()
    }

    // MARK: - Background Refresh

    private func scheduleBackgroundRefresh() async {
        let request = BGAppRefreshTaskRequest(identifier: Self.backgroundRefreshTaskIdentifier)
        request.earliestBeginDate = Date(timeIntervalSinceNow: 15 * 60) // 15 minutes

        do {
            try BGTaskScheduler.shared.submit(request)
            print("✅ Background refresh scheduled")
        } catch {
            print("❌ Failed to schedule background refresh: \(error)")
        }
    }

    private func handleBackgroundRefresh(task: BGAppRefreshTask) async {
        print("🔄 Background refresh task started")

        // Schedule next refresh
        await scheduleBackgroundRefresh()

        // Set expiration handler
        task.expirationHandler = {
            print("⏰ Background refresh task expired")
            task.setTaskCompleted(success: false)
        }

        // Perform refresh work
        do {
            // Here you would:
            // 1. Check for upcoming events
            // 2. Update notifications
            // 3. Sync with remote server (future feature)

            print("✅ Background refresh completed")
            task.setTaskCompleted(success: true)
        } catch {
            print("❌ Background refresh failed: \(error)")
            task.setTaskCompleted(success: false)
        }
    }

    // MARK: - Background Processing

    private func scheduleBackgroundProcessing() async {
        let request = BGProcessingTaskRequest(identifier: Self.backgroundProcessingTaskIdentifier)
        request.earliestBeginDate = Date(timeIntervalSinceNow: 60 * 60) // 1 hour
        request.requiresNetworkConnectivity = false
        request.requiresExternalPower = false

        do {
            try BGTaskScheduler.shared.submit(request)
            print("✅ Background processing scheduled")
        } catch {
            print("❌ Failed to schedule background processing: \(error)")
        }
    }

    private func handleBackgroundProcessing(task: BGProcessingTask) async {
        print("🔄 Background processing task started")

        // Schedule next processing
        await scheduleBackgroundProcessing()

        // Set expiration handler
        task.expirationHandler = {
            print("⏰ Background processing task expired")
            task.setTaskCompleted(success: false)
        }

        // Perform processing work
        do {
            // Here you would:
            // 1. Process completed recurring events
            // 2. Clean up old events
            // 3. Perform analytics (future feature)
            // 4. Sync data (future feature)

            print("✅ Background processing completed")
            task.setTaskCompleted(success: true)
        } catch {
            print("❌ Background processing failed: \(error)")
            task.setTaskCompleted(success: false)
        }
    }

    // MARK: - Testing

    #if DEBUG
    /// Simulate background refresh for testing (call from Xcode debug console)
    /// e -l objc -- (void)[[BGTaskScheduler sharedScheduler] _simulateLaunchForTaskWithIdentifier:@"com.timetracker.refresh"]
    func simulateBackgroundRefresh() {
        print("🧪 Simulating background refresh...")
    }

    /// Simulate background processing for testing
    /// e -l objc -- (void)[[BGTaskScheduler sharedScheduler] _simulateLaunchForTaskWithIdentifier:@"com.timetracker.processing"]
    func simulateBackgroundProcessing() {
        print("🧪 Simulating background processing...")
    }
    #endif
}

// MARK: - Extension for App Delegate

extension BackgroundTaskService {
    /// Call this from AppDelegate when app enters background
    func handleAppDidEnterBackground() async {
        await scheduleBackgroundTasks()
    }

    /// Call this from AppDelegate when app becomes active
    func handleAppDidBecomeActive() async {
        // Cancel any pending tasks since app is now active
        BGTaskScheduler.shared.cancelAllTaskRequests()
    }
}
