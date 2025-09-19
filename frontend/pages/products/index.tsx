import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { Header } from '../../components/ui/Header';
import { LoginModal } from '../../components/auth/LoginModal';
import { RegisterModal } from '../../components/auth/RegisterModal';
import { AdvancedSearchModal, SearchFilters } from '../../components/ui/AdvancedSearchModal';
import { ProductCard } from '../../components/product/ProductCard';
import { ProductGrid } from '../../components/product/ProductGrid';
import { SearchBar } from '../../components/ui/SearchBar';
import { LoadingCard } from '../../components/ui/LoadingCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { Product } from '../../../shared/types';
import { useAuth } from '../../contexts/AuthContext';
import { useSearch } from '../../contexts/SearchContext';
import { db } from '../../lib/firebase';
import { collection, query, orderBy, onSnapshot, doc, getDoc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';

export default function ProductsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [userFavorites, setUserFavorites] = useState<string[]>([]);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const { showAdvancedSearchModal, advancedFilters, openAdvancedSearch, closeAdvancedSearch, setAdvancedFilters } = useSearch();
  const [searchQuery, setSearchQuery] = useState('');

  // Load products from Firebase
  useEffect(() => {
    console.log('ProductsPage: Loading products from Firebase');
    const productsQuery = query(
      collection(db, 'products'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(productsQuery, (snapshot) => {
      console.log('ProductsPage: Received products snapshot, size:', snapshot.size);
      const productsData: Product[] = [];
      
      snapshot.forEach((doc) => {
        const data = doc.data();
        productsData.push({
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date()
        } as Product);
      });
      
      console.log('ProductsPage: Processed products:', productsData.length);
      setProducts(productsData);
      setLoading(false);
    }, (error) => {
      console.error('ProductsPage: Error loading products:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Load user favorites
  useEffect(() => {
    if (!user) {
      setUserFavorites([]);
      return;
    }

    const loadUserFavorites = async () => {
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          setUserFavorites(userData.favorites || []);
        }
      } catch (error) {
        console.error('ProductsPage: Error loading user favorites:', error);
      }
    };

    loadUserFavorites();
  }, [user]);

  // Parse router query to advanced filters on load and close modal
  useEffect(() => {
    // If URL has query params for filters, parse them into advancedFilters and close modal
    if (router && Object.keys(router.query || {}).length > 0) {
      const q = router.query;
      const parsed: any = {
        minPrice: q.minPrice ? Number(q.minPrice) : 0,
        maxPrice: q.maxPrice ? Number(q.maxPrice) : 50000,
        categories: q.categories ? String(q.categories).split(',').filter(Boolean) : [],
        conditions: q.conditions ? String(q.conditions).split(',').filter(Boolean) : [],
        provinces: q.provinces ? String(q.provinces).split(',').filter(Boolean) : [],
        minRating: q.minRating ? Number(q.minRating) : 0,
        features: [],
        sortBy: 'recent',
        sortOrder: 'desc'
      } as SearchFilters;
      
      // Close advanced search modal when query parameters exist
      closeAdvancedSearch();

      // Only set if different from current
      setAdvancedFilters(parsed);

      // If navigation came from the header push and included skipAdvancedModal=1,
      // do NOT auto-open the page-level modal. Otherwise open it so users see filters.
      if (!q.skipAdvancedModal) {
        openAdvancedSearch();
      } else {
        // ensure modal remains closed when skipAdvancedModal present
        closeAdvancedSearch();
      }
    }
  }, [router.query]);

  const handleSearch = (query: string) => {
    setSearchQuery(query.replace(/[\r\n]/g, ''));
    console.log('Search:', query.replace(/[\r\n]/g, ''));
  };

  const handleAdvancedSearch = (filters: SearchFilters) => {
    setAdvancedFilters(filters);
    console.log('Advanced search filters:', filters);

    // Also reflect filters in URL query so header can show active badge and deep-link
    const query: any = {};
    if (filters.minPrice) query.minPrice = String(filters.minPrice);
    if (filters.maxPrice !== undefined) query.maxPrice = String(filters.maxPrice);
    if (filters.categories && filters.categories.length) query.categories = filters.categories.join(',');
    if (filters.conditions && filters.conditions.length) query.conditions = filters.conditions.join(',');
    if (filters.provinces && filters.provinces.length) query.provinces = filters.provinces.join(',');
    if ((filters as any).minRating) query.minRating = String((filters as any).minRating);

    router.push({ pathname: '/products', query }, undefined, { shallow: true });

    // Open the page-level advanced search modal so the user sees the applied filters
    openAdvancedSearch();
  };

  const handleFavorite = async (productId: string) => {
    if (!user) {
      setShowLoginModal(true);
      return;
    }

    try {
      const isCurrentlyFavorited = userFavorites.includes(productId);
      
      if (isCurrentlyFavorited) {
        // Remove from favorites
        await updateDoc(doc(db, 'users', user.uid), {
          favorites: arrayRemove(productId)
        });
        setUserFavorites(prev => prev.filter(id => id !== productId));
      } else {
        // Add to favorites
        await updateDoc(doc(db, 'users', user.uid), {
          favorites: arrayUnion(productId)
        });
        setUserFavorites(prev => [...prev, productId]);
      }
    } catch (error) {
      console.error('Error updating favorites:', error);
    }
  };

  // Filter and search products
  const filteredProducts = useMemo(() => {
    let filtered = products;

    // Apply search query
    if (searchQuery) {
      filtered = filtered.filter(product =>
        product?.details?.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product?.details?.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product?.details?.category?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply advanced filters if set
    if (advancedFilters) {
      // Filter by price range
      if (advancedFilters.minPrice > 0 || advancedFilters.maxPrice < 50000) {
        filtered = filtered.filter(product => {
          const rawPrice = product?.pricing?.price;
          const price = typeof rawPrice === 'number'
            ? rawPrice
            : parseFloat(String(rawPrice || '').replace(/[^0-9.-]+/g, '')) || 0;
          const minP = Number(advancedFilters.minPrice || 0);
          const maxP = Number((advancedFilters as any).maxPrice ?? 50000);
          // in case parseFloat produced NaN
          // console.debug('Filtering by price', { rawPrice, price, minP, maxP, productId: product.id });
          return price >= minP && price <= maxP;
        });
      }

      // Filter by categories
      if (advancedFilters.categories.length > 0) {
        filtered = filtered.filter(product => 
          advancedFilters.categories.includes(product?.details?.category || '')
        );
      }

      // Filter by conditions
      if (advancedFilters.conditions.length > 0) {
        filtered = filtered.filter(product => 
          advancedFilters.conditions.includes(product?.details?.condition || '')
        );
      }

      // Filter by seller rating
      if (advancedFilters.minRating > 0) {
        filtered = filtered.filter(product => 
          (product?.seller?.rating || 0) >= advancedFilters.minRating
        );
      }

      // Filter by province
      if (advancedFilters.provinces.length > 0) {
        filtered = filtered.filter(product => 
          advancedFilters.provinces.includes(product?.location?.province || '')
        );
      }
    }

    return filtered;
  }, [products, searchQuery, advancedFilters]);

  return (
    <div className="min-h-screen bg-gray-50">
      <Head>
        <title>สินค้าทั้งหมด - HOT POP MART</title>
      </Head>

      <Header 
        onLoginClick={() => setShowLoginModal(true)} 
        favoritesCount={userFavorites.length}
        onAdvancedSearch={(filters?: any) => {
          // If header passes filters, apply them directly; otherwise open the page modal
          if (filters && Object.keys(filters).length > 0) {
            handleAdvancedSearch(filters);
          } else {
            openAdvancedSearch();
          }
        }}
        advancedActive={!!advancedFilters}
      />

      <div className="max-w-6xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-8">สินค้าทั้งหมด</h1>
        
        <div className="mb-8">
          <div className="flex gap-3 items-end">
            <div className="flex-1">
              <SearchBar 
                onSearch={handleSearch}
                showLocationFilter={true}
              />
            </div>
            
            {/* Advanced Search Button */}
            <button 
              className="flex items-center gap-2 px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200 shadow-md hover:shadow-lg group"
              title="ค้นหาขั้นสูง"
              onClick={openAdvancedSearch}
            >
              <svg className="w-4 h-4 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4"/>
              </svg>
              <span className="text-sm font-medium hidden sm:block">ขั้นสูง</span>
              {advancedFilters && (
                <span className="bg-white bg-opacity-20 text-xs px-2 py-1 rounded-full">
                  ใช้งาน
                </span>
              )}
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[1,2,3,4,5,6,7,8].map(i => (
              <LoadingCard key={i} />
            ))}
          </div>
        ) : filteredProducts.length > 0 ? (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredProducts.map(product => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onFavorite={handleFavorite}
                  isFavorited={userFavorites.includes(product.id)}
                  user={user}
                />
              ))}
            </div>
            
            {/* Results Info */}
            <div className="text-center mt-8 text-sm text-gray-500">
              แสดง {filteredProducts.length} จาก {products.length} รายการ
              {(searchQuery || advancedFilters) && (
                <span className="ml-2 text-blue-600 font-medium">
                  (ใช้ตัวกรอง)
                </span>
              )}
            </div>
          </>
        ) : (
          <EmptyState
            icon={
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
              </svg>
            }
            title={searchQuery || advancedFilters ? "ไม่พบสินค้าที่ตรงกับการค้นหา" : "ยังไม่มีสินค้า"}
            description={searchQuery || advancedFilters ? "ลองใช้คำค้นหาอื่น หรือปรับเปลี่ยนตัวกรอง" : "เริ่มต้นขายสินค้าของคุณวันนี้"}
            action={{
              label: searchQuery || advancedFilters ? "ล้างตัวกรอง" : "ลงขายสินค้า",
              href: searchQuery || advancedFilters ? "#" : "/create-listing"
            }}
          />
        )}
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

      <AdvancedSearchModal 
        isOpen={showAdvancedSearchModal}
        onClose={closeAdvancedSearch}
        onSearch={handleAdvancedSearch}
      />
    </div>
  );
}