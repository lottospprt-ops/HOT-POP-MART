import { useState } from 'react';
import { useRouter } from 'next/router';

interface MakeOfferModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: {
    id: string;
    title: string;
    price: number;
    image?: string;
  };
  sellerId: string;
}

export function MakeOfferModal({ isOpen, onClose, product, sellerId }: MakeOfferModalProps) {
  const router = useRouter();
  const [offerPrice, setOfferPrice] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!offerPrice || !message.trim()) return;
    
    const price = parseInt(offerPrice);
    if (price <= 0 || price >= product.price) {
      alert('ราคาที่เสนอต้องมากกว่า 0 และน้อยกว่าราคาเดิม');
      return;
    }

    setIsSubmitting(true);
    
    try {
      // Navigate to chat with offer data
      router.push({
        pathname: '/chat',
        query: {
          productId: product.id,
          sellerId: sellerId,
          offerPrice: price,
          offerMessage: encodeURIComponent(message)
        }
      });
      
      onClose();
    } catch (error) {
      console.error('Error making offer:', error);
      alert('เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      onClose();
      setOfferPrice('');
      setMessage('');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-auto transform transition-all">
        {/* Header */}
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-800">เสนอราคา</h2>
            <button
              onClick={handleClose}
              disabled={isSubmitting}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors disabled:opacity-50"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>
          </div>
        </div>

        {/* Product Info */}
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center gap-3">
            {product.image && (
              <img
                src={product.image}
                alt={product.title}
                className="w-16 h-16 rounded-lg object-cover"
              />
            )}
            <div className="flex-1">
              <h3 className="font-medium text-gray-800 mb-1">{product.title}</h3>
              <p className="text-lg font-bold text-red-600">
                ฿{product.price.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6">
          <div className="space-y-4">
            {/* Offer Price */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                ราคาที่เสนอ (บาท) *
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  placeholder="0"
                  min="1"
                  max={product.price - 1}
                  required
                  disabled={isSubmitting}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 disabled:bg-gray-100 disabled:opacity-50"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">
                  บาท
                </span>
              </div>
              {offerPrice && (
                <p className="text-sm text-gray-500 mt-1">
                  ลดจากราคาเดิม: ฿{(product.price - parseInt(offerPrice || '0')).toLocaleString()}
                </p>
              )}
            </div>

            {/* Message */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                ข้อความ *
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="เช่น: สนใจซื้อเป็นของขวัญ ขอลดราคาหน่อยได้ไหมครับ"
                required
                disabled={isSubmitting}
                rows={3}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 resize-none disabled:bg-gray-100 disabled:opacity-50"
              />
              <p className="text-sm text-gray-500 mt-1">
                {message.length}/200 ตัวอักษร
              </p>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex gap-3 mt-6">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !offerPrice || !message.trim()}
              className="flex-1 px-4 py-3 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-lg hover:from-red-700 hover:to-red-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              {isSubmitting ? (
                <div className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>กำลังส่ง...</span>
                </div>
              ) : (
                'ส่งข้อเสนอ'
              )}
            </button>
          </div>
        </form>

        {/* Info */}
        <div className="px-6 pb-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,17A5,5 0 0,1 7,12A5,5 0 0,1 12,7A5,5 0 0,1 17,12A5,5 0 0,1 12,17M12,9A3,3 0 0,0 9,12A3,3 0 0,0 12,15A3,3 0 0,0 15,12A3,3 0 0,0 12,9Z"/>
              </svg>
              <div className="flex-1">
                <p className="text-sm text-blue-800 font-medium mb-1">
                  ข้อมูลการเสนอราคา
                </p>
                <ul className="text-xs text-blue-700 space-y-1">
                  <li>• ข้อเสนอจะถูกส่งไปยังผู้ขายทันที</li>
                  <li>• ผู้ขายสามารถตอบรับหรือปฏิเสธได้</li>
                  <li>• ข้อเสนอจะหมดอายุภายใน 24 ชั่วโมง</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
