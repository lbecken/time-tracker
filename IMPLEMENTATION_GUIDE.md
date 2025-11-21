# iOS Time Tracker App - Phase 1 Implementation

## 🎯 Overview

A universal iOS time tracking app with a **pluggable architecture** that supports both countdown timers and scheduled events. Built with Swift/SwiftUI targeting iOS 16.1+.

### Core Features (Phase 1 MVP)

✅ **Universal Timing Engine**
- Countdown timers (e.g., 5-minute cooking timer)
- Scheduled events (e.g., take medicine at 2:00 PM)
- Recurring events with flexible rules
- Persistent storage with SwiftData

✅ **Notification System**
- Local notifications with actions
- Background processing
- Works even when app is closed

✅ **Plugin Architecture**
- Extensible event types
- Custom data for each plugin
- Event lifecycle hooks (onTrigger, onComplete, etc.)

✅ **Modern iOS Features**
- SwiftUI-based UI
- SwiftData for persistence
- Combine for reactive updates
- Background Tasks framework

## 📁 Project Structure

```
TimeTracker/
├── Core/                          # Core timing engine
│   ├── EventProtocol.swift        # Base protocol for all events
│   ├── EventState.swift           # Event lifecycle states
│   ├── TimingEngine.swift         # Main timing engine
│   └── TimingType.swift           # Countdown vs Scheduled
│
├── Models/                        # Data models
│   ├── AnyCodable.swift           # Type-erased codable for plugin data
│   ├── BaseEvent.swift            # Concrete EventProtocol implementation
│   └── RecurrenceRule.swift       # Recurring event rules
│
├── Persistence/                   # Data persistence layer
│   ├── SwiftDataManager.swift     # SwiftData operations
│   └── PersistentModels/
│       └── TimerEventEntity.swift # SwiftData model
│
├── Services/                      # External services
│   ├── NotificationService.swift  # Local notifications
│   └── BackgroundTaskService.swift# Background processing
│
├── UI/                            # User interface
│   ├── AppEntry.swift             # App entry point + AppDelegate
│   ├── Screens/
│   │   └── EventListView.swift    # Main screen
│   ├── ViewModels/
│   │   └── EventListViewModel.swift
│   └── Components/
│       └── EventRow.swift         # Event list item
│
├── Plugins/                       # Event type plugins
│   ├── MedicinePlugin.swift       # Medicine reminder example
│   └── PluginExample_Cooking.swift# Cooking timer template
│
└── Info.plist                     # App configuration
```

## 🏗️ Architecture

### Clean Architecture with Plugin System

```
┌─────────────────────────────────────────────────┐
│         Presentation Layer (SwiftUI)            │
│   EventListView → EventListViewModel            │
└────────────────────┬────────────────────────────┘
                     │
┌─────────────────────────────────────────────────┐
│          Domain Layer (Core Engine)             │
│   • TimingEngine (manages all events)           │
│   • EventProtocol (plugin interface)            │
│   • TimingType, EventState                      │
└────────────────────┬────────────────────────────┘
                     │
┌─────────────────────────────────────────────────┐
│            Data Layer                           │
│   • SwiftDataManager (persistence)              │
│   • NotificationService                         │
│   • BackgroundTaskService                       │
└─────────────────────────────────────────────────┘
                     │
┌─────────────────────────────────────────────────┐
│         Plugin System (Extensibility)           │
│   • MedicineEvent                               │
│   • CookingEvent                                │
│   • ExerciseEvent (future)                      │
│   • CustomEvent (your plugin!)                  │
└─────────────────────────────────────────────────┘
```

### Key Design Patterns

1. **Protocol-Oriented Design**: `EventProtocol` defines the interface
2. **Repository Pattern**: `SwiftDataManager` abstracts persistence
3. **Observer Pattern**: Combine publishers for reactive updates
4. **Strategy Pattern**: Plugin-specific behavior in event hooks
5. **MVVM**: ViewModels coordinate between UI and engine

## 🚀 Getting Started

### Prerequisites

- macOS 14.0+ (Sonoma)
- Xcode 15.0+
- iOS 16.1+ device or simulator
- Apple Developer account (for on-device testing)

### Step 1: Create Xcode Project

1. **Open Xcode** → File → New → Project
2. **Select**: iOS → App
3. **Configure Project**:
   - Product Name: `TimeTracker`
   - Organization Identifier: `com.yourcompany`
   - Interface: `SwiftUI`
   - Language: `Swift`
   - Storage: `SwiftData`
4. **Choose Location**: Save outside this directory first

### Step 2: Add Source Files

1. **Delete** default files:
   - `ContentView.swift`
   - `TimeTrackerApp.swift`

2. **Add all files** from `TimeTracker/` directory:
   - Drag the `TimeTracker` folder into your Xcode project
   - ✓ "Copy items if needed"
   - ✓ "Create groups"
   - ✓ Add to target: TimeTracker

3. **Replace Info.plist**:
   - Use the provided `Info.plist` file

### Step 3: Configure Capabilities

In Xcode → Target → Signing & Capabilities:

1. **Add Capability**: Push Notifications
2. **Add Capability**: Background Modes
   - ✓ Background fetch
   - ✓ Background processing

### Step 4: Update Bundle Identifiers

**IMPORTANT**: Replace placeholder identifiers with your actual bundle ID.

#### 1. In `BackgroundTaskService.swift`:
```swift
static let backgroundRefreshTaskIdentifier = "YOUR_BUNDLE_ID.refresh"
static let backgroundProcessingTaskIdentifier = "YOUR_BUNDLE_ID.processing"
```

#### 2. In `Info.plist`:
```xml
<key>BGTaskSchedulerPermittedIdentifiers</key>
<array>
    <string>YOUR_BUNDLE_ID.refresh</string>
    <string>YOUR_BUNDLE_ID.processing</string>
</array>
```

Replace `YOUR_BUNDLE_ID` with your actual bundle identifier (e.g., `com.yourcompany.timetracker`).

### Step 5: Build & Run

1. **Select Target**: iPhone 15 or later (simulator or device)
2. **Build**: Cmd+B
3. **Run**: Cmd+R
4. **Grant Permissions**: Allow notifications when prompted

## 📱 Usage Examples

### Creating a Countdown Timer

```swift
// Quick 5-minute timer
let timer = BaseEvent.countdown(
    title: "Cooking Rice",
    duration: 5 * 60 // 5 minutes in seconds
)
await timingEngine.addEvent(timer)
```

### Creating a Scheduled Event

```swift
// Medicine reminder at 2:00 PM today
let calendar = Calendar.current
var components = calendar.dateComponents([.year, .month, .day], from: Date())
components.hour = 14
components.minute = 0

let reminder = BaseEvent.scheduled(
    title: "Take Medicine",
    triggerDate: calendar.date(from: components)!
)
await timingEngine.addEvent(reminder)
```

### Creating a Recurring Event

```swift
// Daily reminder at 9:00 AM for 7 days
let recurrence = RecurrenceRule(
    frequency: .daily,
    interval: 1,
    count: 7,
    hoursOfDay: [9]
)

let dailyReminder = BaseEvent.scheduled(
    title: "Morning Vitamin",
    triggerDate: startDate,
    isRecurring: true,
    recurrenceRule: recurrence
)
await timingEngine.addEvent(dailyReminder)
```

### Using a Plugin (Medicine Example)

```swift
// Medicine course: Antibiotic 3x/day for 5 days
let medicine = MedicineEvent.course(
    medicineName: "Amoxicillin",
    dosage: "500mg",
    instructions: "Take with food",
    startDate: Date(),
    durationDays: 5,
    timesPerDay: 3
)

// Convert to BaseEvent and add
await timingEngine.addEvent(medicine.toBaseEvent())
```

## 🔌 Creating Custom Plugins

### Step 1: Create Your Event Type

```swift
struct MyCustomEvent: EventProtocol {
    // Required EventProtocol properties
    let id: UUID
    var title: String
    var eventDescription: String?
    let timingType: TimingType
    var triggerDate: Date
    var state: EventState
    var isRecurring: Bool
    var recurrenceRule: RecurrenceRule?
    let pluginIdentifier: String = "mycustom"  // Unique ID
    var pluginData: [String: AnyCodable]
    let createdAt: Date
    var modifiedAt: Date

    // Your custom properties
    var customField: String {
        get { (pluginData["customField"]?.value as? String) ?? "" }
        set { pluginData["customField"] = AnyCodable(newValue) }
    }

    // Implement lifecycle hooks
    func onTrigger() async throws {
        print("🔔 Custom event triggered!")
        // Your custom logic here
    }
}
```

### Step 2: Create Helper Methods

```swift
extension MyCustomEvent {
    static func create(customField: String, triggerDate: Date) -> MyCustomEvent {
        var event = MyCustomEvent(/* initialize */)
        event.customField = customField
        return event
    }

    func toBaseEvent() -> BaseEvent {
        BaseEvent(
            id: id,
            title: title,
            // ... copy all properties
            pluginIdentifier: pluginIdentifier,
            pluginData: pluginData
        )
    }
}
```

### Step 3: Use Your Plugin

```swift
let myEvent = MyCustomEvent.create(
    customField: "My Data",
    triggerDate: Date().addingTimeInterval(3600)
)

await timingEngine.addEvent(myEvent.toBaseEvent())
```

## 🧪 Testing

### Unit Tests (Coming Soon)

```bash
# Run tests
cmd+U in Xcode
```

### Testing Background Tasks

In Xcode debugger console:
```bash
# Trigger background refresh
e -l objc -- (void)[[BGTaskScheduler sharedScheduler] _simulateLaunchForTaskWithIdentifier:@"YOUR_BUNDLE_ID.refresh"]

# Trigger background processing
e -l objc -- (void)[[BGTaskScheduler sharedScheduler] _simulateLaunchForTaskWithIdentifier:@"YOUR_BUNDLE_ID.processing"]
```

### Testing Notifications

1. Create a countdown timer for 10 seconds
2. Background the app (Cmd+Shift+H in simulator)
3. Wait for notification
4. Tap notification to verify app opens

## 🐛 Troubleshooting

### Notifications Not Showing

1. Check permissions: Settings → TimeTracker → Notifications
2. Verify authorization: Add logging in `NotificationService.requestAuthorization()`
3. Check device settings: Do Not Disturb off, ringer on

### Background Tasks Not Running

1. Verify capabilities are enabled
2. Check `Info.plist` has correct identifiers
3. Must test on device (limited in simulator)
4. Use Xcode scheme settings: Run → Options → Background Fetch ✓

### Events Not Persisting

1. Check SwiftData initialization logs
2. Verify model container is shared
3. Check file system permissions
4. Try deleting app and reinstalling

### Build Errors

1. Clean build folder: Cmd+Shift+K
2. Delete derived data: ~/Library/Developer/Xcode/DerivedData
3. Update deployment target to 16.1+
4. Verify all files are added to target

## 📊 Phase 1 Acceptance Criteria

- [x] ✅ Can create countdown timer (5 min) that fires notification
- [x] ✅ Can create scheduled event for future time
- [x] ✅ Persists across app restarts
- [x] ✅ Basic list UI with SwiftUI
- [x] ✅ Events can be paused/resumed (countdown only)
- [x] ✅ Events can be completed or deleted
- [x] ✅ Recurring events work correctly
- [x] ✅ Plugin architecture demonstrates extensibility
- [ ] 🔄 Background tasks trigger reliably (requires device testing)
- [ ] 🔄 Notifications work on lock screen (requires device testing)

## 🚧 Known Limitations (Phase 1)

1. **No Live Activities**: Coming in Phase 2
2. **No Dynamic Island**: Coming in Phase 2
3. **No Widget Support**: Coming in Phase 3
4. **No Remote Sync**: Local only (future feature)
5. **No Voice Input**: Coming in future AI phase
6. **Limited Plugin UI**: Plugins use generic UI for now

## 🔮 Future Phases (Roadmap)

### Phase 2: Lock Screen Integration
- Live Activities for active timers
- Dynamic Island support
- Always-On Display optimization
- Lock screen widgets

### Phase 3: Advanced Features
- Home screen widgets
- Siri Shortcuts integration
- HealthKit integration (for medicine tracking)
- Custom sounds and haptics
- Themes and customization

### Phase 4: AI Integration
- Voice input for creating timers
- Natural language parsing
- Voice responses
- Smart suggestions
- Pattern recognition

### Phase 5: Cloud & Social
- iCloud sync
- Family sharing
- Shared timers
- Templates marketplace
- Analytics and insights

## 🤝 Contributing

To add new plugins or features:

1. Follow the existing code structure
2. Implement `EventProtocol` for new event types
3. Add conversion methods (`toBaseEvent()`, `from()`)
4. Test thoroughly before integration
5. Document in this README

## 📄 License

Copyright © 2025. All rights reserved.

## 🙋 Support

For issues or questions:
1. Check this README first
2. Review the code comments
3. Consult Apple's documentation
4. File an issue with full details

---

**Happy Coding!** 🎉

Built with ❤️ using Swift & SwiftUI
