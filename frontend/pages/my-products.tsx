import { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Header } from '../components/ui/Header';
import { LoginModal } from '../components/auth/LoginModal';
import { RegisterModal } from '../components/auth/RegisterModal';
import { ListingTypeModal } from '../components/ui/ListingTypeModal';
import { useAuth } from '../contexts/AuthContext';
import { getRolePermissions } from '../lib/roles';
import { db } from '../lib/firebase';
import { collection, query, where, orderBy, onSnapshot, doc, updateDoc, deleteDoc, getDoc } from 'firebase/firestore';
import Swal from 'sweetalert2';

interface MyProduct {
  id: string;
  title: string;
  price: number;
  status: 'active' | 'sold' | 'paused' | 'expired';
  images: string[];
  views: number;
  favorites: number;
  createdAt: Date;
  category: string;
}

export default function MyProducts() {
  const router = useRouter();
  const { user, userProfile } = useAuth();
  const [products, setProducts] = useState<MyProduct[]>([]);
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'sold' | 'paused'>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showListingModal, setShowListingModal] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [favoritesCount, setFavoritesCount] = useState(0);

  const permissions = userProfile ? getRolePermissions(userProfile.role) : null;
  const maxListings = permissions?.maxListings || 10;

  // Load favorites count
  useEffect(() => {
    if (!user) {
      setFavoritesCount(0);
      return;
    }
    
    const loadFavoritesCount = async () => {
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          const favorites = userData.favorites || [];
          setFavoritesCount(favorites.length);
        }
      } catch (error) {
        console.error('Error loading favorites:', error);
      }
    };
    
    loadFavoritesCount();
  }, [user]);

  // Load real data from Firestore
  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'products'),
      where('seller.uid', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, 
      (querySnapshot) => {
        const productsData: MyProduct[] = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          productsData.push({
            id: doc.id,
            title: data.details.title,
            price: data.pricing.price,
            status: data.status,
            images: data.media?.images?.map((img: any) => img.url).filter(url => url && url.trim() !== '') || [],
            views: data.analytics.views,
            favorites: data.analytics.favorites,
            createdAt: data.createdAt?.toDate() || new Date(),
            category: data.details.subcategory || data.details.category
          });
        });
        setProducts(productsData);
        setLoading(false);
      },
      (error) => {
        console.error('Firestore error:', error);
        setLoading(false);
        // Show temporary data for development
        setProducts([{
          id: 'temp1',
          title: 'ตัวอย่างสินค้า - กรุณาอัปเดต Firestore Rules',
          price: 0,
          status: 'active',
          images: ['https://global-static.popmart.com/globalAdmin/1756266973316____pc____.jpg'],
          views: 0,
          favorites: 0,
          createdAt: new Date(),
          category: 'ตัวอย่าง'
        }]);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const filteredProducts = products.filter(product => {
    if (activeTab === 'all') return true;
    return product.status === activeTab;
  });

  const getStatusBadge = (status: string) => {
    const badges = {
      active: { text: 'กำลังขาย', color: 'bg-green-100 text-green-800' },
      sold: { text: 'ขายแล้ว', color: 'bg-gray-100 text-gray-800' },
      paused: { text: 'หยุดขาย', color: 'bg-yellow-100 text-yellow-800' },
      expired: { text: 'หมดอายุ', color: 'bg-red-100 text-red-800' }
    };
    return badges[status as keyof typeof badges] || badges.active;
  };

  const handleDeleteProduct = async (productId: string, title: string) => {
    const result = await Swal.fire({
      title: 'ลบประกาศ?',
      text: `คุณต้องการลบ "${title}" หรือไม่?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'ลบ',
      cancelButtonText: 'ยกเลิก'
    });

    if (result.isConfirmed) {
      try {
        await deleteDoc(doc(db, 'products', productId));
        Swal.fire({
          icon: 'success',
          title: 'ลบสำเร็จ!',
          text: 'ประกาศถูกลบแล้ว',
          timer: 1500,
          showConfirmButton: false
        });
      } catch (error) {
        console.error('Error deleting product:', error);
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด',
          text: 'ไม่สามารถลบประกาศได้',
          confirmButtonColor: '#dc2626'
        });
      }
    }
  };

  const handleToggleStatus = async (productId: string, currentStatus: string) => {
    try {
      const newStatus = currentStatus === 'active' ? 'paused' : 'active';
      await updateDoc(doc(db, 'products', productId), {
        status: newStatus,
        updatedAt: new Date()
      });
      
      Swal.fire({
        icon: 'success',
        title: newStatus === 'active' ? 'เปิดขายแล้ว' : 'หยุดขายแล้ว',
        timer: 1500,
        showConfirmButton: false
      });
    } catch (error) {
      console.error('Error updating status:', error);
      Swal.fire({
        icon: 'error',
        title: 'เกิดข้อผิดพลาด',
        text: 'ไม่สามารถอัปเดตสถานะได้',
        confirmButtonColor: '#dc2626'
      });
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">กรุณาเข้าสู่ระบบ</h2>
          <p className="text-gray-600 mb-6">คุณต้องเข้าสู่ระบบเพื่อดูสินค้าของคุณ</p>
          <button 
            onClick={() => router.push('/')}
            className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700"
          >
            กลับหน้าหลัก
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen">
      <Head>
        <title>สินค้าของฉัน - HOT POP MART</title>
      </Head>

      <Header onLoginClick={() => setShowLoginModal(true)} favoritesCount={favoritesCount} />

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header Section */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-red-600 to-red-700 bg-clip-text text-transparent mb-2">
                สินค้าของฉัน
              </h1>
              <p className="text-gray-600">จัดการประกาศขายสินค้าของคุณ</p>
            </div>
            <div className="mt-4 md:mt-0 flex flex-col md:flex-row gap-4">
              <div className="flex items-center gap-4">
                <div className="text-sm text-gray-500">
                  ใช้แล้ว {products.length}/{maxListings === -1 ? '∞' : maxListings} ประกาศ
                </div>
                <button
                  onClick={async () => {
                    setRefreshing(true);
                    // Force refresh by re-triggering the query
                    setTimeout(() => setRefreshing(false), 1000);
                  }}
                  disabled={refreshing}
                  className="text-gray-500 hover:text-gray-700 transition-colors disabled:opacity-50"
                  title="รีเฟรชข้อมูล"
                >
                  <svg className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                  </svg>
                </button>
              </div>
              <button 
                onClick={() => setShowListingModal(true)}
                className="bg-gradient-to-r from-red-600 to-red-700 text-white px-6 py-3 rounded-lg font-semibold hover:shadow-lg transition-all flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"/>
                </svg>
                เพิ่มประกาศใหม่
              </button>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <div className="text-2xl font-bold text-green-600">{products.filter(p => p.status === 'active').length}</div>
            <div className="text-sm text-gray-600">กำลังขาย</div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <div className="text-2xl font-bold text-gray-600">{products.filter(p => p.status === 'sold').length}</div>
            <div className="text-sm text-gray-600">ขายแล้ว</div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <div className="text-2xl font-bold text-blue-600">{products.reduce((sum, p) => sum + p.views, 0)}</div>
            <div className="text-sm text-gray-600">ยอดดู</div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <div className="text-2xl font-bold text-red-600">{products.reduce((sum, p) => sum + p.favorites, 0)}</div>
            <div className="text-sm text-gray-600">ถูกใจ</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-2xl shadow-lg mb-8">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-8">
              {[
                { key: 'all', label: 'ทั้งหมด', count: products.length },
                { key: 'active', label: 'กำลังขาย', count: products.filter(p => p.status === 'active').length },
                { key: 'sold', label: 'ขายแล้ว', count: products.filter(p => p.status === 'sold').length },
                { key: 'paused', label: 'หยุดขาย', count: products.filter(p => p.status === 'paused').length }
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key as any)}
                  className={`py-4 px-2 border-b-2 font-medium text-sm transition-colors ${
                    activeTab === tab.key
                      ? 'border-red-600 text-red-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
            </nav>
          </div>

          {/* Products List */}
          <div className="p-8">
            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
                <p className="text-gray-600">กำลังโหลด...</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">📦</div>
                <h3 className="text-xl font-semibold text-gray-800 mb-2">ไม่มีสินค้า</h3>
                <p className="text-gray-600 mb-6">
                  {activeTab === 'all' ? 'คุณยังไม่มีประกาศสินค้า' : `ไม่มีสินค้าที่${activeTab === 'active' ? 'กำลังขาย' : activeTab === 'sold' ? 'ขายแล้ว' : 'หยุดขาย'}`}
                </p>
                <button 
                  onClick={() => setShowListingModal(true)}
                  className="bg-gradient-to-r from-red-600 to-red-700 text-white px-6 py-3 rounded-lg font-semibold hover:shadow-lg transition-all"
                >
                  ลงประกาศแรก
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredProducts.map((product) => (
                  <div key={product.id} className="border border-gray-200 rounded-xl p-6 hover:shadow-lg transition-all">
                    <div className="flex flex-col md:flex-row gap-6">
                      {/* Product Image */}
                      <div className="w-full md:w-32 h-32 flex-shrink-0">
                        {product.images && product.images.length > 0 ? (
                          <img
                            src={product.images[0]}
                            alt={product.title}
                            className="w-full h-full object-cover rounded-lg"
                            onError={(e) => {
                              console.log('Image failed to load:', product.images[0]);
                              (e.target as HTMLImageElement).src = 'https://via.placeholder.com/128x128?text=No+Image';
                            }}
                            onLoad={() => console.log('Image loaded successfully:', product.images[0])}
                          />
                        ) : (
                          <div className="w-full h-full bg-gray-200 rounded-lg flex items-center justify-center">
                            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                            </svg>
                          </div>
                        )}
                      </div>

                      {/* Product Info */}
                      <div className="flex-1">
                        <div className="flex flex-col md:flex-row justify-between items-start mb-4">
                          <div>
                            <h3 className="text-lg font-semibold text-gray-800 mb-2">{product.title}</h3>
                            <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                              <span>หมวดหมู่: {product.category}</span>
                              <span>•</span>
                              <span>ลงเมื่อ: {product.createdAt.toLocaleDateString('th-TH')} {product.createdAt.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                            <div className="flex items-center gap-4 text-sm text-gray-600">
                              <span className="flex items-center gap-1">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                                </svg>
                                {product.views} ครั้ง
                              </span>
                              <span className="flex items-center gap-1">
                                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                                  <path d="M12,21.35L10.55,20.03C5.4,15.36 2,12.27 2,8.5 2,5.41 4.42,3 7.5,3C9.24,3 10.91,3.81 12,5.08C13.09,3.81 14.76,3 16.5,3C19.58,3 22,5.41 22,8.5C22,12.27 18.6,15.36 13.45,20.03L12,21.35Z"/>
                                </svg>
                                {product.favorites}
                              </span>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-2xl font-bold text-gray-800 mb-2">
                              ฿{product.price.toLocaleString()}
                            </div>
                            <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusBadge(product.status).color}`}>
                              {getStatusBadge(product.status).text}
                            </span>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex flex-wrap gap-2">
                          <Link 
                            href={`/products/${product.id}`}
                            className="px-4 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium"
                          >
                            ดูประกาศ
                          </Link>
                          <button 
                            onClick={() => router.push(`/edit-listing/${product.id}`)}
                            className="px-4 py-2 bg-gray-50 text-gray-600 rounded-lg hover:bg-gray-100 transition-colors text-sm font-medium"
                          >
                            แก้ไข
                          </button>
                          {product.status !== 'sold' && (
                            <button 
                              onClick={() => handleToggleStatus(product.id, product.status)}
                              className={`px-4 py-2 rounded-lg transition-colors text-sm font-medium ${
                                product.status === 'active' 
                                  ? 'bg-yellow-50 text-yellow-600 hover:bg-yellow-100' 
                                  : 'bg-green-50 text-green-600 hover:bg-green-100'
                              }`}
                            >
                              {product.status === 'active' ? 'หยุดขาย' : 'เปิดขาย'}
                            </button>
                          )}
                          <button 
                            onClick={() => handleDeleteProduct(product.id, product.title)}
                            className="px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors text-sm font-medium"
                          >
                            ลบ
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      
      <ListingTypeModal 
        isOpen={showListingModal}
        onClose={() => setShowListingModal(false)}
      />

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
    </div>
  );
}