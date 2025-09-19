import { initializeApp, cert, getApps, App } from 'firebase-admin/app';
import { getAuth, Auth } from 'firebase-admin/auth';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { getStorage, Storage } from 'firebase-admin/storage';
import { getFirebaseAdminConfig, validateFirebaseConfig, getFirebaseProjectInfo } from './firebase';

let adminApp: App | null = null;
let adminAuth: Auth | null = null;
let adminDb: Firestore | null = null;
let adminStorage: Storage | null = null;

/**
 * Initialize Firebase Admin SDK (Backend)
 */
export function initializeFirebaseAdmin(): App {
  try {
    // Check if Firebase Admin is already initialized
    if (getApps().length > 0) {
      console.log('✅ Firebase Admin already initialized');
      adminApp = getApps()[0] as App;
      return adminApp;
    }

    const config = getFirebaseAdminConfig();
    const projectInfo = getFirebaseProjectInfo();
    
    console.log('🔧 Initializing Firebase Admin...');
    console.log(`📂 Project ID: ${config.projectId}`);
    console.log(`🌍 Environment: ${projectInfo.environment}`);

    // For development - using project ID only (no service account needed)
    if (projectInfo.environment === 'development' && !projectInfo.hasAdminConfig) {
      adminApp = initializeApp({
        projectId: config.projectId,
      });
      
      console.log('✅ Firebase Admin initialized in development mode (emulator-compatible)');
    }
    // For production - using service account
    else if (config.privateKey && config.clientEmail) {
      const serviceAccount = {
        projectId: config.projectId,
        clientEmail: config.clientEmail,
        privateKey: config.privateKey.replace(/\\n/g, '\n'),
      };

      adminApp = initializeApp({
        credential: cert(serviceAccount),
        projectId: config.projectId,
      });

      console.log('✅ Firebase Admin initialized with service account');
    }
    // Fallback for development
    else {
      console.log('⚠️ Using fallback Firebase Admin initialization');
      adminApp = initializeApp({
        projectId: config.projectId || 'db-c2c',
      });
    }

    // Initialize services
    adminAuth = getAuth(adminApp);
    adminDb = getFirestore(adminApp);
    adminStorage = getStorage(adminApp);

    console.log('🚀 Firebase Admin services initialized');
    return adminApp;

  } catch (error) {
    console.error('❌ Firebase Admin initialization failed:', error);
    
    // Last resort fallback
    if (process.env.NODE_ENV === 'development') {
      console.log('🔄 Attempting emergency fallback...');
      try {
        adminApp = initializeApp({
          projectId: 'db-c2c',
        });
        adminAuth = getAuth(adminApp);
        adminDb = getFirestore(adminApp);
        adminStorage = getStorage(adminApp);
        console.log('⚠️ Emergency fallback successful');
        return adminApp;
      } catch (fallbackError) {
        console.error('❌ Emergency fallback failed:', fallbackError);
      }
    }
    
    throw error;
  }
}

/**
 * Get Firebase Admin Auth instance
 */
export function getFirebaseAdminAuth(): Auth {
  if (!adminAuth) {
    initializeFirebaseAdmin();
  }
  return adminAuth!;
}

/**
 * Get Firebase Admin Firestore instance
 */
export function getFirebaseAdminDb(): Firestore {
  if (!adminDb) {
    initializeFirebaseAdmin();
  }
  return adminDb!;
}

/**
 * Get Firebase Admin Storage instance
 */
export function getFirebaseAdminStorage(): Storage {
  if (!adminStorage) {
    initializeFirebaseAdmin();
  }
  return adminStorage!;
}

/**
 * Test Firebase Admin connection
 */
export async function testFirebaseAdminConnection(): Promise<boolean> {
  try {
    const auth = getFirebaseAdminAuth();
    // Simple test - try to list users (limited to 1)
    await auth.listUsers(1);
    console.log('✅ Firebase Admin connection test passed');
    return true;
  } catch (error) {
    console.error('❌ Firebase Admin connection test failed:', error);
    return false;
  }
}

// Export for backward compatibility
export { initializeFirebaseAdmin as initializeFirebase };
export const adminAuth = getFirebaseAdminAuth;
export const adminDb = getFirebaseAdminDb;
export const adminStorage = getFirebaseAdminStorage;
