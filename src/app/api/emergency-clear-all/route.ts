import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, SessionData } from '@/lib/session';
import { cookies } from 'next/headers';
import { forceClearGlobalSession } from '@/lib/sessionLock';

export async function POST(request: NextRequest) {
  try {
    // Require secret header to authorize emergency action
    const providedSecret = request.headers.get('x-admin-secret');
    const expectedSecret = process.env.EMERGENCY_ADMIN_TOKEN;
    if (!expectedSecret || !providedSecret || providedSecret !== expectedSecret) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    // Force clear all global sessions (delete lock doc)
    await forceClearGlobalSession();
    
    const cookieStore = await cookies();
    const session = await getIronSession<SessionData>(cookieStore, sessionOptions);
    
    // Destroy the current session completely
    if (session) {
      session.isAdmin = false;
      session.createdAt = undefined;
      session.lastActivity = undefined;
      session.sessionId = undefined;
      session.destroy();
    }
    
    const response = NextResponse.json({
      success: true,
      message: 'All sessions force cleared successfully'
    });
    
    // Clear the session cookie
    response.cookies.delete('beer-review-session');
    
    // Prevent caching
    response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');
    
    console.log('EMERGENCY: All sessions force cleared');
    
    return response;
  } catch (error) {
    console.error('Error in emergency clear all sessions:', error);
    const response = NextResponse.json({
      success: false,
      error: 'Failed to clear all sessions'
    });
    
    // Prevent caching
    response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');
    
    return response;
  }
}
