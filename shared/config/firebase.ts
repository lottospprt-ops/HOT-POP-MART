// Shared Firebase Configuration for both Frontend and Backend
// This file can be used by both client and server applications

export interface FirebaseConfig {
  apiKey?: string;
  authDomain?: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
}

export interface FirebaseAdminConfig {
  projectId: string;
  privateKey?: string;
  clientEmail?: string;
  privateKeyId?: string;
  authUri?: string;
  tokenUri?: string;
}

/**
 * Get Firebase Client SDK configuration (for Frontend)
 */
export function getFirebaseClientConfig(): FirebaseConfig {
  return {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'db-c2c',
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
  };
}

/**
 * Get Firebase Admin SDK configuration (for Backend)
 */
export function getFirebaseAdminConfig(): FirebaseAdminConfig {
  return {
    projectId: process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'db-c2c',
    privateKey: process.env.FIREBASE_PRIVATE_KEY,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKeyId: process.env.FIREBASE_PRIVATE_KEY_ID,
    authUri: process.env.FIREBASE_AUTH_URI,
    tokenUri: process.env.FIREBASE_TOKEN_URI
  };
}

/**
 * Validate Firebase configuration
 */
export function validateFirebaseConfig(config: FirebaseConfig): boolean {
  if (!config.projectId) {
    console.error('❌ Firebase: Project ID is required');
    return false;
  }
  
  console.log('✅ Firebase: Configuration valid');
  console.log(`📂 Project ID: ${config.projectId}`);
  return true;
}

/**
 * Get Firebase project information
 */
export function getFirebaseProjectInfo() {
  const clientConfig = getFirebaseClientConfig();
  const adminConfig = getFirebaseAdminConfig();
  
  return {
    projectId: clientConfig.projectId || adminConfig.projectId,
    environment: process.env.NODE_ENV || 'development',
    hasClientConfig: !!(clientConfig.apiKey && clientConfig.appId),
    hasAdminConfig: !!(adminConfig.privateKey && adminConfig.clientEmail),
    canUseEmulator: process.env.NODE_ENV === 'development',
  };
}

/**
 * Environment-specific configurations
 */
export const FIREBASE_EMULATOR_CONFIG = {
  auth: {
    host: 'localhost',
    port: 9099
  },
  firestore: {
    host: 'localhost', 
    port: 8080
  },
  storage: {
    host: 'localhost',
    port: 9199
  }
};

// Export project constants
export const FIREBASE_PROJECT_ID = 'db-c2c';
export const FIREBASE_REGION = 'asia-southeast1'; // Thailand region
