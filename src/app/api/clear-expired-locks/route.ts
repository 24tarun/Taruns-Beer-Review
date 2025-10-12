import { NextResponse } from 'next/server';
import { db } from '@/lib/firebase-admin';

const LOCK_DOC_PATH = 'app/globalSessionLock';

export async function POST() {
  try {
    const ref = db.doc(LOCK_DOC_PATH);
    const snap = await ref.get();

    if (!snap.exists) {
      return NextResponse.json({ 
        success: true, 
        message: 'No lock exists',
        cleared: false 
      });
    }

    const data = snap.data();
    const expiresAt = data?.expiresAt?.toMillis() ?? 0;
    const now = Date.now();

    if (now >= expiresAt) {
      // Lock is expired, delete it
      await ref.delete();
      return NextResponse.json({ 
        success: true, 
        message: 'Expired lock cleared',
        cleared: true,
        wasExpiredBy: Math.floor((now - expiresAt) / 1000) + ' seconds'
      });
    } else {
      // Lock is still active
      const remainingSeconds = Math.floor((expiresAt - now) / 1000);
      return NextResponse.json({ 
        success: true, 
        message: 'Lock is still active',
        cleared: false,
        remainingSeconds
      });
    }
  } catch (error) {
    console.error('Error clearing expired locks:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Failed to clear expired locks' 
    }, { status: 500 });
  }
}

export async function GET() {
  // Allow GET for easier testing
  return POST();
}
