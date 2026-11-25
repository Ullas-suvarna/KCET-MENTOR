export interface MaintenanceConfig {
  maintenanceEnabled: boolean;
  maintenanceStartTime: number;
  maintenanceEndTime: number;
  updatedAt: number;
  updatedBy: string;
}

export interface MaintenancePreset {
  label: string;
  hours: number;
  minutes: number;
}

export const AUTHORIZED_ADMIN_EMAIL = 'ullassuvarna65@gmail.com';
export const MAX_MAINTENANCE_HOURS = 720; // 30 days max bound

export const START_PRESETS: MaintenancePreset[] = [
  { label: '10 min', hours: 0, minutes: 10 },
  { label: '30 min', hours: 0, minutes: 30 },
  { label: '1 hr', hours: 1, minutes: 0 },
  { label: '2 hrs', hours: 2, minutes: 0 },
  { label: '6 hrs', hours: 6, minutes: 0 },
  { label: '24 hrs', hours: 24, minutes: 0 }
];

export const EXTEND_PRESETS: MaintenancePreset[] = [
  { label: '+10 min', hours: 0, minutes: 10 },
  { label: '+30 min', hours: 0, minutes: 30 },
  { label: '+1 hr', hours: 1, minutes: 0 },
  { label: '+2 hrs', hours: 2, minutes: 0 }
];

export function validateDurationValues(hours: number, minutes: number): {
  isValid: boolean;
  totalDurationMillis: number;
  hours: number;
  minutes: number;
  errorMessage?: string;
} {
  if (isNaN(hours) || isNaN(minutes) || hours < 0 || minutes < 0) {
    return {
      isValid: false,
      totalDurationMillis: 0,
      hours: 0,
      minutes: 0,
      errorMessage: 'Please enter valid non-negative whole numbers for hours and minutes.'
    };
  }

  const totalMinutes = hours * 60 + minutes;
  if (totalMinutes <= 0) {
    return {
      isValid: false,
      totalDurationMillis: 0,
      hours: 0,
      minutes: 0,
      errorMessage: 'Duration must be greater than 0 minutes.'
    };
  }

  if (totalMinutes > MAX_MAINTENANCE_HOURS * 60) {
    return {
      isValid: false,
      totalDurationMillis: 0,
      hours: 0,
      minutes: 0,
      errorMessage: `Maximum allowed duration is ${MAX_MAINTENANCE_HOURS} hours.`
    };
  }

  return {
    isValid: true,
    totalDurationMillis: totalMinutes * 60 * 1000,
    hours,
    minutes
  };
}

export function resolveAuthoritativeMaintenanceConfig(
  firestoreConfig?: MaintenanceConfig | null,
  rtdbConfig?: MaintenanceConfig | null
): MaintenanceConfig | null {
  if (firestoreConfig && rtdbConfig) {
    if (rtdbConfig.updatedAt > firestoreConfig.updatedAt) return rtdbConfig;
    if (firestoreConfig.updatedAt > rtdbConfig.updatedAt) return firestoreConfig;
    if (!firestoreConfig.maintenanceEnabled && rtdbConfig.maintenanceEnabled) return rtdbConfig;
    if (firestoreConfig.maintenanceEnabled && !rtdbConfig.maintenanceEnabled) return firestoreConfig;
    if (rtdbConfig.maintenanceEndTime > firestoreConfig.maintenanceEndTime) return rtdbConfig;
    return firestoreConfig;
  }
  return firestoreConfig || rtdbConfig || null;
}

export function isMaintenanceEffectivelyActive(config: MaintenanceConfig | null | undefined, nowMillis: number): boolean {
  if (!config) return false;
  return config.maintenanceEnabled && config.maintenanceEndTime > 0 && nowMillis < config.maintenanceEndTime;
}

export function getMaintenanceRemainingMillis(config: MaintenanceConfig | null | undefined, nowMillis: number): number {
  if (!config || !config.maintenanceEnabled || config.maintenanceEndTime <= 0) return 0;
  return Math.max(0, config.maintenanceEndTime - nowMillis);
}

export function formatCountdownParts(remainingMillis: number): {
  hours: string;
  minutes: string;
  seconds: string;
} {
  if (remainingMillis <= 0) {
    return { hours: '00', minutes: '00', seconds: '00' };
  }
  const totalSeconds = Math.ceil(remainingMillis / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    hours: hours.toString().padStart(2, '0'),
    minutes: minutes.toString().padStart(2, '0'),
    seconds: seconds.toString().padStart(2, '0')
  };
}

export function formatExpectedBackText(endTimeMillis: number): string {
  if (endTimeMillis <= 0) return 'Expected back shortly';
  const end = new Date(endTimeMillis);
  const now = new Date();
  const isSameDay = end.toDateString() === now.toDateString();

  const timeStr = end.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
  if (isSameDay) {
    return `Expected back at ${timeStr}`;
  }
  const dateStr = end.toLocaleDateString([], { month: 'short', day: 'numeric' });
  return `Expected back at ${timeStr}, ${dateStr}`;
}
