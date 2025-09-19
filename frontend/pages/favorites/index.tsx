import { useState, useEffect, useMemo } from 'react';
import Head from 'next/head';
import { Header } from '../../components/ui/Header';
import { LoginModal } from '../../components/auth/LoginModal';
import { RegisterModal } from '../../components/auth/RegisterModal';
import { AdvancedSearchModal, SearchFilters } from '../../components/ui/AdvancedSearchModal';
import { ProductCard } from '../../components/product/ProductCard';
import { LoadingCard } from '../../components/ui/LoadingCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { FilterSort } from '../../components/ui/FilterSort';
import { Product } from '../../../shared/types';
import { useAuth } from '../../contexts/AuthContext';
import { db } from '../../lib/firebase';
import { doc, getDoc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import Swal from 'sweetalert2';

export default function FavoritesPage() {
  console.log('FavoritesPage component loaded');
  const { user } = useAuth();
  const [favorites, setFavorites] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showAdvancedSearchModal, setShowAdvancedSearchModal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sortBy, setSortBy] = useState('recent');
  const [filterCategory, setFilterCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [advancedFilters, setAdvancedFilters] = useState<SearchFilters | null>(null);

  useEffect(() => {
    console.log('Favorites page useEffect, user:', user?.uid);
    
    if (!user) {
      console.log('No user, showing empty favorites');
      setFavorites([]);
      setLoading(false);
      return;
    }

    const loadFavorites = async () => {
      console.log('Starting to load favorites for user:', user.uid);
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        console.log('User document exists:', userDoc.exists());
        
        if (userDoc.exists()) {
          const userData = userDoc.data();
          const favoriteIds = userData.favorites || [];
          console.log('User favorites from DB:', favoriteIds);
          
          // Load favorite products
          const favoriteProducts: Product[] = [];
          for (const productId of favoriteIds) {
            try {
              const productDoc = await getDoc(doc(db, 'products', productId));
              if (productDoc.exists()) {
                const productData = productDoc.data();
                favoriteProducts.push({
                  id: productDoc.id,
                  ...productData,
                  createdAt: productData.createdAt?.toDate() || new Date(),
                  updatedAt: productData.updatedAt?.toDate() || new Date()
                } as Product);
                console.log('Loaded product:', productId);
              } else {
                console.log('Product not found:', productId);
              }
            } catch (error) {
              console.error('Error loading product:', productId, error);
            }
          }
          console.log('Total favorite products loaded:', favoriteProducts.length);
          setFavorites(favoriteProducts);
        } else {
          console.log('User document does not exist');
          setFavorites([]);
        }
      } catch (error) {
        console.error('Error loading favorites:', error);
        setFavorites([]);
      } finally {
        console.log('Finished loading favorites, setting loading false');
        setLoading(false);
      }
    };

    loadFavorites();
  }, [user]);

  const handleRemoveFavorite = async (productId: string) => {
    if (!user) {
      // For non-logged users, just remove from local state
      setFavorites(favorites.filter(product => product.id !== productId));
      return;
    }
    
    try {
      // Remove from user's favorites in Firebase
      await updateDoc(doc(db, 'users', user.uid), {
        favorites: arrayRemove(productId)
      });
      
      // Update local state
      setFavorites(favorites.filter(product => product.id !== productId));
    } catch (error) {
      console.error('Error removing favorite:', error);
    }
  };

  const handleClearAllFavorites = async () => {
    if (!user) {
      // For non-logged users, just clear the local state
      setFavorites([]);
      return;
    }
    
    try {
      // Show beautiful confirmation dialog
      const result = await Swal.fire({
        title: 'ลบรายการโปรดทั้งหมด?',
        html: `
          <div class="text-center">
            <div class="text-lg mb-2">คุณกำลังจะลบรายการโปรด <strong>${favorites.length} รายการ</strong></div>
            <div class="text-sm text-gray-600">การดำเนินการนี้ไม่สามารถยกเลิกได้</div>
          </div>
        `,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#dc2626',
        cancelButtonColor: '#6b7280',
        confirmButtonText: 'ใช่, ลบทั้งหมด',
        cancelButtonText: 'ยกเลิก',
        reverseButtons: true,
        focusCancel: true
      });
      
      if (!result.isConfirmed) return;
      
      // Show loading
      Swal.fire({
        title: 'กำลังลบ...',
        allowOutsideClick: false,
        allowEscapeKey: false,
        allowEnterKey: false,
        showConfirmButton: false,
        didOpen: () => {
          Swal.showLoading();
        }
      });
      
      // Clear all favorites in Firebase
      await updateDoc(doc(db, 'users', user.uid), {
        favorites: []
      });
      
      // Update local state
      setFavorites([]);
      
      // Show success message
      await Swal.fire({
        title: 'สำเร็จ!',
        text: 'ลบรายการโปรดทั้งหมดเรียบร้อยแล้ว',
        icon: 'success',
        timer: 2000,
        showConfirmButton: false
      });
      
    } catch (error) {
      console.error('Error clearing favorites:', error);
      Swal.fire({
        title: 'เกิดข้อผิดพลาด!',
        text: 'ไม่สามารถลบรายการโปรดได้ กรุณาลองใหม่อีกครั้ง',
        icon: 'error',
        confirmButtonText: 'ตกลง'
      });
    }
  };

  const handleSortChange = (sort: string) => {
    setSortBy(sort);
  };

  const handleCategoryChange = (category: string) => {
    setFilterCategory(category);
  };

  const handleClearFilters = () => {
    setSortBy('recent');
    setFilterCategory('all');
    setSearchQuery('');
    setAdvancedFilters(null);
  };

  const handleAdvancedSearch = (filters: SearchFilters) => {
    setAdvancedFilters(filters);
    console.log('Advanced search filters:', filters);
  };

  // Filter and sort favorites
  const filteredAndSortedFavorites = useMemo(() => {
    let filtered = favorites;

    // Apply advanced filters if set
    if (advancedFilters) {
      // Filter by price range
      if (advancedFilters.minPrice > 0 || advancedFilters.maxPrice < 50000) {
        filtered = filtered.filter(product => {
          const price = product?.pricing?.price || 0;
          return price >= advancedFilters.minPrice && price <= advancedFilters.maxPrice;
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
    }

    // Filter by category (existing filter)
    if (filterCategory !== 'all') {
      filtered = filtered.filter(product => product?.details?.category === filterCategory);
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(product => 
        product?.details?.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product?.details?.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Sort
    switch (sortBy) {
      case 'price-low':
        return filtered.sort((a, b) => (a?.pricing?.price || 0) - (b?.pricing?.price || 0));
      case 'price-high':
        return filtered.sort((a, b) => (b?.pricing?.price || 0) - (a?.pricing?.price || 0));
      case 'popular':
        return filtered.sort((a, b) => (b?.analytics?.views || 0) - (a?.analytics?.views || 0));
      case 'rating':
        return filtered.sort((a, b) => (b?.seller?.rating || 0) - (a?.seller?.rating || 0));
      default:
        return filtered.sort((a, b) => new Date(b?.updatedAt || 0).getTime() - new Date(a?.updatedAt || 0).getTime());
    }
  }, [favorites, sortBy, filterCategory, searchQuery, advancedFilters]);

  console.log('FavoritesPage render, user:', user?.uid, 'favorites:', favorites.length, 'loading:', loading);
  
  return (
    <div className="bg-white text-gray-800">
      <Head>
        <title>Favorites - POP MART Thailand</title>
        <meta name="description" content="Your favorite products" />
      </Head>

      {/* Top Banner */}
      <div className="bg-gradient-to-r from-red-600 to-red-700 text-white text-center py-2 px-4 text-sm font-medium">
        🎉 Free shipping when you spend ฿1,500 <a href="#" className="underline">Shop now!</a>
      </div>

      <Header 
        onLoginClick={() => setShowLoginModal(true)} 
        favoritesCount={favorites.length}
        onAdvancedSearch={() => setShowAdvancedSearchModal(true)}
      />

      <div className="min-h-screen bg-gray-50">
        <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <svg className="w-8 h-8 text-red-500" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12,21.35L10.55,20.03C5.4,15.36 2,12.27 2,8.5 2,5.41 4.42,3 7.5,3C9.24,3 10.91,3.81 12,5.08C13.09,3.81 14.76,3 16.5,3C19.58,3 22,5.41 22,8.5C22,12.27 18.6,15.36 13.45,20.03L12,21.35Z"/>
            </svg>
            <h1 className="text-3xl font-bold">รายการโปรด</h1>
            <span className="bg-red-100 text-red-600 px-3 py-1 rounded-full text-sm font-medium">
              {favorites.length} รายการ
            </span>
          </div>
          
          {/* Clear All Button */}
          {favorites.length > 0 && (
            <button
              onClick={handleClearAllFavorites}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 hover:border-red-300 transition-all duration-200 group"
              title="ลบรายการโปรดทั้งหมด"
            >
              <svg className="w-4 h-4 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
              </svg>
              ลบทั้งหมด
            </button>
          )}
        </div>

        {/* Search Bar */}
        {favorites.length > 0 && (
          <div className="mb-6">
            <div className="flex gap-3 items-end">
              <div className="relative flex-1 max-w-md">
                <input 
                  type="text" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-4 py-3 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500" 
                  placeholder="ค้นหาในรายการโปรด..." 
                />
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                </svg>
              </div>
              
              {/* Advanced Search Button */}
              <button 
                className="flex items-center gap-2 px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200 shadow-md hover:shadow-lg group"
                title="ค้นหาขั้นสูง"
                onClick={() => setShowAdvancedSearchModal(true)}
              >
                <svg className="w-4 h-4 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4"/>
                </svg>
                <span className="text-sm font-medium">ค้นหาขั้นสูง</span>
                {advancedFilters && (
                  <span className="bg-white bg-opacity-20 text-xs px-2 py-1 rounded-full">
                    ใช้งาน
                  </span>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Filter and Sort Options */}
        {favorites.length > 0 && (
          <FilterSort
            onSortChange={handleSortChange}
            onCategoryChange={handleCategoryChange}
            onClearFilters={handleClearFilters}
          />
        )}

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {[1,2,3,4,5,6,7,8].map(i => (
              <LoadingCard key={i} />
            ))}
          </div>
        ) : favorites.length > 0 ? (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {filteredAndSortedFavorites.map(product => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onFavorite={handleRemoveFavorite}
                  isFavorited={true}
                  user={user}
                />
              ))}
            </div>
            
            {/* Results Info */}
            <div className="text-center mt-6 text-sm text-gray-500">
              แสดง {filteredAndSortedFavorites.length} จาก {favorites.length} รายการ
              {advancedFilters && (
                <span className="ml-2 text-blue-600 font-medium">
                  (ใช้ตัวกรองขั้นสูง)
                </span>
              )}
            </div>
            
            {/* Load More Button */}
            <div className="text-center mt-8">
              <button className="px-6 py-3 bg-white border-2 border-red-600 text-red-600 rounded-lg hover:bg-red-50 transition-colors font-medium">
                โหลดเพิ่มเติม
              </button>
            </div>
          </>
        ) : (
          <EmptyState
            icon={
              <svg fill="currentColor" viewBox="0 0 24 24">
                <path d="M12,21.35L10.55,20.03C5.4,15.36 2,12.27 2,8.5 2,5.41 4.42,3 7.5,3C9.24,3 10.91,3.81 12,5.08C13.09,3.81 14.76,3 16.5,3C19.58,3 22,5.41 22,8.5C22,12.27 18.6,15.36 13.45,20.03L12,21.35Z"/>
              </svg>
            }
            title="ยังไม่มีรายการโปรด"
            description="เพิ่มสินค้าที่คุณชอบเข้ารายการโปรด เพื่อติดตามและซื้อได้ง่ายขึ้น"
            action={{
              label: "เลือกซื้อสินค้า",
              href: "/products"
            }}
          />
        )}
        </div>
      </div>

      {/* Floating Action Buttons */}
      {favorites.length > 0 && (
        <div className="fixed bottom-6 right-6 flex flex-col gap-3 z-40">
          {/* Share Favorites */}
          <button className="p-3 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 transition-all hover:scale-110">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z"/>
            </svg>
          </button>
          
          {/* Clear All */}
          <button 
            onClick={() => setFavorites([])}
            className="p-3 bg-red-600 text-white rounded-full shadow-lg hover:bg-red-700 transition-all hover:scale-110"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
            </svg>
          </button>
        </div>
      )}

      {/* Back to Top Button */}
      <button 
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="fixed bottom-6 left-6 p-3 bg-gray-800 text-white rounded-full shadow-lg hover:bg-gray-900 transition-all hover:scale-110 z-40"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 10l7-7m0 0l7 7m-7-7v18"/>
        </svg>
      </button>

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
        onClose={() => setShowAdvancedSearchModal(false)}
        onSearch={handleAdvancedSearch}
      />
    </div>
  );
}