import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, SessionData } from '@/lib/session';
import { cookies } from 'next/headers';
import { releaseGlobalSession } from '@/lib/sessionLock';

export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const session = await getIronSession<SessionData>(cookieStore, sessionOptions);
    
    // Release global session lock if this was the active session
    if (session && session.sessionId) {
      try { await releaseGlobalSession(session.sessionId); } catch {}
    }
    
    // Destroy the session completely
    if (session) {
      session.isAdmin = false;
      session.createdAt = undefined;
      session.lastActivity = undefined;
      session.sessionId = undefined;
      session.destroy();
    }
    
    const response = NextResponse.json({
      success: true,
      message: 'Session cleared successfully'
    });
    
    // Clear the session cookie
    response.cookies.delete('beer-review-session');
    
    // Prevent caching
    response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');
    
    return response;
  } catch (error) {
    console.error('Error clearing session:', error);
    const response = NextResponse.json({
      success: false,
      error: 'Failed to clear session'
    });
    
    // Prevent caching
    response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');
    
    return response;
  }
}
