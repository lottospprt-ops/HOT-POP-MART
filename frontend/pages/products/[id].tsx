import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { Header } from '../../components/ui/Header';
import { Product } from '../../../shared/types';
import { db } from '../../lib/firebase';
import { doc, getDoc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { useAuth } from '../../contexts/AuthContext';
import Swal from 'sweetalert2';

export default function ProductDetail() {
  const router = useRouter();
  const { id } = router.query;
  const { user, userProfile } = useAuth();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [isFavorited, setIsFavorited] = useState(false);
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [userRating, setUserRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [hasUserRated, setHasUserRated] = useState(false);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerMessage, setOfferMessage] = useState('');
  const [favoritesCount, setFavoritesCount] = useState(0);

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
          setIsFavorited(favorites.includes(id as string));
          
          // Check if user has rated this product
          const ratings = userData.productRatings || {};
          if (ratings[id as string]) {
            setHasUserRated(true);
            setUserRating(ratings[id as string]);
          }
        }
      } catch (error) {
        console.error('Error loading favorites:', error);
      }
    };
    
    loadFavoritesCount();
  }, [user, id]);

  useEffect(() => {
    if (!id) return;

    const loadProduct = async () => {
      try {
        const docRef = doc(db, 'products', id as string);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const data = docSnap.data();
          setProduct({
            id: docSnap.id,
            ...data,
            createdAt: data.createdAt?.toDate() || new Date(),
            updatedAt: data.updatedAt?.toDate() || new Date()
          } as Product);
          
          // Update view count
          try {
            await updateDoc(docRef, {
              'analytics.views': (data.analytics?.views || 0) + 1
            });
          } catch (error) {
            console.log('Failed to update views:', error);
          }
        } else {
          router.push('/404');
        }
      } catch (error) {
        console.error('Error loading product:', error);
      } finally {
        setLoading(false);
      }
    };

    loadProduct();
  }, [id, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header onLoginClick={() => {}} />
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header onLoginClick={() => {}} />
        <div className="text-center py-20">
          <h2 className="text-2xl font-bold text-gray-800">ไม่พบสินค้า</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Head>
        <title>{product.details.title} - HOT POP MART Thailand</title>
        <meta name="description" content={product.details.description} />
      </Head>

      <Header favoritesCount={favoritesCount} onLoginClick={() => {}} />

      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Product Images */}
          <div className="space-y-4">
            <div className="aspect-square bg-white rounded-2xl overflow-hidden shadow-lg">
              <img
                src={product.media.images[selectedImage]?.url}
                alt={product.details.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto">
              {product.media.images.map((image, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedImage(index)}
                  className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 ${
                    selectedImage === index ? 'border-red-500' : 'border-gray-200'
                  }`}
                >
                  <img
                    src={image.url}
                    alt={`${product.details.title} ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {product.details.title}
              </h1>
              <div className="flex items-center gap-2 mb-4">
                {product.details.tags?.map((tag, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-green-100 text-green-800 text-sm rounded-full"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="text-4xl font-bold text-red-600 mb-4">
              ฿{product.pricing.price.toLocaleString()}
            </div>

            {/* Product Rating */}
            <div className="bg-white p-4 rounded-lg shadow-sm mb-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-gray-800">คะแนนสินค้า</h3>
                {user && user.uid !== product.seller?.uid && (
                  <button
                    onClick={() => setShowRatingModal(true)}
                    className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                      hasUserRated 
                        ? 'bg-yellow-100 text-yellow-800 border border-yellow-300' 
                        : 'bg-blue-100 text-blue-800 hover:bg-blue-200 border border-blue-300'
                    }`}
                  >
                    {hasUserRated ? `คุณให้ ${userRating} ดาว` : 'ให้คะแนน'}
                  </button>
                )}
              </div>
              
              <div className="flex items-center gap-3">
                <div className="flex items-center">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <svg
                      key={star}
                      className={`w-5 h-5 ${
                        star <= (product.analytics?.averageRating || 0)
                          ? 'text-yellow-400 fill-current'
                          : 'text-gray-300'
                      }`}
                      viewBox="0 0 24 24"
                    >
                      <path d="M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.46,13.97L5.82,21L12,17.27Z"/>
                    </svg>
                  ))}
                </div>
                
                <div className="text-sm text-gray-600">
                  <span className="font-medium">
                    {product.analytics?.averageRating?.toFixed(1) || '0.0'}
                  </span>
                  <span className="mx-1">•</span>
                  <span>
                    {product.analytics?.totalRatings || 0} คะแนน
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 bg-gray-300 rounded-full"></div>
                <div>
                  <p className="font-medium">{product.seller.name}</p>
                  <div className="flex items-center gap-1">
                    <svg className="w-4 h-4 text-yellow-500" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.46,13.97L5.82,21L12,17.27Z"/>
                    </svg>
                    <span className="text-sm text-gray-600">{product.seller.rating}</span>
                    {product.seller.verified && (
                      <svg className="w-4 h-4 text-blue-500" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12,1L3,5V11C3,16.55 6.84,21.74 12,23C17.16,21.74 21,16.55 21,11V5L12,1M10,17L6,13L7.41,11.59L10,14.17L16.59,7.58L18,9L10,17Z"/>
                      </svg>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2">รายละเอียดสินค้า</h3>
                <p className="text-gray-600">{product.details.description}</p>
              </div>
              
              <div>
                <h3 className="font-semibold mb-2">สถานที่</h3>
                <p className="text-gray-600">
                  {product.location.district}, {product.location.province}
                </p>
              </div>
              
              <div>
                <h3 className="font-semibold mb-2">ลงประกาศ</h3>
                <p className="text-gray-600">
                  ลงเมื่อ: {product.createdAt.toLocaleDateString('th-TH')} {product.createdAt.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>

              <div>
                <h3 className="font-semibold mb-2">สภาพสินค้า</h3>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full font-medium">
                      {product.details.condition === 'new' ? 'ใหม่ (ยังไม่แกะ)' :
                       product.details.condition === 'likeNew' ? 'เหมือนใหม่' :
                       product.details.condition === 'excellent' ? 'ดีมาก' :
                       product.details.condition === 'good' ? 'ดี' :
                       product.details.condition === 'fair' ? 'พอใช้' :
                       'มือสอง'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">
                    {product.details.condition === 'new' ? 'สินค้าใหม่ ยังไม่เคยแกะ มีกล่องครบ' :
                     product.details.condition === 'likeNew' ? 'แกะแล้ว แต่ไม่เคยใช้ มีกล่องครบ' :
                     product.details.condition === 'excellent' ? 'ใช้เล็กน้อย รอยขีดข่วนไม่เห็น' :
                     product.details.condition === 'good' ? 'ใช้แล้ว มีรอยใช้งานเล็กน้อย' :
                     product.details.condition === 'fair' ? 'ใช้มาก มีรอยชัดเจน อาจขาดอุปกรณ์' :
                     'สินค้ามือสอง'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex gap-4">
              <button
                onClick={async () => {
                  if (!user) {
                    console.log('No user logged in');
                    return;
                  }
                  
                  const newFavorited = !isFavorited;
                  setIsFavorited(newFavorited);
                  
                  try {
                    // Update user's favorites using setDoc with merge
                    const { setDoc } = await import('firebase/firestore');
                    await setDoc(doc(db, 'users', user.uid), {
                      favorites: newFavorited ? arrayUnion(id as string) : arrayRemove(id as string)
                    }, { merge: true });
                    
                    console.log('Favorites updated:', newFavorited ? 'added' : 'removed', id);
                    
                    // Trigger storage event to update header count
                    window.dispatchEvent(new CustomEvent('favoritesChanged', {
                      detail: { productId: id, isFavorited: newFavorited }
                    }));
                    
                    // Update product favorites count
                    const increment = newFavorited ? 1 : -1;
                    await updateDoc(doc(db, 'products', id as string), {
                      'analytics.favorites': Math.max(0, (product.analytics.favorites || 0) + increment)
                    });
                    
                    // Update local favorites count
                    setFavoritesCount(prev => newFavorited ? prev + 1 : prev - 1);
                  } catch (error) {
                    console.log('Failed to update favorites:', error);
                  }
                }}
                className={`p-3 rounded-full border-2 transition-colors ${
                  isFavorited
                    ? 'border-red-500 bg-red-50 text-red-500'
                    : 'border-gray-300 hover:border-red-500 hover:text-red-500'
                }`}
              >
                <svg className="w-6 h-6" fill={isFavorited ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/>
                </svg>
              </button>
              
              <button 
                onClick={() => {
                  if (userProfile?.role === 'seller') {
                    Swal.fire({
                      icon: 'warning',
                      title: 'ไม่สามารถเสนอราคาได้',
                      text: 'บัญชี Seller ไม่สามารถเสนอราคาได้ แนะนำให้สมัคร แพคเกจ Wholesale',
                      confirmButtonText: 'เข้าใจแล้ว',
                      confirmButtonColor: '#dc2626'
                    });
                  } else {
                    setShowOfferModal(true);
                  }
                }}
                className="flex-1 bg-blue-500 text-white py-3 px-6 rounded-lg hover:bg-blue-600 transition-colors font-semibold"
              >
                เสนอราคา
              </button>
            </div>
          </div>
        </div>
      </div>
      
      {/* Offer Modal */}
      {showOfferModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md relative">
            <button 
              onClick={() => setShowOfferModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>
            
            <div className="p-8">
              <div className="text-center mb-6">
                <h2 className="text-xl font-semibold text-gray-800 mb-2">เสนอราคา</h2>
                <p className="text-sm text-gray-600">ราคาเดิม: ฿{product.pricing.price.toLocaleString()}</p>
              </div>
              
              <form className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    ราคาที่เสนอ (บาท)
                  </label>
                  <input 
                    type="number" 
                    value={offerPrice}
                    onChange={(e) => setOfferPrice(e.target.value)}
                    placeholder="ใส่ราคาที่ต้องการ" 
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 outline-none" 
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    ข้อความ (เสริม)
                  </label>
                  <textarea 
                    value={offerMessage}
                    onChange={(e) => setOfferMessage(e.target.value)}
                    placeholder="เหตุผลในการต่อรองราคา..." 
                    rows={3}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 outline-none resize-none" 
                  />
                </div>
                
                <button 
                  type="button"
                  onClick={() => {
                    if (!offerPrice.trim()) {
                      alert('กรุณาใส่ราคาที่เสนอ');
                      return;
                    }
                    
                    // Navigate to chat with offer data
                    const chatUrl = `/chat?productId=${product.id}&sellerId=${product.seller?.uid || ''}&offerPrice=${offerPrice}&offerMessage=${encodeURIComponent(offerMessage || 'เสนอราคา')}`;
                    router.push(chatUrl);
                  }}
                  className="w-full bg-blue-500 text-white py-3 rounded-lg font-semibold hover:bg-blue-600 transition-colors"
                >
                  ส่งข้อเสนอ
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Rating Modal */}
      {showRatingModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md relative">
            <button 
              onClick={() => {
                setShowRatingModal(false);
                setHoverRating(0);
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>
            
            <div className="p-8 text-center">
              <h2 className="text-xl font-semibold text-gray-800 mb-2">ให้คะแนนสินค้า</h2>
              <p className="text-sm text-gray-600 mb-6">{product.details.title}</p>
              
              <div className="flex justify-center gap-2 mb-6">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setUserRating(star)}
                    className="transition-transform hover:scale-110"
                  >
                    <svg
                      className={`w-10 h-10 ${
                        star <= (hoverRating || userRating)
                          ? 'text-yellow-400 fill-current'
                          : 'text-gray-300'
                      }`}
                      viewBox="0 0 24 24"
                    >
                      <path d="M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.46,13.97L5.82,21L12,17.27Z"/>
                    </svg>
                  </button>
                ))}
              </div>

              <div className="text-sm text-gray-600 mb-6">
                {userRating === 1 && "แย่มาก"}
                {userRating === 2 && "แย่"}
                {userRating === 3 && "ปานกลาง"}
                {userRating === 4 && "ดี"}
                {userRating === 5 && "ดีมาก"}
                {userRating === 0 && "เลือกคะแนนที่ต้องการให้"}
              </div>
              
              <button 
                onClick={async () => {
                  if (userRating === 0) return;
                  
                  try {
                    // Save user rating
                    const { setDoc } = await import('firebase/firestore');
                    await setDoc(doc(db, 'users', user.uid), {
                      productRatings: {
                        ...((await getDoc(doc(db, 'users', user.uid))).data()?.productRatings || {}),
                        [id as string]: userRating
                      }
                    }, { merge: true });

                    // Update product rating
                    const currentRatings = product.analytics?.ratings || {};
                    const newRatings = { ...currentRatings, [user.uid]: userRating };
                    const totalRatings = Object.keys(newRatings).length;
                    const ratingValues = Object.values(newRatings) as number[];
                    const averageRating = totalRatings > 0 ? ratingValues.reduce((a, b) => a + b, 0) / totalRatings : 0;

                    await updateDoc(doc(db, 'products', id as string), {
                      'analytics.ratings': newRatings,
                      'analytics.totalRatings': totalRatings,
                      'analytics.averageRating': averageRating
                    });

                    // Update local state
                    setProduct(prev => prev ? {
                      ...prev,
                      analytics: {
                        ...prev.analytics,
                        ratings: newRatings,
                        totalRatings,
                        averageRating
                      }
                    } : null);

                    setHasUserRated(true);
                    setShowRatingModal(false);
                    setHoverRating(0);
                    
                    // Show success message
                    Swal.fire({
                      icon: 'success',
                      title: 'ขอบคุณสำหรับคะแนน!',
                      text: `คุณให้คะแนน ${userRating} ดาวสำหรับสินค้านี้`,
                      timer: 2000,
                      showConfirmButton: false
                    });
                  } catch (error) {
                    console.error('Error saving rating:', error);
                    Swal.fire({
                      icon: 'error',
                      title: 'เกิดข้อผิดพลาด',
                      text: 'ไม่สามารถบันทึกคะแนนได้'
                    });
                  }
                }}
                disabled={userRating === 0}
                className={`w-full py-3 rounded-lg font-semibold transition-colors ${
                  userRating > 0
                    ? 'bg-yellow-500 text-white hover:bg-yellow-600'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                }`}
              >
                ยืนยันคะแนน
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Back Button */}
      <button 
        onClick={() => router.back()}
        className="fixed bottom-6 right-6 px-4 py-3 bg-gray-800 text-white rounded-full shadow-lg hover:bg-gray-900 transition-all hover:scale-110 z-40 text-sm font-medium"
      >
        Back
      </button>
    </div>
  );
}