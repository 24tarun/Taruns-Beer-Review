import { NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { cookies } from 'next/headers';
import { sessionOptions, SessionData } from '@/lib/session';
import { releaseGlobalSession } from '@/lib/sessionLock';

export async function POST() {
  try {
    const cookieStore = await cookies();
    const session = await getIronSession<SessionData>(cookieStore, sessionOptions);

    // Release global session lock if this was the active session
    if (session.sessionId) {
      try {
        await releaseGlobalSession(session.sessionId);
      } catch (error) {
        console.error('Error releasing global session:', error);
      }
    }

    // Destroy the session
    session.isAdmin = false;
    session.sessionId = undefined;
    session.destroy();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error in logout API:', error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
