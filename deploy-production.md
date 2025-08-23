# Production Deployment Guide 🚀

## Pre-Deployment Security Audit ✅

### 1. Environment Variables Check
Ensure these are set in your production environment (NOT in `.env.local`):

```bash
# Required for production
ADMIN_PASSWORD=your-strong-admin-password
SESSION_SECRET=your-cryptographically-secure-session-secret
FIREBASE_SERVICE_ACCOUNT_KEY={"type":"service_account",...}

# Firebase Client Config (these are public)
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-app-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-bucket
NEXT_PUBLIC_FIREBASE_API_KEY=your-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-domain
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
```

### 2. Security Validation
- [ ] Admin password is at least 12 characters with mixed case, numbers, and symbols
- [ ] Session secret is at least 32 characters, randomly generated
- [ ] Firebase service account has minimal required permissions
- [ ] No sensitive variables are prefixed with `NEXT_PUBLIC_`

### 3. Code Security Review
- [ ] All admin actions require session validation
- [ ] Input validation with Zod schemas
- [ ] No client-side admin state persistence
- [ ] Session automatically expires on refresh/navigation
- [ ] Cache headers prevent session data caching

## Deployment Steps

### Step 1: Local Production Build Test
```bash
# Clean install
rm -rf node_modules package-lock.json
npm install

# Build for production
npm run build

# Test production build locally
npm run start
```

### Step 2: Environment Setup
1. **Vercel Dashboard:**
   - Go to your project settings
   - Add all environment variables
   - Ensure `ADMIN_PASSWORD` is set (not `NEXT_PUBLIC_ADMIN_PASSWORD`)

2. **Firebase Console:**
   - Verify security rules are properly configured
   - Check service account permissions
   - Ensure storage bucket is accessible

### Step 3: Deploy
```bash
# Push to main branch (triggers auto-deploy on Vercel)
git add .
git commit -m "Production ready: Security audit complete"
git push origin main
```

### Step 4: Post-Deployment Verification
- [ ] Admin login works with production password
- [ ] Session expires on refresh/new tab
- [ ] All CRUD operations work correctly
- [ ] Images upload and delete properly
- [ ] No console errors in production

## Security Features Implemented

✅ **Session Management**
- Iron Session with secure cookies
- Automatic logout on refresh/navigation
- Periodic session validation (30s)
- Cache prevention headers

✅ **Authentication**
- Server-side password verification
- No client-side admin state
- Secure session cookies

✅ **Input Validation**
- Zod schema validation
- Server-side data sanitization
- Rating bounds enforcement (0-10)

✅ **API Security**
- All admin actions require valid session
- Server actions only (no client API routes)
- Proper error handling without info leakage

## Monitoring & Maintenance

### Regular Security Checks
- [ ] Monitor Firebase usage and costs
- [ ] Review admin access logs
- [ ] Update dependencies monthly
- [ ] Rotate admin password quarterly

### Emergency Procedures
If security breach detected:
1. Immediately change `ADMIN_PASSWORD`
2. Clear all active sessions
3. Review Firebase access logs
4. Update `SESSION_SECRET`

## Production URLs
- **App**: [Your production URL]
- **Firebase Console**: [Firebase project URL]
- **Vercel Dashboard**: [Vercel project URL]

---

**Your app is now production-ready with enterprise-grade security! 🎉**
