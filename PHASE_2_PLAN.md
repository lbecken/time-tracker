# Phase 2: Lock Screen Integration Plan

## Overview

Phase 2 focuses on bringing Time Tracker to the lock screen with **Live Activities** and **Dynamic Island** support, enabling users to see their timers without unlocking their phone.

## Goals

1. ✅ Display active countdown timers on lock screen
2. ✅ Show timer in Dynamic Island (iPhone 14 Pro+)
3. ✅ Real-time updates (every second)
4. ✅ Quick actions from lock screen
5. ✅ Seamless integration with existing timing engine

## Technical Requirements

### iOS Version
- **Minimum**: iOS 16.1 (for Live Activities)
- **Dynamic Island**: iOS 16.1+ on iPhone 14 Pro/Pro Max and iPhone 15 Pro/Pro Max

### Frameworks Needed
- `ActivityKit` - For Live Activities
- `WidgetKit` - For widget configuration
- Existing: `SwiftUI`, `Combine`

## Architecture Changes

### New Components

```
TimeTracker/
├── LiveActivities/
│   ├── TimerActivity.swift              # Activity definition
│   ├── TimerActivityAttributes.swift    # Activity data model
│   ├── TimerLiveActivityView.swift      # Lock screen UI
│   └── TimerDynamicIslandView.swift     # Dynamic Island UI
│
└── Extensions/
    └── TimingEngine+LiveActivities.swift # Engine integration
```

### Data Flow

```
TimingEngine
    ↓ (event updated)
    ↓
LiveActivityManager
    ↓ (update activity)
    ↓
ActivityKit Framework
    ↓
┌─────────────────────┬──────────────────────┐
│                     │                      │
Lock Screen      Dynamic Island     Always-On Display
```

## Implementation Steps

### Step 1: Create Activity Definition

```swift
// TimerActivityAttributes.swift
import ActivityKit

struct TimerActivityAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        var eventTitle: String
        var triggerDate: Date
        var state: String  // "active", "paused", "triggered"
        var remainingSeconds: Int
    }

    var eventId: String
    var timingType: String  // "countdown" or "scheduled"
}
```

### Step 2: Create Live Activity Views

```swift
// TimerLiveActivityView.swift
struct TimerLiveActivityView: View {
    let context: ActivityViewContext<TimerActivityAttributes>

    var body: some View {
        HStack {
            // Timer icon
            Image(systemName: "timer")
                .font(.title2)

            VStack(alignment: .leading) {
                Text(context.state.eventTitle)
                    .font(.headline)

                // Countdown display
                Text(timerInterval: Date()...context.state.triggerDate)
                    .font(.system(.title, design: .monospaced))
                    .monospacedDigit()
            }

            Spacer()

            // Quick actions
            HStack {
                Button(intent: PauseTimerIntent(eventId: context.attributes.eventId)) {
                    Image(systemName: "pause.fill")
                }
                .tint(.orange)

                Button(intent: CompleteTimerIntent(eventId: context.attributes.eventId)) {
                    Image(systemName: "checkmark.circle.fill")
                }
                .tint(.green)
            }
        }
        .padding()
    }
}
```

### Step 3: Create Dynamic Island Views

```swift
// TimerDynamicIslandView.swift
struct TimerDynamicIslandView: View {
    let context: ActivityViewContext<TimerActivityAttributes>

    var body: some View {
        DynamicIsland {
            // Expanded view
            DynamicIslandExpandedRegion(.leading) {
                Image(systemName: "timer")
                    .foregroundColor(.blue)
            }

            DynamicIslandExpandedRegion(.trailing) {
                Text(timerInterval: Date()...context.state.triggerDate)
                    .font(.system(.title3, design: .monospaced))
                    .monospacedDigit()
            }

            DynamicIslandExpandedRegion(.center) {
                Text(context.state.eventTitle)
                    .font(.headline)
            }

            DynamicIslandExpandedRegion(.bottom) {
                // Quick actions
                HStack {
                    Button(intent: PauseTimerIntent(eventId: context.attributes.eventId)) {
                        Label("Pause", systemImage: "pause.fill")
                    }

                    Button(intent: CompleteTimerIntent(eventId: context.attributes.eventId)) {
                        Label("Complete", systemImage: "checkmark.circle.fill")
                    }
                }
            }
        } compactLeading: {
            Image(systemName: "timer")
                .foregroundColor(.blue)
        } compactTrailing: {
            Text(timerInterval: Date()...context.state.triggerDate)
                .font(.caption2)
                .monospacedDigit()
        } minimal: {
            Image(systemName: "timer")
                .foregroundColor(.blue)
        }
    }
}
```

### Step 4: Create App Intents for Actions

```swift
// TimerAppIntents.swift
import AppIntents

struct PauseTimerIntent: AppIntent {
    static var title: LocalizedStringResource = "Pause Timer"

    @Parameter(title: "Event ID")
    var eventId: String

    func perform() async throws -> some IntentResult {
        // Call timing engine to pause event
        await TimingEngineManager.shared.pauseEvent(UUID(uuidString: eventId)!)
        return .result()
    }
}

struct CompleteTimerIntent: AppIntent {
    static var title: LocalizedStringResource = "Complete Timer"

    @Parameter(title: "Event ID")
    var eventId: String

    func perform() async throws -> some IntentResult {
        // Call timing engine to complete event
        await TimingEngineManager.shared.completeEvent(UUID(uuidString: eventId)!)
        return .result()
    }
}
```

### Step 5: Integrate with TimingEngine

```swift
// TimingEngine+LiveActivities.swift
extension TimingEngine {
    func startLiveActivity(for event: BaseEvent) async throws {
        guard event.timingType == .countdown else { return }

        let attributes = TimerActivityAttributes(
            eventId: event.id.uuidString,
            timingType: event.timingType.rawValue
        )

        let initialState = TimerActivityAttributes.ContentState(
            eventTitle: event.title,
            triggerDate: event.triggerDate,
            state: event.state.rawValue,
            remainingSeconds: Int(event.remainingTime ?? 0)
        )

        let activity = try Activity.request(
            attributes: attributes,
            contentState: initialState,
            pushType: nil
        )

        // Store activity reference
        activeActivities[event.id] = activity
    }

    func updateLiveActivity(for event: BaseEvent) async {
        guard let activity = activeActivities[event.id] else { return }

        let updatedState = TimerActivityAttributes.ContentState(
            eventTitle: event.title,
            triggerDate: event.triggerDate,
            state: event.state.rawValue,
            remainingSeconds: Int(event.remainingTime ?? 0)
        )

        await activity.update(using: updatedState)
    }

    func endLiveActivity(for eventId: UUID) async {
        guard let activity = activeActivities[eventId] else { return }

        await activity.end(
            using: nil,
            dismissalPolicy: .immediate
        )

        activeActivities.removeValue(forKey: eventId)
    }
}
```

### Step 6: Update Event Lifecycle

Modify `TimingEngine.swift` to start/update/end Live Activities:

```swift
func addEvent(_ event: BaseEvent) async throws {
    // Existing code...

    // Start Live Activity for countdown timers
    if event.timingType == .countdown && event.state == .active {
        try await startLiveActivity(for: event)
    }
}

func updateEvent(_ event: BaseEvent) async throws {
    // Existing code...

    // Update Live Activity
    await updateLiveActivity(for: event)
}

func completeEvent(_ eventId: UUID) async throws {
    // Existing code...

    // End Live Activity
    await endLiveActivity(for: eventId)
}
```

## Info.plist Updates

Add Live Activities support:

```xml
<key>NSSupportsLiveActivities</key>
<true/>
<key>NSSupportsLiveActivitiesFrequentUpdates</key>
<true/>
```

## Testing Strategy

### Device Testing Required
- Live Activities only work on physical devices (not simulator)
- Dynamic Island requires iPhone 14 Pro+ or iPhone 15 Pro+

### Test Cases

1. **Start Timer → Live Activity appears on lock screen**
   - Create 5-minute countdown
   - Lock device
   - Verify timer displays on lock screen

2. **Pause from Lock Screen**
   - Tap pause button on Live Activity
   - Verify timer pauses
   - Verify UI updates

3. **Complete from Lock Screen**
   - Tap complete button
   - Verify event completes
   - Verify Live Activity dismisses

4. **Dynamic Island**
   - Test on iPhone 14 Pro+ or 15 Pro+
   - Verify compact, minimal, and expanded views
   - Verify animations

5. **Multiple Timers**
   - Start 2-3 countdown timers
   - Verify only one Live Activity at a time (iOS limitation)
   - Test switching between them

6. **Battery Impact**
   - Run timer for 1 hour
   - Monitor battery drain
   - Optimize if necessary

## Known Limitations

### iOS Constraints
- Maximum 2 concurrent Live Activities per app
- Live Activities expire after 8 hours
- Can't start Live Activity when app is in background
- Dynamic Island only on Pro models

### Design Decisions
- Only show Live Activity for countdown timers (not scheduled events)
- Auto-dismiss Live Activity when timer completes
- Prioritize most recent timer if multiple active

## UI/UX Considerations

### Lock Screen
- **Glanceable**: Large, easy-to-read countdown
- **Actionable**: Pause and complete buttons
- **Minimal**: Don't clutter with too much info

### Dynamic Island
- **Compact**: Show icon + time remaining
- **Expanded**: Show full details + actions
- **Minimal**: Just the icon when collapsed

### Always-On Display (iPhone 14 Pro+)
- Ensure timer is visible even in AOD mode
- Use high-contrast colors
- Keep updates minimal to save battery

## Performance Optimization

### Update Frequency
- Use `Text(timerInterval:)` for automatic updates (more efficient)
- Don't manually update every second
- Let system handle countdown rendering

### Battery
- Live Activities use minimal battery when using system countdown
- Avoid custom animations
- Use simple layouts

## Success Criteria

- [ ] Live Activity starts when countdown timer created
- [ ] Timer updates in real-time on lock screen
- [ ] Pause/Complete buttons work from lock screen
- [ ] Dynamic Island integration works on Pro models
- [ ] Battery impact < 5% per hour
- [ ] No crashes or memory leaks
- [ ] Smooth animations
- [ ] Graceful degradation on non-Pro models

## Timeline Estimate

- **Research & Setup**: 2-3 hours
- **Implementation**: 1-2 days
- **Testing**: 1 day (requires physical device)
- **Polish & Optimization**: 1 day
- **Total**: 3-5 days

## Next Steps After Phase 2

Phase 3 will add:
- Home screen widgets
- Lock screen widgets
- Complications for Apple Watch
- Siri Shortcuts integration

## Resources

- [Apple: Live Activities Documentation](https://developer.apple.com/documentation/activitykit/displaying-live-data-with-live-activities)
- [Apple: Dynamic Island Guide](https://developer.apple.com/documentation/activitykit/displaying-live-data-with-live-activities#Configure-the-Dynamic-Island)
- [WWDC 2022: Meet ActivityKit](https://developer.apple.com/videos/play/wwdc2022/10184/)
- [Human Interface Guidelines: Live Activities](https://developer.apple.com/design/human-interface-guidelines/live-activities)

---

**Ready to implement?** Follow the steps above to add lock screen support to Time Tracker!
