/**
 * MedicineTrackerPlugin - Track medicine intake with reminders
 */

import {
  TimerPlugin,
  TimerEvent,
  EventCategory,
  FieldType,
  FieldDefinition,
  PluginSettings,
} from '@types/index';

export class MedicineTrackerPlugin implements TimerPlugin {
  id = 'medicine-tracker';
  name = 'Medicine Tracker';
  description = 'Track medication schedules and receive reminders to take your medicine';
  icon = '💊';
  category = EventCategory.RECURRING;
  version = '1.0.0';

  defaultSettings: PluginSettings = {
    enableSound: true,
    enableVibration: true,
    snoozeTime: 5, // minutes
    trackCompliance: true,
  };

  customFields: FieldDefinition[] = [
    {
      name: 'medicineName',
      label: 'Medicine Name',
      type: FieldType.STRING,
      required: true,
      placeholder: 'e.g., Aspirin, Vitamin D',
    },
    {
      name: 'dosage',
      label: 'Dosage',
      type: FieldType.STRING,
      required: true,
      placeholder: 'e.g., 500mg, 2 tablets',
    },
    {
      name: 'frequency',
      label: 'Times per day',
      type: FieldType.NUMBER,
      required: true,
      defaultValue: 1,
      min: 1,
      max: 10,
    },
    {
      name: 'duration',
      label: 'Treatment duration (days)',
      type: FieldType.NUMBER,
      required: true,
      defaultValue: 7,
      min: 1,
      max: 365,
    },
    {
      name: 'times',
      label: 'Specific times',
      type: FieldType.STRING,
      required: false,
      placeholder: 'e.g., 08:00, 14:00, 20:00',
    },
    {
      name: 'withFood',
      label: 'Take with food?',
      type: FieldType.BOOLEAN,
      defaultValue: false,
    },
    {
      name: 'notes',
      label: 'Additional notes',
      type: FieldType.STRING,
      required: false,
      placeholder: 'Special instructions...',
    },
  ];

  /**
   * Called when a new medicine reminder is created
   */
  async onCreate(event: TimerEvent): Promise<void> {
    const { medicineName, dosage } = event.customData;

    console.log(`Medicine reminder created: ${medicineName} - ${dosage}`);

    // Initialize compliance tracking
    if (this.defaultSettings.trackCompliance) {
      event.customData.complianceLog = [];
      event.customData.missedDoses = 0;
      event.customData.takenDoses = 0;
    }

    // Update notification config with medicine-specific info
    event.notificationConfig.title = `Time to take ${medicineName}`;
    event.notificationConfig.body = `Dosage: ${dosage}${
      event.customData.withFood ? ' (with food)' : ''
    }`;

    // Add action buttons
    event.notificationConfig.actions = [
      { id: 'taken', title: 'Mark as Taken' },
      { id: 'snooze', title: 'Snooze 5 min' },
      { id: 'skip', title: 'Skip this dose' },
    ];
  }

  /**
   * Called when the reminder time arrives
   */
  async onTrigger(event: TimerEvent): Promise<void> {
    const { medicineName, dosage, notes } = event.customData;

    console.log(`Medicine reminder triggered: ${medicineName}`);

    // Log reminder trigger time
    const triggerLog = {
      timestamp: new Date().toISOString(),
      triggered: true,
      taken: false,
    };

    if (!event.customData.complianceLog) {
      event.customData.complianceLog = [];
    }
    event.customData.complianceLog.push(triggerLog);

    // Could integrate with health tracking APIs here
    // await this.logToHealthKit(event);
  }

  /**
   * Called when the event is completed (dose taken)
   */
  async onComplete(event: TimerEvent): Promise<void> {
    const { medicineName } = event.customData;

    console.log(`Medicine dose completed: ${medicineName}`);

    // Update compliance tracking
    if (event.customData.complianceLog) {
      const lastLog = event.customData.complianceLog[event.customData.complianceLog.length - 1];
      if (lastLog) {
        lastLog.taken = true;
        lastLog.takenAt = new Date().toISOString();
      }
    }

    event.customData.takenDoses = (event.customData.takenDoses || 0) + 1;

    // Calculate compliance rate
    const totalDoses =
      (event.customData.takenDoses || 0) + (event.customData.missedDoses || 0);
    if (totalDoses > 0) {
      const complianceRate = (event.customData.takenDoses / totalDoses) * 100;
      console.log(`Compliance rate: ${complianceRate.toFixed(1)}%`);
    }
  }

  /**
   * Called when a dose is skipped or missed
   */
  async onCancel(event: TimerEvent): Promise<void> {
    const { medicineName } = event.customData;

    console.log(`Medicine dose skipped: ${medicineName}`);

    // Update compliance tracking
    event.customData.missedDoses = (event.customData.missedDoses || 0) + 1;

    if (event.customData.complianceLog) {
      const lastLog = event.customData.complianceLog[event.customData.complianceLog.length - 1];
      if (lastLog) {
        lastLog.skipped = true;
        lastLog.skippedAt = new Date().toISOString();
      }
    }
  }

  /**
   * Get compliance statistics for a medicine
   */
  getComplianceStats(event: TimerEvent): {
    takenDoses: number;
    missedDoses: number;
    complianceRate: number;
  } {
    const takenDoses = event.customData.takenDoses || 0;
    const missedDoses = event.customData.missedDoses || 0;
    const total = takenDoses + missedDoses;
    const complianceRate = total > 0 ? (takenDoses / total) * 100 : 0;

    return {
      takenDoses,
      missedDoses,
      complianceRate,
    };
  }
}

export const medicineTrackerPlugin = new MedicineTrackerPlugin();
