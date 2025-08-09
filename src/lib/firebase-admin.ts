
import admin from 'firebase-admin';
import { credential } from 'firebase-admin';

if (!admin.apps.length) {
    const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY
        ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY)
        : undefined;

    admin.initializeApp({
        credential: serviceAccount ? admin.credential.cert(serviceAccount) : credential.applicationDefault(),
        storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    });
}


export const db = admin.firestore();
export const storage = admin.storage();
