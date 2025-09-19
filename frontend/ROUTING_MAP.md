# 🗂️ C2C Frontend - Page Routing Structure

## ✅ Current Routing Map (After fixing duplicates)

```
pages/
├── _app.tsx                 → App wrapper (all pages)
├── _error.tsx              → Error handling 
├── 404.tsx                 → 404 Not Found page
├── index.tsx               → Homepage (/)
├── create-listing.tsx      → Create new listing (/create-listing)
├── my-products.tsx         → User's products (/my-products)
├── profile.tsx             → User profile (/profile)
├── 
├── favorites/
│   └── index.tsx           → Favorites page (/favorites)
├── 
├── products/
│   ├── index.tsx           → Products listing (/products)
│   └── [id].tsx            → Product detail (/products/[id])
├── 
├── edit-listing/
│   └── [id].tsx            → Edit listing (/edit-listing/[id])
├── 
├── chat/
│   └── index.tsx           → Chat page (/chat)
├── 
├── news/
│   └── index.tsx           → News page (/news)
└── 
└── admin/
    ├── index.tsx           → Admin home (/admin)
    ├── login.tsx           → Admin login (/admin/login)
    └── dashboard.tsx       → Admin dashboard (/admin/dashboard)
```

## 🔧 Fixed Issues:

### ❌ Removed Duplicates:
- **DELETED**: `pages/favorites.tsx` (simple version)
- **KEPT**: `pages/favorites/index.tsx` (full-featured version)

### ✅ Current URL Routes:
- `/` → Homepage with products
- `/favorites` → User favorites (with filtering, sorting)
- `/products` → Products listing
- `/products/[id]` → Product detail page
- `/create-listing` → Create new product listing
- `/edit-listing/[id]` → Edit existing listing
- `/my-products` → User's own products
- `/profile` → User profile settings
- `/chat` → Chat/messaging interface
- `/news` → News and updates
- `/admin` → Admin panel home
- `/admin/login` → Admin authentication
- `/admin/dashboard` → Admin analytics

## 📝 Notes:
- All routes now work properly without conflicts
- Next.js will no longer show duplicate page warnings
- Each route has a single, well-defined component
