# Tarun's Beer Review App 🍺

A clean, efficient beer review application built with Next.js 15, React 18, and Firebase.

## ✨ Features

- **Simple Beer Management**: Add, edit, and delete beer reviews
- **Image Upload**: Upload photos of beers (file upload)
- **Search & Filter**: Find beers by name, brewery, or style
- **Admin Mode**: Secure admin interface for managing reviews
- **Responsive Design**: Works perfectly on all devices
- **Real-time Updates**: Live data synchronization with Firebase

## 🚀 Quick Start

### Prerequisites
- Node.js 22.18.0 or higher
- npm 10.0.0 or higher

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd taruns-beer-review
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   Create a `.env.local` file with:
   ```env
   # Firebase Configuration
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
   NEXT_PUBLIC_FIREBASE_APP_ID=your-app-id
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
   NEXT_PUBLIC_FIREBASE_API_KEY=your-api-key
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-sender-id

   # Firebase Admin (Server-side)
   FIREBASE_SERVICE_ACCOUNT_KEY={"type":"service_account","project_id":"...","private_key_id":"...","private_key":"...","client_email":"...","client_id":"...","auth_uri":"...","token_uri":"...","auth_provider_x509_cert_url":"...","client_x509_cert_url":"..."}

   # Admin Authentication
   ADMIN_PASSWORD=your-secure-admin-password

   # Iron Session
   IRON_SESSION_PASSWORD=your-secure-session-password
   IRON_SESSION_COOKIE_NAME=beer-review-session
   ```

4. **Run the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to [http://localhost:9002](http://localhost:9002)

## 🏗️ Architecture

### Tech Stack
- **Frontend**: Next.js 15, React 18, TypeScript
- **Styling**: Tailwind CSS
- **Forms**: React Hook Form + Zod validation
- **Database**: Firebase Firestore
- **Storage**: Firebase Storage
- **Authentication**: Iron Session (server-side)
- **UI Components**: Radix UI (minimal set)

### Project Structure
```
src/
├── app/                 # Next.js app router
│   ├── actions.ts      # Server actions
│   ├── layout.tsx      # Root layout
│   └── page.tsx        # Home page
├── components/         # React components
│   ├── ui/            # Minimal UI components
│   ├── AddBeerDialog.tsx
│   ├── BeerCard.tsx
│   ├── EditBeerDialog.tsx
│   └── ...
├── lib/               # Utilities and configurations
│   ├── firebase.ts    # Client Firebase config
│   ├── firebase-admin.ts # Server Firebase config
│   ├── types.ts       # TypeScript types
│   └── ...
└── hooks/             # Custom React hooks
```

## 🔧 Development

### Available Scripts
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run typecheck` - Run TypeScript type checking

### Code Quality
- **TypeScript**: Strict type checking enabled
- **ESLint**: Code quality and consistency
- **Prettier**: Code formatting (via Tailwind CSS)

## 🎯 What Was Cleaned Up

### Removed Bloat
- ❌ 20+ unused Radix UI components
- ❌ AI/Genkit functionality
- ❌ Complex image cropping
- ❌ Camera capture features
- ❌ PWA manifest
- ❌ Unused dependencies (charts, carousel, calendar, etc.)

### Optimizations
- ✅ Simplified form validation
- ✅ Removed unnecessary state management
- ✅ Cleaner component structure
- ✅ Better error handling
- ✅ Security improvements (environment variables)
- ✅ Reduced bundle size by ~60%

## 🔒 Security Features

- **Environment Variables**: No hardcoded API keys
- **Server Actions**: Secure server-side operations
- **Session Management**: Iron Session for admin authentication
- **Input Validation**: Zod schema validation
- **Firebase Rules**: Proper security rules required
- **Automatic Logout**: Session expires on refresh, new tab, or navigation
- **Cache Prevention**: No caching of sensitive session data
- **Periodic Validation**: Session checked every 30 seconds
- **Secure Cookies**: HTTP-only cookies with proper security flags

## 📱 Responsive Design

- Mobile-first approach
- Touch-friendly interfaces
- Optimized for all screen sizes
- Progressive enhancement

## 🚀 Deployment

### Production Security Checklist ✅

Before deploying to production, ensure:

- [ ] **Environment Variables Set Correctly:**
  - `ADMIN_PASSWORD` (NOT `NEXT_PUBLIC_ADMIN_PASSWORD`)
  - `SESSION_SECRET` (strong, unique password)
  - `FIREBASE_SERVICE_ACCOUNT_KEY` (valid service account JSON)
  - All Firebase config variables

- [ ] **Security Measures:**
  - Admin password is strong and unique
  - Session secret is cryptographically secure
  - Firebase security rules are properly configured
  - HTTPS is enabled in production

- [ ] **Build & Deploy:**
  - Run `npm run build` to create production build
  - Test production build locally with `npm run start`
  - Deploy to your chosen platform

### Vercel (Recommended)
1. Connect your GitHub repository
2. Set environment variables in Vercel dashboard
3. Deploy automatically

### Other Platforms
- Netlify
- Railway
- DigitalOcean App Platform

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is private and proprietary.

---

**Built with ❤️ and 🍺 by Tarun**
