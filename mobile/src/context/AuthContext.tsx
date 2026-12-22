import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth, db } from '../config/firebase';
import { DEFAULT_BACKEND_URL, TRIAL_DURATION_MS } from '../config/constants';
import { UserProfile } from '../types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isExpired: boolean;
  daysRemaining: number;
  backendUrl: string;
  setBackendUrl: (url: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  updateCustomName: (name: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const BACKEND_URL_KEY = '@storm_music_backend_url';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [backendUrl, setBackendUrlState] = useState(DEFAULT_BACKEND_URL);

  useEffect(() => {
    AsyncStorage.getItem(BACKEND_URL_KEY).then((saved) => {
      if (saved) setBackendUrlState(saved);
    });
  }, []);

  const setBackendUrl = async (url: string) => {
    const clean = url.trim().replace(/\/+$/, '');
    setBackendUrlState(clean || DEFAULT_BACKEND_URL);
    await AsyncStorage.setItem(BACKEND_URL_KEY, clean || DEFAULT_BACKEND_URL);
  };

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      if (!firebaseUser) {
        setProfile(null);
        setLoading(false);
        return;
      }

      const userRef = doc(db, 'users', firebaseUser.uid);
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const now = Date.now();
          const newProfile: UserProfile = {
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            displayName: firebaseUser.displayName || 'Storm Listener',
            createdAt: now,
            expiresAt: now + TRIAL_DURATION_MS,
            isBlocked: false,
            lastActiveAt: now,
          };
          await setDoc(userRef, newProfile);
        }
      } catch (e) {
        console.warn('Profile bootstrap warning:', e);
      }

      unsubProfile = onSnapshot(
        userRef,
        (docSnap) => {
          if (docSnap.exists()) {
            setProfile(docSnap.data() as UserProfile);
          }
          setLoading(false);
        },
        (err) => {
          console.warn('Profile snapshot error:', err);
          setLoading(false);
        }
      );
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  const login = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const register = async (email: string, password: string, displayName: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const now = Date.now();
    const newProfile: UserProfile = {
      uid: cred.user.uid,
      email: cred.user.email || email.trim(),
      displayName: displayName.trim() || 'Storm Listener',
      createdAt: now,
      expiresAt: now + TRIAL_DURATION_MS,
      isBlocked: false,
      lastActiveAt: now,
    };
    await setDoc(doc(db, 'users', cred.user.uid), newProfile);
  };

  const updateCustomName = async (name: string) => {
    if (!user) return;
    const clean = name.trim();
    if (!clean) return;
    await updateDoc(doc(db, 'users', user.uid), { displayName: clean });
  };

  const logout = async () => {
    await signOut(auth);
  };

  const now = Date.now();
  const isExpired = profile
    ? Boolean(profile.isBlocked) || now > profile.expiresAt
    : false;
  const daysRemaining = profile
    ? Math.max(0, Math.ceil((profile.expiresAt - now) / (1000 * 60 * 60 * 24)))
    : 30;

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isExpired,
        daysRemaining,
        backendUrl,
        setBackendUrl,
        login,
        register,
        updateCustomName,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
