/**
 * Plugin exports
 */

export { MedicineTrackerPlugin, medicineTrackerPlugin } from './MedicineTrackerPlugin';
export { CookingTimerPlugin, cookingTimerPlugin } from './CookingTimerPlugin';
export { ExerciseTrackerPlugin, exerciseTrackerPlugin } from './ExerciseTrackerPlugin';

// Export all plugins as array for easy registration
import { medicineTrackerPlugin } from './MedicineTrackerPlugin';
import { cookingTimerPlugin } from './CookingTimerPlugin';
import { exerciseTrackerPlugin } from './ExerciseTrackerPlugin';

export const ALL_PLUGINS = [
  medicineTrackerPlugin,
  cookingTimerPlugin,
  exerciseTrackerPlugin,
];
