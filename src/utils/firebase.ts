import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  browserLocalPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  deleteUser,
  indexedDBLocalPersistence,
  initializeAuth,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signInWithCredential,
  signInWithPopup,
  signOut,
  type Auth,
  type OAuthCredential,
  type PopupRedirectResolver,
  type User,
} from 'firebase/auth';
import {
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getFirestore,
  runTransaction,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type { FinanceData, UserAccount } from '../types';
import { toISODate } from './format';
import { EMPTY_DATA, same } from './merge';
import { PocmonNative, isNative } from './native';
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

// Not getAuth(): on phones and in Safari it loads Google's sign-in code for every visitor.
export const firebaseAuth = app
  ? initializeAuth(app, {
      persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence],
    })
  : null;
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

export class AccountDeletedError extends Error {}

/**
 * Fail if this account was deleted. Another device can still write to the cloud for up to an
 * hour after that, and nobody could reach or delete what it writes.
 */
async function requireAccount(userId: string): Promise<void> {
  const user = firebaseAuth?.currentUser;
  if (user?.uid !== userId) throw new Error('You are signed out.');
  try {
    await user.reload();
  } catch (error) {
    // Firebase signs the person out itself on this code, which it also uses for a session that ended.
    if ((error as { code?: string }).code === 'auth/user-token-expired') {
      throw new AccountDeletedError('Your session has ended. Sign in again.');
    }
    // A plain Error, because an Auth error thrown inside a transaction stops Firestore until a reload.
    throw new Error(error instanceof Error ? error.message : 'Your account could not be checked.');
  }
}

/** Always shows the account list, so a shared browser never opens the last person's account. */
function googleProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return provider;
}

// The parts of Firebase's resolver that its public types leave out.
const popup = new (browserPopupRedirectResolver as unknown as new () => {
  _shouldInitProactively: boolean;
  _initialize: (auth: Auth) => Promise<unknown>;
})();
// Firebase calls `new` on what it is given, so this makes it use the same `popup`.
const popupResolver = function () {
  return popup;
} as unknown as PopupRedirectResolver;

/**
 * Call when a screen with a Google button opens. Phones and Safari block a popup that opens
 * late, so there Google's code must be loaded before the tap. Elsewhere it loads on the click.
 */
export function prepareGooglePopup(): void {
  // The Android app shows Android's own account list instead.
  if (isNative) return;
  // If this fails, for example offline, the click tries again.
  if (firebaseAuth && popup._shouldInitProactively) popup._initialize(firebaseAuth).catch(() => undefined);
}

/** Google does not allow its popup inside an Android app, so Android asks for the account. */
async function nativeGoogleCredential(): Promise<OAuthCredential> {
  const { idToken } = await PocmonNative.googleIdToken({ clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID });
  return GoogleAuthProvider.credential(idToken);
}

export async function signInWithGooglePopup(): Promise<User> {
  if (!firebaseAuth) throw new Error('Firebase is not configured.');
  if (isNative) return (await signInWithCredential(firebaseAuth, await nativeGoogleCredential())).user;
  const result = await signInWithPopup(firebaseAuth, googleProvider(), popupResolver);
  return result.user;
}

/** Delete the signed-in person's profile and entries, both or neither. */
export async function deleteCloudData(): Promise<void> {
  const user = firebaseAuth?.currentUser;
  if (!user) throw new Error('Sign in again to delete your account.');
  // Firebase deletes an account only after a recent sign-in, so get that before removing any data.
  if (isNative) await reauthenticateWithCredential(user, await nativeGoogleCredential());
  else await reauthenticateWithPopup(user, googleProvider(), popupResolver);
  const batch = writeBatch(requireFirestore());
  batch.delete(financeDocument(user.uid));
  batch.delete(userDocument(user.uid));
  await batch.commit();
}

/** Delete the sign-in record. Call this after `deleteCloudData`. */
export async function deleteSignInRecord(): Promise<void> {
  if (firebaseAuth?.currentUser) await deleteUser(firebaseAuth.currentUser);
}

/** Remove the signed-in account if it has no entries. */
export async function deleteEmptyAccount(): Promise<void> {
  const user = firebaseAuth?.currentUser;
  if (!user || (await getDoc(financeDocument(user.uid))).exists()) return;
  await deleteDoc(userDocument(user.uid));
  await deleteUser(user);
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
    ...(user.metadata.creationTime ? { joined: toISODate(new Date(user.metadata.creationTime)) } : {}),
    authProvider: 'google',
    isDemo: false,
    onboarded: false,
  };
}

export async function loadCloudUserProfile(
  userId: string,
): Promise<Partial<Pick<UserAccount, 'name' | 'country' | 'dob' | 'onboarded'>>> {
  const snapshot = await getDoc(userDocument(userId));
  if (!snapshot.exists()) return {};
  const profile = snapshot.data();
  // Kept until version 1.5. If this fails, it is tried again at the next sign-in.
  if ('phone' in profile) updateDoc(snapshot.ref, { phone: deleteField() }).catch(() => undefined);
  return {
    ...(typeof profile.name === 'string' ? { name: profile.name } : {}),
    ...(typeof profile.country === 'string' ? { country: profile.country } : {}),
    ...(typeof profile.dob === 'string' ? { dob: profile.dob } : {}),
    ...(typeof profile.onboarded === 'boolean' ? { onboarded: profile.onboarded } : {}),
  };
}

export async function saveCloudUserProfile(
  userId: string,
  profile: Partial<Pick<UserAccount, 'name' | 'country' | 'dob' | 'onboarded'>>,
): Promise<void> {
  await requireAccount(userId);
  await setDoc(userDocument(userId), profile, { merge: true });
}

function financeDocument(userId: string) {
  return doc(requireFirestore(), 'users', userId, 'finance', 'data');
}

/**
 * Read the newest cloud copy, or null if there is none, and save what `change` makes of it.
 * It runs again if another device saves at the same time, so nothing is overwritten unseen.
 */
export async function syncCloudFinanceData(
  userId: string,
  change: (cloud: FinanceData | null) => FinanceData,
): Promise<FinanceData> {
  const document = financeDocument(userId);
  return runTransaction(requireFirestore(), async (transaction) => {
    const snapshot = await transaction.get(document);
    const cloud = snapshot.exists() ? normalizeFinanceData(snapshot.data().data) : null;
    if (!cloud) await requireAccount(userId);
    const next = change(cloud);
    if (!same(next, cloud ?? EMPTY_DATA)) transaction.set(document, { data: next, updatedAt: Date.now() });
    return next;
  });
}
