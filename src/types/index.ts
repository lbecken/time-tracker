/**
 * Core type definitions for the Time Tracker App
 */

import { ReactNode } from 'react';

// ============================================================================
// Event Types
// ============================================================================

export enum EventStatus {
  SCHEDULED = 'scheduled',
  ACTIVE = 'active',
  PAUSED = 'paused',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
  MISSED = 'missed',
}

export enum EventCategory {
  TIMER = 'timer', // Countdown timers
  SCHEDULED = 'scheduled', // Scheduled events at specific time
  RECURRING = 'recurring', // Recurring events
}

export enum RecurrencePattern {
  NONE = 'none',
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  CUSTOM = 'custom',
}

export interface TimerEvent {
  id: string;
  pluginId: string;
  name: string;
  description?: string;
  category: EventCategory;
  status: EventStatus;

  // Timing
  createdAt: Date;
  scheduledFor?: Date; // For scheduled events
  duration?: number; // Duration in milliseconds (for timers)
  remainingTime?: number; // Remaining time in milliseconds
  startedAt?: Date;
  completedAt?: Date;

  // Recurrence
  recurrence?: RecurrenceConfig;

  // Plugin-specific data
  customData: Record<string, any>;

  // Notifications
  notificationConfig: NotificationConfig;
}

export interface RecurrenceConfig {
  pattern: RecurrencePattern;
  interval: number; // e.g., every 2 days, every 3 weeks
  endDate?: Date;
  endAfterOccurrences?: number;
  daysOfWeek?: number[]; // 0 = Sunday, 6 = Saturday
  timeOfDay?: string; // HH:mm format
}

export interface NotificationConfig {
  enabled: boolean;
  title: string;
  body: string;
  sound?: string;
  vibrate?: boolean;
  priority?: 'low' | 'medium' | 'high' | 'critical';
  actions?: NotificationAction[];
}

export interface NotificationAction {
  id: string;
  title: string;
  destructive?: boolean;
  authenticationRequired?: boolean;
}

// ============================================================================
// Plugin System
// ============================================================================

export enum FieldType {
  STRING = 'string',
  NUMBER = 'number',
  BOOLEAN = 'boolean',
  DATE = 'date',
  TIME = 'time',
  SELECT = 'select',
  MULTI_SELECT = 'multi_select',
  DURATION = 'duration',
}

export interface FieldDefinition {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  defaultValue?: any;
  placeholder?: string;
  options?: SelectOption[]; // For SELECT and MULTI_SELECT
  min?: number; // For NUMBER and DURATION
  max?: number;
  validation?: (value: any) => boolean | string;
}

export interface SelectOption {
  label: string;
  value: string | number;
}

export interface PluginSettings {
  [key: string]: any;
}

export interface ProgressData {
  percentage: number; // 0-100
  elapsedTime: number; // milliseconds
  remainingTime: number; // milliseconds
  isCompleted: boolean;
}

export interface TimerPlugin {
  // Metadata
  id: string;
  name: string;
  description: string;
  icon: string; // Icon name or emoji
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

  // UI Components (optional, can be overridden)
  renderSetupScreen?: () => ReactNode;
  renderActiveScreen?: () => ReactNode;
  renderHistoryItem?: () => ReactNode;
}

// ============================================================================
// Timer Engine
// ============================================================================

export interface TimerState {
  timerId: string;
  eventId: string;
  startTime: Date;
  duration: number;
  remainingTime: number;
  isPaused: boolean;
}

export interface ScheduledTask {
  taskId: string;
  eventId: string;
  scheduledFor: Date;
  isRecurring: boolean;
  nextOccurrence?: Date;
}

// ============================================================================
// Database Schema
// ============================================================================

export interface EventRecord {
  id: string;
  plugin_id: string;
  name: string;
  description?: string;
  category: string;
  status: string;
  created_at: string; // ISO string
  scheduled_for?: string;
  duration?: number;
  remaining_time?: number;
  started_at?: string;
  completed_at?: string;
  recurrence?: string; // JSON string
  custom_data: string; // JSON string
  notification_config: string; // JSON string
}

export interface EventHistoryRecord {
  id: string;
  event_id: string;
  action: 'created' | 'started' | 'paused' | 'resumed' | 'completed' | 'cancelled' | 'triggered';
  timestamp: string; // ISO string
  metadata?: string; // JSON string
}

export interface PluginConfigRecord {
  plugin_id: string;
  settings: string; // JSON string
  enabled: boolean;
  installed_at: string;
}

// ============================================================================
// Store State (Zustand)
// ============================================================================

export interface AppState {
  // Events
  events: TimerEvent[];
  activeTimers: TimerState[];

  // Actions
  addEvent: (event: TimerEvent) => void;
  updateEvent: (eventId: string, updates: Partial<TimerEvent>) => void;
  deleteEvent: (eventId: string) => void;
  startTimer: (eventId: string) => void;
  pauseTimer: (eventId: string) => void;
  resumeTimer: (eventId: string) => void;
  cancelTimer: (eventId: string) => void;

  // Plugins
  plugins: Record<string, TimerPlugin>;
  registerPlugin: (plugin: TimerPlugin) => void;
  unregisterPlugin: (pluginId: string) => void;

  // Settings
  settings: AppSettings;
  updateSettings: (settings: Partial<AppSettings>) => void;
}

export interface AppSettings {
  notifications: {
    enabled: boolean;
    sound: boolean;
    vibrate: boolean;
  };
  theme: 'light' | 'dark' | 'system';
  language: string;
  timeFormat: '12h' | '24h';
}

// ============================================================================
// Utility Types
// ============================================================================

export type EventCallback = (event: TimerEvent) => void | Promise<void>;
export type TimerCallback = (timerId: string) => void | Promise<void>;
export type ErrorCallback = (error: Error) => void;
