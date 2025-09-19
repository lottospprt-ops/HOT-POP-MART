import { initializeApp, FirebaseApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, Auth } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, Firestore } from 'firebase/firestore';
import { getStorage, connectStorageEmulator, FirebaseStorage } from 'firebase/storage';
import { getFirebaseClientConfig, validateFirebaseConfig, FIREBASE_EMULATOR_CONFIG } from './firebase';

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;

/**
 * Initialize Firebase Client SDK (Frontend)
 */
export function initializeFirebaseClient(): FirebaseApp {
  if (app) {
    return app;
  }

  try {
    const config = getFirebaseClientConfig();
    
    if (!validateFirebaseConfig(config)) {
      throw new Error('Invalid Firebase configuration');
    }

    app = initializeApp(config);
    
    // Initialize services
    auth = getAuth(app);
    db = getFirestore(app);
    storage = getStorage(app);

    // Connect to emulators in development
    if (process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATOR === 'true') {
      console.log('🔧 Connecting to Firebase Emulators...');
      
      try {
        connectAuthEmulator(auth, `http://${FIREBASE_EMULATOR_CONFIG.auth.host}:${FIREBASE_EMULATOR_CONFIG.auth.port}`);
        connectFirestoreEmulator(db, FIREBASE_EMULATOR_CONFIG.firestore.host, FIREBASE_EMULATOR_CONFIG.firestore.port);
        connectStorageEmulator(storage, FIREBASE_EMULATOR_CONFIG.storage.host, FIREBASE_EMULATOR_CONFIG.storage.port);
        console.log('✅ Connected to Firebase Emulators');
      } catch (emulatorError) {
        console.warn('⚠️ Firebase Emulators not available, using production');
      }
    }

    console.log('✅ Firebase Client initialized successfully');
    return app;

  } catch (error) {
    console.error('❌ Firebase Client initialization failed:', error);
    throw error;
  }
}

/**
 * Get Firebase Auth instance
 */
export function getFirebaseAuth(): Auth {
  if (!auth) {
    initializeFirebaseClient();
  }
  return auth!;
}

/**
 * Get Firestore instance
 */
export function getFirebaseDb(): Firestore {
  if (!db) {
    initializeFirebaseClient();
  }
  return db!;
}

/**
 * Get Firebase Storage instance
 */
export function getFirebaseStorage(): FirebaseStorage {
  if (!storage) {
    initializeFirebaseClient();
  }
  return storage!;
}

// Export for easy access
export { app as firebaseApp };
export const firebaseAuth = getFirebaseAuth;
export const firebaseDb = getFirebaseDb;
export const firebaseStorage = getFirebaseStorage;
