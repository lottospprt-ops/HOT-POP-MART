import { useState, memo, useEffect } from 'react';
import { useRouter } from 'next/router';
import { Product } from '../../../shared/types';
import { useTranslation } from '../../lib/translations';

interface ProductCardProps {
  product: Product;
  onFavorite?: (productId: string) => void;
  isFavorited?: boolean;
  user?: any;
}

function ProductCardComponent({ product, onFavorite, isFavorited = false, user }: ProductCardProps) {
  const router = useRouter();
  const { t } = useTranslation(router.locale);
  const [imageError, setImageError] = useState(false);
  const [favorited, setFavorited] = useState(isFavorited);
  
  // Update local state when prop changes
  useEffect(() => {
    setFavorited(isFavorited);
  }, [isFavorited]);

  const getTagTranslation = (tag: string) => {
    const tagMap: { [key: string]: string } = {
      'ใหม่': 'tags.new',
      'แนะนำ': 'tags.recommended', 
      'ลิมิเต็ด': 'tags.limited',
      'hot': 'tags.hot'
    };
    return tagMap[tag] ? t(tagMap[tag]) : tag;
  };

  const handleFavoriteClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!user) {
      console.log('No user logged in');
      return;
    }
    
    const newFavorited = !favorited;
    setFavorited(newFavorited);
    
    try {
      const { db } = await import('../../lib/firebase');
      const { doc, updateDoc, arrayUnion, arrayRemove } = await import('firebase/firestore');
      
      // Update user's favorites list
      try {
        if (newFavorited) {
          await updateDoc(doc(db, 'users', user.uid), {
            favorites: arrayUnion(product.id)
          });
        } else {
          await updateDoc(doc(db, 'users', user.uid), {
            favorites: arrayRemove(product.id)
          });
        }
      } catch (userError) {
        // If user document doesn't exist, create it
        const { setDoc } = await import('firebase/firestore');
        await setDoc(doc(db, 'users', user.uid), {
          favorites: newFavorited ? [product.id] : []
        }, { merge: true });
      }
      
      // Update product favorites count (skip for mock products)
      if (!['1','2','3','4','5','6','7','8','9','10'].includes(product.id)) {
        const increment = newFavorited ? 1 : -1;
        await updateDoc(doc(db, 'products', product.id), {
          'analytics.favorites': Math.max(0, (product.analytics?.favorites || 0) + increment)
        });
      }
      
      console.log('Favorites updated successfully');
      
      // Call parent callback after successful update
      onFavorite?.(product.id);
    } catch (error) {
      console.log('Failed to update favorites:', error);
      // Revert on error
      setFavorited(!newFavorited);
    }
  };

  const handleImageError = () => {
    setImageError(true);
  };

  const getImageUrl = () => {
    if (imageError) {
      return '/placeholder-product.jpg';
    }
    return product?.media?.images?.[0]?.url || '/placeholder-product.jpg';
  };

  return (
    <article className="bg-white rounded-xl sm:rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 relative group">
      {/* Badge */}
      {product?.details?.tags?.length > 0 && (
        <div className="absolute top-2 left-2 flex gap-1 z-10">
          {product.details.tags.filter(tag => {
            if (tag === 'ใหม่') {
              const hoursAgo = (Date.now() - product.createdAt.getTime()) / (1000 * 60 * 60);
              return hoursAgo < 5;
            }
            return true;
          }).slice(0, 2).map((tag, index) => (
            <div 
              key={index}
              className={`px-2 py-1 rounded text-xs font-medium text-white ${
                tag === 'รับซื้อ' ? 'bg-blue-500' :
                tag === 'ขาย' ? 'bg-green-500' :
                tag === 'ใหม่' ? 'bg-red-500' :
                'bg-gray-500'
              }`}
            >
              {getTagTranslation(tag)}
            </div>
          ))}
        </div>
      )}
      
      {/* Favorite Button */}
      <button 
        onClick={handleFavoriteClick}
        className="absolute top-2 right-2 p-1.5 bg-white/90 backdrop-blur-sm rounded-full shadow-sm hover:bg-white transition-colors z-10"
        aria-label={favorited ? "ลบออกจากรายการโปรด" : "เพิ่มในรายการโปรด"}
        title={favorited ? "ลบออกจากรายการโปรด" : "เพิ่มในรายการโปรด"}
      >
        <svg 
          className={`w-4 h-4 transition-colors ${
            favorited ? 'text-red-500 fill-current' : 'text-gray-400 hover:text-red-500'
          }`} 
          viewBox="0 0 24 24"
        >
          <path d="M12,21.35L10.55,20.03C5.4,15.36 2,12.27 2,8.5 2,5.41 4.42,3 7.5,3C9.24,3 10.91,3.81 12,5.08C13.09,3.81 14.76,3 16.5,3C19.58,3 22,5.41 22,8.5C22,12.27 18.6,15.36 13.45,20.03L12,21.35Z"/>
        </svg>
      </button>

      {/* Product Image */}
      <div className="relative aspect-square bg-gray-100">
        <img 
          src={getImageUrl()}
          alt={product?.details?.title || 'Product'}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
          onError={handleImageError}
        />
        
        {/* Action Button - Above stats overlay on hover */}
        <div className="absolute bottom-12 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all duration-300 flex gap-2">
          <button 
            onClick={(e) => {
              e.stopPropagation();
              router.push(`/products/${product.id}`);
            }}
            className="p-2.5 bg-white/90 backdrop-blur-sm text-gray-700 rounded-full hover:bg-white hover:scale-110 transition-all shadow-lg border border-white/20" 
            title="ดูรายละเอียด"
            aria-label="ดูรายละเอียดสินค้า"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
            </svg>
          </button>
        </div>
        
        {/* View and Favorite Count Overlay */}
        <div className="absolute bottom-2 left-2 flex items-center gap-3 text-white text-xs">
          <div className="flex items-center gap-1 bg-black/50 px-2 py-1 rounded">
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12,9A3,3 0 0,0 9,12A3,3 0 0,0 12,15A3,3 0 0,0 15,12A3,3 0 0,0 12,9M12,17A5,5 0 0,1 7,12A5,5 0 0,1 12,7A5,5 0 0,1 17,12A5,5 0 0,1 12,17M12,4.5C7,4.5 2.73,7.61 1,12C2.73,16.39 7,19.5 12,19.5C17,19.5 21.27,16.39 23,12C21.27,7.61 17,4.5 12,4.5Z"/>
            </svg>
            <span>{product?.analytics?.views || 0}</span>
          </div>
          <div className="flex items-center gap-1 bg-black/50 px-2 py-1 rounded">
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12,21.35L10.55,20.03C5.4,15.36 2,12.27 2,8.5 2,5.41 4.42,3 7.5,3C9.24,3 10.91,3.81 12,5.08C13.09,3.81 14.76,3 16.5,3C19.58,3 22,5.41 22,8.5C22,12.27 18.6,15.36 13.45,20.03L12,21.35Z"/>
            </svg>
            <span>{product?.analytics?.favorites || 0}</span>
          </div>
        </div>
      </div>

      {/* Product Info */}
      <div className="p-3">
        {/* Title */}
        <h3 className="font-medium text-sm mb-2 line-clamp-2 leading-tight">
          {product?.details?.title || 'ไม่มีชื่อสินค้า'}
        </h3>
        
        {/* Price */}
        <div className="mb-3">
          <span className="text-red-600 font-bold text-lg">
            ฿{product?.pricing?.price?.toLocaleString() || '0'}
          </span>
          {product?.pricing?.originalPrice && product.pricing.originalPrice > product.pricing.price && (
            <span className="text-gray-400 text-sm line-through ml-2">
              ฿{product.pricing.originalPrice.toLocaleString()}
            </span>
          )}
        </div>
        
        {/* Seller Info */}
        <div className="flex items-center gap-2 mb-2">
          <div className="w-4 h-4 bg-gray-300 rounded-full flex-shrink-0"></div>
          <span className="text-xs text-gray-600 truncate flex-1">
            {product?.seller?.name || 'ไม่ระบุผู้ขาย'}
          </span>
          {product?.seller?.verified && (
            <svg className="w-3 h-3 text-blue-500 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12,1L3,5V11C3,16.55 6.84,21.74 12,23C17.16,21.74 21,16.55 21,11V5L12,1M10,17L6,13L7.41,11.59L10,14.17L16.59,7.58L18,9L10,17Z"/>
            </svg>
          )}
          <div className="flex items-center gap-1">
            <svg className="w-3 h-3 text-yellow-500" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.46,13.97L5.82,21L12,17.27Z"/>
            </svg>
            <span className="text-xs text-gray-600">{product?.seller?.rating || '0'}</span>
          </div>
        </div>
        
        {/* Location */}
        <p className="text-xs text-gray-500 mb-2">
          {product?.location?.district || 'ไม่ระบุ'}, {product?.location?.province || 'ไม่ระบุ'}
        </p>
        
        {/* Condition */}
        <div className="flex gap-1 flex-wrap mb-3">
          <span className="px-2 py-1 text-xs rounded font-medium bg-orange-100 text-orange-700">
            {product?.details?.condition === 'new' ? 'ใหม่' : 
             product?.details?.condition === 'used' ? 'มือสอง' :
             product?.details?.condition === 'likeNew' ? 'เหมือนใหม่' :
             product?.details?.condition === 'excellent' ? 'ดีมาก' :
             product?.details?.condition === 'good' ? 'ดี' :
             product?.details?.condition === 'fair' ? 'พอใช้' :
             'ไม่ระบุ'}
          </span>
        </div>
        

      </div>
    </article>
  );
}

export const ProductCard = memo(ProductCardComponent);