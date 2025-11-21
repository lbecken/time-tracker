//
//  RecurrenceRule.swift
//  TimeTracker
//
//  Defines recurrence patterns for events
//

import Foundation

/// Defines how an event recurs
struct RecurrenceRule: Codable, Equatable {
    enum Frequency: String, Codable {
        case minutely
        case hourly
        case daily
        case weekly
        case monthly
        case yearly
    }

    /// How often the event recurs
    let frequency: Frequency

    /// Interval between recurrences (e.g., every 2 days)
    let interval: Int

    /// Total number of occurrences (nil = infinite)
    let count: Int?

    /// End date for recurrence (nil = no end date)
    let endDate: Date?

    /// Days of week for weekly recurrence (1 = Sunday, 7 = Saturday)
    let daysOfWeek: [Int]?

    /// Days of month for monthly recurrence
    let daysOfMonth: [Int]?

    /// Hours of day for daily/hourly recurrence
    let hoursOfDay: [Int]?

    init(
        frequency: Frequency,
        interval: Int = 1,
        count: Int? = nil,
        endDate: Date? = nil,
        daysOfWeek: [Int]? = nil,
        daysOfMonth: [Int]? = nil,
        hoursOfDay: [Int]? = nil
    ) {
        self.frequency = frequency
        self.interval = interval
        self.count = count
        self.endDate = endDate
        self.daysOfWeek = daysOfWeek
        self.daysOfMonth = daysOfMonth
        self.hoursOfDay = hoursOfDay
    }

    /// Calculate next occurrence from a given date
    func nextOccurrence(after date: Date) -> Date? {
        let calendar = Calendar.current

        // Check if we've reached end date
        if let endDate = endDate, date >= endDate {
            return nil
        }

        var components = DateComponents()

        switch frequency {
        case .minutely:
            components.minute = interval
        case .hourly:
            components.hour = interval
        case .daily:
            components.day = interval
        case .weekly:
            components.weekOfYear = interval
        case .monthly:
            components.month = interval
        case .yearly:
            components.year = interval
        }

        guard let nextDate = calendar.date(byAdding: components, to: date) else {
            return nil
        }

        // Apply day of week filter for weekly recurrence
        if frequency == .weekly, let daysOfWeek = daysOfWeek {
            let weekday = calendar.component(.weekday, from: nextDate)
            if !daysOfWeek.contains(weekday) {
                // Find next valid day of week
                return nextOccurrence(after: nextDate)
            }
        }

        // Apply day of month filter
        if let daysOfMonth = daysOfMonth {
            let day = calendar.component(.day, from: nextDate)
            if !daysOfMonth.contains(day) {
                return nextOccurrence(after: nextDate)
            }
        }

        // Apply hour of day filter
        if let hoursOfDay = hoursOfDay {
            let hour = calendar.component(.hour, from: nextDate)
            if !hoursOfDay.contains(hour) {
                return nextOccurrence(after: nextDate)
            }
        }

        return nextDate
    }

    var displayDescription: String {
        var parts: [String] = []

        parts.append("Every")
        if interval > 1 {
            parts.append("\(interval)")
        }

        switch frequency {
        case .minutely:
            parts.append(interval == 1 ? "minute" : "minutes")
        case .hourly:
            parts.append(interval == 1 ? "hour" : "hours")
        case .daily:
            parts.append(interval == 1 ? "day" : "days")
        case .weekly:
            parts.append(interval == 1 ? "week" : "weeks")
        case .monthly:
            parts.append(interval == 1 ? "month" : "months")
        case .yearly:
            parts.append(interval == 1 ? "year" : "years")
        }

        if let count = count {
            parts.append("for \(count) times")
        } else if let endDate = endDate {
            let formatter = DateFormatter()
            formatter.dateStyle = .medium
            parts.append("until \(formatter.string(from: endDate))")
        }

        return parts.joined(separator: " ")
    }
}
