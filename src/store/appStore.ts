/**
 * Zustand store for global app state management
 */

import { create } from 'zustand';
import {
  AppState,
  TimerEvent,
  TimerPlugin,
  TimerState,
  AppSettings,
  EventStatus,
} from '@types/index';
import { timerEngine } from '@core/index';

const useAppStore = create<AppState>((set, get) => ({
  // ========================================================================
  // State
  // ========================================================================
  events: [],
  activeTimers: [],
  plugins: {},
  settings: {
    notifications: {
      enabled: true,
      sound: true,
      vibrate: true,
    },
    theme: 'system',
    language: 'en',
    timeFormat: '24h',
  },

  // ========================================================================
  // Event Actions
  // ========================================================================

  /**
   * Add a new event
   */
  addEvent: async (event: TimerEvent) => {
    try {
      await timerEngine.createEvent(event);

      set(state => ({
        events: [...state.events, event],
      }));
    } catch (error) {
      console.error('Error adding event:', error);
      throw error;
    }
  },

  /**
   * Update an existing event
   */
  updateEvent: async (eventId: string, updates: Partial<TimerEvent>) => {
    try {
      await timerEngine.updateEvent(eventId, updates);

      set(state => ({
        events: state.events.map(event =>
          event.id === eventId ? { ...event, ...updates } : event
        ),
      }));
    } catch (error) {
      console.error('Error updating event:', error);
      throw error;
    }
  },

  /**
   * Delete an event
   */
  deleteEvent: async (eventId: string) => {
    try {
      await timerEngine.deleteEvent(eventId);

      set(state => ({
        events: state.events.filter(event => event.id !== eventId),
        activeTimers: state.activeTimers.filter(timer => timer.eventId !== eventId),
      }));
    } catch (error) {
      console.error('Error deleting event:', error);
      throw error;
    }
  },

  /**
   * Start a timer
   */
  startTimer: async (eventId: string) => {
    try {
      await timerEngine.startTimer(
        eventId,
        progress => {
          // Update UI with progress
          console.log(`Timer progress: ${progress.percentage.toFixed(1)}%`);
        },
        () => {
          // Timer completed
          get().updateEvent(eventId, { status: EventStatus.COMPLETED });

          // Remove from active timers
          set(state => ({
            activeTimers: state.activeTimers.filter(timer => timer.eventId !== eventId),
          }));
        }
      );

      // Update event status
      await get().updateEvent(eventId, { status: EventStatus.ACTIVE });
    } catch (error) {
      console.error('Error starting timer:', error);
      throw error;
    }
  },

  /**
   * Pause a timer
   */
  pauseTimer: async (eventId: string) => {
    try {
      await timerEngine.pauseTimer(eventId);
      await get().updateEvent(eventId, { status: EventStatus.PAUSED });
    } catch (error) {
      console.error('Error pausing timer:', error);
      throw error;
    }
  },

  /**
   * Resume a timer
   */
  resumeTimer: async (eventId: string) => {
    try {
      await timerEngine.resumeTimer(eventId);
      await get().updateEvent(eventId, { status: EventStatus.ACTIVE });
    } catch (error) {
      console.error('Error resuming timer:', error);
      throw error;
    }
  },

  /**
   * Cancel a timer
   */
  cancelTimer: async (eventId: string) => {
    try {
      await timerEngine.cancelEvent(eventId);
      await get().updateEvent(eventId, { status: EventStatus.CANCELLED });

      // Remove from active timers
      set(state => ({
        activeTimers: state.activeTimers.filter(timer => timer.eventId !== eventId),
      }));
    } catch (error) {
      console.error('Error cancelling timer:', error);
      throw error;
    }
  },

  // ========================================================================
  // Plugin Actions
  // ========================================================================

  /**
   * Register a plugin
   */
  registerPlugin: async (plugin: TimerPlugin) => {
    try {
      await timerEngine.registerPlugin(plugin);

      set(state => ({
        plugins: {
          ...state.plugins,
          [plugin.id]: plugin,
        },
      }));
    } catch (error) {
      console.error('Error registering plugin:', error);
      throw error;
    }
  },

  /**
   * Unregister a plugin
   */
  unregisterPlugin: async (pluginId: string) => {
    try {
      await timerEngine.unregisterPlugin(pluginId);

      set(state => {
        const { [pluginId]: removed, ...remainingPlugins } = state.plugins;
        return { plugins: remainingPlugins };
      });
    } catch (error) {
      console.error('Error unregistering plugin:', error);
      throw error;
    }
  },

  // ========================================================================
  // Settings Actions
  // ========================================================================

  /**
   * Update app settings
   */
  updateSettings: (settings: Partial<AppSettings>) => {
    set(state => ({
      settings: {
        ...state.settings,
        ...settings,
      },
    }));

    // Persist to storage
    // await AsyncStorage.setItem('app-settings', JSON.stringify(get().settings));
  },
}));

export default useAppStore;

// Selectors for optimized component rendering
export const selectActiveEvents = (state: AppState) =>
  state.events.filter(e => e.status === EventStatus.ACTIVE);

export const selectScheduledEvents = (state: AppState) =>
  state.events.filter(e => e.status === EventStatus.SCHEDULED);

export const selectCompletedEvents = (state: AppState) =>
  state.events.filter(e => e.status === EventStatus.COMPLETED);

export const selectEventsByPlugin = (pluginId: string) => (state: AppState) =>
  state.events.filter(e => e.pluginId === pluginId);

export const selectPluginList = (state: AppState) =>
  Object.values(state.plugins);
