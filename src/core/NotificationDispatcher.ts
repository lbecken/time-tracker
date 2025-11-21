/**
 * NotificationDispatcher - Handles all notification logic
 * Abstracts platform-specific notification implementation
 */

import { TimerEvent, NotificationConfig } from '@types/index';
import notifee, {
  AndroidImportance,
  AndroidStyle,
  EventType,
  Notification,
  TimestampTrigger,
  TriggerType,
} from '@notifee/react-native';
import { Platform } from 'react-native';

export class NotificationDispatcher {
  private static instance: NotificationDispatcher;
  private channelId: string = 'time-tracker-default';
  private notificationIds: Map<string, string> = new Map(); // eventId -> notificationId

  private constructor() {
    this.initializeNotifications();
  }

  public static getInstance(): NotificationDispatcher {
    if (!NotificationDispatcher.instance) {
      NotificationDispatcher.instance = new NotificationDispatcher();
    }
    return NotificationDispatcher.instance;
  }

  /**
   * Initialize notification channels (Android) and permissions
   */
  private async initializeNotifications(): Promise<void> {
    try {
      // Request permissions
      await notifee.requestPermission();

      // Create notification channel for Android
      if (Platform.OS === 'android') {
        await notifee.createChannel({
          id: this.channelId,
          name: 'Time Tracker Events',
          importance: AndroidImportance.HIGH,
          sound: 'default',
          vibration: true,
        });

        // Create high-priority channel for critical timers
        await notifee.createChannel({
          id: 'time-tracker-critical',
          name: 'Critical Timer Events',
          importance: AndroidImportance.HIGH,
          sound: 'default',
          vibration: true,
        });
      }

      console.log('Notifications initialized');
    } catch (error) {
      console.error('Error initializing notifications:', error);
    }
  }

  /**
   * Send an immediate notification
   */
  public async sendNotification(event: TimerEvent): Promise<void> {
    try {
      const { notificationConfig } = event;

      if (!notificationConfig.enabled) {
        return;
      }

      const notification: Notification = {
        id: event.id,
        title: notificationConfig.title,
        body: notificationConfig.body,
        android: {
          channelId: this.getChannelId(notificationConfig.priority),
          importance: this.getAndroidImportance(notificationConfig.priority),
          sound: notificationConfig.sound || 'default',
          pressAction: {
            id: 'default',
            launchActivity: 'default',
          },
          actions: notificationConfig.actions?.map(action => ({
            title: action.title,
            pressAction: {
              id: action.id,
            },
          })),
          // For lock screen visibility
          category: 'alarm',
          fullScreenAction: {
            id: 'default',
            launchActivity: 'default',
          },
        },
        ios: {
          sound: notificationConfig.sound || 'default',
          categoryId: 'timer-event',
          critical: notificationConfig.priority === 'critical',
          criticalVolume: 1.0,
        },
      };

      await notifee.displayNotification(notification);

      // Store notification ID
      this.notificationIds.set(event.id, event.id);

      console.log(`Notification sent for event: ${event.name}`);
    } catch (error) {
      console.error('Error sending notification:', error);
      throw error;
    }
  }

  /**
   * Schedule a notification for a future time
   */
  public async scheduleNotification(event: TimerEvent): Promise<void> {
    try {
      const { notificationConfig, scheduledFor } = event;

      if (!notificationConfig.enabled || !scheduledFor) {
        return;
      }

      const trigger: TimestampTrigger = {
        type: TriggerType.TIMESTAMP,
        timestamp: scheduledFor.getTime(),
      };

      const notification: Notification = {
        id: event.id,
        title: notificationConfig.title,
        body: notificationConfig.body,
        android: {
          channelId: this.getChannelId(notificationConfig.priority),
          importance: this.getAndroidImportance(notificationConfig.priority),
          sound: notificationConfig.sound || 'default',
          pressAction: {
            id: 'default',
            launchActivity: 'default',
          },
          fullScreenAction: {
            id: 'default',
            launchActivity: 'default',
          },
        },
        ios: {
          sound: notificationConfig.sound || 'default',
          categoryId: 'timer-event',
          critical: notificationConfig.priority === 'critical',
        },
      };

      await notifee.createTriggerNotification(notification, trigger);

      // Store notification ID
      this.notificationIds.set(event.id, event.id);

      console.log(`Notification scheduled for: ${scheduledFor}`);
    } catch (error) {
      console.error('Error scheduling notification:', error);
      throw error;
    }
  }

  /**
   * Schedule a timer completion notification
   */
  public async scheduleTimerNotification(event: TimerEvent, delay: number): Promise<void> {
    try {
      const { notificationConfig } = event;

      if (!notificationConfig.enabled) {
        return;
      }

      const triggerTime = Date.now() + delay;

      const trigger: TimestampTrigger = {
        type: TriggerType.TIMESTAMP,
        timestamp: triggerTime,
      };

      const notification: Notification = {
        id: event.id,
        title: `${event.name} - Timer Complete!`,
        body: notificationConfig.body || 'Your timer has finished.',
        android: {
          channelId: this.getChannelId(notificationConfig.priority),
          importance: AndroidImportance.HIGH,
          sound: notificationConfig.sound || 'default',
          vibrationPattern: [500, 500, 500],
          fullScreenAction: {
            id: 'default',
            launchActivity: 'default',
          },
          actions: [
            {
              title: 'Dismiss',
              pressAction: { id: 'dismiss' },
            },
            {
              title: 'Add 5 min',
              pressAction: { id: 'add-time' },
            },
          ],
        },
        ios: {
          sound: notificationConfig.sound || 'default',
          categoryId: 'timer-complete',
          critical: true,
          criticalVolume: 1.0,
        },
      };

      await notifee.createTriggerNotification(notification, trigger);

      this.notificationIds.set(event.id, event.id);

      console.log(`Timer notification scheduled for ${delay}ms`);
    } catch (error) {
      console.error('Error scheduling timer notification:', error);
      throw error;
    }
  }

  /**
   * Cancel a scheduled notification
   */
  public async cancelNotification(eventId: string): Promise<void> {
    try {
      const notificationId = this.notificationIds.get(eventId);
      if (notificationId) {
        await notifee.cancelNotification(notificationId);
        this.notificationIds.delete(eventId);
        console.log(`Notification cancelled for event: ${eventId}`);
      }
    } catch (error) {
      console.error('Error cancelling notification:', error);
      throw error;
    }
  }

  /**
   * Cancel all notifications
   */
  public async cancelAllNotifications(): Promise<void> {
    try {
      await notifee.cancelAllNotifications();
      this.notificationIds.clear();
      console.log('All notifications cancelled');
    } catch (error) {
      console.error('Error cancelling all notifications:', error);
      throw error;
    }
  }

  /**
   * Update an existing notification
   */
  public async updateNotification(event: TimerEvent, updates: Partial<NotificationConfig>): Promise<void> {
    try {
      // Cancel existing notification
      await this.cancelNotification(event.id);

      // Send new notification with updates
      const updatedEvent = {
        ...event,
        notificationConfig: {
          ...event.notificationConfig,
          ...updates,
        },
      };

      await this.sendNotification(updatedEvent);
    } catch (error) {
      console.error('Error updating notification:', error);
      throw error;
    }
  }

  /**
   * Handle notification interactions (button presses, etc.)
   */
  public setupNotificationHandlers(
    onAction: (eventId: string, actionId: string) => void,
  ): void {
    notifee.onBackgroundEvent(async ({ type, detail }) => {
      const { notification, pressAction } = detail;

      if (!notification || !pressAction) {
        return;
      }

      if (type === EventType.PRESS) {
        // User pressed the notification
        console.log('Notification pressed:', notification.id);
        if (notification.id) {
          onAction(notification.id, 'press');
        }
      } else if (type === EventType.ACTION_PRESS && pressAction.id) {
        // User pressed an action button
        console.log('Action pressed:', pressAction.id);
        if (notification.id) {
          onAction(notification.id, pressAction.id);
        }
      }
    });

    notifee.onForegroundEvent(({ type, detail }) => {
      const { notification, pressAction } = detail;

      if (!notification || !pressAction) {
        return;
      }

      if (type === EventType.PRESS && notification.id) {
        onAction(notification.id, 'press');
      } else if (type === EventType.ACTION_PRESS && pressAction.id && notification.id) {
        onAction(notification.id, pressAction.id);
      }
    });
  }

  /**
   * Get appropriate channel ID based on priority
   */
  private getChannelId(priority?: string): string {
    if (priority === 'critical') {
      return 'time-tracker-critical';
    }
    return this.channelId;
  }

  /**
   * Convert priority to Android importance level
   */
  private getAndroidImportance(priority?: string): AndroidImportance {
    switch (priority) {
      case 'critical':
      case 'high':
        return AndroidImportance.HIGH;
      case 'medium':
        return AndroidImportance.DEFAULT;
      case 'low':
        return AndroidImportance.LOW;
      default:
        return AndroidImportance.DEFAULT;
    }
  }

  /**
   * Check notification permissions
   */
  public async checkPermissions(): Promise<boolean> {
    const settings = await notifee.getNotificationSettings();
    return settings.authorizationStatus >= 1; // Authorized or provisional
  }

  /**
   * Request notification permissions
   */
  public async requestPermissions(): Promise<boolean> {
    const settings = await notifee.requestPermission();
    return settings.authorizationStatus >= 1;
  }
}
