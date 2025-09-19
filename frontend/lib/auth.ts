import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  signOut,
  User,
  updateProfile
} from 'firebase/auth';
import { doc, setDoc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { auth, db } from './firebase';
import { UserRole } from './roles';

export interface UserProfile {
  uid: string;
  profile: {
    name: string;
    email: string;
    phone: string;
    username?: string;
    avatar: string;
    bio?: string;
    location: {
      coordinates: [number, number];
      address: string;
      province: string;
      district: string;
    };
    languages: string[];
  };
  role: UserRole;
  kyc: {
    status: 'pending' | 'verified' | 'rejected';
    documents: any[];
    verifiedAt?: Date;
    rejectionReason?: string;
  };
  preferences: {
    notifications: any;
    privacy: any;
    theme: 'light' | 'dark' | 'auto';
    language: string;
  };
  stats: {
    rating: { average: number; count: number };
    sales: { total: number; completed: number };
    purchases: { total: number; completed: number };
    responseRate: number;
    responseTime: string;
  };
  security: {
    twoFactorEnabled: boolean;
    lastLogin: Date;
    loginHistory: any[];
  };
  subscription?: {
    plan: 'basic' | 'premium' | 'business';
    expiresAt: Date;
    features: string[];
  };
  createdAt: Date;
  updatedAt: Date;
}

export const registerUser = async (
  email: string, 
  password: string, 
  firstName: string, 
  lastName: string,
  phone: string = '',
  username: string = '',
  role: UserRole = 'buyer'
): Promise<User> => {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const user = userCredential.user;
  
  const displayName = `${firstName} ${lastName}`;
  await updateProfile(user, { displayName });
  
  const userProfile: UserProfile = {
    uid: user.uid,
    profile: {
      name: displayName,
      email: user.email!,
      phone: phone,
      username: username,
      avatar: '',
      bio: '',
      location: {
        coordinates: [0, 0],
        address: '',
        province: '',
        district: ''
      },
      languages: ['th']
    },
    role: role,
    kyc: {
      status: 'pending',
      documents: []
    },
    preferences: {
      notifications: {},
      privacy: {},
      theme: 'light',
      language: 'th'
    },
    stats: {
      rating: { average: 0, count: 0 },
      sales: { total: 0, completed: 0 },
      purchases: { total: 0, completed: 0 },
      responseRate: 0,
      responseTime: ''
    },
    security: {
      twoFactorEnabled: false,
      lastLogin: new Date(),
      loginHistory: []
    },
    createdAt: new Date(),
    updatedAt: new Date()
  };
  
  await setDoc(doc(db, 'users', user.uid), userProfile);
  return user;
};

export const loginUser = async (identifier: string, password: string): Promise<User> => {
  // Check if identifier is email
  if (identifier.includes('@')) {
    const userCredential = await signInWithEmailAndPassword(auth, identifier, password);
    return userCredential.user;
  }
  
  // Search for user by phone or username
  const usersRef = collection(db, 'users');
  let q;
  
  // Check if identifier is phone number (starts with 0 and contains only digits)
  if (/^0\d{8,9}$/.test(identifier)) {
    q = query(usersRef, where('profile.phone', '==', identifier));
  } else {
    // Assume it's username
    q = query(usersRef, where('profile.username', '==', identifier));
  }
  
  const querySnapshot = await getDocs(q);
  
  if (querySnapshot.empty) {
    throw new Error('auth/user-not-found');
  }
  
  const userDoc = querySnapshot.docs[0];
  const userData = userDoc.data() as UserProfile;
  
  // Login with the found email
  const userCredential = await signInWithEmailAndPassword(auth, userData.profile.email, password);
  return userCredential.user;
};

export const logoutUser = async (): Promise<void> => {
  await signOut(auth);
};

export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  const docRef = doc(db, 'users', uid);
  const docSnap = await getDoc(docRef);
  
  if (docSnap.exists()) {
    return docSnap.data() as UserProfile;
  }
  return null;
};