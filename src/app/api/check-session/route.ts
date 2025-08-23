import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, SessionData } from '@/lib/session';
import { cookies } from 'next/headers';

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const session = await getIronSession<SessionData>(cookieStore, sessionOptions);
    
    // Only return true if session exists, isAdmin is explicitly true, and session is valid
    // This prevents any undefined, falsy, or stale session values from being treated as admin
    const isAdmin = session && 
                   session.isAdmin === true && 
                   typeof session.isAdmin === 'boolean';
    
    // If session exists but isAdmin is not explicitly true, clear it
    if (session && session.isAdmin !== true) {
      session.destroy();
    }
    
    return NextResponse.json({
      isAdmin: isAdmin,
      authenticated: isAdmin
    });
  } catch (error) {
    console.error('Error checking session:', error);
    return NextResponse.json({
      isAdmin: false,
      authenticated: false
    });
  }
}
