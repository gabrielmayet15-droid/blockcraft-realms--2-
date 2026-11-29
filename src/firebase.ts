/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';

// Firebase web config for the "blockcraft-realms" project.
// These values identify the project to Firebase; they are not secrets.
// Access is controlled by Firebase Security Rules, not by hiding this config.
const firebaseConfig = {
  apiKey: 'AIzaSyB4nLZfBYxI1WPgM-vyIw_A2_40QOET6Zk',
  authDomain: 'blockcraft-realms.firebaseapp.com',
  databaseURL: 'https://blockcraft-realms-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'blockcraft-realms',
  storageBucket: 'blockcraft-realms.firebasestorage.app',
  messagingSenderId: '53178908538',
  appId: '1:53178908538:web:5dc8092d81570a900f20c3',
  measurementId: 'G-Y7HHT9W83E',
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);

// Analytics only works in a real browser (it throws in tests, SSR, or when
// cookies/IndexedDB are blocked), so start it only where it is supported.
export const analyticsPromise: Promise<Analytics | null> = isSupported()
  .then((supported) => (supported ? getAnalytics(app) : null))
  .catch(() => null);
