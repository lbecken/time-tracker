//
//  NotificationService.swift
//  TimeTracker
//
//  Manages user notifications for events
//

import Foundation
import UserNotifications

/// Manages local notifications for timer events
/// Handles permission requests, scheduling, and displaying notifications
@MainActor
class NotificationService {
    // MARK: - Properties

    private let notificationCenter = UNUserNotificationCenter.current()

    // MARK: - Initialization

    init() {
        setupNotificationCategories()
    }

    // MARK: - Permission

    /// Request notification permission from user
    func requestAuthorization() async throws -> Bool {
        let settings = await notificationCenter.notificationSettings()

        switch settings.authorizationStatus {
        case .authorized:
            return true
        case .notDetermined:
            return try await notificationCenter.requestAuthorization(
                options: [.alert, .sound, .badge, .criticalAlert]
            )
        case .denied, .provisional, .ephemeral:
            return false
        @unknown default:
            return false
        }
    }

    /// Check current notification authorization status
    func checkAuthorizationStatus() async -> UNAuthorizationStatus {
        let settings = await notificationCenter.notificationSettings()
        return settings.authorizationStatus
    }

    // MARK: - Scheduling

    /// Schedule a notification for an event
    func scheduleNotification(for event: BaseEvent) async throws {
        // Ensure we have permission
        let authorized = try await requestAuthorization()
        guard authorized else {
            throw NotificationError.notAuthorized
        }

        // Create notification content
        let content = UNMutableNotificationContent()
        content.title = event.title
        content.body = event.eventDescription ?? "Time's up!"
        content.sound = .default
        content.badge = 1
        content.categoryIdentifier = "TIMER_EVENT"
        content.threadIdentifier = event.pluginIdentifier

        // Add custom data
        content.userInfo = [
            "eventId": event.id.uuidString,
            "pluginIdentifier": event.pluginIdentifier,
            "timingType": event.timingType.rawValue
        ]

        // Create trigger based on timing type
        let trigger: UNNotificationTrigger

        switch event.timingType {
        case .countdown:
            let timeInterval = event.triggerDate.timeIntervalSinceNow
            guard timeInterval > 0 else {
                // Already expired, show immediately
                trigger = UNTimeIntervalNotificationTrigger(timeInterval: 0.1, repeats: false)
                break
            }
            trigger = UNTimeIntervalNotificationTrigger(
                timeInterval: timeInterval,
                repeats: false
            )

        case .scheduled:
            let calendar = Calendar.current
            let components = calendar.dateComponents(
                [.year, .month, .day, .hour, .minute, .second],
                from: event.triggerDate
            )
            trigger = UNCalendarNotificationTrigger(
                dateMatching: components,
                repeats: event.isRecurring
            )
        }

        // Create request
        let request = UNNotificationRequest(
            identifier: event.id.uuidString,
            content: content,
            trigger: trigger
        )

        // Schedule
        try await notificationCenter.add(request)
    }

    /// Cancel notification for an event
    func cancelNotification(for eventId: UUID) async {
        notificationCenter.removePendingNotificationRequests(
            withIdentifiers: [eventId.uuidString]
        )
        notificationCenter.removeDeliveredNotifications(
            withIdentifiers: [eventId.uuidString]
        )
    }

    /// Cancel all notifications
    func cancelAllNotifications() async {
        notificationCenter.removeAllPendingNotificationRequests()
        notificationCenter.removeAllDeliveredNotifications()
    }

    /// Show immediate notification (for triggered events)
    func showNotification(for event: BaseEvent) async {
        let content = UNMutableNotificationContent()
        content.title = event.title
        content.body = event.eventDescription ?? "Event triggered!"
        content.sound = .defaultCritical
        content.badge = 1
        content.categoryIdentifier = "TIMER_EVENT"
        content.threadIdentifier = event.pluginIdentifier

        content.userInfo = [
            "eventId": event.id.uuidString,
            "pluginIdentifier": event.pluginIdentifier,
            "timingType": event.timingType.rawValue
        ]

        // Immediate trigger
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 0.1, repeats: false)

        let request = UNNotificationRequest(
            identifier: event.id.uuidString,
            content: content,
            trigger: trigger
        )

        try? await notificationCenter.add(request)
    }

    // MARK: - Queries

    /// Get pending notifications
    func getPendingNotifications() async -> [UNNotificationRequest] {
        await notificationCenter.pendingNotificationRequests()
    }

    /// Get delivered notifications
    func getDeliveredNotifications() async -> [UNNotification] {
        await notificationCenter.deliveredNotifications()
    }

    // MARK: - Private Methods

    private func setupNotificationCategories() {
        // Define actions
        let completeAction = UNNotificationAction(
            identifier: "COMPLETE_ACTION",
            title: "Complete",
            options: [.foreground]
        )

        let snoozeAction = UNNotificationAction(
            identifier: "SNOOZE_ACTION",
            title: "Snooze (5 min)",
            options: []
        )

        let cancelAction = UNNotificationAction(
            identifier: "CANCEL_ACTION",
            title: "Cancel",
            options: [.destructive]
        )

        // Create category
        let category = UNNotificationCategory(
            identifier: "TIMER_EVENT",
            actions: [completeAction, snoozeAction, cancelAction],
            intentIdentifiers: [],
            options: [.customDismissAction]
        )

        notificationCenter.setNotificationCategories([category])
    }
}

// MARK: - Errors

enum NotificationError: LocalizedError {
    case notAuthorized
    case schedulingFailed

    var errorDescription: String? {
        switch self {
        case .notAuthorized:
            return "Notification permission not granted"
        case .schedulingFailed:
            return "Failed to schedule notification"
        }
    }
}
