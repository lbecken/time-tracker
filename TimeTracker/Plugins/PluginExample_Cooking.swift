//
//  PluginExample_Cooking.swift
//  TimeTracker
//
//  Example template for creating a cooking timer plugin
//  This file demonstrates the plugin pattern but is not fully implemented
//

import Foundation

/// Cooking timer event (example/template)
/// Demonstrates how to create domain-specific event types
struct CookingEvent: EventProtocol {
    let id: UUID
    var title: String
    var eventDescription: String?
    let timingType: TimingType = .countdown // Cooking timers are always countdowns
    var triggerDate: Date
    var state: EventState
    var isRecurring: Bool = false // Cooking timers don't recur
    var recurrenceRule: RecurrenceRule? = nil
    let pluginIdentifier: String = "cooking"
    var pluginData: [String: AnyCodable]
    let createdAt: Date
    var modifiedAt: Date

    // MARK: - Cooking-Specific Properties

    /// Type of food being cooked
    var foodType: String {
        get { (pluginData["foodType"]?.value as? String) ?? "" }
        set { pluginData["foodType"] = AnyCodable(newValue) }
    }

    /// Cooking method (bake, boil, fry, etc.)
    var cookingMethod: String {
        get { (pluginData["cookingMethod"]?.value as? String) ?? "" }
        set { pluginData["cookingMethod"] = AnyCodable(newValue) }
    }

    /// Temperature if applicable
    var temperature: String? {
        get { pluginData["temperature"]?.value as? String }
        set {
            if let value = newValue {
                pluginData["temperature"] = AnyCodable(value)
            } else {
                pluginData.removeValue(forKey: "temperature")
            }
        }
    }

    /// Number of items (e.g., 4 steaks)
    var quantity: Int {
        get { (pluginData["quantity"]?.value as? Int) ?? 1 }
        set { pluginData["quantity"] = AnyCodable(newValue) }
    }

    // MARK: - Initialization

    init(
        id: UUID = UUID(),
        foodType: String,
        cookingMethod: String,
        duration: TimeInterval,
        temperature: String? = nil,
        quantity: Int = 1
    ) {
        self.id = id
        self.title = "\(foodType) - \(cookingMethod)"
        self.eventDescription = "Cooking \(quantity) \(foodType)"
        self.triggerDate = Date().addingTimeInterval(duration)
        self.state = .active
        self.createdAt = Date()
        self.modifiedAt = Date()

        var data: [String: AnyCodable] = [:]
        data["foodType"] = AnyCodable(foodType)
        data["cookingMethod"] = AnyCodable(cookingMethod)
        data["quantity"] = AnyCodable(quantity)

        if let temperature = temperature {
            data["temperature"] = AnyCodable(temperature)
        }

        self.pluginData = data
    }

    // MARK: - Event Hooks

    func onTrigger() async throws {
        print("🍳 Cooking timer finished: \(foodType)")
        // Could trigger a louder alarm, vibration pattern, etc.
    }

    func onComplete() async throws {
        print("✅ Cooking completed: \(foodType)")
    }

    func onPause() async throws {
        print("⏸️ Cooking timer paused: \(foodType)")
    }

    func onResume() async throws {
        print("▶️ Cooking timer resumed: \(foodType)")
    }
}

// MARK: - Presets

extension CookingEvent {
    /// Common cooking presets
    enum Preset {
        case riceWhite
        case riceBrown
        case pastaRegular
        case eggBoiledSoft
        case eggBoiledHard
        case steakRare
        case steakMedium
        case steakWellDone

        var config: (food: String, method: String, duration: TimeInterval, temp: String?) {
            switch self {
            case .riceWhite:
                return ("White Rice", "Boil", 18 * 60, nil)
            case .riceBrown:
                return ("Brown Rice", "Boil", 45 * 60, nil)
            case .pastaRegular:
                return ("Pasta", "Boil", 10 * 60, nil)
            case .eggBoiledSoft:
                return ("Egg (Soft)", "Boil", 6 * 60, nil)
            case .eggBoiledHard:
                return ("Egg (Hard)", "Boil", 10 * 60, nil)
            case .steakRare:
                return ("Steak (Rare)", "Pan Fry", 4 * 60, "High")
            case .steakMedium:
                return ("Steak (Medium)", "Pan Fry", 7 * 60, "High")
            case .steakWellDone:
                return ("Steak (Well Done)", "Pan Fry", 12 * 60, "Medium-High")
            }
        }

        func createEvent() -> CookingEvent {
            let config = self.config
            return CookingEvent(
                foodType: config.food,
                cookingMethod: config.method,
                duration: config.duration,
                temperature: config.temp
            )
        }
    }

    static func fromPreset(_ preset: Preset, quantity: Int = 1) -> CookingEvent {
        var event = preset.createEvent()
        event.quantity = quantity
        return event
    }
}
