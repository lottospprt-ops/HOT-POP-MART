# 🏗️ HOT POP MART C2C - Technical Architecture

## 📋 System Overview

### Architecture Pattern
- **Microservices Architecture**: Loosely coupled services
- **Event-Driven Architecture**: Real-time communication
- **Serverless Computing**: Auto-scaling cloud functions
- **Progressive Web App**: Mobile-first approach

### Technology Stack
```
Frontend:     Next.js 14 + TypeScript + Tailwind CSS
Backend:      Node.js + Express + Firebase Functions
Database:     Firestore + Redis Cache
Storage:      Firebase Storage + CDN
Auth:         Firebase Auth + Custom JWT
Real-time:    WebSocket + Server-Sent Events
Search:       Elasticsearch + Algolia
Analytics:    Google Analytics + Custom Events
Monitoring:   Sentry + Firebase Performance
```

## 🔧 Core Services Architecture

### 1. Frontend Service (Next.js)
```
┌─────────────────────────────────────────┐
│              Frontend Layer             │
├─────────────────────────────────────────┤
│  Pages/     Components/    Hooks/       │
│  ├─index    ├─ui/         ├─useAuth     │
│  ├─products ├─product/    ├─useChat     │
│  ├─chat     ├─chat/       ├─useSearch   │
│  └─profile  └─auth/       └─useDebounce │
├─────────────────────────────────────────┤
│  Services/  Utils/        Types/        │
│  ├─api      ├─helpers     ├─user        │
│  ├─auth     ├─constants   ├─product     │
│  └─storage  └─validators  └─chat        │
└─────────────────────────────────────────┘
```

### 2. API Gateway (Express.js)
```
┌─────────────────────────────────────────┐
│              API Gateway                │
├─────────────────────────────────────────┤
│  Middleware/                            │
│  ├─authentication.js                    │
│  ├─authorization.js                     │
│  ├─rateLimiting.js                      │
│  ├─validation.js                        │
│  └─logging.js                           │
├─────────────────────────────────────────┤
│  Routes/                                │
│  ├─/api/v1/users                        │
│  ├─/api/v1/products                     │
│  ├─/api/v1/chat                         │
│  ├─/api/v1/search                       │
│  └─/api/v1/analytics                    │
└─────────────────────────────────────────┘
```

### 3. User Service
```typescript
interface UserService {
  // Authentication
  register(userData: RegisterData): Promise<User>;
  login(credentials: LoginData): Promise<AuthResult>;
  logout(userId: string): Promise<void>;
  refreshToken(token: string): Promise<string>;
  
  // Profile Management
  getProfile(userId: string): Promise<UserProfile>;
  updateProfile(userId: string, data: ProfileData): Promise<User>;
  uploadAvatar(userId: string, file: File): Promise<string>;
  
  // Verification
  verifyEmail(token: string): Promise<boolean>;
  verifyPhone(userId: string, code: string): Promise<boolean>;
  submitKYC(userId: string, documents: KYCData): Promise<void>;
  
  // Social Features
  followUser(userId: string, targetId: string): Promise<void>;
  unfollowUser(userId: string, targetId: string): Promise<void>;
  getFollowers(userId: string): Promise<User[]>;
  getFollowing(userId: string): Promise<User[]>;
}
```

### 4. Product Service
```typescript
interface ProductService {
  // CRUD Operations
  createProduct(sellerId: string, data: ProductData): Promise<Product>;
  getProduct(productId: string): Promise<Product>;
  updateProduct(productId: string, data: Partial<ProductData>): Promise<Product>;
  deleteProduct(productId: string, sellerId: string): Promise<void>;
  
  // Listing Management
  getProducts(filters: ProductFilters): Promise<ProductList>;
  getSellerProducts(sellerId: string): Promise<Product[]>;
  getFeaturedProducts(): Promise<Product[]>;
  getRecommendedProducts(userId: string): Promise<Product[]>;
  
  // Media Management
  uploadImages(productId: string, files: File[]): Promise<string[]>;
  deleteImage(productId: string, imageUrl: string): Promise<void>;
  reorderImages(productId: string, imageOrder: string[]): Promise<void>;
  
  // Analytics
  incrementViews(productId: string, userId?: string): Promise<void>;
  trackInteraction(productId: string, action: string, userId?: string): Promise<void>;
}
```

### 5. Chat Service
```typescript
interface ChatService {
  // Conversation Management
  createConversation(participants: string[]): Promise<Conversation>;
  getConversations(userId: string): Promise<Conversation[]>;
  getConversation(conversationId: string): Promise<Conversation>;
  
  // Messaging
  sendMessage(conversationId: string, senderId: string, data: MessageData): Promise<Message>;
  getMessages(conversationId: string, pagination: Pagination): Promise<Message[]>;
  markAsRead(conversationId: string, userId: string): Promise<void>;
  
  // Real-time Features
  subscribeToConversation(conversationId: string, callback: Function): void;
  unsubscribeFromConversation(conversationId: string): void;
  
  // Offers & Negotiations
  sendOffer(conversationId: string, offerData: OfferData): Promise<Offer>;
  respondToOffer(offerId: string, response: OfferResponse): Promise<Offer>;
  getOffers(conversationId: string): Promise<Offer[]>;
}
```

### 6. Search Service
```typescript
interface SearchService {
  // Text Search
  searchProducts(query: string, filters: SearchFilters): Promise<SearchResult>;
  searchUsers(query: string): Promise<User[]>;
  getSearchSuggestions(query: string): Promise<string[]>;
  
  // Advanced Search
  searchByCategory(category: string, filters: CategoryFilters): Promise<Product[]>;
  searchByLocation(coordinates: GeoPoint, radius: number): Promise<Product[]>;
  searchSimilarProducts(productId: string): Promise<Product[]>;
  
  // Search Analytics
  trackSearch(query: string, userId?: string): Promise<void>;
  getPopularSearches(): Promise<SearchTrend[]>;
  getSearchHistory(userId: string): Promise<SearchHistory[]>;
}
```

### 7. Notification Service
```typescript
interface NotificationService {
  // Push Notifications
  sendPushNotification(userId: string, notification: NotificationData): Promise<void>;
  sendBulkNotifications(userIds: string[], notification: NotificationData): Promise<void>;
  
  // In-App Notifications
  createNotification(userId: string, data: NotificationData): Promise<Notification>;
  getNotifications(userId: string, pagination: Pagination): Promise<Notification[]>;
  markAsRead(notificationId: string): Promise<void>;
  markAllAsRead(userId: string): Promise<void>;
  
  // Email Notifications
  sendEmail(to: string, template: string, data: any): Promise<void>;
  sendWelcomeEmail(user: User): Promise<void>;
  sendVerificationEmail(user: User, token: string): Promise<void>;
  
  // SMS Notifications
  sendSMS(phoneNumber: string, message: string): Promise<void>;
  sendVerificationSMS(phoneNumber: string, code: string): Promise<void>;
}
```

### 8. Analytics Service
```typescript
interface AnalyticsService {
  // User Analytics
  trackUserEvent(userId: string, event: AnalyticsEvent): Promise<void>;
  getUserInsights(userId: string, timeRange: TimeRange): Promise<UserInsights>;
  getUserBehavior(userId: string): Promise<BehaviorData>;
  
  // Product Analytics
  trackProductEvent(productId: string, event: ProductEvent): Promise<void>;
  getProductInsights(productId: string): Promise<ProductInsights>;
  getProductPerformance(sellerId: string): Promise<PerformanceData>;
  
  // Business Analytics
  getDashboardMetrics(timeRange: TimeRange): Promise<DashboardMetrics>;
  getRevenueAnalytics(timeRange: TimeRange): Promise<RevenueData>;
  getMarketTrends(): Promise<MarketTrend[]>;
  
  // Real-time Analytics
  getLiveMetrics(): Promise<LiveMetrics>;
  subscribeToMetrics(callback: Function): void;
}
```

## 🗄️ Database Architecture

### Firestore Collections Structure
```
users/
├─ {userId}/
│  ├─ profile: UserProfile
│  ├─ preferences: UserPreferences
│  ├─ stats: UserStats
│  └─ security: SecuritySettings
│
products/
├─ {productId}/
│  ├─ details: ProductDetails
│  ├─ media: MediaFiles[]
│  ├─ pricing: PricingInfo
│  ├─ location: LocationData
│  └─ analytics: ProductAnalytics
│
conversations/
├─ {conversationId}/
│  ├─ participants: string[]
│  ├─ metadata: ConversationMeta
│  └─ messages/
│     └─ {messageId}: Message
│
notifications/
├─ {userId}/
│  └─ items/
│     └─ {notificationId}: Notification
│
analytics/
├─ daily/
│  └─ {date}: DailyMetrics
├─ monthly/
│  └─ {month}: MonthlyMetrics
└─ events/
   └─ {eventId}: AnalyticsEvent
```

### Redis Cache Strategy
```typescript
interface CacheStrategy {
  // User Data (TTL: 1 hour)
  userProfile: `user:${userId}:profile`;
  userPreferences: `user:${userId}:preferences`;
  
  // Product Data (TTL: 30 minutes)
  productDetails: `product:${productId}:details`;
  productList: `products:${category}:${page}`;
  
  // Search Results (TTL: 15 minutes)
  searchResults: `search:${query}:${filters}`;
  searchSuggestions: `suggestions:${query}`;
  
  // Real-time Data (TTL: 5 minutes)
  onlineUsers: `online:users`;
  activeChats: `active:chats:${userId}`;
  
  // Session Data (TTL: 24 hours)
  userSession: `session:${sessionId}`;
  authToken: `token:${tokenId}`;
}
```

## 🔄 Data Flow Architecture

### 1. User Registration Flow
```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant A as API Gateway
    participant US as User Service
    participant DB as Firestore
    participant N as Notification Service
    
    U->>F: Submit Registration
    F->>A: POST /api/v1/users/register
    A->>US: Validate & Create User
    US->>DB: Store User Data
    US->>N: Send Welcome Email
    N-->>U: Welcome Email
    US->>A: Return User Token
    A->>F: Registration Success
    F->>U: Redirect to Dashboard
```

### 2. Product Search Flow
```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant A as API Gateway
    participant S as Search Service
    participant E as Elasticsearch
    participant C as Cache
    participant AS as Analytics Service
    
    U->>F: Enter Search Query
    F->>A: GET /api/v1/search?q=query
    A->>S: Process Search Request
    S->>C: Check Cache
    alt Cache Hit
        C->>S: Return Cached Results
    else Cache Miss
        S->>E: Execute Search Query
        E->>S: Return Search Results
        S->>C: Cache Results
    end
    S->>AS: Track Search Event
    S->>A: Return Results
    A->>F: Search Response
    F->>U: Display Results
```

### 3. Real-time Chat Flow
```mermaid
sequenceDiagram
    participant U1 as User 1
    participant F1 as Frontend 1
    participant WS as WebSocket Server
    participant CS as Chat Service
    participant DB as Firestore
    participant F2 as Frontend 2
    participant U2 as User 2
    
    U1->>F1: Send Message
    F1->>WS: WebSocket Message
    WS->>CS: Process Message
    CS->>DB: Store Message
    CS->>WS: Broadcast Message
    WS->>F2: Real-time Update
    F2->>U2: Display Message
    WS->>F1: Message Confirmation
    F1->>U1: Message Sent
```

## 🔐 Security Architecture

### Authentication & Authorization
```typescript
interface SecurityLayer {
  // JWT Token Structure
  accessToken: {
    userId: string;
    role: UserRole;
    permissions: Permission[];
    exp: number;
    iat: number;
  };
  
  // Rate Limiting
  rateLimits: {
    api: '100 requests/minute';
    search: '50 requests/minute';
    upload: '10 requests/minute';
    chat: '200 messages/minute';
  };
  
  // Input Validation
  validation: {
    sanitizeInput: (input: string) => string;
    validateEmail: (email: string) => boolean;
    validatePhone: (phone: string) => boolean;
    validateImage: (file: File) => boolean;
  };
  
  // Content Security
  contentSecurity: {
    imageModeration: (imageUrl: string) => Promise<ModerationResult>;
    textModeration: (text: string) => Promise<ModerationResult>;
    spamDetection: (content: string) => Promise<boolean>;
  };
}
```

### Data Protection
```typescript
interface DataProtection {
  // Encryption
  encryption: {
    encryptSensitiveData: (data: string) => string;
    decryptSensitiveData: (encrypted: string) => string;
    hashPassword: (password: string) => string;
    verifyPassword: (password: string, hash: string) => boolean;
  };
  
  // Privacy Controls
  privacy: {
    anonymizeUserData: (userId: string) => Promise<void>;
    exportUserData: (userId: string) => Promise<UserDataExport>;
    deleteUserData: (userId: string) => Promise<void>;
  };
  
  // Audit Logging
  audit: {
    logUserAction: (userId: string, action: string, metadata: any) => Promise<void>;
    logDataAccess: (userId: string, resource: string) => Promise<void>;
    logSecurityEvent: (event: SecurityEvent) => Promise<void>;
  };
}
```

## 📊 Performance Architecture

### Caching Strategy
```typescript
interface CachingLayers {
  // Browser Cache (Service Worker)
  browserCache: {
    staticAssets: '1 year';
    apiResponses: '5 minutes';
    images: '1 month';
  };
  
  // CDN Cache (CloudFlare)
  cdnCache: {
    images: '1 month';
    staticFiles: '1 year';
    apiResponses: '1 minute';
  };
  
  // Application Cache (Redis)
  appCache: {
    userSessions: '24 hours';
    productData: '30 minutes';
    searchResults: '15 minutes';
  };
  
  // Database Cache (Firestore)
  dbCache: {
    frequentQueries: 'Auto-managed';
    indexOptimization: 'Composite indexes';
  };
}
```

### Load Balancing & Scaling
```typescript
interface ScalingStrategy {
  // Horizontal Scaling
  autoScaling: {
    minInstances: 2;
    maxInstances: 50;
    targetCPU: 70;
    targetMemory: 80;
  };
  
  // Database Scaling
  databaseScaling: {
    readReplicas: 3;
    sharding: 'By user region';
    indexing: 'Optimized for queries';
  };
  
  // CDN Distribution
  cdnDistribution: {
    regions: ['Asia-Pacific', 'US-East', 'Europe'];
    edgeLocations: 200;
    cacheHitRatio: 95;
  };
}
```

## 🔍 Monitoring & Observability

### Application Monitoring
```typescript
interface MonitoringStack {
  // Error Tracking (Sentry)
  errorTracking: {
    jsErrors: 'Real-time error capture';
    performanceIssues: 'Slow queries & API calls';
    userFeedback: 'Error context from users';
  };
  
  // Performance Monitoring
  performance: {
    webVitals: 'Core Web Vitals tracking';
    apiLatency: 'Response time monitoring';
    databasePerformance: 'Query optimization';
  };
  
  // Business Metrics
  businessMetrics: {
    userEngagement: 'DAU, MAU, retention';
    productMetrics: 'Views, favorites, conversions';
    chatMetrics: 'Message volume, response time';
  };
  
  // Infrastructure Monitoring
  infrastructure: {
    serverHealth: 'CPU, Memory, Disk usage';
    networkLatency: 'Regional performance';
    databaseHealth: 'Connection pool, query time';
  };
}
```

### Alerting System
```typescript
interface AlertingRules {
  // Critical Alerts (Immediate)
  critical: {
    serverDown: 'Any server unavailable > 1 minute';
    databaseDown: 'Database connection lost';
    errorRate: 'Error rate > 5% for 5 minutes';
  };
  
  // Warning Alerts (15 minutes)
  warning: {
    highLatency: 'API response time > 2 seconds';
    highCPU: 'CPU usage > 80% for 10 minutes';
    lowDiskSpace: 'Disk usage > 85%';
  };
  
  // Info Alerts (1 hour)
  info: {
    unusualTraffic: 'Traffic spike > 200% of normal';
    slowQueries: 'Database queries > 5 seconds';
    cacheHitRate: 'Cache hit rate < 80%';
  };
}
```

## 🚀 Deployment Architecture

### CI/CD Pipeline
```yaml
# .github/workflows/deploy.yml
name: Deploy HOT POP MART C2C
on:
  push:
    branches: [main, develop]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      - name: Install Dependencies
        run: npm ci
      - name: Run Tests
        run: npm test
      - name: Run E2E Tests
        run: npm run test:e2e
      - name: Security Audit
        run: npm audit --audit-level high
      - name: Code Quality Check
        run: npm run lint && npm run type-check

  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - name: Build Frontend
        run: npm run build
      - name: Build Admin Backend
        run: npm run build:admin
      - name: Optimize Images
        run: npm run optimize:images

  deploy-staging:
    needs: build
    if: github.ref == 'refs/heads/develop'
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to Staging
        run: |
          firebase use staging
          firebase deploy --only hosting,functions

  deploy-production:
    needs: build
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to Production
        run: |
          firebase use production
          firebase deploy --only hosting,functions
      - name: Update CDN Cache
        run: curl -X POST "$CDN_PURGE_URL"
      - name: Health Check
        run: npm run health-check:production
```

### Environment Configuration
```typescript
interface EnvironmentConfig {
  development: {
    apiUrl: 'http://localhost:3000/api';
    firebaseConfig: DevFirebaseConfig;
    redisUrl: 'redis://localhost:6379';
    logLevel: 'debug';
  };
  
  staging: {
    apiUrl: 'https://staging-api.hotpopmart.com/api';
    firebaseConfig: StagingFirebaseConfig;
    redisUrl: 'redis://staging-redis.com:6379';
    logLevel: 'info';
  };
  
  production: {
    apiUrl: 'https://api.hotpopmart.com/api';
    firebaseConfig: ProductionFirebaseConfig;
    redisUrl: 'redis://prod-redis.com:6379';
    logLevel: 'error';
  };
}
```

This technical architecture provides a comprehensive foundation for the HOT POP MART C2C marketplace, ensuring scalability, security, and maintainability while supporting all core features except payment processing.