import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, SessionData, globalSessionRegistry } from '@/lib/session';
import { cookies } from 'next/headers';

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const session = await getIronSession<SessionData>(cookieStore, sessionOptions);
    
    // Debug logging
    console.log('Session check - Raw session:', {
      exists: !!session,
      isAdmin: session?.isAdmin,
      sessionId: session?.sessionId,
      createdAt: session?.createdAt,
      lastActivity: session?.lastActivity,
      timestamp: new Date().toISOString()
    });
    
    // Strict validation: session must exist, be admin, and have valid timestamps
    const now = Date.now();
    const sessionTimeout = 2 * 60 * 1000; // 2 minutes timeout (120 seconds)
    
    // Check if session is valid and is the active global session
    const isValidSession = session && 
                          session.isAdmin === true && 
                          typeof session.isAdmin === 'boolean' &&
                          session.createdAt &&
                          session.lastActivity &&
                          session.sessionId &&
                          (now - session.lastActivity) < sessionTimeout &&
                          globalSessionRegistry.isActiveSession(session.sessionId);
    
    console.log('Session validation result:', {
      isValidSession,
      sessionId: session?.sessionId,
      isActiveGlobalSession: session?.sessionId ? globalSessionRegistry.isActiveSession(session.sessionId) : false,
      timeSinceLastActivity: session?.lastActivity ? now - session.lastActivity : 'N/A',
      sessionTimeout
    });
    
    // If session is invalid or expired, destroy it
    if (session && !isValidSession) {
      try {
        // Release global session lock if this was the active session
        if (session.sessionId) {
          globalSessionRegistry.releaseSession(session.sessionId);
        }
        session.destroy();
        console.log('Session destroyed due to invalidation');
      } catch (destroyError) {
        console.error('Error destroying session:', destroyError);
      }
    }
    
    // Update last activity if session is valid
    if (isValidSession && session) {
      try {
        session.lastActivity = now;
        await session.save();
        console.log('Session activity updated');
      } catch (saveError) {
        console.error('Error updating session activity:', saveError);
        // If we can't save, the session might be corrupted, so destroy it
        try {
          if (session.sessionId) {
            globalSessionRegistry.releaseSession(session.sessionId);
          }
          session.destroy();
          console.log('Corrupted session destroyed');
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
      authenticated: isValidSession
    });
    
    // Prevent caching of session status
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
    
    // Prevent caching of error responses
    response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');
    
    return response;
  }
}
