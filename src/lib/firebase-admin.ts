
import admin from 'firebase-admin';
import { credential } from 'firebase-admin';

if (!admin.apps.length) {
  try {
    const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY
      ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY)
      : undefined;

    const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
    if (!storageBucket) {
      throw new Error('NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET environment variable is not set');
    }

    admin.initializeApp({
      credential: serviceAccount ? admin.credential.cert(serviceAccount) : credential.applicationDefault(),
      storageBucket,
    });

    if (process.env.NODE_ENV !== 'production') {
      console.log('Firebase Admin initialized successfully');
    }
  } catch (error) {
    console.error('Failed to initialize Firebase Admin:', error);
    throw new Error(`Firebase Admin initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export const db = admin.firestore();
export const storage = admin.storage();
