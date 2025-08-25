import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, SessionData } from '@/lib/session';
import { cookies } from 'next/headers';
import { isActiveGlobalSession, heartbeatGlobalSession } from '@/lib/sessionLock';

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const session = await getIronSession<SessionData>(cookieStore, sessionOptions);
    
    // Debug logging (disabled in production)
    if (process.env.NODE_ENV !== 'production') {
      console.log('Session check - Raw session:', {
        exists: !!session,
        isAdmin: session?.isAdmin,
        sessionId: session?.sessionId,
        createdAt: session?.createdAt,
        lastActivity: session?.lastActivity,
        timestamp: new Date().toISOString()
      });
    }
    
    const now = Date.now();
    const sessionTimeout = 10 * 60 * 1000; // 10 minutes timeout (600 seconds)
    
    const activeGlobal = session?.sessionId ? await isActiveGlobalSession(session.sessionId, sessionTimeout) : false;

    const isValidSession = session && 
                          session.isAdmin === true && 
                          typeof session.isAdmin === 'boolean' &&
                          session.createdAt &&
                          session.lastActivity &&
                          session.sessionId &&
                          (now - session.lastActivity) < sessionTimeout &&
                          activeGlobal;
    
    if (process.env.NODE_ENV !== 'production') {
      console.log('Session validation result:', {
        isValidSession,
        sessionId: session?.sessionId,
        isActiveGlobalSession: activeGlobal,
        timeSinceLastActivity: session?.lastActivity ? now - session.lastActivity : 'N/A',
        sessionTimeout
      });
    }
    
    // If session is invalid or expired, destroy it
    if (session && !isValidSession) {
      try {
        session.destroy();
        if (process.env.NODE_ENV !== 'production') console.log('Session destroyed due to invalidation');
      } catch (destroyError) {
        console.error('Error destroying session:', destroyError);
      }
    }
    
    // Update last activity and global heartbeat if session is valid
    if (isValidSession && session && session.sessionId) {
      try {
        session.lastActivity = now;
        await Promise.all([
          session.save(),
          heartbeatGlobalSession(session.sessionId)
        ]);
        if (process.env.NODE_ENV !== 'production') console.log('Session activity updated');
      } catch (saveError) {
        console.error('Error updating session activity:', saveError);
        try {
          session.destroy();
          if (process.env.NODE_ENV !== 'production') console.log('Corrupted session destroyed');
        } catch (destroyError) {
          console.error('Error destroying corrupted session:', destroyError);
        }
        return NextResponse.json({
          isAdmin: false,
          authenticated: false
        });
      }
    }
    
    const response = NextResponse.json({
      isAdmin: isValidSession,
      authenticated: isValidSession,
      expiresAt: isValidSession && session?.lastActivity ? session.lastActivity + sessionTimeout : null,
      serverTime: Date.now()
    });
    
    response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');
    
    return response;
  } catch (error) {
    console.error('Error checking session:', error);
    const response = NextResponse.json({
      isAdmin: false,
      authenticated: false
    });
    
    response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');
    
    return response;
  }
}
