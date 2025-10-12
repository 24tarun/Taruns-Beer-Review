import { NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { cookies } from 'next/headers';
import { sessionOptions, SessionData } from '@/lib/session';
import { isActiveGlobalSession } from '@/lib/sessionLock';
import { db } from '@/lib/firebase-admin';

const LOCK_DOC_PATH = 'app/globalSessionLock';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const session = await getIronSession<SessionData>(cookieStore, sessionOptions);

    const isAdmin = session.isAdmin && session.sessionId && await isActiveGlobalSession(session.sessionId);

    let expiresAt = null;
    if (isAdmin) {
      const lockDoc = await db.doc(LOCK_DOC_PATH).get();
      if (lockDoc.exists) {
        expiresAt = lockDoc.data()?.expiresAt.toMillis() || null;
      }
    }

    if (!isAdmin && session.isAdmin) {
      // If the lock says they aren't admin but the cookie says they are, destroy the cookie session.
      session.destroy();
    }

    return NextResponse.json({
      isAdmin: !!isAdmin,
      expiresAt,
      serverTime: Date.now(),
    });
  } catch (error) {
    console.error('Error in /api/check-session:', error);
    return NextResponse.json({ isAdmin: false, expiresAt: null, serverTime: Date.now() }, { status: 500 });
  }
}
