# 🔒 Security Implementation

## Global Session Lock System

This application implements **enterprise-grade security** with a **GLOBAL SESSION LOCK** that ensures **ONLY ONE ACTIVE SESSION** exists across all browsers, tabs, and devices.

### Global Session Registry
- **Single Active Session**: Only ONE admin session can be active globally
- **Session Conflict Prevention**: New login attempts are blocked if another session exists
- **Automatic Session Termination**: Inactive sessions are automatically terminated
- **Cross-Device Protection**: Sessions from different devices/browsers are blocked

### Session Timeout: 10 Minutes
- **Maximum session duration**: 10 minutes (600 seconds)
- **Automatic logout**: After 10 minutes of inactivity
- **Tab close logout**: Immediate logout when tab is closed or switched
- **Page refresh logout**: Session destroyed on any page navigation

### Session Validation
- **Server-side validation**: Every 30 seconds
- **Global session check**: Verifies session is the active global session
- **Activity monitoring**: Tracks mouse, keyboard, touch, and scroll events
- **Visibility detection**: Logs out when tab becomes hidden
- **Focus detection**: Re-validates session when returning to tab

### Security Features

#### 1. Global Session Registry
```typescript
// Global session lock system
class GlobalSessionRegistry {
  private activeSessionId: string | null = null;
  
  tryAcquireSession(sessionId: string): boolean {
    // Only allow ONE active session globally
    if (!this.activeSessionId) {
      this.activeSessionId = sessionId;
      return true;
    }
    return this.activeSessionId === sessionId;
  }
}
```

#### 2. Iron Session with Secure Cookies
```typescript
// Session configuration
maxAge: 10 * 60, // 10 minutes
ttl: 10 * 60,    // 10 minutes
httpOnly: true, // Prevents XSS
secure: true,   // HTTPS only in production
sameSite: 'lax' // CSRF protection
```

#### 3. Automatic Logout Triggers
- **Tab switch**: Immediate logout
- **Tab close**: Immediate logout  
- **Page refresh**: Immediate logout
- **10 minutes inactivity**: Automatic logout + page refresh
- **Browser back/forward**: Session destroyed
- **Session conflict**: Automatic termination

#### 4. Session Validation
- **Every 30 seconds**: Server-side session check
- **Global session verification**: Ensures session is the active one
- **On tab focus**: Re-validate session
- **On visibility change**: Check session status
- **Before any admin action**: Verify session

#### 5. Visual Security Indicators
- **Countdown timer**: Shows remaining session time
- **Warning notifications**: 30 seconds before expiry
- **Session status**: Clear visual feedback
- **Conflict messages**: Shows when another session is active

### Emergency Security Measures

#### Clear All Sessions
```bash
# Emergency endpoint to clear all sessions
POST /api/clear-session

# Emergency endpoint to force clear ALL global sessions
POST /api/emergency-clear-all
```

#### Force Logout
- **Server-side**: Session destruction
- **Client-side**: State reset
- **Cookie cleanup**: Complete removal
- **Global registry**: Clear all session locks

### Security Checklist

✅ **Global Session Management**
- [x] Only ONE active session globally
- [x] Session conflict prevention
- [x] Cross-device session blocking
- [x] Automatic session termination
- [x] Global session registry

✅ **Session Management**
- [x] 2-minute maximum session duration
- [x] Automatic logout on inactivity
- [x] Tab close detection
- [x] Page refresh logout
- [x] 30-second validation intervals

✅ **Authentication**
- [x] Server-side password verification
- [x] No client-side admin state persistence
- [x] Secure session cookies
- [x] CSRF protection
- [x] Global session lock

✅ **Activity Monitoring**
- [x] Mouse activity tracking
- [x] Keyboard activity tracking
- [x] Touch activity tracking
- [x] Scroll activity tracking
- [x] Tab visibility monitoring

✅ **Visual Security**
- [x] Session countdown timer
- [x] Expiry warnings
- [x] Clear logout indicators
- [x] Security status display
- [x] Session conflict messages

### Security Best Practices

1. **Never share admin credentials**
2. **Use strong admin password**
3. **Logout manually when done**
4. **Don't leave admin session open**
5. **Clear browser cache regularly**
6. **Only use ONE browser/tab for admin access**

### Emergency Procedures

If security breach detected:
1. **Immediately change `ADMIN_PASSWORD`**
2. **Call emergency clear all sessions API**
3. **Review access logs**
4. **Update `SESSION_SECRET`**
5. **Force logout all users**

### Monitoring

- **Session creation logs**
- **Session destruction logs**
- **Failed login attempts**
- **Inactivity timeouts**
- **Tab close events**
- **Session conflicts**
- **Global session registry state**

### Session Conflict Scenarios

1. **Multiple browsers**: Only the first browser gets admin access
2. **Multiple tabs**: Only the first tab gets admin access
3. **Multiple devices**: Only the first device gets admin access
4. **Session timeout**: After 10 minutes, any new login can acquire the session
5. **Manual logout**: Releases the global session lock for new logins

---

**⚠️ CRITICAL: This system ensures ONLY ONE admin session exists globally. Multiple login attempts will be blocked until the current session expires or is manually logged out.**
