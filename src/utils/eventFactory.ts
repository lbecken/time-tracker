/**
 * Event Factory - Helper functions to create timer events
 */

import {
  TimerEvent,
  EventStatus,
  EventCategory,
  RecurrencePattern,
  RecurrenceConfig,
} from '@types/index';
import { addDays, addWeeks, addMonths, setHours, setMinutes } from 'date-fns';

/**
 * Generate unique event ID
 */
export function generateEventId(): string {
  return `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Create a countdown timer event
 */
export function createTimerEvent(
  pluginId: string,
  name: string,
  durationMinutes: number,
  customData: Record<string, any> = {},
  description?: string,
): TimerEvent {
  const id = generateEventId();
  const duration = durationMinutes * 60 * 1000; // Convert to milliseconds

  return {
    id,
    pluginId,
    name,
    description,
    category: EventCategory.TIMER,
    status: EventStatus.SCHEDULED,
    createdAt: new Date(),
    duration,
    remainingTime: duration,
    customData,
    notificationConfig: {
      enabled: true,
      title: name,
      body: description || `Timer for ${name}`,
      priority: 'medium',
      sound: 'default',
      vibrate: true,
    },
  };
}

/**
 * Create a scheduled event (one-time)
 */
export function createScheduledEvent(
  pluginId: string,
  name: string,
  scheduledFor: Date,
  customData: Record<string, any> = {},
  description?: string,
): TimerEvent {
  const id = generateEventId();

  return {
    id,
    pluginId,
    name,
    description,
    category: EventCategory.SCHEDULED,
    status: EventStatus.SCHEDULED,
    createdAt: new Date(),
    scheduledFor,
    customData,
    notificationConfig: {
      enabled: true,
      title: name,
      body: description || `Reminder: ${name}`,
      priority: 'high',
      sound: 'default',
      vibrate: true,
    },
  };
}

/**
 * Create a recurring event
 */
export function createRecurringEvent(
  pluginId: string,
  name: string,
  scheduledFor: Date,
  recurrence: RecurrenceConfig,
  customData: Record<string, any> = {},
  description?: string,
): TimerEvent {
  const id = generateEventId();

  return {
    id,
    pluginId,
    name,
    description,
    category: EventCategory.RECURRING,
    status: EventStatus.SCHEDULED,
    createdAt: new Date(),
    scheduledFor,
    recurrence,
    customData,
    notificationConfig: {
      enabled: true,
      title: name,
      body: description || `Recurring reminder: ${name}`,
      priority: 'high',
      sound: 'default',
      vibrate: true,
    },
  };
}

/**
 * Create a daily recurring event
 */
export function createDailyEvent(
  pluginId: string,
  name: string,
  timeOfDay: string, // HH:mm format
  durationDays: number,
  customData: Record<string, any> = {},
  description?: string,
): TimerEvent {
  const [hours, minutes] = timeOfDay.split(':').map(Number);
  const now = new Date();
  let scheduledFor = setHours(setMinutes(now, minutes), hours);

  // If the time has passed today, schedule for tomorrow
  if (scheduledFor < now) {
    scheduledFor = addDays(scheduledFor, 1);
  }

  const recurrence: RecurrenceConfig = {
    pattern: RecurrencePattern.DAILY,
    interval: 1,
    timeOfDay,
    endDate: addDays(now, durationDays),
  };

  return createRecurringEvent(pluginId, name, scheduledFor, recurrence, customData, description);
}

/**
 * Create a weekly recurring event
 */
export function createWeeklyEvent(
  pluginId: string,
  name: string,
  daysOfWeek: number[], // 0 = Sunday, 6 = Saturday
  timeOfDay: string, // HH:mm format
  durationWeeks: number,
  customData: Record<string, any> = {},
  description?: string,
): TimerEvent {
  const [hours, minutes] = timeOfDay.split(':').map(Number);
  const now = new Date();

  // Find next occurrence
  const currentDay = now.getDay();
  const sortedDays = [...daysOfWeek].sort((a, b) => a - b);
  const nextDay = sortedDays.find(day => day > currentDay) || sortedDays[0];
  const daysToAdd = nextDay > currentDay ? nextDay - currentDay : 7 - currentDay + nextDay;

  let scheduledFor = addDays(now, daysToAdd);
  scheduledFor = setHours(setMinutes(scheduledFor, minutes), hours);

  const recurrence: RecurrenceConfig = {
    pattern: RecurrencePattern.CUSTOM,
    interval: 1,
    timeOfDay,
    daysOfWeek,
    endDate: addWeeks(now, durationWeeks),
  };

  return createRecurringEvent(pluginId, name, scheduledFor, recurrence, customData, description);
}

/**
 * Create a monthly recurring event
 */
export function createMonthlyEvent(
  pluginId: string,
  name: string,
  dayOfMonth: number,
  timeOfDay: string, // HH:mm format
  durationMonths: number,
  customData: Record<string, any> = {},
  description?: string,
): TimerEvent {
  const [hours, minutes] = timeOfDay.split(':').map(Number);
  const now = new Date();
  let scheduledFor = new Date(now.getFullYear(), now.getMonth(), dayOfMonth, hours, minutes);

  // If the date has passed this month, schedule for next month
  if (scheduledFor < now) {
    scheduledFor = addMonths(scheduledFor, 1);
  }

  const recurrence: RecurrenceConfig = {
    pattern: RecurrencePattern.MONTHLY,
    interval: 1,
    timeOfDay,
    endDate: addMonths(now, durationMonths),
  };

  return createRecurringEvent(pluginId, name, scheduledFor, recurrence, customData, description);
}

/**
 * Create a medicine reminder event
 */
export function createMedicineReminder(
  medicineName: string,
  dosage: string,
  timesPerDay: number,
  durationDays: number,
  times: string[], // Array of HH:mm times
  withFood: boolean = false,
  notes?: string,
): TimerEvent[] {
  const events: TimerEvent[] = [];

  for (const time of times) {
    const event = createDailyEvent(
      'medicine-tracker',
      `Take ${medicineName}`,
      time,
      durationDays,
      {
        medicineName,
        dosage,
        frequency: timesPerDay,
        duration: durationDays,
        times: times.join(', '),
        withFood,
        notes,
      },
      `${dosage}${withFood ? ' with food' : ''}`,
    );

    events.push(event);
  }

  return events;
}

/**
 * Create a cooking timer event
 */
export function createCookingTimer(
  dishName: string,
  durationMinutes: number,
  temperature?: string,
  notes?: string,
): TimerEvent {
  return createTimerEvent(
    'cooking-timer',
    dishName,
    durationMinutes,
    {
      dishName,
      temperature,
      notes,
      preset: 'custom',
    },
    notes,
  );
}

/**
 * Create an exercise timer event
 */
export function createExerciseTimer(
  exerciseName: string,
  exerciseType: string,
  durationMinutes: number,
  sets?: number,
  reps?: number,
  restPeriod?: number,
  intensity?: string,
  notes?: string,
): TimerEvent {
  return createTimerEvent(
    'exercise-tracker',
    exerciseName,
    durationMinutes,
    {
      exerciseType,
      exerciseName,
      sets,
      reps,
      restPeriod,
      intensity,
      targetDuration: durationMinutes,
      notes,
    },
    notes,
  );
}
