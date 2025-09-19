import { useState, useEffect } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { Header } from '../../components/ui/Header';
import { LoginModal } from '../../components/auth/LoginModal';
import { RegisterModal } from '../../components/auth/RegisterModal';
import { useAuth } from '../../contexts/AuthContext';
import { db } from '../../lib/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import Swal from 'sweetalert2';

export default function EditListing() {
  const router = useRouter();
  const { id } = router.query;
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    quantity: '',
    negotiable: false,
    status: 'active'
  });
  const [currentImages, setCurrentImages] = useState<any[]>([]);
  const [newImages, setNewImages] = useState<File[]>([]);
  const [deletedImages, setDeletedImages] = useState<string[]>([]);
  const [favoritesCount, setFavoritesCount] = useState(0);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);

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

  useEffect(() => {
    if (!id || !user) return;

    const loadProduct = async () => {
      try {
        const docRef = doc(db, 'products', id as string);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const data = docSnap.data();
          
          if (data.seller.uid !== user.uid) {
            Swal.fire({
              icon: 'error',
              title: 'ไม่มีสิทธิ์',
              text: 'คุณไม่สามารถแก้ไขประกาศนี้ได้',
              confirmButtonColor: '#dc2626'
            });
            router.push('/my-products');
            return;
          }
          
          setFormData({
            title: data.details.title,
            description: data.details.description,
            price: data.pricing.price.toString(),
            quantity: data.quantity?.toString() || '1',
            negotiable: data.pricing.negotiable,
            status: data.status
          });
          setCurrentImages(data.media?.images || []);
        } else {
          router.push('/my-products');
        }
      } catch (error) {
        console.error('Error loading product:', error);
      } finally {
        setLoading(false);
      }
    };

    loadProduct();
  }, [id, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;

    setSaving(true);
    
    try {
      // Upload to Cloudinary
      const newImageUrls: string[] = [];
      for (let i = 0; i < newImages.length; i++) {
        const file = newImages[i];
        const formData = new FormData();
        formData.append('file', file);
        formData.append('upload_preset', 'ml_default'); // Use default unsigned preset
        
        try {
          const response = await fetch('https://api.cloudinary.com/v1_1/demo/image/upload', {
            method: 'POST',
            body: formData
          });
          const data = await response.json();
          if (data.secure_url) {
            newImageUrls.push(data.secure_url);
          } else {
            throw new Error('Upload failed');
          }
        } catch (error) {
          console.error('Upload failed:', error);
          // Fallback to base64
          const reader = new FileReader();
          const base64Promise = new Promise<string>((resolve) => {
            reader.onload = () => resolve(reader.result as string);
            reader.readAsDataURL(file);
          });
          const base64 = await base64Promise;
          newImageUrls.push(base64);
        }
      }
      
      // Filter out deleted images and add new ones
      const updatedImages = [
        ...currentImages.filter(img => !deletedImages.includes(img.url)),
        ...newImageUrls.map((url, index) => ({
          url,
          thumbnail: url,
          alt: formData.title,
          order: currentImages.length + index,
          primary: currentImages.length === 0 && index === 0
        }))
      ];
      
      // Note: In production, implement proper file upload to Firebase Storage
      
      console.log('Updated images:', updatedImages);
      console.log('Deleted images:', deletedImages);
      console.log('New images:', newImageUrls);

      await updateDoc(doc(db, 'products', id as string), {
        'details.title': formData.title,
        'details.description': formData.description,
        'pricing.price': parseFloat(formData.price),
        'pricing.negotiable': formData.negotiable,
        quantity: parseInt(formData.quantity) || 1,
        'media.images': updatedImages,
        status: formData.status,
        updatedAt: new Date()
      });

      await Swal.fire({
        icon: 'success',
        title: 'บันทึกสำเร็จ!',
        confirmButtonColor: '#dc2626'
      });
      
      router.push('/my-products');
    } catch (error) {
      console.error('Error updating product:', error);
    } finally {
      setSaving(false);
    }
  };

  if (!user || loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header onLoginClick={() => setShowLoginModal(true)} favoritesCount={favoritesCount} />
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen">
      <Head>
        <title>แก้ไขประกาศ - HOT POP MART</title>
      </Head>

      <Header onLoginClick={() => setShowLoginModal(true)} favoritesCount={favoritesCount} />

      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl shadow-lg p-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-red-600 to-red-700 bg-clip-text text-transparent mb-2">
              แก้ไขประกาศ
            </h1>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">ชื่อสินค้า *</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:border-red-600 focus:ring-2 focus:ring-red-600/20 outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">รายละเอียดสินค้า *</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                rows={6}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:border-red-600 focus:ring-2 focus:ring-red-600/20 outline-none resize-none"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">จำนวน *</label>
              <input
                type="number"
                value={formData.quantity}
                onChange={(e) => setFormData(prev => ({ ...prev, quantity: e.target.value }))}
                min="1"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:border-red-600 focus:ring-2 focus:ring-red-600/20 outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">ราคา (บาท) *</label>
              <input
                type="number"
                value={formData.price}
                onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:border-red-600 focus:ring-2 focus:ring-red-600/20 outline-none"
                required
              />
              <label className="flex items-center mt-3">
                <input
                  type="checkbox"
                  checked={formData.negotiable}
                  onChange={(e) => setFormData(prev => ({ ...prev, negotiable: e.target.checked }))}
                  className="mr-2 text-red-600"
                />
                <span className="text-sm text-gray-700">ต่อรองราคาได้</span>
              </label>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">สถานะ</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value }))}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:border-red-600 focus:ring-2 focus:ring-red-600/20 outline-none"
              >
                <option value="active">กำลังขาย</option>
                <option value="paused">หยุดขาย</option>
              </select>
            </div>

            {/* Current Images */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">รูปภาพปัจจุบัน</label>
              {currentImages.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  {currentImages.map((image, index) => (
                    <div key={index} className="relative group">
                      <img
                        src={image.url}
                        alt={image.alt}
                        className="w-full h-32 object-cover rounded-lg border-2 border-gray-200"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setDeletedImages(prev => [...prev, image.url]);
                          setCurrentImages(prev => prev.filter((_, i) => i !== index));
                        }}
                        className="absolute -top-2 -right-2 bg-red-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-sm hover:bg-red-600 transition-colors"
                      >
                        ×
                      </button>
                      {image.primary && (
                        <div className="absolute bottom-2 left-2 bg-red-600 text-white text-xs px-2 py-1 rounded">
                          รูปหลัก
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-gray-500 text-center py-8 border-2 border-dashed border-gray-300 rounded-lg">
                  ไม่มีรูปภาพ
                </div>
              )}
            </div>

            {/* Add New Images */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">เพิ่มรูปภาพใหม่</label>
              <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-red-400 transition-colors">
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    setNewImages(prev => [...prev, ...files]);
                  }}
                  className="hidden"
                  id="new-image-upload"
                />
                <label htmlFor="new-image-upload" className="cursor-pointer">
                  <div className="text-3xl text-gray-400 mb-2">📸</div>
                  <div className="text-sm font-medium text-gray-700 mb-1">เพิ่มรูปภาพ</div>
                  <div className="text-xs text-gray-500">คลิกเพื่อเลือกรูป</div>
                </label>
              </div>
              
              {/* New Images Preview */}
              {newImages.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                  {newImages.map((file, index) => (
                    <div key={index} className="relative group">
                      <img
                        src={URL.createObjectURL(file)}
                        alt={`New ${index + 1}`}
                        className="w-full h-32 object-cover rounded-lg border-2 border-green-200"
                      />
                      <button
                        type="button"
                        onClick={() => setNewImages(prev => prev.filter((_, i) => i !== index))}
                        className="absolute -top-2 -right-2 bg-red-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-sm hover:bg-red-600 transition-colors"
                      >
                        ×
                      </button>
                      <div className="absolute bottom-2 left-2 bg-green-600 text-white text-xs px-2 py-1 rounded">
                        ใหม่
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-between pt-6">
              <button
                type="button"
                onClick={() => router.push('/my-products')}
                className="px-8 py-3 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-all"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-8 py-3 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50"
              >
                {saving ? 'กำลังบันทึก...' : 'บันทึก'}
              </button>
            </div>
          </form>
        </div>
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
    </div>
  );
}