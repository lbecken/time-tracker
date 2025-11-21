# Time Tracker App - Developer Guide

## Architecture Overview

The Time Tracker App is built with a modular, plugin-based architecture that allows easy extension and customization.

### Core Components

```
src/
├── core/               # Core timer engine
│   ├── TimerEngine.ts        # Main orchestrator
│   ├── EventScheduler.ts     # Scheduled events manager
│   ├── TimerManager.ts       # Countdown timers manager
│   ├── PluginRegistry.ts     # Plugin system manager
│   └── NotificationDispatcher.ts  # Notification handler
├── plugins/            # Event type plugins
│   ├── MedicineTrackerPlugin.ts
│   ├── CookingTimerPlugin.ts
│   └── ExerciseTrackerPlugin.ts
├── services/           # Support services
│   └── DatabaseService.ts    # SQLite database
├── store/              # State management
│   └── appStore.ts           # Zustand store
├── types/              # TypeScript definitions
│   └── index.ts
└── utils/              # Utility functions
    ├── eventFactory.ts
    └── timeFormatter.ts
```

## Getting Started

### 1. Installation

```bash
# Install dependencies
npm install

# iOS specific
cd ios && pod install && cd ..

# Run
npm run ios     # For iOS
npm run android # For Android
```

### 2. Initialize the Timer Engine

```typescript
import { timerEngine } from '@core/index';
import { ALL_PLUGINS } from '@plugins/index';

// Initialize on app startup
async function initializeApp() {
  try {
    // Initialize timer engine
    await timerEngine.initialize();

    // Register all plugins
    for (const plugin of ALL_PLUGINS) {
      await timerEngine.registerPlugin(plugin);
    }

    console.log('App initialized successfully');
  } catch (error) {
    console.error('Initialization failed:', error);
  }
}
```

### 3. Create Your First Event

```typescript
import { createTimerEvent } from '@utils/eventFactory';
import useAppStore from '@store/appStore';

// Create a 25-minute Pomodoro timer
const pomodoroTimer = createTimerEvent(
  'cooking-timer',
  'Pomodoro Focus Session',
  25,
  { notes: 'Deep work time' }
);

// Add to store
const { addEvent, startTimer } = useAppStore.getState();
await addEvent(pomodoroTimer);
await startTimer(pomodoroTimer.id);
```

## Creating Custom Plugins

### Plugin Interface

Every plugin must implement the `TimerPlugin` interface:

```typescript
interface TimerPlugin {
  // Metadata
  id: string;
  name: string;
  description: string;
  icon: string;
  category: EventCategory;
  version: string;

  // Configuration
  defaultSettings: PluginSettings;
  customFields: FieldDefinition[];

  // Lifecycle hooks
  onCreate: (event: TimerEvent) => Promise<void>;
  onStart?: (event: TimerEvent) => Promise<void>;
  onTrigger: (event: TimerEvent) => Promise<void>;
  onPause?: (event: TimerEvent) => Promise<void>;
  onResume?: (event: TimerEvent) => Promise<void>;
  onUpdate?: (event: TimerEvent, progress: ProgressData) => Promise<void>;
  onCancel?: (event: TimerEvent) => Promise<void>;
  onComplete?: (event: TimerEvent) => Promise<void>;
}
```

### Example: Water Reminder Plugin

```typescript
// src/plugins/WaterReminderPlugin.ts

import {
  TimerPlugin,
  TimerEvent,
  EventCategory,
  FieldType,
} from '@types/index';

export class WaterReminderPlugin implements TimerPlugin {
  id = 'water-reminder';
  name = 'Water Reminder';
  description = 'Stay hydrated with regular water reminders';
  icon = '💧';
  category = EventCategory.RECURRING;
  version = '1.0.0';

  defaultSettings = {
    enableSound: true,
    cupSize: 250, // ml
  };

  customFields = [
    {
      name: 'cupSize',
      label: 'Cup Size (ml)',
      type: FieldType.NUMBER,
      required: true,
      defaultValue: 250,
    },
    {
      name: 'dailyGoal',
      label: 'Daily Goal (ml)',
      type: FieldType.NUMBER,
      required: true,
      defaultValue: 2000,
    },
  ];

  async onCreate(event: TimerEvent): Promise<void> {
    const { cupSize } = event.customData;

    event.notificationConfig.title = '💧 Time to drink water!';
    event.notificationConfig.body = `Drink ${cupSize}ml of water`;

    // Initialize tracking
    event.customData.consumed = 0;
    event.customData.log = [];
  }

  async onTrigger(event: TimerEvent): Promise<void> {
    console.log('Water reminder triggered!');

    // Log trigger time
    event.customData.log.push({
      timestamp: new Date().toISOString(),
      reminded: true,
    });
  }

  async onComplete(event: TimerEvent): Promise<void> {
    const { cupSize, consumed = 0, dailyGoal } = event.customData;

    // Track consumption
    event.customData.consumed = consumed + cupSize;

    const percentage = (event.customData.consumed / dailyGoal) * 100;
    console.log(`Daily goal: ${percentage.toFixed(1)}% complete`);

    // Mark as drunk in log
    const lastLog = event.customData.log[event.customData.log.length - 1];
    if (lastLog) {
      lastLog.consumed = true;
      lastLog.consumedAt = new Date().toISOString();
    }
  }
}

// Export instance
export const waterReminderPlugin = new WaterReminderPlugin();
```

### Register Your Plugin

```typescript
import { timerEngine } from '@core/index';
import { waterReminderPlugin } from '@plugins/WaterReminderPlugin';

await timerEngine.registerPlugin(waterReminderPlugin);
```

### Use Your Plugin

```typescript
import { createDailyEvent } from '@utils/eventFactory';

// Create water reminder every 2 hours from 8 AM to 8 PM
const times = ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00'];

for (const time of times) {
  const reminder = createDailyEvent(
    'water-reminder',
    'Drink Water',
    time,
    365, // Repeat for a year
    {
      cupSize: 250,
      dailyGoal: 2000,
    },
    'Stay hydrated!'
  );

  await timerEngine.createEvent(reminder);
}
```

## Event Types

### 1. Countdown Timers (EventCategory.TIMER)

Timers that count down from a specified duration.

```typescript
const cookingTimer = createTimerEvent(
  'cooking-timer',
  'Pasta',
  10, // 10 minutes
  { temperature: 'High', notes: 'Stir occasionally' }
);
```

### 2. Scheduled Events (EventCategory.SCHEDULED)

One-time events scheduled for a specific date/time.

```typescript
const appointment = createScheduledEvent(
  'custom-plugin',
  'Doctor Appointment',
  new Date('2025-11-25T14:30:00'),
  { location: 'Main Street Clinic' },
  'Annual checkup'
);
```

### 3. Recurring Events (EventCategory.RECURRING)

Events that repeat on a schedule.

```typescript
// Daily medicine at 8 AM for 7 days
const medicineReminder = createDailyEvent(
  'medicine-tracker',
  'Take Vitamins',
  '08:00',
  7,
  { medicineName: 'Vitamin D', dosage: '1000 IU' }
);

// Weekly workout on Mon, Wed, Fri at 6 PM
const workoutReminder = createWeeklyEvent(
  'exercise-tracker',
  'Gym Session',
  [1, 3, 5], // Monday, Wednesday, Friday
  '18:00',
  12, // 12 weeks
  { exerciseType: 'strength' }
);
```

## State Management

The app uses Zustand for state management. Access state using the `useAppStore` hook:

```typescript
import useAppStore, {
  selectActiveEvents,
  selectScheduledEvents
} from '@store/appStore';

function MyComponent() {
  // Get specific state
  const events = useAppStore(state => state.events);
  const addEvent = useAppStore(state => state.addEvent);

  // Use selectors for filtered data
  const activeEvents = useAppStore(selectActiveEvents);
  const scheduledEvents = useAppStore(selectScheduledEvents);

  // ... component logic
}
```

## Database Access

The app uses SQLite for persistence. Access through `DatabaseService`:

```typescript
import { DatabaseService } from '@services/DatabaseService';

const db = DatabaseService.getInstance();

// Get all events
const events = await db.getAllEvents();

// Get events by status
const activeEvents = await db.getEventsByStatus(EventStatus.ACTIVE);

// Get events by plugin
const cookingTimers = await db.getEventsByPlugin('cooking-timer');

// Get event history
const history = await db.getEventHistory('event_123');
```

## Notifications

### Platform-Specific Features

#### iOS
- **Critical Alerts**: High-priority notifications that bypass Do Not Disturb
- **Live Activities**: Real-time timer updates on lock screen (iOS 16.1+)
- **Notification Categories**: Custom actions (Mark as Done, Snooze, etc.)

#### Android
- **Foreground Service**: Keeps timers running even when app is closed
- **Full-Screen Intent**: Show timer on lock screen
- **Notification Channels**: Organized by importance level

### Custom Notification Actions

```typescript
event.notificationConfig.actions = [
  { id: 'done', title: 'Mark as Done' },
  { id: 'snooze', title: 'Snooze 5 min' },
  { id: 'cancel', title: 'Cancel' },
];
```

## Utility Functions

### Event Factory

Create events easily with helper functions:

```typescript
import {
  createTimerEvent,
  createScheduledEvent,
  createDailyEvent,
  createWeeklyEvent,
  createMedicineReminder,
  createCookingTimer,
  createExerciseTimer,
} from '@utils/eventFactory';

// Medicine reminder (creates multiple events for different times)
const medicineEvents = createMedicineReminder(
  'Aspirin',
  '500mg',
  2, // twice daily
  5, // for 5 days
  ['08:00', '20:00'], // times
  true, // with food
  'Take after meals'
);

// Cooking timer
const pastaTimer = createCookingTimer(
  'Spaghetti',
  12, // 12 minutes
  'High heat',
  'Stir every 3 minutes'
);

// Exercise timer
const workoutTimer = createExerciseTimer(
  'Push-ups',
  'strength',
  15, // 15 minutes total
  3, // 3 sets
  20, // 20 reps
  60, // 60s rest
  'high',
  'Keep core tight'
);
```

### Time Formatting

```typescript
import {
  formatDuration,
  formatDurationShort,
  formatTime,
  formatDate,
  formatDateTime,
  formatRelativeTime,
  getRemainingTimeText,
} from '@utils/timeFormatter';

// Format durations
formatDuration(125000); // "2m 5s"
formatDurationShort(125000); // "02:05"

// Format dates
formatTime(new Date(), true); // "14:30" (24h)
formatTime(new Date(), false); // "2:30 PM" (12h)
formatDate(new Date()); // "Nov 21, 2025"
formatDateTime(new Date()); // "Nov 21, 2025 14:30"

// Relative time
formatRelativeTime(new Date(Date.now() - 3600000)); // "1 hour ago"
getRemainingTimeText(new Date(Date.now() + 300000)); // "5m"
```

## Testing

### Unit Tests

```typescript
// Example: Test plugin lifecycle

import { MedicineTrackerPlugin } from '@plugins/MedicineTrackerPlugin';
import { createDailyEvent } from '@utils/eventFactory';

describe('MedicineTrackerPlugin', () => {
  const plugin = new MedicineTrackerPlugin();

  it('should initialize compliance tracking on create', async () => {
    const event = createDailyEvent(
      'medicine-tracker',
      'Test Medicine',
      '08:00',
      7,
      { medicineName: 'Test', dosage: '100mg' }
    );

    await plugin.onCreate(event);

    expect(event.customData.complianceLog).toBeDefined();
    expect(event.customData.takenDoses).toBe(0);
    expect(event.customData.missedDoses).toBe(0);
  });

  it('should track doses taken', async () => {
    // ... test implementation
  });
});
```

## Best Practices

### 1. Plugin Development

- **Keep plugins focused**: One plugin = one type of event
- **Use meaningful IDs**: Use kebab-case (e.g., `medicine-tracker`)
- **Provide clear field labels**: Users should understand what each field does
- **Handle errors gracefully**: Don't crash on invalid data
- **Log important events**: Use console.log for debugging

### 2. State Management

- **Use selectors**: Create reusable selectors for filtered data
- **Minimize re-renders**: Subscribe only to needed state slices
- **Keep actions simple**: Complex logic goes in the core engine

### 3. Performance

- **Batch operations**: Group related database writes
- **Use indexes**: Database queries should use indexed fields
- **Debounce updates**: Don't update UI on every tick (use UPDATE_INTERVAL)
- **Clean up timers**: Always call cleanup() on app shutdown

### 4. Notifications

- **Test on real devices**: Notification behavior varies by OS version
- **Handle permissions**: Check and request permissions before showing notifications
- **Provide clear actions**: Users should know what each button does
- **Use appropriate priority**: Don't abuse high-priority notifications

## Troubleshooting

### Timers not running in background

**iOS:**
- Enable Background Modes in Xcode
- Use Local Notifications (not JS timers)
- Test on real device (simulator has different behavior)

**Android:**
- Request battery optimization exemption
- Use Foreground Service
- Test with Doze mode enabled

### Notifications not showing

- Check notification permissions
- Verify notification channels are created (Android)
- Check Do Not Disturb settings
- Test on real device

### Database errors

- Ensure database is initialized before use
- Check for concurrent write operations
- Verify migration scripts run correctly

## Advanced Topics

### Custom Notification Sounds

iOS:
1. Add sound file to Xcode project
2. Reference by name: `sound: 'custom-sound.wav'`

Android:
1. Add to `android/app/src/main/res/raw/`
2. Reference by name: `sound: 'custom_sound'`

### Widget Integration

Create home screen widgets showing active timers (requires additional setup).

### Health App Integration

Sync exercise and medicine data with Apple Health or Google Fit.

### Cloud Sync

Implement cloud backup using Firebase, AWS, or custom backend.

## Resources

- [React Native Documentation](https://reactnative.dev/)
- [Notifee Documentation](https://notifee.app/)
- [Zustand Documentation](https://github.com/pmndrs/zustand)
- [date-fns Documentation](https://date-fns.org/)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Implement your plugin or feature
4. Add tests
5. Submit a pull request

## License

MIT License - see LICENSE file for details
