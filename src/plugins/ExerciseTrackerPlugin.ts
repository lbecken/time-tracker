/**
 * ExerciseTrackerPlugin - Track workout schedules and intervals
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

export class ExerciseTrackerPlugin implements TimerPlugin {
  id = 'exercise-tracker';
  name = 'Exercise Tracker';
  description = 'Track workout schedules, intervals, and rest periods';
  icon = '💪';
  category = EventCategory.TIMER;
  version = '1.0.0';

  defaultSettings: PluginSettings = {
    enableSound: true,
    enableVibration: true,
    trackProgress: true,
    motivationalMessages: true,
  };

  // Preset workout templates
  private readonly WORKOUT_PRESETS = {
    hiit: {
      name: 'HIIT Workout',
      rounds: 8,
      workDuration: 20,
      restDuration: 10,
    },
    tabata: {
      name: 'Tabata',
      rounds: 8,
      workDuration: 20,
      restDuration: 10,
    },
    strength: {
      name: 'Strength Training',
      rounds: 5,
      workDuration: 45,
      restDuration: 90,
    },
    cardio: {
      name: 'Cardio Intervals',
      rounds: 10,
      workDuration: 60,
      restDuration: 30,
    },
  };

  customFields: FieldDefinition[] = [
    {
      name: 'exerciseType',
      label: 'Exercise Type',
      type: FieldType.SELECT,
      required: true,
      options: [
        { label: 'Cardio', value: 'cardio' },
        { label: 'Strength Training', value: 'strength' },
        { label: 'HIIT', value: 'hiit' },
        { label: 'Yoga/Stretching', value: 'yoga' },
        { label: 'Running', value: 'running' },
        { label: 'Cycling', value: 'cycling' },
        { label: 'Custom', value: 'custom' },
      ],
    },
    {
      name: 'exerciseName',
      label: 'Exercise Name',
      type: FieldType.STRING,
      required: false,
      placeholder: 'e.g., Push-ups, Squats, Running',
    },
    {
      name: 'sets',
      label: 'Number of Sets',
      type: FieldType.NUMBER,
      required: false,
      defaultValue: 3,
      min: 1,
      max: 20,
    },
    {
      name: 'reps',
      label: 'Reps per Set',
      type: FieldType.NUMBER,
      required: false,
      placeholder: 'e.g., 10, 15, 20',
    },
    {
      name: 'restPeriod',
      label: 'Rest between sets (seconds)',
      type: FieldType.NUMBER,
      required: false,
      defaultValue: 60,
      min: 10,
      max: 300,
    },
    {
      name: 'intensity',
      label: 'Intensity Level',
      type: FieldType.SELECT,
      required: false,
      options: [
        { label: 'Low', value: 'low' },
        { label: 'Medium', value: 'medium' },
        { label: 'High', value: 'high' },
        { label: 'Maximum', value: 'max' },
      ],
      defaultValue: 'medium',
    },
    {
      name: 'targetDuration',
      label: 'Target Duration (minutes)',
      type: FieldType.NUMBER,
      required: false,
      placeholder: 'Total workout time',
      min: 1,
      max: 180,
    },
    {
      name: 'notes',
      label: 'Workout Notes',
      type: FieldType.STRING,
      required: false,
      placeholder: 'Form tips, goals...',
    },
  ];

  /**
   * Called when a new exercise is created
   */
  async onCreate(event: TimerEvent): Promise<void> {
    const { exerciseType, exerciseName, sets, targetDuration } = event.customData;

    const name = exerciseName || exerciseType || 'Exercise';

    // Set duration if target duration provided
    if (targetDuration) {
      event.duration = targetDuration * 60 * 1000; // Convert to milliseconds
      event.remainingTime = event.duration;
    }

    // Update notification config
    event.notificationConfig.title = `${name} - Workout Complete! 💪`;
    event.notificationConfig.body = sets
      ? `You completed ${sets} sets!`
      : 'Great job on your workout!';
    event.notificationConfig.priority = 'medium';

    // Add action buttons
    event.notificationConfig.actions = [
      { id: 'complete', title: 'Complete' },
      { id: 'add-set', title: 'Add 1 Set' },
      { id: 'rest', title: 'Rest 2 min' },
    ];

    // Initialize workout tracking
    event.customData.workoutLog = {
      setsCompleted: 0,
      totalSets: sets || 1,
      startTime: null,
      endTime: null,
      actualReps: [],
    };

    console.log(`Exercise created: ${name}`);
  }

  /**
   * Called when the workout starts
   */
  async onStart(event: TimerEvent): Promise<void> {
    const { exerciseName, sets, reps, intensity } = event.customData;

    console.log(`Exercise started: ${exerciseName || 'Exercise'}`);

    // Update workout log
    if (event.customData.workoutLog) {
      event.customData.workoutLog.startTime = new Date().toISOString();
      event.customData.workoutLog.intensity = intensity;
    }

    // Show motivational message
    if (this.defaultSettings.motivationalMessages) {
      console.log(this.getMotivationalMessage('start'));
    }
  }

  /**
   * Called when the exercise timer completes
   */
  async onTrigger(event: TimerEvent): Promise<void> {
    const { exerciseName } = event.customData;

    console.log(`Exercise complete: ${exerciseName || 'Exercise'}`);

    // Update workout log
    if (event.customData.workoutLog) {
      event.customData.workoutLog.endTime = new Date().toISOString();
    }

    // Show motivational message
    if (this.defaultSettings.motivationalMessages) {
      console.log(this.getMotivationalMessage('complete'));
    }

    // Could integrate with fitness apps here
    // await this.syncToHealthKit(event);
    // await this.syncToGoogleFit(event);
  }

  /**
   * Called periodically during exercise
   */
  async onUpdate(event: TimerEvent, progress: ProgressData): Promise<void> {
    const { sets, restPeriod } = event.customData;

    // Show progress updates at quarter intervals
    const milestones = [25, 50, 75];
    const currentPercentage = Math.floor(progress.percentage);

    if (milestones.includes(currentPercentage)) {
      const milestone = milestones.find(m => m === currentPercentage);
      if (milestone) {
        console.log(`${milestone}% complete! ${this.getMotivationalMessage('progress')}`);
      }
    }

    // Handle set completion if using sets
    if (sets && event.customData.workoutLog) {
      const setDuration = event.duration! / sets;
      const completedSets = Math.floor(progress.elapsedTime / setDuration);

      if (
        completedSets > event.customData.workoutLog.setsCompleted &&
        completedSets < sets
      ) {
        event.customData.workoutLog.setsCompleted = completedSets;
        console.log(`Set ${completedSets} of ${sets} complete!`);

        if (restPeriod) {
          console.log(`Rest for ${restPeriod} seconds`);
        }
      }
    }
  }

  /**
   * Called when exercise is paused
   */
  async onPause(event: TimerEvent): Promise<void> {
    console.log(`Exercise paused: ${event.name}`);

    if (event.customData.workoutLog) {
      if (!event.customData.workoutLog.pauses) {
        event.customData.workoutLog.pauses = [];
      }
      event.customData.workoutLog.pauses.push({
        pausedAt: new Date().toISOString(),
      });
    }
  }

  /**
   * Called when exercise is resumed
   */
  async onResume(event: TimerEvent): Promise<void> {
    console.log(`Exercise resumed: ${event.name}`);

    if (event.customData.workoutLog && event.customData.workoutLog.pauses) {
      const pauses = event.customData.workoutLog.pauses;
      const lastPause = pauses[pauses.length - 1];
      if (lastPause) {
        lastPause.resumedAt = new Date().toISOString();
      }
    }
  }

  /**
   * Called when exercise is completed
   */
  async onComplete(event: TimerEvent): Promise<void> {
    const { exerciseName, sets } = event.customData;

    console.log(`Exercise completed: ${exerciseName || 'Exercise'}`);

    // Calculate statistics
    const stats = this.getWorkoutStats(event);

    console.log(`Workout stats:`, stats);

    // Save to workout history
    // await this.saveToWorkoutHistory(event, stats);
  }

  /**
   * Called when exercise is cancelled
   */
  async onCancel(event: TimerEvent): Promise<void> {
    console.log(`Exercise cancelled: ${event.name}`);

    if (event.customData.workoutLog) {
      event.customData.workoutLog.cancelled = true;
      event.customData.workoutLog.cancelledAt = new Date().toISOString();
    }
  }

  /**
   * Get motivational messages
   */
  private getMotivationalMessage(phase: 'start' | 'progress' | 'complete'): string {
    const messages = {
      start: [
        "Let's do this! 💪",
        'You got this!',
        'Time to crush it!',
        'Ready, set, go!',
      ],
      progress: [
        'Keep pushing!',
        "You're doing great!",
        'Almost there!',
        'Strong work!',
        'Feel the burn!',
      ],
      complete: [
        'Awesome work! 🎉',
        'You crushed it!',
        'Great job!',
        'Workout complete! 💪',
        'Strong finish!',
      ],
    };

    const phaseMessages = messages[phase];
    return phaseMessages[Math.floor(Math.random() * phaseMessages.length)];
  }

  /**
   * Get workout statistics
   */
  getWorkoutStats(event: TimerEvent): {
    duration: number;
    setsCompleted: number;
    totalSets: number;
    pauseCount: number;
    totalPauseTime: number;
    averageSetTime?: number;
  } {
    const log = event.customData.workoutLog;
    if (!log) {
      return { duration: 0, setsCompleted: 0, totalSets: 0, pauseCount: 0, totalPauseTime: 0 };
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

    const duration = log.endTime && log.startTime
      ? new Date(log.endTime).getTime() - new Date(log.startTime).getTime()
      : 0;

    const averageSetTime = log.setsCompleted > 0
      ? (duration - totalPauseTime) / log.setsCompleted
      : undefined;

    return {
      duration,
      setsCompleted: log.setsCompleted || 0,
      totalSets: log.totalSets || 0,
      pauseCount: pauses.length,
      totalPauseTime,
      averageSetTime,
    };
  }
}

export const exerciseTrackerPlugin = new ExerciseTrackerPlugin();
