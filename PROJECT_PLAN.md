# Time Tracking App - Implementation Plan

## Project Overview

A cross-platform mobile time tracking app (iOS & Android) with a pluggable event system, lock screen integration, and background timer engine.

## Technology Stack

### Core Framework
- **React Native** with **TypeScript** (~95% code sharing)
- **Why not Java?** iOS doesn't support Java natively. React Native provides:
  - Single codebase for iOS & Android
  - Native performance through bridges
  - Access to platform-specific APIs
  - Large ecosystem and community support

### Key Dependencies
- **React Native** 0.73+ (latest stable)
- **TypeScript** 5.x
- **Native Modules:**
  - `@react-native-community/push-notification-ios` - iOS notifications
  - `react-native-push-notification` - Android notifications
  - `react-native-background-timer` - Background task execution
  - `react-native-background-fetch` - iOS background refresh
  - `@notifee/react-native` - Advanced notifications with lock screen support
- **State Management:** Zustand or Redux Toolkit
- **Local Database:** SQLite (react-native-sqlite-storage)
- **Date/Time:** date-fns or dayjs

---

## Architecture

### Core Timer Engine
```
┌─────────────────────────────────────────┐
│  Core Timer Engine (TypeScript)         │
│  ├─ EventScheduler                      │
│  ├─ TimerManager                        │
│  ├─ NotificationDispatcher              │
│  └─ PluginRegistry                      │
└──────────┬──────────────────────────────┘
           │
           │ Plugin API Interface
           │
┌──────────▼──────────────────────────────┐
│  Event Type Plugins                     │
│  ├─ MedicineTrackerPlugin               │
│  ├─ CookingTimerPlugin                  │
│  ├─ ExerciseTrackerPlugin               │
│  └─ CustomPlugin (extensible)           │
└─────────────────────────────────────────┘
           │
           │ Native Bridge
           │
┌──────────▼──────────────────────────────┐
│  Platform-Specific Features             │
│  ├─ iOS: Local Notifications            │
│  ├─ Android: Foreground Service         │
│  ├─ Lock Screen Integration             │
│  └─ Background Task Scheduling          │
└─────────────────────────────────────────┘
```

### Plugin Interface
```typescript
interface TimerPlugin {
  id: string;
  name: string;
  icon: string;
  category: EventCategory;

  // Configuration
  defaultSettings: PluginSettings;
  customFields: FieldDefinition[];

  // Lifecycle hooks
  onCreate: (event: TimerEvent) => Promise<void>;
  onTrigger: (event: TimerEvent) => Promise<void>;
  onUpdate?: (progress: ProgressData) => void;
  onCancel?: (event: TimerEvent) => Promise<void>;
  onComplete?: (event: TimerEvent) => Promise<void>;

  // UI Components
  renderSetupScreen: () => React.ComponentType;
  renderActiveScreen?: () => React.ComponentType;
  renderHistoryItem?: () => React.ComponentType;
}
```

---

## Implementation Phases

### **Phase 1: Foundation & Core Engine** (Weeks 1-2)

#### Objectives:
- Set up React Native project with TypeScript
- Implement core timer engine
- Create plugin architecture
- Basic event scheduling

#### Deliverables:
1. Project scaffolding with TypeScript configuration
2. Core timer engine classes:
   - `EventScheduler` - Manages scheduled events
   - `TimerManager` - Handles countdown timers
   - `PluginRegistry` - Manages event type plugins
3. Plugin interface definition
4. Basic state management setup
5. SQLite database schema for events
6. Unit tests for core engine

#### Technical Details:
```typescript
// Core Engine Components
class EventScheduler {
  scheduleEvent(event: TimerEvent): void
  cancelEvent(eventId: string): void
  updateEvent(eventId: string, updates: Partial<TimerEvent>): void
  getUpcomingEvents(): TimerEvent[]
}

class TimerManager {
  startTimer(duration: number, callback: () => void): string
  pauseTimer(timerId: string): void
  resumeTimer(timerId: string): void
  cancelTimer(timerId: string): void
}
```

---

### **Phase 2: Native Platform Integration** (Weeks 3-4)

#### Objectives:
- Implement background task execution
- Add local notifications
- Lock screen integration
- Platform-specific optimizations

#### Deliverables:
1. **iOS Integration:**
   - Background fetch configuration
   - Local notification setup
   - Lock screen timer display
   - App extension for widgets (optional)

2. **Android Integration:**
   - Foreground service for background timers
   - Notification channels
   - Lock screen notifications with actions
   - AlarmManager for precise timing

3. Native modules for:
   - Accurate background timers
   - System-level notifications
   - Lock screen UI updates

#### Lock Screen Access:
**iOS:**
```swift
// Lock screen notifications with Live Activities (iOS 16.1+)
UNMutableNotificationContent().categoryIdentifier = "TIMER_CATEGORY"
```

**Android:**
```kotlin
// Full-screen intent for lock screen
notification.setFullScreenIntent(pendingIntent, true)
notification.setCategory(NotificationCompat.CATEGORY_ALARM)
```

---

### **Phase 3: MVP Event Plugins** (Weeks 5-6)

#### Objectives:
- Implement 3 core event types
- Create plugin templates
- Build UI for each event type

#### Deliverables:

1. **Medicine Tracker Plugin**
   - Schedule multiple daily doses
   - Recurring patterns (daily for X days)
   - Medication database (name, dosage)
   - Compliance tracking

2. **Cooking Timer Plugin**
   - Preset templates (rice, steak, bread)
   - Multiple simultaneous timers
   - Custom timer names
   - Sound customization

3. **Exercise Tracker Plugin**
   - Workout schedules
   - Rest interval timers
   - Daily reminder patterns
   - Progress tracking

#### Plugin Template:
```typescript
class MedicineTrackerPlugin implements TimerPlugin {
  id = 'medicine-tracker';
  name = 'Medicine Reminder';

  customFields = [
    { name: 'medicineName', type: 'string', required: true },
    { name: 'dosage', type: 'string', required: true },
    { name: 'frequency', type: 'number', default: 1 },
    { name: 'duration', type: 'number', default: 7 }
  ];

  async onTrigger(event: TimerEvent) {
    await this.sendNotification(event);
    await this.logDose(event);
  }
}
```

---

### **Phase 4: UI/UX Development** (Weeks 7-8)

#### Objectives:
- Build main user interface
- Create event management screens
- Implement plugin selection flow
- Design lock screen widgets

#### Deliverables:
1. Main screens:
   - Home/Dashboard (active timers)
   - Event creation flow
   - Plugin selector
   - Active events list
   - History/logs

2. UI Components:
   - Timer display (circular progress)
   - Event cards
   - Plugin configuration forms
   - Quick action buttons

3. Navigation:
   - React Navigation setup
   - Deep linking for notifications
   - Tab-based navigation

4. Design System:
   - Color scheme (dark/light mode)
   - Typography
   - Component library
   - Animations

---

### **Phase 5: Data Persistence & Sync** (Weeks 9-10)

#### Objectives:
- Implement robust data storage
- Event history and analytics
- Backup/restore functionality
- Settings persistence

#### Deliverables:
1. Database schema:
   - Events table
   - Event history
   - Plugin configurations
   - User settings

2. Data services:
   - CRUD operations
   - Migration system
   - Data export (JSON/CSV)
   - Local backup

3. Analytics:
   - Event completion rates
   - Usage patterns
   - Plugin statistics

---

### **Phase 6: Testing & Optimization** (Weeks 11-12)

#### Objectives:
- Comprehensive testing
- Performance optimization
- Battery usage optimization
- Bug fixes

#### Deliverables:
1. Testing:
   - Unit tests (Jest)
   - Integration tests
   - E2E tests (Detox)
   - Manual QA testing

2. Performance:
   - Background task optimization
   - Memory leak detection
   - Battery consumption testing
   - Timer accuracy validation

3. Edge cases:
   - App termination handling
   - System reboot handling
   - Timezone changes
   - Low battery mode

---

### **Phase 7: MVP Release** (Week 13)

#### Objectives:
- App store submission
- Beta testing
- Documentation
- User onboarding

#### Deliverables:
1. Store assets:
   - App icons
   - Screenshots
   - Store descriptions
   - Privacy policy

2. Beta release:
   - TestFlight (iOS)
   - Internal testing (Android)
   - User feedback collection

3. Documentation:
   - User guide
   - Plugin development guide
   - API documentation

---

## Post-MVP Enhancements

### **Phase 8: AI Integration** (Future)
- Voice input for event creation
- Natural language processing
- Voice feedback/confirmations
- Smart suggestions based on patterns
- Predictive scheduling

### **Phase 9: Advanced Features** (Future)
- Cloud sync
- Multi-device support
- Social features (shared timers)
- Custom plugin marketplace
- Widget extensions
- Apple Watch / Wear OS support
- Integration with health apps
- Calendar integration

---

## Technical Considerations

### Lock Screen Integration Details

**iOS:**
- Use Local Notifications with custom actions
- Live Activities (iOS 16.1+) for dynamic updates
- Widget Extension for quick access
- Critical Alerts for important timers (requires special entitlement)

**Android:**
- Foreground Service with persistent notification
- Full-screen intent for lock screen display
- Notification actions (pause, stop, snooze)
- Direct Boot support (device encryption)

### Background Execution Challenges

**iOS Limitations:**
- Background execution limited to ~30 seconds
- Background fetch runs at system discretion
- Solution: Use Local Notifications scheduled in advance

**Android:**
- Doze mode restrictions
- Battery optimization killing background tasks
- Solution: Foreground Service + AlarmManager (exact alarms)

### Accuracy Requirements
- Use platform-specific precise timer APIs
- iOS: DispatchSourceTimer
- Android: AlarmManager.setExactAndAllowWhileIdle()
- Fallback to JS timers for UI updates only

---

## Development Environment Setup

### Prerequisites
- Node.js 18+
- React Native CLI
- Xcode 15+ (for iOS)
- Android Studio (for Android)
- CocoaPods (for iOS dependencies)

### Initial Setup
```bash
# Create React Native project
npx react-native@latest init TimeTrackerApp --template react-native-template-typescript

# Install core dependencies
npm install zustand date-fns
npm install react-native-sqlite-storage
npm install @notifee/react-native
npm install react-native-background-actions

# iOS specific
cd ios && pod install && cd ..

# Run
npm run ios
npm run android
```

---

## Success Metrics (MVP)

1. **Functionality:**
   - ✓ Create/edit/delete events
   - ✓ Accurate timer execution (±1 second)
   - ✓ Lock screen notifications work
   - ✓ Background execution reliable
   - ✓ 3 event types functional

2. **Performance:**
   - App launch < 2 seconds
   - Battery drain < 5% per day
   - Memory usage < 100MB
   - No crashes for 24h continuous use

3. **User Experience:**
   - Onboarding flow < 30 seconds
   - Event creation < 1 minute
   - Clear, non-intrusive notifications
   - Intuitive UI (no manual needed)

---

## Risk Mitigation

| Risk | Impact | Mitigation |
|------|--------|------------|
| Battery drain | High | Use native alarms, minimize background tasks |
| OS killing background tasks | High | Implement foreground services (Android), use scheduled notifications (iOS) |
| Timer inaccuracy | Medium | Use platform-specific precise timer APIs |
| Complex plugin system | Medium | Start simple, iterate based on needs |
| App store rejection | Low | Follow guidelines, test thoroughly |

---

## Timeline Summary

- **Phase 1-2:** Foundation (4 weeks)
- **Phase 3-4:** Features & UI (4 weeks)
- **Phase 5-6:** Polish & Testing (4 weeks)
- **Phase 7:** Release (1 week)

**Total MVP Timeline: ~13 weeks (3 months)**

---

## Next Steps

1. Review and approve this plan
2. Set up development environment
3. Begin Phase 1 implementation
4. Weekly progress reviews
5. Iterate based on feedback

---

*Last Updated: 2025-11-21*
