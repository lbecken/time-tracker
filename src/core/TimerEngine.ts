/**
 * TimerEngine - Main orchestrator for the time tracking system
 * Coordinates EventScheduler, TimerManager, PluginRegistry, and NotificationDispatcher
 */

import { TimerEvent, TimerPlugin, EventCategory, ProgressData } from '@types/index';
import { EventScheduler } from './EventScheduler';
import { TimerManager } from './TimerManager';
import { PluginRegistry } from './PluginRegistry';
import { NotificationDispatcher } from './NotificationDispatcher';
import { DatabaseService } from '@services/DatabaseService';

export class TimerEngine {
  private static instance: TimerEngine;
  private eventScheduler: EventScheduler;
  private timerManager: TimerManager;
  private pluginRegistry: PluginRegistry;
  private notificationDispatcher: NotificationDispatcher;
  private database: DatabaseService;
  private isInitialized: boolean = false;

  private constructor() {
    this.eventScheduler = EventScheduler.getInstance();
    this.timerManager = TimerManager.getInstance();
    this.pluginRegistry = PluginRegistry.getInstance();
    this.notificationDispatcher = NotificationDispatcher.getInstance();
    this.database = DatabaseService.getInstance();
  }

  public static getInstance(): TimerEngine {
    if (!TimerEngine.instance) {
      TimerEngine.instance = new TimerEngine();
    }
    return TimerEngine.instance;
  }

  /**
   * Initialize the timer engine
   * Must be called before using any other methods
   */
  public async initialize(): Promise<void> {
    try {
      console.log('Initializing Timer Engine...');

      // Initialize database
      await this.database.initialize();

      // Load plugins from database
      await this.pluginRegistry.loadPlugins();

      // Load scheduled events
      await this.eventScheduler.loadScheduledEvents();

      // Load active timers
      await this.timerManager.loadActiveTimers();

      // Set up notification handlers
      this.setupNotificationHandlers();

      this.isInitialized = true;
      console.log('Timer Engine initialized successfully');
    } catch (error) {
      console.error('Error initializing Timer Engine:', error);
      throw error;
    }
  }

  /**
   * Check if engine is initialized
   */
  public isReady(): boolean {
    return this.isInitialized;
  }

  // ========================================================================
  // Plugin Management
  // ========================================================================

  /**
   * Register a new plugin
   */
  public async registerPlugin(plugin: TimerPlugin): Promise<void> {
    this.ensureInitialized();
    await this.pluginRegistry.registerPlugin(plugin);
  }

  /**
   * Unregister a plugin
   */
  public async unregisterPlugin(pluginId: string): Promise<void> {
    this.ensureInitialized();
    await this.pluginRegistry.unregisterPlugin(pluginId);
  }

  /**
   * Get all registered plugins
   */
  public getAllPlugins(): TimerPlugin[] {
    this.ensureInitialized();
    return this.pluginRegistry.getAllPlugins();
  }

  /**
   * Get a specific plugin
   */
  public getPlugin(pluginId: string): TimerPlugin | undefined {
    this.ensureInitialized();
    return this.pluginRegistry.getPlugin(pluginId);
  }

  // ========================================================================
  // Event Management
  // ========================================================================

  /**
   * Create a new event
   */
  public async createEvent(event: TimerEvent): Promise<void> {
    this.ensureInitialized();

    try {
      // Execute plugin's onCreate hook
      await this.pluginRegistry.executeOnCreate(event);

      // Save to database
      await this.database.saveEvent(event);

      // Handle based on event category
      if (event.category === EventCategory.TIMER && event.duration) {
        // It's a countdown timer - don't start it yet, just save it
        console.log(`Timer event created: ${event.name}`);
      } else if (event.scheduledFor) {
        // It's a scheduled event
        await this.eventScheduler.scheduleEvent(event);
      }

      console.log(`Event created: ${event.name} (${event.id})`);
    } catch (error) {
      console.error('Error creating event:', error);
      throw error;
    }
  }

  /**
   * Start a timer event
   */
  public async startTimer(
    eventId: string,
    onUpdate?: (progress: ProgressData) => void,
    onComplete?: () => void,
  ): Promise<void> {
    this.ensureInitialized();

    try {
      const event = await this.database.getEvent(eventId);
      if (!event) {
        throw new Error(`Event not found: ${eventId}`);
      }

      // Execute plugin's onStart hook
      await this.pluginRegistry.executeOnStart(event);

      // Start the timer
      await this.timerManager.startTimer(
        event,
        async progress => {
          // Execute plugin's onUpdate hook
          await this.pluginRegistry.executeOnUpdate(event, progress);
          if (onUpdate) {
            onUpdate(progress);
          }
        },
        async () => {
          // Execute plugin's onComplete hook
          await this.pluginRegistry.executeOnComplete(event);
          if (onComplete) {
            onComplete();
          }
        },
      );
    } catch (error) {
      console.error('Error starting timer:', error);
      throw error;
    }
  }

  /**
   * Pause a timer
   */
  public async pauseTimer(eventId: string): Promise<void> {
    this.ensureInitialized();

    try {
      const timerId = `timer_${eventId}`;
      await this.timerManager.pauseTimer(timerId);

      const event = await this.database.getEvent(eventId);
      if (event) {
        await this.pluginRegistry.executeOnPause(event);
      }
    } catch (error) {
      console.error('Error pausing timer:', error);
      throw error;
    }
  }

  /**
   * Resume a paused timer
   */
  public async resumeTimer(eventId: string): Promise<void> {
    this.ensureInitialized();

    try {
      const timerId = `timer_${eventId}`;
      await this.timerManager.resumeTimer(timerId);

      const event = await this.database.getEvent(eventId);
      if (event) {
        await this.pluginRegistry.executeOnResume(event);
      }
    } catch (error) {
      console.error('Error resuming timer:', error);
      throw error;
    }
  }

  /**
   * Cancel a timer or scheduled event
   */
  public async cancelEvent(eventId: string): Promise<void> {
    this.ensureInitialized();

    try {
      const event = await this.database.getEvent(eventId);
      if (!event) {
        throw new Error(`Event not found: ${eventId}`);
      }

      // Cancel based on event type
      if (event.category === EventCategory.TIMER) {
        const timerId = `timer_${eventId}`;
        await this.timerManager.cancelTimer(timerId);
      } else {
        await this.eventScheduler.cancelEvent(eventId);
      }

      // Execute plugin's onCancel hook
      await this.pluginRegistry.executeOnCancel(event);
    } catch (error) {
      console.error('Error cancelling event:', error);
      throw error;
    }
  }

  /**
   * Update an event
   */
  public async updateEvent(eventId: string, updates: Partial<TimerEvent>): Promise<void> {
    this.ensureInitialized();

    try {
      const event = await this.database.getEvent(eventId);
      if (!event) {
        throw new Error(`Event not found: ${eventId}`);
      }

      // Update based on event type
      if (event.category === EventCategory.TIMER) {
        await this.database.updateEvent(eventId, updates);
      } else {
        await this.eventScheduler.updateEvent(eventId, updates);
      }
    } catch (error) {
      console.error('Error updating event:', error);
      throw error;
    }
  }

  /**
   * Delete an event
   */
  public async deleteEvent(eventId: string): Promise<void> {
    this.ensureInitialized();

    try {
      // Cancel the event first
      await this.cancelEvent(eventId);

      // Delete from database
      await this.database.deleteEvent(eventId);
    } catch (error) {
      console.error('Error deleting event:', error);
      throw error;
    }
  }

  /**
   * Get event by ID
   */
  public async getEvent(eventId: string): Promise<TimerEvent | null> {
    this.ensureInitialized();
    return await this.database.getEvent(eventId);
  }

  /**
   * Get all events
   */
  public async getAllEvents(): Promise<TimerEvent[]> {
    this.ensureInitialized();
    return await this.database.getAllEvents();
  }

  /**
   * Get active timers
   */
  public getActiveTimers(): any[] {
    this.ensureInitialized();
    return this.timerManager.getActiveTimers();
  }

  /**
   * Get upcoming scheduled events
   */
  public getUpcomingEvents(limit?: number): TimerEvent[] {
    this.ensureInitialized();
    return this.eventScheduler.getUpcomingEvents(limit);
  }

  /**
   * Get timer progress
   */
  public getTimerProgress(eventId: string): ProgressData | undefined {
    this.ensureInitialized();
    const timerId = `timer_${eventId}`;
    return this.timerManager.getProgress(timerId);
  }

  // ========================================================================
  // Notification Handlers
  // ========================================================================

  /**
   * Set up notification interaction handlers
   */
  private setupNotificationHandlers(): void {
    this.notificationDispatcher.setupNotificationHandlers(
      async (eventId: string, actionId: string) => {
        try {
          const event = await this.database.getEvent(eventId);
          if (!event) {
            return;
          }

          // Handle notification actions
          switch (actionId) {
            case 'press':
              // User tapped notification - trigger plugin's onTrigger
              await this.pluginRegistry.executeOnTrigger(event);
              break;

            case 'dismiss':
              // Dismiss notification
              await this.notificationDispatcher.cancelNotification(eventId);
              break;

            case 'add-time':
              // Add 5 minutes to timer
              if (event.duration) {
                const additionalTime = 5 * 60 * 1000; // 5 minutes
                await this.updateEvent(eventId, {
                  duration: event.duration + additionalTime,
                  remainingTime: (event.remainingTime || 0) + additionalTime,
                });
              }
              break;

            default:
              // Custom action - let plugin handle it
              await this.pluginRegistry.executeOnTrigger(event);
          }
        } catch (error) {
          console.error('Error handling notification action:', error);
        }
      },
    );
  }

  // ========================================================================
  // Lifecycle Management
  // ========================================================================

  /**
   * Cleanup and shutdown the engine
   */
  public async shutdown(): Promise<void> {
    try {
      console.log('Shutting down Timer Engine...');

      // Clean up schedulers and timers
      this.eventScheduler.cleanup();
      this.timerManager.cleanup();

      // Close database
      await this.database.close();

      this.isInitialized = false;
      console.log('Timer Engine shut down successfully');
    } catch (error) {
      console.error('Error shutting down Timer Engine:', error);
      throw error;
    }
  }

  /**
   * Ensure engine is initialized before operations
   */
  private ensureInitialized(): void {
    if (!this.isInitialized) {
      throw new Error('Timer Engine not initialized. Call initialize() first.');
    }
  }

  // ========================================================================
  // Statistics & Analytics
  // ========================================================================

  /**
   * Get engine statistics
   */
  public async getStatistics(): Promise<{
    totalPlugins: number;
    totalEvents: number;
    activeTimers: number;
    scheduledEvents: number;
    completedEvents: number;
  }> {
    this.ensureInitialized();

    const allEvents = await this.database.getAllEvents();

    return {
      totalPlugins: this.pluginRegistry.getPluginCount(),
      totalEvents: allEvents.length,
      activeTimers: this.timerManager.getActiveTimers().length,
      scheduledEvents: this.eventScheduler.getUpcomingEvents(1000).length,
      completedEvents: allEvents.filter(e => e.status === 'completed').length,
    };
  }
}

// Export singleton instance
export const timerEngine = TimerEngine.getInstance();
