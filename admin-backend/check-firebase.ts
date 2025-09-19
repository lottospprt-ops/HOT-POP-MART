import dotenv from 'dotenv';

dotenv.config();

async function checkFirebaseConfiguration() {
  console.log('🔥 Firebase Configuration Check');
  console.log('=========================================');
  
  // Check Frontend Configuration
  console.log('\n📱 Frontend Firebase Config:');
  const frontendConfig = {
    'API Key': process.env.NEXT_PUBLIC_FIREBASE_API_KEY ? '✅ Set' : '❌ Missing',
    'Auth Domain': process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ? '✅ Set' : '❌ Missing',
    'Project ID': process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || '❌ Missing',
    'Storage Bucket': process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ? '✅ Set' : '❌ Missing',
    'Messaging Sender ID': process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ? '✅ Set' : '❌ Missing',
    'App ID': process.env.NEXT_PUBLIC_FIREBASE_APP_ID ? '✅ Set' : '❌ Missing'
  };
  console.table(frontendConfig);

  // Check Backend Configuration
  console.log('\n🔧 Backend Firebase Config:');
  const backendConfig = {
    'Project ID': process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'db-c2c (fallback)',
    'Private Key': process.env.FIREBASE_PRIVATE_KEY ? '✅ Set (Production)' : '⚠️ Missing (OK for dev)',
    'Client Email': process.env.FIREBASE_CLIENT_EMAIL ? '✅ Set (Production)' : '⚠️ Missing (OK for dev)',
    'Environment': process.env.NODE_ENV || 'development'
  };
  console.table(backendConfig);

  // Check Shared Project Settings
  console.log('\n🌐 Shared Configuration:');
  const frontendProjectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const backendProjectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  
  console.log(`📂 Frontend Project ID: ${frontendProjectId}`);
  console.log(`📂 Backend Project ID: ${backendProjectId}`);
  
  if (frontendProjectId === backendProjectId) {
    console.log('✅ Project IDs match - Configuration is consistent');
  } else {
    console.log('⚠️ Project IDs don\'t match - Check configuration');
  }

  // Test Firebase Admin (if available)
  console.log('\n🚀 Testing Firebase Admin Connection...');
  try {
    // Only test if firebase-admin is available
    const { initializeFirebase } = await import('./src/config/firebase');
    initializeFirebase();
    console.log('✅ Firebase Admin initialization successful');
  } catch (error) {
    console.log('⚠️ Firebase Admin test skipped:', error.message);
  }

  console.log('\n=========================================');
  console.log('✅ Firebase configuration check completed');
  console.log('=========================================');
}

checkFirebaseConfiguration().catch(console.error);
