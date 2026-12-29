/**
 * Sunscreen Tracker Types
 * Defines interfaces for sunscreen application tracking and reapplication alerts
 */

/**
 * Sunscreen application record
 */
export interface SunscreenApplication {
  /** Timestamp when sunscreen was applied */
  appliedAt: number;
  /** UV index at time of application */
  uvIndex: number | null;
  /** Calculated reapplication time in minutes */
  reapplicationMinutes: number;
  /** Timestamp when reapplication is needed */
  reapplyAt: number;
}

/**
 * Sunscreen tracker state
 */
export interface SunscreenState {
  /** Current application record, null if not applied */
  currentApplication: SunscreenApplication | null;
  /** Whether reapplication alert is active */
  isSwimming: boolean;
}
