/**
 * CookingTimerPlugin - Kitchen timers for various cooking tasks
 */

import {
  TimerPlugin,
  TimerEvent,
  EventCategory,
  FieldType,
  FieldDefinition,
  PluginSettings,
  ProgressData,
} from '@types/index';

export class CookingTimerPlugin implements TimerPlugin {
  id = 'cooking-timer';
  name = 'Cooking Timer';
  description = 'Set timers for cooking tasks with preset templates';
  icon = '🍳';
  category = EventCategory.TIMER;
  version = '1.0.0';

  defaultSettings: PluginSettings = {
    enableSound: true,
    soundType: 'kitchen-bell',
    enableVibration: true,
    autoRepeat: false,
  };

  // Preset cooking templates (in minutes)
  private readonly PRESETS = {
    rice: { name: 'Rice', duration: 20, temp: 'medium-low' },
    pasta: { name: 'Pasta', duration: 10, temp: 'high' },
    steak_rare: { name: 'Steak (Rare)', duration: 4, temp: 'high' },
    steak_medium: { name: 'Steak (Medium)', duration: 6, temp: 'high' },
    steak_welldone: { name: 'Steak (Well Done)', duration: 10, temp: 'medium-high' },
    boiled_egg_soft: { name: 'Soft Boiled Egg', duration: 6, temp: 'high' },
    boiled_egg_hard: { name: 'Hard Boiled Egg', duration: 12, temp: 'high' },
    bread: { name: 'Bread', duration: 30, temp: '350°F' },
    cake: { name: 'Cake', duration: 35, temp: '350°F' },
    pizza: { name: 'Pizza', duration: 15, temp: '425°F' },
  };

  customFields: FieldDefinition[] = [
    {
      name: 'preset',
      label: 'Preset Recipe',
      type: FieldType.SELECT,
      required: false,
      options: [
        { label: 'Custom', value: 'custom' },
        { label: 'Rice (20 min)', value: 'rice' },
        { label: 'Pasta (10 min)', value: 'pasta' },
        { label: 'Steak - Rare (4 min)', value: 'steak_rare' },
        { label: 'Steak - Medium (6 min)', value: 'steak_medium' },
        { label: 'Steak - Well Done (10 min)', value: 'steak_welldone' },
        { label: 'Soft Boiled Egg (6 min)', value: 'boiled_egg_soft' },
        { label: 'Hard Boiled Egg (12 min)', value: 'boiled_egg_hard' },
        { label: 'Bread (30 min)', value: 'bread' },
        { label: 'Cake (35 min)', value: 'cake' },
        { label: 'Pizza (15 min)', value: 'pizza' },
      ],
    },
    {
      name: 'dishName',
      label: 'Dish Name',
      type: FieldType.STRING,
      required: false,
      placeholder: 'e.g., Lasagna, Cookies',
    },
    {
      name: 'temperature',
      label: 'Temperature/Heat',
      type: FieldType.STRING,
      required: false,
      placeholder: 'e.g., 350°F, Medium-High',
    },
    {
      name: 'notes',
      label: 'Cooking Notes',
      type: FieldType.STRING,
      required: false,
      placeholder: 'Flip halfway, stir occasionally...',
    },
  ];

  /**
   * Called when a new cooking timer is created
   */
  async onCreate(event: TimerEvent): Promise<void> {
    const { preset, dishName } = event.customData;

    // Apply preset if selected
    if (preset && preset !== 'custom' && this.PRESETS[preset as keyof typeof this.PRESETS]) {
      const presetData = this.PRESETS[preset as keyof typeof this.PRESETS];
      event.duration = presetData.duration * 60 * 1000; // Convert to milliseconds
      event.remainingTime = event.duration;
      event.customData.temperature = presetData.temp;
      if (!dishName) {
        event.name = presetData.name;
      }
    }

    // Update notification config
    const name = dishName || event.name;
    event.notificationConfig.title = `${name} - Timer Complete! 🍳`;
    event.notificationConfig.body = event.customData.notes || 'Your cooking timer has finished.';
    event.notificationConfig.priority = 'high';
    event.notificationConfig.sound = 'kitchen-bell';

    // Add action buttons
    event.notificationConfig.actions = [
      { id: 'done', title: 'Done' },
      { id: 'add-1-min', title: '+1 min' },
      { id: 'add-5-min', title: '+5 min' },
    ];

    console.log(`Cooking timer created: ${name} for ${event.duration! / 1000}s`);
  }

  /**
   * Called when the timer is started
   */
  async onStart(event: TimerEvent): Promise<void> {
    const { temperature, notes } = event.customData;

    console.log(`Cooking timer started: ${event.name}`);

    if (temperature) {
      console.log(`Temperature: ${temperature}`);
    }

    if (notes) {
      console.log(`Notes: ${notes}`);
    }

    // Initialize cooking log
    event.customData.cookingLog = {
      startedAt: new Date().toISOString(),
      pauses: [],
    };
  }

  /**
   * Called when the timer completes
   */
  async onTrigger(event: TimerEvent): Promise<void> {
    const { dishName } = event.customData;
    const name = dishName || event.name;

    console.log(`Cooking timer complete: ${name}`);

    // Update cooking log
    if (event.customData.cookingLog) {
      event.customData.cookingLog.completedAt = new Date().toISOString();
      event.customData.cookingLog.actualDuration = event.duration;
    }

    // Play alarm sound
    // await this.playKitchenBell();
  }

  /**
   * Called periodically during timer countdown
   */
  async onUpdate(event: TimerEvent, progress: ProgressData): Promise<void> {
    const { dishName, temperature, notes } = event.customData;
    const name = dishName || event.name;

    // Show halfway reminder
    if (progress.percentage >= 49 && progress.percentage <= 51) {
      console.log(`Halfway point for ${name}`);

      if (notes && notes.toLowerCase().includes('flip')) {
        // Send a notification reminder to flip
        console.log('Reminder: Time to flip!');
      }
    }

    // Show 1-minute warning
    if (progress.remainingTime <= 60000 && progress.remainingTime > 59000) {
      console.log(`1 minute remaining for ${name}`);
    }
  }

  /**
   * Called when timer is paused
   */
  async onPause(event: TimerEvent): Promise<void> {
    console.log(`Cooking timer paused: ${event.name}`);

    if (event.customData.cookingLog && event.customData.cookingLog.pauses) {
      event.customData.cookingLog.pauses.push({
        pausedAt: new Date().toISOString(),
      });
    }
  }

  /**
   * Called when timer is resumed
   */
  async onResume(event: TimerEvent): Promise<void> {
    console.log(`Cooking timer resumed: ${event.name}`);

    if (event.customData.cookingLog && event.customData.cookingLog.pauses) {
      const pauses = event.customData.cookingLog.pauses;
      const lastPause = pauses[pauses.length - 1];
      if (lastPause) {
        lastPause.resumedAt = new Date().toISOString();
      }
    }
  }

  /**
   * Called when timer is completed successfully
   */
  async onComplete(event: TimerEvent): Promise<void> {
    console.log(`Cooking completed: ${event.name}`);

    // Could save to recipe history
    // await this.saveToRecipeHistory(event);
  }

  /**
   * Get cooking statistics
   */
  getCookingStats(event: TimerEvent): {
    startedAt?: string;
    completedAt?: string;
    pauseCount: number;
    totalPauseTime: number;
  } {
    const log = event.customData.cookingLog;
    if (!log) {
      return { pauseCount: 0, totalPauseTime: 0 };
    }

    const pauses = log.pauses || [];
    let totalPauseTime = 0;

    for (const pause of pauses) {
      if (pause.pausedAt && pause.resumedAt) {
        const pausedTime = new Date(pause.pausedAt).getTime();
        const resumedTime = new Date(pause.resumedAt).getTime();
        totalPauseTime += resumedTime - pausedTime;
      }
    }

    return {
      startedAt: log.startedAt,
      completedAt: log.completedAt,
      pauseCount: pauses.length,
      totalPauseTime,
    };
  }
}

export const cookingTimerPlugin = new CookingTimerPlugin();
