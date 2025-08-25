
import { SessionOptions } from 'iron-session';

export interface SessionData {
  isAdmin: boolean;
  createdAt?: number;
  lastActivity?: number;
  sessionId?: string; // Unique session identifier
}

// Global session registry to ensure only ONE active session
class GlobalSessionRegistry {
  private static instance: GlobalSessionRegistry;
  private activeSessionId: string | null = null;
  private sessionStartTime: number | null = null;

  private constructor() {}

  static getInstance(): GlobalSessionRegistry {
    if (!GlobalSessionRegistry.instance) {
      GlobalSessionRegistry.instance = new GlobalSessionRegistry();
    }
    return GlobalSessionRegistry.instance;
  }

  // Try to acquire the global session lock
  tryAcquireSession(sessionId: string): boolean {
    const now = Date.now();
    
    // If no active session, acquire it
    if (!this.activeSessionId) {
      this.activeSessionId = sessionId;
      this.sessionStartTime = now;
      console.log(`Global session acquired by: ${sessionId}`);
      return true;
    }

    // If this session is already active, allow it
    if (this.activeSessionId === sessionId) {
      this.sessionStartTime = now; // Update activity time
      return true;
    }

    // Another session is active, deny access
    console.log(`Session denied for ${sessionId}, active session: ${this.activeSessionId}`);
    return false;
  }

  // Release the global session lock
  releaseSession(sessionId: string): boolean {
    if (this.activeSessionId === sessionId) {
      this.activeSessionId = null;
      this.sessionStartTime = null;
      console.log(`Global session released by: ${sessionId}`);
      return true;
    }
    return false;
  }

  // Check if a session is the active one
  isActiveSession(sessionId: string): boolean {
    return this.activeSessionId === sessionId;
  }

  // Get current active session info
  getActiveSessionInfo(): { sessionId: string | null; startTime: number | null } {
    return {
      sessionId: this.activeSessionId,
      startTime: this.sessionStartTime
    };
  }

  // Force clear all sessions (emergency)
  forceClearAllSessions(): void {
    this.activeSessionId = null;
    this.sessionStartTime = null;
    console.log('All global sessions force cleared');
  }
}

export const globalSessionRegistry = GlobalSessionRegistry.getInstance();

export const sessionOptions: SessionOptions = {
  password: process.env.SESSION_SECRET as string,
  cookieName: 'beer-review-session',
  cookieOptions: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    // No maxAge => session cookie (clears on browser close)
  },
  ttl: 10 * 60, // 10 minutes (600 seconds)
};
