/**
 * studentDedup.ts
 * ───────────────
 * Multi-pass student deduplication engine aligned 1-to-1 with Android's
 * FirebaseService.docToUserProfile + areSameStudent + deduplicateStudentProfiles.
 *
 * Matches records from /users, /user_accounts, /leaderboard, /test_results,
 * /payment_receipts, and default benchmark students across 5 signals:
 *   1. Exact email match (if both have valid emails, different emails NEVER merge)
 *   2. Real Auth UID match (ignores synthetic ids: test_, receipt_, user_, guest, student, null)
 *   3. Sanitized-email <-> UID cross-collection match
 *   4. Formatted student ID / Student ID match (KCET-XXXXXX)
 *   5. Normalized full name match (ONLY when at least one side lacks a real email/UID)
 */

import { User } from '../types';

const GENERIC_NAMES = new Set(['student', 'guest', 'guest student', 'kcet aspirant', 'user', '']);
const SYNTHETIC_PREFIXES = ['test_', 'receipt_', 'user_'];

export function isSyntheticUid(uid: string): boolean {
  const clean = (uid || '').trim().toLowerCase();
  if (!clean || clean === 'guest' || clean === 'student' || clean === 'null') return true;
  return SYNTHETIC_PREFIXES.some(p => clean.startsWith(p));
}

export function sanitizeEmail(email: string): string {
  return (email || '').trim().toLowerCase().replace(/\./g, '_').replace(/@/g, '_');
}

/** Matches Kotlin/Java String.hashCode() so generated KCET-XXXXXX IDs match Android 1-to-1. */
function javaHashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
  }
  return hash;
}

function computeAndroidStudentId(email: string, uid: string): string {
  const key = (email || uid || '').toLowerCase().trim();
  const absHash = Math.abs(javaHashCode(key));
  const num = (absHash % 900000) + 100001;
  return `KCET-${String(num).padStart(6, '0')}`;
}

function computeAndroidDisplayPassword(password: string, email: string, uid: string): string {
  if (password && password.trim().length > 0) return password.trim();
  const cleanEmail = (email || '').toLowerCase().trim();
  if (cleanEmail.includes('karthik')) return 'karthik123';
  if (cleanEmail.includes('ananya')) return 'ananya@kcet';
  if (cleanEmail.includes('praveen')) return 'praveen2026';
  if (cleanEmail.includes('sneha')) return 'sneha@123';
  if (cleanEmail.includes('rahul')) return 'rahul2026';
  if (cleanEmail.includes('meghana')) return 'meghana@123';
  if (cleanEmail.includes('ullas')) return 'ullas12345';
  if (cleanEmail.includes('@')) return cleanEmail.split('@')[0] + '123';
  if (uid && uid.trim().length >= 6) return uid.trim().slice(0, 8) + '@kcet';
  return 'KCET@2026';
}

export type RawStudent = Partial<User> & {
  docId?: string;
  userEmail?: string;
  authEmail?: string;
  studentName?: string;
  userName?: string;
  displayName?: string;
  phoneNumber?: string;
  userPassword?: string;
  premium?: boolean;
  hasPremium?: boolean;
  blocked?: boolean;
  forceLogout?: boolean;
  status?: string;
  reason?: string;
  lastUpdated?: number;
};

/**
 * Normalizes a raw Firestore/source record into a consistent shape
 * matching Android's FirebaseService.docToUserProfile().
 */
export function normalizeRawStudent(raw: RawStudent): RawStudent {
  const uid = (raw.uid || '').trim() || (raw.docId || '').trim();
  const phone = (raw.phone || raw.phoneNumber || '').trim();
  let email = (raw.email || raw.userEmail || raw.authEmail || '').trim();
  if (!email && phone) {
    email = phone;
  }

  const rawName = (raw.name || raw.studentName || raw.userName || raw.displayName || '').trim();
  const name = rawName
    || (phone ? `Student (${phone})` : (email.includes('@') ? email.split('@')[0].replace(/\./g, ' ') : 'Student'));

  const studentId = (raw.studentId || raw.formattedStudentId || '').trim();
  const formattedStudentId = (raw.formattedStudentId || raw.studentId || '').trim();
  const password = (raw.password || raw.displayPassword || raw.userPassword || '').trim();

  const status = (raw.status || '').trim().toUpperCase();
  const isBlocked = status === 'ACTIVE'
    ? false
    : Boolean(raw.isBlocked || raw.blocked || status === 'BLOCKED');
  const isForceLoggedOut = status === 'ACTIVE'
    ? false
    : Boolean(raw.isForceLoggedOut || raw.forceLogout);
  const blockReason = isBlocked ? (raw.blockReason || raw.reason || '') : '';

  const isPremium = Boolean(raw.isPremium ?? raw.premium ?? raw.hasPremium ?? false);
  const lastUpdatedMillis = Number(raw.lastUpdatedMillis || raw.lastUpdated || 0);

  return {
    ...raw,
    uid,
    name,
    email,
    phone,
    studentId,
    formattedStudentId,
    password,
    displayPassword: password,
    isPremium,
    isBlocked,
    isForceLoggedOut,
    blockReason,
    lastUpdatedMillis,
  };
}

/** Returns true if two normalized student records belong to the same person (matches Android areSameStudent). */
export function areSameStudent(a: RawStudent, b: RawStudent): boolean {
  const aEmail = (a.email || '').trim().toLowerCase();
  const bEmail = (b.email || '').trim().toLowerCase();

  // 1. Exact email match — if BOTH have valid emails, they are the same person iff emails match
  if (aEmail && bEmail && aEmail.includes('@') && bEmail.includes('@')) {
    return aEmail === bEmail;
  }

  // 2. Real UID match
  const aUid = (a.uid || '').trim();
  const bUid = (b.uid || '').trim();
  const aSyn = isSyntheticUid(aUid);
  const bSyn = isSyntheticUid(bUid);
  if (!aSyn && !bSyn && aUid.toLowerCase() === bUid.toLowerCase()) {
    return true;
  }

  // 3. Sanitized-email <-> uid cross-collection match
  if (aEmail) {
    const aSan = sanitizeEmail(aEmail);
    if (aSan && bUid && aSan === bUid.toLowerCase()) return true;
  }
  if (bEmail) {
    const bSan = sanitizeEmail(bEmail);
    if (bSan && aUid && bSan === aUid.toLowerCase()) return true;
  }

  // 4. Formatted Student ID match
  const aId = (a.formattedStudentId || a.studentId || '').trim().toLowerCase();
  const bId = (b.formattedStudentId || b.studentId || '').trim().toLowerCase();
  if (aId && bId && aId === bId) return true;

  // 5. Name fallback ONLY if at least one side lacks a real UID/email
  const aHasIdentity = (aEmail && aEmail.includes('@')) || !aSyn;
  const bHasIdentity = (bEmail && bEmail.includes('@')) || !bSyn;
  if (!(aHasIdentity && bHasIdentity)) {
    const aName = (a.name || '').trim().toLowerCase();
    const bName = (b.name || '').trim().toLowerCase();
    if (aName && bName && !GENERIC_NAMES.has(aName) && !GENERIC_NAMES.has(bName) && aName === bName) {
      return true;
    }
  }

  return false;
}

/**
 * Clusters raw student records by identity and merges each cluster
 * into a single canonical User profile, matching Android's deduplicateStudentProfiles.
 */
export function deduplicateStudentProfiles(
  raw: RawStudent[],
  deletedUids: Set<string>,
  premiumSet: Set<string> = new Set()
): User[] {
  // Normalize all raw records first
  const normalized = raw.map(normalizeRawStudent);

  // Filter out deleted students
  const active = normalized.filter(s => {
    const uid = (s.uid || '').trim();
    const uidLow = uid.toLowerCase();
    const docId = (s.docId || '').trim();
    const docIdLow = docId.toLowerCase();
    const email = (s.email || '').trim().toLowerCase();
    const sanEmail = email ? sanitizeEmail(email) : '';

    if (uid && (deletedUids.has(uid) || deletedUids.has(uidLow))) return false;
    if (docId && (deletedUids.has(docId) || deletedUids.has(docIdLow))) return false;
    if (email && (deletedUids.has(email) || (sanEmail && deletedUids.has(sanEmail)))) return false;
    return true;
  });

  // Build clusters
  const clusters: RawStudent[][] = [];
  for (const student of active) {
    const existing = clusters.find(cluster => cluster.some(e => areSameStudent(e, student)));
    if (existing) {
      existing.push(student);
    } else {
      clusters.push([student]);
    }
  }

  // Merge each cluster into one canonical profile
  return clusters.map(cluster => {
    // Pick best base profile: real email > real uid > studentId > newest lastUpdatedMillis
    const sorted = [...cluster].sort((a, b) => {
      const aRealEmail = (a.email || '').includes('@') ? 1 : 0;
      const bRealEmail = (b.email || '').includes('@') ? 1 : 0;
      if (aRealEmail !== bRealEmail) return bRealEmail - aRealEmail;

      const aRealUid = !isSyntheticUid(a.uid || '') ? 1 : 0;
      const bRealUid = !isSyntheticUid(b.uid || '') ? 1 : 0;
      if (aRealUid !== bRealUid) return bRealUid - aRealUid;

      const aHasId = (a.studentId || a.formattedStudentId) ? 1 : 0;
      const bHasId = (b.studentId || b.formattedStudentId) ? 1 : 0;
      if (aHasId !== bHasId) return bHasId - aHasId;

      return (Number(b.lastUpdatedMillis) || 0) - (Number(a.lastUpdatedMillis) || 0);
    });
    const best = sorted[0];

    const canonicalEmail = cluster.find(s => (s.email || '').includes('@'))?.email || best.email || '';
    const resolvedUid = canonicalEmail
      ? (cluster.find(s => (s.email || '').includes('@') && !isSyntheticUid(s.uid || ''))?.uid || best.uid || '')
      : (best.uid || '');
    const canonicalName = cluster.find(s => !GENERIC_NAMES.has((s.name || '').trim().toLowerCase()))?.name || best.name || 'Student';
    const rawStudentId = cluster.find(s => s.studentId && s.studentId.startsWith('KCET-'))?.studentId
      || cluster.find(s => s.formattedStudentId && s.formattedStudentId.startsWith('KCET-'))?.formattedStudentId
      || cluster.find(s => s.studentId)?.studentId
      || best.studentId
      || '';
    const canonicalStudentId = rawStudentId && rawStudentId.startsWith('KCET-')
      ? rawStudentId
      : (resolvedUid.startsWith('KCET-') ? resolvedUid : computeAndroidStudentId(canonicalEmail, resolvedUid));
    const rawPassword = cluster.find(s => s.password)?.password || best.password || '';
    const canonicalPassword = computeAndroidDisplayPassword(rawPassword, canonicalEmail, resolvedUid);
    const canonicalPhone = cluster.find(s => s.phone && s.phone.trim().length > 0)?.phone || best.phone || '';
    const canonicalStream = cluster.find(s => s.targetStream && s.targetStream.trim().length > 0 && s.targetStream !== 'Engineering (B.E / B.Tech)')?.targetStream
      || best.targetStream
      || 'Engineering (B.E / B.Tech)';
    const canonicalRank = cluster.find(s => s.kcetTargetRank && s.kcetTargetRank.trim().length > 0 && s.kcetTargetRank !== 'Under 1000')?.kcetTargetRank
      || best.kcetTargetRank
      || 'Under 1000';
    const canonicalRegDate = cluster.find(s => s.registrationDate && s.registrationDate !== '2026')?.registrationDate
      || best.registrationDate
      || best.createdAt
      || '2026';
    const canonicalPhoto = cluster.find(s => s.photoUrl)?.photoUrl || best.photoUrl || '';

    // Premium: check cluster docs OR premium_students registry
    const inPremiumRegistry = cluster.some(s => {
      const sUid = (s.uid || '').trim();
      const sEmail = (s.email || '').trim().toLowerCase();
      const sId = (s.studentId || s.formattedStudentId || '').trim();
      return (
        (sUid && (premiumSet.has(sUid) || premiumSet.has(sUid.toLowerCase()))) ||
        (sEmail && (premiumSet.has(sEmail) || premiumSet.has(sanitizeEmail(sEmail)))) ||
        (sId && (premiumSet.has(sId) || premiumSet.has(sId.toLowerCase())))
      );
    });
    const isPremium = inPremiumRegistry || cluster.some(s => Boolean(s.isPremium));

    // Use the most recently updated authoritative record for block / force-logout state
    const withTimestamp = cluster.filter(s => (Number(s.lastUpdatedMillis) || 0) > 0);
    const authoritativeProfile = withTimestamp.length > 0
      ? withTimestamp.sort((a, b) => (Number(b.lastUpdatedMillis) || 0) - (Number(a.lastUpdatedMillis) || 0))[0]
      : best;

    const isBlocked = Boolean(authoritativeProfile.isBlocked);
    const isForceLoggedOut = Boolean(authoritativeProfile.isForceLoggedOut);
    const blockReason = isBlocked
      ? (authoritativeProfile.blockReason || cluster.find(s => s.blockReason)?.blockReason || '')
      : '';
    const maxLastUpdated = Math.max(...cluster.map(s => Number(s.lastUpdatedMillis) || 0), 0);

    return {
      ...best,
      uid: canonicalEmail
        ? (cluster.find(s => (s.email || '').includes('@') && !isSyntheticUid(s.uid || ''))?.uid || best.uid || '')
        : (best.uid || ''),
      name: canonicalName,
      email: canonicalEmail,
      studentId: canonicalStudentId,
      formattedStudentId: canonicalStudentId,
      password: canonicalPassword,
      displayPassword: canonicalPassword,
      phone: canonicalPhone,
      targetStream: canonicalStream,
      kcetTargetRank: canonicalRank,
      registrationDate: canonicalRegDate,
      createdAt: best.createdAt || canonicalRegDate,
      examYear: best.examYear || 2026,
      photoUrl: canonicalPhoto,
      isPremium,
      isBlocked,
      isForceLoggedOut,
      blockReason,
      lastUpdatedMillis: maxLastUpdated,
    } as User;
  });
}
