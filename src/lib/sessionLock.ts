import { db } from '@/lib/firebase-admin';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';

type GlobalSessionDoc = {
  sessionId: string;
  expiresAt: Timestamp;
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
        expiresAt: Timestamp.fromMillis(nowMs + ttlMs),
      });
      return true;
    }

    const data = snap.data() as GlobalSessionDoc;
    const expired = nowMs >= (data.expiresAt?.toMillis() ?? 0);

    if (expired) {
      tx.set(ref, {
        sessionId,
        expiresAt: Timestamp.fromMillis(nowMs + ttlMs),
      });
      return true;
    }

    return false;
  });
}

export async function isActiveGlobalSession(sessionId: string): Promise<boolean> {
  const ref = db.doc(LOCK_DOC_PATH);
  const snap = await ref.get();
  if (!snap.exists) return false;
  const data = snap.data() as GlobalSessionDoc;
  if (data.sessionId !== sessionId) return false;
  return getNowMs() < (data.expiresAt?.toMillis() ?? 0);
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


