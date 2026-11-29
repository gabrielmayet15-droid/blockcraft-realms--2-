/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Player accounts.
 *
 * Every player starts as an anonymous guest so cloud saves work without a
 * login. A guest can sign in with Google: the Google account is linked to the
 * guest account, so the uid (and the cloud save at `saves/{uid}`) is kept.
 * If that Google account was already used on another device, linking is not
 * possible and the player is switched to the existing account instead; the
 * caller then has to decide which save to keep.
 */

import {
  GoogleAuthProvider,
  linkWithPopup,
  onAuthStateChanged,
  signInAnonymously,
  signInWithCredential,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { auth } from './firebase';

export interface AccountInfo {
  uid: string;
  isGuest: boolean;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}

/** 'linked': the guest account was upgraded and kept its uid and save.
 *  'switched': the player is now on a different (existing) account. */
export type SignInResult = 'linked' | 'switched';

function toAccountInfo(user: User | null): AccountInfo | null {
  if (!user) return null;
  return {
    uid: user.uid,
    isGuest: user.isAnonymous,
    displayName: user.displayName,
    email: user.email,
    photoURL: user.photoURL,
  };
}

export function getAccountInfo(): AccountInfo | null {
  return toAccountInfo(auth.currentUser);
}

/** Calls back with the current account now and whenever the signed-in user changes. */
export function subscribeToAccount(callback: (account: AccountInfo | null) => void): () => void {
  return onAuthStateChanged(auth, (user) => callback(toAccountInfo(user)));
}

let guestSignIn: Promise<User | null> | null = null;

/** Resolves to the signed-in user, signing in as a guest if nobody is. Null if that fails. */
export async function ensureSignedIn(): Promise<User | null> {
  await auth.authStateReady();
  if (auth.currentUser) return auth.currentUser;

  if (!guestSignIn) {
    guestSignIn = signInAnonymously(auth)
      .then((cred) => cred.user)
      .catch((err) => {
        console.warn('Cloud saves unavailable: guest sign-in failed.', err);
        return null;
      })
      .finally(() => {
        guestSignIn = null;
      });
  }
  return guestSignIn;
}

/** Signs in with Google, upgrading the guest account when possible. Throws on failure or cancel. */
export async function signInWithGoogle(): Promise<SignInResult> {
  await auth.authStateReady();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  const current = auth.currentUser;
  if (!current || !current.isAnonymous) {
    await signInWithPopup(auth, provider);
    return 'switched';
  }

  try {
    await linkWithPopup(current, provider);
    // Linking doesn't fire onAuthStateChanged; reload so name/photo are filled in.
    await current.reload();
    return 'linked';
  } catch (err) {
    if (err instanceof FirebaseError && err.code === 'auth/credential-already-in-use') {
      const credential = GoogleAuthProvider.credentialFromError(err);
      if (credential) {
        await signInWithCredential(auth, credential);
        return 'switched';
      }
    }
    throw err;
  }
}

/** Signs out. The next save will create a fresh guest account. */
export async function signOutOfAccount(): Promise<void> {
  await signOut(auth);
}

/** A short, player-facing message for a sign-in error, or null if the player just closed the popup. */
export function describeSignInError(err: unknown): string | null {
  const code = err instanceof FirebaseError ? err.code : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
    case 'auth/user-cancelled':
      return null;
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.';
    case 'auth/operation-not-allowed':
    case 'auth/admin-restricted-operation':
      return 'Google sign-in is not enabled for this game yet.';
    case 'auth/unauthorized-domain':
      return "This site's address isn't allowed to sign in yet.";
    case 'auth/network-request-failed':
      return "Couldn't reach the sign-in server. Check your connection and try again.";
    default:
      return 'Sign-in failed. Please try again.';
  }
}
