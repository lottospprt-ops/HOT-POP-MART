# 🚀 Deployment Guide

## Prerequisites

- Node.js 18+ and npm 9+
- Firebase CLI installed globally
- Vercel CLI (for frontend deployment)
- Docker (optional, for containerized deployment)

## Environment Setup

### 1. Firebase Configuration

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login to Firebase
firebase login

# Initialize Firebase project
firebase init
```

### 2. Environment Variables

Create `.env.local` files in respective directories:

#### Frontend (.env.local)
```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
NEXT_PUBLIC_API_URL=https://your-api-domain.com
NEXT_PUBLIC_ADMIN_API_URL=https://your-admin-api.com
NEXT_PUBLIC_ENVIRONMENT=production
```

#### Admin Backend (.env)
```env
NODE_ENV=production
PORT=3001
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxx@your-project.iam.gserviceaccount.com
JWT_SECRET=your_super_secret_jwt_key
ALLOWED_ORIGINS=https://your-frontend-domain.com,https://admin.your-domain.com
DATABASE_URL=your_database_connection_string
REDIS_URL=redis://localhost:6379
```

## Deployment Steps

### 1. Frontend Deployment (Vercel)

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Build the application
npm run build

# Deploy to Vercel
vercel --prod

# Or using Vercel CLI with custom configuration
vercel deploy --prod --env NEXT_PUBLIC_FIREBASE_API_KEY=your_key
```

#### Vercel Configuration (vercel.json)
```json
{
  "version": 2,
  "builds": [
    {
      "src": "package.json",
      "use": "@vercel/next"
    }
  ],
  "routes": [
    {
      "src": "/api/admin/(.*)",
      "dest": "https://your-admin-api.herokuapp.com/api/$1"
    }
  ],
  "env": {
    "NEXT_PUBLIC_FIREBASE_API_KEY": "@firebase_api_key",
    "NEXT_PUBLIC_FIREBASE_PROJECT_ID": "@firebase_project_id"
  }
}
```

### 2. Admin Backend Deployment

#### Option A: Heroku Deployment

```bash
# Navigate to admin-backend directory
cd admin-backend

# Create Heroku app
heroku create your-app-name

# Set environment variables
heroku config:set NODE_ENV=production
heroku config:set FIREBASE_PROJECT_ID=your_project_id
heroku config:set JWT_SECRET=your_jwt_secret

# Deploy to Heroku
git push heroku main
```

#### Option B: Railway Deployment

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login to Railway
railway login

# Initialize project
railway init

# Deploy
railway up
```

#### Option C: Docker Deployment

```dockerfile
# Dockerfile for admin-backend
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3001

CMD ["npm", "start"]
```

```bash
# Build and deploy Docker container
docker build -t c2c-admin-backend .
docker run -p 3001:3001 --env-file .env c2c-admin-backend
```

### 3. Firebase Functions Deployment

```bash
# Navigate to firebase directory
cd firebase

# Install dependencies
cd functions && npm install && cd ..

# Deploy Firebase Functions
firebase deploy --only functions

# Deploy Firestore rules and indexes
firebase deploy --only firestore

# Deploy Storage rules
firebase deploy --only storage

# Deploy everything
firebase deploy
```

### 4. Database Setup

#### Firestore Indexes
```bash
# Deploy composite indexes
firebase deploy --only firestore:indexes
```

#### Initial Data Seeding
```bash
# Run data seeding script
node scripts/seedData.js
```

## Production Optimizations

### 1. Performance Monitoring

```javascript
// Add to frontend/_app.tsx
import { getCLS, getFID, getFCP, getLCP, getTTFB } from 'web-vitals';

function sendToAnalytics(metric) {
  // Send to your analytics service
  gtag('event', metric.name, {
    value: Math.round(metric.name === 'CLS' ? metric.value * 1000 : metric.value),
    event_label: metric.id,
    non_interaction: true,
  });
}

getCLS(sendToAnalytics);
getFID(sendToAnalytics);
getFCP(sendToAnalytics);
getLCP(sendToAnalytics);
getTTFB(sendToAnalytics);
```

### 2. CDN Configuration

```javascript
// next.config.js
module.exports = {
  images: {
    loader: 'cloudinary',
    path: 'https://res.cloudinary.com/your-cloud-name/image/fetch/',
  },
  assetPrefix: process.env.NODE_ENV === 'production' 
    ? 'https://cdn.your-domain.com' 
    : '',
};
```

### 3. Caching Strategy

```javascript
// Redis caching for admin backend
import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL);

// Cache frequently accessed data
export const cacheMiddleware = (duration = 300) => {
  return async (req, res, next) => {
    const key = `cache:${req.originalUrl}`;
    const cached = await redis.get(key);
    
    if (cached) {
      return res.json(JSON.parse(cached));
    }
    
    res.sendResponse = res.json;
    res.json = (body) => {
      redis.setex(key, duration, JSON.stringify(body));
      res.sendResponse(body);
    };
    
    next();
  };
};
```

## Security Checklist

### 1. Environment Security
- [ ] All sensitive data in environment variables
- [ ] No hardcoded secrets in code
- [ ] Environment variables properly configured in deployment platform
- [ ] Firebase security rules properly configured

### 2. API Security
- [ ] Rate limiting implemented
- [ ] CORS properly configured
- [ ] Input validation on all endpoints
- [ ] Authentication middleware on protected routes
- [ ] HTTPS enforced in production

### 3. Frontend Security
- [ ] Content Security Policy headers
- [ ] XSS protection enabled
- [ ] Secure cookies configuration
- [ ] Input sanitization implemented

## Monitoring & Logging

### 1. Error Tracking (Sentry)

```javascript
// Frontend error tracking
import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NODE_ENV,
});

// Backend error tracking
import * as Sentry from '@sentry/node';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
});
```

### 2. Performance Monitoring

```javascript
// Add performance monitoring
import { performance } from 'perf_hooks';

const performanceMiddleware = (req, res, next) => {
  const start = performance.now();
  
  res.on('finish', () => {
    const duration = performance.now() - start;
    console.log(`${req.method} ${req.path} - ${duration.toFixed(2)}ms`);
  });
  
  next();
};
```

## Backup Strategy

### 1. Database Backup

```bash
# Automated Firestore backup
gcloud firestore export gs://your-backup-bucket/$(date +%Y-%m-%d)
```

### 2. File Storage Backup

```bash
# Sync Firebase Storage to backup bucket
gsutil -m rsync -r -d gs://your-storage-bucket gs://your-backup-bucket
```

## Health Checks

### 1. Frontend Health Check

```javascript
// pages/api/health.js
export default function handler(req, res) {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version,
  });
}
```

### 2. Backend Health Check

```javascript
// Already implemented in server.ts
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
  });
});
```

## Rollback Strategy

### 1. Frontend Rollback
```bash
# Vercel rollback to previous deployment
vercel rollback [deployment-url]
```

### 2. Backend Rollback
```bash
# Heroku rollback
heroku rollback v123

# Railway rollback
railway rollback [deployment-id]
```

### 3. Database Rollback
```bash
# Restore from backup
gcloud firestore import gs://your-backup-bucket/2024-01-01
```

## Post-Deployment Verification

1. **Functionality Tests**
   - [ ] User registration/login works
   - [ ] Product creation/editing works
   - [ ] Chat system functional
   - [ ] Search and filtering works
   - [ ] Admin dashboard accessible

2. **Performance Tests**
   - [ ] Page load times < 3 seconds
   - [ ] API response times < 500ms
   - [ ] Image loading optimized
   - [ ] Mobile performance acceptable

3. **Security Tests**
   - [ ] Authentication working properly
   - [ ] Authorization rules enforced
   - [ ] Rate limiting active
   - [ ] HTTPS redirects working

4. **Monitoring Setup**
   - [ ] Error tracking active
   - [ ] Performance monitoring enabled
   - [ ] Log aggregation working
   - [ ] Alerts configured