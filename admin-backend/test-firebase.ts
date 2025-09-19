import dotenv from 'dotenv';
import { initializeFirebase } from './config/firebase';

dotenv.config();

async function testFirebaseConnection() {
  console.log('🧪 Testing Firebase Connection...');
  console.log('==========================================');
  
  try {
    // Test Frontend Firebase Config
    console.log('\n📱 Frontend Firebase Config:');
    const frontendConfig = {
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ? '✅ Set' : '❌ Missing',
      authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ? '✅ Set' : '❌ Missing', 
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ? '✅ Set' : '❌ Missing',
      storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ? '✅ Set' : '❌ Missing',
      messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ? '✅ Set' : '❌ Missing',
      appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ? '✅ Set' : '❌ Missing'
    };
    console.table(frontendConfig);

    // Test Backend Firebase Config  
    console.log('\n🔧 Backend Firebase Config:');
    const backendConfig = {
      projectId: process.env.FIREBASE_PROJECT_ID || 'db-c2c (fallback)',
      privateKey: process.env.FIREBASE_PRIVATE_KEY ? '✅ Set' : '❌ Missing (OK for dev)',
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL ? '✅ Set' : '❌ Missing (OK for dev)',
      nodeEnv: process.env.NODE_ENV || 'development'
    };
    console.table(backendConfig);

    // Test Backend Firebase Admin
    console.log('\n🚀 Testing Firebase Admin...');
    initializeFirebase();
    
    console.log('\n✅ Firebase connection test completed!');
    
  } catch (error) {
    console.error('\n❌ Firebase connection test failed:', error);
  }
}

// Run test
testFirebaseConnection();
