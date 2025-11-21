/**
 * EventScheduler - Manages scheduled events and their execution
 */

import {
  TimerEvent,
  EventStatus,
  EventCategory,
  ScheduledTask,
  RecurrencePattern,
} from '@types/index';
import { addDays, addWeeks, addMonths, setHours, setMinutes, parseISO } from 'date-fns';
import { DatabaseService } from '@services/DatabaseService';
import { NotificationDispatcher } from './NotificationDispatcher';

export class EventScheduler {
  private static instance: EventScheduler;
  private scheduledTasks: Map<string, ScheduledTask> = new Map();
  private taskTimers: Map<string, NodeJS.Timeout> = new Map();
  private database: DatabaseService;
  private notificationDispatcher: NotificationDispatcher;

  private constructor() {
    this.database = DatabaseService.getInstance();
    this.notificationDispatcher = NotificationDispatcher.getInstance();
  }

  public static getInstance(): EventScheduler {
    if (!EventScheduler.instance) {
      EventScheduler.instance = new EventScheduler();
    }
    return EventScheduler.instance;
  }

  /**
   * Schedule a new event
   */
  public async scheduleEvent(event: TimerEvent): Promise<void> {
    try {
      // Save event to database
      await this.database.saveEvent(event);

      // Create scheduled task
      const task: ScheduledTask = {
        taskId: `task_${event.id}`,
        eventId: event.id,
        scheduledFor: event.scheduledFor!,
        isRecurring: event.category === EventCategory.RECURRING,
        nextOccurrence: this.calculateNextOccurrence(event),
      };

      this.scheduledTasks.set(task.taskId, task);

      // Set up timer to trigger the event
      this.setupTaskTimer(event, task);

      // Schedule notification
      if (event.notificationConfig.enabled && event.scheduledFor) {
        await this.notificationDispatcher.scheduleNotification(event);
      }

      console.log(`Event scheduled: ${event.name} for ${event.scheduledFor}`);
    } catch (error) {
      console.error('Error scheduling event:', error);
      throw error;
    }
  }

  /**
   * Cancel a scheduled event
   */
  public async cancelEvent(eventId: string): Promise<void> {
    try {
      // Find and remove task
      const taskId = `task_${eventId}`;
      const task = this.scheduledTasks.get(taskId);

      if (task) {
        // Clear timer
        const timer = this.taskTimers.get(taskId);
        if (timer) {
          clearTimeout(timer);
          this.taskTimers.delete(taskId);
        }

        this.scheduledTasks.delete(taskId);
      }

      // Update event status in database
      await this.database.updateEvent(eventId, { status: EventStatus.CANCELLED });

      // Cancel notification
      await this.notificationDispatcher.cancelNotification(eventId);

      console.log(`Event cancelled: ${eventId}`);
    } catch (error) {
      console.error('Error cancelling event:', error);
      throw error;
    }
  }

  /**
   * Update an existing event
   */
  public async updateEvent(eventId: string, updates: Partial<TimerEvent>): Promise<void> {
    try {
      // Cancel existing task
      await this.cancelEvent(eventId);

      // Get updated event from database
      const event = await this.database.getEvent(eventId);
      if (!event) {
        throw new Error(`Event not found: ${eventId}`);
      }

      // Merge updates
      const updatedEvent = { ...event, ...updates };

      // Reschedule if still active
      if (updatedEvent.status === EventStatus.SCHEDULED) {
        await this.scheduleEvent(updatedEvent);
      }
    } catch (error) {
      console.error('Error updating event:', error);
      throw error;
    }
  }

  /**
   * Get all upcoming events
   */
  public getUpcomingEvents(limit: number = 10): TimerEvent[] {
    const now = new Date();
    const upcomingTasks = Array.from(this.scheduledTasks.values())
      .filter(task => task.scheduledFor > now)
      .sort((a, b) => a.scheduledFor.getTime() - b.scheduledFor.getTime())
      .slice(0, limit);

    // Fetch full event details from database
    return upcomingTasks.map(task => this.database.getEventSync(task.eventId)).filter(Boolean);
  }

  /**
   * Trigger an event when its scheduled time arrives
   */
  private async triggerEvent(event: TimerEvent): Promise<void> {
    try {
      console.log(`Triggering event: ${event.name}`);

      // Update event status
      event.status = EventStatus.ACTIVE;
      await this.database.updateEvent(event.id, { status: EventStatus.ACTIVE });

      // Send notification
      if (event.notificationConfig.enabled) {
        await this.notificationDispatcher.sendNotification(event);
      }

      // Execute plugin's onTrigger hook
      // This will be called by the PluginRegistry

      // Handle recurring events
      if (event.category === EventCategory.RECURRING && event.recurrence) {
        await this.scheduleNextOccurrence(event);
      } else {
        // Mark as completed
        event.status = EventStatus.COMPLETED;
        event.completedAt = new Date();
        await this.database.updateEvent(event.id, {
          status: EventStatus.COMPLETED,
          completedAt: event.completedAt,
        });
      }

      // Log to history
      await this.database.addEventHistory(event.id, 'triggered');
    } catch (error) {
      console.error('Error triggering event:', error);
      throw error;
    }
  }

  /**
   * Set up a timer to trigger the event at the scheduled time
   */
  private setupTaskTimer(event: TimerEvent, task: ScheduledTask): void {
    const now = new Date().getTime();
    const scheduledTime = task.scheduledFor.getTime();
    const delay = scheduledTime - now;

    if (delay <= 0) {
      // Event is in the past or due now
      this.triggerEvent(event);
      return;
    }

    // JavaScript setTimeout has a maximum delay of ~24.8 days
    const MAX_TIMEOUT = 2147483647; // 2^31 - 1 milliseconds

    if (delay > MAX_TIMEOUT) {
      // For events far in the future, reschedule closer to the time
      const timer = setTimeout(() => {
        this.setupTaskTimer(event, task);
      }, MAX_TIMEOUT);

      this.taskTimers.set(task.taskId, timer);
    } else {
      const timer = setTimeout(() => {
        this.triggerEvent(event);
        this.taskTimers.delete(task.taskId);
      }, delay);

      this.taskTimers.set(task.taskId, timer);
    }
  }

  /**
   * Calculate the next occurrence for a recurring event
   */
  private calculateNextOccurrence(event: TimerEvent): Date | undefined {
    if (event.category !== EventCategory.RECURRING || !event.recurrence) {
      return undefined;
    }

    const { pattern, interval, timeOfDay, daysOfWeek } = event.recurrence;
    const now = new Date();
    let nextDate = new Date(event.scheduledFor || now);

    switch (pattern) {
      case RecurrencePattern.DAILY:
        nextDate = addDays(nextDate, interval);
        break;

      case RecurrencePattern.WEEKLY:
        nextDate = addWeeks(nextDate, interval);
        break;

      case RecurrencePattern.MONTHLY:
        nextDate = addMonths(nextDate, interval);
        break;

      case RecurrencePattern.CUSTOM:
        if (daysOfWeek && daysOfWeek.length > 0) {
          // Find next matching day of week
          const currentDay = nextDate.getDay();
          const sortedDays = [...daysOfWeek].sort((a, b) => a - b);
          const nextDay = sortedDays.find(day => day > currentDay) || sortedDays[0];
          const daysToAdd = nextDay > currentDay ? nextDay - currentDay : 7 - currentDay + nextDay;
          nextDate = addDays(nextDate, daysToAdd);
        }
        break;

      default:
        return undefined;
    }

    // Set time of day if specified
    if (timeOfDay) {
      const [hours, minutes] = timeOfDay.split(':').map(Number);
      nextDate = setHours(setMinutes(nextDate, minutes), hours);
    }

    // Check end conditions
    if (event.recurrence.endDate && nextDate > event.recurrence.endDate) {
      return undefined;
    }

    return nextDate;
  }

  /**
   * Schedule the next occurrence of a recurring event
   */
  private async scheduleNextOccurrence(event: TimerEvent): Promise<void> {
    const nextOccurrence = this.calculateNextOccurrence(event);

    if (!nextOccurrence) {
      // No more occurrences, mark as completed
      event.status = EventStatus.COMPLETED;
      await this.database.updateEvent(event.id, { status: EventStatus.COMPLETED });
      return;
    }

    // Create new event for next occurrence
    const newEvent: TimerEvent = {
      ...event,
      id: `${event.id}_${Date.now()}`,
      status: EventStatus.SCHEDULED,
      scheduledFor: nextOccurrence,
      createdAt: new Date(),
    };

    await this.scheduleEvent(newEvent);
  }

  /**
   * Load all scheduled events from database on app start
   */
  public async loadScheduledEvents(): Promise<void> {
    try {
      const events = await this.database.getEventsByStatus(EventStatus.SCHEDULED);

      for (const event of events) {
        if (event.scheduledFor) {
          const task: ScheduledTask = {
            taskId: `task_${event.id}`,
            eventId: event.id,
            scheduledFor: event.scheduledFor,
            isRecurring: event.category === EventCategory.RECURRING,
            nextOccurrence: this.calculateNextOccurrence(event),
          };

          this.scheduledTasks.set(task.taskId, task);
          this.setupTaskTimer(event, task);
        }
      }

      console.log(`Loaded ${events.length} scheduled events`);
    } catch (error) {
      console.error('Error loading scheduled events:', error);
      throw error;
    }
  }

  /**
   * Clean up all timers (call on app shutdown)
   */
  public cleanup(): void {
    for (const timer of this.taskTimers.values()) {
      clearTimeout(timer);
    }
    this.taskTimers.clear();
    this.scheduledTasks.clear();
  }
}
