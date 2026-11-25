export const DEFAULT_SYSTEM_SECURITY_KEY = "17082006";

export interface RemoteSecurityKeySnapshot {
  securityKey?: string | null;
  pin?: string | null;
  updatedAtMillis?: number;
}

export interface SystemShutdownStatus {
  isShutdown: boolean;
  updatedAtMillis: number;
  updatedBy: string;
}

export function resolveEffectiveSecurityKey(
  firestoreSnapshot?: RemoteSecurityKeySnapshot | null,
  rtdbSecurityKey?: string | null,
  rtdbPin?: string | null,
  rtdbUpdatedAtMillis: number = 0
): string {
  const fsSec = firestoreSnapshot?.securityKey?.trim();
  const fsPin = firestoreSnapshot?.pin?.trim();
  let fsResolved: string | undefined = undefined;
  if (fsSec && fsSec !== DEFAULT_SYSTEM_SECURITY_KEY) {
    fsResolved = fsSec;
  } else if (fsPin && fsPin !== DEFAULT_SYSTEM_SECURITY_KEY) {
    fsResolved = fsPin;
  } else {
    fsResolved = fsSec || fsPin;
  }

  const rtdbSec = rtdbSecurityKey?.trim();
  const rtdbP = rtdbPin?.trim();
  let rtdbResolved: string | undefined = undefined;
  if (rtdbSec && rtdbSec !== DEFAULT_SYSTEM_SECURITY_KEY) {
    rtdbResolved = rtdbSec;
  } else if (rtdbP && rtdbP !== DEFAULT_SYSTEM_SECURITY_KEY) {
    rtdbResolved = rtdbP;
  } else {
    rtdbResolved = rtdbSec || rtdbP;
  }

  const fsTs = firestoreSnapshot?.updatedAtMillis || 0;

  if (fsResolved && rtdbResolved) {
    if (fsResolved === rtdbResolved) return fsResolved;
    if (fsTs > 0 && rtdbUpdatedAtMillis > 0) {
      return rtdbUpdatedAtMillis > fsTs ? rtdbResolved : fsResolved;
    }
    if (rtdbResolved !== DEFAULT_SYSTEM_SECURITY_KEY && fsResolved === DEFAULT_SYSTEM_SECURITY_KEY) {
      return rtdbResolved;
    }
    if (fsResolved !== DEFAULT_SYSTEM_SECURITY_KEY && rtdbResolved === DEFAULT_SYSTEM_SECURITY_KEY) {
      return fsResolved;
    }
    return fsResolved;
  }

  if (fsResolved) return fsResolved;
  if (rtdbResolved) return rtdbResolved;
  return DEFAULT_SYSTEM_SECURITY_KEY;
}

export function verifySecurityKey(enteredKey: string, effectiveFirebaseKey: string): boolean {
  const cleanEntered = (enteredKey || '').trim();
  const cleanTarget = (effectiveFirebaseKey || '').trim() || DEFAULT_SYSTEM_SECURITY_KEY;
  return cleanEntered.length > 0 && cleanEntered === cleanTarget;
}
