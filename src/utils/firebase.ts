import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getFirestore,
  setDoc,
} from 'firebase/firestore';
import type { FinanceData, UserAccount } from '../types';
import { normalizeFinanceData } from './storage';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const firebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId,
);

const app = firebaseConfigured
  ? getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;

export const firebaseAuth = app ? getAuth(app) : null;
const firestore = app ? getFirestore(app) : null;

function requireFirestore() {
  if (!firestore) throw new Error('Firebase is not configured.');
  return firestore;
}

function userDocument(userId: string) {
  return doc(requireFirestore(), 'users', userId);
}

export function subscribeToFirebaseAuth(
  callback: (user: User | null) => void,
  onError: (error: Error) => void,
): () => void {
  if (!firebaseAuth) throw new Error('Firebase is not configured.');
  return onAuthStateChanged(firebaseAuth, callback, onError);
}

export async function signInWithGooglePopup(): Promise<User> {
  if (!firebaseAuth) throw new Error('Firebase is not configured.');
  const result = await signInWithPopup(firebaseAuth, new GoogleAuthProvider());
  return result.user;
}

export async function signOutFromFirebase(): Promise<void> {
  if (!firebaseAuth) throw new Error('Firebase is not configured.');
  await signOut(firebaseAuth);
}

export function googleAccount(user: User): UserAccount {
  return {
    id: user.uid,
    name: user.displayName || user.email?.split('@')[0] || 'Pocmon user',
    email: user.email ?? '',
    authProvider: 'google',
    isDemo: false,
    onboarded: false,
  };
}

export async function loadCloudUserProfile(
  userId: string,
): Promise<Partial<Pick<UserAccount, 'name' | 'country' | 'dob' | 'phone' | 'onboarded'>>> {
  const snapshot = await getDoc(userDocument(userId));
  if (!snapshot.exists()) return {};
  const profile = snapshot.data();
  return {
    ...(typeof profile.name === 'string' ? { name: profile.name } : {}),
    ...(typeof profile.country === 'string' ? { country: profile.country } : {}),
    ...(typeof profile.dob === 'string' ? { dob: profile.dob } : {}),
    ...(typeof profile.phone === 'string' ? { phone: profile.phone } : {}),
    ...(typeof profile.onboarded === 'boolean' ? { onboarded: profile.onboarded } : {}),
  };
}

export async function saveCloudUserProfile(
  userId: string,
  profile: Partial<Pick<UserAccount, 'name' | 'country' | 'dob' | 'phone' | 'onboarded'>>,
): Promise<void> {
  await setDoc(userDocument(userId), profile, { merge: true });
}

function financeDocument(userId: string) {
  return doc(requireFirestore(), 'users', userId, 'finance', 'data');
}

export async function loadCloudFinanceData(userId: string): Promise<FinanceData | null> {
  const snapshot = await getDoc(financeDocument(userId));
  return snapshot.exists() ? normalizeFinanceData(snapshot.data().data) : null;
}

export async function saveCloudFinanceData(userId: string, data: FinanceData): Promise<void> {
  await setDoc(financeDocument(userId), { data, updatedAt: Date.now() });
}

export function mergeFinanceData(cloud: FinanceData, local: FinanceData): FinanceData {
  const mergeById = <T extends { id: string }>(cloudRows: T[], localRows: T[]): T[] => {
    const rows = new Map(localRows.map((row) => [row.id, row]));
    for (const row of cloudRows) rows.set(row.id, row);
    return [...rows.values()];
  };
  return {
    transactions: mergeById(cloud.transactions, local.transactions),
    promises: mergeById(cloud.promises, local.promises),
    targets: mergeById(cloud.targets, local.targets),
    goal: local.goal ?? cloud.goal,
    budget: local.budget ?? cloud.budget,
  };
}

export function hasFinanceData(data: FinanceData): boolean {
  return (
    data.transactions.length > 0 ||
    data.goal !== null ||
    data.budget !== null ||
    data.promises.length > 0 ||
    data.targets.length > 0
  );
}
