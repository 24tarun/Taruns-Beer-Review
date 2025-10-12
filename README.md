# Tarun's Beer Review

## ✨ Features

- **Simple Beer Management**: Add, edit, and delete beer reviews
- **Image Upload**: Upload photos of beers (file upload)
- **Search & Filter**: Find beers by name, brewery, or style
- **Admin Mode**: Secure admin interface for managing reviews
- **Responsive Design**: Works perfectly on all devices
- **Real-time Updates**: Live data synchronization with Firebase

## 🚀 Quick Start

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


**Built with ❤️ and 🍺 by Tarun**
