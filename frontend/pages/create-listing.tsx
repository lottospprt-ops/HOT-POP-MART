import { useState, useEffect } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { Header } from '../components/ui/Header';
import { LoginModal } from '../components/auth/LoginModal';
import { RegisterModal } from '../components/auth/RegisterModal';
import { useAuth } from '../contexts/AuthContext';
import { getRolePermissions } from '../lib/roles';
import { thailandDistricts } from '../lib/thailand-districts';
import { db } from '../lib/firebase';
import { collection, addDoc, serverTimestamp, doc, getDoc } from 'firebase/firestore';
import Swal from 'sweetalert2';

export default function CreateListing() {
  const router = useRouter();
  const { user, userProfile } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    subcategory: '',
    brand: '',
    condition: '',
    price: '',
    quantity: '',
    negotiable: false,
    images: [] as File[],
    location: {
      province: '',
      district: '',
      address: ''
    },
    delivery: {
      pickup: false,
      shipping: false,
      meetup: false
    }
  });
  const [districtSuggestions, setDistrictSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loading, setLoading] = useState(false);
  const [favoritesCount, setFavoritesCount] = useState(0);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [listingType, setListingType] = useState<'sell' | 'buy'>(userProfile?.role === 'buyer' ? 'buy' : 'sell');

  const permissions = userProfile ? getRolePermissions(userProfile.role) : null;
  const maxImages = permissions?.maxImages || 5;

  const categories = {
    'collectibles': {
      name: 'ของสะสม',
      icon: '🎭',
      subcategories: ['Blind Box', 'Art Toys', 'Figures', 'Plushies']
    },
    'toys': {
      name: 'ของเล่น',
      icon: '🧸',
      subcategories: ['Action Figures', 'Model Kits', 'Puzzles', 'Games']
    },
    'accessories': {
      name: 'เครื่องประดับ',
      icon: '💎',
      subcategories: ['Keychains', 'Pins', 'Bags', 'Phone Cases']
    }
  };

  const brands = ['MOLLY', 'LABUBU', 'SKULLPANDA', 'HIRONO', 'DIMOO', 'PUCKY', 'CRYBABY', 'Other'];
  
  const districts = thailandDistricts;
  
  const handleDistrictChange = (value: string) => {
    setFormData(prev => ({ 
      ...prev, 
      location: { ...prev.location, district: value }
    }));
    
    if (value && formData.location.province) {
      const provinceDistricts = districts[formData.location.province as keyof typeof districts] || [];
      const filtered = provinceDistricts.filter(d => 
        d.toLowerCase().includes(value.toLowerCase())
      );
      setDistrictSuggestions(filtered);
      setShowSuggestions(filtered.length > 0 && value !== '');
    } else {
      setShowSuggestions(false);
    }
  };
  
  const selectDistrict = (district: string) => {
    setFormData(prev => ({ 
      ...prev, 
      location: { ...prev.location, district }
    }));
    setShowSuggestions(false);
  };
  const conditions = [
    { value: 'new', label: 'ใหม่ (ยังไม่แกะ)', desc: 'สินค้าใหม่ ยังไม่เคยแกะ มีกล่องครบ' },
    { value: 'likeNew', label: 'เหมือนใหม่', desc: 'แกะแล้ว แต่ไม่เคยใช้ มีกล่องครบ' },
    { value: 'excellent', label: 'ดีมาก', desc: 'ใช้เล็กน้อย รอยขีดข่วนไม่เห็น' },
    { value: 'good', label: 'ดี', desc: 'ใช้แล้ว มีรอยใช้งานเล็กน้อย' },
    { value: 'fair', label: 'พอใช้', desc: 'ใช้มาก มีรอยชัดเจน อาจขาดอุปกรณ์' }
  ];

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (formData.images.length + files.length > maxImages) {
      Swal.fire({
        icon: 'warning',
        title: 'รูปภาพเกินจำนวนที่กำหนด',
        text: `คุณสามารถอัปโหลดได้สูงสุด ${maxImages} รูป`,
        confirmButtonColor: '#dc2626'
      });
      return;
    }
    setFormData(prev => ({ ...prev, images: [...prev.images, ...files] }));
  };

  const removeImage = (index: number) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async () => {
    if (!user || !userProfile) {
      Swal.fire({
        icon: 'warning',
        title: 'กรุณาเข้าสู่ระบบ',
        text: 'คุณต้องเข้าสู่ระบบก่อนลงประกาศ',
        confirmButtonColor: '#dc2626'
      });
      return;
    }

    setLoading(true);
    
    try {
      // Upload to Cloudinary
      const imageUrls: string[] = [];
      for (let i = 0; i < formData.images.length; i++) {
        const file = formData.images[i];
        const formDataUpload = new FormData();
        formDataUpload.append('file', file);
        formDataUpload.append('upload_preset', 'ml_default');
        
        // Use base64 directly for development
        const reader = new FileReader();
        const base64Promise = new Promise<string>((resolve) => {
          reader.onload = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
        const base64 = await base64Promise;
        imageUrls.push(base64);
      }

      // Create product document
      const productData = {
        seller: {
          uid: user.uid,
          name: userProfile.profile.name,
          rating: userProfile.stats.rating.average,
          verified: userProfile.kyc.status === 'verified'
        },
        details: {
          title: formData.title,
          description: formData.description,
          category: formData.category,
          subcategory: formData.subcategory,
          condition: formData.condition,
          brand: formData.brand,
          tags: [listingType === 'buy' ? 'รับซื้อ' : 'ขาย', 'ใหม่']
        },
        media: {
          images: imageUrls.map((url, index) => ({
            url,
            thumbnail: url,
            alt: formData.title,
            order: index,
            primary: index === 0
          }))
        },
        pricing: {
          price: parseFloat(formData.price),
          currency: 'THB',
          negotiable: formData.negotiable,
          priceHistory: []
        },
        quantity: parseInt(formData.quantity) || 1,
        location: {
          coordinates: [0, 0],
          address: formData.location.address,
          province: formData.location.province,
          district: formData.location.district
        },
        delivery: {
          methods: Object.entries(formData.delivery)
            .filter(([_, enabled]) => enabled)
            .map(([method]) => method),
          cost: 0,
          estimatedDays: 3
        },
        analytics: {
          views: 0,
          favorites: 0,
          inquiries: 0,
          shares: 0,
          searchRanking: 1,
          conversionRate: 0
        },
        ai: {
          tags: [],
          categoryConfidence: 0.9,
          qualityScore: 0.8,
          priceRecommendation: parseFloat(formData.price),
          similarProducts: []
        },
        listingType: listingType,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      // Save to Firestore
      await addDoc(collection(db, 'products'), productData);

      await Swal.fire({
        icon: 'success',
        title: 'ลงประกาศสำเร็จ!',
        text: 'ประกาศของคุณได้รับการบันทึกแล้ว',
        confirmButtonColor: '#dc2626'
      });
      
      router.push('/my-products');
    } catch (error) {
      console.error('Error saving product:', error);
      await Swal.fire({
        icon: 'error',
        title: 'เกิดข้อผิดพลาด',
        text: 'ไม่สามารถบันทึกประกาศได้ กรุณาลองใหม่อีกครั้ง',
        confirmButtonColor: '#dc2626'
      });
    } finally {
      setLoading(false);
    }
  };

  // Load favorites count
  useEffect(() => {
    if (!user) {
      setFavoritesCount(0);
      return;
    }
    
    // Set default listing type based on user role
    if (userProfile?.role === 'buyer') {
      setListingType('buy');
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
  }, [user, userProfile]);

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">กรุณาเข้าสู่ระบบ</h2>
          <p className="text-gray-600 mb-6">คุณต้องเข้าสู่ระบบก่อนลงประกาศ</p>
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

  // ตรวจสอบ role และประเภทประกาศ
  if (userProfile && userProfile.role === 'buyer' && listingType === 'sell') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md mx-auto text-center bg-white rounded-2xl shadow-lg p-8">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"/>
            </svg>
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-4">ไม่สามารถขายสินค้าได้</h2>
          <p className="text-gray-600 mb-6 leading-relaxed">
            เพื่อป้องกันการ Resale ไม่อนุญาติให้ขายสินค้า<br/>
            แนะนำให้สมัคร <strong>แพคเกจ Wholesale</strong>
          </p>
          <div className="space-y-3">
            <button 
              onClick={() => setListingType('buy')}
              className="w-full bg-gradient-to-r from-green-600 to-green-700 text-white px-6 py-3 rounded-lg font-medium hover:shadow-lg transition-all"
            >
              ลงประกาศรับซื้อแทน
            </button>
            <button 
              onClick={() => router.push('/')}
              className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-lg font-medium hover:shadow-lg transition-all"
            >
              ดูแพคเกจ Wholesale
            </button>
            <button 
              onClick={() => router.push('/')}
              className="w-full border border-gray-300 text-gray-700 px-6 py-3 rounded-lg font-medium hover:bg-gray-50 transition-all"
            >
              กลับหน้าหลัก
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen">
      <Head>
        <title>ลงประกาศ - HOT POP MART</title>
      </Head>

      <Header onLoginClick={() => setShowLoginModal(true)} favoritesCount={favoritesCount} />

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
          <div className="text-center">
            <div className="text-3xl font-bold bg-gradient-to-r from-red-600 to-red-700 bg-clip-text text-transparent mb-2">
              {listingType === 'sell' ? 'ลงประกาศขายสินค้า' : 'ลงประกาศรับซื้อสินค้า'}
            </div>
            <p className="text-gray-600">
              {listingType === 'sell' 
                ? 'แชร์ของสะสมสุดพิเศษของคุณกับชุมชน HOT POP MART'
                : 'บอกชุมชนว่าคุณต้องการหาสินค้าอะไร'
              }
            </p>
            
            {/* ปุ่มเลือกประเภทประกาศ */}
            <div className="flex justify-center mt-6 mb-4">
              <div className="bg-gray-100 p-1 rounded-lg flex">
                <button
                  onClick={() => setListingType('sell')}
                  className={`px-6 py-2 rounded-md font-medium transition-all ${
                    listingType === 'sell'
                      ? 'bg-red-600 text-white shadow-md'
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  ขายสินค้า
                </button>
                <button
                  onClick={() => {
                    if (userProfile?.role === 'seller') {
                      Swal.fire({
                        icon: 'warning',
                        title: 'ไม่สามารถรับซื้อสินค้าได้',
                        html: 'เพื่อป้องกันการ Resale ไม่อนุญาติให้รับซื้อสินค้า<br/>แนะนำให้สมัคร <strong>แพคเกจ Wholesale</strong>',
                        confirmButtonText: 'เข้าใจแล้ว',
                        confirmButtonColor: '#dc2626'
                      });
                    } else {
                      setListingType('buy');
                    }
                  }}
                  className={`px-6 py-2 rounded-md font-medium transition-all ${
                    listingType === 'buy'
                      ? 'bg-green-600 text-white shadow-md'
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  รับซื้อสินค้า
                </button>
              </div>
            </div>
            
            {/* แสดงข้อความเตือนสำหรับ seller */}
            {userProfile?.role === 'seller' && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <svg className="w-5 h-5 text-yellow-400 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-yellow-800">
                      <strong>หมายเหตุ:</strong> บัญชี Seller ไม่สามารถลงประกาศรับซื้อสินค้าได้ เพื่อป้องกันการ Resale
                    </p>
                  </div>
                </div>
              </div>
            )}
            
            {/* แสดงข้อความสำหรับ wholesale */}
            {userProfile?.role === 'wholesale' && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mt-4">
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <svg className="w-5 h-5 text-green-400 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-green-800">
                      <strong>แพคเกจ Wholesale:</strong> คุณสามารถลงประกาศทั้งขายและรับซื้อสินค้าได้
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Progress Steps */}
          <div className="flex justify-center mt-8">
            <div className="flex items-center space-x-4">
              {[1, 2, 3].map((step) => (
                <div key={step} className="flex items-center">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                    currentStep >= step 
                      ? 'bg-red-600 text-white' 
                      : 'bg-gray-200 text-gray-500'
                  }`}>
                    {step}
                  </div>
                  {step < 3 && (
                    <div className={`w-16 h-1 mx-2 ${
                      currentStep > step ? 'bg-red-600' : 'bg-gray-200'
                    }`} />
                  )}
                </div>
              ))}
            </div>
          </div>
          
          <div className="flex justify-center mt-4 space-x-8 text-sm">
            <span className={currentStep >= 1 ? 'text-red-600 font-medium' : 'text-gray-500'}>
              ข้อมูลสินค้า
            </span>
            <span className={currentStep >= 2 ? 'text-red-600 font-medium' : 'text-gray-500'}>
              รูปภาพ
            </span>
            <span className={currentStep >= 3 ? 'text-red-600 font-medium' : 'text-gray-500'}>
              ราคาและการส่ง
            </span>
          </div>
        </div>

        {/* Step 1: Product Info */}
        {currentStep === 1 && (
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
              <span className="bg-red-100 text-red-600 w-8 h-8 rounded-full flex items-center justify-center mr-3 text-sm">1</span>
              ข้อมูลสินค้า
            </h3>

            <div className="space-y-6">
              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  ชื่อสินค้า *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="เช่น MOLLY Zodiac Series - Virgo (New in Box)"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:border-red-600 focus:ring-2 focus:ring-red-600/20 outline-none"
                  maxLength={200}
                />
                <div className="text-xs text-gray-500 mt-1">{formData.title.length}/200 ตัวอักษร</div>
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">หมวดหมู่ *</label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {Object.entries(categories).map(([key, cat]) => (
                    <button
                      key={key}
                      onClick={() => setFormData(prev => ({ ...prev, category: key, subcategory: '' }))}
                      className={`p-4 border-2 rounded-xl text-left transition-all ${
                        formData.category === key
                          ? 'border-red-600 bg-red-50 text-red-700'
                          : 'border-gray-200 hover:border-red-300'
                      }`}
                    >
                      <div className="text-2xl mb-2">{cat.icon}</div>
                      <div className="font-medium">{cat.name}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Subcategory */}
              {formData.category && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">หมวดหมู่ย่อย *</label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {categories[formData.category as keyof typeof categories].subcategories.map((sub) => (
                      <button
                        key={sub}
                        onClick={() => setFormData(prev => ({ ...prev, subcategory: sub }))}
                        className={`p-3 border rounded-lg text-sm transition-all ${
                          formData.subcategory === sub
                            ? 'border-red-600 bg-red-50 text-red-700'
                            : 'border-gray-200 hover:border-red-300'
                        }`}
                      >
                        {sub}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Brand */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">แบรนด์</label>
                <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
                  {brands.map((brand) => (
                    <button
                      key={brand}
                      onClick={() => setFormData(prev => ({ ...prev, brand }))}
                      className={`p-3 border rounded-lg text-sm font-medium transition-all ${
                        formData.brand === brand
                          ? 'border-red-600 bg-red-50 text-red-700'
                          : 'border-gray-200 hover:border-red-300'
                      }`}
                    >
                      {brand}
                    </button>
                  ))}
                </div>
              </div>

              {/* Condition */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">สภาพสินค้า *</label>
                <div className="space-y-3">
                  {conditions.map((cond) => (
                    <button
                      key={cond.value}
                      onClick={() => setFormData(prev => ({ ...prev, condition: cond.value }))}
                      className={`w-full p-4 border-2 rounded-xl text-left transition-all ${
                        formData.condition === cond.value
                          ? 'border-red-600 bg-red-50'
                          : 'border-gray-200 hover:border-red-300'
                      }`}
                    >
                      <div className="font-medium text-gray-800">{cond.label}</div>
                      <div className="text-sm text-gray-600 mt-1">{cond.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  รายละเอียดสินค้า *
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="อธิบายรายละเอียดสินค้า สภาพ อุปกรณ์ที่มีมาด้วย เหตุผลที่ขาย..."
                  rows={6}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:border-red-600 focus:ring-2 focus:ring-red-600/20 outline-none resize-none"
                  maxLength={2000}
                  minLength={25}
                />
                <div className="text-xs text-gray-500 mt-1">
                  {formData.description.length}/2000 ตัวอักษร
                  {formData.description.length < 25 && (
                    <span className="text-red-500 ml-2">(ขั้นต่ำ 25 ตัวอักษร)</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end mt-8">
              <button
                onClick={() => setCurrentStep(2)}
                disabled={!formData.title || !formData.category || !formData.condition || !formData.description || formData.description.length < 25}
                className="bg-gradient-to-r from-red-600 to-red-700 text-white px-8 py-3 rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                ถัดไป: เพิ่มรูปภาพ
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Images */}
        {currentStep === 2 && (
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
              <span className="bg-red-100 text-red-600 w-8 h-8 rounded-full flex items-center justify-center mr-3 text-sm">2</span>
              รูปภาพสินค้า
            </h3>

            <div className="mb-6">
              <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-red-400 transition-colors">
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  id="image-upload"
                />
                <label htmlFor="image-upload" className="cursor-pointer">
                  <div className="text-4xl text-gray-400 mb-4">📸</div>
                  <div className="text-lg font-medium text-gray-700 mb-2">เพิ่มรูปภาพสินค้า</div>
                  <div className="text-sm text-gray-500">
                    คลิกเพื่อเลือกรูป หรือลากไฟล์มาวาง (สูงสุด {maxImages} รูป)
                  </div>
                </label>
              </div>
            </div>

            {formData.images.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                {formData.images.map((file, index) => (
                  <div key={index} className="relative group">
                    <img
                      src={URL.createObjectURL(file)}
                      alt={`Preview ${index + 1}`}
                      className="w-full h-32 object-cover rounded-lg border-2 border-gray-200"
                    />
                    <button
                      onClick={() => removeImage(index)}
                      className="absolute -top-2 -right-2 bg-red-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-sm hover:bg-red-600 transition-colors"
                    >
                      ×
                    </button>
                    {index === 0 && (
                      <div className="absolute bottom-2 left-2 bg-red-600 text-white text-xs px-2 py-1 rounded">
                        รูปหลัก
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-between mt-8">
              <button
                onClick={() => setCurrentStep(1)}
                className="border border-gray-300 text-gray-700 px-8 py-3 rounded-lg font-semibold hover:bg-gray-50 transition-all"
              >
                ย้อนกลับ
              </button>
              <button
                onClick={() => setCurrentStep(3)}
                disabled={formData.images.length === 0}
                className="bg-gradient-to-r from-red-600 to-red-700 text-white px-8 py-3 rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                ถัดไป: ตั้งราคา
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Price & Delivery */}
        {currentStep === 3 && (
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
              <span className="bg-red-100 text-red-600 w-8 h-8 rounded-full flex items-center justify-center mr-3 text-sm">3</span>
              ราคาและการส่ง
            </h3>

            <div className="space-y-6">
              {/* Quantity */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">จำนวน *</label>
                <input
                  type="number"
                  value={formData.quantity || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, quantity: e.target.value }))}
                  placeholder="1"
                  min="1"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:border-red-600 focus:ring-2 focus:ring-red-600/20 outline-none"
                />
              </div>

              {/* Price */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">ราคา (บาท) *</label>
                <div className="relative">
                  <input
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                    placeholder="0"
                    className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg focus:border-red-600 focus:ring-2 focus:ring-red-600/20 outline-none"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">฿</span>
                </div>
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

              {/* Location */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">ที่อยู่</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <select
                    value={formData.location.province}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      location: { ...prev.location, province: e.target.value }
                    }))}
                    className="px-4 py-3 border border-gray-300 rounded-lg focus:border-red-600 focus:ring-2 focus:ring-red-600/20 outline-none"
                  >
                    <option value="">เลือกจังหวัด</option>
                    <option value="กรุงเทพมหานคร">กรุงเทพมหานคร</option>
                    <option value="กระบี่">กระบี่</option>
                    <option value="กาญจนบุรี">กาญจนบุรี</option>
                    <option value="กาฬสินธุ์">กาฬสินธุ์</option>
                    <option value="กำแพงเพชร">กำแพงเพชร</option>
                    <option value="ขอนแก่น">ขอนแก่น</option>
                    <option value="จันทบุรี">จันทบุรี</option>
                    <option value="ฉะเชิงเทรา">ฉะเชิงเทรา</option>
                    <option value="ชลบุรี">ชลบุรี</option>
                    <option value="ชัยนาท">ชัยนาท</option>
                    <option value="ชัยภูมิ">ชัยภูมิ</option>
                    <option value="ชุมพร">ชุมพร</option>
                    <option value="เชียงราย">เชียงราย</option>
                    <option value="เชียงใหม่">เชียงใหม่</option>
                    <option value="ตรัง">ตรัง</option>
                    <option value="ตราด">ตราด</option>
                    <option value="ตาก">ตาก</option>
                    <option value="นครนายก">นครนายก</option>
                    <option value="นครปฐม">นครปฐม</option>
                    <option value="นครพนม">นครพนม</option>
                    <option value="นครราชสีมา">นครราชสีมา</option>
                    <option value="นครศรีธรรมราช">นครศรีธรรมราช</option>
                    <option value="นครสวรรค์">นครสวรรค์</option>
                    <option value="นนทบุรี">นนทบุรี</option>
                    <option value="นราธิวาส">นราธิวาส</option>
                    <option value="น่าน">น่าน</option>
                    <option value="บึงกาฬ">บึงกาฬ</option>
                    <option value="บุรีรัมย์">บุรีรัมย์</option>
                    <option value="ปทุมธานี">ปทุมธานี</option>
                    <option value="ประจวบคีรีขันธ์">ประจวบคีรีขันธ์</option>
                    <option value="ปราจีนบุรี">ปราจีนบุรี</option>
                    <option value="ปัตตานี">ปัตตานี</option>
                    <option value="พระนครศรีอยุธยา">พระนครศรีอยุธยา</option>
                    <option value="พังงา">พังงา</option>
                    <option value="พัทลุง">พัทลุง</option>
                    <option value="พิจิตร">พิจิตร</option>
                    <option value="พิษณุโลก">พิษณุโลก</option>
                    <option value="เพชรบุรี">เพชรบุรี</option>
                    <option value="เพชรบูรณ์">เพชรบูรณ์</option>
                    <option value="แพร่">แพร่</option>
                    <option value="ภูเก็ต">ภูเก็ต</option>
                    <option value="มหาสารคาม">มหาสารคาม</option>
                    <option value="มุกดาหาร">มุกดาหาร</option>
                    <option value="แม่ฮ่องสอน">แม่ฮ่องสอน</option>
                    <option value="ยโสธร">ยโสธร</option>
                    <option value="ยะลา">ยะลา</option>
                    <option value="ร้อยเอ็ด">ร้อยเอ็ด</option>
                    <option value="ระนอง">ระนอง</option>
                    <option value="ระยอง">ระยอง</option>
                    <option value="ราชบุรี">ราชบุรี</option>
                    <option value="ลพบุรี">ลพบุรี</option>
                    <option value="ลำปาง">ลำปาง</option>
                    <option value="ลำพูน">ลำพูน</option>
                    <option value="เลย">เลย</option>
                    <option value="ศรีสะเกษ">ศรีสะเกษ</option>
                    <option value="สกลนคร">สกลนคร</option>
                    <option value="สงขลา">สงขลา</option>
                    <option value="สตูล">สตูล</option>
                    <option value="สมุทรปราการ">สมุทรปราการ</option>
                    <option value="สมุทรสงคราม">สมุทรสงคราม</option>
                    <option value="สมุทรสาคร">สมุทรสาคร</option>
                    <option value="สระแก้ว">สระแก้ว</option>
                    <option value="สระบุรี">สระบุรี</option>
                    <option value="สิงห์บุรี">สิงห์บุรี</option>
                    <option value="สุโขทัย">สุโขทัย</option>
                    <option value="สุพรรณบุรี">สุพรรณบุรี</option>
                    <option value="สุราษฎร์ธานี">สุราษฎร์ธานี</option>
                    <option value="สุรินทร์">สุรินทร์</option>
                    <option value="หนองคาย">หนองคาย</option>
                    <option value="หนองบัวลำภู">หนองบัวลำภู</option>
                    <option value="อ่างทอง">อ่างทอง</option>
                    <option value="อำนาจเจริญ">อำนาจเจริญ</option>
                    <option value="อุดรธานี">อุดรธานี</option>
                    <option value="อุตรดิตถ์">อุตรดิตถ์</option>
                    <option value="อุทัยธานี">อุทัยธานี</option>
                    <option value="อุบลราชธานี">อุบลราชธานี</option>
                  </select>
                  <div className="relative">
                    <input
                      type="text"
                      value={formData.location.district}
                      onChange={(e) => handleDistrictChange(e.target.value)}
                      onFocus={() => {
                        if (formData.location.district && formData.location.province) {
                          handleDistrictChange(formData.location.district);
                        }
                      }}
                      onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                      placeholder="เขต/อำเภอ"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:border-red-600 focus:ring-2 focus:ring-red-600/20 outline-none"
                    />
                    {showSuggestions && (
                      <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg mt-1 max-h-40 overflow-y-auto z-10">
                        {districtSuggestions.map((district, index) => (
                          <button
                            key={index}
                            type="button"
                            onClick={() => selectDistrict(district)}
                            className="w-full text-left px-4 py-2 hover:bg-gray-50 transition-colors"
                          >
                            {district}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Delivery Options */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">วิธีการส่ง</label>
                <div className="space-y-3">
                  <label className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.delivery.pickup}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        delivery: { ...prev.delivery, pickup: e.target.checked }
                      }))}
                      className="mr-3 text-red-600"
                    />
                    <div>
                      <div className="font-medium">รับที่หน้าบ้าน</div>
                      <div className="text-sm text-gray-500">ผู้ซื้อมารับเอง</div>
                    </div>
                  </label>
                  <label className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.delivery.shipping}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        delivery: { ...prev.delivery, shipping: e.target.checked }
                      }))}
                      className="mr-3 text-red-600"
                    />
                    <div>
                      <div className="font-medium">ส่งไปรษณีย์</div>
                      <div className="text-sm text-gray-500">ส่งผ่านไปรษณีย์หรือขนส่ง</div>
                    </div>
                  </label>
                  <label className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.delivery.meetup}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        delivery: { ...prev.delivery, meetup: e.target.checked }
                      }))}
                      className="mr-3 text-red-600"
                    />
                    <div>
                      <div className="font-medium">นัดพบ</div>
                      <div className="text-sm text-gray-500">นัดเจอกันที่สถานที่สาธารณะ</div>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            <div className="flex justify-between mt-8">
              <button
                onClick={() => setCurrentStep(2)}
                className="border border-gray-300 text-gray-700 px-8 py-3 rounded-lg font-semibold hover:bg-gray-50 transition-all"
              >
                ย้อนกลับ
              </button>
              <button
                onClick={handleSubmit}
                disabled={!formData.price || !formData.quantity || (!formData.delivery.pickup && !formData.delivery.shipping && !formData.delivery.meetup)}
                className="bg-gradient-to-r from-red-600 to-red-700 text-white px-8 py-3 rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                ลงประกาศ 🎉
              </button>
            </div>
          </div>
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
    </div>
  );
}