import { db } from '@/lib/firebase-admin';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';

type GlobalSessionDoc = {
  sessionId: string;
  lastHeartbeat: Timestamp;
};

const LOCK_DOC_PATH = 'app/globalSessionLock';

function getNowMs(): number {
  return Date.now();
}

export async function acquireGlobalSession(sessionId: string, ttlMs: number): Promise<boolean> {
  const ref = db.doc(LOCK_DOC_PATH);
  return await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const nowMs = getNowMs();

    if (!snap.exists) {
      tx.set(ref, {
        sessionId,
        lastHeartbeat: FieldValue.serverTimestamp(),
      } as Partial<GlobalSessionDoc>);
      return true;
    }

    const data = snap.data() as GlobalSessionDoc;
    const last = data.lastHeartbeat?.toMillis?.() ?? 0;
    const expired = nowMs - last >= ttlMs;

    if (expired) {
      tx.set(ref, {
        sessionId,
        lastHeartbeat: FieldValue.serverTimestamp(),
      } as Partial<GlobalSessionDoc>);
      return true;
    }

    if (data.sessionId === sessionId) {
      tx.update(ref, { lastHeartbeat: FieldValue.serverTimestamp() });
      return true;
    }

    return false;
  });
}

export async function isActiveGlobalSession(sessionId: string, ttlMs: number): Promise<boolean> {
  const ref = db.doc(LOCK_DOC_PATH);
  const snap = await ref.get();
  if (!snap.exists) return false;
  const data = snap.data() as GlobalSessionDoc;
  if (data.sessionId !== sessionId) return false;
  const last = data.lastHeartbeat?.toMillis?.() ?? 0;
  return getNowMs() - last <= ttlMs;
}

export async function heartbeatGlobalSession(sessionId: string): Promise<void> {
  const ref = db.doc(LOCK_DOC_PATH);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return;
    const data = snap.data() as GlobalSessionDoc;
    if (data.sessionId === sessionId) {
      tx.update(ref, { lastHeartbeat: FieldValue.serverTimestamp() });
    }
  });
}

export async function releaseGlobalSession(sessionId: string): Promise<void> {
  const ref = db.doc(LOCK_DOC_PATH);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return;
    const data = snap.data() as GlobalSessionDoc;
    if (data.sessionId === sessionId) {
      tx.delete(ref);
    }
  });
}

export async function forceClearGlobalSession(): Promise<void> {
  await db.doc(LOCK_DOC_PATH).delete().catch(() => {});
}


