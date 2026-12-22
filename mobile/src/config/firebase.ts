import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

export const firebaseConfig = {
  apiKey: 'AIzaSyALTpZDpUCzoJush4Vnl7dTkYT78U7Psko',
  authDomain: 'arnob-music.firebaseapp.com',
  projectId: 'arnob-music',
  storageBucket: 'arnob-music.firebasestorage.app',
  messagingSenderId: '770902876595',
  appId: '1:770902876595:web:df44fd9e0bfd3864496bc6',
  measurementId: 'G-ZNTQ5XZ6L2',
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export default app;
