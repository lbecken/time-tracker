# Time Tracker App 🕐

A powerful, cross-platform mobile application for iOS and Android that helps you track time-based events with a pluggable architecture. Perfect for medicine reminders, cooking timers, workout schedules, and any custom time-tracking needs.

## ✨ Features

- **⏱️ Flexible Timers**: Countdown timers, scheduled events, and recurring reminders
- **🔌 Pluggable Architecture**: Easy-to-extend plugin system for custom event types
- **🔔 Lock Screen Integration**: View and interact with timers even when device is locked
- **📱 Cross-Platform**: Single codebase for iOS and Android using React Native
- **💾 Offline-First**: Full functionality without internet using SQLite
- **🎯 Smart Notifications**: Priority-based notifications with custom actions
- **📊 Progress Tracking**: Real-time progress updates and statistics
- **🔄 Background Execution**: Timers run accurately even when app is closed

## 📱 Built-In Plugins

### 💊 Medicine Tracker
- Schedule medication reminders at specific times
- Track compliance and missed doses
- Support for recurring prescriptions
- Customizable dosage and frequency

### 🍳 Cooking Timer
- Preset templates for common foods (rice, pasta, steak, bread, etc.)
- Multiple simultaneous timers
- Temperature and cooking notes
- Pause/resume functionality

### 💪 Exercise Tracker
- Workout timers with sets and reps
- Interval training (HIIT, Tabata, etc.)
- Rest period management
- Progress tracking and statistics
- Motivational messages

## 🏗️ Architecture

```
┌─────────────────────────────────────┐
│  Core Timer Engine                  │
│  ├─ EventScheduler                  │
│  ├─ TimerManager                    │
│  ├─ PluginRegistry                  │
│  └─ NotificationDispatcher          │
└──────────┬──────────────────────────┘
           │
           ├─ Medicine Tracker Plugin
           ├─ Cooking Timer Plugin
           ├─ Exercise Tracker Plugin
           └─ Your Custom Plugins
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- React Native development environment
- Xcode 15+ (for iOS)
- Android Studio (for Android)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd time-tracker

# Install dependencies
npm install

# iOS setup
cd ios && pod install && cd ..

# Run the app
npm run ios     # For iOS
npm run android # For Android
```

### Basic Usage

```typescript
import { timerEngine } from '@core/index';
import { createCookingTimer } from '@utils/eventFactory';
import useAppStore from '@store/appStore';

// Initialize the app
await timerEngine.initialize();

// Create a cooking timer
const pastaTimer = createCookingTimer('Spaghetti', 12, 'High heat');

// Add and start the timer
const { addEvent, startTimer } = useAppStore.getState();
await addEvent(pastaTimer);
await startTimer(pastaTimer.id);
```

## 📖 Documentation

- **[Project Plan](PROJECT_PLAN.md)**: Complete implementation roadmap with phases
- **[Developer Guide](DEVELOPER_GUIDE.md)**: Comprehensive guide for developers
- **[Usage Examples](examples/usage-examples.ts)**: Practical code examples

## 🔌 Creating Custom Plugins

Creating a custom plugin is simple! Here's a minimal example:

```typescript
import { TimerPlugin, EventCategory, FieldType } from '@types/index';

export class MyCustomPlugin implements TimerPlugin {
  id = 'my-custom-plugin';
  name = 'My Custom Plugin';
  description = 'Does something awesome';
  icon = '⭐';
  category = EventCategory.TIMER;
  version = '1.0.0';

  defaultSettings = {
    enableSound: true,
  };

  customFields = [
    {
      name: 'customField',
      label: 'Custom Field',
      type: FieldType.STRING,
      required: true,
    },
  ];

  async onCreate(event: TimerEvent): Promise<void> {
    console.log('Event created!');
  }

  async onTrigger(event: TimerEvent): Promise<void> {
    console.log('Event triggered!');
  }
}
```

See the [Developer Guide](DEVELOPER_GUIDE.md) for detailed instructions.

## 🎯 Use Cases

### Medicine Management
- Daily vitamins
- Antibiotic courses
- Multiple medications at different times
- Compliance tracking

### Cooking
- Multiple dishes cooking simultaneously
- Preset timers for common foods
- Reminders to check/flip/stir

### Fitness & Health
- Workout intervals
- Rest period timers
- Water intake reminders
- Stretching breaks

### Productivity
- Pomodoro timers
- Break reminders
- Meeting alerts
- Task time-boxing

### Custom Scenarios
- Plant watering schedules
- Pet feeding reminders
- Laundry timers
- Parking meter alerts

## 🛠️ Technology Stack

- **Framework**: React Native 0.73 with TypeScript
- **State Management**: Zustand
- **Database**: SQLite (react-native-sqlite-storage)
- **Notifications**: @notifee/react-native
- **Date/Time**: date-fns
- **Navigation**: React Navigation
- **Testing**: Jest + Detox

## 📱 Platform-Specific Features

### iOS
- ✅ Lock screen Live Activities (iOS 16.1+)
- ✅ Critical alerts (bypass Do Not Disturb)
- ✅ Background fetch
- ✅ Widget extensions
- ✅ Apple Health integration (planned)

### Android
- ✅ Foreground service for reliable background execution
- ✅ Full-screen intent for lock screen access
- ✅ Exact alarms for precise timing
- ✅ Notification channels
- ✅ Google Fit integration (planned)

## 🗺️ Roadmap

### Phase 1: Foundation ✅ (Current)
- [x] Core timer engine
- [x] Plugin architecture
- [x] Database layer
- [x] Basic plugins (Medicine, Cooking, Exercise)

### Phase 2: Native Integration (In Progress)
- [ ] iOS background fetch
- [ ] Android foreground service
- [ ] Lock screen integration
- [ ] Platform-specific optimizations

### Phase 3: UI/UX
- [ ] Main screens and navigation
- [ ] Event creation flow
- [ ] Plugin selector UI
- [ ] Dark mode support

### Phase 4: Polish
- [ ] Testing and optimization
- [ ] Performance tuning
- [ ] Battery optimization
- [ ] Bug fixes

### Phase 5: MVP Release
- [ ] App store submission
- [ ] Beta testing
- [ ] User documentation
- [ ] Marketing materials

### Post-MVP (Future)
- [ ] AI voice input
- [ ] Cloud sync
- [ ] Multi-device support
- [ ] Plugin marketplace
- [ ] Apple Watch / Wear OS
- [ ] Health app integrations

## 🤝 Contributing

Contributions are welcome! Please read the [Developer Guide](DEVELOPER_GUIDE.md) first.

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-plugin`)
3. Commit your changes (`git commit -m 'Add amazing plugin'`)
4. Push to the branch (`git push origin feature/amazing-plugin`)
5. Open a Pull Request

## 📄 License

MIT License - see LICENSE file for details

## 🙏 Acknowledgments

- React Native team for the excellent framework
- Notifee for advanced notification support
- All open-source contributors

## 📞 Support

- **Issues**: [GitHub Issues](https://github.com/your-repo/time-tracker/issues)
- **Discussions**: [GitHub Discussions](https://github.com/your-repo/time-tracker/discussions)
- **Email**: support@timetracker.app

## 📊 Project Status

**Status**: Phase 1 Complete (Foundation & Core Engine)
**Version**: 0.1.0 (Pre-MVP)
**Last Updated**: 2025-11-21

---

**Made with ❤️ for better time management**
