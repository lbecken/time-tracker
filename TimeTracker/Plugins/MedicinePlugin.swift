//
//  MedicinePlugin.swift
//  TimeTracker
//
//  Example plugin for medicine/medication reminders
//  Demonstrates how to extend the core timing engine with custom event types
//

import Foundation

/// Medicine-specific event data
struct MedicineEvent: EventProtocol {
    let id: UUID
    var title: String
    var eventDescription: String?
    let timingType: TimingType
    var triggerDate: Date
    var state: EventState
    var isRecurring: Bool
    var recurrenceRule: RecurrenceRule?
    let pluginIdentifier: String = "medicine"
    var pluginData: [String: AnyCodable]
    let createdAt: Date
    var modifiedAt: Date

    // MARK: - Medicine-Specific Properties

    /// Name of the medicine
    var medicineName: String {
        get { (pluginData["medicineName"]?.value as? String) ?? "" }
        set { pluginData["medicineName"] = AnyCodable(newValue) }
    }

    /// Dosage (e.g., "10mg", "2 pills")
    var dosage: String {
        get { (pluginData["dosage"]?.value as? String) ?? "" }
        set { pluginData["dosage"] = AnyCodable(newValue) }
    }

    /// Instructions (e.g., "Take with food")
    var instructions: String? {
        get { pluginData["instructions"]?.value as? String }
        set {
            if let value = newValue {
                pluginData["instructions"] = AnyCodable(value)
            } else {
                pluginData.removeValue(forKey: "instructions")
            }
        }
    }

    /// Number of days to take medicine
    var durationDays: Int {
        get { (pluginData["durationDays"]?.value as? Int) ?? 0 }
        set { pluginData["durationDays"] = AnyCodable(newValue) }
    }

    /// Times per day to take medicine
    var timesPerDay: Int {
        get { (pluginData["timesPerDay"]?.value as? Int) ?? 1 }
        set { pluginData["timesPerDay"] = AnyCodable(newValue) }
    }

    /// Track if dose was taken
    var wasTaken: Bool {
        get { (pluginData["wasTaken"]?.value as? Bool) ?? false }
        set { pluginData["wasTaken"] = AnyCodable(newValue) }
    }

    /// Track when dose was actually taken
    var actualTakeTime: Date? {
        get {
            guard let timestamp = pluginData["actualTakeTime"]?.value as? Double else {
                return nil
            }
            return Date(timeIntervalSince1970: timestamp)
        }
        set {
            if let date = newValue {
                pluginData["actualTakeTime"] = AnyCodable(date.timeIntervalSince1970)
            } else {
                pluginData.removeValue(forKey: "actualTakeTime")
            }
        }
    }

    // MARK: - Initialization

    init(
        id: UUID = UUID(),
        medicineName: String,
        dosage: String,
        instructions: String? = nil,
        triggerDate: Date,
        durationDays: Int,
        timesPerDay: Int = 1,
        createdAt: Date = Date()
    ) {
        self.id = id
        self.title = "Take \(medicineName)"
        self.eventDescription = "Dosage: \(dosage)"
        self.timingType = .scheduled
        self.triggerDate = triggerDate
        self.state = .pending
        self.createdAt = createdAt
        self.modifiedAt = createdAt

        // Calculate recurrence rule
        if durationDays > 0 {
            self.isRecurring = true

            // Calculate hours for times per day
            var hours: [Int] = []
            let calendar = Calendar.current
            let startHour = calendar.component(.hour, from: triggerDate)

            if timesPerDay == 1 {
                hours = [startHour]
            } else {
                // Distribute evenly throughout waking hours (8 AM - 10 PM)
                let intervalHours = 14 / timesPerDay
                for i in 0..<timesPerDay {
                    hours.append(8 + (i * intervalHours))
                }
            }

            // Set end date based on duration
            let endDate = calendar.date(byAdding: .day, value: durationDays, to: triggerDate)

            self.recurrenceRule = RecurrenceRule(
                frequency: .daily,
                interval: 1,
                endDate: endDate,
                hoursOfDay: hours
            )
        } else {
            self.isRecurring = false
            self.recurrenceRule = nil
        }

        // Set plugin data
        var data: [String: AnyCodable] = [:]
        data["medicineName"] = AnyCodable(medicineName)
        data["dosage"] = AnyCodable(dosage)
        data["durationDays"] = AnyCodable(durationDays)
        data["timesPerDay"] = AnyCodable(timesPerDay)
        data["wasTaken"] = AnyCodable(false)

        if let instructions = instructions {
            data["instructions"] = AnyCodable(instructions)
        }

        self.pluginData = data
    }

    // MARK: - Event Hooks

    func onTrigger() async throws {
        // Could log to health app, send reminder, etc.
        print("⏰ Medicine reminder: \(medicineName) - \(dosage)")
    }

    func onComplete() async throws {
        // Mark as taken and record time
        var mutableSelf = self
        mutableSelf.wasTaken = true
        mutableSelf.actualTakeTime = Date()

        print("✅ Medicine taken: \(medicineName) at \(Date())")

        // Could sync with health app
    }

    func onCancel() async throws {
        print("❌ Medicine reminder cancelled: \(medicineName)")
    }
}

// MARK: - Factory Methods

extension MedicineEvent {
    /// Create a one-time medicine reminder
    static func oneTime(
        medicineName: String,
        dosage: String,
        instructions: String? = nil,
        triggerDate: Date
    ) -> MedicineEvent {
        MedicineEvent(
            medicineName: medicineName,
            dosage: dosage,
            instructions: instructions,
            triggerDate: triggerDate,
            durationDays: 0,
            timesPerDay: 1
        )
    }

    /// Create a multi-day medicine course (e.g., antibiotics)
    static func course(
        medicineName: String,
        dosage: String,
        instructions: String? = nil,
        startDate: Date,
        durationDays: Int,
        timesPerDay: Int
    ) -> MedicineEvent {
        MedicineEvent(
            medicineName: medicineName,
            dosage: dosage,
            instructions: instructions,
            triggerDate: startDate,
            durationDays: durationDays,
            timesPerDay: timesPerDay
        )
    }

    /// Create a daily ongoing medicine (e.g., vitamins)
    static func daily(
        medicineName: String,
        dosage: String,
        instructions: String? = nil,
        timeOfDay: Date
    ) -> MedicineEvent {
        MedicineEvent(
            medicineName: medicineName,
            dosage: dosage,
            instructions: instructions,
            triggerDate: timeOfDay,
            durationDays: 365, // One year
            timesPerDay: 1
        )
    }
}

// MARK: - Conversion Extensions

extension MedicineEvent {
    /// Convert to BaseEvent for storage
    func toBaseEvent() -> BaseEvent {
        BaseEvent(
            id: id,
            title: title,
            eventDescription: eventDescription,
            timingType: timingType,
            triggerDate: triggerDate,
            state: state,
            isRecurring: isRecurring,
            recurrenceRule: recurrenceRule,
            pluginIdentifier: pluginIdentifier,
            pluginData: pluginData,
            createdAt: createdAt,
            modifiedAt: modifiedAt
        )
    }

    /// Create from BaseEvent
    static func from(_ baseEvent: BaseEvent) -> MedicineEvent? {
        guard baseEvent.pluginIdentifier == "medicine" else { return nil }

        var event = MedicineEvent(
            id: baseEvent.id,
            medicineName: "",
            dosage: "",
            triggerDate: baseEvent.triggerDate,
            durationDays: 0,
            timesPerDay: 1,
            createdAt: baseEvent.createdAt
        )

        event.title = baseEvent.title
        event.eventDescription = baseEvent.eventDescription
        event.state = baseEvent.state
        event.isRecurring = baseEvent.isRecurring
        event.recurrenceRule = baseEvent.recurrenceRule
        event.pluginData = baseEvent.pluginData
        event.modifiedAt = baseEvent.modifiedAt

        return event
    }
}
