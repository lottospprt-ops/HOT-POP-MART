import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

/**
 * Shared Firebase Admin configuration using the same project settings
 */
export function initializeFirebase() {
  try {
    // Check if Firebase is already initialized
    if (getApps().length > 0) {
      console.log('✅ Firebase Admin already initialized');
      return getApps()[0];
    }

    // Shared project configuration
    const projectId = process.env.FIREBASE_PROJECT_ID || 
                     process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 
                     'db-c2c';
    
    console.log('🔧 Initializing Firebase Admin...');
    console.log(`📂 Project ID: ${projectId}`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);

    // For development - using project ID only (emulator-compatible)
    if (process.env.NODE_ENV === 'development' && !process.env.FIREBASE_PRIVATE_KEY) {
      const app = initializeApp({
        projectId: projectId,
      });
      
      console.log('✅ Firebase Admin initialized in development mode');
      console.log('⚠️  Using project ID only (compatible with emulators)');
      return app;
    }

    // For production - using service account
    if (process.env.FIREBASE_PRIVATE_KEY && process.env.FIREBASE_CLIENT_EMAIL) {
      const serviceAccount = {
        projectId: projectId,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      };

      const app = initializeApp({
        credential: cert(serviceAccount),
        projectId: projectId,
      });

      console.log('✅ Firebase Admin initialized with service account');
      return app;
    }

    // Fallback for development
    console.log('⚠️ Using fallback Firebase Admin initialization');
    const app = initializeApp({
      projectId: projectId,
    });
    
    console.log('✅ Firebase Admin fallback initialization successful');
    return app;

  } catch (error) {
    console.error('❌ Firebase Admin initialization failed:', error);
    throw error;
  }
}

/**
 * Get Firebase Admin services with shared configuration
 */
export const adminAuth = () => getAuth();
export const adminDb = () => getFirestore();
export const adminStorage = () => getStorage();

/**
 * Test Firebase Admin connection
 */
export async function testFirebaseConnection() {
  try {
    const auth = getAuth();
    await auth.listUsers(1);
    console.log('✅ Firebase Admin connection test passed');
    return true;
  } catch (error) {
    console.error('❌ Firebase Admin connection test failed:', error);
    return false;
  }
}
