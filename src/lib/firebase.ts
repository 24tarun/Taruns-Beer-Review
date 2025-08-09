
import { initializeApp, getApps } from 'firebase/app';
import { getStorage } from 'firebase/storage';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  "projectId": "hopsage",
  "appId": "1:949418047971:web:8b4c1f6778a4d5839108d6",
  "storageBucket": "hopsage.appspot.com",
  "apiKey": "AIzaSyAjOd5Bq8JquXr4zSPu_nwrslqefHhOb9E",
  "authDomain": "hopsage.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "949418047971"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApps()[0];
export const storage = getStorage(app);
export const db = getFirestore(app);
