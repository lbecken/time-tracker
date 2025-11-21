/**
 * Time Formatter - Utility functions for formatting time and duration
 */

import { format, formatDistanceToNow, isPast, isFuture, differenceInSeconds } from 'date-fns';

/**
 * Format milliseconds to human-readable duration
 */
export function formatDuration(milliseconds: number): string {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  } else {
    return `${seconds}s`;
  }
}

/**
 * Format milliseconds to short duration (MM:SS or HH:MM:SS)
 */
export function formatDurationShort(milliseconds: number): string {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (num: number) => num.toString().padStart(2, '0');

  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  } else {
    return `${pad(minutes)}:${pad(seconds)}`;
  }
}

/**
 * Format date to time string based on user preference
 */
export function formatTime(date: Date, format24h: boolean = true): string {
  return format(date, format24h ? 'HH:mm' : 'h:mm a');
}

/**
 * Format date to date string
 */
export function formatDate(date: Date): string {
  return format(date, 'MMM dd, yyyy');
}

/**
 * Format date to date and time string
 */
export function formatDateTime(date: Date, format24h: boolean = true): string {
  return format(date, format24h ? 'MMM dd, yyyy HH:mm' : 'MMM dd, yyyy h:mm a');
}

/**
 * Format relative time (e.g., "2 hours ago", "in 5 minutes")
 */
export function formatRelativeTime(date: Date): string {
  return formatDistanceToNow(date, { addSuffix: true });
}

/**
 * Get remaining time text
 */
export function getRemainingTimeText(date: Date): string {
  if (isPast(date)) {
    return 'Overdue';
  }

  const seconds = differenceInSeconds(date, new Date());

  if (seconds < 60) {
    return `${seconds}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    return `${minutes}m`;
  } else if (seconds < 86400) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  } else {
    const days = Math.floor(seconds / 86400);
    return `${days}d`;
  }
}

/**
 * Parse time string (HH:mm) to hours and minutes
 */
export function parseTimeString(timeString: string): { hours: number; minutes: number } {
  const [hours, minutes] = timeString.split(':').map(Number);
  return { hours, minutes };
}

/**
 * Convert minutes to milliseconds
 */
export function minutesToMillis(minutes: number): number {
  return minutes * 60 * 1000;
}

/**
 * Convert seconds to milliseconds
 */
export function secondsToMillis(seconds: number): number {
  return seconds * 1000;
}

/**
 * Convert milliseconds to minutes
 */
export function millisToMinutes(milliseconds: number): number {
  return Math.floor(milliseconds / (60 * 1000));
}

/**
 * Convert milliseconds to seconds
 */
export function millisToSeconds(milliseconds: number): number {
  return Math.floor(milliseconds / 1000);
}

/**
 * Get progress percentage
 */
export function getProgressPercentage(elapsed: number, total: number): number {
  if (total === 0) return 0;
  return Math.min(100, Math.max(0, (elapsed / total) * 100));
}

/**
 * Format time until event
 */
export function formatTimeUntil(date: Date): string {
  if (isPast(date)) {
    return 'Now';
  }

  const seconds = differenceInSeconds(date, new Date());

  if (seconds < 60) {
    return `in ${seconds} seconds`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    return `in ${minutes} minute${minutes !== 1 ? 's' : ''}`;
  } else if (seconds < 86400) {
    const hours = Math.floor(seconds / 3600);
    return `in ${hours} hour${hours !== 1 ? 's' : ''}`;
  } else {
    const days = Math.floor(seconds / 86400);
    return `in ${days} day${days !== 1 ? 's' : ''}`;
  }
}

/**
 * Check if a date is today
 */
export function isToday(date: Date): boolean {
  const today = new Date();
  return (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  );
}

/**
 * Check if a date is tomorrow
 */
export function isTomorrow(date: Date): boolean {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return (
    date.getDate() === tomorrow.getDate() &&
    date.getMonth() === tomorrow.getMonth() &&
    date.getFullYear() === tomorrow.getFullYear()
  );
}
