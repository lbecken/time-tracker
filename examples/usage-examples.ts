/**
 * Usage Examples - Practical examples of using the Time Tracker App
 */

import { timerEngine } from '@core/index';
import {
  createTimerEvent,
  createScheduledEvent,
  createDailyEvent,
  createWeeklyEvent,
  createMedicineReminder,
  createCookingTimer,
  createExerciseTimer,
} from '@utils/eventFactory';
import useAppStore from '@store/appStore';
import { ALL_PLUGINS } from '@plugins/index';

// ============================================================================
// EXAMPLE 1: Initialize the App
// ============================================================================

export async function example1_InitializeApp() {
  console.log('=== Example 1: Initialize App ===');

  try {
    // Initialize timer engine
    await timerEngine.initialize();

    // Register all built-in plugins
    for (const plugin of ALL_PLUGINS) {
      await timerEngine.registerPlugin(plugin);
    }

    console.log('App initialized successfully!');
    console.log(`Registered ${ALL_PLUGINS.length} plugins`);

    // Get statistics
    const stats = await timerEngine.getStatistics();
    console.log('Engine stats:', stats);
  } catch (error) {
    console.error('Initialization failed:', error);
  }
}

// ============================================================================
// EXAMPLE 2: Create a Simple Cooking Timer
// ============================================================================

export async function example2_CookingTimer() {
  console.log('=== Example 2: Cooking Timer ===');

  // Create a 12-minute pasta timer
  const pastaTimer = createCookingTimer(
    'Spaghetti',
    12, // 12 minutes
    'High heat',
    'Stir every 3 minutes'
  );

  // Add to store and start
  const { addEvent, startTimer } = useAppStore.getState();
  await addEvent(pastaTimer);
  await startTimer(pastaTimer.id);

  console.log(`Pasta timer started: ${pastaTimer.id}`);
  console.log(`Duration: ${pastaTimer.duration! / 1000}s`);
}

// ============================================================================
// EXAMPLE 3: Medicine Reminders
// ============================================================================

export async function example3_MedicineReminders() {
  console.log('=== Example 3: Medicine Reminders ===');

  // Create medicine reminders for antibiotics
  // Take 3 times daily for 5 days at specific times
  const medicineEvents = createMedicineReminder(
    'Amoxicillin',
    '500mg',
    3, // 3 times per day
    5, // for 5 days
    ['08:00', '14:00', '20:00'], // specific times
    true, // take with food
    'Take with full glass of water'
  );

  const { addEvent } = useAppStore.getState();

  for (const event of medicineEvents) {
    await addEvent(event);
    console.log(`Medicine reminder created: ${event.name} at ${event.scheduledFor}`);
  }

  console.log(`Created ${medicineEvents.length} medicine reminders`);
}

// ============================================================================
// EXAMPLE 4: Workout Schedule
// ============================================================================

export async function example4_WorkoutSchedule() {
  console.log('=== Example 4: Workout Schedule ===');

  // Create weekly workout reminders
  // Monday, Wednesday, Friday at 6 PM for 12 weeks
  const workoutReminder = createWeeklyEvent(
    'exercise-tracker',
    'Gym Session',
    [1, 3, 5], // Mon, Wed, Fri (0 = Sunday)
    '18:00', // 6 PM
    12, // 12 weeks
    {
      exerciseType: 'strength',
      targetDuration: 60, // 1 hour
      intensity: 'high',
      notes: 'Full body workout',
    },
    'Time to hit the gym!'
  );

  const { addEvent } = useAppStore.getState();
  await addEvent(workoutReminder);

  console.log('Workout schedule created');
  console.log(`Next workout: ${workoutReminder.scheduledFor}`);
}

// ============================================================================
// EXAMPLE 5: HIIT Workout Timer
// ============================================================================

export async function example5_HIITWorkout() {
  console.log('=== Example 5: HIIT Workout Timer ===');

  // Create a 20-minute HIIT workout timer
  const hiitTimer = createExerciseTimer(
    'HIIT Session',
    'hiit',
    20, // 20 minutes
    8, // 8 rounds
    undefined, // no specific reps
    10, // 10s rest between rounds
    'max',
    '20s work, 10s rest'
  );

  const { addEvent, startTimer } = useAppStore.getState();
  await addEvent(hiitTimer);
  await startTimer(hiitTimer.id);

  console.log('HIIT workout started!');
}

// ============================================================================
// EXAMPLE 6: Scheduled Event (Meeting Reminder)
// ============================================================================

export async function example6_MeetingReminder() {
  console.log('=== Example 6: Meeting Reminder ===');

  // Create a reminder for a meeting tomorrow at 2:30 PM
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(14, 30, 0, 0);

  const meetingReminder = createScheduledEvent(
    'custom-plugin',
    'Team Meeting',
    tomorrow,
    {
      location: 'Conference Room A',
      attendees: ['John', 'Sarah', 'Mike'],
      agenda: 'Q4 Planning',
    },
    'Quarterly planning meeting'
  );

  const { addEvent } = useAppStore.getState();
  await addEvent(meetingReminder);

  console.log('Meeting reminder created');
  console.log(`Scheduled for: ${meetingReminder.scheduledFor}`);
}

// ============================================================================
// EXAMPLE 7: Daily Water Reminder
// ============================================================================

export async function example7_WaterReminder() {
  console.log('=== Example 7: Water Reminder ===');

  // Create water reminders every 2 hours from 8 AM to 8 PM
  const waterTimes = ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00'];

  const { addEvent } = useAppStore.getState();

  for (const time of waterTimes) {
    const waterReminder = createDailyEvent(
      'custom-plugin',
      'Drink Water',
      time,
      365, // repeat for a year
      {
        cupSize: 250, // ml
        dailyGoal: 2000, // 2 liters
      },
      'Stay hydrated! 💧'
    );

    await addEvent(waterReminder);
  }

  console.log(`Created ${waterTimes.length} water reminders`);
}

// ============================================================================
// EXAMPLE 8: Pause/Resume Timer
// ============================================================================

export async function example8_PauseResumeTimer() {
  console.log('=== Example 8: Pause/Resume Timer ===');

  // Create a 25-minute Pomodoro timer
  const pomodoroTimer = createTimerEvent(
    'cooking-timer',
    'Pomodoro Focus',
    25,
    { preset: 'custom' },
    'Deep work session'
  );

  const { addEvent, startTimer, pauseTimer, resumeTimer } = useAppStore.getState();

  // Start timer
  await addEvent(pomodoroTimer);
  await startTimer(pomodoroTimer.id);
  console.log('Pomodoro started');

  // Simulate pause after 10 seconds
  setTimeout(async () => {
    await pauseTimer(pomodoroTimer.id);
    console.log('Pomodoro paused');

    // Resume after 5 seconds
    setTimeout(async () => {
      await resumeTimer(pomodoroTimer.id);
      console.log('Pomodoro resumed');
    }, 5000);
  }, 10000);
}

// ============================================================================
// EXAMPLE 9: Monitor Timer Progress
// ============================================================================

export async function example9_MonitorProgress() {
  console.log('=== Example 9: Monitor Timer Progress ===');

  const timer = createTimerEvent('cooking-timer', 'Test Timer', 5); // 5 minutes

  const { addEvent } = useAppStore.getState();
  await addEvent(timer);

  // Start with progress callback
  await timerEngine.startTimer(
    timer.id,
    progress => {
      console.log(`Progress: ${progress.percentage.toFixed(1)}%`);
      console.log(`Elapsed: ${progress.elapsedTime}ms`);
      console.log(`Remaining: ${progress.remainingTime}ms`);
    },
    () => {
      console.log('Timer completed!');
    }
  );
}

// ============================================================================
// EXAMPLE 10: Get Active Events
// ============================================================================

export async function example10_GetActiveEvents() {
  console.log('=== Example 10: Get Active Events ===');

  // Get all active timers
  const activeTimers = timerEngine.getActiveTimers();
  console.log(`Active timers: ${activeTimers.length}`);

  activeTimers.forEach(timer => {
    const progress = timerEngine.getTimerProgress(timer.eventId);
    if (progress) {
      console.log(`Timer ${timer.eventId}: ${progress.percentage.toFixed(1)}% complete`);
    }
  });

  // Get upcoming scheduled events
  const upcomingEvents = timerEngine.getUpcomingEvents(10);
  console.log(`Upcoming events: ${upcomingEvents.length}`);

  upcomingEvents.forEach(event => {
    console.log(`- ${event.name} at ${event.scheduledFor}`);
  });
}

// ============================================================================
// EXAMPLE 11: Event History
// ============================================================================

export async function example11_EventHistory() {
  console.log('=== Example 11: Event History ===');

  const { events } = useAppStore.getState();

  if (events.length === 0) {
    console.log('No events found');
    return;
  }

  // Get history for first event
  const event = events[0];
  const database = (await import('@services/DatabaseService')).DatabaseService.getInstance();
  const history = await database.getEventHistory(event.id);

  console.log(`History for event: ${event.name}`);
  history.forEach(entry => {
    console.log(`- ${entry.action} at ${entry.timestamp}`);
  });
}

// ============================================================================
// EXAMPLE 12: Plugin Statistics
// ============================================================================

export async function example12_PluginStatistics() {
  console.log('=== Example 12: Plugin Statistics ===');

  const pluginRegistry = (await import('@core/PluginRegistry')).PluginRegistry.getInstance();

  for (const plugin of ALL_PLUGINS) {
    const stats = await pluginRegistry.getPluginStats(plugin.id);
    console.log(`\nPlugin: ${plugin.name}`);
    console.log(`  Total events: ${stats.totalEvents}`);
    console.log(`  Active: ${stats.activeEvents}`);
    console.log(`  Completed: ${stats.completedEvents}`);
    console.log(`  Cancelled: ${stats.cancelledEvents}`);
  }
}

// ============================================================================
// EXAMPLE 13: Batch Create Events
// ============================================================================

export async function example13_BatchCreateEvents() {
  console.log('=== Example 13: Batch Create Events ===');

  const { addEvent } = useAppStore.getState();

  // Create a week's worth of workout timers
  const workouts = [
    { name: 'Chest & Triceps', day: 1, time: '18:00' }, // Monday
    { name: 'Back & Biceps', day: 3, time: '18:00' }, // Wednesday
    { name: 'Legs & Shoulders', day: 5, time: '18:00' }, // Friday
  ];

  for (const workout of workouts) {
    const event = createWeeklyEvent(
      'exercise-tracker',
      workout.name,
      [workout.day],
      workout.time,
      12, // 12 weeks
      {
        exerciseType: 'strength',
        targetDuration: 60,
      }
    );

    await addEvent(event);
    console.log(`Created: ${workout.name}`);
  }

  console.log('Workout plan created!');
}

// ============================================================================
// EXAMPLE 14: Complete Event Management Workflow
// ============================================================================

export async function example14_CompleteWorkflow() {
  console.log('=== Example 14: Complete Workflow ===');

  // 1. Create event
  const timer = createCookingTimer('Bread', 45, '350°F', 'Check after 30 min');

  // 2. Add to store
  const { addEvent, startTimer, pauseTimer, resumeTimer, cancelTimer } = useAppStore.getState();
  await addEvent(timer);
  console.log('Event created');

  // 3. Start timer
  await startTimer(timer.id);
  console.log('Timer started');

  // 4. Check progress
  setTimeout(() => {
    const progress = timerEngine.getTimerProgress(timer.id);
    if (progress) {
      console.log(`Progress: ${progress.percentage.toFixed(1)}%`);
    }
  }, 5000);

  // 5. Pause
  setTimeout(async () => {
    await pauseTimer(timer.id);
    console.log('Timer paused');
  }, 10000);

  // 6. Resume
  setTimeout(async () => {
    await resumeTimer(timer.id);
    console.log('Timer resumed');
  }, 15000);

  // 7. Or cancel
  // setTimeout(async () => {
  //   await cancelTimer(timer.id);
  //   console.log('Timer cancelled');
  // }, 20000);
}

// ============================================================================
// Run All Examples
// ============================================================================

export async function runAllExamples() {
  console.log('====================================');
  console.log('Time Tracker App - Usage Examples');
  console.log('====================================\n');

  // Run examples in sequence
  await example1_InitializeApp();
  await new Promise(resolve => setTimeout(resolve, 1000));

  await example2_CookingTimer();
  await new Promise(resolve => setTimeout(resolve, 1000));

  await example3_MedicineReminders();
  await new Promise(resolve => setTimeout(resolve, 1000));

  await example4_WorkoutSchedule();
  await new Promise(resolve => setTimeout(resolve, 1000));

  await example10_GetActiveEvents();
  await new Promise(resolve => setTimeout(resolve, 1000));

  await example12_PluginStatistics();

  console.log('\n====================================');
  console.log('Examples completed!');
  console.log('====================================');
}
