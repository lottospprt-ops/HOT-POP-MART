// Shared TypeScript definitions for the C2C Marketplace

export interface User {
  uid: string;
  profile: UserProfile;
  kyc: KYCInfo;
  preferences: UserPreferences;
  stats: UserStats;
  security: SecuritySettings;
  subscription?: Subscription;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  avatar: string;
  bio?: string;
  location: GeoLocation;
  languages: string[];
}

export interface Product {
  id: string;
  seller: SellerInfo;
  details: ProductDetails;
  media: ProductMedia;
  pricing: ProductPricing;
  location: GeoLocation;
  delivery: DeliveryOptions;
  analytics: ProductAnalytics;
  ai: AIInsights;
  status: ProductStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface Chat {
  id: string;
  participants: ChatParticipant[];
  product: ProductReference;
  messages: ChatMessage[];
  lastMessage: string;
  lastActivity: Date;
  unreadCount: Record<string, number>;
  status: ChatStatus;
  createdAt: Date;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  type: MessageType;
  content: MessageContent;
  timestamp: Date;
  read: boolean;
  edited?: boolean;
  editedAt?: Date;
}

export type MessageType = 'text' | 'image' | 'offer' | 'system' | 'product_update';
export type ProductStatus = 'draft' | 'active' | 'sold' | 'paused' | 'expired' | 'removed';
export type ChatStatus = 'active' | 'archived' | 'blocked';

export interface GeoLocation {
  coordinates: [number, number];
  address: string;
  province: string;
  district: string;
  postalCode?: string;
}

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  meta?: {
    timestamp: Date;
    requestId: string;
    version: string;
  };
}