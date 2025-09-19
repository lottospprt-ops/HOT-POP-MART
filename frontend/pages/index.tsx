import Head from 'next/head';
import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/router';
import { Header } from '../components/ui/Header';
import { ProductGrid } from '../components/product/ProductGrid';
import { LoginModal } from '../components/auth/LoginModal';
import { RegisterModal } from '../components/auth/RegisterModal';
import { Product } from '../../shared/types';
import { useTranslation } from '../lib/translations';
import { useAuth } from '../contexts/AuthContext';
import { useSearch } from '../contexts/SearchContext';
import { db } from '../lib/firebase';
import { collection, query, orderBy, limit, onSnapshot, where, doc, getDoc } from 'firebase/firestore';

// Custom event type
declare global {
  interface WindowEventMap {
    favoritesChanged: CustomEvent<{ productId: string; isFavorited: boolean }>;
  }
}

// Static date to prevent re-renders
const staticDate = new Date('2024-01-01');

export default function Home() {
  const router = useRouter();
  const { t } = useTranslation(router.locale);
  const { user, loading } = useAuth();
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [realProducts, setRealProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [favoritesCount, setFavoritesCount] = useState(0);
  const [userFavorites, setUserFavorites] = useState<string[]>([]);
  
  // Load favorites count and list
  useEffect(() => {
    if (!user) {
      setFavoritesCount(0);
      setUserFavorites([]);
      return;
    }
    
    const loadUserFavorites = async () => {
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          const favorites = userData.favorites || [];
          setFavoritesCount(favorites.length);
          setUserFavorites(favorites);
        }
      } catch (error) {
        console.error('Error loading favorites:', error);
      }
    };
    
    loadUserFavorites();
    
    // Listen for favorites changes from other pages
    const handleFavoritesChange = (event: CustomEvent) => {
      const { productId, isFavorited } = event.detail;
      if (isFavorited) {
        setUserFavorites(prev => [...prev, productId]);
        setFavoritesCount(prev => prev + 1);
      } else {
        setUserFavorites(prev => prev.filter(id => id !== productId));
        setFavoritesCount(prev => prev - 1);
      }
    };
    
    window.addEventListener('favoritesChanged', handleFavoritesChange as EventListener);
    
    return () => {
      window.removeEventListener('favoritesChanged', handleFavoritesChange as EventListener);
    };
  }, [user]);
  
  // Load real products from Firestore
  useEffect(() => {
    const q = query(
      collection(db, 'products'),
      orderBy('createdAt', 'desc'),
      limit(20)
    );

    const unsubscribe = onSnapshot(q, 
      (querySnapshot) => {
        const products: Product[] = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          // Filter active products on client side
          if (data.status === 'active') {
            products.push({
              id: doc.id,
              ...data,
              createdAt: data.createdAt?.toDate() || new Date(),
              updatedAt: data.updatedAt?.toDate() || new Date()
            } as Product);
          }
        });
        console.log('Loaded products:', products.length);
        setRealProducts(products);
        setLoadingProducts(false);
      },
      (error) => {
        console.error('Firestore error:', error);
        // Fallback: try without orderBy
        const simpleQuery = query(
          collection(db, 'products'),
          limit(20)
        );
        
        onSnapshot(simpleQuery, (snapshot) => {
          const products: Product[] = [];
          snapshot.forEach((doc) => {
            const data = doc.data();
            // Filter active products on client side
            if (data.status === 'active') {
              products.push({
                id: doc.id,
                ...data,
                createdAt: data.createdAt?.toDate() || new Date(),
                updatedAt: data.updatedAt?.toDate() || new Date()
              } as Product);
            }
          });
          console.log('Fallback loaded products:', products.length);
          setRealProducts(products);
          setLoadingProducts(false);
        });
      }
    );

    return () => unsubscribe();
  }, []);
  
  // Calculate recommended products based on views, favorites, and price
  const recommendedProducts = useMemo(() => {
    if (realProducts.length === 0) return [];
    
    return [...realProducts]
      .sort((a, b) => {
        // Primary sort: Views (descending)
        const viewsDiff = (b?.analytics?.views || 0) - (a?.analytics?.views || 0);
        if (viewsDiff !== 0) return viewsDiff;
        
        // Secondary sort: Favorites (descending)
        const favoritesDiff = (b?.analytics?.favorites || 0) - (a?.analytics?.favorites || 0);
        if (favoritesDiff !== 0) return favoritesDiff;
        
        // Tertiary sort: Price (ascending - lowest price first)
        return (a?.pricing?.price || 0) - (b?.pricing?.price || 0);
      })
      .slice(0, 8); // Take top 8 recommended products
  }, [realProducts]);
  
  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % 3);
  };
  
  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + 3) % 3);
  };
  
  useEffect(() => {
    const interval = setInterval(nextSlide, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="bg-white text-gray-800">
      <Head>
        <title>HOT POP MART Thailand - C2C Marketplace</title>
        <meta name="description" content="ซื้อขายตุ๊กตาและของสะสม HOT POP MART" />
      </Head>

      {/* Top Banner */}
      <div className="bg-gradient-to-r from-red-600 to-red-700 text-white text-center py-2 px-4 text-sm font-medium">
        {t('banner.freeShipping')} <a href="#" className="underline">{t('banner.shopNow')}</a>
      </div>

      <Header 
        onLoginClick={() => setShowLoginModal(true)} 
        favoritesCount={favoritesCount}
        onAdvancedSearch={(filters?: any) => {
          if (filters && Object.keys(filters || {}).length > 0) {
            const query: any = {};
            if (filters.minPrice) query.minPrice = String(filters.minPrice);
            if (filters.maxPrice !== undefined) query.maxPrice = String(filters.maxPrice);
            if (filters.categories && filters.categories.length) query.categories = filters.categories.join(',');
            if (filters.conditions && filters.conditions.length) query.conditions = filters.conditions.join(',');
            if (filters.provinces && filters.provinces.length) query.provinces = filters.provinces.join(',');
            if (filters.minRating) query.minRating = String(filters.minRating);
            router.push({ pathname: '/products', query });
          } else {
            router.push('/products');
          }
        }}
      />

      {/* Banner Carousel */}
      <div className="max-w-6xl mx-auto my-4 sm:my-6 px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-xl">
          <div className="flex transition-transform duration-500 ease-in-out" style={{transform: `translateX(-${currentSlide * 100}%)`}}>
            <div className="w-full flex-shrink-0">
              <img 
                src="https://global-static.popmart.com/globalAdmin/1756266973316____pc____.jpg?x-oss-process=image/format,webp" 
                alt="แบนเนอร์โปรโมชั่น 1" 
                className="w-full h-48 sm:h-64 lg:h-96 object-cover"
              />
            </div>
            <div className="w-full flex-shrink-0">
              <img 
                src="https://global-static.popmart.com/globalAdmin/1756264004571____pc____.jpg?x-oss-process=image/format,webp" 
                alt="แบนเนอร์โปรโมชั่น 2" 
                className="w-full h-48 sm:h-64 lg:h-96 object-cover"
              />
            </div>
            <div className="w-full flex-shrink-0">
              <img 
                src="https://global-static.popmart.com/globalAdmin/1755771409592____pc____.jpg?x-oss-process=image/format,webp" 
                alt="แบนเนอร์โปรโมชั่น 3" 
                className="w-full h-48 sm:h-64 lg:h-96 object-cover"
              />
            </div>
          </div>
          
          {/* Navigation Arrows */}
          <button 
            onClick={prevSlide}
            className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white text-gray-800 p-2 rounded-full shadow-lg transition-all"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"/>
            </svg>
          </button>
          <button 
            onClick={nextSlide}
            className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white text-gray-800 p-2 rounded-full shadow-lg transition-all"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/>
            </svg>
          </button>
          
          {/* Dots Indicator */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex space-x-2">
            {[0, 1, 2].map((index) => (
              <button
                key={index}
                onClick={() => setCurrentSlide(index)}
                className={`w-3 h-3 rounded-full transition-all ${
                  currentSlide === index ? 'bg-white' : 'bg-white/50'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {loadingProducts ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
          <p className="text-gray-600">กำลังโหลดสินค้า...</p>
        </div>
      ) : realProducts.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-600 mb-4">ยังไม่มีสินค้าในระบบ</p>
          <p className="text-sm text-gray-500">กรุณาเพิ่มสินค้าใหม่เพื่อแสดงในหน้าหลัก</p>
        </div>
      ) : (
        <>
          <ProductGrid 
            title={t('home.recommended')} 
            products={recommendedProducts.slice(0, 5)} 
            id="recommended-products" 
            user={user} 
            userFavorites={userFavorites} 
            onFavoriteChange={(productId, isFavorited) => {
              if (isFavorited) {
                setUserFavorites(prev => [...prev, productId]);
                setFavoritesCount(prev => prev + 1);
              } else {
                setUserFavorites(prev => prev.filter(id => id !== productId));
                setFavoritesCount(prev => prev - 1);
              }
            }} 
          />
          <ProductGrid 
            title={t('home.newProducts')} 
            products={realProducts.slice(0, 5)} 
            user={user} 
            userFavorites={userFavorites} 
            onFavoriteChange={(productId, isFavorited) => {
              if (isFavorited) {
                setUserFavorites(prev => [...prev, productId]);
                setFavoritesCount(prev => prev + 1);
              } else {
                setUserFavorites(prev => prev.filter(id => id !== productId));
                setFavoritesCount(prev => prev - 1);
              }
            }} 
          />
          <ProductGrid 
            title={t('home.allProducts')} 
            products={realProducts} 
            user={user} 
            userFavorites={userFavorites} 
            onFavoriteChange={(productId, isFavorited) => {
              if (isFavorited) {
                setUserFavorites(prev => [...prev, productId]);
                setFavoritesCount(prev => prev + 1);
              } else {
                setUserFavorites(prev => prev.filter(id => id !== productId));
                setFavoritesCount(prev => prev - 1);
              }
            }} 
          />
        </>
      )}
      
      {/* Load More Button */}
      <div className="text-center my-12">
        <button className="bg-gradient-to-r from-red-600 to-red-700 text-white px-8 py-3 rounded-lg font-semibold hover:shadow-lg transition-all hover:scale-105">
          {t('button.loadMore')}
        </button>
      </div>

      <LoginModal 
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onSwitchToRegister={() => {
          setShowLoginModal(false);
          setShowRegisterModal(true);
        }}
      />

      <RegisterModal 
        isOpen={showRegisterModal}
        onClose={() => setShowRegisterModal(false)}
        onSwitchToLogin={() => {
          setShowRegisterModal(false);
          setShowLoginModal(true);
        }}
      />

      {/* Footer */}
      <footer className="bg-gray-900 text-white mt-16">
        <div className="max-w-6xl mx-auto px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="text-2xl font-bold bg-gradient-to-r from-red-400 to-red-600 bg-clip-text text-transparent mb-4">
                HOT POP MART
              </div>
              <p className="text-gray-400 text-sm mb-4">
                {t('footer.description')}
              </p>
              <div className="flex space-x-4">
                <a href="#" className="text-gray-400 hover:text-white transition-colors">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 4.557c-.883.392-1.832.656-2.828.775 1.017-.609 1.798-1.574 2.165-2.724-.951.564-2.005.974-3.127 1.195-.897-.957-2.178-1.555-3.594-1.555-3.179 0-5.515 2.966-4.797 6.045-4.091-.205-7.719-2.165-10.148-5.144-1.29 2.213-.669 5.108 1.523 6.574-.806-.026-1.566-.247-2.229-.616-.054 2.281 1.581 4.415 3.949 4.89-.693.188-1.452.232-2.224.084.626 1.956 2.444 3.379 4.6 3.419-2.07 1.623-4.678 2.348-7.29 2.04 2.179 1.397 4.768 2.212 7.548 2.212 9.142 0 14.307-7.721 13.995-14.646.962-.695 1.797-1.562 2.457-2.549z"/>
                  </svg>
                </a>
                <a href="#" className="text-gray-400 hover:text-white transition-colors">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                </a>
                <a href="#" className="text-gray-400 hover:text-white transition-colors">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.174-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.347-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.402.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.357-.629-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24.009 12.017 24c6.624 0 11.99-5.367 11.99-11.987C24.007 5.367 18.641.001.017 0z"/>
                  </svg>
                </a>
              </div>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4">{t('footer.customerService')}</h3>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">{t('footer.contact')}</a></li>
                <li><a href="#" className="hover:text-white transition-colors">{t('footer.faq')}</a></li>
                <li><a href="#" className="hover:text-white transition-colors">{t('footer.howToOrder')}</a></li>
                <li><a href="#" className="hover:text-white transition-colors">{t('footer.shipping')}</a></li>
                <li><a href="#" className="hover:text-white transition-colors">{t('footer.privacy')}</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4">{t('footer.aboutUs')}</h3>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">{t('footer.about')}</a></li>
                <li><a href="#" className="hover:text-white transition-colors">{t('footer.news')}</a></li>
                <li><a href="#" className="hover:text-white transition-colors">{t('footer.careers')}</a></li>
                <li><a href="#" className="hover:text-white transition-colors">{t('footer.investors')}</a></li>
                <li><a href="#" className="hover:text-white transition-colors">{t('footer.terms')}</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4">{t('footer.followUs')}</h3>
              <p className="text-sm text-gray-400 mb-4">{t('footer.newsletter')}</p>
              <div className="flex">
                <input 
                  type="email" 
                  placeholder={t('footer.emailPlaceholder')} 
                  className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded-l-lg text-sm focus:outline-none focus:border-red-600"
                />
                <button className="px-4 py-2 bg-red-600 text-white rounded-r-lg hover:bg-red-700 transition-colors">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/>
                  </svg>
                </button>
              </div>
            </div>
          </div>
          
          <div className="border-t border-gray-800 mt-8 pt-8 flex flex-col md:flex-row justify-between items-center">
            <p className="text-sm text-gray-400">
              {t('footer.copyright')}
            </p>
            <div className="flex space-x-6 mt-4 md:mt-0">
              <a href="#" className="text-sm text-gray-400 hover:text-white transition-colors">{t('footer.privacy')}</a>
              <a href="#" className="text-sm text-gray-400 hover:text-white transition-colors">{t('footer.terms')}</a>
              <a href="#" className="text-sm text-gray-400 hover:text-white transition-colors">{t('footer.cookies')}</a>
            </div>
          </div>
        </div>
      </footer>

      {/* Back to Top Button */}
      <button 
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="fixed bottom-6 right-6 p-3 bg-gray-800 text-white rounded-full shadow-lg hover:bg-gray-900 transition-all hover:scale-110 z-40"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 10l7-7m0 0l7 7m-7-7v18"/>
        </svg>
      </button>
    </div>
  );
}