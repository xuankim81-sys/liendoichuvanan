import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { signInWithPopup, signOut, User } from 'firebase/auth';
import {
  auth,
  db,
  FIREBASE_DATABASE_ID,
  FIREBASE_PROJECT_ID,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { AppState, SchoolInfo } from '../types';
import { INITIAL_STATE } from '../data/seedData';

const BOOTSTRAPPED_ADMIN_EMAIL = 'xuankim81@gmail.com';
const MAX_ASSET_DATAURL_LEN = 360000;
const SCHEMA_VERSION = 1;

export type ChunkKey =
  | 'schoolInfo'
  | 'organization'
  | 'planning'
  | 'competition'
  | 'movements'
  | 'records'
  | 'logs'
  | 'mediaMeta';

export type AssetKey = 'tptAvatar' | 'emblem' | 'coverActive';

export interface CloudSyncResult {
  ok: boolean;
  revision?: number;
  syncedAt?: string;
  error?: string;
  updatedHashes?: Record<string, string>;
}

export interface CloudLoadResult {
  ok: boolean;
  found: boolean;
  state?: AppState;
  currentYear?: string;
  revision?: number;
  updatedHashes?: Record<string, string>;
  error?: string;
}

export function formatCloudError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('Quota exceeded')) {
    if (raw.includes('Free daily')) {
      return `Đã vượt hạn mức miễn phí hằng ngày của Firestore (đặt lại lúc 0h giờ Pacific). Xem chi tiết: https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/firestore/databases/${FIREBASE_DATABASE_ID}/data?openUpgradeDialog=true`;
    }
    return 'Đã vượt hạn mức sử dụng Firestore (đặt lại vào ngày hôm sau).';
  }
  if (raw.includes('permission-denied') || raw.includes('Missing or insufficient permissions')) {
    return 'Tài khoản hiện tại không đủ quyền truy cập dữ liệu đám mây (cần email Google đã xác minh).';
  }
  if (raw.includes('popup-closed-by-user')) {
    return 'Đã đóng cửa sổ đăng nhập Google trước khi hoàn tất.';
  }
  if (raw.includes('popup-blocked')) {
    return 'Trình duyệt đã chặn cửa sổ đăng nhập. Vui lòng cho phép popup rồi thử lại.';
  }
  if (raw.includes('the client is offline')) {
    return 'Không có kết nối mạng tới máy chủ lưu trữ đám mây.';
  }
  return raw.length > 180 ? 'Không thể đồng bộ dữ liệu lên tài khoản lúc này.' : raw;
}

export async function signInWithGoogleAccount(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  await ensureUserProfile(cred.user);
  return cred.user;
}

export async function signOutGoogleAccount(): Promise<void> {
  await signOut(auth);
}

/**
 * Removes undefined values recursively so Firestore setDoc never rejects undefined fields.
 */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

/**
 * Ensures image DataURL fits safely inside Firestore asset limit (<= 360KB).
 */
async function compressDataUrlIfNeeded(dataUrl: string): Promise<string> {
  if (!dataUrl.startsWith('data:image/') || dataUrl.length <= MAX_ASSET_DATAURL_LEN) {
    return dataUrl;
  }
  if (dataUrl.startsWith('data:image/svg+xml')) {
    return dataUrl.slice(0, MAX_ASSET_DATAURL_LEN);
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const maxSide = 960;
        const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || maxSide, img.naturalHeight || maxSide));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round((img.naturalWidth || maxSide) * scale));
        canvas.height = Math.max(1, Math.round((img.naturalHeight || maxSide) * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(dataUrl.slice(0, MAX_ASSET_DATAURL_LEN));
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        let compressed = canvas.toDataURL('image/jpeg', 0.78);
        if (compressed.length > MAX_ASSET_DATAURL_LEN) {
          compressed = canvas.toDataURL('image/jpeg', 0.55);
        }
        resolve(compressed.length <= MAX_ASSET_DATAURL_LEN ? compressed : '');
      } catch {
        resolve('');
      }
    };
    img.onerror = () => resolve('');
    img.src = dataUrl;
  });
}

function sanitizeShort(val: string | undefined, max: number): string {
  return (val || '').slice(0, max);
}

function buildDomainChunks(state: AppState): Record<ChunkKey, Record<string, unknown>> {
  const schoolInfoText: SchoolInfo = {
    unionName: state.schoolInfo.unionName,
    schoolName: state.schoolInfo.schoolName,
    councilParent: state.schoolInfo.councilParent,
    address: state.schoolInfo.address,
    email: state.schoolInfo.email,
    phone: state.schoolInfo.phone,
    tptName: state.schoolInfo.tptName,
    principalName: state.schoolInfo.principalName,
    foundedYear: state.schoolInfo.foundedYear,
    note: state.schoolInfo.note,
    bannerYearLabel: state.schoolInfo.bannerYearLabel,
    bannerSlogan: state.schoolInfo.bannerSlogan,
  };

  // Strip oversized inline DataURLs from mediaMeta so chunks stay well under 1MB
  const coverImagesMeta = state.coverImages.slice(0, 12).map((c, idx) => ({
    ...c,
    url:
      c.url && c.url.startsWith('data:') && c.url.length > 2000
        ? idx === 0
          ? '__ASSET_COVER_ACTIVE__'
          : ''
        : c.url,
  }));

  const galleryMeta = state.galleryPhotos.slice(0, 40).map((g) => ({
    ...g,
    url: g.url && g.url.startsWith('data:') && g.url.length > 2000 ? '' : g.url,
  }));

  const evidencesSafe = state.evidences.slice(0, 120).map((ev) => ({
    ...ev,
    driveUrl: ev.driveUrl && ev.driveUrl.startsWith('data:') && ev.driveUrl.length > 2000 ? '' : ev.driveUrl,
  }));

  return {
    schoolInfo: stripUndefined({ schoolInfo: schoolInfoText }),
    organization: stripUndefined({
      academicYears: state.academicYears.slice(0, 20),
      campuses: state.campuses.slice(0, 10),
      teams: state.teams.slice(0, 150),
      nhiDongClasses: state.nhiDongClasses.slice(0, 150),
      nhiDongStudents: (state.nhiDongStudents || []).slice(0, 800),
      students: state.students.slice(0, 800),
      leaders: state.leaders.slice(0, 150),
      congressRecords: state.congressRecords.slice(0, 30),
    }),
    planning: stripUndefined({
      annualProgram: state.annualProgram.slice(0, 120),
      monthlyPlans: state.monthlyPlans.slice(0, 120),
      weeklyPlans: state.weeklyPlans.slice(0, 250),
      workDiary: state.workDiary.slice(0, 250),
      activities: state.activities.slice(0, 250),
      tasks: state.tasks.slice(0, 250),
    }),
    competition: stripUndefined({
      competitionCriteria: state.competitionCriteria.slice(0, 100),
      competitionScores: state.competitionScores.slice(0, 900),
      competitionWeekLocks: state.competitionWeekLocks.slice(0, 200),
      competitionHistory: state.competitionHistory.slice(0, 200),
      competitionConfig: state.competitionConfig,
    }),
    movements: stripUndefined({
      movements: state.movements.slice(0, 100),
      youthProjects: state.youthProjects.slice(0, 100),
      memberTraining: state.memberTraining.slice(0, 200),
      rewards: state.rewards.slice(0, 200),
    }),
    records: stripUndefined({
      documents: state.documents.slice(0, 200),
      evidences: evidencesSafe,
      handovers: state.handovers.slice(0, 50),
      legalReferences: state.legalReferences.slice(0, 40),
      users: state.users.slice(0, 100),
      notifications: state.notifications.slice(0, 60),
      connectionSettings: state.connectionSettings,
    }),
    logs: stripUndefined({
      auditLogs: state.auditLogs.slice(0, 120),
      backupLogs: state.backupLogs.slice(0, 50),
    }),
    mediaMeta: stripUndefined({
      coverImages: coverImagesMeta,
      galleryPhotos: galleryMeta,
    }),
  };
}

function quickSignature(obj: unknown): string {
  const s = JSON.stringify(obj);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `${s.length}:${(h >>> 0).toString(16)}`;
}

export async function ensureUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    const displayName = sanitizeShort(user.displayName || user.email?.split('@')[0] || 'Tổng phụ trách', 120);
    const photoUrl = user.photoURL ? sanitizeShort(user.photoURL, 500) : undefined;
    if (!snap.exists()) {
      const role =
        user.emailVerified && user.email === BOOTSTRAPPED_ADMIN_EMAIL ? 'ADMIN' : 'USER';
      const payload: Record<string, unknown> = {
        uid: user.uid,
        displayName,
        role,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoUrl) payload.photoUrl = photoUrl;
      await setDoc(ref, payload);
    } else {
      const updatePayload: Record<string, unknown> = {
        displayName,
        updatedAt: serverTimestamp(),
      };
      if (photoUrl) updatePayload.photoUrl = photoUrl;
      await setDoc(ref, updatePayload, { merge: true });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveWorkspaceToCloud(
  uid: string,
  state: AppState,
  currentYear: string,
  prevHashes: Record<string, string> = {},
  prevRevision = 0
): Promise<CloudSyncResult> {
  const workspacePath = `workspaces/${uid}`;
  try {
    const metaRef = doc(db, 'workspaces', uid);
    const metaSnap = await getDoc(metaRef);
    const nextRevision = Math.max(prevRevision, metaSnap.exists() ? Number(metaSnap.data().syncRevision || 0) : 0) + 1;

    const unionName = sanitizeShort(state.schoolInfo.unionName, 200);
    const schoolName = sanitizeShort(state.schoolInfo.schoolName, 200);
    const safeYear = sanitizeShort(currentYear, 32);

    if (!metaSnap.exists()) {
      await setDoc(metaRef, {
        ownerId: uid,
        schemaVersion: SCHEMA_VERSION,
        unionName,
        schoolName,
        currentYear: safeYear,
        syncRevision: nextRevision,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const updatedHashes: Record<string, string> = { ...prevHashes };
    const chunks = buildDomainChunks(state);
    let writeCount = 0;

    for (const [chunkKey, payload] of Object.entries(chunks) as [ChunkKey, Record<string, unknown>][]) {
      const sig = quickSignature(payload);
      if (prevHashes[`chunk:${chunkKey}`] === sig) continue;
      const chunkPath = `workspaces/${uid}/chunks/${chunkKey}`;
      try {
        await setDoc(doc(db, 'workspaces', uid, 'chunks', chunkKey), {
          ownerId: uid,
          chunkKey,
          payload,
          updatedAt: serverTimestamp(),
        });
        updatedHashes[`chunk:${chunkKey}`] = sig;
        writeCount += 1;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, chunkPath);
      }
    }

    // Sync compact identity & cover assets
    const activeCover = state.coverImages[0];
    const assetCandidates: Array<{ key: AssetKey; raw?: string; fileName?: string }> = [
      { key: 'tptAvatar', raw: state.schoolInfo.tptAvatarUrl, fileName: 'tpt_avatar' },
      { key: 'emblem', raw: state.schoolInfo.emblemUrl, fileName: 'huy_hieu_mang_non' },
      {
        key: 'coverActive',
        raw: activeCover?.url?.startsWith('data:') ? activeCover.url : undefined,
        fileName: activeCover?.fileName || 'cover_active',
      },
    ];

    for (const item of assetCandidates) {
      const assetPath = `workspaces/${uid}/assets/${item.key}`;
      if (!item.raw) {
        if (prevHashes[`asset:${item.key}`] && prevHashes[`asset:${item.key}`] !== 'NONE') {
          try {
            await deleteDoc(doc(db, 'workspaces', uid, 'assets', item.key));
            updatedHashes[`asset:${item.key}`] = 'NONE';
            writeCount += 1;
          } catch (err) {
            handleFirestoreError(err, OperationType.DELETE, assetPath);
          }
        }
        continue;
      }

      const rawSig = quickSignature(item.raw);
      if (prevHashes[`asset:${item.key}`] === rawSig) continue;

      const compressed = await compressDataUrlIfNeeded(item.raw);
      if (!compressed || compressed.length > MAX_ASSET_DATAURL_LEN) {
        continue;
      }

      try {
        await setDoc(doc(db, 'workspaces', uid, 'assets', item.key), {
          ownerId: uid,
          assetKey: item.key,
          dataUrl: compressed,
          fileName: sanitizeShort(item.fileName, 200),
          updatedAt: serverTimestamp(),
        });
        updatedHashes[`asset:${item.key}`] = rawSig;
        writeCount += 1;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, assetPath);
      }
    }

    if (metaSnap.exists() && writeCount > 0) {
      await setDoc(
        metaRef,
        {
          schemaVersion: SCHEMA_VERSION,
          unionName,
          schoolName,
          currentYear: safeYear,
          syncRevision: nextRevision,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }

    return {
      ok: true,
      revision: nextRevision,
      syncedAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      updatedHashes,
    };
  } catch (error) {
    return {
      ok: false,
      error: formatCloudError(error),
    };
  }
}

export async function loadWorkspaceFromCloud(uid: string): Promise<CloudLoadResult> {
  const workspacePath = `workspaces/${uid}`;
  try {
    const metaSnap = await getDoc(doc(db, 'workspaces', uid));
    if (!metaSnap.exists()) {
      return { ok: true, found: false };
    }

    const meta = metaSnap.data();
    const chunksQuery = query(
      collection(db, 'workspaces', uid, 'chunks'),
      where('ownerId', '==', uid),
      limit(20)
    );
    const assetsQuery = query(
      collection(db, 'workspaces', uid, 'assets'),
      where('ownerId', '==', uid),
      limit(10)
    );

    const [chunksSnap, assetsSnap] = await Promise.all([
      getDocs(chunksQuery).catch((err) => handleFirestoreError(err, OperationType.LIST, `${workspacePath}/chunks`)),
      getDocs(assetsQuery).catch((err) => handleFirestoreError(err, OperationType.LIST, `${workspacePath}/assets`)),
    ]);

    const merged: AppState = structuredClone(INITIAL_STATE);
    const hashes: Record<string, string> = {};

    chunksSnap.forEach((d) => {
      const data = d.data() as { chunkKey?: ChunkKey; payload?: Record<string, unknown> };
      const key = data.chunkKey || (d.id as ChunkKey);
      const payload = data.payload;
      if (!payload || typeof payload !== 'object') return;
      hashes[`chunk:${key}`] = quickSignature(payload);

      if (key === 'schoolInfo' && payload.schoolInfo) {
        merged.schoolInfo = { ...merged.schoolInfo, ...(payload.schoolInfo as Partial<SchoolInfo>) };
      } else if (key === 'organization') {
        Object.assign(merged, payload);
      } else if (key === 'planning') {
        Object.assign(merged, payload);
      } else if (key === 'competition') {
        Object.assign(merged, payload);
      } else if (key === 'movements') {
        Object.assign(merged, payload);
      } else if (key === 'records') {
        Object.assign(merged, payload);
      } else if (key === 'logs') {
        Object.assign(merged, payload);
      } else if (key === 'mediaMeta') {
        if (Array.isArray(payload.coverImages) && payload.coverImages.length > 0) {
          merged.coverImages = payload.coverImages as AppState['coverImages'];
        }
        if (Array.isArray(payload.galleryPhotos) && payload.galleryPhotos.length > 0) {
          merged.galleryPhotos = payload.galleryPhotos as AppState['galleryPhotos'];
        }
      }
    });

    assetsSnap.forEach((d) => {
      const data = d.data() as { assetKey?: AssetKey; dataUrl?: string };
      const key = data.assetKey || (d.id as AssetKey);
      const url = typeof data.dataUrl === 'string' ? data.dataUrl : '';
      if (!url) return;
      hashes[`asset:${key}`] = quickSignature(url);

      if (key === 'tptAvatar') {
        merged.schoolInfo = { ...merged.schoolInfo, tptAvatarUrl: url };
      } else if (key === 'emblem') {
        merged.schoolInfo = { ...merged.schoolInfo, emblemUrl: url };
      } else if (key === 'coverActive' && merged.coverImages.length > 0) {
        merged.coverImages = merged.coverImages.map((c, idx) =>
          idx === 0 && (c.url === '__ASSET_COVER_ACTIVE__' || !c.url) ? { ...c, url } : c
        );
      }
    });

    // Migrate legacy default school name and guarantee nhiDongClasses exists
    if (merged.schoolInfo.unionName === 'LIÊN ĐỘI TRƯỜNG THCS CHU VĂN AN') {
      merged.schoolInfo.unionName = INITIAL_STATE.schoolInfo.unionName;
    }
    if (merged.schoolInfo.schoolName === 'Trường THCS Chu Văn An') {
      merged.schoolInfo.schoolName = INITIAL_STATE.schoolInfo.schoolName;
    }
    if (!Array.isArray(merged.nhiDongClasses)) {
      merged.nhiDongClasses = structuredClone(INITIAL_STATE.nhiDongClasses);
    }
    if (!Array.isArray(merged.nhiDongStudents)) {
      merged.nhiDongStudents = structuredClone(INITIAL_STATE.nhiDongStudents);
    }

    return {
      ok: true,
      found: true,
      state: merged,
      currentYear: typeof meta.currentYear === 'string' ? meta.currentYear : undefined,
      revision: Number(meta.syncRevision || 0),
      updatedHashes: hashes,
    };
  } catch (error) {
    return {
      ok: false,
      found: false,
      error: formatCloudError(error),
    };
  }
}
