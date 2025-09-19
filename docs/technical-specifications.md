# 📋 HOT POP MART C2C - Technical Specifications

## 🎯 System Requirements

### Performance Requirements
```yaml
Response Time:
  API Endpoints: < 200ms (95th percentile)
  Page Load Time: < 2 seconds (LCP)
  Search Results: < 500ms
  Real-time Chat: < 100ms latency
  Image Upload: < 5 seconds (10MB max)

Throughput:
  Concurrent Users: 10,000+
  API Requests: 1,000 RPS
  Chat Messages: 500 messages/second
  Search Queries: 200 queries/second
  File Uploads: 50 uploads/second

Availability:
  Uptime: 99.9% (8.76 hours downtime/year)
  Recovery Time: < 5 minutes
  Backup Frequency: Every 6 hours
  Data Retention: 7 years
```

### Scalability Requirements
```yaml
User Growth:
  Year 1: 100,000 users
  Year 2: 500,000 users
  Year 3: 1,000,000+ users

Data Growth:
  Products: 1M+ listings
  Messages: 10M+ messages/month
  Images: 100TB+ storage
  Analytics: 1B+ events/month

Geographic Distribution:
  Primary: Thailand, Vietnam
  Secondary: China, Japan
  Tertiary: Southeast Asia
```

## 🔧 Technical Stack Specifications

### Frontend Technology Stack
```typescript
// Next.js 14 Configuration
const nextConfig = {
  experimental: {
    appDir: true,
    serverComponentsExternalPackages: ['@firebase/app']
  },
  images: {
    domains: ['firebasestorage.googleapis.com', 'flagcdn.com'],
    formats: ['image/webp', 'image/avif'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384]
  },
  i18n: {
    locales: ['th', 'en', 'zh', 'ja', 'vi', 'ar'],
    defaultLocale: 'th',
    localeDetection: true
  },
  pwa: {
    dest: 'public',
    register: true,
    skipWaiting: true,
    runtimeCaching: [
      {
        urlPattern: /^https:\/\/firebasestorage\.googleapis\.com/,
        handler: 'CacheFirst',
        options: {
          cacheName: 'firebase-images',
          expiration: {
            maxEntries: 1000,
            maxAgeSeconds: 30 * 24 * 60 * 60 // 30 days
          }
        }
      }
    ]
  }
};

// TypeScript Configuration
interface TypeScriptConfig {
  strict: true;
  noImplicitAny: true;
  strictNullChecks: true;
  noImplicitReturns: true;
  noFallthroughCasesInSwitch: true;
  moduleResolution: 'node';
  esModuleInterop: true;
  allowSyntheticDefaultImports: true;
  target: 'ES2020';
  lib: ['ES2020', 'DOM', 'DOM.Iterable'];
}

// Tailwind CSS Configuration
const tailwindConfig = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
    './app/**/*.{js,ts,jsx,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#fef2f2',
          500: '#ef4444',
          600: '#dc2626',
          700: '#b91c1c'
        },
        secondary: {
          50: '#f8fafc',
          500: '#64748b',
          600: '#475569',
          700: '#334155'
        }
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Thai', 'system-ui', 'sans-serif']
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'bounce-gentle': 'bounceGentle 2s infinite'
      }
    }
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/typography'),
    require('@tailwindcss/aspect-ratio')
  ]
};
```

### Backend Technology Stack
```typescript
// Node.js Express Configuration
interface ServerConfig {
  port: number;
  cors: {
    origin: string[];
    credentials: boolean;
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'];
  };
  rateLimit: {
    windowMs: 15 * 60 * 1000; // 15 minutes
    max: 100; // requests per window
    standardHeaders: true;
    legacyHeaders: false;
  };
  compression: {
    level: 6;
    threshold: 1024;
  };
  helmet: {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"];
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"];
        fontSrc: ["'self'", "https://fonts.gstatic.com"];
        imgSrc: ["'self'", "data:", "https://firebasestorage.googleapis.com"];
        scriptSrc: ["'self'"];
      }
    };
  };
}

// Firebase Functions Configuration
const functionsConfig = {
  runtime: 'nodejs18',
  memory: '1GB',
  timeout: 60,
  regions: ['asia-southeast1', 'asia-east1'],
  environment: {
    NODE_ENV: 'production',
    LOG_LEVEL: 'info'
  }
};
```

### Database Specifications
```typescript
// Firestore Configuration
interface FirestoreConfig {
  // Collection Structure
  collections: {
    users: {
      indexes: [
        { fields: ['email'], unique: true },
        { fields: ['createdAt', 'status'] },
        { fields: ['location.province', 'isActive'] }
      ];
      rules: {
        read: 'request.auth != null && request.auth.uid == resource.id';
        write: 'request.auth != null && request.auth.uid == resource.id';
      };
    };
    
    products: {
      indexes: [
        { fields: ['sellerId', 'status', 'createdAt'] },
        { fields: ['category', 'subcategory', 'price'] },
        { fields: ['location.province', 'status', 'createdAt'] },
        { fields: ['searchKeywords', 'status'] }
      ];
      rules: {
        read: 'resource.data.status == "active"';
        write: 'request.auth != null && request.auth.uid == resource.data.sellerId';
      };
    };
    
    conversations: {
      indexes: [
        { fields: ['participants', 'lastMessageAt'] },
        { fields: ['productId', 'createdAt'] }
      ];
      rules: {
        read: 'request.auth != null && request.auth.uid in resource.data.participants';
        write: 'request.auth != null && request.auth.uid in resource.data.participants';
      };
    };
  };
  
  // Performance Settings
  settings: {
    cacheSizeBytes: 100 * 1024 * 1024; // 100MB
    persistenceEnabled: true;
    experimentalForceLongPolling: false;
  };
}

// Redis Configuration
interface RedisConfig {
  host: string;
  port: 6379;
  password: string;
  db: 0;
  retryDelayOnFailover: 100;
  maxRetriesPerRequest: 3;
  lazyConnect: true;
  keepAlive: 30000;
  
  // Cache Strategies
  cacheStrategies: {
    userProfile: {
      ttl: 3600; // 1 hour
      strategy: 'write-through';
    };
    productList: {
      ttl: 1800; // 30 minutes
      strategy: 'cache-aside';
    };
    searchResults: {
      ttl: 900; // 15 minutes
      strategy: 'cache-aside';
    };
    sessionData: {
      ttl: 86400; // 24 hours
      strategy: 'write-through';
    };
  };
}
```

## 🔐 Security Specifications

### Authentication & Authorization
```typescript
// JWT Configuration
interface JWTConfig {
  accessToken: {
    secret: string;
    expiresIn: '15m';
    algorithm: 'HS256';
    issuer: 'hotpopmart.com';
    audience: 'hotpopmart-users';
  };
  
  refreshToken: {
    secret: string;
    expiresIn: '7d';
    algorithm: 'HS256';
  };
  
  // Token Payload Structure
  payload: {
    sub: string; // User ID
    email: string;
    role: UserRole;
    permissions: Permission[];
    iat: number;
    exp: number;
    jti: string; // Token ID for revocation
  };
}

// Role-Based Access Control
interface RBACConfig {
  roles: {
    user: {
      permissions: [
        'product:read',
        'product:create',
        'product:update:own',
        'chat:read:own',
        'chat:write:own',
        'profile:read:own',
        'profile:update:own'
      ];
    };
    
    moderator: {
      permissions: [
        ...userPermissions,
        'product:moderate',
        'user:moderate',
        'chat:moderate',
        'report:read',
        'report:update'
      ];
    };
    
    admin: {
      permissions: [
        ...moderatorPermissions,
        'user:read:all',
        'user:update:all',
        'analytics:read',
        'system:configure'
      ];
    };
  };
  
  // Resource-based permissions
  resources: {
    product: {
      read: 'public or owner or admin';
      create: 'authenticated';
      update: 'owner or admin';
      delete: 'owner or admin';
      moderate: 'moderator or admin';
    };
    
    conversation: {
      read: 'participant or admin';
      create: 'authenticated';
      update: 'participant or admin';
      delete: 'admin';
    };
  };
}
```

### Data Validation & Sanitization
```typescript
// Input Validation Schemas
interface ValidationSchemas {
  user: {
    register: {
      email: 'email|required|max:255';
      password: 'string|min:8|max:128|regex:/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/';
      name: 'string|required|min:2|max:100|alpha_spaces';
      phone: 'string|required|regex:/^[+]?[0-9]{10,15}$/';
    };
    
    profile: {
      name: 'string|min:2|max:100|alpha_spaces';
      bio: 'string|max:500';
      location: 'object|required';
      avatar: 'file|image|max:5MB|dimensions:min_width=100,min_height=100';
    };
  };
  
  product: {
    create: {
      title: 'string|required|min:5|max:200';
      description: 'string|required|min:20|max:2000';
      price: 'numeric|required|min:1|max:1000000';
      category: 'string|required|in:collectibles,figures,plushies,accessories';
      condition: 'string|required|in:new,used,refurbished';
      images: 'array|required|min:1|max:10';
      'images.*': 'file|image|max:10MB|dimensions:min_width=400,min_height=400';
    };
  };
  
  chat: {
    message: {
      content: 'string|required|min:1|max:1000';
      type: 'string|required|in:text,image,offer';
      attachments: 'array|max:5';
      'attachments.*': 'file|max:20MB|mimes:jpg,png,pdf,doc,docx';
    };
    
    offer: {
      productId: 'string|required|exists:products,id';
      amount: 'numeric|required|min:1';
      message: 'string|max:500';
      expiresAt: 'date|after:now|before:+7 days';
    };
  };
}

// Content Moderation
interface ModerationConfig {
  textModeration: {
    profanityFilter: true;
    spamDetection: true;
    languageDetection: true;
    sentimentAnalysis: true;
    
    rules: {
      profanity: 'block';
      spam: 'flag';
      hate_speech: 'block';
      personal_info: 'flag';
    };
  };
  
  imageModeration: {
    adultContent: 'block';
    violence: 'block';
    drugs: 'block';
    weapons: 'block';
    
    aiModeration: {
      provider: 'Google Vision API';
      confidence: 0.8;
      fallback: 'human_review';
    };
  };
}
```

## 📊 API Specifications

### RESTful API Design
```typescript
// API Versioning & Structure
interface APIStructure {
  baseUrl: 'https://api.hotpopmart.com';
  version: 'v1';
  
  // Standard Response Format
  response: {
    success: boolean;
    data?: any;
    error?: {
      code: string;
      message: string;
      details?: any;
    };
    meta?: {
      pagination?: PaginationMeta;
      timestamp: string;
      requestId: string;
    };
  };
  
  // HTTP Status Codes
  statusCodes: {
    200: 'OK - Request successful';
    201: 'Created - Resource created successfully';
    400: 'Bad Request - Invalid request data';
    401: 'Unauthorized - Authentication required';
    403: 'Forbidden - Insufficient permissions';
    404: 'Not Found - Resource not found';
    409: 'Conflict - Resource already exists';
    422: 'Unprocessable Entity - Validation failed';
    429: 'Too Many Requests - Rate limit exceeded';
    500: 'Internal Server Error - Server error';
  };
}

// API Endpoints Specification
interface APIEndpoints {
  // Authentication
  auth: {
    'POST /auth/register': {
      body: RegisterRequest;
      response: AuthResponse;
      rateLimit: '5 requests/minute';
    };
    
    'POST /auth/login': {
      body: LoginRequest;
      response: AuthResponse;
      rateLimit: '10 requests/minute';
    };
    
    'POST /auth/refresh': {
      body: RefreshTokenRequest;
      response: TokenResponse;
      rateLimit: '20 requests/minute';
    };
    
    'POST /auth/logout': {
      headers: { Authorization: 'Bearer <token>' };
      response: SuccessResponse;
    };
  };
  
  // User Management
  users: {
    'GET /users/profile': {
      headers: { Authorization: 'Bearer <token>' };
      response: UserProfile;
    };
    
    'PUT /users/profile': {
      headers: { Authorization: 'Bearer <token>' };
      body: UpdateProfileRequest;
      response: UserProfile;
    };
    
    'POST /users/avatar': {
      headers: { Authorization: 'Bearer <token>' };
      body: FormData; // multipart/form-data
      response: { avatarUrl: string };
    };
    
    'GET /users/:userId/public': {
      response: PublicUserProfile;
      cache: '5 minutes';
    };
  };
  
  // Product Management
  products: {
    'GET /products': {
      query: ProductFilters;
      response: PaginatedProducts;
      cache: '2 minutes';
    };
    
    'GET /products/:id': {
      response: ProductDetails;
      cache: '5 minutes';
    };
    
    'POST /products': {
      headers: { Authorization: 'Bearer <token>' };
      body: CreateProductRequest;
      response: Product;
    };
    
    'PUT /products/:id': {
      headers: { Authorization: 'Bearer <token>' };
      body: UpdateProductRequest;
      response: Product;
    };
    
    'DELETE /products/:id': {
      headers: { Authorization: 'Bearer <token>' };
      response: SuccessResponse;
    };
    
    'POST /products/:id/images': {
      headers: { Authorization: 'Bearer <token>' };
      body: FormData;
      response: { imageUrls: string[] };
    };
  };
  
  // Search
  search: {
    'GET /search/products': {
      query: SearchQuery;
      response: SearchResults;
      cache: '1 minute';
    };
    
    'GET /search/suggestions': {
      query: { q: string };
      response: { suggestions: string[] };
      cache: '5 minutes';
    };
  };
  
  // Chat & Messaging
  chat: {
    'GET /conversations': {
      headers: { Authorization: 'Bearer <token>' };
      response: ConversationList;
    };
    
    'POST /conversations': {
      headers: { Authorization: 'Bearer <token>' };
      body: CreateConversationRequest;
      response: Conversation;
    };
    
    'GET /conversations/:id/messages': {
      headers: { Authorization: 'Bearer <token>' };
      query: PaginationQuery;
      response: MessageList;
    };
    
    'POST /conversations/:id/messages': {
      headers: { Authorization: 'Bearer <token>' };
      body: SendMessageRequest;
      response: Message;
    };
  };
}
```

### WebSocket Specifications
```typescript
// WebSocket Events
interface WebSocketEvents {
  // Connection Events
  connection: {
    'connect': {
      payload: { userId: string; token: string };
      response: { status: 'connected'; userId: string };
    };
    
    'disconnect': {
      payload: { reason: string };
    };
  };
  
  // Chat Events
  chat: {
    'join_conversation': {
      payload: { conversationId: string };
      response: { status: 'joined'; conversationId: string };
    };
    
    'leave_conversation': {
      payload: { conversationId: string };
    };
    
    'send_message': {
      payload: SendMessagePayload;
      response: Message;
      broadcast: 'conversation_participants';
    };
    
    'message_received': {
      payload: Message;
      target: 'conversation_participants';
    };
    
    'typing_start': {
      payload: { conversationId: string; userId: string };
      broadcast: 'conversation_participants';
    };
    
    'typing_stop': {
      payload: { conversationId: string; userId: string };
      broadcast: 'conversation_participants';
    };
  };
  
  // Notification Events
  notifications: {
    'new_notification': {
      payload: Notification;
      target: 'specific_user';
    };
    
    'notification_read': {
      payload: { notificationId: string };
    };
  };
  
  // Real-time Updates
  updates: {
    'product_updated': {
      payload: { productId: string; changes: Partial<Product> };
      target: 'interested_users';
    };
    
    'user_online': {
      payload: { userId: string; status: 'online' | 'offline' };
      broadcast: 'user_contacts';
    };
  };
}

// WebSocket Configuration
interface WebSocketConfig {
  server: {
    port: 3001;
    cors: {
      origin: ['https://hotpopmart.com', 'https://www.hotpopmart.com'];
      credentials: true;
    };
    
    // Connection limits
    maxConnections: 10000;
    connectionTimeout: 30000;
    heartbeatInterval: 25000;
    
    // Message limits
    maxMessageSize: 1024 * 1024; // 1MB
    messageRateLimit: 100; // messages per minute
  };
  
  client: {
    reconnection: true;
    reconnectionAttempts: 5;
    reconnectionDelay: 1000;
    reconnectionDelayMax: 5000;
    timeout: 20000;
  };
}
```

## 🎨 UI/UX Specifications

### Design System
```typescript
// Color Palette
interface ColorSystem {
  primary: {
    50: '#fef2f2';   // Light backgrounds
    100: '#fee2e2';  // Hover states
    200: '#fecaca';  // Borders
    300: '#fca5a5';  // Disabled states
    400: '#f87171';  // Secondary actions
    500: '#ef4444';  // Primary actions
    600: '#dc2626';  // Hover primary
    700: '#b91c1c';  // Active primary
    800: '#991b1b';  // Dark mode
    900: '#7f1d1d';  // Darkest
  };
  
  neutral: {
    50: '#f8fafc';   // Page backgrounds
    100: '#f1f5f9';  // Card backgrounds
    200: '#e2e8f0';  // Borders
    300: '#cbd5e1';  // Placeholders
    400: '#94a3b8';  // Disabled text
    500: '#64748b';  // Secondary text
    600: '#475569';  // Primary text
    700: '#334155';  // Headings
    800: '#1e293b';  // Dark mode text
    900: '#0f172a';  // Darkest text
  };
  
  semantic: {
    success: '#10b981';  // Green
    warning: '#f59e0b';  // Amber
    error: '#ef4444';    // Red
    info: '#3b82f6';     // Blue
  };
}

// Typography Scale
interface TypographySystem {
  fontFamily: {
    sans: ['Inter', 'Noto Sans Thai', 'system-ui', 'sans-serif'];
    mono: ['JetBrains Mono', 'Menlo', 'Monaco', 'monospace'];
  };
  
  fontSize: {
    xs: '0.75rem';    // 12px
    sm: '0.875rem';   // 14px
    base: '1rem';     // 16px
    lg: '1.125rem';   // 18px
    xl: '1.25rem';    // 20px
    '2xl': '1.5rem';  // 24px
    '3xl': '1.875rem'; // 30px
    '4xl': '2.25rem'; // 36px
    '5xl': '3rem';    // 48px
  };
  
  fontWeight: {
    light: 300;
    normal: 400;
    medium: 500;
    semibold: 600;
    bold: 700;
    extrabold: 800;
  };
  
  lineHeight: {
    tight: 1.25;
    snug: 1.375;
    normal: 1.5;
    relaxed: 1.625;
    loose: 2;
  };
}

// Spacing System
interface SpacingSystem {
  spacing: {
    0: '0px';
    1: '0.25rem';  // 4px
    2: '0.5rem';   // 8px
    3: '0.75rem';  // 12px
    4: '1rem';     // 16px
    5: '1.25rem';  // 20px
    6: '1.5rem';   // 24px
    8: '2rem';     // 32px
    10: '2.5rem';  // 40px
    12: '3rem';    // 48px
    16: '4rem';    // 64px
    20: '5rem';    // 80px
    24: '6rem';    // 96px
  };
  
  borderRadius: {
    none: '0px';
    sm: '0.125rem';   // 2px
    base: '0.25rem';  // 4px
    md: '0.375rem';   // 6px
    lg: '0.5rem';     // 8px
    xl: '0.75rem';    // 12px
    '2xl': '1rem';    // 16px
    full: '9999px';
  };
}
```

### Component Specifications
```typescript
// Button Component
interface ButtonSpecs {
  variants: {
    primary: {
      background: 'bg-red-600 hover:bg-red-700';
      text: 'text-white';
      border: 'border-transparent';
      shadow: 'shadow-sm hover:shadow-md';
    };
    
    secondary: {
      background: 'bg-white hover:bg-gray-50';
      text: 'text-gray-700';
      border: 'border-gray-300';
      shadow: 'shadow-sm';
    };
    
    outline: {
      background: 'bg-transparent hover:bg-red-50';
      text: 'text-red-600 hover:text-red-700';
      border: 'border-red-600';
      shadow: 'none';
    };
  };
  
  sizes: {
    sm: 'px-3 py-1.5 text-sm';
    md: 'px-4 py-2 text-base';
    lg: 'px-6 py-3 text-lg';
    xl: 'px-8 py-4 text-xl';
  };
  
  states: {
    default: 'cursor-pointer transition-all duration-200';
    hover: 'transform hover:scale-105';
    active: 'transform active:scale-95';
    disabled: 'opacity-50 cursor-not-allowed';
    loading: 'cursor-wait';
  };
}

// Input Component
interface InputSpecs {
  variants: {
    default: {
      background: 'bg-white';
      border: 'border-gray-300 focus:border-red-500';
      text: 'text-gray-900 placeholder-gray-400';
      ring: 'focus:ring-2 focus:ring-red-500/20';
    };
    
    error: {
      background: 'bg-white';
      border: 'border-red-300 focus:border-red-500';
      text: 'text-gray-900';
      ring: 'focus:ring-2 focus:ring-red-500/20';
    };
  };
  
  sizes: {
    sm: 'px-3 py-1.5 text-sm';
    md: 'px-4 py-2 text-base';
    lg: 'px-4 py-3 text-lg';
  };
  
  types: {
    text: 'Standard text input';
    email: 'Email validation';
    password: 'Password with toggle visibility';
    number: 'Numeric input with step controls';
    tel: 'Phone number input';
    search: 'Search input with clear button';
    textarea: 'Multi-line text input';
  };
}

// Card Component
interface CardSpecs {
  variants: {
    default: {
      background: 'bg-white';
      border: 'border border-gray-200';
      shadow: 'shadow-sm hover:shadow-md';
      radius: 'rounded-lg';
    };
    
    elevated: {
      background: 'bg-white';
      border: 'border-0';
      shadow: 'shadow-lg hover:shadow-xl';
      radius: 'rounded-xl';
    };
    
    outlined: {
      background: 'bg-white';
      border: 'border-2 border-gray-200';
      shadow: 'shadow-none hover:shadow-sm';
      radius: 'rounded-lg';
    };
  };
  
  padding: {
    sm: 'p-4';
    md: 'p-6';
    lg: 'p-8';
  };
  
  interactions: {
    clickable: 'cursor-pointer transition-all duration-200 hover:scale-[1.02]';
    static: 'cursor-default';
  };
}
```

### Responsive Design Specifications
```typescript
// Breakpoint System
interface ResponsiveBreakpoints {
  sm: '640px';   // Mobile landscape
  md: '768px';   // Tablet portrait
  lg: '1024px';  // Tablet landscape / Small desktop
  xl: '1280px';  // Desktop
  '2xl': '1536px'; // Large desktop
}

// Grid System
interface GridSystem {
  container: {
    sm: 'max-w-screen-sm';    // 640px
    md: 'max-w-screen-md';    // 768px
    lg: 'max-w-screen-lg';    // 1024px
    xl: 'max-w-screen-xl';    // 1280px
    '2xl': 'max-w-screen-2xl'; // 1536px
  };
  
  columns: {
    1: 'grid-cols-1';
    2: 'grid-cols-2';
    3: 'grid-cols-3';
    4: 'grid-cols-4';
    6: 'grid-cols-6';
    12: 'grid-cols-12';
  };
  
  gaps: {
    sm: 'gap-2';   // 8px
    md: 'gap-4';   // 16px
    lg: 'gap-6';   // 24px
    xl: 'gap-8';   // 32px
  };
}

// Mobile-First Approach
interface MobileFirstSpecs {
  // Base styles (mobile)
  base: {
    fontSize: 'text-sm';
    padding: 'p-4';
    margin: 'm-2';
    grid: 'grid-cols-1';
  };
  
  // Tablet styles
  tablet: {
    fontSize: 'md:text-base';
    padding: 'md:p-6';
    margin: 'md:m-4';
    grid: 'md:grid-cols-2';
  };
  
  // Desktop styles
  desktop: {
    fontSize: 'lg:text-lg';
    padding: 'lg:p-8';
    margin: 'lg:m-6';
    grid: 'lg:grid-cols-3';
  };
}
```

## 🔍 Testing Specifications

### Testing Strategy
```typescript
// Unit Testing (Jest + React Testing Library)
interface UnitTestSpecs {
  coverage: {
    statements: 90;
    branches: 85;
    functions: 90;
    lines: 90;
  };
  
  testTypes: {
    components: 'Render, props, events, accessibility';
    hooks: 'State changes, side effects, cleanup';
    utils: 'Pure functions, edge cases, error handling';
    services: 'API calls, data transformation, caching';
  };
  
  mockingStrategy: {
    externalAPIs: 'Mock all external API calls';
    firebase: 'Use Firebase emulator for tests';
    localStorage: 'Mock browser storage APIs';
    websockets: 'Mock WebSocket connections';
  };
}

// Integration Testing
interface IntegrationTestSpecs {
  apiTesting: {
    tool: 'Supertest + Jest';
    coverage: 'All API endpoints';
    scenarios: [
      'Happy path flows',
      'Error handling',
      'Authentication/Authorization',
      'Rate limiting',
      'Data validation'
    ];
  };
  
  databaseTesting: {
    tool: 'Firebase Emulator';
    scenarios: [
      'CRUD operations',
      'Query performance',
      'Security rules',
      'Data consistency'
    ];
  };
}

// End-to-End Testing (Playwright)
interface E2ETestSpecs {
  browsers: ['Chromium', 'Firefox', 'Safari'];
  devices: ['Desktop', 'Tablet', 'Mobile'];
  
  criticalPaths: [
    'User registration and login',
    'Product listing creation',
    'Product search and filtering',
    'Chat conversation flow',
    'Offer negotiation process',
    'Profile management'
  ];
  
  performance: {
    pageLoadTime: '< 3 seconds';
    interactionDelay: '< 500ms';
    memoryUsage: '< 100MB per tab';
  };
}

// Performance Testing
interface PerformanceTestSpecs {
  loadTesting: {
    tool: 'Artillery.js';
    scenarios: {
      normalLoad: '100 concurrent users for 10 minutes';
      peakLoad: '500 concurrent users for 5 minutes';
      stressTest: '1000 concurrent users until failure';
    };
  };
  
  metrics: {
    responseTime: 'p95 < 500ms, p99 < 1000ms';
    throughput: '> 100 requests/second';
    errorRate: '< 0.1%';
    availability: '> 99.9%';
  };
}
```

This comprehensive technical specification provides detailed requirements and configurations for building a robust, scalable, and maintainable HOT POP MART C2C marketplace platform.