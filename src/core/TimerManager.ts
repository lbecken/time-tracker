/**
 * TimerManager - Handles countdown timers with pause/resume functionality
 */

import { TimerEvent, EventStatus, TimerState, ProgressData } from '@types/index';
import { DatabaseService } from '@services/DatabaseService';
import { NotificationDispatcher } from './NotificationDispatcher';

export class TimerManager {
  private static instance: TimerManager;
  private activeTimers: Map<string, TimerState> = new Map();
  private timerIntervals: Map<string, NodeJS.Timeout> = new Map();
  private database: DatabaseService;
  private notificationDispatcher: NotificationDispatcher;

  // Update interval for timer progress (in milliseconds)
  private readonly UPDATE_INTERVAL = 100; // 100ms for smooth UI updates

  private constructor() {
    this.database = DatabaseService.getInstance();
    this.notificationDispatcher = NotificationDispatcher.getInstance();
  }

  public static getInstance(): TimerManager {
    if (!TimerManager.instance) {
      TimerManager.instance = new TimerManager();
    }
    return TimerManager.instance;
  }

  /**
   * Start a countdown timer
   */
  public async startTimer(
    event: TimerEvent,
    onUpdate?: (progress: ProgressData) => void,
    onComplete?: () => void,
  ): Promise<string> {
    try {
      if (!event.duration) {
        throw new Error('Timer duration is required');
      }

      const timerId = `timer_${event.id}`;

      // Check if timer already exists
      if (this.activeTimers.has(timerId)) {
        throw new Error(`Timer already running for event: ${event.id}`);
      }

      // Create timer state
      const timerState: TimerState = {
        timerId,
        eventId: event.id,
        startTime: new Date(),
        duration: event.duration,
        remainingTime: event.remainingTime || event.duration,
        isPaused: false,
      };

      this.activeTimers.set(timerId, timerState);

      // Update event status
      event.status = EventStatus.ACTIVE;
      event.startedAt = timerState.startTime;
      await this.database.updateEvent(event.id, {
        status: EventStatus.ACTIVE,
        startedAt: event.startedAt,
      });

      // Start the timer loop
      this.startTimerLoop(timerId, onUpdate, onComplete);

      // Schedule completion notification
      if (event.notificationConfig.enabled) {
        await this.notificationDispatcher.scheduleTimerNotification(event, timerState.remainingTime);
      }

      console.log(`Timer started: ${event.name} (${event.duration}ms)`);
      return timerId;
    } catch (error) {
      console.error('Error starting timer:', error);
      throw error;
    }
  }

  /**
   * Pause a running timer
   */
  public async pauseTimer(timerId: string): Promise<void> {
    try {
      const timerState = this.activeTimers.get(timerId);
      if (!timerState) {
        throw new Error(`Timer not found: ${timerId}`);
      }

      if (timerState.isPaused) {
        console.warn('Timer already paused');
        return;
      }

      // Stop the interval
      const interval = this.timerIntervals.get(timerId);
      if (interval) {
        clearInterval(interval);
        this.timerIntervals.delete(timerId);
      }

      // Update timer state
      timerState.isPaused = true;

      // Update event in database
      await this.database.updateEvent(timerState.eventId, {
        status: EventStatus.PAUSED,
        remainingTime: timerState.remainingTime,
      });

      // Cancel scheduled notification
      await this.notificationDispatcher.cancelNotification(timerState.eventId);

      console.log(`Timer paused: ${timerId}`);
    } catch (error) {
      console.error('Error pausing timer:', error);
      throw error;
    }
  }

  /**
   * Resume a paused timer
   */
  public async resumeTimer(timerId: string, onUpdate?: (progress: ProgressData) => void, onComplete?: () => void): Promise<void> {
    try {
      const timerState = this.activeTimers.get(timerId);
      if (!timerState) {
        throw new Error(`Timer not found: ${timerId}`);
      }

      if (!timerState.isPaused) {
        console.warn('Timer is not paused');
        return;
      }

      // Update timer state
      timerState.isPaused = false;
      timerState.startTime = new Date(); // Reset start time

      // Update event in database
      await this.database.updateEvent(timerState.eventId, {
        status: EventStatus.ACTIVE,
      });

      // Restart the timer loop
      this.startTimerLoop(timerId, onUpdate, onComplete);

      // Reschedule notification
      const event = await this.database.getEvent(timerState.eventId);
      if (event && event.notificationConfig.enabled) {
        await this.notificationDispatcher.scheduleTimerNotification(event, timerState.remainingTime);
      }

      console.log(`Timer resumed: ${timerId}`);
    } catch (error) {
      console.error('Error resuming timer:', error);
      throw error;
    }
  }

  /**
   * Cancel a timer
   */
  public async cancelTimer(timerId: string): Promise<void> {
    try {
      const timerState = this.activeTimers.get(timerId);
      if (!timerState) {
        throw new Error(`Timer not found: ${timerId}`);
      }

      // Stop the interval
      const interval = this.timerIntervals.get(timerId);
      if (interval) {
        clearInterval(interval);
        this.timerIntervals.delete(timerId);
      }

      // Remove timer state
      this.activeTimers.delete(timerId);

      // Update event in database
      await this.database.updateEvent(timerState.eventId, {
        status: EventStatus.CANCELLED,
      });

      // Cancel notification
      await this.notificationDispatcher.cancelNotification(timerState.eventId);

      console.log(`Timer cancelled: ${timerId}`);
    } catch (error) {
      console.error('Error cancelling timer:', error);
      throw error;
    }
  }

  /**
   * Get current timer state
   */
  public getTimerState(timerId: string): TimerState | undefined {
    return this.activeTimers.get(timerId);
  }

  /**
   * Get all active timers
   */
  public getActiveTimers(): TimerState[] {
    return Array.from(this.activeTimers.values());
  }

  /**
   * Get progress data for a timer
   */
  public getProgress(timerId: string): ProgressData | undefined {
    const timerState = this.activeTimers.get(timerId);
    if (!timerState) {
      return undefined;
    }

    const elapsedTime = timerState.duration - timerState.remainingTime;
    const percentage = (elapsedTime / timerState.duration) * 100;

    return {
      percentage: Math.min(100, Math.max(0, percentage)),
      elapsedTime,
      remainingTime: timerState.remainingTime,
      isCompleted: timerState.remainingTime <= 0,
    };
  }

  /**
   * Internal timer loop that updates remaining time
   */
  private startTimerLoop(
    timerId: string,
    onUpdate?: (progress: ProgressData) => void,
    onComplete?: () => void,
  ): void {
    const timerState = this.activeTimers.get(timerId);
    if (!timerState) {
      return;
    }

    const interval = setInterval(async () => {
      if (timerState.isPaused) {
        return;
      }

      // Calculate elapsed time since start
      const now = new Date().getTime();
      const elapsed = now - timerState.startTime.getTime();
      const remaining = Math.max(0, timerState.duration - elapsed);

      // Update remaining time
      timerState.remainingTime = remaining;

      // Get progress
      const progress = this.getProgress(timerId);
      if (!progress) {
        return;
      }

      // Call update callback
      if (onUpdate) {
        onUpdate(progress);
      }

      // Check if timer completed
      if (remaining <= 0) {
        await this.completeTimer(timerId, onComplete);
      }

      // Update database periodically (every 5 seconds to reduce writes)
      if (Math.floor(remaining / 1000) % 5 === 0) {
        await this.database.updateEvent(timerState.eventId, {
          remainingTime: remaining,
        });
      }
    }, this.UPDATE_INTERVAL);

    this.timerIntervals.set(timerId, interval);
  }

  /**
   * Complete a timer when it reaches zero
   */
  private async completeTimer(timerId: string, onComplete?: () => void): Promise<void> {
    try {
      const timerState = this.activeTimers.get(timerId);
      if (!timerState) {
        return;
      }

      // Stop the interval
      const interval = this.timerIntervals.get(timerId);
      if (interval) {
        clearInterval(interval);
        this.timerIntervals.delete(timerId);
      }

      // Remove timer state
      this.activeTimers.delete(timerId);

      // Update event in database
      const completedAt = new Date();
      await this.database.updateEvent(timerState.eventId, {
        status: EventStatus.COMPLETED,
        completedAt,
        remainingTime: 0,
      });

      // Send completion notification
      const event = await this.database.getEvent(timerState.eventId);
      if (event && event.notificationConfig.enabled) {
        await this.notificationDispatcher.sendNotification({
          ...event,
          notificationConfig: {
            ...event.notificationConfig,
            title: `${event.name} - Completed!`,
            body: 'Your timer has finished.',
          },
        });
      }

      // Log to history
      await this.database.addEventHistory(timerState.eventId, 'completed');

      // Call completion callback
      if (onComplete) {
        onComplete();
      }

      console.log(`Timer completed: ${timerId}`);
    } catch (error) {
      console.error('Error completing timer:', error);
      throw error;
    }
  }

  /**
   * Load active timers from database on app start
   */
  public async loadActiveTimers(): Promise<void> {
    try {
      const activeEvents = await this.database.getEventsByStatus(EventStatus.ACTIVE);
      const pausedEvents = await this.database.getEventsByStatus(EventStatus.PAUSED);
      const allEvents = [...activeEvents, ...pausedEvents];

      for (const event of allEvents) {
        if (event.duration && event.remainingTime !== undefined) {
          const timerId = `timer_${event.id}`;

          const timerState: TimerState = {
            timerId,
            eventId: event.id,
            startTime: event.startedAt || new Date(),
            duration: event.duration,
            remainingTime: event.remainingTime,
            isPaused: event.status === EventStatus.PAUSED,
          };

          this.activeTimers.set(timerId, timerState);

          // Restart active timers
          if (event.status === EventStatus.ACTIVE) {
            this.startTimerLoop(timerId);
          }
        }
      }

      console.log(`Loaded ${allEvents.length} active timers`);
    } catch (error) {
      console.error('Error loading active timers:', error);
      throw error;
    }
  }

  /**
   * Clean up all timers (call on app shutdown)
   */
  public cleanup(): void {
    for (const interval of this.timerIntervals.values()) {
      clearInterval(interval);
    }
    this.timerIntervals.clear();
    this.activeTimers.clear();
  }
}
