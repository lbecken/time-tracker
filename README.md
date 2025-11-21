# 🕐 Time Tracker - iOS App

> A universal iOS time tracking app with pluggable architecture for countdown timers and scheduled events

[![iOS](https://img.shields.io/badge/iOS-16.1+-blue.svg)]()
[![Swift](https://img.shields.io/badge/Swift-5.9+-orange.svg)]()
[![SwiftUI](https://img.shields.io/badge/SwiftUI-✓-green.svg)]()
[![License](https://img.shields.io/badge/License-Proprietary-red.svg)]()

## 📱 What is This?

An iOS-only time tracking app that combines the functionality of:
- **Timer apps** (countdown timers for cooking, workouts, etc.)
- **Reminder apps** (scheduled events for medicine, tasks, etc.)
- **Alarm apps** (recurring notifications at specific times)

All powered by a **single universal timing engine** with a **pluggable architecture** for custom event types.

## ✨ Key Features

### Phase 1 (MVP) - ✅ Implemented

- ✅ **Countdown Timers**: Quick timers that count down from a duration
- ✅ **Scheduled Events**: Events that trigger at a specific date/time
- ✅ **Recurring Events**: Daily, weekly, monthly patterns with flexible rules
- ✅ **Local Notifications**: Alerts even when app is closed
- ✅ **Background Processing**: Reliable event triggering
- ✅ **Persistent Storage**: Events survive app restarts
- ✅ **Plugin Architecture**: Extensible event types (Medicine, Cooking, etc.)
- ✅ **Pause/Resume**: Full control over countdown timers
- ✅ **SwiftUI Interface**: Modern, native iOS design

### Future Phases

- 🔜 **Live Activities** (iOS 16.1+): See timers on lock screen
- 🔜 **Dynamic Island** (iPhone 14 Pro+): Glanceable timer status
- 🔜 **Widgets**: Home/Lock screen widgets
- 🔜 **AI Voice Input**: Natural language timer creation
- 🔜 **iCloud Sync**: Sync across devices
- 🔜 **HealthKit Integration**: Track medicine adherence

## 🏗️ Architecture Highlights

```
Universal Timing Engine
         ↓
EventProtocol (Plugin Interface)
         ↓
┌────────┴────────┐
│                 │
BaseEvent    MedicineEvent    CookingEvent    [YourPlugin]
(Generic)    (Medication)     (Cooking)       (Custom)
```

### Why Swift/SwiftUI?

✅ **Native performance** for precise timing
✅ **Live Activities** support for lock screen access
✅ **SwiftData** for modern persistence
✅ **Background Tasks** for reliability
✅ **Future-proof** for Siri/Shortcuts integration

## 🚀 Quick Start

### Prerequisites

- macOS 14.0+ (Sonoma)
- Xcode 15.0+
- iOS 16.1+ device or simulator

### Installation

1. **Clone or download** this repository
2. **Follow the detailed setup** in [IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md)
3. **Open in Xcode** and build

### 5-Minute Setup

```bash
# 1. Open Xcode
# 2. Create new iOS App project named "TimeTracker"
# 3. Add all files from TimeTracker/ directory
# 4. Configure capabilities (Push Notifications, Background Modes)
# 5. Update bundle identifiers in code
# 6. Build and run!
```

See [IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md) for detailed instructions.

## 💡 Usage Examples

### Create a Quick Timer

```swift
let timer = BaseEvent.countdown(
    title: "Pasta",
    duration: 10 * 60  // 10 minutes
)
```

### Create a Scheduled Reminder

```swift
let reminder = BaseEvent.scheduled(
    title: "Take Medicine",
    triggerDate: tomorrowAt2PM
)
```

### Create a Medicine Schedule

```swift
let medicine = MedicineEvent.course(
    medicineName: "Amoxicillin",
    dosage: "500mg",
    startDate: Date(),
    durationDays: 5,
    timesPerDay: 3
)
```

## 🔌 Plugin System

Create custom event types by implementing `EventProtocol`:

```swift
struct ExerciseEvent: EventProtocol {
    // Required protocol properties
    let id: UUID
    var title: String
    // ... (see examples in Plugins/)

    // Custom properties stored in pluginData
    var exerciseType: String
    var duration: Int
    var caloriesBurned: Int

    // Lifecycle hooks
    func onTrigger() async throws {
        // Custom behavior when event triggers
    }
}
```

See example plugins:
- `MedicinePlugin.swift` - Full medication reminder system
- `PluginExample_Cooking.swift` - Cooking timer with presets

## 📁 Project Structure

```
TimeTracker/
├── Core/              # Timing engine, protocols, types
├── Models/            # Data models (BaseEvent, RecurrenceRule)
├── Persistence/       # SwiftData persistence layer
├── Services/          # Notifications, background tasks
├── UI/                # SwiftUI views and view models
├── Plugins/           # Example event type plugins
└── Info.plist         # App configuration
```

## 📚 Documentation

- **[IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md)** - Comprehensive setup and development guide
- **[TimeTracker.xcodeproj.template](./TimeTracker.xcodeproj.template)** - Xcode project configuration
- **Code Comments** - Detailed inline documentation

## 🧪 Testing

```bash
# Build
Cmd+B

# Run
Cmd+R

# Test notifications
# (Create 10-second timer, background app, wait for notification)

# Test background tasks
# (Use debugger commands in IMPLEMENTATION_GUIDE.md)
```

## 🎯 Acceptance Criteria (Phase 1)

- [x] Create countdown timer with notification
- [x] Create scheduled event
- [x] Persist events across restarts
- [x] Pause/resume countdown timers
- [x] Complete and delete events
- [x] Recurring events work correctly
- [x] Plugin architecture is extensible
- [ ] Background tasks (requires device testing)
- [ ] Lock screen access (Phase 2)

## 🗺️ Roadmap

| Phase | Features | Status |
|-------|----------|--------|
| **Phase 1** | Core engine, basic UI, notifications | ✅ Complete |
| **Phase 2** | Live Activities, Dynamic Island | 🔜 Next |
| **Phase 3** | Widgets, Siri Shortcuts | 📅 Planned |
| **Phase 4** | AI voice input, smart suggestions | 📅 Planned |
| **Phase 5** | iCloud sync, sharing | 📅 Planned |

## 🤝 Contributing

To extend this app:

1. Review the architecture in [IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md)
2. Create new plugins by implementing `EventProtocol`
3. Follow existing code patterns
4. Test thoroughly
5. Document your changes

## ❓ Troubleshooting

See the **Troubleshooting** section in [IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md) for:
- Notification issues
- Background task problems
- Persistence errors
- Build errors

## 📄 License

Copyright © 2025. All rights reserved.

---

## 🎉 What's Next?

### For Development:
1. ✅ Review this README
2. ✅ Read [IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md)
3. ✅ Set up Xcode project
4. ✅ Build and test Phase 1
5. 🔜 Plan Phase 2 (Live Activities)

### For Users:
Once built, you can:
- Create countdown timers for cooking, workouts, etc.
- Schedule medication reminders
- Set recurring daily events
- Pause and resume timers
- Get notifications even when app is closed

**Questions?** Check the [IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md) for detailed answers.

---

Built with ❤️ using **Swift** & **SwiftUI**
